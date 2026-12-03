// localStorage cache of the Kioku Grid's battle-engine charts (models/LuxBench.ts). The bench uses fixed seeds, so the
// same character at the same levels in the same setup always gives the same numbers: only characters that are new or
// changed have to be simulated again.
//
// Bump LUX_BENCH_VERSION whenever the engine or the bench changes the numbers; older entries are then dropped.
//
// Precalculated results (scripts/sim/benchPrecalc.ts -> public/bench-precalc.json) are shipped with the site: the page
// reads a character from there first, so only characters missing from it (or a file of another LUX_BENCH_VERSION) are
// simulated in the visitor's browser.
import type { BenchRow } from "../models/LuxBench"

export const LUX_BENCH_VERSION = 33 // 8: expected-crit battles, battle length toggle; 9: Average Damage ailment immunity; 10: A0 Lux fillers; 11: element-identity dealers hit in that element; 12: Average Damage per AV; 13: EX crys, instant effects with a turn count, poison count conditions, kit special cases; 14: A0 Lux dealer in the buff chart; 15: role-identity Lux dealers get the average 5 star stats of that role; 16: Breaker included; 17: attacker chart baseline per role; 18: 1:1 engine (game-data dummies, rolled crits); 19: no filler Lux, adaptive seeds, expected-crit mod; 20: 5-unit teams again, expected crits unless a kit reacts to crits (then 10 rolled seeds); 21: Max Damage keeps who-may-hold conditions (role / element / unique buff); 22: Max Damage evaluates enemy / ally count conditions; 23: vortex always pops, one vortex per vortex user; 24: a vortex owner gets its own self buffs; 25: DoT ailments given and popped by IMM_SLIP_DMG; 26: ailment conditions 112/305/309 detected (Sacred Gift, ...), Max Damage enemies carry Weakness/Stun for real, Max Burst immunities like Average Damage, Average Damage dummies start unbroken (first hit breaks them); 27: battle-start passive order kit -> portrait -> support -> crystalis; 28: attacker chart baseline is the Attacker-stat Lux for every role; 29: forced recalc; 30: bench gear for everyone (crystalis, portrait, support) + average 5 star Attacker self buffs on the dealer / reference Lux; 31: the bench support gives its stats only, never its passive (supportStatsOnly); 32: every ally at 10% HP (own-HP conditions evaluated, average Attacker self buffs too), 100% HP bars for kits with own-HP conditions, buff chart dealers keep Lux's own stats in every role; 33: 3 crystalis (damage dealers their best set by a Fast run, kept in the entry), sub crystalis SPD +12 / crit rate +15% / crit DMG +30% on every geared unit, break gear the same subs

const STORAGE_KEY = "kiokuGridBenchCache"
// Bumped (instead of LUX_BENCH_VERSION) when only some characters' numbers changed and the shipped file was redone for
// them: this browser's cache is dropped, the shipped file stays valid. 1: Tenebrous Arcana's play reads her Magic; break
// rows carry their SP cost; 2: break runs break each dummy once (on-break effects); 3: break "100% crit" bar; 4: giving
// Weakness counts as limited to Weakness (KitLimits.effectLimits): Nine Phases' plain bars run without it, plus a Weakness bar;
// 5: Over Break kits get "max break" 300/700/900 bars in the buff chart; 6: vortex: one vortex per user (dealer the
// weakest, others the strongest), giving a vortex makes a Vortex bar (plain bars immune), the bench's kept vortex never pops
// (Infinite Cheers, Melodia Appassionata redone); 7: bench battles have no round limit (Slow redone for everyone).
const BROWSER_CACHE_REV = 7
const STORED_VERSION = `${LUX_BENCH_VERSION}.${BROWSER_CACHE_REV}`
const MAX_SETUPS = 24 // most recently used setups kept (chart x enemies x levels mode x battle length ...)

export interface BenchCacheEntry {
    max?: BenchRow[]
    avg?: BenchRow[]
    brk?: BenchRow[] // the "break" chart's only rows (break gauge per 100 AV, `sp` its SP cost per 100 AV)
    crys?: string // damage dealer chart: the crystalis set the character wore (LuxBench BenchCrysSlot list, comma-separated)
}

interface CacheFile {
    version: string
    setups: Record<string, { used: number, chars: Record<string, BenchCacheEntry> }>
}

/** What a chart's numbers depend on besides the character itself. */
export interface BenchSetup {
    chart: string
    enemies: number
    seeds: number
    av: number
    infiniteSp: boolean
    lux: BenchUnit
}

export interface BenchUnit {
    id: number
    ascension: number
    kiokuLvl: number
    magicLvl: number
    heartphialLvl: number
    specialLvl: number
}

/** The part of a character that the bench reads (the kit at these levels; no portrait/support/crystalis). */
export const benchCharKey = (c: BenchUnit): string =>
    [c.id, c.ascension, c.kiokuLvl, c.magicLvl, c.heartphialLvl, c.specialLvl].join(":")

// The page's fixed bench settings (also used by scripts/sim/benchPrecalc.ts, so the precalculated file matches).
export const BENCH_SEEDS = 10 // battles averaged when a team rolls crits (a kit reacts to crits) or has other random effects
export const BENCH_INFINITE_SP = true // SP topped up to 5 before every turn: a battle skill every turn, no SP shared out
export const BENCH_ENEMY_COUNTS = [1, 3, 5] as const // the page's fight types
export const BENCH_TURN_OPTIONS = [5, 15, 100] as const // the page's battle lengths (100 AV per turn)
// A damage dealer's crystalis set is picked by its plain Average Damage over the Fast length (LuxBenchCharts.dealerCrys)
export const BENCH_CRYS_PICK_AV = BENCH_TURN_OPTIONS[0] * 100

export const setupKey = (s: BenchSetup): string =>
    JSON.stringify([s.chart, s.enemies, s.seeds, s.av, s.infiniteSp, benchCharKey(s.lux)])

function read(): CacheFile {
    try {
        const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null")
        if (raw?.version === STORED_VERSION && raw.setups && typeof raw.setups === "object") return raw as CacheFile
    } catch { /* unreadable or blocked: start over */ }
    return { version: STORED_VERSION, setups: {} }
}

function write(file: CacheFile) {
    const keys = Object.keys(file.setups).sort((a, b) => file.setups[b].used - file.setups[a].used)
    for (const k of keys.slice(MAX_SETUPS)) delete file.setups[k]
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(file))
    } catch { /* full or blocked: the charts still work, just without the cache */ }
}

/** The cached entries of one setup, keyed by benchCharKey. */
export function loadBenchCache(setup: BenchSetup): Record<string, BenchCacheEntry> {
    return read().setups[setupKey(setup)]?.chars ?? {}
}

/** Stores (replaces) the entries of one setup. */
export function saveBenchCache(setup: BenchSetup, chars: Record<string, BenchCacheEntry>) {
    const file = read()
    file.setups[setupKey(setup)] = { used: Date.now(), chars }
    write(file)
}

/** Forgets one setup (the chart's "Recalculate"). */
export function clearBenchCache(setup: BenchSetup) {
    const file = read()
    delete file.setups[setupKey(setup)]
    write(file)
}

// ── Precalculated results shipped with the site

/** public/bench-precalc.json: `v` = LUX_BENCH_VERSION it was made with; `s` = setupKey -> benchCharKey -> [max rows,
 *  avg rows] (the "break" chart: [[], [], break rows]). A max row is [gain, crit rate, identity], an avg row [gain,
 *  identity], a break row [gain, identity, SP cost]; identity = "element/role/ailment" ("" for none), plus "/crit" for the
 *  break chart's 100% crit bar, "/b300" for a buff chart "max break" bar (BenchIdentity.maxBreak) and "/h100" for a full HP
 *  bar (BenchIdentity.hp; rows without it are at the bench's default ally HP). Gains keep 3 decimals. */
// [max, avg] (buff chart), [max, avg, null, crys] (damage dealer chart), [[], [], brk] (break chart)
type PrecalcEntry = [unknown[][], unknown[][]] | [unknown[][], unknown[][], unknown[][] | null] | [unknown[][], unknown[][], null, string]
export interface BenchPrecalcFile { v: number, s: Record<string, Record<string, PrecalcEntry>> }

const idOf = (r: BenchRow) => `${r.element ?? ""}/${r.role ?? ""}/${r.ailment ?? ""}${r.crit ? "/crit" : ""}${r.maxBreak ? `/b${r.maxBreak}` : ""}${r.hp !== undefined ? `/h${r.hp}` : ""}`
const identityOf = (id: string): Pick<BenchRow, "element" | "role" | "ailment" | "crit" | "maxBreak" | "hp"> => {
    const [element, role, ailment, ...rest] = id.split("/")
    const brk = rest.find(t => /^b\d+$/.test(t))
    const hp = rest.find(t => /^h\d+$/.test(t))
    return {
        ...(element ? { element } : {}), ...(role ? { role } : {}), ...(ailment ? { ailment } : {}),
        ...(rest.includes("crit") ? { crit: true } : {}), ...(brk ? { maxBreak: Number(brk.slice(1)) } : {}),
        ...(hp ? { hp: Number(hp.slice(1)) } : {}),
    } as Pick<BenchRow, "element" | "role" | "ailment" | "crit" | "maxBreak" | "hp">
}
const round = (v: number, d: number) => Math.round(v * 10 ** d) / 10 ** d

export function encodePrecalcEntry(e: BenchCacheEntry): PrecalcEntry {
    const plain = (rows: BenchRow[] = []) => rows.map(r => [round(r.gain, 3), idOf(r)])
    if (e.brk) return [[], [], e.brk.map(r => [round(r.gain, 3), idOf(r), round(r.sp ?? 0, 3)])]
    const rows: [unknown[][], unknown[][]] = [(e.max ?? []).map(r => [round(r.gain, 3), round(r.critRate ?? 0, 1), idOf(r)]), plain(e.avg)]
    return e.crys ? [...rows, null, e.crys] : rows
}

export function decodePrecalcEntry([max, avg, brk, crys]: PrecalcEntry): BenchCacheEntry {
    const plain = (rows: unknown[][]) => rows.map(([gain, id]) => ({ ...identityOf(id as string), gain: gain as number }))
    if (brk) return { brk: brk.map(([gain, id, sp]) => ({ ...identityOf(id as string), gain: gain as number, sp: sp as number })) }
    return {
        max: max.map(([gain, critRate, id]) => ({ ...identityOf(id as string), gain: gain as number, critRate: critRate as number })),
        avg: plain(avg),
        ...(typeof crys === "string" ? { crys } : {}),
    }
}

/** An entry with everything its chart shows (KiokuGridPage and scripts/sim/benchPrecalc.ts both use this, so an entry the
 *  script counts as done is never simulated again by the page). Break: SP on every row and a 100% crit row for every
 *  identity, which entries calculated before them lack. Support / attacker: both metrics; damage dealer chart also its crystalis set. */
export function benchEntryComplete(chart: string, e?: BenchCacheEntry): boolean {
    if (chart === "attacker") return !!(e?.max && e.avg && e.crys)
    if (chart !== "break") return !!(e?.max && e.avg)
    const rows = e?.brk
    return !!rows && rows.every(r => r.sp !== undefined)
        && rows.filter(r => !r.crit).every(r => rows.some(c => c.crit && c.ailment === r.ailment && c.element === r.element && c.role === r.role && c.hp === r.hp))
}

let precalc: BenchPrecalcFile["s"] = {}
let precalcLoad: Promise<void> | undefined

/** Loads the shipped file once (missing, unreadable or of another LUX_BENCH_VERSION: nothing is precalculated). */
export function loadBenchPrecalc(): Promise<void> {
    precalcLoad ??= (async () => {
        try {
            const res = await fetch(`${import.meta.env.BASE_URL}bench-precalc.json`, { cache: "no-cache" })
            if (!res.ok) return
            const file = await res.json() as BenchPrecalcFile
            if (file?.v === LUX_BENCH_VERSION && file.s && typeof file.s === "object") precalc = file.s
        } catch { /* offline or no file: everything is simulated locally */ }
    })()
    return precalcLoad
}

/** The precalculated entry of one character (benchCharKey) in one setup, if the shipped file has it. */
export function precalcEntry(setup: BenchSetup, charKey: string): BenchCacheEntry | undefined {
    const e = precalc[setupKey(setup)]?.[charKey]
    return e ? decodePrecalcEntry(e) : undefined
}
