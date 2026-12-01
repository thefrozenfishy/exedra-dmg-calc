import "../../../src/models/BestTeamCalculator";
import { benchKioku, LuxBenchCharts, simulatedDealerDamage } from "../../../src/models/LuxBench";
import { E } from "../../../src/battle/engineBundle";
import { Ailment } from "../../../src/types/enums";
console.debug = () => {}; console.warn = () => {}
const av = Number(process.argv[2] ?? 500)
const max = { kiokuLvl: 160, magicLvl: 140, heartphialLvl: 50, specialLvl: 10, ascension: 5, crysIDs: [], subCrysIDs: [] }
const bench: any = new LuxBenchCharts({ name: "Lux☆Magica", ...max } as any, { seeds: 10, av, infiniteSp: true })
const x = benchKioku({ name: "Infinite Cheers", ...max } as any, undefined, true)
const C = E.BattleDamageCalculator as any, orig = C.GetSlipDamageValue
const pops: { pos: number, v: number, state: string, t: number }[] = []
let now = 0
C.GetSlipDamageValue = function (a: any, d: any, base: any, el: any, bt: any, btype: any, st: any) {
  const v = orig.call(this, a, d, base, el, bt, btype, st)
  pops.push({ pos: a._Team === 0 ? a._PositionId - 1 : -1, v, state: st?.constructor?.name ?? "?", t: now })
  return v
}
const total = simulatedDealerDamage(bench.team(x), 0, 1, { av, seed: 0, infiniteSp: true, expectedCrits: true, perAv: false, ailment: Ailment.VORTEX, immune: [],
  onAction: (_st: any, t: number) => { now = t } })
const by = new Map<string, { n: number, v: number }>()
for (const p of pops) { const k = `owner ally${p.pos} ${p.state}`; const r = by.get(k) ?? { n: 0, v: 0 }; r.n++; r.v += p.v; by.set(k, r) }
console.log("dealer total", total.toFixed(0))
for (const [k, r] of by) console.log(k, "pops", r.n, "sum", r.v.toFixed(0), "avg", (r.v / r.n).toFixed(0))
console.log(pops.filter(p => p.pos === 0).slice(0, 40).map(p => `${p.t.toFixed(0)}:${(p.v/1000).toFixed(0)}k`).join(" "))
