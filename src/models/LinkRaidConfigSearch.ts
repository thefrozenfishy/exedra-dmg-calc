// App side: the PvE Simulator's "Find ideal config" for Link Raid stages. The user lists concrete options per member
// (portraits, supports, a pool of crystalis whose every set of 3 is tried, optionally the SPD sub crystalis 0-4 per
// crystalis) and concrete member orders; every combination is played on full auto (battle/EngineLinkRaidRun) with the
// same N seeds, so configs are compared on the same rolls. Score = damage to the boss (MultiRaidGameDirector.TotalDamage).
// Battles run in a pool of workers (workers/maxDamageWorker.ts "raid" messages).
import type { Character } from "../types/KiokuTypes"
import type { TeamSlot } from "../types/BestTeamTypes"
import type { LinkRaidRunContext, LinkRaidSeedResult } from "../battle/EngineLinkRaidRun"
import type { RaidRunBatch, RaidRunReply } from "../workers/maxDamageWorker"
import { newMaxDamageWorker } from "../workers/newMaxDamageWorker"
import { defaultPoolSize } from "./EngineTeamPool"
import { mainWithLoadout } from "./EngineAttackerLoadout"

/** SPD sub crystalis by value (selectionAbilityMstId; 0 = empty sub slot): "Increases SPD by 1..4". */
export const SPD_SUB_IDS = [0, 4031, 4032, 4033, 4034] as const
const SPD_VALUE = new Map<number, number>(SPD_SUB_IDS.map((id, v) => [id, v]))
export const DEFAULT_SUB_CRYS = [4034, 4044, 4054]

export interface MemberChoices {
    /** The member's kioku name (the key the picks refer to). */
    name: string
    /** Portrait names to try ('' = none). */
    portraits: string[]
    /** Support kioku names to try (null = no support). */
    supports: (string | null)[]
    /** Crystalis pool: every set of 3 that holds all of `lockedCrys` is tried (the whole pool when it has 3 or fewer). */
    crys: number[]
    /** Guaranteed crystalis (in the pool): in every set; only the other slots are searched. */
    lockedCrys: number[]
    /** Positions (0-based, left to right) this member may stand at when orders are generated (empty = any). */
    positions: number[]
    /** Try the SPD sub crystalis: each crystalis' SPD sub slot at 0-4, as distinct SPD totals in [min, max]. */
    spd: { on: boolean, min: number, max: number }
}

export interface ConfigSearchSpec {
    members: MemberChoices[]
    /** Orders to try: each a permutation of member indices (position -> member). */
    orders: number[][]
}

export interface MemberPick {
    portrait: string
    support: string | null
    crys: number[]
    /** Total SPD from the SPD sub crystalis (undefined = as the crystalis have them). */
    spd?: number
}

export interface SearchConfig {
    order: number[]
    /** By member index. */
    picks: MemberPick[]
}

export function combinations<T>(arr: T[], k: number): T[][] {
    if (k <= 0) return [[]]
    const out: T[][] = []
    arr.forEach((x, i) => { for (const rest of combinations(arr.slice(i + 1), k - 1)) out.push([x, ...rest]) })
    return out
}

export function permutations(n: number): number[][] {
    const out: number[][] = []
    const rec = (cur: number[], left: number[]) => {
        if (!left.length) { out.push(cur); return }
        left.forEach((x, i) => rec([...cur, x], [...left.slice(0, i), ...left.slice(i + 1)]))
    }
    rec([], [...Array(n).keys()])
    return out
}

/** Every order (position -> member index) where each member stands at one of its allowed positions. */
export function allowedOrders(members: Pick<MemberChoices, "positions">[]): number[][] {
    const n = members.length
    return permutations(n).filter(o => o.every((mi, pos) => !members[mi].positions.length || members[mi].positions.includes(pos)))
}

/** The sub crystalis of crystalis `id` on `main` (the default set when it has no 3). */
export const subsOf = (main: Character, id: number): number[] => {
    const s = main.crysOptions?.[id]?.subCrys
    return s?.length === 3 ? [...s] : [...DEFAULT_SUB_CRYS]
}

/** How many of the set's crystalis carry an SPD sub (the slots the SPD option varies). */
export const spdSlots = (main: Character, crys: number[]) => crys.filter(id => subsOf(main, id).some(x => SPD_VALUE.has(x) && x !== 0)).length

/** The SPD totals to try for one crystalis set (undefined = leave the subs alone). */
function spdTotals(main: Character, m: MemberChoices, crys: number[]): (number | undefined)[] {
    const k = spdSlots(main, crys)
    if (!m.spd.on || !k) return [undefined]
    const lo = Math.max(0, Math.min(m.spd.min, 4 * k)), hi = Math.max(lo, Math.min(m.spd.max, 4 * k))
    return [...Array(hi - lo + 1).keys()].map(i => lo + i)
}

/** The crystalis sets of `m`: the guaranteed ones plus every choice of the free slots from the rest of the pool (none
 *  when more than 3 are guaranteed). */
export function crysSets(m: MemberChoices): number[][] {
    const locked = m.crys.filter(id => m.lockedCrys.includes(id))
    if (locked.length > 3) return []
    const rest = m.crys.filter(id => !locked.includes(id))
    if (locked.length + rest.length <= 3) return [[...locked, ...rest]]
    return combinations(rest, 3 - locked.length).map(c => [...locked, ...c])
}

function memberPicks(main: Character, m: MemberChoices): MemberPick[] {
    const out: MemberPick[] = []
    for (const support of m.supports.length ? m.supports : [null])
        for (const portrait of m.portraits.length ? m.portraits : [''])
            for (const crys of crysSets(m))
                for (const spd of spdTotals(main, m, crys)) out.push({ portrait, support, crys, spd })
    return out
}

/** Picks per member and the number of configs (before support / portrait clashes are dropped). */
export function searchSize(mains: Character[], spec: ConfigSearchSpec): { perMember: number[], total: number } {
    const perMember = spec.members.map((m, i) => memberPicks(mains[i], m).length)
    return { perMember, total: perMember.reduce((t, n) => t * n, Math.max(1, spec.orders.length)) }
}

/** Every config: orders x member picks, without the ones where a support is a team member or two members share a
 *  support or a portrait. */
export function enumerateConfigs(mains: Character[], spec: ConfigSearchSpec, limit = 200_000): SearchConfig[] {
    const picks = spec.members.map((m, i) => memberPicks(mains[i], m))
    const names = new Set(spec.members.map(m => m.name))
    const combos: MemberPick[][] = []
    const rec = (i: number, cur: MemberPick[]) => {
        if (combos.length >= limit) return
        if (i === picks.length) { combos.push(cur); return }
        for (const p of picks[i]) {
            // one of each: a support that is a member, or a support / portrait another member already has, is skipped
            if (p.support && (names.has(p.support) || cur.some(c => c.support === p.support))) continue
            if (p.portrait && cur.some(c => c.portrait === p.portrait)) continue
            rec(i + 1, [...cur, p])
        }
    }
    rec(0, [])
    const orders = spec.orders.length ? spec.orders : [[...spec.members.keys()]]
    const out: SearchConfig[] = []
    for (const order of orders) for (const c of combos) { if (out.length >= limit) break; out.push({ order, picks: c }) }
    return out
}

/** `main` with the SPD sub crystalis of its equipped set summing to `total` (4s first, the rest in the next slot). */
export function withSpdTotal(main: Character, total: number): Character {
    const equipped = Object.entries(main.crysOptions ?? {}).filter(([, o]) => o.useIndex > 0).sort(([, a], [, b]) => a.useIndex - b.useIndex)
    let left = total
    const crysOptions: Character["crysOptions"] = { ...main.crysOptions }
    for (const [id, o] of equipped) {
        const subs = [...(o.subCrys ?? [])]
        const at = subs.findIndex(x => SPD_VALUE.has(x) && x !== 0)
        if (at < 0) continue
        const v = Math.min(4, left)
        left -= v
        subs[at] = SPD_SUB_IDS[v]
        crysOptions[Number(id)] = { ...o, subCrys: subs }
    }
    return { ...main, crysOptions }
}

/** The team slots of `cfg` (in team order). `base`: the page's filled slots by member index; `supports`: by name. */
export function configSlots(base: TeamSlot[], cfg: SearchConfig, supports: Map<string, Character>): TeamSlot[] {
    return cfg.order.map(mi => {
        const slot = base[mi], p = cfg.picks[mi]
        let main = mainWithLoadout(slot.main!, { portrait: p.portrait, crysIds: p.crys })
        // a crystalis the member had no subs for keeps the default (mainWithLoadout); one it had keeps its own
        if (p.spd !== undefined) main = withSpdTotal(main, p.spd)
        const support = p.support === null ? undefined : p.support === slot.support?.name ? slot.support : supports.get(p.support)
        return { ...slot, main, support }
    })
}

/** The member's current pick (what the page has now). */
export function currentPick(slot: TeamSlot): MemberPick {
    const main = slot.main!
    const crys = Object.entries(main.crysOptions ?? {}).filter(([, o]) => o.useIndex > 0).sort(([, a], [, b]) => a.useIndex - b.useIndex).map(([id]) => Number(id))
    return { portrait: main.portrait ?? '', support: slot.support?.name ?? null, crys }
}

/** The SPD total of a crystalis set as the member has it now. */
export function currentSpdTotal(main: Character, crys: number[]): number {
    return crys.reduce((t, id) => t + subsOf(main, id).reduce((s, x) => s + (SPD_VALUE.get(x) ?? 0), 0), 0)
}

export const sameCrys = (a: number[], b: number[]) => a.length === b.length && [...a].sort().join() === [...b].sort().join()

// ---- results ----

export interface ConfigResult {
    index: number
    config: SearchConfig
    seeds: LinkRaidSeedResult[]
    mean: number
    median: number
    min: number
    max: number
    wins: number
    errors: number
}

export function summarize(index: number, config: SearchConfig, seeds: LinkRaidSeedResult[]): ConfigResult {
    const ok = seeds.filter(s => !s.error)
    const d = ok.map(s => s.damage).sort((a, b) => a - b)
    const mid = d.length >> 1
    return {
        index, config, seeds,
        mean: d.length ? d.reduce((t, x) => t + x, 0) / d.length : 0,
        median: !d.length ? 0 : d.length % 2 ? d[mid] : (d[mid - 1] + d[mid]) / 2,
        min: d[0] ?? 0, max: d[d.length - 1] ?? 0,
        wins: ok.filter(s => s.end === "win").length,
        errors: seeds.length - ok.length,
    }
}

// ---- worker pool ----

interface Job { id: number, slots: TeamSlot[], seeds: number[], resolve: (r: LinkRaidSeedResult[] | undefined) => void }

/** Browser: a pool of engine workers playing Link Raid battles against one context (workers/maxDamageWorker.ts). */
export class LinkRaidSearchPool {
    private readonly workers: { w: Worker, busy: boolean, hasContext: boolean, batch: number }[] = []
    private readonly queue: Job[] = []
    private readonly inFlight = new Map<number, Job[]>()
    private nextId = 0
    private nextBatch = 0
    private closed = false

    private readonly context: LinkRaidRunContext
    private readonly onError?: (e: unknown) => void

    constructor(context: LinkRaidRunContext, size = defaultPoolSize(), onError?: (e: unknown) => void) {
        this.context = context
        this.onError = onError
        for (let i = 0; i < size; i++) {
            const w = newMaxDamageWorker()
            const slot = { w, busy: false, hasContext: false, batch: -1 }
            w.onmessage = (e: MessageEvent<RaidRunReply>) => {
                if (e.data?.kind !== "raid") return
                const jobs = this.inFlight.get(e.data.batch) ?? []
                this.inFlight.delete(e.data.batch)
                const byId = new Map(e.data.results.map(s => [s.id, s]))
                for (const j of jobs) {
                    const r = byId.get(j.id)
                    if (r?.error) this.onError?.(r.error)
                    j.resolve(r?.seeds)
                }
                slot.busy = false
                this.pump()
            }
            w.onerror = (e) => {
                this.onError?.(e.message)
                // the batch it was on gets no reply: settle it so the search goes on
                for (const j of this.inFlight.get(slot.batch) ?? []) j.resolve(undefined)
                this.inFlight.delete(slot.batch)
                slot.busy = false
                this.pump()
            }
            this.workers.push(slot)
        }
    }

    get size() { return this.workers.length }

    run(slots: TeamSlot[], seeds: number[]): Promise<LinkRaidSeedResult[] | undefined> {
        if (this.closed) return Promise.resolve(undefined)
        return new Promise(resolve => {
            this.queue.push({ id: this.nextId++, slots, seeds, resolve })
            this.pump()
        })
    }

    private pump() {
        if (this.closed) return
        for (const slot of this.workers) {
            if (slot.busy || !this.queue.length) continue
            // one config (all its seeds) per message: a battle is ~20-200 ms, so a message is long enough
            const jobs = this.queue.splice(0, 1)
            const batch = this.nextBatch++
            this.inFlight.set(batch, jobs)
            slot.busy = true
            slot.batch = batch
            const msg: RaidRunBatch = { kind: "raid", batch, jobs: jobs.map(j => ({ id: j.id, slots: j.slots, seeds: j.seeds })) }
            if (!slot.hasContext) { msg.context = this.context; slot.hasContext = true }
            slot.w.postMessage(msg)
        }
    }

    close() {
        this.closed = true
        for (const s of this.workers) s.w.terminate()
        for (const j of this.queue.splice(0)) j.resolve(undefined)
        for (const jobs of this.inFlight.values()) for (const j of jobs) j.resolve(undefined)
        this.inFlight.clear()
    }
}
