import { KiokuArgs, KiokuConstants, KiokuData, Portrait, StyleParamUpEffect, ROLE_COEFFICIENTS } from '../types/KiokuTypes';
import { portraits, kiokuData, crystalises, characterHeart, characterHeartParamUpGroupByGroupId, styleParamUpEffect } from '../utils/helpers';
import { styleParamUpByStyleId } from '../utils/magicLevelData';

// A support only contributes base stats (getBase*), its key, data and supportLvl, all defined on Kioku itself, so it is
// built as a plain Kioku here. It used to come from BestTeamCalculator.fromKey (a cached ScoreAttackKioku), but that
// import made a cycle Kioku -> BestTeamCalculator -> ScoreAttackKioku -> Kioku, which throws "can't access 'Kioku'
// before initialization" whenever a page chunk loads Kioku.ts first. Same defaults as BestTeamCalculator.getKioku.
const supportCache = new Map<string, Kioku>();
function supportFromKey(key: any[]): Kioku {
    const or = <T>(v: T | undefined, d: T) => v === undefined ? d : v; // default-parameter semantics: only undefined
    const args: KiokuArgs = {
        name: key[0],
        supportKey: key[1],
        portrait: key[2],
        ascension: or(key[3], KiokuConstants.maxAscension),
        kiokuLvl: or(key[4], KiokuConstants.maxKiokuLvl),
        magicLvl: or(key[5], KiokuConstants.maxMagicLvl),
        heartphialLvl: or(key[6], KiokuConstants.maxHeartphialLvl),
        specialLvl: or(key[7], KiokuConstants.maxSpecialLvl),
        crysIDs: or(key[8], []).filter(Boolean),
        subCrysIDs: or(key[9], []).filter(Boolean),
    } as KiokuArgs;
    const cacheKey = JSON.stringify([args.name, args.supportKey, args.portrait, args.ascension, args.kiokuLvl, args.magicLvl,
        args.heartphialLvl, args.specialLvl, args.crysIDs, args.subCrysIDs]);
    let support = supportCache.get(cacheKey);
    if (!support) supportCache.set(cacheKey, support = new Kioku(args));
    return support;
}

const KIOKU_LEVEL_BREAKPOINTS = [1, 120, 140, 160, 180, 200] as const;

const linear_interpolation = (a: number, b: number, t: number) =>
    a + (b - a) * t;

const kiokuStat = (lvl: number, v: readonly number[]) => {
    const i = KIOKU_LEVEL_BREAKPOINTS.findIndex(L => lvl <= L);
    if (i <= 0) return v[0];
    if (i === -1) return v.at(-1)!;
    return linear_interpolation(
        v[i - 1],
        v[i],
        (lvl - KIOKU_LEVEL_BREAKPOINTS[i - 1]) /
        (KIOKU_LEVEL_BREAKPOINTS[i] - KIOKU_LEVEL_BREAKPOINTS[i - 1])
    );
};


export class Kioku {
    name: string;
    protected support?: Kioku;
    protected portrait?: Portrait;

    private inputCrysIDs: number[];
    private inputSubCrysIDs: number[];

    protected ascension: number;
    private kiokuLvl: number;
    private magicLvl: number;
    private heartphialLvl: number;

    supportLvl = 1;
    protected skillLvl = 1;
    protected abilityLvl = 1;
    protected attackLvl = 1;
    protected specialLvl: number;
    protected crys: number[] = [];

    data: KiokuData;

    private kiokuAtk: number;
    private kiokuDef: number;
    private kiokuHp: number;
    private magicAtk: number = 0;
    private magicDef: number = 0;
    private magicHp: number = 0;
    private heartAtk: number = 0;
    private heartDef: number = 0;
    private heartHp: number = 0;

    critRate: number
    critDamage: number;

    maxMagicStacks = 0;

    getBaseAtk(): number {
        return Math.floor(this.kiokuAtk * (1 + 0.02 * this.ascension)) + Math.floor((this.support?.getBaseAtk() ?? 0) * 0.16) + (this.portrait?.stats?.[5]?.atk ?? 0) + this.magicAtk + this.heartAtk;
    }

    getBaseDef(): number {
        return Math.floor(this.kiokuDef * (1 + 0.02 * this.ascension)) + Math.floor((this.support?.getBaseDef() ?? 0) * 0.16) + (this.portrait?.stats?.[5]?.def ?? 0) + this.magicDef + this.heartDef;
    }

    getBaseHp(): number {
        return Math.floor(this.kiokuHp * (1 + 0.02 * this.ascension)) + Math.floor((this.support?.getBaseHp() ?? 0) * 0.16) + (this.portrait?.stats?.[5]?.hp ?? 0) + this.magicHp + this.heartHp;
    }

    getTotalPower(): number {
        const roleCoeff = ROLE_COEFFICIENTS[this.data.role]
        const hpTerm = (100 / 1000) * this.getBaseHp() * (roleCoeff.hp / 1000);
        const atkTerm = (300 / 1000) * this.getBaseAtk() * (roleCoeff.atk / 1000);
        const defTerm = (300 / 1000) * this.getBaseDef() * (roleCoeff.def / 1000);
        const baseStatsBracket = hpTerm + atkTerm + defTerm;

        const critModifierBracket = 1 + ((this.critRate / 1000) * (this.critDamage / 1000));

        const normalSkillTerm = this.attackLvl * 30 / 1000;
        const activeSkillTerm = this.skillLvl * 120 / 1000;
        const passiveSkillTerm = this.abilityLvl * 100 / 1000;
        const specialAttackTerm = this.specialLvl * 150 / 1000;

        const skillModifierBracket = 1 + normalSkillTerm + activeSkillTerm + passiveSkillTerm + specialAttackTerm;

        const finalPowerFloat = baseStatsBracket * critModifierBracket * skillModifierBracket;
        return Math.floor(finalPowerFloat);
    }

    constructor({
        name,
        supportKey,
        portrait,
        ascension,
        kiokuLvl,
        magicLvl,
        heartphialLvl,
        specialLvl,
        crysIDs,
        subCrysIDs
    }: KiokuArgs) {
        this.name = name;
        this.data = kiokuData[name];

        if (portrait) this.portrait = portraits[portrait]
        if (supportKey) this.support = supportFromKey(supportKey);

        this.inputCrysIDs = crysIDs?.filter(Boolean) ?? [];
        this.inputSubCrysIDs = subCrysIDs?.filter(Boolean) ?? [];

        this.ascension = ascension;
        this.kiokuLvl = kiokuLvl;
        this.magicLvl = magicLvl;
        this.heartphialLvl = heartphialLvl;
        this.specialLvl = this.data.rarity === 3 ? 0 : specialLvl;
        this.maxMagicStacks = this.data.maxMagicStacks ?? 0
        this.critDamage = this.data.minCritDmg * 10
        this.critRate = this.data.minCritRate * 10

        this.kiokuAtk = Math.floor(
            kiokuStat(this.kiokuLvl, [
                this.data.minAtk,
                this.data.atk120,
                this.data.atk140,
                this.data.atk160,
                this.data.atk180,
                this.data.atk200
            ])
        );

        this.kiokuDef = Math.floor(
            kiokuStat(this.kiokuLvl, [
                this.data.minDef,
                this.data.def120,
                this.data.def140,
                this.data.def160,
                this.data.def180,
                this.data.def200
            ])
        );

        this.kiokuHp = Math.floor(
            kiokuStat(this.kiokuLvl, [
                this.data.minHp,
                this.data.hp120,
                this.data.hp140,
                this.data.hp160,
                this.data.hp180,
                this.data.hp200
            ])
        );


        const heartGroup = characterHeart[this.data.id / 10_000]?.paramUpGroupId ?? 1;
        for (const v of characterHeartParamUpGroupByGroupId[heartGroup] ?? []) {
            if (this.heartphialLvl >= v.heartLevel) {
                this.addStat(v.styleParamUpEffectMstId, false);
            }
        }

        for (const v of styleParamUpByStyleId[this.data.id] ?? []) {
            if (v.priority <= this.magicLvl) {
                this.addStat(v.styleParamUpEffectMstId, true);
            }
        }

        for (const c of [...this.inputCrysIDs, ...this.inputSubCrysIDs]) {
            if (c in crystalises) {
                this.crys.push(crystalises[c].value1)
            } else {
                console.warn("Could not find", c, "in crystalises")
            }
        }
    }

    addStat(styleParamUpEffectMstId: number, isMagic: boolean) {
        const eff = styleParamUpEffect[styleParamUpEffectMstId] as StyleParamUpEffect

        switch (eff.abilityEffectType || eff.name) {
            case "UP_ATK_FIXED":
                if (isMagic) this.magicAtk += eff.value1
                else this.heartAtk += eff.value1
                break;
            case "UP_DEF_FIXED":
                if (isMagic) this.magicDef += eff.value1
                else this.heartDef += eff.value1
                break;
            case "UP_HP_FIXED":
                if (isMagic) this.magicHp += eff.value1
                else this.heartHp += eff.value1
                break;
            case "UP_CTR_FIXED":
                this.critRate += eff.value1
                break;
            case "UP_CTD_FIXED":
                this.critDamage += eff.value1
                break;
            case "Support Ability Lvl. Up":
                this.supportLvl += 1;
                break;
            case "Battle Skill Lvl. Up":
                this.skillLvl += 1;
                break;
            case "Ability Lvl. Up":
                this.abilityLvl += 1;
                break;
            case "Basic Attack Lvl. Up":
                this.attackLvl += 1;
                break;
            default:
                console.warn("Missing lvl", eff)
        }
    }

    getKey(): any[] {
        return [
            this.name,
            this.support?.getKey(),
            this.portrait,
            this.ascension,
            this.kiokuLvl,
            this.magicLvl,
            this.heartphialLvl,
            this.specialLvl,
            this.inputCrysIDs,
            this.inputSubCrysIDs,
        ];
    }
}
