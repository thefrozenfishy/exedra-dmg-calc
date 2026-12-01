import "../../../src/models/BestTeamCalculator";
import { PvPKioku } from "../../../src/models/PvPKioku";
import { computeMaxDamageEngine } from "../../../src/battle/EngineMaxDamage";
import { stageWaves } from "../../../src/models/PvE";
import { stageBattleType } from "../../../src/models/PvEBattle";
console.debug = () => {}; console.warn = () => {}
const stageId = Number(process.argv[2] ?? 104113)
const dealer = process.argv[3] ?? "Aqua Tempest", carrier = process.argv[4] ?? "Désintégration"
const MAX = { kiokuLvl: 160, magicLvl: 140, heartphialLvl: 50, specialLvl: 10, ascension: 5, crysIDs: [], subCrysIDs: [] }
const supKey = ["Infinite Cheers", undefined, undefined, 5, 160, 140, 50, 10, [], []]
const wave = stageWaves(stageId)[0]
for (const withSup of [false, true]) {
    const allies = [new PvPKioku({ name: dealer, ...MAX } as any), new PvPKioku({ name: carrier, ...MAX, supportKey: withSup ? supKey : undefined } as any)]
    console.log("carrier support lvl", (allies[1] as any).support?.supportLvl, "support effects in kit:", allies[1].effects.filter((d: any) => Math.floor(d.passiveSkillMstId / 100) === 95084).map((d: any) => `${d.passiveSkillDetailMstId} ${d.abilityEffectType} ${d.value1} r${d.range}`))
    const r = computeMaxDamageEngine(allies, { stageId, waveIdx: 0 }, wave, 0, { battleType: stageBattleType(stageId), broken: wave.map(() => true), mainTargetIdx: 0, trace: true })
    for (const e of r.effects) if (e.source === "Support") console.log("   eff", e.key, e.detail.abilityEffectType, e.detail.value1, "side", e.side, "applies", e.applies, "reach", (e as any).reach, "tier", JSON.stringify(e.tier))
    console.log("enemy0", JSON.stringify(r.trace?.enemies[0]).slice(0,600))
    console.log(withSup ? "with IC" : "no sup", r.members[0].skills.map(s => `${s.label} ${Math.round(s.total.crit).toLocaleString()}`).join(" | "))
}
