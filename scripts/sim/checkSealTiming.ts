// Magic Seal must block ultimates from the skill that applies it, not from the holder's next turn end.
// ActExecutor.<>c b__6_0 / b__3_1 / b__4_1 (folded, 0x15497C0) call BattleUnit.Refresh (0x142D370), which sets
// UnitCondition.CanNotUseSpecialAttack. npx tsx scripts/sim/checkSealTiming.ts
import "../../src/models/BestTeamCalculator"
import fs from "fs"
import { buildPvPKiokus, parseExport } from "../../src/utils/pvpExport"
import { EngineBattle } from "../../src/battle/EngineBattle"
import { E } from "../../src/battle/engineBundle"
console.debug = () => {}; console.warn = () => {}
const file = new URL("./fixtures/heroic-grace-mabayu-first.json", import.meta.url)
const allies = buildPvPKiokus(parseExport(fs.readFileSync(file, "utf8")).slots)[0]
const b: any = new EngineBattle({ kind: "multiRaid", allies, stageId: 1214120 }, { seed: 1, rngMode: "seed", manualTargeting: false })
let seen = 0, bad = 0
for (let n = 0; n < 300 && !b.isOver; n++) {
    b.executeNextAction()
    for (const u of b.director.battleUnitBundle.dic.values()) {
        if (u.IsDead) continue // the flag of a dead unit is never read
        const sealed = u._Condition._StateList.some((s: any) => s instanceof E.LockSpecialAttackUnitState)
        if (sealed) seen++
        if (sealed !== u._Condition._CanNotUseSpecialAttack) bad++
    }
}
console.log(`${seen > 0 && bad === 0 ? "PASS" : "FAIL"} Magic Seal flag follows the state: ${seen} sealed unit checks, ${bad} mismatches`)
process.exit(seen > 0 && bad === 0 ? 0 : 1)
