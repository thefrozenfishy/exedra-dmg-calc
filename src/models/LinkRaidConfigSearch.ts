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
    /** By crystalis: the sub slot (0-2) to use as its SPD slot, for a crystalis whose subs have stats but no SPD
     *  (the user picks which sub gives way). See spdSlotOf. */
    spdSlot: Record<number, number>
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
    /** With `spd`: each crystalis' SPD slot (sub index); a crystalis without one keeps its subs. */
    spdSlots?: Record<number, number>
    /** With `spd`: the set's SPD slots could not reach the member's range (`spd` is the set's maximum). */
    spdCapped?: boolean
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

const isSpd = (x: number) => SPD_VALUE.has(x) && x !== 0
/** Subs never filled in: nothing saved (the default set is used, SPD in slot 0) or all empty. */
export const blankSubs = (main: Character, id: number) => {
    const s = main.crysOptions?.[id]?.subCrys
    return !s || s.length !== 3 || s.every(x => !x)
}

/** The sub slot the SPD option varies on crystalis `id`: the slot the user picked, else its SPD sub, else slot 0 when its
 *  subs were never filled in; -1 = none (stats but no SPD, and no slot picked: the user is asked to pick one). */
export function spdSlotOf(main: Character, m: Pick<MemberChoices, "spdSlot">, id: number): number {
    const picked = m.spdSlot?.[id]
    if (picked !== undefined && picked >= 0 && picked < 3) return picked
    const subs = subsOf(main, id)
    const at = subs.findIndex(isSpd)
    if (at >= 0) return at
    return blankSubs(main, id) ? 0 : -1
}

/** How many of the set's crystalis have an SPD slot (the slots the SPD option varies). */
export const spdSlots = (main: Character, m: Pick<MemberChoices, "spdSlot">, crys: number[]) => crys.filter(id => spdSlotOf(main, m, id) >= 0).length

/** The SPD totals to try for one crystalis set, capped at what its SPD slots can hold (4 each). */
function spdTotals(main: Character, m: MemberChoices, crys: number[]): Pick<MemberPick, "spd" | "spdSlots" | "spdCapped">[] {
    if (!m.spd.on) return [{}]
    const slots: Record<number, number> = {}
    for (const id of crys) { const at = spdSlotOf(main, m, id); if (at >= 0) slots[id] = at }
    const cap = 4 * Object.keys(slots).length
    const lo = Math.max(0, Math.min(m.spd.min, cap)), hi = Math.max(lo, Math.min(m.spd.max, cap))
    return [...Array(hi - lo + 1).keys()].map(i => ({ spd: lo + i, spdSlots: slots, spdCapped: m.spd.max > cap || undefined }))
}

/** With SPD subs on: the member's crystalis sets that cannot reach the top of its range, and the crystalis in them with
 *  stats but no SPD slot (a pick would fix it). */
export function spdShortfall(main: Character, m: MemberChoices): { sets: number, total: number, noSlot: number[] } {
    if (!m.spd.on) return { sets: 0, total: 0, noSlot: [] }
    const sets = crysSets(m)
    const short = sets.filter(c => 4 * spdSlots(main, m, c) < m.spd.max)
    const noSlot = [...new Set(short.flat())].filter(id => spdSlotOf(main, m, id) < 0)
    return { sets: short.length, total: sets.length, noSlot }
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
                for (const sp of spdTotals(main, m, crys)) out.push({ portrait, support, crys, ...sp })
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

/** `main` with the SPD subs of its equipped set summing to `total` (4s first, the rest in the next slot). `slots`: each
 *  crystalis' SPD slot (sub index); without it, the slot holding an SPD sub. A crystalis with no slot keeps its subs. */
export function withSpdTotal(main: Character, total: number, slots?: Record<number, number>): Character {
    const equipped = Object.entries(main.crysOptions ?? {}).filter(([, o]) => o.useIndex > 0).sort(([, a], [, b]) => a.useIndex - b.useIndex)
    let left = total
    const crysOptions: Character["crysOptions"] = { ...main.crysOptions }
    for (const [id, o] of equipped) {
        const subs = [...(o.subCrys ?? [])]
        while (subs.length < 3) subs.push(0)
        const at = slots ? slots[Number(id)] ?? -1 : subs.findIndex(isSpd)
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
        if (p.spd !== undefined) main = withSpdTotal(main, p.spd, p.spdSlots)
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
    /** Dropped by the racing after this many seeds (clearly behind the leader); its numbers are over those seeds only. */
    pruned?: number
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

// ---- racing: drop configs that are clearly behind before playing all their seeds ----
// Every config plays the first few seeds; after each round, a config whose damage is clearly below the round's leader on
// the SAME seeds (paired differences: both teams saw the same seeds, so seed luck mostly cancels) is dropped; the rest
// play the next round (3 -> 6 -> 12 -> ... -> all seeds). "Clearly" = a one-sided t-test on the per-seed differences.

export type PruneMode = "off" | "careful" | "fast"

/** Seed counts after which configs are compared (the last one is all seeds). */
export function raceRounds(n: number, mode: PruneMode): number[] {
    if (mode === "off" || n <= 3) return [n]
    const out: number[] = []
    for (let t = 3; t < n; t *= 2) out.push(t)
    out.push(n)
    return out
}

// one-sided Student t quantiles by degrees of freedom: careful = 99%, fast = 95%
const T99: [number, number][] = [[1, 31.82], [2, 6.96], [3, 4.54], [4, 3.75], [5, 3.36], [7, 3.0], [10, 2.76], [15, 2.6], [20, 2.53], [30, 2.46], [Infinity, 2.33]]
const T95: [number, number][] = [[1, 6.31], [2, 2.92], [3, 2.35], [4, 2.13], [5, 2.02], [7, 1.89], [10, 1.81], [15, 1.75], [20, 1.72], [30, 1.70], [Infinity, 1.645]]
const tQuantile = (df: number, mode: PruneMode) => (mode === "fast" ? T95 : T99).find(([d]) => df <= d)![1]

export interface RaceEntry { index: number, config: SearchConfig, seeds: LinkRaidSeedResult[], pruned?: number, keep?: boolean }

const meanOf = (xs: number[]) => xs.reduce((t, x) => t + x, 0) / Math.max(1, xs.length)

/** After every live entry has `t` seeds: mark the ones clearly behind the leader (`keep` entries never go). */
export function pruneBehind(entries: RaceEntry[], t: number, mode: PruneMode) {
    if (mode === "off") return
    const live = entries.filter(e => !e.pruned && e.seeds.length >= t)
    const dmg = (e: RaceEntry) => e.seeds.slice(0, t)
    const leader = live.reduce<RaceEntry | undefined>((b, e) => !b || meanOf(dmg(e).filter(s => !s.error).map(s => s.damage))
        > meanOf(dmg(b).filter(s => !s.error).map(s => s.damage)) ? e : b, undefined)
    if (!leader) return
    const lead = dmg(leader)
    for (const e of live) {
        if (e === leader || e.keep) continue
        const d: number[] = []
        dmg(e).forEach((s, i) => { if (!s.error && !lead[i]?.error) d.push(s.damage - lead[i].damage) })
        if (d.length < 2) continue
        const m = meanOf(d)
        const sd = Math.sqrt(d.reduce((a, x) => a + (x - m) ** 2, 0) / (d.length - 1))
        // behind with confidence: even the optimistic end of the difference stays below 0
        if (m + tQuantile(d.length - 1, mode) * sd / Math.sqrt(d.length) < 0) e.pruned = t
    }
}

// ---- best guesses first: an additive model of the options ----
/** The options a config is made of, as keys (one per member choice and the order). */
function features(c: SearchConfig): string[] {
    const out = [`o:${c.order.join()}`]
    c.picks.forEach((p, mi) => {
        out.push(`p${mi}:${p.portrait}`, `s${mi}:${p.support}`, `v${mi}:${p.spd ?? ""}`)
        for (const id of p.crys) out.push(`c${mi}:${id}`)
    })
    return out
}

/** `todo` sorted by predicted damage: each option's average effect over the configs played so far (`played`, with their
 *  mean damage), summed. Options not seen yet count as average. */
export function predictOrder(played: { config: SearchConfig, mean: number }[], todo: SearchConfig[]): SearchConfig[] {
    if (!played.length) return todo
    const overall = meanOf(played.map(x => x.mean))
    const sum = new Map<string, [number, number]>()
    for (const x of played) for (const f of features(x.config)) {
        const a = sum.get(f) ?? [0, 0]
        sum.set(f, [a[0] + x.mean, a[1] + 1])
    }
    const effect = (f: string) => { const a = sum.get(f); return a ? a[0] / a[1] - overall : 0 }
    const score = new Map(todo.map(c => [c, features(c).reduce((t, f) => t + effect(f), 0)]))
    return [...todo].sort((a, b) => score.get(b)! - score.get(a)!)
}

// ---- worker pool ----

interface Job { id: number, slots: TeamSlot[], seeds: number[], resolve: (r: LinkRaidSeedResult[] | undefined) => void }

/** Browser: a pool of engine workers playing Link Raid battles against one context (workers/maxDamageWorker.ts). */
type PoolWorker = { w: Worker, busy: boolean, hasContext: boolean, batch: number, retire: boolean }

/** The most workers the search may use: every logical core but one for the page. */
export const maxPoolSize = () => Math.max(1, (typeof navigator !== "undefined" ? navigator.hardwareConcurrency || 2 : 2) - 1)

/** Browser: a pool of engine workers playing Link Raid battles against one context (workers/maxDamageWorker.ts). The
 *  number of workers (= CPU cores used) can change while it runs (`resize`: a busy worker leaves after its config), and
 *  it can be paused (the configs being played finish, no new ones start). */
export class LinkRaidSearchPool {
    private readonly workers: PoolWorker[] = []
    private readonly queue: Job[] = []
    private readonly inFlight = new Map<number, Job[]>()
    private nextId = 0
    private nextBatch = 0
    private closed = false
    private paused = false

    private readonly context: LinkRaidRunContext
    private readonly onError?: (e: unknown) => void

    constructor(context: LinkRaidRunContext, size = defaultPoolSize(), onError?: (e: unknown) => void) {
        this.context = context
        this.onError = onError
        this.resize(size)
    }

    /** Workers that will keep taking configs. */
    get size() { return this.workers.filter(s => !s.retire).length }

    resize(size: number) {
        if (this.closed) return
        const want = Math.max(1, Math.min(maxPoolSize(), Math.round(size) || 1))
        const active = this.workers.filter(s => !s.retire)
        // fewer: idle ones go now, busy ones after the config they are on
        for (const slot of active.slice(want)) {
            slot.retire = true
            if (!slot.busy) this.drop(slot)
        }
        for (let i = active.length; i < want; i++) this.spawn()
        this.pump()
    }

    setPaused(paused: boolean) {
        this.paused = paused
        this.pump()
    }

    private spawn() {
        const w = newMaxDamageWorker()
        const slot: PoolWorker = { w, busy: false, hasContext: false, batch: -1, retire: false }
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
            this.settle(slot)
        }
        w.onerror = (e) => {
            this.onError?.(e.message)
            // the batch it was on gets no reply: settle it so the search goes on
            for (const j of this.inFlight.get(slot.batch) ?? []) j.resolve(undefined)
            this.inFlight.delete(slot.batch)
            this.settle(slot)
        }
        this.workers.push(slot)
    }

    private settle(slot: PoolWorker) {
        slot.busy = false
        if (slot.retire) this.drop(slot)
        this.pump()
    }

    private drop(slot: PoolWorker) {
        slot.w.terminate()
        const i = this.workers.indexOf(slot)
        if (i >= 0) this.workers.splice(i, 1)
    }

    run(slots: TeamSlot[], seeds: number[]): Promise<LinkRaidSeedResult[] | undefined> {
        if (this.closed) return Promise.resolve(undefined)
        return new Promise(resolve => {
            this.queue.push({ id: this.nextId++, slots, seeds, resolve })
            this.pump()
        })
    }

    private pump() {
        if (this.closed || this.paused) return
        for (const slot of this.workers) {
            if (slot.busy || slot.retire || !this.queue.length) continue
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
        this.workers.length = 0
        for (const j of this.queue.splice(0)) j.resolve(undefined)
        for (const jobs of this.inFlight.values()) for (const j of jobs) j.resolve(undefined)
        this.inFlight.clear()
    }
}
