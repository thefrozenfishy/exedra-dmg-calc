# Version diff 3.25.1 -> 3.27.0 (generated 2026-12-15T18:44:22)

## Client binaries (Senbei output)

- `GameAssembly.unpack.dll`: 140283904 -> 141180928 bytes, **CODE CHANGED**; PE timestamp 2026-12-01T11:23:39Z -> 2026-12-09T03:01:32Z
  - section `.text`: changed, 1848 pages, None bytes
  - section `il2cpp`: changed, 22035 pages, None bytes
  - section `.rdata`: changed, 5921 pages, None bytes
  - section `.data`: changed, 1721 pages, None bytes
  - section `.pdata`: changed, 1233 pages, None bytes
  - section `_RDATA`: changed, 768 pages, None bytes
  - section `.reloc`: changed, 1 pages, 1684 bytes
- `MadokaExedra.unpack.exe`: 1044480 -> 1044480 bytes, **code identical** (only data/resource/debug sections differ); PE timestamp 2025-09-26T11:16:27Z -> 2025-09-26T11:16:27Z
  - section `.rsrc`: changed, 66 pages, 217462 bytes
  - section `.reloc`: changed, 1 pages, 1814 bytes

## global-metadata.dat
- v31, 33789 string literals; version literals ['2.1.1', '2.1.2', '2.23.136', '3.2.6', '3.2.8', '3.27.0']
- vs 3.25.1's global-metadata.dat: changed sections ['stringLiteral', 'stringLiteralData', 'string', 'events', 'properties', 'methods', 'parameterDefaultValues', 'fieldDefaultValues', 'fieldAndParameterDefaultValueData', 'fieldMarshaledSizes', 'parameters', 'fields', 'genericParameters', 'genericParameterConstraints', 'genericContainers', 'nestedTypes', 'interfaces', 'vtableMethods', 'interfaceOffsets', 'typeDefinitions', 'images', 'assemblies', 'fieldRefs', 'referencedAssemblies', 'attributeData', 'attributeDataRange', 'unresolvedIndirectCallParameterTypes', 'unresolvedIndirectCallParameterRanges', 'exportedTypeDefinitions']
- literals gone since the old dump: ['3.25.1', 'AlternativeStoryNewChapterBadgeMstIdListKey', 'ShowHomeNewsButtonBadgeTimeKey']
- literals not in the old dump (81; Il2CppDumper omits unreferenced ones, so most of these are not new): ['+{0}連', '/api/gacha/gacha_keep_receive', '/api/style/get_enhance_reward_achievement_list', '3.27.0', 'EncoreGachaMstId', 'GachaEncoreCutinRenderTexture', 'GachaKeepResultShowOwnedStatusKey', 'MultiRaidEnemyView: PlayAnimEnemy: beforeType={0} afterType={1}', 'ReadyToTop', 'SetCrashlyticsCollectionEnabled', 'SubjugationToTop', 'Terms/privacy{0}.html', 'TopToReady', 'TopToSubjugation', 'achievedRarityExAbilityNum', 'achievedRaritySAbilityNum', 'achievementRate', 'achievementRewardGroupId', 'autoBonusStartDay', 'bonusRateGroupId', 'eventGroupId', 'getMultiRaidSubjugationAchievementRewardMstList', 'getMultiRaidSubjugationMstList', 'getStyleEnhanceRewardMstList', 'iconPriority', 'isGachaKeep', 'isReceived', 'maxStaminaRecoveryCountPerDay', 'multiRaidSubjugationAchievementRewardMstId', 'multiRaidSubjugationMstId', 'nextRepeatCount', 'openPrivacyPolicy', 'pointGroupId', 'receiveEndTime', 'resultNo', 'styleEnhanceRewardMstId', 'styleMstIdList', 'targetPoint', 'todayDrawnCount', 'totalDrawnCount']

## Master data: `553c2355` -> `HEAD`

### Balance changes
- none (no existing skill/passive row changed)
### Effect types used by new skill/passive rows (engine coverage)
- 9 types; not plainly covered: `POISON_ATK` (LISTED ONLY)
### New stages
- group 66302 Sorana Nagiboshi's Memory - Mars: 47 stages (136101, 136102, 136103, 136104, 136105, 136106...) e.g. Sorana_Chapter_3_1-2_N, Sorana_Chapter_3_1-3_N, Sorana_Chapter_3_1-5_N, Sorana_Chapter_3_1-6_N
### New enemies
- Akina Abiora Azunika (115701)
- Future Witch Minion (664011)
- Future Witch Minion (664012)
- Future Witch Minion (664013)
- Future Witch Minion (664014)
- Future Witch Minion (664015)
- Future Witch Minion (664016)
### New crys / portraits
- Full Throttle over the Red Planet (4100039) 4*: Increases ATK by 10%.
- When the Sky Falls (4100040) 4*: Increases critical DMG by 7.5%.
- Taking Five on Phobos (5100060) 5*: Increases max HP by 15%.
- Speed Witch (5400038) 5*: Increases critical DMG by 15%.
### New banners
- banner_00450; banner_00454
### Per-file counts (+added -removed ~changed)
- getAdvMstList.json: +18 -0 ~267 fields {'releaseTime': 267}
- getAdvTitleMstList.json: +2 -0 ~0
- getBannerMstList.json: +2 -0 ~0
- getBingoMissionMstList.json: +1 -0 ~0
- getBossDirectionMstList.json: +8 -0 ~0
- getBreakMstList.json: +2 -0 ~0
- getCameraPoseMstList.json: +5 -0 ~0
- getCardLimitBreakMstList.json: +24 -0 ~0
- getCardMstList.json: +4 -0 ~0
- getCollectionConditionGroupMstList.json: +0 -0 ~3 fields {'advMstId2': 3, 'fieldSeriesMstId': 3, 'advMstId1': 2}
- getCollectionConditionMstList.json: +39 -0 ~0
- getCollectionParamUpLevelMstList.json: +5 -0 ~0
- getDioramaBackgroundMstList.json: +2 -0 ~0
- getDollhouse2dBackgroundMstList.json: +10 -0 ~0
- getEnemyConditionSetsAndActionMstList.json: +13 -0 ~0
- getEnemyMstList.json: +7 -0 ~0
- getEnemyProfileMstList.json: +1 -0 ~0
- getExplorationShortcutMstList.json: +1 -0 ~0
- getFieldPointMstList.json: +54 -0 ~0
- getFieldSeriesMstList.json: +1 -0 ~0
- getFieldStageMstList.json: +3 -0 ~0
- getFieldStratumMstList.json: +12 -0 ~0
- getHomeAppealMstList.json: +5 -0 ~1 fields {'startTime': 1, 'endTime': 1}
- getLive2DParamMstList.json: +5 -0 ~0
- getLocalizeTextMstListDefaultAndClientDefined.json: +65 -0 ~1 fields {'text': 1}
- getLoginBonusMstList.json: +1 -0 ~0
- getLoginBonusRewardMstList.json: +16 -0 ~0
- getMissionMstList.json: +57 -15 ~0
- getMissionTitleMstList.json: +3 -1 ~0
- getMovieReplaceMstList.json: +3 -0 ~0
- getMultiRaidMstList.json: +0 -0 ~34 fields {'maxStaminaRecoveryCountPerDay': 34, 'maxPlayCountPerDay': 34, 'multiRaidSubjugationMstId': 34}
- getNamaeScenarioArchiveCategoryMstList.json: +1 -0 ~0
- getNamaeScenarioArchiveMstList.json: +6 -0 ~0
- getPassiveSkillDetailMstList.json: +37 -0 ~0
- getPassiveSkillMstList.json: +26 -0 ~0
- getPassiveSkillSortMstList.json: +4 -0 ~0
- getQuestEnemyAppearanceMstList.json: +152 -0 ~0
- getQuestEnemySkillSetMstList.json: +10 -0 ~0
- getQuestGroupMstList.json: +1 -0 ~0
- getQuestRewardMstList.json: +7 -0 ~0
- getQuestStageMstList.json: +47 -0 ~76 fields {'bgmCueName': 76}
- getShopMstList.json: +11 -0 ~0
- getSkillDetailMstList.json: +14 -0 ~0
- getSkillMstList.json: +10 -0 ~0
- getSoundMstList.json: +1 -0 ~0
- getStoryEventBonusRateMstList.json: +0 -0 ~357 fields {'releaseTime': 357}
- getStreamableBgmMstList.json: +1 -0 ~0
- getStyleLive2dCostumeGroupMstList.json: +1 -0 ~0
- getStyleLive2dCostumeMstList.json: +1 -0 ~0
- getUniqueStatePatternMstList.json: +0 -0 ~51 fields {'iconPriority': 51}
- getUserTitleMstList.json: +3 -0 ~0
- files only in new: ['getMultiRaidSubjugationAchievementRewardMstList.json', 'getMultiRaidSubjugationMstList.json', 'getStyleEnhanceRewardMstList.json']; only in old: []

