import "../../../src/models/BestTeamCalculator";
import { benchKioku, LuxBenchCharts } from "../../../src/models/LuxBench";
console.debug = () => {}; console.warn = () => {}
const [name, inf] = [process.argv[2], process.argv[3] !== "realsp"]
const max = { kiokuLvl: 160, magicLvl: 140, heartphialLvl: 50, specialLvl: 10, ascension: 5, crysIDs: [], subCrysIDs: [] }
const bench: any = new LuxBenchCharts({ name: "Lux☆Magica", ...max } as any, { seeds: 10, av: 500, infiniteSp: inf })
const x = benchKioku({ name, ...max } as any, undefined, true)
console.log(name, inf ? "infinite SP" : "real SP", bench.attackerAvg(x, 1).map((r: any) => `${r.ailment ?? "plain"} ${r.gain.toFixed(1)}%`).join(" | "))
