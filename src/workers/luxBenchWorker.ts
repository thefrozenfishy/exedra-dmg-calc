// Beta Kioku Grid charts measured with the battle engine (models/LuxBench.ts), off the main thread. One job is one
// chart: each character's Max Burst (fast) and Average Damage (battle simulations), one character at a time; the
// "break" chart only has its break gauge per 100 AV (LuxBenchCharts.attackerBreak). Each
// result is posted as soon as it is known, so the page draws the chart bar by bar while the rest is computed.
import "../models/BestTeamCalculator"; // loads Kioku <-> BestTeamCalculator <-> ScoreAttackKioku in a working order
import { benchKioku, LuxBenchCharts, type BenchCrysSlot, type BenchRow } from "../models/LuxBench";
import type { PvPKioku } from "../models/PvPKioku";
import type { Character } from "../types/KiokuTypes";

export interface LuxBenchJob {
    chart: "support" | "attacker" | "break"
    lux: Character
    // levels already applied; benchKey (default: id) names it in the messages; benchCrys: the damage dealer chart's
    // crystalis set already picked for it (the Fast run's entry), else the worker picks it (LuxBenchCharts.dealerCrys)
    chars: (Character & { benchKey?: number, benchCrys?: string })[]
    enemies: number     // 1, 3 or 5 (the page's fight type)
    seeds: number
    av: number
    infiniteSp: boolean
}

export type LuxBenchMessage =
    | { type: "max" | "avg" | "break", id: number, rows: BenchRow[], crys?: string } // crys: the damage dealer chart's set
    | { type: "error", id: number, error: string }
    | { type: "done" }

console.debug = () => { } // the engine logs every action

// The roster's portrait / support / crystalis are dropped: every character gets the bench gear instead (benchKioku `gear`).
const toInput = (c: Character) => ({ ...c, portrait: undefined, supportKey: undefined, crysIDs: [], subCrysIDs: [] }) as any

self.onmessage = (e: MessageEvent<LuxBenchJob>) => {
    const job = e.data
    const post = (m: LuxBenchMessage) => self.postMessage(m)
    const bench = new LuxBenchCharts(toInput(job.lux), { seeds: job.seeds, av: job.av, infiniteSp: job.infiniteSp })
    const units = new Map<number, PvPKioku>()
    const sets = new Map<number, string>()
    const failed = new Set<number>()

    const run = (c: LuxBenchJob["chars"][number], type: "max" | "avg" | "break") => {
        const id = c.benchKey ?? c.id
        if (failed.has(id)) return
        try {
            let x = units.get(id)
            if (!x && job.chart === "attacker") {
                const a = bench.attackerUnit(toInput(c), job.enemies, c.benchCrys?.split(",") as BenchCrysSlot[] | undefined)
                units.set(id, x = a.unit)
                sets.set(id, a.crys.join(","))
            }
            if (!x) units.set(id, x = benchKioku(toInput(c), undefined, job.chart === "break" ? "break" : true))
            const rows = type === "break" ? bench.attackerBreak(x, job.enemies)
                : job.chart === "support"
                    ? (type === "max" ? bench.supportMax(x, job.enemies) : bench.supportAvg(x, job.enemies))
                    : (type === "max" ? bench.attackerMax(x, job.enemies) : bench.attackerAvg(x, job.enemies))
            post({ type, id, rows, crys: sets.get(id) })
        } catch (err) {
            failed.add(id)
            console.warn(`Lux bench (${job.chart}): failed to calculate ${c.name} (A${c.ascension}):`, err)
            post({ type: "error", id, error: String(err) })
        }
    }

    // One character at a time, both metrics, so its bar appears complete in either view.
    for (const c of job.chars) {
        if (job.chart === "break") { run(c, "break"); continue }
        run(c, "max")
        run(c, "avg")
    }
    post({ type: "done" })
}
