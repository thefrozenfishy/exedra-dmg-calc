// Checks of the game 3.27.0 rules ported into the 1:1 engine (src/engine), run on the bundle:
//   npm run engine && npx tsx scripts/sim/checkEngine327.ts
// Checks 1, 2 (forms 2 and 3) and 4 fail on the 3.25 port. 3.27.0: the win-condition target follows the boss's current form
// (SoloGameDirectorBase.ChangeMainTargetToCurrentModeChangeEnemy 0x1546CB0, called after ModeChangeReferee.Init in
// SetupBattleStage / SetupBattleStageForSoloRaid / WaveTransition and by ActExecutor.ExecuteModeChange), and unique
// states have an icon / detail-list priority (UniqueUnitStateBase.get_IconPriority 0x1784880).
import "../../src/models/BestTeamCalculator";
import fs from "fs";
import { buildPvPKiokus, parseExport } from "../../src/utils/pvpExport";
import { EngineBattle, type EngineBattleSetup, type RaidCarry } from "../../src/battle/EngineBattle";
import appearances from "../../src/assets/base_data/getQuestEnemyAppearanceMstList.json";
import modeChanges from "../../src/assets/base_data/getQuestEnemyModeChangeMstList.json";
import * as E from "../../src/engine/dist/engine.js";

console.warn = () => {}; console.debug = () => {};
let failed = 0;
const check = (name: string, ok: boolean, info: string) => { if (!ok) failed++; console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${info}`); };
const fixture = new URL("./fixtures/", import.meta.url).pathname;
const file = fs.readdirSync(fixture).filter(f => f.endsWith(".json")).find(f => { try { return parseExport(fs.readFileSync(fixture + f, "utf8")).slots.length > 0; } catch { return false; } })!;
const allies = buildPvPKiokus(parseExport(fs.readFileSync(fixture + file, "utf8")).slots)[0];

const step = new Map((modeChanges as any[]).map(m => [m.questEnemyAppearanceMstId, m.step]));
const forms = (stage: number, wave: number) => (appearances as any[]).filter(a => a.questStageMstId === stage && a.wave === wave && step.has(a.questEnemyAppearanceMstId))
    .sort((a, b) => step.get(a.questEnemyAppearanceMstId)! - step.get(b.questEnemyAppearanceMstId)!).map(a => a.questEnemyAppearanceMstId as number);
const director = (setup: EngineBattleSetup): any => (new EngineBattle(setup, { seed: 1 }) as any).director;
const target = (d: any): number => d.judgeResultReferee.mainTargetQuestEnemyAppearanceMstId;
const boss = (d: any): any => d.battleUnitBundle.enemyList.find((u: any) => u.IsMainTargetEnemy());

// 1. one-wave stage whose boss changes form (1307101): the form change moves the target, killing that form wins
{
    const [f1, f2] = forms(1307101, 0);
    const d = director({ kind: "quest", allies, stageId: 1307101 });
    const before = target(d);
    E.ActExecutor.ExecuteModeChange(d, boss(d)._Id);
    const after = target(d);
    d.judgeResultReferee.CheckMainTargetEnemyDead(boss(d));
    check("form change moves the win target", before === f1 && after === f2 && d.judgeResultReferee.result === 1,
        `start ${before} (want ${f1}), after ${after} (want ${f2}), result ${d.judgeResultReferee.result} (want 1)`);
}
// 2. Crisis attempt resumed in wave 2 (1401104, Dessert Witch): the target is the form the boss is in, not the stage's first
{
    const list = forms(1401104, 2);
    for (const form of list) {
        const carry: RaidCarry = { wave: 2, nextEnemyIndex: 0, linkHp: 1000, enemies: (appearances as any[])
            .filter(a => a.questStageMstId === 1401104 && a.wave === 2 && (a.questEnemyAppearanceMstId === form || !step.has(a.questEnemyAppearanceMstId)))
            .map(a => ({ appearanceId: a.questEnemyAppearanceMstId, positionId: a.positionId, hp: 1000, breakGauge: 10, breakBonus: 0, turnGauge: 0 })) };
        const d = director({ kind: "soloRaid", allies, stageId: 1401104, carry });
        const b = boss(d), others = d.battleUnitBundle.enemyList.length - 1;
        d.judgeResultReferee.CheckMainTargetEnemyDead(b);
        check(`Crisis resumed in form ${step.get(form)}`, b.serializedEnemyParameterMstId === form && target(d) === form && d.judgeResultReferee.result === 1,
            `target ${target(d)} (want ${form}), boss dead with ${others} other enemies left -> result ${d.judgeResultReferee.result} (want 1), link HP type ${d.linkHpReferee.linkHpType}`);
    }
}
// 3. a stage without form changes keeps the target of the quest row
{
    const stage = (appearances as any[]).find(a => a.isMainTargetEnemy && a.wave === 0 && !step.has(a.questEnemyAppearanceMstId) && a.questStageMstId > 136000)!;
    const d = director({ kind: "quest", allies, stageId: stage.questStageMstId });
    check("no form change: target unchanged", target(d) === stage.questEnemyAppearanceMstId, `stage ${stage.questStageMstId}: ${target(d)} (want ${stage.questEnemyAppearanceMstId})`);
}
// 4. icon / detail priority of unique states
{
    const p = (n: string) => { const s = new (E as any)[n](); return `${s.get_IconPriority()}/${s.get_DetailDisplayPriority()}`; };
    const got = ["CutoutUnitState", "TsubameCoreUnitState", "TsubameLinkUnitState", "Unique10030301UnitState", "Unique10070201UnitState"].map(p).join(" ");
    const u: any = new (E as any).UniqueElementDriveUnitState(); u.uniqueStatePatternMstCache = new (E as any).UniqueStatePatternMstModel().ctor$UniqueStatePatternMstRecord({ iconPriority: 7 });
    check("state icon priority", got === "10/10 10/10 10/10 10000/10000 10000/10000" && u.get_IconPriority() === 7 && u.get_DetailDisplayPriority() === 7, `${got}, unique pattern ${u.get_IconPriority()} (want 7)`);
}
console.log(failed ? `${failed} FAILED` : "all passed");
process.exit(failed ? 1 : 0);
