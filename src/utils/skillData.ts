// Skill and passive detail tables (~22 MB of JSON). Split out of utils/helpers.ts so they only load on pages and
// workers that actually use them, not at app startup.
import passiveDetailsJson from '../assets/base_data/getPassiveSkillDetailMstList.json';
import skillDetailsJson from '../assets/base_data/getSkillDetailMstList.json';
import { type ActiveSkill, type PassiveSkill, type Portrait, portraitMaxLimitBreak } from '../types/KiokuTypes';
import { elementMap } from '../types/enums';

export const passiveDetails = Object.fromEntries(
    passiveDetailsJson.map((item: any) => [item.passiveSkillDetailMstId, item])
) as Record<string, PassiveSkill>;

// Indexed by passiveSkillMstId*100+lvl (the composite key ScoreAttackKioku.addEffect looks up by),
// built once here instead of re-scanning every entry on every lookup.
export const passiveDetailsByMstId = new Map<number, PassiveSkill[]>();
for (const v of Object.values(passiveDetails)) {
    const k = (v as any).passiveSkillMstId;
    (passiveDetailsByMstId.get(k) ?? passiveDetailsByMstId.set(k, []).get(k)!).push(v);
}

export const skillDetails = Object.fromEntries(
    skillDetailsJson.map((item: any) => [item.skillDetailMstId, item])
) as Record<string, ActiveSkill>;

// Indexed by skillMstId*100+lvl (the composite key ScoreAttackKioku.addEffect looks up by),
// built once here instead of re-scanning every entry on every lookup.
export const skillDetailsByMstId = new Map<number, ActiveSkill[]>();
for (const v of Object.values(skillDetails)) {
    const k = (v as any).skillMstId;
    (skillDetailsByMstId.get(k) ?? skillDetailsByMstId.set(k, []).get(k)!).push(v);
}

function splitBattleSkill(description: string) {
    const lowDesc = description.toLowerCase()
    if (!lowDesc.includes("dmg dealt")) return ""
    if (lowDesc.includes("battle")) return "_BATTLE"
    if (lowDesc.includes("special")) return "_SPECIAL"
    if (lowDesc.includes("follow")) return "_FUA"
    return ""
}

// (Moved from types/KiokuTypes.ts, which is loaded at startup.)
export function getPortraitEffectType(p: Portrait, enchantmentLevel = portraitMaxLimitBreak): Record<string, number> {
    const details = Object.values(passiveDetails).filter((v: any) => v.passiveSkillMstId === p.passiveSkill1 * 100 + 1 + enchantmentLevel)
    const effects = Object.fromEntries(details.map(b => [`${b.abilityEffectType}${splitBattleSkill(b.description)}${b.element ? "_" + elementMap[b.element].toUpperCase() : ""}`, b.value1]))
    return Object.keys(effects).length ? effects : { "Unknown": 0 }
}
