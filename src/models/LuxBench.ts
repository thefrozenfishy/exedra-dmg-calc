// Lux bench: how much a character changes a damage dealer's output, measured with the battle engine, with
// Lux☆Magica as the blank slate (beta charts on the Kioku Grid page).
//
// The setup mirrors the legacy Kioku Grid charts: enemies with 3000 DEF, weak to every element and broken at a
// 500% damage-taken rate, and a team of Lux plus the character being measured. The numbers come from the 1:1 engine
// (src/engine) against dummies made of game-shaped master data (battle/EngineBench.ts):
//   - ultimateDamage: the dealer's Ultimate launched in the game's battle code (battle/EngineMaxDamage), with every
//     buff/debuff of the team active at full stacks, every hit a crit ("Max Burst").
//   - simulatedDealerDamage: a battle played for a fixed amount of action value (AV) with the bench's fixed play
//     (BenchPolicy below), counting only the damage the dealer itself deals ("Average Damage"). The rest of the team's
//     damage is ignored, so a support that also hits hard doesn't count, only what it changes about the dealer.
// Gear (benchKioku `gear`): the dealer Lux, the reference Lux and every character measured wear 3 crystalis (the game's
// slots, EX counting as one) with the same 9 sub crystalis (BENCH_SUB_CRYS: SPD +12, crit rate +15%, crit DMG +30%),
// the portrait Farewell to a Future Unseen and The Universe's Edge (A5, max level) as support, of which only the stats
// count (its passive only works on Attackers in game; the bench gives nobody it, so every role wears the same gear,
// user's choice 2026-11-15: supportStatsOnly). The dealer / reference Lux also gets the average self buffs of the 5 star Attackers
// (averageAttackerSelfBuffs). The filler Lux stay bare: their gear only acts on themselves.
// Crystalis (user's choice 2026-12-02): a damage dealer (damage dealer chart, and the reference Lux it is compared to)
// wears the best 3 of EX, Towering Offense++ (Towering Bulwark++ for DEF-based damage), its element's crystalis,
// Dominant Blow++ and Mighty Hit++: the set with the highest plain Average Damage over a Fast (5 turn) run
// (LuxBenchCharts.dealerCrys), used for every battle length and for Max Burst. The buff chart's dealer Lux wears the
// reference Lux's set; the supports measured wear EX, Towering Offense++ / Bulwark++ and their element's (SUPPORT_CRYS:
// only their own damage would change). The break chart: EX, Quickstep++, Mana Infusion++.
// The dummies have SPD 1, so they never get a turn within the run: they don't attack, and (broken units only
// recover at their own turn start) they stay broken once broken. In Average Damage they start unbroken with a 1-point
// break gauge, so the first hit breaks them and "on enemy break" effects trigger once (EngineBench.benchBattle); Max
// Burst evaluates them already broken.
import { PvPKioku } from "./PvPKioku";
import { Kioku } from "./Kioku";
import { BattleType } from "../types/enums"
import type { RngMode } from "./BattleRng";
import { actorSkillTypeRestriction, breakRateConditionUsed, critConditionUsed, hpConditionsMet, unitCountConditionsMet } from "./BattleConditionParser";
import type { QuestEnemyAppearance } from "./PvE";
import { kiokuData } from "../utils/helpers";
import { passiveDetails, skillDetailsByMstId } from "../utils/skillData";
import { KiokuConstants, TargetType, type BattleEvent, type BattleSnapshot, type KiokuArgs, type SkillDetail } from "../types/KiokuTypes";
import { Ailment, elementMap, KiokuElement, KiokuRole, LuxMagica } from "../types/enums";
import { computeMaxDamageEngine } from "../battle/EngineMaxDamage";
import { E } from "../battle/engineBundle";
import { AILMENT_STATE, BENCH_BROKEN_RATE, BENCH_DEF, BenchRng, benchBattle, benchPassive, isSetupTargetRoll, benchSkills, benchStage, benchStyle, keepAilment, keepStates, middleEnemy, type BenchPassiveRow } from "../battle/EngineBench";
import { collectTeamEffects } from "./MaxDamage";
import { BENCH_CRYS_PICK_AV } from "../utils/luxBenchCache";
export { BENCH_CRYS_PICK_AV }
import { BENCH_FULL_HP_PERCENT, BENCH_HP_PERCENT, BENCH_MAX_BREAKS, exCrysIds, kitDetails, kitHasHpCondition, kitHasOverBreak, kitLimits, neutralIdentity } from "./KitLimits";

export { BENCH_BROKEN_RATE, BENCH_DEF }
// "Infinite" SP: topped up to this whenever time moves forward. Truly endless SP never ends a chain of battle skills
// that act again at the same moment (Tenebrous Arcana's extra action, Thunder Torrent hasting herself): those drain
// the 5 SP and end, as in the game, while every normal turn starts with SP.
const SP_REFILL = 5

/** `count` dummies (the bench stage's appearance rows); the middle one is the main target (single-target skills hit it). */
export function benchEnemies(count: number): QuestEnemyAppearance[] {
    return benchStage(count).enemies
}

/** What a bench unit counts as for element/role-limited effects. A key that is present replaces the unit's own
 *  value, `undefined` included: such a unit matches no element (or role) restriction, like the legacy charts'
 *  "no context" Lux. `ailment` is not about the unit: every enemy carries that ailment for the whole run. */
// crit: the break chart's "100% crit" bar (every ally crits on every hit, SimOptions.teamCrit)
// maxBreak: the dummies' broken damage rate in % (their max; default BENCH_BROKEN_RATE), the buff chart's "max break"
// bars of Over Break kits (BENCH_MAX_BREAKS)
// hp: every ally's HP in % of max HP for the whole run (default BENCH_HP_PERCENT = 10), the "100% HP" bars of kits with
// own-HP conditions (kitHasHpCondition, BENCH_FULL_HP_PERCENT)
export interface BenchIdentity { element?: KiokuElement, role?: KiokuRole, ailment?: Ailment, crit?: boolean, maxBreak?: number, hp?: number }

const enemyStatesOf = (ailment?: Ailment): string[] => ailment ? [AILMENT_STATE[ailment]] : []

export { exCrysIds }

// ── Bench gear (the same build for everyone measured, see the header)
export const BENCH_PORTRAIT = "Farewell to a Future Unseen"
export const BENCH_SUPPORT = "The Universe's Edge"
const TOWERING_OFFENSE = 3004, TOWERING_BULWARK = 3005, DOMINANT_BLOW = 3023 // SelectionAbility ids (++)
const ELEMENT_CRYS: Record<KiokuElement, number> = {
    [KiokuElement.Flame]: 3014, [KiokuElement.Aqua]: 3015, [KiokuElement.Forest]: 3016, // Inferno++, Torrent++, Verdure++
    [KiokuElement.Light]: 3017, [KiokuElement.Dark]: 3018, [KiokuElement.Void]: 3019,   // Radiance++, Chaos++, Nullity++
}
// Break chart gear (user's choice): Quickstep++ and Mana Infusion++ next to the EX crystalis, the portrait Proof of
// Friends Again (SPD +20%) and Cherry Blizzard as support (Breakers: SPD +20% at battle start, the highest
// unconditional SPD of the Breaker supports, tied with ones that also give break +5), the same for every character
// measured (the support only works on Breakers, as the game's support target rule has it: matchSupportToIdentity).
export const BENCH_BREAK_PORTRAIT = "Proof of Friends Again"
export const BENCH_BREAK_SUPPORT = "Cherry Blizzard"
const QUICKSTEP = 3006, MANA_INFUSION = 3011, MIGHTY_HIT = 3008 // SelectionAbility ids (++)
// Sub crystalis of every geared bench unit, 3 per crystalis (user's choice 2026-12-02): SPD +4, crit rate +5%, crit DMG
// +10% (the max rolls) three times each: SPD +12, crit rate +15%, crit DMG +30%.
export const BENCH_SUB_CRYS = [4034, 4034, 4034, 4044, 4044, 4044, 4054, 4054, 4054]

/** A crystalis slot of the bench gear, resolved per unit: "ex" its EX crystalis, "offense" / "bulwark" Towering
 *  Offense++ / Bulwark++, "element" the crystalis of the element it deals damage in, "weakness" Dominant Blow++,
 *  "crit" Mighty Hit++. */
export type BenchCrysSlot = "ex" | "offense" | "bulwark" | "element" | "weakness" | "crit"
const SUPPORT_CRYS = (name: string): BenchCrysSlot[] => ["ex", dealsDefDamage(name) ? "bulwark" : "offense", "element"]
/** Every set of 3 a damage dealer may wear (the 5 candidates, 10 sets); the default set (stat, element, Dominant
 *  Blow++, the bench gear before 2026-12-02) first, so it wins ties. */
export function dealerCrysSets(name: string): BenchCrysSlot[][] {
    const c: BenchCrysSlot[] = [dealsDefDamage(name) ? "bulwark" : "offense", "element", "weakness", "crit", "ex"]
    const out: BenchCrysSlot[][] = []
    for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) for (let k = j + 1; k < c.length; k++) out.push([c[i], c[j], c[k]])
    return out
}
const crysIdsOf = (slots: BenchCrysSlot[], name: string, element: KiokuElement | undefined): number[] => slots.flatMap(s =>
    s === "ex" ? exCrysIds(name) : s === "offense" ? [TOWERING_OFFENSE] : s === "bulwark" ? [TOWERING_BULWARK]
        : s === "element" ? (element ? [ELEMENT_CRYS[element]] : []) : s === "weakness" ? [DOMINANT_BLOW] : [MIGHTY_HIT])
// The support unit as BestTeamCalculator.fromKey reads it: A5, max levels, no gear of its own.
const benchSupportKey = (name = BENCH_SUPPORT) => [name, undefined, undefined, KiokuConstants.maxAscension, KiokuConstants.maxKiokuLvl,
    KiokuConstants.maxMagicLvl, KiokuConstants.maxHeartphialLvl, KiokuConstants.maxSpecialLvl, [], []]

/** Whether a kit's damage (basic attack, battle skill, ultimate) is mostly DEF-based (DMG_DEF rows): those wear
 *  Towering Bulwark++ instead of Towering Offense++. */
function dealsDefDamage(name: string): boolean {
    const d = kiokuData[name] as any
    if (!d) return false
    let def = 0, other = 0
    for (const id of [d.attack_id, d.skill_id, d.special_id]) {
        for (const r of (skillDetailsByMstId.get(id * 100 + 1) ?? []) as SkillDetail[]) {
            if (r.abilityEffectType === "DMG_DEF") def++
            else if (r.abilityEffectType.startsWith("DMG_")) other++
        }
    }
    return def > other
}

/** A bench unit: the kit at the given levels with its EX crystalis, whatever `args` carries. With `gear`, the bench
 *  gear instead (header): the crystalis `crys` (default SUPPORT_CRYS; "element" is the identity's element when one is
 *  given), BENCH_SUB_CRYS, portrait and support; `gear: "break"` the break chart's (BENCH_BREAK_PORTRAIT above). */
export function benchKioku(args: Omit<KiokuArgs, "crysIDs" | "subCrysIDs"> & Partial<KiokuArgs>, as?: BenchIdentity, gear: boolean | "break" = false, roleStats = true, crys?: BenchCrysSlot[]): PvPKioku {
    const bare = { ...args, portrait: undefined, supportKey: undefined, crysIDs: exCrysIds(args.name), subCrysIDs: [] } as KiokuArgs
    const element = (as && "element" in as ? as.element : kiokuData[args.name]?.element) as KiokuElement | undefined
    const geared = gear === "break"
        ? { ...bare, portrait: BENCH_BREAK_PORTRAIT, supportKey: benchSupportKey(BENCH_BREAK_SUPPORT), crysIDs: [...bare.crysIDs, QUICKSTEP, MANA_INFUSION], subCrysIDs: BENCH_SUB_CRYS } as KiokuArgs
        : gear ? { ...bare, portrait: BENCH_PORTRAIT, supportKey: benchSupportKey(), crysIDs: crysIdsOf(crys ?? SUPPORT_CRYS(args.name), args.name, element), subCrysIDs: BENCH_SUB_CRYS } as KiokuArgs : bare
    const k = new PvPKioku(geared)
    if (gear === true) supportStatsOnly(k)
    // Lux given a role (any, Breaker included) also gets that role's stats: the average HP/ATK/DEF of its 5 stars (Lux
    // herself excluded) at her levels, so e.g. an Attacker-identity Lux hits like an average Attacker. Gear adds what the
    // portrait and support add to her own stats (support stats x 0.16, portrait stats, as in Kioku.getBase*).
    // `roleStats` false: the identity only (the buff chart's dealers, see LuxBenchCharts.dealer).
    if (as?.role && args.name === LuxMagica && roleStats) {
        const stats = averageRoleStats(as.role, args)
        if (stats) {
            const plain = gear ? new Kioku(bare) : k
            const hp = stats.hp + k.getBaseHp() - plain.getBaseHp(), atk = stats.atk + k.getBaseAtk() - plain.getBaseAtk(), def = stats.def + k.getBaseDef() - plain.getBaseDef()
            k.getBaseHp = () => hp
            k.getBaseAtk = () => atk
            k.getBaseDef = () => def
        }
    }
    if (as && ("element" in as || "role" in as)) {
        (k as any).data = { ...k.data, ...("element" in as ? { element: as.element } : {}), ...("role" in as ? { role: as.role } : {}) }
        if (gear) matchSupportToIdentity(k)
        // In engine battles the unit's element and role come from its StyleMst row: a made-up style with this identity
        // (the unit then also deals its damage in that element, as any unit of that element does).
        ;(k as any).engineStyleMstId = benchStyle(k.data.id, k.data.element as KiokuElement | undefined, k.data.role as KiokuRole | undefined)
    }
    // A dealer tested as an element also deals damage in it: "forest DMG dealt" buffs and the like are gated on the
    // element of the hit, not of the unit (UpElementDmgRateRatioUnitState, 0x16e3d70), and Lux's damage rows are Light.
    // Without this a Forest-identity Lux still hit in Light and got only her unit-gated buffs (Sumire's forest field
    // gave its crit rate but not its +30%): her skills as made-up rows in that element (EngineBench.benchSkills).
    if (as?.element) {
        const kk = k as any
        kk.engineSkillIds = benchSkills({
            attack: [k.data.attack_id, kk.attackLvl], skill: [k.data.skill_id, kk.skillLvl], special: [k.data.special_id, Math.max(1, kk.specialLvl)],
        }, as.element)
    }
    return k
}

// Average base HP/ATK/DEF of every 5 star of a role (Lux excluded) at the given levels: kit stats, magic and heart
// levels and ascension only, like a bench unit (no portrait, support or crystalis). Cached per role and levels.
const roleStatCache = new Map<string, { hp: number, atk: number, def: number } | undefined>()
function averageRoleStats(role: KiokuRole, levels: Pick<KiokuArgs, "ascension" | "kiokuLvl" | "magicLvl" | "heartphialLvl" | "specialLvl">) {
    const key = [role, levels.ascension, levels.kiokuLvl, levels.magicLvl, levels.heartphialLvl, levels.specialLvl].join(":")
    if (roleStatCache.has(key)) return roleStatCache.get(key)
    const units = Object.entries(kiokuData)
        .filter(([name, d]) => d.rarity === 5 && d.role === role && name !== LuxMagica)
        .map(([name]) => new Kioku({ ...levels, name, crysIDs: [], subCrysIDs: [] } as KiokuArgs))
    const avg = (f: (k: Kioku) => number) => Math.round(units.reduce((sum, k) => sum + f(k), 0) / units.length)
    const stats = units.length ? { hp: avg(k => k.getBaseHp()), atk: avg(k => k.getBaseAtk()), def: avg(k => k.getBaseDef()) } : undefined
    roleStatCache.set(key, stats)
    return stats
}

// [BENCH] Damage gear: the support's stats (x 0.16, Kioku.getBase*) without its passive, for every role. The stats are
// fixed as they are now and the support is taken off, so neither PvPKioku's effect list nor the engine adapter
// (adapter/NetworkUnits, which adds a support's passive by its target) gives the passive.
function supportStatsOnly(k: PvPKioku) {
    const kk = k as any, sup = kk.support
    if (!sup) return
    const hp = k.getBaseHp(), atk = k.getBaseAtk(), def = k.getBaseDef()
    k.getBaseHp = () => hp
    k.getBaseAtk = () => atk
    k.getBaseDef = () => def
    const id = sup.data.support_id * 100 + sup.supportLvl
    k.effects = k.effects.filter(e => (e as any).passiveSkillMstId !== id)
    k.triggerOrderEffects = k.triggerOrderEffects.filter(e => (e as any).passiveSkillMstId !== id)
    kk.support = undefined
}

// A support works only on a unit of its target role / element. PvPKioku checked the unit's own (Lux: Breaker, Light);
// engine battles check the identity's (adapter/NetworkUnits reads `data`), and Max Damage gives the passives from
// `effects`, so the effect list follows the identity too.
function matchSupportToIdentity(k: PvPKioku) {
    const kk = k as any, sup = kk.support
    if (!sup) return
    const id = sup.data.support_id * 100 + sup.supportLvl
    const applies = [k.data.role, k.data.element].includes(sup.data.support_target)
    const has = k.effects.some(e => (e as any).passiveSkillMstId === id)
    if (applies && !has) {
        const rows = Object.values(passiveDetails).filter((d: any) => d.passiveSkillMstId === id)
            .map(d => ({ ...d, _noEffectValueScale: true } as unknown as SkillDetail)) // support passives are never scaled (PvPKioku)
        k.effects.push(...rows)
        k.triggerOrderEffects.push(...rows)
    } else if (!applies && has) {
        k.effects = k.effects.filter(e => (e as any).passiveSkillMstId !== id)
        k.triggerOrderEffects = k.triggerOrderEffects.filter(e => (e as any).passiveSkillMstId !== id)
    }
}

// ── Average self buffs of the 5 star Attackers (on the dealer / reference Lux)

// What counts: the stat buffs below, from every 5 star Attacker's kit at the given levels (EX crystalis included) that
// land on the Attacker itself (own and team-wide buffs, the effect list's `applies` for the dealer), the strongest rung of
// each ladder of exclusive ones. Summed per type and skill restriction over all of them, divided by their number.
// Left out: kit-specific states (UNIQUE_BUFF*, shields, DMG taken down, ...), and buffs only for follow-ups or Ether Blows
// (Lux has neither). Ultimate- / Battle Skill-only buffs keep that restriction; enemy-count conditions are checked for
// the run's enemy count, own-HP conditions for the run's ally HP (hpConditionsMet; Lux's made-up passive has no
// conditions, so the buffs are fixed per HP); every other condition counts as met (as Max Damage does).
const SELF_BUFF_TYPES = new Set(["UP_ATK_RATIO", "UP_ATK_ACCUM_RATIO", "UP_GIV_DMG_RATIO", "UP_GIV_DMG_ACCUM_RATIO",
    "UP_CTR_FIXED", "UP_CTR_RATIO", "UP_CTR_ACCUM_RATIO", "UP_CTD_FIXED", "UP_CTD_RATIO", "UP_CTD_ACCUM_RATIO",
    "UP_SPD_RATIO", "UP_SPD_ACCUM_RATIO", "UP_WEAK_ELEMENT_DMG_RATIO", "UP_WEAK_ELEMENT_DMG_ACCUM_RATIO",
    "UP_ELEMENT_DMG_RATE_RATIO", "UP_EP_RECOVER_RATE_RATIO"])
// The game's condition sets for "own Ultimate" / "own Battle Skill" (ActorSkillType + Self.IsActor).
const SPECIAL_ONLY = "317", SKILL_ONLY = "316"
export type SelfBuffScope = "all" | "special" | "skill"
export interface AverageSelfBuff { type: string, scope: SelfBuffScope, value1: number }

function selfBuffScope(csv: string | undefined, enemies: number): SelfBuffScope | undefined {
    if (!unitCountConditionsMet([csv], 5, enemies)) return undefined
    const types = actorSkillTypeRestriction(csv)
    if (!types) return "all"
    if (types.has("SpecialAttack") && types.has("ActiveSkill")) return "all"
    return types.has("SpecialAttack") ? "special" : types.has("ActiveSkill") ? "skill" : undefined
}

const selfBuffCache = new Map<string, AverageSelfBuff[]>()
/** The average self buffs of the 5 star Attackers (see above) at `levels`, against `enemies` enemies. */
export function averageAttackerSelfBuffs(enemies: number, levels: Pick<KiokuArgs, "ascension" | "kiokuLvl" | "magicLvl" | "heartphialLvl" | "specialLvl">, hp = BENCH_HP_PERCENT): AverageSelfBuff[] {
    const key = [enemies, levels.ascension, levels.kiokuLvl, levels.magicLvl, levels.heartphialLvl, levels.specialLvl, hp].join(":")
    let v = selfBuffCache.get(key)
    if (v) return v
    const names = Object.entries(kiokuData).filter(([, d]) => d.rarity === 5 && d.role === KiokuRole.Attacker).map(([n]) => n)
    const filler = benchKioku({ ...levels, name: LuxMagica, ascension: 0 }, { element: undefined, role: undefined })
    const sum = new Map<string, number>()
    for (const name of names) {
        const x = benchKioku({ ...levels, name })
        for (const e of collectTeamEffects([x, filler, filler, filler, filler], 0)) {
            if (e.casterPos !== 0 || e.side !== "ally" || !e.applies || (e.tier && e.tier.rank > 0)) continue
            if (!SELF_BUFF_TYPES.has(e.detail.abilityEffectType)) continue
            if (!hpConditionsMet(e.detail.startConditionSetIdCsv, hp) || !hpConditionsMet(e.detail.activeConditionSetIdCsv, hp)) continue
            const scope = selfBuffScope(e.detail.activeConditionSetIdCsv, enemies)
            if (!scope) continue
            const k = `${e.detail.abilityEffectType}|${scope}`
            sum.set(k, (sum.get(k) ?? 0) + (e.detail.value1 ?? 0) * e.maxStacks)
        }
    }
    v = [...sum].map(([k, total]) => {
        const [type, scope] = k.split("|")
        return { type, scope: scope as SelfBuffScope, value1: names.length ? Math.round(total / names.length) : 0 }
    }).filter(b => b.value1 > 0)
    selfBuffCache.set(key, v)
    return v
}

/** Gives a bench unit `buffs` as a made-up passive (EngineBench.benchPassive), equipped like a crystalis: engine battles
 *  trigger it at battle start, Max Damage gives it from the effect list. Element-limited DMG buffs are for `k`'s element. */
function giveSelfBuffs(k: PvPKioku, buffs: AverageSelfBuff[]) {
    const element = Number(Object.entries(elementMap).find(([, e]) => e === k.data.element)?.[0] ?? 0)
    const rows: BenchPassiveRow[] = buffs.map(b => ({
        type: b.type, value1: b.value1,
        element: b.type === "UP_ELEMENT_DMG_RATE_RATIO" ? element : 0,
        activeConditionSetIdCsv: b.scope === "special" ? SPECIAL_ONLY : b.scope === "skill" ? SKILL_ONLY : "",
    }))
    const p = benchPassive(rows)
    const kk = k as any
    kk.crys.push(p.passiveSkillMstId)
    k.effects.push(...p.details)
    k.triggerOrderEffects.push(...p.details)
}

/** Kits whose effects react to crits: a "critical hit happened" condition (CTDUnitCount 303, e.g. Absolute Rain's
 *  "on critical hit, ATK +10%") or a state used up by a crit (UP/DWN_CTD_CONSUME_FIXED). For those the expected-crit
 *  shortcut would miss the procs, so their battles roll crits as in the game. */
export function kitReactsToCrits(k: PvPKioku): boolean {
    return kitDetails(k).some(d => d.abilityEffectType.includes("CTD_CONSUME") || critConditionUsed([d.startConditionSetIdCsv, d.activeConditionSetIdCsv]))
}

/** Elements and roles a kit's effects are limited to: the TargetElement/TargetRole of its effects (damage effects
 *  aside, where `element` is the attack element) and the IS_ELEMENT_TYPE / IS_ROLE_TYPE conditions they use.
 *  Covers the basic attack, battle skill, ultimate, every passive and the follow-up skills they grant. */
export function kitRestrictions(k: PvPKioku): { elements: KiokuElement[], roles: KiokuRole[], ailments: Ailment[] } {
    return kitLimits(k) // KitLimits (shared with the Kioku Grid bar tooltips)
}

/** The ailment an effect type gives (WEAKNESS, CURSE_ATK -> CURSE, BLEED_ATK -> BLEED, ...), if any. */
const ailmentOfType = (type: string): Ailment | undefined =>
    (Object.values(Ailment) as string[]).find(a => type === a || type.startsWith(a + "_")) as Ailment | undefined

/** Max Burst: the dealer's Ultimate, every hit a crit, total over every enemy it hits. With `ailment`, every enemy
 *  carries it and the team's ailment conditions are checked against it (the other conditions count as met).
 *  `immune`: ailments the enemies cannot carry (benchImmunities, as in Average Damage): the team's effects that give
 *  them are left out (Max Damage gives every effect as landed, so the dummies' parry alone would not stop them). */
export function ultimateDamage(allies: PvPKioku[], dealerPos: number, enemyCount: number, ailment?: Ailment, immune: Ailment[] = [], maxBreak = BENCH_BROKEN_RATE, hp = BENCH_HP_PERCENT): { damage: number, critChance: number } {
    const { stageId, enemies } = benchStage(enemyCount, immune, false, maxBreak)
    const excluded = immune.length ? new Set(collectTeamEffects(allies, dealerPos, { slipDamage: true })
        .filter(e => immune.includes(ailmentOfType(e.detail.abilityEffectType)!)).map(e => e.key)) : undefined
    const result = computeMaxDamageEngine(allies, { stageId, waveIdx: 0 }, enemies, dealerPos, {
        battleType: BattleType.Solo,
        broken: enemies.map(() => true),
        breakRate: enemies.map(() => maxBreak),
        mainTargetIdx: Math.trunc(enemyCount / 2),
        onlyPos: dealerPos,
        enemyStates: enemyStatesOf(ailment),
        excluded,
        allyHpPercent: hp, // every ally at the run's HP, own-HP conditions evaluated (BenchIdentity.hp)
    })
    const ult = result.members[dealerPos]?.skills.find(s => s.type === TargetType.specialId)
    return { damage: ult?.total.crit ?? 0, critChance: ult?.critChance ?? 0 }
}

export interface SimOptions {
    av: number          // action value to play (100 AV = 1 turn)
    seed: number
    rngMode?: RngMode   // only "seed" (drawn per roll label, see EngineBench.BenchRng)
    infiniteSp?: boolean // the allies' SP is refilled before every turn, see SP_REFILL (bench-only, not a game rule)
    ailment?: Ailment   // every enemy carries this ailment for the whole run
    immune?: Ailment[]  // ailments that never land on the enemies (100% parry on the dummies), see benchImmunities
    maxBreak?: number   // the dummies' broken damage rate in % (initial = max), default BENCH_BROKEN_RATE
    allyHp?: number     // [BENCH] every ally's HP in % of max HP, set again before every action (default BENCH_HP_PERCENT)
    // [BENCH] Filled with the dealer's damage at these other broken rates (%), from this same battle: every hit it lands
    // on a broken dummy rescaled by (rate' + Over Break) / (rate + Over Break), see trackBrokenHits. Only valid when the
    // team plays the same at every rate (breakRateSafe); damage runs only. Scaled like the result (perAv).
    altBreaks?: { rates: number[], totals: number[] }
    // APP MOD (not game code): every hit deals its expected crit damage (runtime.AppMods.expectedCritDamage)
    expectedCrits?: boolean
    onAction?: (state: BattleSnapshot, elapsed: number) => void  // every counted action (debugging)
    // Whether anything in the run was random (a real roll). The engine has no "expected crit" damage (a hit crits or
    // not), so a run with crit chances between 0 and 100% is random and is averaged over seeds (LuxBenchCharts.simTotal).
    report?: { random: boolean }
    // [BENCH] Damage per AV instead of a hard cut at `av`: the damage of the dealer's actions within the run, divided by
    // the time of its next own turn (scaled back to `av`). Speed then counts continuously: a turn that comes 3 AV earlier
    // shows, where with the hard cut it only matters once it fits one more action in.
    perAv?: boolean
    // [BENCH] "break": count the break gauge the dealer removes instead of its damage (trackBreak), on dummies whose
    // gauge never runs out (benchStage `gauge`) except for one break each, see simulatedDealerDamage
    measure?: "damage" | "break"
    // [BENCH] Every ally's base crit rate (BattleParameter.CTR, per mille) is set to 1000 = 100% before every action, so
    // every hit crits (GetProcessedCtr adds the crit buffs on top; the roll is f32(rand*100) < rate)
    teamCrit?: boolean
    // [BENCH] Filled with the SP the dealer's own actions cost over the run (scaled like the result with perAv): SP
    // spent minus SP it generated (a Basic Attack +1, its SP-gain effects), see trackSp
    sp?: { cost: number }
}

/** [BENCH] Instrumentation, not game code: the break value of every hit as the game computes it, reported with the
 *  hit's attacker: BreakPoint.Decrease (0x14A2800) passes its processed break damage (CalculateProcessedBreakPointDamage)
 *  to DecreaseValue before the clamp to the gauge, so a hit that empties the gauge still counts in full. A dummy that is
 *  still broken when the next hit's Decrease runs (Decrease removes nothing while broken) is first recovered the way the
 *  game recovers a broken unit at its turn start (ActExecutor.TurnBegin: BreakPoint.ResetValue, broken rate 0), so it is
 *  only broken in between: the rest of the breaking action's hits count too. Returns the undo. */
function trackBreak(onValue: (attacker: any, value: number) => void): () => void {
    const proto = E.BreakPoint.prototype as any
    const decrease = proto.Decrease, decreaseValue = proto.DecreaseValue
    const stack: any[] = []
    proto.Decrease = function (this: any, attackUnit: any, defenseUnit: any, ...rest: any[]) {
        if (this.get_HasBreakPoint() && this.get_IsBreak()) recoverBreak(defenseUnit)
        stack.push(attackUnit)
        try { return decrease.call(this, attackUnit, defenseUnit, ...rest) } finally { stack.pop() }
    }
    proto.DecreaseValue = function (this: any, value: number) {
        if (stack.length) onValue(stack[stack.length - 1], value)
        return decreaseValue.call(this, value)
    }
    return () => { proto.Decrease = decrease; proto.DecreaseValue = decreaseValue }
}

/** [BENCH] A broken unit's turn-start recovery (ActExecutor.TurnBegin, a broken unit that can act): gauge full, broken
 *  damage rate 0. */
function recoverBreak(unit: any) {
    unit._BreakPoint.ResetValue()
    unit.BreakedDamageReceiveRate = 0
}

/** [BENCH] Instrumentation, not game code: every SpReferee.AddSp made while a unit runs a Basic Attack, a Battle Skill
 *  or an SP-gain effect is reported as that unit's (NormalAttack.Execute +1, ActiveSkill.Execute -cost with step-ups,
 *  GainSpFixedAbilityEffect.Triggering +v1; those are the only AddSp callers). The requested amount counts, before
 *  the 0..6 clamp. Returns the undo. */
function trackSp(onAdd: (user: any, sp: number) => void): () => void {
    const stack: any[] = []
    const undo: (() => void)[] = []
    const wrap = (proto: any, name: string, userArg: number) => {
        const orig = proto[name]
        proto[name] = function (this: any, ...a: any[]) {
            stack.push(a[userArg])
            try { return orig.apply(this, a) } finally { stack.pop() }
        }
        undo.push(() => { proto[name] = orig })
    }
    wrap(E.NormalAttack.prototype, "Execute", 2)
    wrap(E.ActiveSkill.prototype, "Execute", 2)
    wrap(E.GainSpFixedAbilityEffect.prototype, "Triggering", 1)
    const ref = E.SpReferee.prototype as any, add = ref.AddSp
    ref.AddSp = function (this: any, team: any, sp: number) {
        if (stack.length) onAdd(stack[stack.length - 1], sp)
        return add.call(this, team, sp)
    }
    undo.push(() => { ref.AddSp = add })
    return () => { for (const f of undo.reverse()) f() }
}

/** [BENCH] Instrumentation, not game code: every hit `isDealer` lands on a broken dummy, with the broken rate and the
 *  Over Break bonus it was computed at. Both are read just before the call, as the game's first step reads them:
 *  [CONFIRMED 3.24] BattleDamageCalculator.GetAttackDamageResult (0x13BADF0) / GetSlipDamageValue (0x13BF200) start with
 *  GetAppliedDamageOfBreakSituation (0x13BAB60): damage x (BreakedDamageReceiveRate + OverBreakBonusValue) / 100; every
 *  later step is a multiplication up to the final Ceiling (and Max(1), shields, barriers: none on the dummies), so the
 *  hit at another rate is this one x (rate' + bonus) / (rate + bonus) [APPROXIMATION: the Ceiling, < 1 per hit].
 *  Returns the undo. */
function trackBrokenHits(isDealer: (u: any) => boolean, onHit: (damage: number, rate: number, bonus: number) => void): () => void {
    const C = E.BattleDamageCalculator as any
    const attack = C.GetAttackDamageResult, slip = C.GetSlipDamageValue
    const brokenState = (d: any) => d?._BreakPoint?.get_HasBreakPoint() && d._BreakPoint.get_IsBreak()
        ? { rate: d._BreakedDamageReceiveRate as number, bonus: Math.max(0, d._OverBreakBonusValue ?? 0) as number } : undefined
    const sum = (list: any[] | undefined) => (list ?? []).reduce((a, x) => a + x._DamageValue, 0)
    C.GetAttackDamageResult = function (this: any, a: any, d: any, ...rest: any[]) {
        const st = isDealer(a) ? brokenState(d) : undefined
        const notice = attack.call(this, a, d, ...rest)
        if (st) onHit(sum(notice?.Damages) + sum(notice?.BarrierDamages), st.rate, st.bonus)
        return notice
    }
    C.GetSlipDamageValue = function (this: any, a: any, d: any, ...rest: any[]) {
        const st = isDealer(a) ? brokenState(d) : undefined
        const v = slip.call(this, a, d, ...rest)
        if (st) onHit(v, st.rate, st.bonus)
        return v
    }
    return () => { C.GetAttackDamageResult = attack; C.GetSlipDamageValue = slip }
}

/** [BENCH] Whether a team plays the same battle at every dummy broken rate, so that one battle gives every "max break"
 *  bar (SimOptions.altBreaks): no condition of any unit reads the broken rate or a damage amount
 *  (breakRateConditionUsed), and no vortex (its pop counts in the popping hit's damage, but is computed for its owner).
 *  Otherwise each rate is its own battle. */
const breakSafeCache = new WeakMap<PvPKioku, boolean>()
function breakRateSafe(team: PvPKioku[]): boolean {
    return team.every(k => {
        let v = breakSafeCache.get(k)
        if (v === undefined) breakSafeCache.set(k, v = !kitDetails(k).some(d => d.abilityEffectType === "VORTEX_ATK"
            || breakRateConditionUsed([d.startConditionSetIdCsv, d.activeConditionSetIdCsv])))
        return v
    })
}

// How players actually run some kits, where the bench's default play (Battle Skill whenever there is SP, ally-target
// skills on the dealer) is unrealistic.
//   Tenebrous Arcana: her Battle Skill gives 1 Magic and an extra action, her Ultimate 3 Magic, and her Basic Attack
//   always consumes 3 Magic (boosted at 3, passive 15035): Basic Attack whenever she is at 3 Magic, Battle Skill
//   otherwise (never a Battle Skill at 3 Magic). A streak count (3 skills, then attack) missed the Magic from her
//   Ultimate: she then cast 3 Battle Skills at full Magic first.
//   Thunder Torrent: always her Battle Skill, its haste on the dealer (another ally when she is the dealer), never
//   herself.
//   Judgement Earth: her Battle Skill (heal, MP, and at A2 "special attack DMG +20%" on whoever it heals) on the dealer.
//   Baldamente Fortissimo: her debuff comes from her counterattack, and the dummies never attack. Her counter's
//   elemental RES down (follow-up 650310, 5% x 3 stacks) is kept on the main target at max stacks for the whole run.
const PLAY_PATTERNS: Record<string, {
    action?: (streak: number, self: any) => "skill" | "attack"
    // ally target: the unit to put it on (undefined: the default, the dealer)
    target?: (self: any, dealer: any, allies: any[]) => any
    // skill rows whose states this unit keeps on the main target for the whole run, at max stacks
    enemyStates?: () => SkillDetail[]
}> = {
    "Judgement Earth": { target: (self, dealer) => dealer !== self ? dealer : undefined },
    "Baldamente Fortissimo": {
        enemyStates: () => ((skillDetailsByMstId.get(650310) ?? []) as SkillDetail[]).filter(d => d.abilityEffectType === "DWN_ELEMENT_RESIST_ACCUM_RATIO"),
    },
    "Tenebrous Arcana": { action: (_streak, self) => self._Condition._ChargePoint >= 3 ? "attack" : "skill" },
    "Thunder Torrent": {
        action: () => "skill",
        target: (self, dealer, allies) => dealer !== self ? dealer : allies.find(k => k !== self && !k.IsDead),
    },
}

/** Average Damage: total damage dealt by the dealer slot during a bench battle of `opts.av` action value (with
 *  `measure: "break"`, the break gauge it removes).
 *  Break runs [BENCH]: the dummies' gauge never runs out (benchStage `gauge`), but at the dealer's first decision every
 *  dummy's gauge is set to 1 point, so the dealer's first hit on each breaks it through the game's break code and
 *  "on enemy break" effects trigger once (as in the damage runs, whose 1-point gauges break on the first hit). A broken
 *  dummy is recovered before the next action or break hit (trackBreak / recoverBreak), and every hit counts the break
 *  value the game computes for it, the breaking one included: the result is what the dealer would remove from a gauge
 *  that never runs out, plus what its on-break effects add. */
export function simulatedDealerDamage(allies: PvPKioku[], dealerPos: number, enemyCount: number, opts: SimOptions): number {
    const breakRun = opts.measure === "break"
    const { stageId } = benchStage(enemyCount, opts.immune ?? [], breakRun, opts.maxBreak)
    const nameOf = (u: any) => allies[u._PositionId - 1]?.name
    let director: any
    const allyUnits = () => [...director.battleUnitBundle.allyList].sort((a: any, b: any) => a._PositionId - b._PositionId)
    const dealerUnit = () => allyUnits()[dealerPos]
    let actor: any
    const streak = new Map<any, number>()
    // The bench's play (Manual control answered by BenchRng): ultimates as soon as they are ready, Battle Skill whenever
    // there is SP (PLAY_PATTERNS aside), enemy targets on the middle dummy, ally targets on the dealer.
    const rng = new BenchRng(opts.seed, (kind, _label, options, units) => {
        if (kind === "action") {
            if (options[0] === "Continue") return 1 // between actions: fire the first ready ultimate
            const want = PLAY_PATTERNS[nameOf(actor)]?.action?.(streak.get(actor) ?? 0, actor)
            const skill = options.findIndex(o => o.startsWith("Battle Skill")), attack = options.indexOf("Basic Attack")
            const i = want === "attack" ? attack : skill >= 0 ? skill : attack
            streak.set(actor, i === skill ? (streak.get(actor) ?? 0) + 1 : 0)
            return i
        }
        if (kind === "target" && units?.length) {
            if (units[0]._Team !== 0) return Math.max(0, units.indexOf(middleEnemy(director)))
            const dealer = dealerUnit()
            const pick = PLAY_PATTERNS[nameOf(actor)]?.target?.(actor, dealer, allyUnits()) ?? dealer
            return Math.max(0, units.indexOf(pick))
        }
        return 0
    })
    // Kit special cases (PLAY_PATTERNS.enemyStates): kept on the main target as if given by that unit, at max stacks.
    const preApplied = allies.flatMap((k, pos) => (PLAY_PATTERNS[k.name]?.enemyStates?.() ?? []).map(d => ({ pos, d })))
    const keep = (d: any) => {
        director = d
        keepAilment(d, opts.ailment)
        for (const { pos, d: row } of preApplied) {
            const main = middleEnemy(d)
            const id = (row as any).skillDetailMstId as number
            if (main && !main._Condition._StateList.some((s: any) => s._MstId === id && s._UserUnitId === allyUnits()[pos]?._Id)) {
                keepStates(d, allyUnits()[pos], main, [id], () => Math.max(1, row.value2 || 1))
            }
        }
    }
    let lastRefill = -1
    let primed = !breakRun
    const enemyUnits = () => [...director.battleUnitBundle.enemyList] as any[]
    // [BENCH] Ally HP fixed at the run's share of max HP (BenchIdentity.hp), like the SP refill: set at setup (before the
    // battle-start passives) and again before every action, so heals, HP costs and max HP changes don't move it and every
    // own-HP condition is judged at that HP (BattleUnit.CalculationHpRate = HP * 100 / MaxHP). Rounded up so that
    // "HP >= X%" holds at X%, at least 1.
    const allyHp = opts.allyHp ?? BENCH_HP_PERCENT
    const setAllyHp = (d: any) => {
        for (const u of d.battleUnitBundle.allyList) {
            if (u.IsDead) continue
            const max = u._MaxHP
            u._HP = Math.min(max, Math.max(1, Math.ceil(max * allyHp / 100)))
        }
    }
    // before every action: the kept states, the allies' HP, and (break runs) a broken dummy recovers
    const prepare = (d: any) => {
        keep(d)
        setAllyHp(d)
        if (opts.teamCrit) for (const u of d.battleUnitBundle.allyList) u._BattleParameter._CTR = Math.max(u._BattleParameter._CTR, 1000)
        if (breakRun) for (const u of enemyUnits()) if (u._BreakPoint.get_IsBreak()) recoverBreak(u)
    }
    const battle = benchBattle(allies, stageId, rng, {
        beforeAction: prepare,
        unitSnapshots: !!opts.onAction, // the run reads only events and who acted (onAction is for debugging)
        // the player selects the dealer as the ally target, as it aims every ally-targeted skill at the dealer (until v31
        // the selected ally was InitializeBattle's random pick, averaged over the seeds)
        selectedAlly: d => [...d.battleUnitBundle.allyList].sort((a: any, b: any) => a._PositionId - b._PositionId)[dealerPos],
        // Refill only when time has moved since the last refill: an extra action at the same moment (a haste to 100%,
        // Tenebrous Arcana's extra action) keeps the SP it has.
        beforeDecision: (unit, b) => {
            actor = unit
            // break runs: one break per dummy, by the dealer's first hit (see the doc comment)
            if (!primed && unit === dealerUnit()) {
                primed = true
                for (const u of enemyUnits()) if (u._BreakPoint._PointValue > 1) u._BreakPoint._PointValue = 1
            }
            if (!opts.infiniteSp) return
            if (lastRefill < 0 || b.elapsed > lastRefill) {
                const sp = b.director.spReferee
                sp.allySp = Math.max(sp.allySp, SP_REFILL)
                lastRefill = b.elapsed
            }
        },
    })
    director = battle.director
    let total = 0
    const mods = E.AppMods // runtime.AppMods (APP MOD switches, not game code)
    const savedMod = mods.expectedCritDamage
    mods.expectedCritDamage = !!opts.expectedCrits
    let spCost = 0
    const untrack = opts.sp ? trackSp((user, sp) => { if (user === dealerUnit()) spCost -= sp }) : undefined
    const untrackBreak = breakRun ? trackBreak((attacker, v) => { if (attacker === dealerUnit()) total += v }) : undefined
    // other broken rates: the difference each counted hit would make there (altBreaks)
    const altRates = !breakRun ? opts.altBreaks?.rates ?? [] : []
    let altDelta = altRates.map(() => 0)
    const untrackRates = altRates.length ? trackBrokenHits(u => u === dealerUnit(), (dmg, rate, bonus) => {
        altRates.forEach((r, i) => { altDelta[i] += dmg * ((r + bonus) / (rate + bonus) - 1) })
    }) : undefined
    try {
    // A vortex pops inside the hit that sets it off; the engine reports it with that hit (its attacker), not as its
    // owner's damage [APPROXIMATION vs the old bench, which moved it to the owner].
    // (break runs count in trackBreak)
    const count = (events: BattleEvent[] | undefined) => {
        if (breakRun) return
        for (const ev of events ?? []) {
            if (!ev.sourceIsTeam1 || ev.sourcePos !== dealerPos) continue
            if (ev.kind === "hit" || ev.kind === "dot") total += ev.amount
        }
    }
    // An action counts if it starts within the run: the one that would start after it is played (the battle only
    // knows its time once it advances to it) but not counted.
    const isDealerTurn = (st: BattleSnapshot) => st.lastTeamIsTeam1 && st.lastActorPos === dealerPos && !st.actionLabel
        && st.lastTargetType !== TargetType.fuaId
    let nextTurn = 0
    while (!battle.isOver) {
        prepare(director)
        const spBefore = spCost, totalBefore = total, altBefore = [...altDelta]
        const states = battle.executeNextAction()
        if (!states.length) break
        if (battle.elapsed > opts.av) {
            spCost = spBefore // the action past the run doesn't count
            total = totalBefore
            altDelta = altBefore
            if (states.some(isDealerTurn)) nextTurn = battle.elapsed
            break
        }
        for (const state of states) { count(state.events); opts.onAction?.(state, battle.elapsed) }
    }
    untrack?.()
    untrackBreak?.()
    untrackRates?.()
    // Per-AV rate: play on (counting nothing) to the dealer's first own turn past the run.
    if (opts.perAv && !nextTurn) {
        while (!battle.isOver && battle.elapsed < opts.av * 3) {
            prepare(director)
            const states = battle.executeNextAction()
            if (!states.length) break
            if (states.some(isDealerTurn)) { nextTurn = battle.elapsed; break }
        }
    }
    // random beyond crits: a crit roll only matters with rolled crits (with expected crits it only sets the IsCritical
    // flag, which nothing in a team without crit reactions reads)
    // The setup's random targets left as picked (who the enemies attack / support) only count when something read them
    // (watchSetupTargets): unread, every seed plays the same battle, so one battle gives the mean exactly (most runs,
    // Lux's baselines included, rolled 10 identical battles for those picks alone).
    if (opts.report) opts.report.random = rng.setupTargetRead
        || rng.events.some((e, i) => (!opts.expectedCrits || e.kind !== "crit") && !isSetupTargetRoll(rng, e, i))
    const scale = opts.perAv && nextTurn > 0 ? opts.av / nextTurn : 1
    if (opts.sp) opts.sp.cost = spCost * scale
    if (opts.altBreaks) opts.altBreaks.totals = altRates.map((_, i) => (total + altDelta[i]) * scale)
    return total * scale
    } finally {
        untrack?.()
        untrackBreak?.()
        untrackRates?.()
        mods.expectedCritDamage = savedMod
    }
}

// ── The two Kioku Grid charts ──

const identityKey = (id: BenchIdentity) => `${id.element ?? "-"}/${id.role ?? "-"}/${id.ailment ?? "-"}${id.crit ? "/crit" : ""}${id.maxBreak && id.maxBreak !== BENCH_BROKEN_RATE ? `/b${id.maxBreak}` : ""}${id.hp !== undefined && id.hp !== BENCH_HP_PERCENT ? `/h${id.hp}` : ""}`

/** Max Burst and Average Damage: an ailment the kit reacts to is a question of whether the enemies CAN carry it, not of who puts it
 *  there. A run without that ailment makes the enemies immune to it, so a kit that applies it itself and reacts to it
 *  (Bebe-O'-Lantern curses her Candyholic target, and Candyholic only lowers DEF while the target is cursed) shows
 *  the difference in its ailment bar instead of always having it. A run with one of them keeps it on the enemies
 *  (as before) and makes them immune to the kit's other ones. */
export const benchImmunities = (kitAilments: Ailment[], ailment?: Ailment): Ailment[] => kitAilments.filter(a => a !== ailment)

/** One bar of a chart: the gain (%) in one dealer identity. `critRate` is the dealer's Ultimate crit chance. */
export interface BenchRow extends BenchIdentity { gain: number, critRate?: number, sp?: number }

export interface BenchOptions {
    seeds: number   // rolled battles averaged for Average Damage when anything in it is random (see simTotal)
    av: number      // action value per battle
    infiniteSp?: boolean // see SimOptions
}

type KiokuInput = Omit<KiokuArgs, "crysIDs" | "subCrysIDs"> & Partial<KiokuArgs>

/**
 * Support chart: a Lux dealer with the character in slot 2 and three Lux fillers, compared to five Lux; the dealer
 * has no element or role (the main bar) or one the character's kit is limited to (variant bars). Attacker chart:
 * the character as the dealer (its own element and role) compared to Lux as the dealer with the average 5 star
 * Attacker stats (see benchKioku), the same for every role, both with four fillers. Always 5 units (user's choice).
 * Lux's baselines are computed once per identity / enemy count and reused. Every bench Lux (dealer, fillers,
 * reference) is A0 at max levels, so she has no follow-up. The dealer / reference Lux wear the bench gear and the
 * average 5 star Attacker self buffs; the characters measured get the gear from the caller (benchKioku `gear`).
 */
export class LuxBenchCharts {
    private readonly luxArgs: KiokuInput
    private readonly attackerLevels: KiokuInput
    private readonly reference: PvPKioku
    private readonly filler: PvPKioku
    private readonly dealers = new Map<string, PvPKioku>()
    private readonly references = new Map<string, PvPKioku>()
    private readonly ultBase = new Map<string, { damage: number, critChance: number }>()
    private readonly simBase = new Map<string, number>()
    private readonly opts: BenchOptions
    private picker?: LuxBenchCharts // the Fast-run bench that picks crystalis sets (pickBench)
    private readonly luxSets = new Map<number, BenchCrysSlot[]>()

    // Lux as given (the page passes A5, max levels), at A0 for every bench unit: her A1 follow-up charges a Magic from
    // every ally's battle skill, so at A5 a character casting several battle skills a turn (Tenebrous Arcana's extra
    // actions) showed as a damage buff.
    constructor(lux: KiokuInput, opts: BenchOptions) {
        this.luxArgs = { ...lux, ascension: 0 }
        // the Attackers whose self buffs Lux gets: Lux's levels at max ascension (the page passes A5, max levels)
        this.attackerLevels = { ...lux, ascension: KiokuConstants.maxAscension }
        this.opts = opts
        this.reference = benchKioku(this.luxArgs)
        this.filler = benchKioku(this.luxArgs, { element: undefined, role: undefined })
    }

    // The dealer / reference Lux: bench gear plus the average Attacker self buffs (they depend on the enemy count).
    // The average Attacker self buffs depend on the run's ally HP (their own-HP conditions, averageAttackerSelfBuffs).
    // Crystalis: `crys`, else the reference Lux's set at this enemy count (luxCrys).
    private gearedLux(as: BenchIdentity, enemies: number, hp?: number, roleStats = true, crys?: BenchCrysSlot[]): PvPKioku {
        const k = benchKioku(this.luxArgs, as, true, roleStats, crys ?? this.luxCrys(enemies))
        giveSelfBuffs(k, averageAttackerSelfBuffs(enemies, this.attackerLevels, hp))
        return k
    }

    // Buff chart dealer: Lux's own stats whatever role she is tested as (user's choice, 2026-11-30): a bar then differs
    // from the plain bar only by the effects it tests. With the role's average stats, an Attacker dealer also changed
    // what the support's other buffs were worth (Helpers on Parade's additional DMG, one hit at 40% ATK, is a smaller
    // share of a stronger dealer's Ultimate: her Attacker bar sat 11 points under her plain bar at 10% HP, where her
    // Attacker-only buff does no damage). How hard each role hits is the damage dealer chart's business (roleReference).
    private dealer(id: BenchIdentity, enemies: number): PvPKioku {
        const key = `${enemies}:${identityKey({ element: id.element, role: id.role, hp: id.hp })}`
        let k = this.dealers.get(key)
        if (!k) this.dealers.set(key, k = this.gearedLux({ element: id.element, role: id.role }, enemies, id.hp, false))
        return k
    }

    // Attacker chart baseline: Lux as the dealer with the average 5 star Attacker stats, the same for every role, so the
    // bars of all roles share one 0% line (a per-role baseline made a Defender's 0% a third of an Attacker's).
    private roleReference(role: KiokuRole, enemies: number, hp?: number): PvPKioku {
        const key = `${enemies}:${role}:${hp ?? BENCH_HP_PERCENT}`
        let k = this.references.get(key)
        if (!k) this.references.set(key, k = this.gearedLux({ role }, enemies, hp))
        return k
    }

    // Crystalis sets are picked by a Fast (BENCH_CRYS_PICK_AV) run whatever this bench's length: this bench when it is
    // Fast, else one made for it (same Lux, seeds and SP).
    private pickBench(): LuxBenchCharts {
        if (this.opts.av === BENCH_CRYS_PICK_AV) return this
        return this.picker ??= new LuxBenchCharts(this.luxArgs, { ...this.opts, av: BENCH_CRYS_PICK_AV })
    }

    // The set whose unit (as the dealer, four fillers) deals the most plain Average Damage: no ailment (immune to the
    // ones its kit gives, as the plain bar), the bench's default HP. Ties keep the earlier set.
    private bestSet(sets: BenchCrysSlot[][], unit: (set: BenchCrysSlot[]) => PvPKioku, enemies: number): BenchCrysSlot[] {
        let best = sets[0], bestValue = -Infinity
        for (const set of sets) {
            const x = unit(set)
            const v = this.simTotal(this.team(x), enemies, undefined, benchImmunities(kitRestrictions(x).ailments, undefined))
            if (v > bestValue) { best = set; bestValue = v }
        }
        return best
    }

    /** The reference Lux's crystalis (also the buff chart dealer's): the best set (dealerCrysSets) of the Attacker-stat
     *  Lux with the average Attacker self buffs, per enemy count. */
    luxCrys(enemies: number): BenchCrysSlot[] {
        let set = this.luxSets.get(enemies)
        if (!set) {
            const p = this.pickBench()
            set = p !== this ? p.luxCrys(enemies)
                : this.bestSet(dealerCrysSets(LuxMagica), s => this.gearedLux({ role: KiokuRole.Attacker }, enemies, undefined, true, s), enemies)
            this.luxSets.set(enemies, set)
        }
        return set
    }

    /** A damage dealer's crystalis: its best set (dealerCrysSets) by plain Average Damage over a Fast run. */
    dealerCrys(input: KiokuInput, enemies: number): BenchCrysSlot[] {
        return this.pickBench().bestSet(dealerCrysSets(input.name), s => benchKioku(input, undefined, true, true, s), enemies)
    }

    /** The damage dealer chart's unit: the bench gear with `crys` (a set picked before, e.g. by the Fast run of the same
     *  character), else its best set (dealerCrys). */
    attackerUnit(input: KiokuInput, enemies: number, crys?: BenchCrysSlot[]): { unit: PvPKioku, crys: BenchCrysSlot[] } {
        const set = crys ?? this.dealerCrys(input, enemies)
        return { unit: benchKioku(input, undefined, true, true, set), crys: set }
    }

    private team(dealer: PvPKioku, second?: PvPKioku): PvPKioku[] {
        return [dealer, second ?? this.filler, this.filler, this.filler, this.filler]
    }

    // The dealer's average damage over one run. A team where a kit reacts to crits (kitReactsToCrits) rolls its crits as
    // in the game: the mean of `seeds` battles (seeds 0..seeds-1). Every other team uses the expected-crit APP MOD
    // (runtime.AppMods.expectedCritDamage, not game code): one battle gives the average; `seeds` battles only when
    // something else in it is random (proc chances, random targets).
    // `spOut`: filled with the dealer's SP cost over the run, averaged the same way.
    // `alt`: also the dealer's damage at these other broken rates, from the same battles (SimOptions.altBreaks).
    private simTotal(team: PvPKioku[], enemies: number, ailment?: Ailment, immune: Ailment[] = [], measure: SimOptions["measure"] = "damage", spOut?: { cost: number }, teamCrit = false, maxBreak?: number, alt?: { rates: number[], totals: number[] }, hp?: number): number {
        const expectedCrits = !team.some(k => kitReactsToCrits(k))
        const base = { av: this.opts.av, infiniteSp: this.opts.infiniteSp, expectedCrits, ailment, immune, perAv: true, measure, teamCrit, maxBreak, allyHp: hp }
        const report = { random: false }
        const sp = { cost: 0 }
        const altRun = alt && { rates: alt.rates, totals: [] as number[] }
        let total = simulatedDealerDamage(team, 0, enemies, { ...base, seed: 0, report, sp: spOut && sp, altBreaks: altRun })
        let spTotal = sp.cost
        const altSum = altRun ? [...altRun.totals] : []
        if (!report.random) {
            if (spOut) spOut.cost = spTotal
            if (alt) alt.totals = altSum
            return total
        }
        for (let seed = 1; seed < this.opts.seeds; seed++) {
            total += simulatedDealerDamage(team, 0, enemies, { ...base, seed, sp: spOut && sp, altBreaks: altRun })
            spTotal += sp.cost
            altRun?.totals.forEach((v, i) => { altSum[i] += v })
        }
        if (spOut) spOut.cost = spTotal / this.opts.seeds
        if (alt) alt.totals = altSum.map(v => v / this.opts.seeds)
        return total / this.opts.seeds
    }

    /** The dealer's average damage at each of these dummy broken rates: one set of battles at BENCH_BROKEN_RATE with the
     *  others rescaled from it when the team plays the same at every rate (breakRateSafe), else battles per rate. */
    private simBreaks(team: PvPKioku[], enemies: number, ailment: Ailment | undefined, immune: Ailment[], rates: number[], hp?: number): Map<number, number> {
        const out = new Map<number, number>()
        if (!breakRateSafe(team)) {
            for (const r of rates) out.set(r, this.simTotal(team, enemies, ailment, immune, "damage", undefined, false, r, undefined, hp))
            return out
        }
        const alt = { rates: rates.filter(r => r !== BENCH_BROKEN_RATE), totals: [] as number[] }
        out.set(BENCH_BROKEN_RATE, this.simTotal(team, enemies, ailment, immune, "damage", undefined, false, BENCH_BROKEN_RATE, alt, hp))
        alt.rates.forEach((r, i) => out.set(r, alt.totals[i]))
        return out
    }

    private cachedUlt(key: string, team: () => PvPKioku[], enemies: number, ailment?: Ailment, immune: Ailment[] = [], maxBreak?: number, hp?: number) {
        key += `:${[...immune].sort().join(",")}`
        let v = this.ultBase.get(key)
        if (!v) this.ultBase.set(key, v = ultimateDamage(team(), 0, enemies, ailment, immune, maxBreak, hp))
        return v
    }

    // cachedSim for every rate at once (simBreaks); `keyOf(rate)` is cachedSim's key of that rate
    private cachedSimBreaks(keyOf: (rate: number) => string, team: () => PvPKioku[], enemies: number, ailment: Ailment | undefined, immune: Ailment[], rates: number[], hp?: number): Map<number, number> {
        const key = (r: number) => `${keyOf(r)}:${[...immune].sort().join(",")}`
        if (rates.some(r => !this.simBase.has(key(r)))) {
            for (const [r, v] of this.simBreaks(team(), enemies, ailment, immune, rates, hp)) this.simBase.set(key(r), v)
        }
        return new Map(rates.map(r => [r, this.simBase.get(key(r))!]))
    }

    private cachedSim(key: string, team: () => PvPKioku[], enemies: number, ailment?: Ailment, immune: Ailment[] = [], maxBreak?: number, hp?: number) {
        key += `:${[...immune].sort().join(",")}`
        let v = this.simBase.get(key)
        if (v === undefined) this.simBase.set(key, v = this.simTotal(team(), enemies, ailment, immune, "damage", undefined, false, maxBreak, undefined, hp))
        return v
    }

    /** Dealer identities to test a support in: none, then each element / role / element+role its kit is limited to, then
     *  each ailment its kit reacts to, alone and with each of those elements / roles. A kit with Over Break (kitHasOverBreak)
     *  has every one of those again at each other max break rate (BENCH_MAX_BREAKS; the plain ones are at 500%). A kit with
     *  own-HP conditions (kitHasHpCondition) has all of those again with every ally at full HP (withFullHp; the plain ones
     *  are at BENCH_HP_PERCENT). */
    supportIdentities(x: PvPKioku): BenchIdentity[] {
        const { elements, roles, ailments } = kitRestrictions(x)
        const ids = this.supportIdentitiesAt(elements, roles, ailments)
        const breaks = !kitHasOverBreak(x) ? ids
            : [...ids, ...BENCH_MAX_BREAKS.filter(b => b !== BENCH_BROKEN_RATE).flatMap(maxBreak => ids.map(id => ({ ...id, maxBreak })))]
        return withFullHp(x, breaks)
    }

    private supportIdentitiesAt(elements: KiokuElement[], roles: KiokuRole[], ailments: Ailment[]): BenchIdentity[] {
        const unit: BenchIdentity[] = [
            {},
            ...elements.map(element => ({ element })),
            ...roles.map(role => ({ role })),
            ...elements.flatMap(element => roles.map(role => ({ element, role }))),
        ]
        return [...unit, ...ailments.flatMap(ailment => unit.map(id => ({ ...id, ailment })))]
    }

    /** Attacker chart: the character's own identity, then each ailment its kit reacts to (all again at full HP for a kit
     *  with own-HP conditions, withFullHp). */
    attackerIdentities(x: PvPKioku): BenchIdentity[] {
        return withFullHp(x, [{}, ...kitRestrictions(x).ailments.map(ailment => ({ ailment }))])
    }

    // The dealer's element / role when none is tested: Lux's own (Light, Breaker) unless the kit is limited to it, then
    // another one it isn't limited to. Every unit has both in game and they matter beyond restrictions: additional damage
    // (ADDITIONAL_DAMAGE, TSUBAME_LINK) is dealt in the attacker's own element (without one it misses the dummies'
    // weakness), and some ally targeting prefers roles (Thunder Torrent's haste picks an Attacker/Breaker ally).
    private neutral(x: PvPKioku): { element: KiokuElement, role: KiokuRole } {
        return neutralIdentity(kitRestrictions(x), { element: this.reference.data.element as KiokuElement, role: this.reference.data.role as KiokuRole })
    }

    // A tested identity as the dealer actually is: untested parts replaced by the neutral ones.
    private resolve(id: BenchIdentity, x: PvPKioku): BenchIdentity {
        const n = this.neutral(x)
        return { element: id.element ?? n.element, role: id.role ?? n.role, ailment: id.ailment, maxBreak: id.maxBreak, hp: id.hp }
    }

    supportMax(x: PvPKioku, enemies = 1, ids = this.supportIdentities(x)): BenchRow[] {
        const kitAilments = kitRestrictions(x).ailments
        return ids.map(id => {
            const dealer = this.dealer(this.resolve(id, x), enemies)
            const immune = benchImmunities(kitAilments, id.ailment)
            const base = this.cachedUlt(`s:${enemies}:${identityKey(this.resolve(id, x))}`, () => this.team(dealer), enemies, id.ailment, immune, id.maxBreak, id.hp)
            const v = ultimateDamage(this.team(dealer, x), 0, enemies, id.ailment, immune, id.maxBreak, id.hp)
            return { ...id, gain: pctGain(v.damage, base.damage), critRate: v.critChance }
        })
    }

    supportAvg(x: PvPKioku, enemies = 1, ids = this.supportIdentities(x)): BenchRow[] {
        const kitAilments = kitRestrictions(x).ailments
        // the "max break" bars of one identity (maxBreak aside) come from one set of battles (simBreaks)
        const plainKey = (id: BenchIdentity) => identityKey({ ...id, maxBreak: undefined })
        const ratesOf = new Map<string, number[]>()
        for (const id of ids) ratesOf.set(plainKey(id), [...(ratesOf.get(plainKey(id)) ?? []), id.maxBreak ?? BENCH_BROKEN_RATE])
        const withX = new Map<string, Map<number, number>>()
        return ids.map(id => {
            const dealer = this.dealer(this.resolve(id, x), enemies)
            const immune = benchImmunities(kitAilments, id.ailment)
            const rates = ratesOf.get(plainKey(id))!
            if (rates.length < 2) {
                const base = this.cachedSim(`s:${enemies}:${identityKey(this.resolve(id, x))}`, () => this.team(dealer), enemies, id.ailment, immune, id.maxBreak, id.hp)
                return { ...id, gain: pctGain(this.simTotal(this.team(dealer, x), enemies, id.ailment, immune, "damage", undefined, false, id.maxBreak, undefined, id.hp), base) }
            }
            const rate = id.maxBreak ?? BENCH_BROKEN_RATE
            const at = (r: number): BenchIdentity => ({ ...id, maxBreak: r === BENCH_BROKEN_RATE ? undefined : r })
            const base = this.cachedSimBreaks(r => `s:${enemies}:${identityKey(this.resolve(at(r), x))}`, () => this.team(dealer), enemies, id.ailment, immune, rates, id.hp)
            let mine = withX.get(plainKey(id))
            if (!mine) withX.set(plainKey(id), mine = this.simBreaks(this.team(dealer, x), enemies, id.ailment, immune, rates, id.hp))
            return { ...id, gain: pctGain(mine.get(rate)!, base.get(rate)!) }
        })
    }

    attackerMax(x: PvPKioku, enemies: number, ids = this.attackerIdentities(x)): BenchRow[] {
        const kitAilments = kitRestrictions(x).ailments
        return ids.map(id => {
            const immune = benchImmunities(kitAilments, id.ailment)
            const base = this.cachedUlt(`a:${enemies}:${id.ailment ?? "-"}:${id.hp ?? BENCH_HP_PERCENT}`, () => this.team(this.roleReference(KiokuRole.Attacker, enemies, id.hp)), enemies, id.ailment, immune, undefined, id.hp)
            const v = ultimateDamage(this.team(x), 0, enemies, id.ailment, immune, undefined, id.hp)
            return { ...id, gain: pctGain(v.damage, base.damage), critRate: v.critChance }
        })
    }

    attackerAvg(x: PvPKioku, enemies: number, ids = this.attackerIdentities(x)): BenchRow[] {
        const kitAilments = kitRestrictions(x).ailments
        return ids.map(id => {
            const immune = benchImmunities(kitAilments, id.ailment)
            const base = this.cachedSim(`a:${enemies}:${id.ailment ?? "-"}:${id.hp ?? BENCH_HP_PERCENT}`, () => this.team(this.roleReference(KiokuRole.Attacker, enemies, id.hp)), enemies, id.ailment, immune, undefined, id.hp)
            return { ...id, gain: pctGain(this.simTotal(this.team(x), enemies, id.ailment, immune, "damage", undefined, false, undefined, undefined, id.hp), base) }
        })
    }

    /** Break chart (every character, wearing benchKioku `gear: "break"`): the break gauge the character removes as the dealer
     *  (same team and play as attackerAvg) per 100 AV, summed over every enemy it hits. An absolute value (`gain` holds
     *  it), not compared to Lux. Every identity (main, each ailment) also comes with `crit`, the "100% crit" bars: the
     *  whole team crits on every hit (on-crit effects, crit-consuming states), ailments as in that identity. `sp`: the SP its own actions cost per 100 AV (trackSp; negative when it generates more
     *  than it spends). */
    attackerBreak(x: PvPKioku, enemies: number, ids: BenchIdentity[] = this.attackerIdentities(x).flatMap(id => [id, { ...id, crit: true }])): BenchRow[] {
        const kitAilments = kitRestrictions(x).ailments
        return ids.map(id => {
            const immune = benchImmunities(kitAilments, id.ailment)
            const sp = { cost: 0 }
            const brk = this.simTotal(this.team(x), enemies, id.ailment, immune, "break", sp, !!id.crit, undefined, undefined, id.hp)
            return { ...id, gain: brk * 100 / this.opts.av, sp: sp.cost * 100 / this.opts.av }
        })
    }
}

/** Kits with own-HP conditions (kitHasHpCondition): every identity again with every ally at full HP (BenchIdentity.hp). */
const withFullHp = (x: PvPKioku, ids: BenchIdentity[]): BenchIdentity[] =>
    kitHasHpCondition(x) ? [...ids, ...ids.map(id => ({ ...id, hp: BENCH_FULL_HP_PERCENT }))] : ids

const pctGain = (value: number, base: number) => base > 0 ? (value / base - 1) * 100 : 0
