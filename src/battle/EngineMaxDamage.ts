// App side (not game code): the PvE page's "theoretical max damage" on the 1:1 engine (src/engine).
//
// Result and option types in models/MaxDamage.ts:
// - the team's effect list (collectTeamEffects: every buff/debuff of every member's skills, passives, switch skills and
//   follow-ups, ladders of mutually exclusive states, exclusions and stack overrides from the UI) comes from there;
// - everything else is the game's code: each evaluation builds the stage's battle (SetupBattleStage, WaveTransition to
//   the wave), removes what the team gave at battle start and the team's passive skills (they are re-added below with
//   their conditions met, and must not trigger a second time), gives every listed effect through the game's own
//   AbilityEffectLauncher (buff strength, role / element filters, duplicates and stacking as in battle), and launches
//   the dealer's skill with ActiveSkillBase.Triggering (damage rows, additional damage, final damage, break bonus).
//
// "Conditions met": the effects' start and active conditions are cleared, except who may hold them (keepHolderConditions:
// the target's role / element, the holder's unique buff), the wave's unit counts (unitCountConditionsMet) and a state's
// ActorSkillType restriction
// ("Ultimate DMG +30%" counts for the Ultimate column only). Alternatives that exclude each other count once, the
// strongest: state ladders (collectTeamEffects tiers, as before) and, inside the evaluated skill, damage rows whose start
// conditions exclude each other (every choice is evaluated, the largest total is kept).
//
// Vortex (VORTEX_ATK) is an ailment that always pops in the theoretical max (vortexOffByDefault, giveEffects): only one
// of a vortex user's skills is assumed to have set it (the weakest as the dealer, the strongest as another member), every other one is off
// unless the user turns it on.
//
// Dealer HP (MaxDmgOptions.dealerHpPercent, the Best SA Team calculator's "Attacker HP when using ultimate"): when set,
// the dealer's HP is set to that share of its max HP and the HP-ratio conditions about the dealer (CompareContent 2 on
// Self / Actor: the dealer's own effects' start conditions and every state's active conditions) are kept, so the game's
// checker evaluates them ([CONFIRMED 3.19] BattleUnitConditionChecker.Check case 2 -> BattleUnit.CalculationHpRate
// 0x13AA310 = HP * 100 / MaxHP). The other allies stay at full HP; their own HP conditions count as met as before.
// Ally HP (MaxDmgOptions.allyHpPercent, the Kioku Grid bench): every ally's HP is set to that share (the dealer's to
// dealerHpPercent when both are set) and the HP-ratio conditions on Self / Actor are kept for every caster, so a
// support's "if own HP >= 80%" is evaluated too.
//
// Random draws: crits forced on / off (avg = the per-enemy blend with the engine's own crit chance), every effect lands,
// random targets go to the main target. Enemy HP is set out of reach so nothing dies mid-skill.
import { E } from "./engineBundle"
import { passiveDetailsByMstId, skillDetailsByMstId } from "../utils/skillData"
import { EngineBattle, type EngineBattleSetup } from "./EngineBattle"
import { giveAilmentStates, giveFieldState } from "./EngineBench"
import { collectTeamEffects, isEffectValueType, isSlipDamageType, kitHasEffect, type StagePassive, type MaxDmgEffect, type MaxDmgOptions, type MaxDmgResult, type MaxDmgTrace, type MemberDamage, type SkillDamage } from "../models/MaxDamage"
import { enemyStats, traceDamage, unitStats } from "./EngineDamageTrace"
import { actorSkillTypeRestriction, ailmentConditionsMet, unitCountConditionsMet } from "../models/BattleConditionParser"
import { conditionCsvsExclusive } from "../models/ConditionTiers"
import { appearanceById, enemyName, isMultiRaidStage, isSoloRaidStage, type QuestEnemyAppearance } from "../models/PvE"
import { PvPKioku as PvPKiokuClass, type PvPKioku } from "../models/PvPKioku"
import type { KiokuArgs } from "../types/KiokuTypes"
import { LuxMagica } from "../types/enums"
import { TargetType, targetRange, type SkillDetail } from "../types/KiokuTypes"

const ORIGIN_ACTIVE = 1, ORIGIN_PASSIVE = 2
const OUT_OF_REACH_HP = 2_000_000_000
const MAX_COMBOS = 32

// phase: the step of the wave boss's form change (QuestEnemyModeChangeMst) to evaluate against, 1 (default) = its first
// form; `enemies` then carries that form's appearance in the boss's place (models/PvE.phaseWave).
export interface EngineMaxDmgStage { stageId: number, waveIdx: number, phase?: number }

/** RandomHook for one evaluation: crits as asked, every effect lands, random targets = the main target. */
class MaxDamageRandom {
    crit: boolean
    mainId: number
    constructor(crit: boolean, mainId: number) {
        this.crit = crit
        this.mainId = mainId
    }
    readonly hook = {
        chance: (probability: number, kind: string): boolean => kind === "crit" ? this.crit : kind === "effect" ? true : probability >= 50,
        choose: (weights: readonly number[], _kind: string, _subject: readonly unknown[], options: readonly unknown[]): number => {
            const i = options.findIndex(o => (o as any)?._Id === this.mainId)
            if (i >= 0) return i
            let best = 0
            weights.forEach((w, k) => { if (w > weights[best]) best = k })
            return best
        },
        guidKey: (): number => 0,
    }
    run<T>(fn: () => T): T {
        const R = E.GameRandom
        const saved = R.hook
        R.hook = this.hook
        try { return fn() } finally { R.hook = saved }
    }
}

/** ActorSkillType name of an engine skill object (BattleCondition ACTOR_SKILL_TYPE values). */
function actorSkillTypeOf(skill: any): string {
    if (skill instanceof E.SpecialAttack) return "SpecialAttack"
    if (skill instanceof E.NormalAttack) return "NormalAttack"
    if (skill instanceof E.AdditionalSkill) return skill.skillType === 5 ? "EtherBlow" : "AdditionalSkill"
    return "ActiveSkill"
}
const TARGET_TYPE_OF: Record<string, TargetType> = {
    SpecialAttack: TargetType.specialId, ActiveSkill: TargetType.skillId, NormalAttack: TargetType.attackId,
    AdditionalSkill: TargetType.fuaId, EtherBlow: TargetType.fuaId,
}
const LABEL_OF: Record<string, string> = { SpecialAttack: "Ultimate", ActiveSkill: "Battle Skill", NormalAttack: "Basic Attack" }

/** AbilitySourceType of a kit passive by the effect list's origin label (adapter/NetworkUnits.ts). */
const PASSIVE_SOURCE: Record<string, number> = { Crystalis: 4, Portrait: 2, Support: 3 }

const isPassiveDetail = (d: SkillDetail) => "passiveSkillDetailMstId" in d

/** [APPROXIMATION] app rule (user's): a vortex user's vortex counts from ONE skill. Of their vortexes, the strongest
 *  (highest value1) is their "Ultimate vortex" and the weakest their "Battle Skill vortex" (Melodia Appassionata: her
 *  Ultimate's 160% and her Battle Skill's 100%, as the rule was first written). As the dealer the Battle Skill vortex
 *  counts (set before the evaluated skill pops it), as another member the Ultimate vortex. Ties: the dealer's is the
 *  real Battle Skill's if it is among them, a member's the real Ultimate's, else any other than the Battle Skill's
 *  (Infinite Cheers: 130% on her Battle Skill, its Switch Skill and three follow-ups, none on her Ultimate). Every other
 *  vortex is off by default; `MaxDmgOptions.included` turns it back on (the UI's toggle). Before 2026-11-30 only "the
 *  other of Battle Skill / Ultimate" was off, so Infinite Cheers popped two vortexes in another member's Ultimate.
 *  `effects`: the evaluated team's effect list (the caster's other vortexes). */
export function vortexOffByDefault(e: MaxDmgEffect, dealerPos: number, effects: readonly MaxDmgEffect[]): boolean {
    if (e.detail.abilityEffectType !== "VORTEX_ATK") return false
    return countedVortex(e.casterPos, dealerPos, effects)?.key !== e.key
}

function countedVortex(casterPos: number, dealerPos: number, effects: readonly MaxDmgEffect[]): MaxDmgEffect | undefined {
    const mine = effects.filter(x => x.casterPos === casterPos && x.detail.abilityEffectType === "VORTEX_ATK")
    const v = (x: MaxDmgEffect) => x.detail.value1 ?? 0
    if (casterPos === dealerPos) {
        // weakest; on a tie the Battle Skill's
        const rank = (x: MaxDmgEffect) => x.source === "Battle Skill" ? 0 : 1
        return [...mine].sort((a, b) => v(a) - v(b) || rank(a) - rank(b))[0]
    }
    // strongest; on a tie the Ultimate's, then anything but the Battle Skill's
    const rank = (x: MaxDmgEffect) => x.source === "Ultimate" ? 0 : x.source === "Battle Skill" ? 2 : 1
    return [...mine].sort((a, b) => v(b) - v(a) || rank(a) - rank(b))[0]
}

/** A single-target ally buff (range 1): given to the selected friend (Triggering selectFriendUnitId), the dealer by
 *  default; MaxDmgOptions.allyTargets picks other allies (their vortex / DoT damage uses their own buffs). */
export const isAllyTargetBuff = (e: MaxDmgEffect) => e.side === "ally" && e.detail.range === targetRange.TARGET && e.applies

/** AbilityEffectInfo of a team effect with its start / active conditions cleared. */
function infoOf(e: MaxDmgEffect): any {
    const d: any = e.detail
    let info: any
    if (isPassiveDetail(e.detail)) {
        const model = E.BattleMstReaderBase.get_Instance(E.PassiveSkillDetailMstModel).GetModelByKey(d.passiveSkillDetailMstId)
        if (model == null) return null
        info = E.AbilityEffectInfo.CreateFromMst$PassiveSkillDetailMstModel_AbilitySourceType_string(model, e.abilitySource ?? PASSIVE_SOURCE[e.source] ?? 1, null)
    } else {
        const model = E.BattleMstReaderBase.get_Instance(E.SkillDetailMstModel).GetModelByKey(d.skillDetailMstId)
        if (model == null) return null
        info = E.AbilityEffectInfo.CreateFromMst$SkillDetailMstModel_int(model, 0)
    }
    return info
}

/** An ability effect object with its conditions met: its start condition list and its state's active condition list
 *  reduced to the conditions that say WHO may hold the effect (keepHolderConditions), everything situational dropped
 *  (both lists are parsed from the csv on first use, so an empty list = no conditions). The csv strings stay: the game
 *  also compares them, e.g. two states replace each other only with the same active-condition csv
 *  (UnitCondition.GetDuplicateUnitState b__1), so "ATK +30% (while X)" and "ATK +15%" still coexist as in battle. */
function clearConditions(effect: any, follow?: Set<string>, hp?: { start: boolean, active: boolean }): void {
    effect.startConditionSetList = keepHolderConditions(effect.get_StartConditionSetList(),
        c => START_HOLDER_CONDITION(c) || (!!hp?.start && DEALER_HP_CONDITION(c)))
    const state = effect._GiveUnitState
    if (state) state.activeConditionSetList = keepHolderConditions(state.get_ActiveConditionSetList(),
        c => ACTIVE_HOLDER_CONDITION(c) || (!!follow && FOLLOW_CONDITION(c) && follow.has(c._CompareValue)) || (!!hp?.active && DEALER_HP_CONDITION(c)))
}

// App rule (MaxDmgOptions.dealerHpPercent): HP-ratio conditions (CompareContent 2 HPRatio) on Self / Actor. In a start
// condition Self = Actor = the caster (launchOnce's check bundle; the dealer for its own skill rows), so they are kept
// only for effects the dealer casts; in an active condition Self = the holder
// ([CONFIRMED 3.19] UnitStateBase.IsActive(BattleUnit) 0x16dfba0), the dealer for the buffs that count.
const DEALER_HP_CONDITION = (c: any) => c._CompareContent === 2 && (c._CompareTarget === 1 /* Self */ || c._CompareTarget === 2 /* Actor */)

/** MaxDmgOptions.dealerHpPercent / allyHpPercent: the dealer's (every ally's) HP as that share of its current max HP (at
 *  least 1, rounded up so that "HP >= X%" holds at X%). Set again after the team's effects, which can raise the max HP
 *  (BattleUnit.UpdateParameter). */
function setDealerHp(b: Built): void {
    const set = (u: any, pct: number | undefined) => {
        if (pct === undefined || !u) return
        const max = u._MaxHP
        u._HP = Math.min(max, Math.max(1, Math.ceil(max * Math.min(100, Math.max(0, pct)) / 100)))
    }
    if (b.allyHp !== undefined) for (const u of b.allies) if (u !== b.dealer) set(u, b.allyHp)
    set(b.dealer, b.dealerHp ?? b.allyHp)
}

/** Whether HP-ratio conditions on Self / Actor are evaluated: in start conditions of effects `caster` casts, and in
 *  active conditions. */
const hpKept = (b: Built, caster: any) => ({
    start: b.allyHp !== undefined || (b.dealerHp !== undefined && caster === b.dealer),
    active: b.allyHp !== undefined || b.dealerHp !== undefined,
})

// App rule: an active condition "the holder has state X" (Self.AbilityEffect(12) contains X) where X is a single-target
// ally buff the team gives (e.g. Hollow Woman's ascension 2: weakness DMG +30% while the holder has CUTOUT) is kept
// and evaluated by the game against the holder's states, so that state follows X's chosen targets instead of being
// active on everyone.
const FOLLOW_CONDITION = (c: any) => c._CompareTarget === 1 /* Self */ && c._CompareContent === 12 /* AbilityEffect */

// "Conditions met" must not hand an effect to a unit the game would never give it to, or keep it active on one: a
// condition about the unit's identity is not a situation the max can assume. Kept, evaluated by the game's own checker:
// - START conditions on EachTarget (19 IsElementType, 20 IsRoleType): [CONFIRMED 3.19] AbilityEffectBase.
//   SelectTargetsConditionCheck 0x18e7bb0 checks the start conditions per selected target (MECHANICS.md section 6), e.g.
//   Scorchin' Summer Spike's Beachball's Boon (detail 12921003, set 2831) and Ultimate additional DMG (12931006, set 3273)
//   go to Attacker allies only. The detail's `role` column alone does not filter them.
// - ACTIVE conditions on Self = the holder ([CONFIRMED 3.19] UnitStateBase.IsActive(BattleUnit) 0x16dfba0 uses the
//   holder's bundle): 19 / 20 and 26 UniqueAbilityEffect, e.g. Scorchin' Summer Spike's ability gives every ally ATK +50%,
//   additional DMG +40%, SPD +2..10% and DMG taken -10% that are active only while the holder has Beachball's Boon
//   (set 3169 "Self.UniqueAbilityEffect contains 22"), so a non-Attacker dealer never has them.
// - START conditions on Self = the caster (19 / 20): the caster's own element / role never changes in a fight, e.g. the
//   Link Raid bonus 1046 "ATK +2% to allies of the same element as self" has one row per element, each with start
//   condition "Self.IsElementType == X" (sets 2575..): only the caster's own element's row is given (launchOnce: the
//   check bundle's SelfUnit is the caster).
// A set left without conditions always matches, so then the whole list matches (sets are OR'd).
const START_HOLDER_CONDITION = (c: any) => (c._CompareTarget === 8 /* EachTarget */ || c._CompareTarget === 1 /* Self */) && (c._CompareContent === 19 || c._CompareContent === 20)
const ACTIVE_HOLDER_CONDITION = (c: any) => c._CompareTarget === 1 /* Self */ && (c._CompareContent === 19 || c._CompareContent === 20 || c._CompareContent === 26)
function keepHolderConditions(sets: any[] | null, keep: (c: any) => boolean): any[] {
    const out: any[] = []
    for (const set of sets ?? []) {
        const conds = (set._ConditionList ?? []).filter(keep)
        if (!conds.length) return []
        const copy = new E.BattleConditionUtils_ConditionSet().ctor()
        copy._MstId = set._MstId
        copy._Description = set._Description
        copy._ConditionList = conds
        out.push(copy)
    }
    return out
}

interface Built { d: any, dic: Map<number, any>, allies: any[], enemies: (any | undefined)[], main: any, dealer: any, dealerHp?: number, allyHp?: number }

interface Ctx {
    setup: EngineBattleSetup
    waveIdx: number
    phase: number
    enemyApps: QuestEnemyAppearance[]
    opts: MaxDmgOptions
    mainIdx: number
    allyCount: number
    ailmentGive: string[]  // ailment states put on every enemy (opts.enemyStates; none with opts.landableAilments)
    follow?: Set<string>   // FOLLOW_CONDITION state types (followTypes)
    // scoreOnly: the battle the skill pickers were read from, built exactly as the member's first crit run builds its
    // own (same hook, nothing mutated since); that run takes it instead of building another (runOnce)
    spare?: { pos: number, b: Built }
}

/** State types only the team's single-target ally buffs give (CUTOUT): conditions "the holder has X" on them are kept
 *  (FOLLOW_CONDITION), whether X is given in an evaluation or turned off. */
function followTypes(effects: MaxDmgEffect[]): Set<string> {
    const wide = new Set(effects.filter(e => !isAllyTargetBuff(e)).map(e => e.detail.abilityEffectType))
    return new Set(effects.filter(e => isAllyTargetBuff(e) && !wide.has(e.detail.abilityEffectType)).map(e => e.detail.abilityEffectType))
}

/** The stage's battle at the wave's start with the team's own effects removed. */
function buildBattle(ctx: Ctx, dealerPos: number, rnd: MaxDamageRandom): Built {
    // the page's enemy buff settings (battle/EngineEnemyBuffs): hooked before the stage is set up, so a buff turned off
    // never lands and the start stacks are on every enemy the wave / phase / summons bring in
    const d = EngineBattle.createDirector(ctx.setup, { enemyBuffs: ctx.opts.enemyBuffs })
    enterWave(d, ctx.waveIdx, ctx.phase)
    summonInto(d, ctx.enemyApps)
    removeEnemies(d, ctx.opts.removedEnemies ?? [])
    const bundle = d.battleUnitBundle
    const dic: Map<number, any> = bundle.dic
    const allies = [...bundle.allyList].sort((a: any, b: any) => a._PositionId - b._PositionId)
    const enemyUnits = [...bundle.enemyList].sort((a: any, b: any) => a._PositionId - b._PositionId)
    // the page's wave list -> engine units (same appearance, in order)
    const pool = [...enemyUnits]
    const enemies = ctx.enemyApps.map(a => {
        const i = pool.findIndex(u => u._BattleParameter?._QuestEnemyAppearanceMstId === a.questEnemyAppearanceMstId)
        return i >= 0 ? pool.splice(i, 1)[0] : undefined
    })
    // what the team gave at battle start goes; the team's passives are re-added below with their conditions met
    const allyIds = new Set(allies.map((u: any) => u._Id))
    for (const u of dic.values()) u._Condition._StateList = u._Condition._StateList.filter((s: any) => !allyIds.has(s._UserUnitId))
    for (const u of allies) u._PassiveSkills = []
    // nothing dies mid-skill
    for (const u of enemyUnits) u._HP = OUT_OF_REACH_HP
    const link = d.linkHpReferee
    if (link && link.maxLinkHp > 0) { link.maxLinkHp = OUT_OF_REACH_HP; link.currentLinkHp = OUT_OF_REACH_HP }
    ctx.enemyApps.forEach((_, i) => {
        const u = enemies[i]
        if (!u || !ctx.opts.broken?.[i] || !u._BreakPoint.get_HasBreakPoint()) return
        u._BreakPoint._PointValue = 0
        u._BreakedDamageReceiveRate = ctx.opts.breakRate?.[i] ?? Math.trunc(u._BattleParameter._MaxBreakedDamageReceiveRate / 10)
    })
    // the stage's own states (app tools): buff-strength cuts last, so they don't scale the other stage states
    const field = ctx.opts.fieldStates ?? []
    for (const f of [...field.filter(f => !isEffectValueType(f.type)), ...field.filter(f => isEffectValueType(f.type))]) {
        const holders = f.side === "ally" ? (f.index === "all" ? allies : [allies[f.index]]) : (f.index === "all" ? enemies : [enemies[f.index]])
        for (const u of holders) if (u) giveFieldState(d, u, f.type, f.value1)
    }
    // ailments every enemy carries (opts.enemyStates): their own effect too, not only the conditions about them
    if (ctx.ailmentGive.length) giveAilmentStates(d, enemyUnits, ctx.ailmentGive)
    const main = enemies[ctx.mainIdx] ?? enemies.find(Boolean) ?? enemyUnits[0]
    rnd.mainId = main?._Id ?? 0
    const b: Built = { d, dic, allies, enemies, main, dealer: allies[dealerPos], dealerHp: ctx.opts.dealerHpPercent, allyHp: ctx.opts.allyHpPercent }
    setDealerHp(b)
    return b
}

/** The wave boss into its next form, as a fight gets there: its HP down to the next form's threshold, then the game's
 *  own form change. [CONFIRMED 3.19] ModeChangeReferee.CanModeChange (0x14AFD30): a type 1 step is due once
 *  `HP/MaxHP*1000 <= threshold` (float); SoloGameDirectorBase.CheckModeChange (0x14B5440) queues a ModeChangeAct that
 *  ActExecutor.ExecuteModeChange (0x190B160, via Execute 0x190C4F0) runs: step +1,
 *  EnemyAppearanceGameDirectorBase.ModeChangeEnemyBattleUnit (0x14A59C0) puts the next form's unit in the boss's place
 *  (HP and turn gauge kept) and runs its battle-start passives. A Link HP type 2 wave's HP is the shared pool
 *  (LinkHpReferee.SetCurrentLinkHp 0x14AF6E0 syncs every enemy to it). False when there is no next type 1 form.
 *  [APPROXIMATION] Of the follow-ups those passives queue (AdditionalSkillAct, the next acts in battle), the ones that
 *  summon run here, so the phase starts with the units the form brings in; the others (e.g. a 2-turn DMG dealt down on
 *  the team) are left out, as Max Damage leaves out the wave's battle-start follow-ups. */
function enterNextForm(d: any): boolean {
    const mc = d.modeChangeReferee
    const next = mc?.modeChangeInfoList.find((i: any) => i.Step === mc.currentModeChangeStep + 1)
    const boss = d.battleUnitBundle.enemyList.find((u: any) => u.IsMainTargetEnemy())
    if (!next || next.Type !== 1 || !boss) return false
    const hp = Math.trunc((next.ThresholdValue * boss.MaxHP) / 1000)
    if (d.linkHpReferee?.linkHpType === 2) d.linkHpReferee.SetCurrentLinkHp(hp, d.battleUnitBundle.enemyList)
    else boss.SetHP(hp)
    const [due] = mc.CanModeChange(d.battleUnitBundle.enemyList)
    if (!due) return false
    const actList: any[] = d.turnActSystem.actReferee.actList
    const queued = new Set(actList)
    E.ActExecutor.ExecuteModeChange(d, boss._Id)
    for (const act of [...actList]) {
        if (queued.has(act) || !(act instanceof E.AdditionalSkillAct) || act.actUnitId !== boss._Id) continue
        if (!(skillDetailsByMstId.get(act.skillMstId) ?? []).some(x => x.abilityEffectType === "SUMMON")) continue
        actList.splice(actList.indexOf(act), 1)
        act.SetIsExecuted()
        E.ActExecutor.Execute(act, d)
    }
    return true
}

/** The summons the fight brings in that the page lists (`apps`: summon templates, conditionType 3, not yet on the field)
 *  join the field through the game's own summon: [CONFIRMED 3.19] EnemyAppearanceGameDirectorBase.GetSummonedUnitList
 *  (0x14A56C0, what SummonAbilityEffect.Triggering 0x19212C0 calls): free positions in PriorityPositionIds order, each
 *  unit added with AddEnemyBattleUnit (battle-start passives both ways). In the list's order (the pages list them in
 *  position order, so each lands where the game puts it). [APPROXIMATION] The summon skill itself (and whatever else it
 *  does) is not run, and the summons are there from the start: Max Damage scores the full field the fight can reach. */
function summonInto(d: any, apps: QuestEnemyAppearance[]): void {
    const onField = new Set(d.battleUnitBundle.enemyList.map((u: any) => u._BattleParameter?._QuestEnemyAppearanceMstId))
    const ids = apps.filter(a => a.conditionType === 3 && a.summonId > 0 && !onField.has(a.questEnemyAppearanceMstId)).map(a => a.summonId)
    if (ids.length && typeof d.GetSummonedUnitList === "function") d.GetSummonedUnitList(ids)
}

/** App tool (not a game step): the enemies the page turned off (`ids`: appearance ids, one unit each, in position order)
 *  leave the field before anything is evaluated, so they are not hit, not targeted and not counted (e.g. Oracle Ray's
 *  "fewer than 5 enemies" extra hits): BattleUnitBundle.RemoveUnit (0x14A12F0), and the states they gave other units
 *  (their battle-start passives) go with them. [APPROXIMATION] Anything else their battle-start passives changed stays. */
function removeEnemies(d: any, ids: number[]): void {
    if (!ids.length) return
    const bundle = d.battleUnitBundle
    const gone = new Set<number>()
    for (const id of ids) {
        const u = [...bundle.enemyList].sort((a: any, b: any) => a._PositionId - b._PositionId)
            .find((u: any) => u._BattleParameter?._QuestEnemyAppearanceMstId === id && !gone.has(u._Id))
        if (!u) continue
        bundle.RemoveUnit$BattleUnit(u)
        gone.add(u._Id)
    }
    if (gone.size) for (const u of bundle.dic.values()) u._Condition._StateList = u._Condition._StateList.filter((s: any) => !gone.has(s._UserUnitId))
}

/** The enemies on the field when phase `phase` of wave `waveIdx` starts, as the Max Damage battle builds them: their
 *  appearance ids in position order (a phase's summons included, and `summons`, the summon templates the page turned
 *  on, see summonInto). For the pages' enemy lists (models/PvEBattle.phaseWave). */
export function phaseFieldAppearanceIds(stageId: number, waveIdx: number, phase: number, summons: QuestEnemyAppearance[] = []): number[] {
    // one ally: a follow-up aimed at the team (a summon's act target) needs a unit to aim at
    filler ??= new PvPKiokuClass({ name: LuxMagica, kiokuLvl: 1, magicLvl: 1, heartphialLvl: 0, specialLvl: 1, ascension: 0, crysIDs: [], subCrysIDs: [] } as unknown as KiokuArgs)
    const d = new MaxDamageRandom(false, 0).run(() => {
        const d = EngineBattle.createDirector(setupOf([filler!], stageId))
        enterWave(d, waveIdx, phase)
        summonInto(d, summons)
        return d
    })
    return [...d.battleUnitBundle.enemyList].sort((a: any, b: any) => a._PositionId - b._PositionId)
        .map((u: any) => u._BattleParameter?._QuestEnemyAppearanceMstId).filter(Boolean)
}

let filler: PvPKioku | undefined
const fieldCache = new Map<string, QuestEnemyAppearance[]>()

/** The pages' enemy list for a wave's phase (phase 1 / no phases: the wave's start units, models/PvEBattle.waveStartUnits;
 *  a later phase: what phaseFieldAppearanceIds finds on the field, summons included). `summons`: summon templates the
 *  page turned on (models/PvE.summonCandidates), added where the game's summon puts them. */
export function phaseWave(stageId: number, waveIdx: number, phase: number, start: QuestEnemyAppearance[], summons: QuestEnemyAppearance[] = []): QuestEnemyAppearance[] {
    if (phase <= 1 && !summons.length) return start
    const key = `${stageId}:${waveIdx}:${phase}:${summons.map(a => a.questEnemyAppearanceMstId).join(",")}`
    let out = fieldCache.get(key)
    if (!out) {
        try { out = phaseFieldAppearanceIds(stageId, waveIdx, phase, summons).map(appearanceById).filter((a): a is QuestEnemyAppearance => !!a) }
        catch (e) { console.warn("Phase setup failed", e); out = start }
        fieldCache.set(key, out)
    }
    return out
}

function enterWave(d: any, waveIdx: number, phase: number): void {
    // [CONFIRMED 3.19] SoloGameDirectorBase.RunBattleToEnd (0x14B5C50): a won wave moves on as BeginTransition ->
    // WaveTransition -> result reset -> EndTransition. WaveReferee.ShiftNextWave (0x15E1C30) only advances during a
    // transition, so WaveTransition alone stays on wave 1 (Max Damage on a later wave hit wave 1's enemies).
    for (let w = 0; w < waveIdx; w++) {
        d.waveReferee.BeginTransition()
        d.WaveTransition()
        d.judgeResultReferee.result = 0
        d.waveReferee.EndTransition()
    }
    for (let step = 2; step <= phase; step++) if (!enterNextForm(d)) break
}

const setupOf = (allies: PvPKioku[], stageId: number, partyBuffId?: number): EngineBattleSetup => isMultiRaidStage(stageId)
    ? { kind: "multiRaid", allies, stageId, noRoundLimit: true }
    : isSoloRaidStage(stageId) ? { kind: "soloRaid", allies, stageId, noRoundLimit: true, partyBuffId } : { kind: "quest", allies, stageId }

/** Buff strength the caster applies to `effect`'s state (StateAbilityEffect.ChangeGiveUnitState), 1 = none. */
function effectValueRate(caster: any, effect: any): number {
    const state = effect?._GiveUnitState
    // StateAbilityEffect.Triggering: only AbilitySource 1 (the unit's own kit) goes through ChangeGiveUnitState
    if (!state || effect._AbilitySource !== 1 || !E.isImpl(state, "IHasUpdateableEffectValue")) return 1
    // [CONFIRMED 3.19, unchanged 3.27] ChangeGiveUnitState scales UpdateableEffectValue (0x88) of these states too, but
    // their effect reads a ratio copied from v1 in the ctor: UpRecoveryEpRateRatioRatioUnitState.ctor (0x1775950) sets
    // UpRatio (0x90) and GetRecoveryEpRateRatioVariationValue (0x763560) returns it; DwnRecoveryEpRateRatioRatio
    // (DownRatio) and GveUpFinalGainEpRatio (UpRatio, GetGainEpVariationValue) likewise. So buff/debuff strength
    // never changes MP recovery (matches the A4 text "excluding MP recovery"); show them unscaled.
    if (state instanceof E.UpRecoveryEpRateRatioRatioUnitState || state instanceof E.DwnRecoveryEpRateRatioRatioUnitState
        || state instanceof E.GveUpFinalGainEpRatioUnitState) return 1
    let rate = 0
    for (const s of caster._Condition._StateList) {
        if (E.isImpl(s, "IEffectValueVariation") && s.IsActive$BattleUnit(caster)) rate += s.GetEffectValueVariationRate(state)
    }
    return Math.max(0, rate + 1)
}

/** Gives the listed team effects (conditions met). Returns where each landed (for the UI). */
/** Gives `e` once (conditions cleared) from `caster`; the effect-value rate of the caster, undefined when it can't be made. */
function launchOnce(b: Built, e: MaxDmgEffect, caster: any, info: any, main: any = b.main, friend: any = b.dealer, follow?: Set<string>): number | undefined {
    const effect = E.AbilityEffectFactory.Create(info, false)
    if (!effect) return undefined
    clearConditions(effect, follow, hpKept(b, caster))
    const rate = effectValueRate(caster, effect)
    const check = new E.BattleConditionUtils_ConditionCheckDataBundle().ctor()
    check._GameDirector = b.d
    check._SelfUnit = caster
    check._ActorUnit = caster
    check._MainTargetUnit = main
    const origin = isPassiveDetail(e.detail) ? ORIGIN_PASSIVE : ORIGIN_ACTIVE
    E.AbilityEffectLauncher.Triggering$10([effect], 0, check, origin, caster, b.dic, b.d, null, main?._Id ?? 0, friend._Id)
    return rate
}

/** UI only: effects of one caster that feed ONE state in battle, i.e. one stack counter. Every effect is given once in a
 *  fresh battle; UnitCondition.AddUnitState (0x15EDED0) looks up a duplicate (GetDuplicateUnitState 0x15EE430) and an
 *  IBlendable one (accum / unique states) absorbs the new state (Blend) instead of adding it. Watched from outside: a
 *  state that was not added but has an IBlendable duplicate created by an earlier effect of the same caster joins that
 *  effect's group. Returns key -> group (the first effect's key), for groups of 2 or more. */
function blendGroups(ctx: Ctx, pos: number, effects: MaxDmgEffect[]): Map<string, string> {
    const parent = new Map<string, string>()
    const root = (k: string): string => { let r = k; while (parent.has(r) && parent.get(r) !== r) r = parent.get(r)!; return r }
    new MaxDamageRandom(false, 0).run(() => {
        const b = buildBattle(ctx, pos, new MaxDamageRandom(false, 0))
        if (!b.dealer) return
        const createdBy = new Map<any, MaxDmgEffect>()
        let current: MaxDmgEffect | undefined
        for (const u of new Set<any>([...b.dic.values(), ...b.allies, ...b.enemies])) {
            const cond = u?._Condition
            if (!cond || typeof cond.AddUnitState !== "function") continue
            const add = cond.AddUnitState
            cond.AddUnitState = function (this: any, state: any, ...rest: any[]) {
                const out = add.call(this, state, ...rest)
                if (current) {
                    if (this._StateList.includes(state)) createdBy.set(state, current)
                    else {
                        const dup = this.GetDuplicateUnitState(state)
                        const by = dup && typeof dup.Blend === "function" ? createdBy.get(dup) : undefined
                        if (by && by.casterPos === current.casterPos && by.key !== current.key) parent.set(root(current.key), root(by.key))
                    }
                }
                return out
            }
        }
        for (const e of effects) {
            const caster = b.allies[e.casterPos]
            const info = caster && infoOf(e)
            if (!info) continue
            current = e
            try { launchOnce(b, e, caster, info) } catch { /* UI grouping only */ }
        }
        current = undefined
    })
    const groups = new Map<string, string[]>()
    for (const e of effects) groups.set(root(e.key), [...(groups.get(root(e.key)) ?? []), e.key])
    const out = new Map<string, string>()
    for (const keys of groups.values()) if (keys.length > 1) for (const k of keys) out.set(k, keys[0])
    return out
}

type Reach = { dealer: boolean, enemies: number[], allies: number[], rate: number }
function giveEffects(b: Built, list: Given, vortexEnemies?: Record<string, number[]>, allyTargets?: Record<string, number[]>, follow = new Set<string>(), debuffsOnAll = false): Map<string, Reach> {
    const reach = new Map<string, Reach>()
    // buff / debuff strength first: it scales every state its holder gives afterwards
    const landed: { key: string, mstId: number, casterId: number, rate: number }[] = []
    // and the turn adders (ADD_BUFF_TURN / ADD_DEBUFF_TURN, AddTurnUnitStateBase.AddTurnTo at give time): a DoT given
    // afterwards gets its extra turns, which IMM_SLIP_DMG pops (damage x remaining turns)
    const first = (x: Given[number]) => isEffectValueType(x.e.detail.abilityEffectType) || /^ADD_(BUFF|DEBUFF)_TURN$/.test(x.e.detail.abilityEffectType)
    const ordered = [...list.filter(first), ...list.filter(x => !first(x))]
    for (const { e, stacks, copies } of ordered) {
        const caster = b.allies[e.casterPos]
        if (!caster) continue
        const info = infoOf(e)
        if (!info) continue
        let rate = 1
        // App rule: a vortex the user put on chosen enemies (MaxDmgOptions.vortexEnemies) is given with each of them as the
        // main target and kept on that enemy only (whatever its range reaches besides is taken off again)
        const onlyOn = e.detail.abilityEffectType === "VORTEX_ATK" ? vortexEnemies?.[e.key] : undefined
        const vortexStates = () => b.enemies.flatMap(u => (u?._Condition._StateList ?? [])
            .filter((st: any) => st instanceof E.VortexUnitStateBase && st._MstId === info._MstId && st._UserUnitId === caster._Id).map((st: any) => ({ u, st })))
        // App rule: a single-target ally buff the user gave to chosen allies (MaxDmgOptions.allyTargets) is given once per
        // chosen ally as the selected friend, instead of to the dealer only
        // (every single-target ally buff of that skill: one choice per skill, MaxDmgEffect.allyGroup)
        let friends: any[] = (isAllyTargetBuff(e) && e.allyGroup ? allyTargets?.[e.allyGroup]?.map(i => b.allies[i]).filter(Boolean) : undefined) ?? [b.dealer]
        // [CONFIRMED data] CUTOUT start condition set 1278 (cond 783 MainTarget.IsActor == FALSE): never on its caster
        if (e.detail.abilityEffectType === "CUTOUT") friends = friends.filter(f => f !== caster)
        // App rule (user's, 2026-12-10; MaxDmgOptions.debuffsOnAll, Highest Dmg Calc): a single-target / splash debuff
        // (range 1 / 2: [CONFIRMED 3.25] AbilityEffectBase.SelectTargets 0x1963B80 gives range 1 to the main target, range
        // 2 to it and the nearest enemy on each side by PositionId) lands on every enemy, as a team aiming it at
        // different enemies on earlier turns gets it. Each enemy gets exactly what it gets as the main target: the
        // effect is given once per enemy as main target, from that enemy's state before it, and only the main target
        // keeps that launch's state (a re-given state blends into the one there, UnitCondition.AddUnitState 0x15EDED0,
        // so the neighbours' copies would add stacks). A vortex keeps its own rule (vortexEnemies).
        if (debuffsOnAll && !onlyOn && e.side === "enemy" && (e.detail.range === targetRange.TARGET || e.detail.range === targetRange.PROXIMITY)) {
            const isMine = (st: any) => st._MstId === info._MstId && st._UserUnitId === caster._Id
            const units = b.enemies.filter(Boolean)
            const pre = new Map(units.map(u => [u, (u._Condition._StateList as any[]).filter(isMine)]))
            const kept = new Map<any, any[]>()
            const setMine = (u: any, mine: any[]) => { u._Condition._StateList = [...u._Condition._StateList.filter((st: any) => !isMine(st)), ...mine] }
            for (const main of units) {
                for (const u of units) setMine(u, pre.get(u)!)
                for (let n = 0; n < stacks * (copies ?? 1); n++) {
                    const r = launchOnce(b, e, caster, info, main, b.dealer, follow)
                    if (r === undefined) break
                    if (n === 0) rate = r
                }
                kept.set(main, (main._Condition._StateList as any[]).filter(isMine))
            }
            for (const u of units) setMine(u, kept.get(u) ?? pre.get(u)!)
            landed.push({ key: e.key, mstId: info._MstId, casterId: caster._Id, rate })
            continue
        }
        for (const main of onlyOn ? onlyOn.map(i => b.enemies[i]).filter(Boolean) : [b.main]) for (const friend of friends) {
            const before = new Set(onlyOn ? vortexStates().map(x => x.st) : [])
            // every equipped copy of a crystalis is its own passive (the effect list merges them into one row)
            for (let n = 0; n < stacks * (copies ?? 1); n++) {
                const r = launchOnce(b, e, caster, info, main, friend, follow)
                if (r === undefined) break
                if (n === 0) rate = r
            }
            if (onlyOn) for (const { u, st } of vortexStates()) {
                if (u !== main && !before.has(st)) u._Condition._StateList = u._Condition._StateList.filter((s: any) => s !== st)
            }
        }
        // [APPROXIMATION] a vortex always pops in the max: one hit left (RemainAttackCount = v2 when given,
        // VortexUnitStateBase.ctor 0x15F6CF0; VortexProcess 0x18f0260 pops it when a hit takes it to 0), so the evaluated
        // skill's first hit sets it off whatever its hit count. The damage base stays the one fixed at give time.
        if (e.detail.abilityEffectType === "VORTEX_ATK") {
            for (const u of b.enemies) for (const st of u?._Condition._StateList ?? []) {
                if (st instanceof E.VortexUnitStateBase && st._MstId === info._MstId && st._UserUnitId === caster._Id) st.set_RemainAttackCount(1)
            }
        }
        landed.push({ key: e.key, mstId: info._MstId, casterId: caster._Id, rate })
    }
    for (const u of b.dic.values()) u.UpdateParameter?.()
    setDealerHp(b)
    // after every effect is given: a state counts where it is held AND active (its holder conditions, e.g. "while the
    // holder has Beachball's Boon", can depend on a state given later in the list)
    for (const { key, mstId, casterId, rate } of landed) {
        const has = (u: any) => !!u && u._Condition._StateList.some((s: any) => s._MstId === mstId && s._UserUnitId === casterId && s.IsActive$BattleUnit(u))
        reach.set(key, { dealer: has(b.dealer), enemies: b.enemies.map((u, i) => has(u) ? i : -1).filter(i => i >= 0), allies: b.allies.map((u, i) => has(u) ? i : -1).filter(i => i >= 0), rate })
    }
    return reach
}

/** App rule (user's choice, 2026-11-16): Over Break counts at its cap in the theoretical max whenever the team gives
 *  it (any OVER_BREAK_DAMAGE_RECEIVE_RATE_DRIVE kit, e.g. Overdrive Impulse): the Void Ultimates that fill it in battle
 *  are assumed to have landed first. The game's own conditions on the enemy are kept:
 *  [CONFIRMED 3.24] OverBreakDamageReceiveRateDriveUnitState.ApplyOverBreakAddition (0x171B070): the enemy holds the
 *  state (active), is broken at its break-bonus cap (BreakedDamageReceiveRate >= MaxBreakedDamageReceiveRate / 10) and
 *  holds an Element Drive from the same giver; the first state opens the cap (BattleUnit.AddMaxOverBreakBonus 0xC98800,
 *  v1/10) and later hits fill the bonus up to it (AddOverBreakBonus 0x13C1440, Min(bonus + add, max)).
 *  [CONFIRMED 3.24] UnitCondition.Refresh clears it again when no active Element Drive is left, and
 *  BattleDamageCalculator.GetAppliedDamageOfBreakSituation (0x13BAB60) adds OverBreakBonusValue / 100 to the broken
 *  rate for every hit on the enemy (no attacker check).
 *  [APPROXIMATION] the Drive is not raised to its max level (Max Damage reads no Drive level: the Drive's break-gauge
 *  bonuses don't change damage). Exported for scripts/sim probes. */
export function overBreakAtCap(enemies: any[]): void {
    for (const u of enemies) {
        if (!u || !u._BreakPoint.get_HasBreakPoint() || !u._BreakPoint.get_IsBreak()) continue
        if (Math.fround(u._BattleParameter._MaxBreakedDamageReceiveRate / 10) > Math.fround(u._BreakedDamageReceiveRate)) continue
        const states: any[] = u._Condition._StateList
        for (const st of states) {
            if (!(st instanceof E.OverBreakDamageReceiveRateDriveUnitState) || !st.IsActive$BattleUnit(u)) continue
            const drive = states.find(s => s instanceof E.UniqueElementDriveUnitState)
            if (!drive || drive._UserUnitId !== st._UserUnitId || !drive.IsActive$BattleUnit(u)) continue
            if (!(0 < u._MaxOverBreakBonusValue)) u.AddMaxOverBreakBonus(st._MaxOverBreakRatio)
            u.AddOverBreakBonus(u._MaxOverBreakBonusValue)
        }
    }
}

/** Skill objects of the dealer by column. */
function dealerSkills(dealer: any): { base: any[], switches: any[], followUps: any[] } {
    const set = dealer._SkillSet
    const base = [set._SpecialAttack, ...(set._ActiveSkills ?? []).slice(0, 1), set._NormalAttack].filter(Boolean)
    return { base, switches: [...(set._SwitchableSkills ?? [])], followUps: [...(set._AdditionalSkills ?? [])] }
}

/** Ladders of the skill's own effects whose start conditions exclude each other (indexes into the effect list). */
function skillLadders(effects: any[]): number[][] {
    const ladders: number[][] = []
    effects.forEach((eff, i) => {
        const csv = eff._StartConditionSetIdCsv
        if (!csv) return
        const ladder = ladders.find(l => l.every(j => conditionCsvsExclusive(effects[j]._StartConditionSetIdCsv, csv)))
        if (ladder) ladder.push(i)
        else ladders.push([i])
    })
    return ladders.filter(l => l.length > 1)
}

function* combos(ladders: number[][]): Generator<number[]> {
    // one chosen index per ladder
    const idx = ladders.map(() => 0)
    for (let n = 0; n < MAX_COMBOS; n++) {
        yield ladders.map((l, k) => l[idx[k]])
        let k = 0
        while (k < ladders.length) {
            idx[k]++
            if (idx[k] < ladders[k].length) break
            idx[k] = 0
            k++
        }
        if (k === ladders.length) return
    }
}

type SkillPick = (dealer: any) => any

interface Eval { perEnemy: { normal: number, crit: number, avg: number }[], critChance: number }

/**
 * One evaluation: fresh battle, team effects (those allowed for this skill type), the skill launched once.
 * `keep(i)` says which of the skill's own effects stay (ladder choice). Returns per enemy damage and crit chance.
 */
export const RUNS = { n: 0 }
function runOnce(ctx: Ctx, dealerPos: number, pick: SkillPick, crit: boolean, effects: { e: MaxDmgEffect, stacks: number }[],
    keep: (i: number) => boolean, inspect?: (b: Built) => void): { damage: number[], p: number[], mainP: number } | undefined {
    RUNS.n++
    const rnd = new MaxDamageRandom(crit, 0)
    return rnd.run(() => {
        const spare = crit && ctx.spare?.pos === dealerPos ? ctx.spare.b : undefined
        if (spare) { ctx.spare = undefined; rnd.mainId = spare.main?._Id ?? 0 }
        const b = spare ?? buildBattle(ctx, dealerPos, rnd)
        if (!b.dealer) return undefined
        const skill = pick(b.dealer)
        if (!skill) return undefined
        const type = actorSkillTypeOf(skill)
        const allowed = effects.filter(({ e }) => { const r = actorSkillTypeRestriction(e.detail.activeConditionSetIdCsv); return !r || r.has(type) })
        giveEffects(b, allowed, ctx.opts.vortexEnemies, ctx.opts.allyTargets, ctx.follow, !!ctx.opts.debuffsOnAll)
        overBreakAtCap(b.enemies)
        const list: any[] = skill.launcher._AbilityEffectList
        const own = list.filter((eff: any, i: number) => {
            if (!keep(i)) return false
            // the dealer's own row inflicting an ailment turned off on the page (it missed)
            if (ctx.opts.ailmentsOff?.includes(eff._EffectType)) return false
            const r = actorSkillTypeRestriction(eff._ActiveConditionSetIdCsv)
            if (r && !r.has(type)) return false
            if (ctx.opts.enemyStates && !ailmentConditionsMet([eff._StartConditionSetIdCsv, eff._ActiveConditionSetIdCsv], ctx.opts.enemyStates, ctx.enemyApps.length)) return false
            // the wave's enemy count is known: "while fewer than N enemies" rows only fire when there are (start
            // conditions, checked in the dealer's bundle: friends = the team, opponents = the wave)
            if (!unitCountConditionsMet([eff._StartConditionSetIdCsv], ctx.allyCount, ctx.enemyApps.length)) return false
            return true
        })
        own.forEach(eff => clearConditions(eff, undefined, hpKept(b, b.dealer)))
        skill.launcher._AbilityEffectList = own
        const p = b.enemies.map(u => u ? Math.min(1, Math.max(0, (b.dealer.GetProcessedCtr() + u.GetProcessedRcvCtr(b.dealer)) / 100)) : 0)
        const mainP = b.main ? b.dealer.GetProcessedCtr() + b.main.GetProcessedRcvCtr(b.dealer) : 0
        inspect?.(b)
        const notices = skill.Triggering(b.d, b.main?._Id ?? 0, b.dealer, b.dealer._Id).GetNoticeList()
        const damage = b.enemies.map(() => 0)
        for (const n of notices) {
            const i = b.enemies.findIndex(u => u && u._Id === n.AffectedUnitId)
            if (i < 0) continue
            for (const x of [...(n.Damages ?? []), ...(n.BarrierDamages ?? [])]) damage[i] += x._DamageValue
        }
        return { damage, p, mainP }
    })
}

type Given = { e: MaxDmgEffect, stacks: number, copies?: number }[]
type Run = NonNullable<ReturnType<typeof runOnce>>
const sumOf = (r: Run) => r.damage.reduce((s, x) => s + x, 0)

/** The skill's own effects (of a skill object that was never launched), or undefined when it deals no damage. */
function probeSkill(skill: any): any[] | undefined {
    const probe = skill ? [...skill.launcher._AbilityEffectList] : undefined
    if (!probe || !probe.some((eff: any) => eff instanceof E.DamageAbilityEffectBase)) return undefined
    return probe
}

/** The skill's best crit run with `effects`: its own rows whose start conditions exclude each other count one at a time,
 *  every choice is run and the largest total is kept. */
function bestCrit(ctx: Ctx, dealerPos: number, pick: SkillPick, probe: any[], effects: Given): { keep: (i: number) => boolean, crit: Run } | undefined {
    const ladders = skillLadders(probe)
    const inLadder = new Set(ladders.flat())
    let best: { keep: (i: number) => boolean, crit: Run } | undefined
    for (const choice of combos(ladders)) {
        const chosen = new Set(choice)
        const keep = (i: number) => !inLadder.has(i) || chosen.has(i)
        const crit = runOnce(ctx, dealerPos, pick, true, effects, keep)
        if (!crit) continue
        if (!best || sumOf(crit) > sumOf(best.crit)) best = { keep, crit }
    }
    return best
}

/** Rungs worth trying. Rungs of one kind (same effect type, range, role, element, skill-type restriction and start /
 *  active conditions apart from the tier ones) differ only in strength, and damage is monotonic in an effect's strength
 *  (up or down), so the best one is the strongest or the weakest; the rest need a run each. */
function candidateRungs(l: Given): number[] {
    const d0 = l[0].e.detail
    const kind = (x: Given[number]) => {
        const d = x.e.detail
        return [d.abilityEffectType, d.range, d.role ?? 0, d.element ?? 0, [...(actorSkillTypeRestriction(d.activeConditionSetIdCsv) ?? [])].sort().join(), x.e.side, x.e.casterPos].join("|")
    }
    const strength = (x: Given[number]) => Math.abs(x.e.detail.value1 ?? 0) * x.stacks * (x.copies ?? 1)
    if (l.every(x => kind(x) === kind(l[0]))) {
        const s = l.map(strength)
        const weakest = s.indexOf(Math.min(...s)), strongest = s.indexOf(Math.max(...s))
        void d0
        return s[weakest] === s[strongest] ? [] : [...new Set([strongest, weakest])]
    }
    return l.map((_, i) => i)
}

/**
 * The column's maximum over the team's effect ladders (MaxDmgEffect.tier: rungs that cannot count together): one rung per
 * ladder, chosen by coordinate ascent on the crit total (start: the strongest rung by value, then each ladder tries its
 * other rungs while that raises the total). `base` = every other effect.
 */
function evaluateSkill(ctx: Ctx, dealerPos: number, pick: SkillPick, probe: any[] | undefined, base: Given, ladders: Given[]): (Eval & { rungs: string[], keep: (i: number) => boolean }) | undefined {
    if (!probe) return undefined
    const choice = ladders.map(() => 0)
    const given = () => [...base, ...ladders.map((l, k) => l[choice[k]])]
    let best = bestCrit(ctx, dealerPos, pick, probe, given())
    if (!best) return undefined
    for (let pass = 0, improved = true; improved && pass < 4; pass++) {
        improved = false
        ladders.forEach((l, k) => {
            const was = choice[k]
            for (const r of candidateRungs(l)) {
                if (r === choice[k]) continue
                const keep = choice[k]
                choice[k] = r
                const run = bestCrit(ctx, dealerPos, pick, probe, given())
                if (run && sumOf(run.crit) > sumOf(best!.crit)) best = run
                else choice[k] = keep
            }
            if (choice[k] !== was) improved = true
        })
    }
    const effects = given()
    // max only (MaxDmgOptions.critOnly): the every-hit-crits totals are final; no normal run, no average
    if (ctx.opts.critOnly) {
        const perEnemy = best.crit.damage.map(c => ({ normal: NaN, crit: c, avg: NaN }))
        return { perEnemy, critChance: NaN, rungs: ladders.map((l, k) => l[choice[k]].e.key), keep: best.keep }
    }
    const normal = runOnce(ctx, dealerPos, pick, false, effects, best.keep)
    if (!normal) return undefined
    const perEnemy = best.crit.damage.map((c, i) => {
        const n = normal.damage[i], p = normal.p[i]
        return { normal: n, crit: c, avg: Math.round(n * (1 - p) + c * p) }
    })
    return { perEnemy, critChance: normal.mainP, rungs: ladders.map((l, k) => l[choice[k]].e.key), keep: best.keep }
}

const strongest = (list: (SkillDamage | undefined)[]) => list.reduce<SkillDamage | undefined>((b, s) => s && (!b || s.total.crit > b.total.crit) ? s : b, undefined)

function skillDamage(ev: Eval & { rungs?: string[] }, type: TargetType, label: string, name?: string, note?: string): SkillDamage {
    const total = ev.perEnemy.reduce((s, x) => ({ normal: s.normal + x.normal, crit: s.crit + x.crit, avg: s.avg + x.avg }), { normal: 0, crit: 0, avg: 0 })
    const out: SkillDamage = { type, label, name, note, perEnemy: ev.perEnemy, total, critChance: ev.critChance }
    if (ev.rungs) Object.defineProperty(out, "_rungs", { value: ev.rungs, enumerable: false, configurable: true })
    return out
}

/** The stage mode's passives each ally holds in battle (EngineBattle.stagePassives, kept only where the passive's role /
 *  element condition matches the unit: [CONFIRMED 3.19] BattleUnit.GetPassiveSkills (0x1395AB0) -> IsMatch(element)
 *  0x1399F00 / IsMatch(role) 0x1399F60 against CharacterParameter.Element / Role = the style's (CharacterParameter
 *  .ctor)). buildBattle removes them with the kit's passives; they come back as "Stage" effects with conditions met,
 *  like the kit's (e.g. the Vanguard Activation Phase buffs count as active, accumulating buffs at max stacks). */
function stageEffectsOf(setup: EngineBattleSetup): StagePassive[][] {
    const lists = EngineBattle.stagePassives(setup)
    if (!lists.length) return []
    E.bindMasterData()
    const passiveMst = E.BattleMstReaderBase.get_Instance(E.PassiveSkillMstModel)
    const styleMst = E.BattleMstReaderBase.get_Instance(E.StyleMstModel)
    return lists.map((list, i) => {
        const k: any = setup.allies[i]
        const style = styleMst.GetModelByKey(k?.engineStyleMstId ?? k?.data?.id)
        return list.flatMap(({ passiveSkillMstId, source }) => {
            const mst = passiveMst.GetModelByKey(passiveSkillMstId)
            if (mst == null || !style) return []
            if (mst.ConditionElement !== 0 && style.Element !== mst.ConditionElement) return []
            if (mst.ConditionRole !== 0 && style.Role !== mst.ConditionRole) return []
            const details = (passiveDetailsByMstId.get(passiveSkillMstId) ?? []) as unknown as SkillDetail[]
            return details.length ? [{ passiveSkillMstId, source, details }] : []
        })
    })
}

/** Max Damage on the 1:1 engine; `enemies` = the page's wave list (index order of the result). */
export function computeMaxDamageEngine(allies: PvPKioku[], stage: EngineMaxDmgStage, enemies: QuestEnemyAppearance[], attackerPos: number, opts: MaxDmgOptions = {}): MaxDmgResult {
    const setup = setupOf(allies, stage.stageId, opts.partyBuffId)
    const mainIdx = Math.min(Math.max(0, opts.mainTargetIdx ?? 0), Math.max(0, enemies.length - 1))
    const stagePassives = stageEffectsOf(setup)
    const effects = collectTeamEffects(allies, attackerPos, { slipDamage: true, stagePassives })
    // MaxDmgOptions.landableAilments: only the ailments the team inflicts count (conditions), and they come from the
    // team's own effects (no generic ailment state on the enemies)
    let ailmentGive = opts.enemyStates ?? []
    if (opts.landableAilments) {
        const inflicted = new Set(effects.filter(e => e.side === "enemy" && e.applies && !opts.excluded?.has(e.key)
            && !(e.detail.abilityEffectType === "VORTEX_ATK" && opts.vortexEnemies?.[e.key]?.length === 0)).map(e => e.detail.abilityEffectType))
        const missed = new Set(opts.ailmentsOff ?? [])
        opts = { ...opts, enemyStates: opts.landableAilments.filter(t => inflicted.has(t) && !missed.has(t)) }
        ailmentGive = []
    }
    const ctx: Ctx = { setup, waveIdx: stage.waveIdx, phase: Math.max(1, stage.phase ?? 1), enemyApps: enemies, opts, mainIdx, allyCount: allies.length, ailmentGive }
    ctx.follow = followTypes(effects)
    const members: MemberDamage[] = []
    let enemySummary: MaxDmgResult["enemies"] = []
    let trace: MaxDmgTrace | undefined

    for (let pos = 0; pos < allies.length; pos++) {
        if (opts.onlyPos !== undefined && pos !== opts.onlyPos) {
            members.push({ pos, name: allies[pos].name, skills: [], best: undefined })
            continue
        }
        const passEffects = pos === attackerPos ? effects : collectTeamEffects(allies, pos, { slipDamage: true, stagePassives })
        // one target choice per skill for its single-target ally buffs, anchored on the first of them
        const anchors = new Map<string, string>()
        for (const e of passEffects) if (isAllyTargetBuff(e)) {
            const g = `${e.casterPos}|${e.source}`
            if (!anchors.has(g)) anchors.set(g, e.key)
            e.allyGroup = anchors.get(g)
        }
        // a vortex put on chosen enemies (vortexEnemies) is on unless that list is empty, whatever the default
        const offOf = (e: MaxDmgEffect) => {
            const chosen = e.detail.abilityEffectType === "VORTEX_ATK" ? opts.vortexEnemies?.[e.key] : undefined
            if (chosen) return chosen.length === 0
            const allies = isAllyTargetBuff(e) && e.allyGroup ? opts.allyTargets?.[e.allyGroup] : undefined
            if (allies) return allies.length === 0 || !!opts.excluded?.has(e.key)
            // an ailment turned off on the page (it missed): none of its effects land
            if (opts.ailmentsOff?.includes(e.detail.abilityEffectType)) return true
            return opts.excluded?.has(e.key) || (vortexOffByDefault(e, pos, passEffects) && !opts.included?.has(e.key))
        }
        const stacksOf = (e: MaxDmgEffect) => offOf(e) ? 0 : Math.max(0, Math.min(e.maxStacks, opts.stacks?.get(e.key) ?? e.maxStacks))
        // The wave's unit counts are known, so "while N enemies remain" conditions are evaluated, not assumed: start
        // conditions in the caster's (an ally's) bundle, active conditions in the holder's (the dealer for buffs, an enemy
        // for debuffs, whose friends are the enemies).
        const countsOk = (e: MaxDmgEffect) => unitCountConditionsMet([e.detail.startConditionSetIdCsv], allies.length, enemies.length)
            && (e.side === "ally" ? unitCountConditionsMet([e.detail.activeConditionSetIdCsv], allies.length, enemies.length)
                : unitCountConditionsMet([e.detail.activeConditionSetIdCsv], enemies.length, allies.length))
        const ailmentsOk = (d: SkillDetail) => !opts.enemyStates
            || ailmentConditionsMet([d.startConditionSetIdCsv, d.activeConditionSetIdCsv], opts.enemyStates, enemies.length)
        // Slip damage (a vortex popping, a DoT popped by IMM_SLIP_DMG) goes through its OWNER's damage pipeline, not the
        // popping hit's: [CONFIRMED 3.19]
        // BattleDamageCalculator.GetSlipDamageResult (0x13A7580) takes the state's _UserUnitId as attackUnit, and
        // GetSlipDamageValue (0x13A7DD0) uses that unit's processed ATK (GetDefenseCorrectedDamage 0x13A48E0, capped at 2x),
        // DMG dealt / ongoing / vortex DMG dealt (GetProcessedGiveDamage 0x13A5BC0) and element bonuses. So the self-only
        // buffs of another member whose vortex counts here, or whose DoT the dealer can pop (IMM_SLIP_DMG in its kit), are
        // given to that member (their crystalis, portrait, ability, ascension).
        const popsSlip = kitHasEffect(allies[pos], "IMM_SLIP_DMG")
        const slipOwners = new Set(passEffects.filter(e => (e.detail.abilityEffectType === "VORTEX_ATK" || (popsSlip && isSlipDamageType(e.detail.abilityEffectType)))
            && e.casterPos !== pos && stacksOf(e) > 0 && ailmentsOk(e.detail) && countsOk(e)).map(e => e.casterPos))
        const forOwner = (e: MaxDmgEffect) => !e.applies && e.side === "ally" && e.detail.range === targetRange.SELF && slipOwners.has(e.casterPos)
        // Effects that count, and ladders of rungs that cannot count together (one rung each, chosen per column).
        const base: Given = []
        const ladderOf = new Map<string, Given>()
        const blended = pos === attackerPos && !opts.scoreOnly ? blendGroups(ctx, pos, passEffects) : undefined
        for (const e of passEffects) {
            if (pos === attackerPos) {
                e.blendGroup = blended?.get(e.key)
                e.tierUsed = undefined; e.reach = undefined; e.rate = undefined
                e.defaultOff = vortexOffByDefault(e, pos, passEffects) || undefined
                e.forOwner = forOwner(e) || undefined
            }
            const stacks = stacksOf(e)
            if (!stacks || !ailmentsOk(e.detail) || !(e.applies || forOwner(e)) || !countsOk(e)) continue
            const copies = e.source === "Crystalis" ? Math.max(1, ((allies[e.casterPos] as any).crys as number[] ?? []).filter(c => c === (e.detail as any).passiveSkillMstId).length) : 1
            if (e.tier) ladderOf.set(e.tier.group, [...(ladderOf.get(e.tier.group) ?? []), { e, stacks, copies }])
            else base.push({ e, stacks, copies })
        }
        const ladders = [...ladderOf.values()].map(l => l.sort((a, b) => a.e.tier!.rank - b.e.tier!.rank))
        // scoreOnly: built under the crit hook, so the member's first crit run can use this battle (Ctx.spare)
        const spareCrit = !!opts.scoreOnly
        ctx.spare = undefined
        const pickRnd = new MaxDamageRandom(spareCrit, 0)
        const pickers = pickRnd.run(() => {
            const b = buildBattle(ctx, pos, spareCrit ? pickRnd : new MaxDamageRandom(false, 0))
            if (!enemySummary.length) enemySummary = enemies.map((a, i) => {
                const u = b.enemies[i]
                const canBreak = !!u && u._BreakPoint.get_HasBreakPoint()
                const broken = !!u && u._BreakPoint.get_IsBreak()
                return {
                    name: enemyName(a), hp: u?._MaxHP ?? a.hp, def: u?._BattleParameter?._DEF ?? a.def, broken,
                    breakRate: broken ? u._BreakedDamageReceiveRate : 100, canBreak,
                }
            })
            if (!b.dealer) return undefined
            if (spareCrit) ctx.spare = { pos, b }
            const s = dealerSkills(b.dealer)
            const byId = (id: number) => (dealer: any) => dealer._SkillSet.GetSkill(id)
            const of = (sk: any) => ({ pick: byId(sk._Id), type: actorSkillTypeOf(sk), name: sk._Name, probe: probeSkill(sk) })
            return { base: s.base.map(of), switches: s.switches.map(of), followUps: s.followUps.map(of) }
        })
        if (!pickers) { members.push({ pos, name: allies[pos].name, skills: [], best: undefined }); continue }
        // how each column was evaluated (its skill and own-ladder choice), for the trace run
        const howOf = new Map<SkillDamage, { pick: SkillPick, keep: (i: number) => boolean }>()
        const run = ({ pick, probe }: { pick: SkillPick, probe: any[] | undefined }) => {
            try { return evaluateSkill(ctx, pos, pick, probe, base, ladders) } catch (err) { console.warn("Max damage (engine):", err); return undefined }
        }
        const remember = (s: SkillDamage, pick: SkillPick, keep: (i: number) => boolean) => { howOf.set(s, { pick, keep }); return s }
        const skills: SkillDamage[] = []
        // a team score reads the Ultimate only (MaxDmgOptions.onlyUltimate): the other columns are not evaluated
        // the PvE page's "what was missing?" reads one column (MaxDmgOptions.onlyColumn): only that one is evaluated
        const columns = opts.onlyUltimate ? pickers.base.filter(p => p.type === "SpecialAttack")
            : opts.onlyColumn ? pickers.base.filter(p => (LABEL_OF[p.type] ?? p.type) === opts.onlyColumn) : pickers.base
        columns.forEach(p => {
            const ev = run(p)
            if (ev) skills.push(remember(skillDamage(ev, TARGET_TYPE_OF[p.type], LABEL_OF[p.type] ?? p.type), p.pick, ev.keep))
        })
        const switchSkill = opts.onlyUltimate || (opts.onlyColumn && opts.onlyColumn !== "Switch Skill") ? undefined : strongest(pickers.switches.map(p => {
            const ev = run(p)
            return ev ? remember(skillDamage(ev, TARGET_TYPE_OF[p.type], "Switch Skill", p.name || undefined, `replaces ${LABEL_OF[p.type] ?? p.type}`), p.pick, ev.keep) : undefined
        }))
        // follow-ups come on top of an action, never the best column: not needed for a score
        const followUp = opts.scoreOnly ? undefined : strongest(pickers.followUps.map(p => {
            const ev = run(p)
            return ev ? skillDamage(ev, TargetType.fuaId, "Follow-up", p.name || undefined, p.type === "EtherBlow" ? "Ether Blow" : "Follow-up") : undefined
        }))
        const best = strongest([...skills, switchSkill])
        if (pos === attackerPos && !opts.scoreOnly) {
            // UI bookkeeping, for the rungs the dealer's best column used: where each effect landed (every skill type
            // allowed), its strength rate, and which rungs were left out for another one
            const rungs = new Set((best as any)?._rungs ?? ladders.map(l => l[0].e.key))
            for (const l of ladders) for (const { e } of l) if (!rungs.has(e.key)) e.tierUsed = l.find(x => rungs.has(x.e.key))?.e.key
            const given = [...base, ...ladders.flatMap(l => l.filter(x => rungs.has(x.e.key)))]
            new MaxDamageRandom(false, 0).run(() => {
                const b = buildBattle(ctx, pos, new MaxDamageRandom(false, 0))
                if (!b.dealer) return
                const reach = giveEffects(b, given, ctx.opts.vortexEnemies, ctx.opts.allyTargets, ctx.follow, !!ctx.opts.debuffsOnAll)
                for (const e of passEffects) {
                    const x = reach.get(e.key)
                    if (!x) continue
                    e.reach = e.side === "ally" ? { dealer: x.dealer, enemies: [], allies: x.allies } : { dealer: false, enemies: x.enemies }
                    e.rate = x.rate
                }
            })
            const how = best && howOf.get(best)
            if (opts.trace && best && how) {
                try { trace = traceBest(ctx, pos, how.pick, how.keep, given, best.name ? `${best.label} (${best.name})` : best.label, allies) }
                catch (err) { console.warn("Max damage trace:", err) }
            }
        }
        for (const s_ of [...skills, switchSkill, followUp]) if (s_) delete (s_ as any)._rungs
        members.push({ pos, name: allies[pos].name, skills, best, switchSkill, followUp })
    }
    return { effects, members, enemies: enemySummary, trace }
}

/** "Stats for nerds": the dealer's best column run once more, every hit a crit, with the engine's damage steps recorded
 *  (battle/EngineDamageTrace) and the units' stats read after the team's effects are given. */
function traceBest(ctx: Ctx, pos: number, pick: SkillPick, keep: (i: number) => boolean, given: Given, skill: string, kiokus: PvPKioku[]): MaxDmgTrace | undefined {
    let snap: Omit<MaxDmgTrace, "hits" | "dealt" | "skill"> | undefined
    let ids: number[] = []
    let from = 0   // hits recorded before the skill (giving the team's effects) are not the skill's
    const names = new Map<number, string>()
    const nameOf = (u: any) => names.get(u?._Id) ?? `Unit ${u?._Id ?? "?"}`
    const { value, hits } = traceDamage(seen => runOnce(ctx, pos, pick, true, given, keep, b => {
        from = seen.length
        b.allies.forEach((u, i) => names.set(u._Id, kiokus[i]?.name ?? `Ally ${i + 1}`))
        b.enemies.forEach((u, i) => { if (u) names.set(u._Id, enemyName(ctx.enemyApps[i])) })
        ids = b.enemies.map(u => u?._Id ?? -1)
        snap = {
            dealer: unitStats(b.dealer, nameOf(b.dealer)),
            allies: b.allies.map(u => unitStats(u, nameOf(u))),
            enemies: b.enemies.map(u => u ? enemyStats(u, nameOf(u), b.dealer) : undefined),
        }
    }), nameOf)
    if (!value || !snap) return undefined
    return { skill, ...snap, hits: hits.slice(from).map(h => ({ ...h, enemyIdx: ids.indexOf(h.defenderId) })), dealt: value.damage }
}
