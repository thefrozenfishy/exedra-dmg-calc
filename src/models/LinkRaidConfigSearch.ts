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
    /** `values`: the totals to try as a list ("1-4,8,12"); without it min..max (every `step`). */
    spd: { on: boolean, min: number, max: number, step?: number, values?: string }
    /** By crystalis: the sub slot (0-2) to use as its SPD slot, for a crystalis whose subs have stats but no SPD
     *  (the user picks which sub gives way). See spdSlotOf. */
    spdSlot: Record<number, number>
    /** Other kioku tried in this member's place (only on a team member's own entry), each with its own options. Configs
     *  pick one kioku per place: the member itself or one of these (MemberPick.kioku). */
    alts?: MemberChoices[]
    /** Test every crystalis with these 3 sub crystalis instead of its own (0 = empty sub); the SPD option then varies
     *  their SPD sub (or the sub picked in `spdSlot`). Unset = each crystalis' own subs. */
    subsAll?: number[]
}

/** Whether `m` tests every crystalis with the same subs. */
export const hasSubsAll = (m: Pick<MemberChoices, "subsAll">) => m.subsAll?.length === 3

/** The kioku that can stand in member `m`'s place: the member itself, then its alternatives. */
export const candidatesOf = (m: MemberChoices): MemberChoices[] => [m, ...(m.alts ?? [])]

/** A kioku by name (the roster), for the alternatives; the team members' own mains come from the team. */
export type MainOf = (name: string) => Character | undefined

export interface ConfigSearchSpec {
    members: MemberChoices[]
    /** Orders to try: each a permutation of member indices (position -> member). */
    orders: number[][]
}

export interface MemberPick {
    /** An alternative kioku in this member's place (MemberChoices.alts); undefined = the team member itself. */
    kioku?: string
    portrait: string
    support: string | null
    crys: number[]
    /** Total SPD from the SPD sub crystalis (undefined = as the crystalis have them). */
    spd?: number
    /** The subs every crystalis gets (MemberChoices.subsAll), before the SPD option. */
    subs?: number[]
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

type SubsChoice = Pick<MemberChoices, "spdSlot" | "subsAll">
/** The subs crystalis `id` is tested with: the member's "same subs on every crystalis", else its own. */
export const testSubsOf = (main: Character, m: Pick<MemberChoices, "subsAll">, id: number): number[] => hasSubsAll(m) ? [...m.subsAll!] : subsOf(main, id)

/** The sub slot the SPD option varies on crystalis `id`: the slot the user picked, else its SPD sub, else slot 0 when its
 *  subs were never filled in; -1 = none (stats but no SPD, and no slot picked: the user is asked to pick one). With the
 *  same subs on every crystalis, one pick (key 0 in spdSlot) holds for all of them. */
export function spdSlotOf(main: Character, m: SubsChoice, id: number): number {
    const picked = m.spdSlot?.[hasSubsAll(m) ? 0 : id]
    if (picked !== undefined && picked >= 0 && picked < 3) return picked
    const subs = testSubsOf(main, m, id)
    const at = subs.findIndex(isSpd)
    if (at >= 0) return at
    return (hasSubsAll(m) ? subs.every(x => !x) : blankSubs(main, id)) ? 0 : -1
}

/** How many of the set's crystalis have an SPD slot (the slots the SPD option varies). */
export const spdSlots = (main: Character, m: SubsChoice, crys: number[]) => crys.filter(id => spdSlotOf(main, m, id) >= 0).length

/** The SPD totals to try for one crystalis set, capped at what its SPD slots can hold (4 each). */
function spdTotals(main: Character, m: MemberChoices, crys: number[]): Pick<MemberPick, "spd" | "spdSlots" | "spdCapped">[] {
    if (!m.spd.on) return [{}]
    const slots: Record<number, number> = {}
    for (const id of crys) { const at = spdSlotOf(main, m, id); if (at >= 0) slots[id] = at }
    const cap = 4 * Object.keys(slots).length
    const lo = Math.max(0, Math.min(m.spd.min, cap)), hi = Math.max(lo, Math.min(m.spd.max, cap))
    const listed = parseSpdList(m.spd.values)
    if (listed) {
        // the listed totals; one the set can't reach is tried at its maximum (once)
        const totals = [...new Set(listed.map(v => Math.min(v, cap)))]
        return totals.map(spd => ({ spd, spdSlots: slots, spdCapped: listed.some(v => v > cap) || undefined }))
    }
    // every `step` from the lowest (step 4: whole SPD +4 subs, e.g. 0 / 4 / 8 / 12)
    const step = Math.max(1, Math.round(m.spd.step ?? 1) || 1)
    const totals: number[] = []
    for (let v = lo; v <= hi; v += step) totals.push(v)
    return totals.map(spd => ({ spd, spdSlots: slots, spdCapped: m.spd.max > cap || undefined }))
}

/** SPD totals written as a list: numbers and ranges, e.g. "1-4,8,12" -> 1 2 3 4 8 12 (0-12, sorted, no repeats).
 *  undefined when empty or nothing readable (then min..max is used). */
export function parseSpdList(text?: string): number[] | undefined {
    if (!text?.trim()) return undefined
    const out = new Set<number>()
    for (const part of text.replace(/\s*-\s*/g, "-").split(/[,;\s]+/)) {
        const r = part.match(/^(\d+)\s*-\s*(\d+)$/)
        if (r) {
            const a = Number(r[1]), b = Number(r[2])
            for (let v = Math.min(a, b); v <= Math.max(a, b); v++) out.add(v)
        } else if (/^\d+$/.test(part)) out.add(Number(part))
    }
    const vals = [...out].filter(v => v >= 0 && v <= 12).sort((a, b) => a - b)
    return vals.length ? vals : undefined
}

/** The highest SPD total the member's SPD option asks for. */
export const spdMaxWanted = (m: Pick<MemberChoices, "spd">) => { const l = parseSpdList(m.spd.values); return l ? l[l.length - 1] : m.spd.max }


/** With SPD subs on: the member's crystalis sets that cannot reach the top of its range, and the crystalis in them with
 *  stats but no SPD slot (a pick would fix it). */
export function spdShortfall(main: Character, m: MemberChoices): { sets: number, total: number, noSlot: number[] } {
    if (!m.spd.on) return { sets: 0, total: 0, noSlot: [] }
    const sets = crysSets(m)
    const short = sets.filter(c => 4 * spdSlots(main, m, c) < spdMaxWanted(m))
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

/** The picks of one kioku's options (`kioku`: set for an alternative). */
export function memberPicks(main: Character, m: MemberChoices, kioku?: string): MemberPick[] {
    const out: MemberPick[] = []
    for (const support of m.supports.length ? m.supports : [null])
        for (const portrait of m.portraits.length ? m.portraits : [''])
            for (const crys of crysSets(m))
                for (const sp of spdTotals(main, m, crys))
                    out.push({ ...(kioku ? { kioku } : {}), portrait, support, crys, ...(hasSubsAll(m) ? { subs: [...m.subsAll!] } : {}), ...sp })
    return out
}

/** Every pick of member place `i`: the member's own options, then each alternative kioku's (an alternative missing from
 *  the roster is left out). */
function placePicks(mains: Character[], m: MemberChoices, i: number, mainOf?: MainOf): MemberPick[] {
    const out = memberPicks(mains[i], m)
    for (const a of m.alts ?? []) {
        const main = mainOf?.(a.name)
        if (main) out.push(...memberPicks(main, a, a.name))
    }
    return out
}

/** The kioku a pick puts in member place `i`. */
export const pickName = (spec: Pick<ConfigSearchSpec, "members">, i: number, p: MemberPick) => p.kioku ?? spec.members[i].name

/** Picks per member place and the number of configs (before support / portrait / kioku clashes are dropped). */
export function searchSize(mains: Character[], spec: ConfigSearchSpec, mainOf?: MainOf): { perMember: number[], total: number } {
    const perMember = spec.members.map((m, i) => placePicks(mains, m, i, mainOf).length)
    return { perMember, total: perMember.reduce((t, n) => t * n, Math.max(1, spec.orders.length)) }
}

/** Every config: orders x member picks, without the ones where a kioku stands in two places, a support is one of the
 *  config's kioku, or two places share a support or a portrait. */
export function enumerateConfigs(mains: Character[], spec: ConfigSearchSpec, limit = 200_000, mainOf?: MainOf): SearchConfig[] {
    const picks = spec.members.map((m, i) => placePicks(mains, m, i, mainOf))
    const combos: MemberPick[][] = []
    const rec = (i: number, cur: MemberPick[], names: string[]) => {
        if (combos.length >= limit) return
        if (i === picks.length) {
            // a support that is one of this config's kioku (known only once every place is picked)
            if (!cur.some(c => c.support && names.includes(c.support))) combos.push(cur)
            return
        }
        for (const p of picks[i]) {
            const name = pickName(spec, i, p)
            // one of each: a kioku, a support or a portrait another place already has
            if (names.includes(name) || (p.support && (p.support === name || names.includes(p.support)))) continue
            if (p.support && cur.some(c => c.support === p.support)) continue
            if (p.portrait && cur.some(c => c.portrait === p.portrait)) continue
            rec(i + 1, [...cur, p], [...names, name])
        }
    }
    rec(0, [], [])
    const orders = spec.orders.length ? spec.orders : [[...spec.members.keys()]]
    const out: SearchConfig[] = []
    for (const order of orders) for (const c of combos) { if (out.length >= limit) break; out.push({ order, picks: c }) }
    return out
}

/** Whether one pick per place makes a valid team: no kioku twice, no support or portrait twice, no support that is one of
 *  the config's kioku. */
export function validPicks(spec: Pick<ConfigSearchSpec, "members">, picks: MemberPick[]): boolean {
    return !clashOf(spec, picks)
}

/** Why one pick per place is not a valid team (undefined = valid). */
export type Clash = "kioku" | "support" | "supportPlays" | "portrait"
export function clashOf(spec: Pick<ConfigSearchSpec, "members">, picks: MemberPick[]): Clash | undefined {
    const names = picks.map((p, i) => pickName(spec, i, p))
    if (new Set(names).size !== names.length) return "kioku"
    const sup = picks.map(p => p.support).filter((x): x is string => !!x)
    if (sup.some(x => names.includes(x))) return "supportPlays"
    if (new Set(sup).size !== sup.length) return "support"
    const por = picks.map(p => p.portrait).filter(Boolean)
    return new Set(por).size === por.length ? undefined : "portrait"
}

/** Every config of the options without building the list: config `n` (0 <= n < total) is worked out from n as a number
 *  with one digit per choice. The most impactful choices change fastest, so the first configs of a search already try
 *  them (with the current gear: every option list starts with what the team has now): the kioku of each place, then the
 *  supports, the portraits, the crystalis (set + SPD), and the order last. A place's kioku have their own option lists, so a
 *  digit runs to the longest one; past a kioku's own list `at` gives undefined, as for a clash (validPicks). */
export interface ConfigSpace {
    total: number, at(n: number): SearchConfig | undefined, places: MemberPick[][], orders: number[][]
    /** Like `at`, with why a number gives no config: past a kioku's own lists ("unused", not a real combination) or a clash. */
    explain(n: number): { config?: SearchConfig, why?: Clash | "unused" }
    /** The share of the numbers (any stretch of them: the kioku digits change fastest) that are real combinations of
     *  options still alive: not past a kioku's own lists, not a dead team (`deadTeam`, the kioku names by place) and not a
     *  dead option (`deadOption`, scoutGroups' option keys). Clashes are not counted out. */
    liveFraction(deadTeam: (team: string) => boolean, deadOption: (key: string) => boolean): number
}
interface CandidateDims { kioku?: string, supports: (string | null)[], portraits: string[], gear: Pick<MemberPick, "crys" | "subs" | "spd" | "spdSlots" | "spdCapped">[] }
function candidateDims(main: Character, m: MemberChoices, kioku?: string): CandidateDims {
    const gear: CandidateDims["gear"] = []
    for (const crys of crysSets(m))
        for (const sp of spdTotals(main, m, crys)) gear.push({ crys, ...(hasSubsAll(m) ? { subs: [...m.subsAll!] } : {}), ...sp })
    return { kioku, supports: m.supports.length ? m.supports : [null], portraits: m.portraits.length ? m.portraits : [''], gear }
}
export function configSpace(mains: Character[], spec: ConfigSearchSpec, mainOf?: MainOf): ConfigSpace {
    const orders = spec.orders.length ? spec.orders : [[...spec.members.keys()]]
    // by place: its kioku (the member, then the alternatives found in the roster), each with its option lists
    const cands: CandidateDims[][] = spec.members.map((m, i) => {
        const out = [candidateDims(mains[i], m)]
        for (const a of m.alts ?? []) { const main = mainOf?.(a.name); if (main) out.push(candidateDims(main, a, a.name)) }
        return out
    })
    const longest = (i: number, f: (c: CandidateDims) => number) => Math.max(1, ...cands[i].map(f))
    // the digits, fastest first: [place, what, size]
    type Dim = "k" | "s" | "p" | "g"
    const digits: [number, Dim, number][] = []
    for (const [d, f] of [["k", () => 0], ["s", (c: CandidateDims) => c.supports.length], ["p", (c: CandidateDims) => c.portraits.length],
        ["g", (c: CandidateDims) => c.gear.length]] as [Dim, (c: CandidateDims) => number][])
        cands.forEach((cs, i) => {
            const size = d === "k" ? cs.length : longest(i, f)
            if (size > 1) digits.push([i, d, size])
        })
    const total = digits.reduce((t, [, , size]) => t * size, orders.length)
    // the flat pick lists (for inSpace)
    const places = spec.members.map((m, i) => placePicks(mains, m, i, mainOf))
    const explain = (n: number): { config?: SearchConfig, why?: Clash | "unused" } => {
        if (n < 0 || n >= total || !Number.isFinite(n)) return { why: "unused" }
        const pick = cands.map(() => ({ k: 0, s: 0, p: 0, g: 0 }))
        let rest = n
        for (const [i, d, size] of digits) {
            pick[i][d] = rest % size
            rest = Math.floor(rest / size)
        }
        const picks: MemberPick[] = new Array(cands.length)
        for (let i = 0; i < cands.length; i++) {
            const c = cands[i][pick[i].k], q = pick[i]
            // past this kioku's own lists
            if (q.s >= c.supports.length || q.p >= c.portraits.length || q.g >= c.gear.length) return { why: "unused" }
            const g = c.gear[q.g]
            // (the same fields in the same order as memberPicks: picks are compared as JSON)
            picks[i] = { ...(c.kioku ? { kioku: c.kioku } : {}), portrait: c.portraits[q.p], support: c.supports[q.s], crys: g.crys,
                ...(g.subs ? { subs: g.subs } : {}), ...(g.spd !== undefined ? { spd: g.spd, spdSlots: g.spdSlots, spdCapped: g.spdCapped } : {}) }
        }
        const why = clashOf(spec, picks)
        return why ? { why } : { config: { order: orders[rest], picks } }
    }
    const kSize = cands.map(cs => cs.length)
    const sMax = cands.map((_, i) => longest(i, c => c.supports.length))
    const pMax = cands.map((_, i) => longest(i, c => c.portraits.length))
    const gMax = cands.map((_, i) => longest(i, c => c.gear.length))
    const nameOf = (i: number, c: CandidateDims) => c.kioku ?? spec.members[i].name
    const teams = kSize.reduce((t, k) => t * k, 1)
    const liveFraction = (deadTeam: (team: string) => boolean, deadOption: (key: string) => boolean) => {
        // by place and kioku: the share of its support / portrait / gear digits that is alive
        const f = cands.map((cs, i) => cs.map(c => {
            const name = nameOf(i, c)
            const sup = c.supports.filter(x => !deadOption(`s${i}:${name}:${x}`)).length
            const por = c.portraits.filter(x => !deadOption(`p${i}:${name}:${x}`)).length
            return (sup / sMax[i]) * (por / pMax[i]) * (c.gear.length / gMax[i])
        }))
        // every team (one kioku per place), unless there are too many to go through: then teams are not counted out
        if (teams > 50_000) return f.reduce((t, xs) => t * xs.reduce((a, x) => a + x, 0) / xs.length, 1)
        let sum = 0
        const rec = (i: number, names: string[], prod: number) => {
            if (prod === 0) return
            if (i === cands.length) { if (!deadTeam(names.join("|"))) sum += prod; return }
            cands[i].forEach((c, k) => rec(i + 1, [...names, nameOf(i, c)], prod * f[i][k]))
        }
        rec(0, [], 1)
        return sum / teams
    }
    return { total, places, orders, explain, liveFraction, at: (n: number) => explain(n).config }
}

/** Whether `c` is one of the configs of `space` (its order and every pick are among the options). */
export function inSpace(space: ConfigSpace, c: SearchConfig): boolean {
    const key = (p: MemberPick) => JSON.stringify(p)
    return space.orders.some(o => o.join() === c.order.join()) && c.picks.length === space.places.length
        && c.picks.every((p, i) => space.places[i].some(q => key(q) === key(p)))
}

/** `main` with the SPD subs of its equipped set summing to `total` (4s first, the rest in the next slot). `slots`: each
 *  crystalis' SPD slot (sub index); without it, the slot holding an SPD sub. A crystalis with no slot keeps its subs. A slot
 *  that gets no SPD keeps the sub it had when that was not SPD (an "SPD in" slot: the healing sub stays healing), else
 *  is left empty. */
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
        if (v > 0 || isSpd(subs[at])) subs[at] = SPD_SUB_IDS[v]
        crysOptions[Number(id)] = { ...o, subCrys: subs }
    }
    return { ...main, crysOptions }
}

/** The team slots of `cfg` (in team order). `base`: the page's filled slots by member index; `supports`: by name;
 *  `mainOf`: an alternative kioku (the roster). An alternative keeps the place's slot settings. */
export function configSlots(base: TeamSlot[], cfg: SearchConfig, supports: Map<string, Character>, mainOf?: MainOf): TeamSlot[] {
    return cfg.order.map(mi => {
        const slot = base[mi], p = cfg.picks[mi]
        const own = p.kioku ? mainOf?.(p.kioku) : slot.main
        if (!own) throw new Error(`${p.kioku} is not in the roster`)
        let main = mainWithLoadout(own, { portrait: p.portrait, crysIds: p.crys })
        // the same subs on every crystalis of the set (MemberChoices.subsAll)
        if (p.subs?.length === 3) main = { ...main, crysOptions: Object.fromEntries(Object.entries(main.crysOptions)
            .map(([id, o]) => [id, o.useIndex > 0 ? { ...o, subCrys: [...p.subs!] } : o])) }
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

/** off: every seed; careful / fast: drop configs clearly behind the leader (99% / 95% sure); scout: fast + skip whole teams
 *  and options that are far behind (scoutSkip), to scout a huge search for what to look into later. */
export type PruneMode = "off" | "careful" | "fast" | "scout"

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
const tQuantile = (df: number, mode: PruneMode) => (mode === "careful" ? T99 : T95).find(([d]) => df <= d)![1]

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

/** Whether `seeds` (first `t`) are clearly behind `lead` on the same seeds: a one-sided t-test on the per-seed
 *  differences (careful 99%, fast 95%). */
export function clearlyBehind(seeds: LinkRaidSeedResult[], lead: LinkRaidSeedResult[], t: number, mode: PruneMode): boolean {
    if (mode === "off") return false
    const d: number[] = []
    seeds.slice(0, t).forEach((s, i) => { if (!s.error && lead[i] && !lead[i].error) d.push(s.damage - lead[i].damage) })
    if (d.length < 2) return false
    const m = meanOf(d)
    const sd = Math.sqrt(d.reduce((a, x) => a + (x - m) ** 2, 0) / (d.length - 1))
    return m + tQuantile(d.length - 1, mode) * sd / Math.sqrt(d.length) < 0
}

// ---- scout: skip whole groups that are far behind ----
// A team (the kioku in each place) or one option of one kioku in one place (its support, its portrait) whose best config is
// far below the leader after a few configs is not played further: gear rarely makes up a gap that big. Gear can still
// move a team a lot (SPD thresholds: x2.4 seen), hence the wide margins.
export const SCOUT = { team: { min: 3, ratio: 0.4 }, option: { min: 5, ratio: 0.6 } }
export type ScoutSkip = "weakTeam" | "weakOption"

/** The groups a config belongs to: its team, and each place's support and portrait (with that place's kioku). */
export function scoutGroups(spec: Pick<ConfigSearchSpec, "members">, c: SearchConfig): { team: string, options: string[] } {
    const names = c.picks.map((p, i) => pickName(spec, i, p))
    return {
        team: names.join("|"),
        options: c.picks.flatMap((p, i) => [`s${i}:${names[i]}:${p.support}`, `p${i}:${names[i]}:${p.portrait}`]),
    }
}

/** Best mean and count per group, over the configs finished (played or dropped) so far. */
export class ScoutStats {
    private readonly g = new Map<string, { n: number, best: number }>()
    add(groups: { team: string, options: string[] }, mean: number) {
        for (const k of [groups.team, ...groups.options]) {
            const x = this.g.get(k) ?? { n: 0, best: -Infinity }
            x.n++
            x.best = Math.max(x.best, mean)
            this.g.set(k, x)
        }
    }
    /** A team (scoutGroups' team key) far behind the leader's mean `lead`. */
    teamDead(team: string, lead: number): boolean {
        const t = this.g.get(team)
        return lead > 0 && !!t && t.n >= SCOUT.team.min && t.best < SCOUT.team.ratio * lead
    }
    /** An option (scoutGroups' option key) far behind the leader's mean `lead`. */
    optionDead(key: string, lead: number): boolean {
        const o = this.g.get(key)
        return lead > 0 && !!o && o.n >= SCOUT.option.min && o.best < SCOUT.option.ratio * lead
    }
    /** Why a config with these groups need not be played (the leader's mean `lead`), if so. */
    skip(groups: { team: string, options: string[] }, lead: number): ScoutSkip | undefined {
        if (this.teamDead(groups.team, lead)) return "weakTeam"
        return groups.options.some(k => this.optionDead(k, lead)) ? "weakOption" : undefined
    }
}

// ---- best guesses first: an additive model of the options ----
/** The options a config is made of, as keys (one per member choice and the order). */
function features(c: SearchConfig): string[] {
    const out = [`o:${c.order.join()}`]
    c.picks.forEach((p, mi) => {
        // an alternative kioku's options are its own (keyed with it)
        const k = `${mi}:${p.kioku ?? ""}`
        out.push(`k${k}`, `p${k}:${p.portrait}`, `s${k}:${p.support}`, `v${k}:${p.spd ?? ""}`)
        for (const id of p.crys) out.push(`c${k}:${id}`)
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

/** The same model, kept up to date as configs finish (for a streamed search: only running sums, no list of configs). */
export class OptionModel {
    private readonly sum = new Map<string, [number, number]>()
    private total = 0
    private count = 0
    add(c: SearchConfig, mean: number) {
        this.total += mean
        this.count++
        for (const f of features(c)) {
            const a = this.sum.get(f) ?? [0, 0]
            a[0] += mean
            a[1]++
            this.sum.set(f, a)
        }
    }
    /** Predicted damage above (or below) the average so far. */
    score(c: SearchConfig): number {
        if (!this.count) return 0
        const overall = this.total / this.count
        return features(c).reduce((t, f) => { const a = this.sum.get(f); return t + (a ? a[0] / a[1] - overall : 0) }, 0)
    }
}

// ---- worker pool ----

/** `slots` may be a function: the team is then built only when a worker takes the job (a big search queues every config
 *  at once, and a built team is tens of KB). */
interface Job { id: number, slots: TeamSlot[] | (() => TeamSlot[]), seeds: number[], resolve: (r: LinkRaidSeedResult[] | undefined) => void }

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

    run(slots: TeamSlot[] | (() => TeamSlot[]), seeds: number[]): Promise<LinkRaidSeedResult[] | undefined> {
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
            let built: TeamSlot[]
            try { built = typeof jobs[0].slots === "function" ? jobs[0].slots() : jobs[0].slots } catch (e) {
                this.onError?.(e)
                jobs[0].resolve(undefined)
                continue
            }
            const batch = this.nextBatch++
            this.inFlight.set(batch, jobs)
            slot.busy = true
            slot.batch = batch
            const msg: RaidRunBatch = { kind: "raid", batch, jobs: [{ id: jobs[0].id, slots: built, seeds: jobs[0].seeds }] }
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
