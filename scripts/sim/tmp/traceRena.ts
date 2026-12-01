import "../../../src/models/BestTeamCalculator";
import { benchKioku, LuxBenchCharts, simulatedDealerDamage } from "../../../src/models/LuxBench";
import { Ailment } from "../../../src/types/enums";
console.debug = () => {}; console.warn = () => {}
const en = Number(process.argv[2] ?? 1), av = Number(process.argv[3] ?? 500), vx = process.argv[4] !== "plain"
const max = { kiokuLvl: 160, magicLvl: 140, heartphialLvl: 50, specialLvl: 10, ascension: 5, crysIDs: [], subCrysIDs: [] }
const bench: any = new LuxBenchCharts({ name: "Lux☆Magica", ...max } as any, { seeds: 10, av, infiniteSp: true })
const x = benchKioku({ name: process.argv[5] ?? "Infinite Cheers", ...max } as any, undefined, true)
const team = bench.team(x)
const rows = new Map<string, { n: number, hit: number, vortex: number, dot: number, hits: number }>()
let log: string[] = []
const total = simulatedDealerDamage(team, 0, en, { av, seed: 0, infiniteSp: true, expectedCrits: true, perAv: false, ailment: vx ? Ailment.VORTEX : undefined, immune: vx ? [] : [Ailment.VORTEX],
  onAction: (st: any, t: number) => {
    const who = st.lastTeamIsTeam1 ? `ally${st.lastActorPos}` : `enemy${st.lastActorPos}`
    const key = `${who} ${st.actionLabel ?? "turn"} tt${st.lastTargetType}`
    const r = rows.get(key) ?? { n: 0, hit: 0, vortex: 0, dot: 0, hits: 0 }; r.n++
    let mine = 0, vxs = 0
    for (const ev of st.events ?? []) {
      if (!ev.sourceIsTeam1 || ev.sourcePos !== 0) continue
      if (ev.kind === "hit") { r.hit += ev.amount - (ev.vortex ?? 0); r.vortex += ev.vortex ?? 0; r.hits++; mine += ev.amount; vxs += ev.vortex ?? 0 }
      if (ev.kind === "dot") r.dot += ev.amount
    }
    rows.set(key, r)
    if (log.length < 60 && (st.lastActorPos === 0 && st.lastTeamIsTeam1)) log.push(`t=${t.toFixed(0)} ${key} dmg=${mine.toFixed(0)} vortex=${vxs.toFixed(0)}`)
  } })
console.log("total", total.toFixed(0))
for (const [k, r] of [...rows].sort()) console.log(k.padEnd(28), `n=${r.n} hits=${r.hits} hitDmg=${r.hit.toFixed(0)} vortexInHits=${r.vortex.toFixed(0)} dotEv=${r.dot.toFixed(0)}`)
console.log(log.join("\n"))
