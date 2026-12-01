import "../../../src/models/BestTeamCalculator";
import { kiokuData } from "../../../src/utils/helpers";
import { passiveDetailsByMstId } from "../../../src/utils/skillData";
for (const [n, v] of Object.entries(kiokuData as any) as any) {
    if (v.rarity !== 5 || !["Buffer", "Debuffer"].includes(v.support_target)) continue
    const rows = (passiveDetailsByMstId.get(v.support_id * 100 + 10) ?? []) as any[]
    console.log(`${n} [${v.support_target}]`, rows.map(d => `${d.abilityEffectType} ${d.value1} r${d.range}${d.activeConditionSetIdCsv ? " a" + d.activeConditionSetIdCsv : ""}${d.startConditionSetIdCsv ? " s" + d.startConditionSetIdCsv : ""} t${d.startTimingIdCsv}`).join(" | "))
}
