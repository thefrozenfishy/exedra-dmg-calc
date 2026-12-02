# Effect types: data usage vs engine coverage (GENERATED - do not edit)

Built from `main @ 968853b0 2026-12-01` + uncommitted src/models changes. Regenerate after switching branches or changing the engine: `python3 scripts/ai/xq.py build`. Details for one type: `python3 scripts/ai/xq.py effect <TYPE>`.

- **kiokus** = collectable kiokus (getStyleMstList) whose kit uses it (all levels, id*100+lvl keys, follow-ups followed).
- **stages** = quest stages whose enemies use it (skill sets + enemy passives).
- **TS** = `yes` if the engine (src/models + src/utils, not the generated tables or the old ScoreAttack calculator) compares/cases on it; `prefix/template?` = only matched by a template literal like `UP_${stat}_FIXED` or a `startsWith`/`endsWith` test (may over-match); `**LISTED ONLY**` = only appears in a type list (e.g. target-side tables); `**MISSING**` = never mentioned. A reference is not proof of a full implementation: check with `xq effect <TYPE>` (it lists each reference with its kind).

| effect type | game class | kiokus | stages | TS | TS files | example kiokus |
|---|---|---|---|---|---|---|
| ADDITIONAL_COUNTDOWN_CANCEL_SKILL_ACT | AdditionalCountdownCancelSkillActAbilityEffect | 0 | 54 | prefix/template? | KiokuArchetypes.ts, KiokuSheet.ts, sheetCanvas.ts |  |
| ADDITIONAL_COUNTDOWN_ZERO_SKILL_ACT | AdditionalCountdownZeroSkillActAbilityEffect | 0 | 54 | prefix/template? | KiokuArchetypes.ts, KiokuSheet.ts, sheetCanvas.ts |  |
| ADDITIONAL_DAMAGE | AdditionalDamageUnitState | 5 | 0 | yes | EffectSide.ts, KiokuArchetypes.ts, KiokuSheet.ts, effectText.ts, sheetCanvas.ts | Aqua Tempest, Helpers on Parade, Luminous Tenet |
| ADDITIONAL_SKILL_ACT | AdditionalSkillActAbilityEffect | 38 | 651 | yes | KiokuArchetypes.ts, KiokuSheet.ts, KitLimits.ts, sheetCanvas.ts | A Tale of Cherry Blossoms, Absolute Venus, Aqua Tempest |
| ADDITIONAL_TURN_UNIT_ACT | AdditionalTurnUnitActAbilityEffect | 17 | 99 | yes | EffectSide.ts, KiokuArchetypes.ts, KiokuSheet.ts, PvE.ts, sheetCanvas.ts | A Tale of Cherry Blossoms, Absolute Rain, Concentrated Missile Fire |
| ADD_BUFF_TURN | AddBuffTurnUnitState | 26 | 0 | yes | EffectSide.ts, KiokuArchetypes.ts, KiokuSheet.ts, effectText.ts, sheetCanvas.ts | Aqua Tempest, Baldamente Fortissimo, Buon Natale Grazioso |
| ADD_BUFF_TURN_IMM | AddBuffTurnImmAbilityEffect | 2 | 16 | yes | EffectSide.ts, KiokuArchetypes.ts, KiokuSheet.ts, sheetCanvas.ts | Absolute Venus, Scorchin' Summer Spike |
| ADD_DEBUFF_TURN | AddDebuffTurnUnitState | 18 | 3 | yes | EffectSide.ts, KiokuArchetypes.ts, KiokuSheet.ts, effectText.ts, sheetCanvas.ts | Assault Paranoia, Atomo Arrabbiato, Bebe-O'-Lantern |
| ADD_DEBUFF_TURN_IMM | AddDebuffTurnImmAbilityEffect | 3 | 74 | yes | EffectSide.ts, KiokuArchetypes.ts, KiokuSheet.ts, sheetCanvas.ts | Infinite Cheers, Pumpkin Death Squall, Splashin' Kyubey Blast |
| ADD_DMG_ATK_BLEED |  | 0 | 0 | prefix/template? | KiokuArchetypes.ts, KiokuSheet.ts, sheetCanvas.ts |  |
| ADD_DMG_ATK_BLEED_ALL |  | 0 | 0 | prefix/template? | KiokuArchetypes.ts, KiokuSheet.ts, sheetCanvas.ts |  |
| ADD_DMG_ATK_BURN |  | 0 | 0 | prefix/template? | KiokuArchetypes.ts, KiokuSheet.ts, sheetCanvas.ts |  |
| ADD_DMG_ATK_BURN_ALL |  | 0 | 0 | prefix/template? | KiokuArchetypes.ts, KiokuSheet.ts, sheetCanvas.ts |  |
| ADD_DMG_ATK_CURSE |  | 0 | 0 | prefix/template? | KiokuArchetypes.ts, KiokuSheet.ts, sheetCanvas.ts |  |
| ADD_DMG_ATK_CURSE_ALL |  | 0 | 0 | prefix/template? | KiokuArchetypes.ts, KiokuSheet.ts, sheetCanvas.ts |  |
| ADD_DMG_ATK_POISON |  | 0 | 0 | prefix/template? | KiokuArchetypes.ts, KiokuSheet.ts, sheetCanvas.ts |  |
| ADD_DMG_ATK_POISON_ALL |  | 0 | 0 | prefix/template? | KiokuArchetypes.ts, KiokuSheet.ts, sheetCanvas.ts |  |
| ADD_DMG_ATK_STUN |  | 0 | 0 | prefix/template? | KiokuArchetypes.ts, KiokuSheet.ts, sheetCanvas.ts |  |
| ADD_DMG_ATK_STUN_ALL |  | 0 | 0 | prefix/template? | KiokuArchetypes.ts, KiokuSheet.ts, sheetCanvas.ts |  |
| ADD_DMG_ATK_WEAKNESS |  | 0 | 0 | prefix/template? | KiokuArchetypes.ts, KiokuSheet.ts, sheetCanvas.ts |  |
| ADD_DMG_ATK_WEAKNESS_ALL |  | 0 | 0 | prefix/template? | KiokuArchetypes.ts, KiokuSheet.ts, sheetCanvas.ts |  |
| ADD_DMG_DEF_BLEED |  | 0 | 0 | prefix/template? | KiokuArchetypes.ts, KiokuSheet.ts, sheetCanvas.ts |  |
| ADD_DMG_DEF_BLEED_ALL |  | 0 | 0 | prefix/template? | KiokuArchetypes.ts, KiokuSheet.ts, sheetCanvas.ts |  |
| ADD_DMG_DEF_BURN |  | 0 | 0 | prefix/template? | KiokuArchetypes.ts, KiokuSheet.ts, sheetCanvas.ts |  |
| ADD_DMG_DEF_BURN_ALL |  | 0 | 0 | prefix/template? | KiokuArchetypes.ts, KiokuSheet.ts, sheetCanvas.ts |  |
| ADD_DMG_DEF_CURSE |  | 0 | 0 | prefix/template? | KiokuArchetypes.ts, KiokuSheet.ts, sheetCanvas.ts |  |
| ADD_DMG_DEF_CURSE_ALL |  | 0 | 0 | prefix/template? | KiokuArchetypes.ts, KiokuSheet.ts, sheetCanvas.ts |  |
| ADD_DMG_DEF_POISON |  | 0 | 0 | prefix/template? | KiokuArchetypes.ts, KiokuSheet.ts, sheetCanvas.ts |  |
| ADD_DMG_DEF_POISON_ALL |  | 0 | 0 | prefix/template? | KiokuArchetypes.ts, KiokuSheet.ts, sheetCanvas.ts |  |
| ADD_DMG_DEF_STUN |  | 0 | 0 | prefix/template? | KiokuArchetypes.ts, KiokuSheet.ts, sheetCanvas.ts |  |
| ADD_DMG_DEF_STUN_ALL |  | 0 | 0 | prefix/template? | KiokuArchetypes.ts, KiokuSheet.ts, sheetCanvas.ts |  |
| ADD_DMG_DEF_WEAKNESS |  | 0 | 0 | prefix/template? | KiokuArchetypes.ts, KiokuSheet.ts, sheetCanvas.ts |  |
| ADD_DMG_DEF_WEAKNESS_ALL |  | 0 | 0 | prefix/template? | KiokuArchetypes.ts, KiokuSheet.ts, sheetCanvas.ts |  |
| ADD_DMG_HP_BLEED |  | 0 | 0 | prefix/template? | KiokuArchetypes.ts, KiokuSheet.ts, sheetCanvas.ts |  |
| ADD_DMG_HP_BLEED_ALL |  | 0 | 0 | prefix/template? | KiokuArchetypes.ts, KiokuSheet.ts, sheetCanvas.ts |  |
| ADD_DMG_HP_BURN |  | 0 | 0 | prefix/template? | KiokuArchetypes.ts, KiokuSheet.ts, sheetCanvas.ts |  |
| ADD_DMG_HP_BURN_ALL |  | 0 | 0 | prefix/template? | KiokuArchetypes.ts, KiokuSheet.ts, sheetCanvas.ts |  |
| ADD_DMG_HP_CURSE |  | 0 | 0 | prefix/template? | KiokuArchetypes.ts, KiokuSheet.ts, sheetCanvas.ts |  |
| ADD_DMG_HP_CURSE_ALL |  | 0 | 0 | prefix/template? | KiokuArchetypes.ts, KiokuSheet.ts, sheetCanvas.ts |  |
| ADD_DMG_HP_POISON |  | 0 | 0 | prefix/template? | KiokuArchetypes.ts, KiokuSheet.ts, sheetCanvas.ts |  |
| ADD_DMG_HP_POISON_ALL |  | 0 | 0 | prefix/template? | KiokuArchetypes.ts, KiokuSheet.ts, sheetCanvas.ts |  |
| ADD_DMG_HP_STUN |  | 0 | 0 | prefix/template? | KiokuArchetypes.ts, KiokuSheet.ts, sheetCanvas.ts |  |
| ADD_DMG_HP_STUN_ALL |  | 0 | 0 | prefix/template? | KiokuArchetypes.ts, KiokuSheet.ts, sheetCanvas.ts |  |
| ADD_DMG_HP_WEAKNESS |  | 0 | 0 | prefix/template? | KiokuArchetypes.ts, KiokuSheet.ts, sheetCanvas.ts |  |
| ADD_DMG_HP_WEAKNESS_ALL |  | 0 | 0 | prefix/template? | KiokuArchetypes.ts, KiokuSheet.ts, sheetCanvas.ts |  |
| BARRIER | BarrierUnitState | 9 | 287 | yes | EffectSide.ts, KiokuSheet.ts, SupportRelevance.ts, effectText.ts | Baldamente Fortissimo, Folter Gefängnis, La Lumière |
| BLEED_ATK | BleedAtkUnitState | 1 | 276 | **LISTED ONLY** |  | Soul Salvation |
| BLEED_BREAK |  | 0 | 0 | - |  |  |
| BLEED_DEF | BleedDefUnitState | 0 | 60 | **LISTED ONLY** |  |  |
| BLEED_HP | BleedHpUnitState | 0 | 0 | listed |  |  |
| BURN_ATK | BurnAtkUnitState | 4 | 418 | **LISTED ONLY** |  | Marigold Dadaism, Meteor Punch, My Gigantic Heart |
| BURN_BREAK |  | 0 | 0 | - |  |  |
| BURN_DEF | BurnDefUnitState | 0 | 20 | **LISTED ONLY** |  |  |
| BURN_HP | BurnHpUnitState | 0 | 0 | listed |  |  |
| CHANGE_SKILL |  | 0 | 0 | - |  |  |
| CHARGE | ChargeAbilityEffect | 48 | 1387 | yes | EffectSide.ts, KiokuSheet.ts, helpers.ts | A Tale of Cherry Blossoms, Absolute Venus, Aqua Tempest |
| COMBO | ComboUnitState | 0 | 2399 | yes | EffectSide.ts |  |
| CONSUME_CHARGE_POINT | ConsumeChargePointAbilityEffect | 42 | 1076 | yes | EffectSide.ts, KiokuSheet.ts | A Tale of Cherry Blossoms, Absolute Venus, Assault Paranoia |
| CONSUME_COUNT_POINT | ConsumeCountPointAbilityEffect | 1 | 0 | **LISTED ONLY** |  | Dark Art Dominion |
| CONSUME_SELF_HP | ConsumeSelfHpAbilityEffect | 1 | 55 | **MISSING** |  | Venusta Dissonanza |
| CONSUME_ZONE_STACK | ConsumeZoneStackAbilityEffect | 5 | 0 | **LISTED ONLY** |  | Evoluzione Presente, Falsified Phenomena, Floral Ironspike |
| CONTINUOUS_RECOVERY | ContinuousRecoveryUnitState | 2 | 0 | yes | EffectSide.ts, KiokuSheet.ts, effectText.ts | Doppel of Silence, Magic Cake Dish |
| COUNT | CountUnitState | 1 | 0 | yes | KiokuSheet.ts, effectText.ts | Dark Art Dominion |
| COUNTDOWN_CANCEL | CountdownCancelAbilityEffect | 0 | 54 | **MISSING** |  |  |
| COUNTDOWN_DECREASE | CountdownDecreaseAbilityEffect | 0 | 54 | **MISSING** |  |  |
| COUNTDOWN_START | CountdownStartUnitState | 0 | 54 | **MISSING** |  |  |
| CPN_UP_GIV_BREAK_POINT_DMG_RATIO | CpnUpGivBreakPointDmgRatioUnitState | 0 | 0 | - |  |  |
| CPN_UP_GIV_DMG_RATIO | CpnUpGivDmgRatioUnitState | 0 | 0 | - |  |  |
| CURSE_ATK | CurseAtkUnitState | 4 | 591 | **LISTED ONLY** |  | All Souls' Repose, Assault Paranoia, Bebe-O'-Lantern |
| CURSE_BREAK |  | 0 | 0 | - |  |  |
| CURSE_DEF | CurseDefUnitState | 0 | 0 | listed |  |  |
| CURSE_HP | CurseHpUnitState | 0 | 0 | listed |  |  |
| CUTOUT | CutoutUnitState | 1 | 0 | yes | EffectSide.ts, KiokuArchetypes.ts, KiokuSheet.ts, effectText.ts | Hollow Woman |
| DEC_BUFF_TURN_IMM | DecBuffTurnImmAbilityEffect | 0 | 8 | **MISSING** |  |  |
| DEC_DEBUFF_TURN_IMM | DecDebuffTurnImmAbilityEffect | 0 | 6 | **MISSING** |  |  |
| DMG_ATK | DmgAtkAbilityEffect | 121 | 4892 | yes | EffectSide.ts | A Tale of Cherry Blossoms, Absolute Rain, Absolute Venus |
| DMG_DEF | DmgDefAbilityEffect | 3 | 215 | yes | EffectSide.ts, LuxBench.ts | Baldamente Fortissimo, Soaring Storyteller, Vampire Fang |
| DMG_HP | DmgHpAbilityEffect | 0 | 0 | yes | EffectSide.ts |  |
| DMG_MAGIC |  | 0 | 0 | - |  |  |
| DMG_NMAGIC |  | 0 | 0 | - |  |  |
| DMG_RANDOM | DmgRandomAbilityEffect | 4 | 634 | **LISTED ONLY** |  | Falsified Phenomena, Metallicized Projectile, Tiro Finale Liberation |
| DMG_RATIO | DmgRatioAbilityEffect | 0 | 490 | yes | BattleConditionParser.ts |  |
| DMG_SMAGIC |  | 0 | 0 | - |  |  |
| DRAIN |  | 0 | 0 | - |  |  |
| DRIVE_UP_BREAK_POINT_DMG_FIXED | DriveUpBreakPointDmgFixedUnitState | 2 | 0 | yes | effectText.ts | Evergreen Bloom, Overdrive Impulse |
| DRIVE_UP_BREAK_POINT_DMG_RATIO | DriveUpBreakPointDmgRatioUnitState | 0 | 0 | yes | effectText.ts |  |
| DWN_AIM_GIV_DMG_FIXED |  | 0 | 0 | - |  |  |
| DWN_AIM_GIV_DMG_RATIO | DwnAimGivDmgRatioUnitState | 1 | 0 | yes | effectText.ts | Limiti Esterni |
| DWN_AIM_RCV_DMG_FIXED |  | 0 | 0 | - |  |  |
| DWN_AIM_RCV_DMG_RATIO | DwnAimRcvDmgRatioUnitState | 0 | 0 | - |  |  |
| DWN_ATK_ACCUM_RATIO | DwnAtkAccumRatioUnitState | 0 | 80 | **MISSING** |  |  |
| DWN_ATK_CONSUME_RATIO | DwnAtkConsumeRatioUnitState | 0 | 0 | - |  |  |
| DWN_ATK_FIXED |  | 0 | 0 | - |  |  |
| DWN_ATK_RATIO | DwnAtkRatioUnitState | 6 | 877 | yes | EffectSide.ts, effectText.ts | All Souls' Repose, Pumpkin Death Squall, Structure Destruction |
| DWN_BARRIER_VALUE | DwnBarrierValueUnitState | 0 | 184 | **MISSING** |  |  |
| DWN_BREAKED_DAMAGE_RECEIVE_RATIO | DwnBreakedDamageReceiveRatioUnitState | 0 | 0 | - |  |  |
| DWN_BREAK_DAMAGE_RECEIVE_RATIO | DwnBreakedDamageReceiveRatioUnitState | 0 | 0 | - |  |  |
| DWN_BUFF_EFFECT_VALUE | DwnBuffEffectValueUnitState | 0 | 132 | yes | EffectSide.ts, PvPKioku.ts |  |
| DWN_CTD_ACCUM_RATIO | DwnCtdAccumRatioUnitState | 0 | 5 | **MISSING** |  |  |
| DWN_CTD_CONSUME_FIXED | DwnCtdConsumeFixedUnitState | 0 | 0 | - |  |  |
| DWN_CTD_FIXED | DwnCtdFixedUnitState | 0 | 0 | - |  |  |
| DWN_CTD_RATIO | DwnCtdFixedUnitState | 0 | 7 | **MISSING** |  |  |
| DWN_CTR_ACCUM_RATIO | DwnCtrAccumRatioUnitState | 0 | 5 | **MISSING** |  |  |
| DWN_CTR_CONSUME_FIXED | DwnCtrConsumeFixedUnitState | 0 | 0 | - |  |  |
| DWN_CTR_FIXED | DwnCtrFixedUnitState | 0 | 0 | - |  |  |
| DWN_CTR_RATIO | DwnCtrFixedUnitState | 0 | 293 | **MISSING** |  |  |
| DWN_DEBUFF_EFFECT_VALUE | DwnDebuffEffectValueUnitState | 0 | 68 | yes | EffectSide.ts, PvPKioku.ts |  |
| DWN_DEF_ACCUM_RATIO | DwnDefAccumRatioUnitState | 5 | 313 | yes | effectText.ts | Désintégration, La Danse Macabre, Soul Salvation |
| DWN_DEF_FIXED |  | 0 | 0 | - |  |  |
| DWN_DEF_RATIO | DwnDefRatioUnitState | 19 | 721 | yes | EffectSide.ts, effectText.ts | Atomo Arrabbiato, Bebe-O'-Lantern, Cherry Ballad |
| DWN_ELEMENT_DMG_RATE_RATIO | DwnElementDmgRateRatioUnitState | 0 | 0 | - |  |  |
| DWN_ELEMENT_RESIST_ACCUM_RATIO | DwnElementResistRatioAccumUnitState | 14 | 731 | yes | EffectSide.ts, LuxBench.ts, effectText.ts | Absolute Venus, All Souls' Repose, Atomo Arrabbiato |
| DWN_EP_RECOVER_RATE_RATIO | DwnRecoveryEpRateRatioRatioUnitState | 0 | 670 | **MISSING** |  |  |
| DWN_GIV_BLEED_DMG_RATIO | DwnGivBleedDmgRatioUnitState | 0 | 0 | - |  |  |
| DWN_GIV_BREAK_POINT_DMG_FIXED | DwnGivBreakPointDmgFixedUnitState | 0 | 0 | - |  |  |
| DWN_GIV_BURN_DMG_RATIO | DwnGivBurnDmgRatioUnitState | 0 | 0 | - |  |  |
| DWN_GIV_CURSE_DMG_RATIO | DwnGivCurseDmgRatioUnitState | 0 | 0 | - |  |  |
| DWN_GIV_DMG_ACCUM_RATIO | DwnGivDmgAccumRatioUnitState | 0 | 0 | - |  |  |
| DWN_GIV_DMG_CONSUME_RATIO | DwnGivDmgConsumeRatioUnitState | 1 | 0 | yes | effectText.ts | Thunderous Waltz |
| DWN_GIV_DMG_FIXED |  | 0 | 0 | - |  |  |
| DWN_GIV_DMG_RATIO | DwnGivDmgRatioUnitState | 0 | 497 | **MISSING** |  |  |
| DWN_GIV_NMDMG_FIXED |  | 0 | 0 | - |  |  |
| DWN_GIV_NMDMG_RATIO |  | 0 | 0 | - |  |  |
| DWN_GIV_POISON_DMG_RATIO | DwnGivPoisonDmgRatioUnitState | 0 | 0 | - |  |  |
| DWN_GIV_RECOVERY_FIXED |  | 0 | 0 | - |  |  |
| DWN_GIV_SLIP_DMG_RATIO | DwnGivSlipDmgRatioUnitState | 0 | 0 | - |  |  |
| DWN_GIV_SMDMG_FIXED |  | 0 | 0 | - |  |  |
| DWN_GIV_SMDMG_RATIO |  | 0 | 0 | - |  |  |
| DWN_GIV_VORTEX_DMG_RATIO | DwnGivVortexDmgRatioUnitState | 0 | 0 | - |  |  |
| DWN_HATE | DwnHateUnitState | 0 | 0 | yes | EffectSide.ts |  |
| DWN_HEAL_RATE_RATIO | DwnHealRateRatioUnitState | 0 | 121 | **MISSING** |  |  |
| DWN_NMATK_FIXED |  | 0 | 0 | - |  |  |
| DWN_NMATK_RATIO |  | 0 | 0 | - |  |  |
| DWN_NMDEF_FIXED |  | 0 | 0 | - |  |  |
| DWN_NMDEF_RATIO |  | 0 | 0 | - |  |  |
| DWN_RCV_BREAK_POINT_DMG_RATIO | DwnRcvBreakPointDmgRatioUnitState | 0 | 1139 | **MISSING** |  |  |
| DWN_RCV_DMG_FIXED |  | 0 | 0 | - |  |  |
| DWN_RCV_DMG_RATIO | DwnRcvDmgRatioUnitState | 45 | 1793 | yes | EffectSide.ts, effectText.ts | Absolute Venus, Aqua Tempest, Baldamente Fortissimo |
| DWN_RCV_NMDMG_FIXED |  | 0 | 0 | - |  |  |
| DWN_RCV_NMDMG_RATIO |  | 0 | 0 | - |  |  |
| DWN_RCV_RECOVERY_FIXED |  | 0 | 0 | - |  |  |
| DWN_RCV_RECOVERY_RATIO | DwnRcvRecoveryRatioUnitState | 0 | 107 | **MISSING** |  |  |
| DWN_RCV_SMDMG_FIXED |  | 0 | 0 | - |  |  |
| DWN_RCV_SMDMG_RATIO |  | 0 | 0 | - |  |  |
| DWN_RECOVERY_EP_RATE_RATIO | DwnRecoveryEpRateRatioRatioUnitState | 0 | 0 | - |  |  |
| DWN_SMATK_FIXED |  | 0 | 0 | - |  |  |
| DWN_SMATK_RATIO |  | 0 | 0 | - |  |  |
| DWN_SMDEF_FIXED |  | 0 | 0 | - |  |  |
| DWN_SMDEF_RATIO |  | 0 | 0 | - |  |  |
| DWN_SPD_ACCUM_RATIO | DwnSpdAccumRatioUnitState | 1 | 171 | yes | effectText.ts | Bebe-O'-Lantern |
| DWN_SPD_FIXED | DwnSpdFixedUnitState | 0 | 0 | - |  |  |
| DWN_SPD_RATIO | DwnSpdRatioUnitState | 7 | 1064 | yes | EffectSide.ts, effectText.ts | All Souls' Repose, Infinite Cheers, La Danse Macabre |
| GAIN_BP_FIXED | GainBpFixedAbilityEffect | 2 | 0 | yes | KiokuSheet.ts | Metallicized Projectile, Vinctio☆Magica |
| GAIN_CHARGE_POINT | GainChargePointAbilityEffect | 48 | 1040 | yes | EffectSide.ts, KiokuSheet.ts, effectText.ts | A Tale of Cherry Blossoms, Absolute Venus, Aqua Tempest |
| GAIN_COUNT_POINT | GainCountPointAbilityEffect | 1 | 0 | yes | KiokuSheet.ts | Dark Art Dominion |
| GAIN_EP_FIXED | GainEpFixedAbilityEffect | 71 | 0 | yes | EffectSide.ts, KiokuArchetypes.ts, effectText.ts | A Tale of Cherry Blossoms, Absolute Rain, Absolute Venus |
| GAIN_EP_RATIO | GainEpRatioAbilityEffect | 30 | 0 | yes | EffectSide.ts, KiokuArchetypes.ts, effectText.ts | A Tale of Cherry Blossoms, Absolute Rain, Brilliant Beam |
| GAIN_SOLO_RAID_BUFF_POINT | GainSoloRaidBuffPointAbilityEffect | 0 | 0 | - |  |  |
| GAIN_SP_FIXED | GainSpFixedAbilityEffect | 31 | 0 | yes | EffectSide.ts, KiokuArchetypes.ts, effectText.ts | All Souls' Repose, Aqua Tempest, Buon Natale Grazioso |
| GAIN_ZONE_STACK | GainZoneStackAbilityEffect | 2 | 0 | **LISTED ONLY** |  | Evoluzione Presente, Venusta Dissonanza |
| GVE_UP_FINAL_GAIN_EP_RATIO | GveUpFinalGainEpRatioUnitState | 0 | 0 | - |  |  |
| GVE_UP_SPECIAL_ATTACK_FINAL_GIV_DMG_RATIO | GveUpSpecialAttackFinalGiveDamageRatioUnitState | 0 | 0 | - |  |  |
| HASTE | HasteAbilityEffect | 88 | 1085 | yes | EffectSide.ts, KiokuArchetypes.ts, KiokuSheet.ts, SupportRelevance.ts, effectText.ts | Absolute Venus, All Souls' Repose, Aqua Tempest |
| IMM_SLIP_DMG | ImmSlipDmgAbilityEffect | 3 | 36 | yes | BestTeamCalculator.ts, EffectSide.ts, EngineBestTeam.ts, KiokuSheet.ts, luxBenchCache.ts | Marigold Dadaism, My Creations, Nightmare Stinger |
| LOCK_SPECIAL_ATTACK | LockSpecialAttackUnitState | 0 | 4 | **MISSING** |  |  |
| LOCK_TURN_ORDER | LockTurnOrderUnitState | 0 | 46 | **MISSING** |  |  |
| LOSE_BP_FIXED | LoseBpFixedAbilityEffect | 0 | 0 | - |  |  |
| LOSE_EP_FIXED | LoseEpFixedAbilityEffect | 0 | 11 | **MISSING** |  |  |
| LOSE_EP_RATIO | LoseEpRatioAbilityEffect | 0 | 454 | **MISSING** |  |  |
| OVER_BREAK_DAMAGE_RECEIVE_RATE_DRIVE | OverBreakDamageReceiveRateDriveUnitState | 2 | 0 | yes | KiokuArchetypes.ts, KitLimits.ts, effectText.ts | Evergreen Bloom, Overdrive Impulse |
| POISON_ATK | PoisonAtkUnitState | 2 | 216 | **LISTED ONLY** |  | Atomo Arrabbiato, My Creations |
| POISON_BREAK |  | 0 | 0 | - |  |  |
| POISON_DEF | PoisonDefUnitState | 0 | 1 | **LISTED ONLY** |  |  |
| POISON_HP | PoisonHpUnitState | 0 | 0 | listed |  |  |
| PREVENT_ABNORMAL | PreventAbnormalUnitState | 0 | 184 | **MISSING** |  |  |
| RCV_FINAL_DAMAGE | RcvFinalDamageUnitState | 3 | 0 | yes | KiokuSheet.ts, effectText.ts | Infinite Cheers, Pumpkin Death Squall, Vinctio☆Magica |
| RECOVERY_HP | RecoveryHpAbilityEffect | 20 | 1662 | yes | EffectSide.ts | Baldamente Fortissimo, Circle Of Fire, Folter Gefängnis |
| RECOVERY_HP_ATK | RecoveryHpAtkAbilityEffect | 5 | 0 | yes | EffectSide.ts | All Souls' Repose, Doppel of Silence, Grandioso Sinfonia |
| REFLECTION_RATIO | ReflectionRatioUnitState | 1 | 0 | yes | EffectSide.ts, effectText.ts | Vampire Fang |
| REGAIN_ATK | RegainAtkUnitState | 2 | 0 | yes | effectText.ts | Grandioso Sinfonia, Panna Vorticosa |
| REGAIN_DEF | RegainDefUnitState | 0 | 0 | - |  |  |
| REGAIN_HP | RegainHpUnitState | 0 | 0 | - |  |  |
| REMOVE_ALL_ABNORMAL | RemoveAllAbnormalAbilityEffect | 5 | 477 | yes | EffectSide.ts, KiokuArchetypes.ts | Circle Of Fire, Glitterjoy Snow Globe, Grandioso Sinfonia |
| REMOVE_ALL_BUFF | RemoveAllBuffAbilityEffect | 10 | 475 | yes | EffectSide.ts, KiokuArchetypes.ts | Atomo Arrabbiato, Cherry Ballad, Dark Art Dominion |
| REMOVE_ALL_DEBUFF | RemoveAllDebuffAbilityEffect | 7 | 504 | yes | EffectSide.ts, KiokuArchetypes.ts | All Souls' Repose, Aqua Tempest, My Gigantic Heart |
| REMOVE_ALL_UNABLE_ACTION | RemoveAllUnableActionAbilityEffect | 0 | 50 | yes | EffectSide.ts |  |
| RESET_UNIQUE_BUFF | ResetUniqueBuffAbilityEffect | 3 | 0 | yes | EffectSide.ts | Désintégration, Metallicized Projectile, Venusta Dissonanza |
| RESET_UNIQUE_DEBUFF | ResetUniqueDebuffAbilityEffect | 0 | 0 | listed |  |  |
| REVIVAL_RATIO | RevivalRatioAbilityEffect | 0 | 0 | yes | EffectSide.ts |  |
| RE_ACTION_TURN_UNIT_ACT | ReActionTurnUnitActAbilityEffect | 6 | 0 | yes | EffectSide.ts | Dark Art Dominion, Falsified Phenomena, Final Fatebloom |
| SHIELD | ShieldUnitState | 13 | 565 | yes | EffectSide.ts, KiokuSheet.ts, SupportRelevance.ts, effectText.ts | Baldamente Fortissimo, Fiore Finale, Folter Gefängnis |
| SLOW | SlowAbilityEffect | 6 | 907 | yes | EffectSide.ts, KiokuSheet.ts, effectText.ts | Infinite Poseidon, Meteor Punch, Nightmare Stinger |
| STEP_UP_SKILL | StepUpSkillUnitState | 1 | 0 | yes | KiokuArchetypes.ts, KiokuSheet.ts | Venusta Dissonanza |
| STUN | StunUnitState | 1 | 403 | yes | EffectSide.ts | Ultra Great Big Hammer |
| SUMMON | SummonAbilityEffect | 0 | 412 | yes | PvE.ts |  |
| SWITCH_SKILL | SwitchSkillUnitState | 11 | 0 | yes | KiokuArchetypes.ts, KiokuSheet.ts, effectText.ts | Absolute Venus, Falsified Phenomena, Final Fatebloom |
| TRIG_COUNTER_ATTACK |  | 0 | 0 | - |  |  |
| TSUBAME_CORE | TsubameCoreUnitState | 1 | 0 | yes | effectText.ts | Luce della Speranza |
| TSUBAME_LINK | TsubameLinkUnitState | 1 | 0 | yes | KiokuArchetypes.ts, effectText.ts | Luce della Speranza |
| UNIQUE_10030301 | Unique10030301UnitState | 1 | 0 | prefix/template? | effectText.ts | Fiore Finale |
| UNIQUE_10070201 | Unique10070201UnitState | 1 | 0 | prefix/template? | effectText.ts | Groundhog Daze |
| UNIQUE_BUFF | UniqueBuffUnitState | 27 | 0 | prefix/template? | effectText.ts | Absolute Venus, Aqua Tempest, Buon Natale Grazioso |
| UNIQUE_BUFF_ACCUM | UniqueBuffAccumUnitState | 4 | 0 | prefix/template? | effectText.ts | Doppel of Agitation, Falsified Phenomena, Luminous Tenet |
| UNIQUE_DEBUFF | UniqueDebuffUnitState | 6 | 0 | prefix/template? | effectText.ts | Bebe-O'-Lantern, Infinite Cheers, Limiti Esterni |
| UNIQUE_DEBUFF_ACCUM | UniqueDebuffAccumUnitState | 3 | 0 | prefix/template? | effectText.ts | All Souls' Repose, Luminous Tenet, Yuletide Gift |
| UNIQUE_ELEMENT_DRIVE | UniqueElementDriveUnitState | 2 | 0 | yes | effectText.ts | Evergreen Bloom, Overdrive Impulse |
| UNIQUE_ELEMENT_STACK | UniqueElementStackUnitState | 3 | 0 | yes | effectText.ts | Infinite Cheers, Pumpkin Death Squall, Vinctio☆Magica |
| UNIQUE_ENEMY_639002 | UniqueEnemy639002UnitState | 0 | 1 | prefix/template? | effectText.ts |  |
| UNIQUE_ZONE | UniqueZoneUnitState | 5 | 0 | yes | effectText.ts | Evoluzione Presente, Falsified Phenomena, Floral Ironspike |
| UP_ABNORMAL_HIT_RATE_RATIO | UpAbnormalHitRateRatioUnitState | 9 | 288 | yes | EffectSide.ts, effectText.ts | All Souls' Repose, Atomo Arrabbiato, Marigold Dadaism |
| UP_ABNORMAL_PARRY_RATE_RATIO | UpAbnormalParryRateRatioUnitState | 0 | 165 | yes | EffectSide.ts |  |
| UP_AIM_GIV_DMG_FIXED |  | 0 | 0 | - |  |  |
| UP_AIM_GIV_DMG_RATIO | UpAimGivDmgRatioUnitState | 0 | 358 | **MISSING** |  |  |
| UP_AIM_RCV_DMG_FIXED |  | 0 | 0 | - |  |  |
| UP_AIM_RCV_DMG_RATIO | UpAimRcvDmgRatioUnitState | 11 | 0 | yes | effectText.ts | Absolute Venus, Cherry Ballad, Cherry Blizzard |
| UP_ATK_ACCUM_RATIO | UpAtkAccumRatioUnitState | 23 | 1510 | yes | effectText.ts | Bebe-O'-Lantern, Buon Natale Grazioso, Evoluzione Presente |
| UP_ATK_CONSUME_FIXED | UpAtkConsumeFixedUnitState | 0 | 0 | - |  |  |
| UP_ATK_CONSUME_RATIO | UpAtkConsumeRatioUnitState | 2 | 0 | yes | effectText.ts | L'Ombre, Pluvia☆Neujahr |
| UP_ATK_FIXED | UpAtkFixedUnitState | 0 | 0 | yes | effectText.ts |  |
| UP_ATK_RATIO | UpAtkRatioUnitState | 62 | 1700 | yes | EffectSide.ts, KiokuArchetypes.ts, effectText.ts | A Tale of Cherry Blossoms, Absolute Rain, All Souls' Repose |
| UP_BREAKED_DAMAGE_RECEIVE_RATIO | UpBreakedDamageReceiveRatioUnitState | 0 | 0 | - |  |  |
| UP_BREAK_DAMAGE_RECEIVE_RATIO | UpBreakedDamageReceiveRatioUnitState | 21 | 0 | yes | EffectSide.ts, effectText.ts | Absolute Venus, Assault Paranoia, Cherry Blizzard |
| UP_BREAK_EFFECT | UpBreakEffectRatioUnitState | 15 | 0 | yes | effectText.ts | Cherry Blizzard, Diamond Splash, Doppel of Agitation |
| UP_BUFF_EFFECT_VALUE | UpBuffEffectValueUnitState | 15 | 251 | yes | EffectSide.ts, PvPKioku.ts, effectText.ts | Aqua Tempest, Brilliant Beam, Buon Natale Grazioso |
| UP_COUNTER_ATTACK_RATIO |  | 0 | 0 | - |  |  |
| UP_CTD_ACCUM_RATIO | UpCtdAccumRatioUnitState | 9 | 0 | yes | effectText.ts | A Tale of Cherry Blossoms, Dark Art Dominion, Evoluzione Presente |
| UP_CTD_CONSUME_FIXED | UpCtdConsumeFixedUnitState | 0 | 0 | - |  |  |
| UP_CTD_FIXED | UpCtdFixedUnitState | 26 | 0 | yes | effectText.ts | Absolute Rain, Absolute Venus, Ayame's Kioku |
| UP_CTD_RATIO | UpCtdFixedUnitState | 5 | 0 | yes | effectText.ts | A Tale of Cherry Blossoms, Absolute Rain, Dark Art Dominion |
| UP_CTR_ACCUM_RATIO | UpCtrAccumRatioUnitState | 6 | 0 | yes | effectText.ts | A Tale of Cherry Blossoms, Dark Art Dominion, Grandioso Sinfonia |
| UP_CTR_CONSUME_FIXED | UpCtrConsumeFixedUnitState | 0 | 0 | - |  |  |
| UP_CTR_FIXED | UpCtrFixedUnitState | 33 | 0 | yes | effectText.ts | Absolute Rain, Absolute Venus, Ayame's Kioku |
| UP_CTR_RATIO | UpCtrFixedUnitState | 5 | 0 | yes | effectText.ts | A Tale of Cherry Blossoms, Assault Paranoia, Crimson Confectioner |
| UP_DEBUFF_EFFECT_VALUE | UpDebuffEffectValueUnitState | 19 | 230 | yes | EffectSide.ts, PvPKioku.ts, effectText.ts | Atomo Arrabbiato, Bebe-O'-Lantern, Cherry Ballad |
| UP_DEF_ACCUM_RATIO | UpDefAccumRatioUnitState | 5 | 791 | yes | effectText.ts | Baldamente Fortissimo, Folter Gefängnis, Kokoro's Kioku |
| UP_DEF_FIXED | UpDefFixedUnitState | 0 | 0 | - |  |  |
| UP_DEF_RATIO | UpDefRatioUnitState | 23 | 1214 | yes | effectText.ts | Baldamente Fortissimo, Evoluzione Presente, Folter Gefängnis |
| UP_EFFECT_HIT_RATE_RATIO | UpEffectHitRateRatioUnitState | 4 | 1 | yes | EffectSide.ts, effectText.ts | Désintégration, Hazuki's Kioku, Mito's Kioku |
| UP_EFFECT_PARRY_RATE_RATIO | UpEffectParryRateRatioUnitState | 0 | 112 | yes | EffectSide.ts |  |
| UP_ELEMENT_DMG_RATE_RATIO | UpElementDmgRateRatioUnitState | 10 | 130 | yes | EffectSide.ts, LuxBench.ts, effectText.ts | Evoluzione Presente, Falsified Phenomena, Fiore Finale |
| UP_ELEMENT_RESIST_ACCUM_RATIO | UpElementResistRatioAccumUnitState | 0 | 23 | **MISSING** |  |  |
| UP_ELEMENT_RESIST_RATIO | UpElementResistRatioUnitState | 0 | 173 | **MISSING** |  |  |
| UP_EP_RECOVER_RATE_RATIO | UpRecoveryEpRateRatioRatioUnitState | 28 | 0 | yes | EffectSide.ts, KiokuArchetypes.ts, LuxBench.ts, effectText.ts | All Souls' Repose, Brilliant Beam, Circle Of Fire |
| UP_GIV_BLEED_DMG_RATIO | UpGivBleedDmgRatioUnitState | 0 | 0 | - |  |  |
| UP_GIV_BREAK_POINT_DMG_FIXED | UpGivBreakPointDmgFixedUnitState | 29 | 0 | yes | EffectSide.ts, effectText.ts, helpers.ts | Absolute Venus, Assault Paranoia, Baldamente Fortissimo |
| UP_GIV_BREAK_POINT_DMG_RATIO | UpGivBreakPointDmgRatioUnitState | 0 | 0 | - |  |  |
| UP_GIV_BURN_DMG_RATIO | UpGivBurnDmgRatioUnitState | 0 | 0 | - |  |  |
| UP_GIV_CURSE_DMG_RATIO | UpGivCurseDmgRatioUnitState | 0 | 0 | - |  |  |
| UP_GIV_DMG_ACCUM_RATIO | UpGivDmgAccumRatioUnitState | 9 | 0 | yes | EffectSide.ts, effectText.ts | Evergreen Bloom, Helpers on Parade, Kiss-shot |
| UP_GIV_DMG_CONSUME_RATIO | UpGivDmgConsumeRatioUnitState | 0 | 0 | - |  |  |
| UP_GIV_DMG_FIXED |  | 0 | 0 | - |  |  |
| UP_GIV_DMG_RATIO | UpGivDmgRatioUnitState | 71 | 1296 | yes | EffectSide.ts, effectText.ts | A Tale of Cherry Blossoms, Absolute Rain, Absolute Venus |
| UP_GIV_NMDMG_FIXED |  | 0 | 0 | - |  |  |
| UP_GIV_NMDMG_RATIO |  | 0 | 0 | - |  |  |
| UP_GIV_POISON_DMG_RATIO | UpGivPoisonDmgRatioUnitState | 0 | 0 | - |  |  |
| UP_GIV_SLIP_DMG_RATIO | UpGivSlipDmgRatioUnitState | 8 | 0 | yes | EffectSide.ts, effectText.ts | All Souls' Repose, Atomo Arrabbiato, Bebe-O'-Lantern |
| UP_GIV_SMDMG_FIXED |  | 0 | 0 | - |  |  |
| UP_GIV_SMDMG_RATIO |  | 0 | 0 | - |  |  |
| UP_GIV_VORTEX_DMG_RATIO | UpGivVortexDmgRatioUnitState | 1 | 0 | yes | EffectSide.ts, effectText.ts | Melodia Appassionata |
| UP_HATE | UpHateUnitState | 5 | 0 | yes | EffectSide.ts, KiokuSheet.ts, effectText.ts, helpers.ts | Folter Gefängnis, La Lumière, Screw Zone |
| UP_HEAL_RATE_RATIO | UpHealRateRatioUnitState | 16 | 124 | yes | effectText.ts | Circle Of Fire, Doppel of Silence, Glitterjoy Snow Globe |
| UP_HP_ATK_DEF_RATIO |  | 0 | 0 | - |  |  |
| UP_HP_FIXED | UpHpFixedUnitState | 0 | 0 | yes | EffectSide.ts |  |
| UP_HP_RATIO | UpHpRatioUnitState | 19 | 0 | yes | EffectSide.ts, effectText.ts | All Souls' Repose, Ayame's Kioku, Circle Of Fire |
| UP_NMATK_FIXED |  | 0 | 0 | - |  |  |
| UP_NMATK_RATIO |  | 0 | 0 | - |  |  |
| UP_NMDEF_FIXED |  | 0 | 0 | - |  |  |
| UP_NMDEF_RATIO |  | 0 | 0 | - |  |  |
| UP_RCV_BREAK_POINT_DMG_RATIO | UpRcvBreakPointDmgRatioUnitState | 5 | 0 | yes | EffectSide.ts, KiokuArchetypes.ts, effectText.ts | Atomo Arrabbiato, La Danse Macabre, Limiti Esterni |
| UP_RCV_CTD_RATIO | UpRcvCtdRatioUnitState | 1 | 0 | yes | effectText.ts | Pumpkin Death Squall |
| UP_RCV_CTR_RATIO | UpRcvCtrRatioUnitState | 8 | 0 | yes | effectText.ts | Assault Paranoia, Atomo Arrabbiato, Final Fatebloom |
| UP_RCV_DMG_FIXED |  | 0 | 0 | - |  |  |
| UP_RCV_DMG_RATIO | UpRcvDmgRatioUnitState | 21 | 568 | yes | EffectSide.ts, effectText.ts | All Souls' Repose, Atomo Arrabbiato, Bebe-O'-Lantern |
| UP_RCV_NMDMG_FIXED |  | 0 | 0 | - |  |  |
| UP_RCV_NMDMG_RATIO |  | 0 | 0 | - |  |  |
| UP_RCV_SMDMG_FIXED |  | 0 | 0 | - |  |  |
| UP_RCV_SMDMG_RATIO |  | 0 | 0 | - |  |  |
| UP_RECOVERY_EP_RATE_RATIO | UpRecoveryEpRateRatioRatioUnitState | 0 | 0 | - |  |  |
| UP_SMATK_FIXED |  | 0 | 0 | - |  |  |
| UP_SMATK_RATIO |  | 0 | 0 | - |  |  |
| UP_SMDEF_FIXED |  | 0 | 0 | - |  |  |
| UP_SMDEF_RATIO |  | 0 | 0 | - |  |  |
| UP_SPD_ACCUM_RATIO | UpSpdAccumRatioUnitState | 21 | 919 | yes | effectText.ts | Ayame's Kioku, Doppel of Invitations, Floral Ironspike |
| UP_SPD_FIXED | UpSpdFixedUnitState | 31 | 0 | yes | EffectSide.ts, effectText.ts | Ashley's Kioku, Asuka's Kioku, Ayame's Kioku |
| UP_SPD_RATIO | UpSpdRatioUnitState | 94 | 1523 | yes | EffectSide.ts, KiokuArchetypes.ts, effectText.ts | Absolute Rain, Absolute Venus, All Souls' Repose |
| UP_WEAK_ELEMENT_DMG_ACCUM_RATIO | UpWeakElementDmgAccumRatioUnitState | 1 | 0 | yes | effectText.ts | Evoluzione Presente |
| UP_WEAK_ELEMENT_DMG_CONSUME_RATIO | UpWeakElementDmgConsumeRatioUnitState | 0 | 0 | - |  |  |
| UP_WEAK_ELEMENT_DMG_RATIO | UpWeakElementDmgRatioUnitState | 36 | 0 | yes | EffectSide.ts, effectText.ts | A Tale of Cherry Blossoms, Aqua Tempest, Buon Natale Grazioso |
| VORTEX_ATK | VortexAtkUnitState | 2 | 0 | yes | EffectSide.ts, EngineBestTeam.ts, KitLimits.ts, LuxBench.ts, effectText.ts | Infinite Cheers, Melodia Appassionata |
| WEAKNESS | WeaknessUnitState | 2 | 515 | yes | EffectSide.ts, KiokuSheet.ts, KitLimits.ts, effectText.ts | Nine Phases, Sacred Gift |
| ZONE_EXPAND | ZoneExpandAbilityEffect | 5 | 0 | **LISTED ONLY** |  | Evoluzione Presente, Falsified Phenomena, Floral Ironspike |
| ZONE_RELEASE | ZoneReleaseAbilityEffect | 0 | 0 | - |  |  |
| ZONE_STACK | ZoneStackAbilityEffect | 5 | 0 | yes | KiokuSheet.ts | Evoluzione Presente, Falsified Phenomena, Floral Ironspike |

293 types; 37 are used by data but have no logic reference in the engine: BLEED_ATK, BLEED_DEF, BURN_ATK, BURN_DEF, CONSUME_COUNT_POINT, CONSUME_SELF_HP, CONSUME_ZONE_STACK, COUNTDOWN_CANCEL, COUNTDOWN_DECREASE, COUNTDOWN_START, CURSE_ATK, DEC_BUFF_TURN_IMM, DEC_DEBUFF_TURN_IMM, DMG_RANDOM, DWN_ATK_ACCUM_RATIO, DWN_BARRIER_VALUE, DWN_CTD_ACCUM_RATIO, DWN_CTD_RATIO, DWN_CTR_ACCUM_RATIO, DWN_CTR_RATIO, DWN_EP_RECOVER_RATE_RATIO, DWN_GIV_DMG_RATIO, DWN_HEAL_RATE_RATIO, DWN_RCV_BREAK_POINT_DMG_RATIO, DWN_RCV_RECOVERY_RATIO, GAIN_ZONE_STACK, LOCK_SPECIAL_ATTACK, LOCK_TURN_ORDER, LOSE_EP_FIXED, LOSE_EP_RATIO, POISON_ATK, POISON_DEF, PREVENT_ABNORMAL, UP_AIM_GIV_DMG_RATIO, UP_ELEMENT_RESIST_ACCUM_RATIO, UP_ELEMENT_RESIST_RATIO, ZONE_EXPAND
