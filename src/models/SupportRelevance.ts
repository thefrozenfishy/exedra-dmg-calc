// App rule (not game code): which support abilities are worth trying on the team's Buffer / Debuffer members in the
// Best SA Team calculator (EngineBestTeam's "supports' supports"). Read from the master data so new Kioku join on
// their own; this replaced a hand-kept name list (which had missed Infinite Cheers, Aqua Tempest, Carnival Cuddleboom,
// Helpers on Parade and Luce della Speranza).
//
// A support counts for a role when it is a 5 star whose support target is that role and its support ability at max
// level has a row that can change the attacker's damage in Max Damage:
// - a state Max Damage gives (isMaxDamageState) that goes to someone other than its holder (range != SELF: allies for
//   a buff, enemies for a debuff), e.g. Infinite Cheers' "all enemies' DEF -9%", or
// - a buff / debuff strength amplifier on the holder (isEffectValueType: Flame Waltz, Désintégration, Vinctio☆Magica),
//   which scales every buff / debuff that member gives;
// and the row is not one that only changes turns, MP or survival (SPD, action advance, MP, HP, heals, barriers,
// parry, DEF up / damage taken down on allies), nor one restricted to other skill types than the Ultimate (the
// calculator scores the attacker's Ultimate; Max Damage drops e.g. Luce della Speranza's follow-up-only DMG dealt +15%,
// active condition set 591 ActorSkillType == AdditionalSkill, from it: actorSkillTypeRestriction). Other conditions
// are not looked at (the max assumes them met).
// A support that only buffs its holder (e.g. Atomo Arrabbiato's own DMG dealt +20%) changes nothing for the attacker.
import { kiokuData } from "../utils/helpers"
import { passiveDetailsByMstId } from "../utils/skillData"
import { isFriendlyEffect, isOpponentEffect } from "./EffectSide"
import { isEffectValueType, isMaxDamageState } from "./MaxDamage"
import { actorSkillTypeRestriction } from "./BattleConditionParser"
import { KiokuRole } from "../types/enums"
import { targetRange, type SkillDetail } from "../types/KiokuTypes"

const NOT_DAMAGE = /SPD|HASTE|_EP_|_EP$|EP_RECOVER|_HP_|HEAL|RECOVER|BARRIER|PARRY|SHIELD/
const NOT_DAMAGE_ALLY = /^(UP_DEF_|DWN_RCV_DMG|DWN_RCV_)/

/** The support ability's rows at its highest level (detail rows keyed support_id * 100 + level). */
function supportRowsAtMax(supportId: number): SkillDetail[] {
    for (let lvl = 10; lvl >= 1; lvl--) {
        const rows = passiveDetailsByMstId.get(supportId * 100 + lvl)
        if (rows?.length) return rows as SkillDetail[]
    }
    return []
}

export function supportHelpsAttacker(rows: readonly SkillDetail[]): boolean {
    return rows.some(d => {
        const t = d.abilityEffectType
        if (!isMaxDamageState(d) || NOT_DAMAGE.test(t)) return false
        const only = actorSkillTypeRestriction(d.activeConditionSetIdCsv)
        if (only && !only.has("SpecialAttack")) return false
        if (isEffectValueType(t)) return true
        if (d.range === targetRange.SELF) return false
        if (isFriendlyEffect(t)) return !NOT_DAMAGE_ALLY.test(t)
        return isOpponentEffect(t)
    })
}

let cache: Partial<Record<KiokuRole, string[]>> | undefined
/** Per Buffer / Debuffer role: names of the 5 star Kioku whose support ability helps the attacker from that role. */
export function relevantSupportSupports(): Partial<Record<KiokuRole, string[]>> {
    if (cache) return cache
    const out: Partial<Record<KiokuRole, string[]>> = { [KiokuRole.Buffer]: [], [KiokuRole.Debuffer]: [] }
    for (const [name, d] of Object.entries(kiokuData) as [string, any][]) {
        if (d.rarity !== 5 || !(d.support_target in out) || !d.support_id) continue
        if (supportHelpsAttacker(supportRowsAtMax(d.support_id))) out[d.support_target as KiokuRole]!.push(name)
    }
    return cache = out
}
