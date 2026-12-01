import "../../../src/models/BestTeamCalculator";
import fs from "fs";
import { buildSlotKioku } from "../../../src/utils/pvpExport";
import { computeMaxDamageEngine } from "../../../src/battle/EngineMaxDamage";
import { stageWaves } from "../../../src/models/PvE";
import { stageBattleType } from "../../../src/models/PvEBattle";
console.debug = () => {}; console.warn = () => {}
const sim = JSON.parse(fs.readFileSync("scripts/sim/tmp/icSim.json", "utf8"))
const stageId = sim.stageId, wave = stageWaves(stageId)[0]
const variants: [string, (s: any) => any][] = [
    ["as exported (IC disabled/unowned)", s => s],
    ["no support", s => ({ ...s, support: undefined })],
    ["IC owned A5 max", s => ({ ...s, support: { ...s.support, enabled: true, ascension: 5, kiokuLvl: 150, magicLvl: 140, specialLvl: 10 } })],
]
for (const [label, f] of variants) {
    const slots = sim.slots.map((s: any, i: number) => i === 0 ? f(s) : s)
    const allies = slots.map(buildSlotKioku)
    const y: any = allies[0]
    const sup = y.effects.filter((d: any) => Math.floor(d.passiveSkillMstId / 100) === 95084).map((d: any) => `${d.abilityEffectType} ${d.value1}`)
    const r = computeMaxDamageEngine(allies, { stageId, waveIdx: 0 }, wave, 2, { battleType: stageBattleType(stageId), broken: wave.map(() => true), mainTargetIdx: 0, trace: true })
    const e = r.effects.find(e => e.source === "Support" && e.detail.abilityEffectType === "DWN_DEF_RATIO" && e.casterPos === 0)
    const t: any = r.trace?.enemies[0]; console.log("   dealerAtk", (r.trace as any)?.dealer?.atk, "def", t?.def, "base", t?.defBase, "states", t?.states)
    console.log(label, "| supLvl", y.support?.supportLvl, sup.join(","), "| reach", JSON.stringify((e as any)?.reach), "|", r.members[2].skills.map(s => `${s.label} ${Math.round(s.total.crit).toLocaleString()}`).join(" | "))
}
