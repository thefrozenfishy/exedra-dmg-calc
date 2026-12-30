# Status (update at the end of every session)

_Last updated: 2026-12-27: Magic Seal timing fix (ActExecutor Refresh); before: 2026-12-21: game 3.27.1 (one header-countdown fix, battle code byte-identical; scheduled run on main); before: 2026-12-19: PvE Simulator "Find ideal config" for Link Raid stages; before: 2026-12-18: data drop (Quantum Collapse, Our Little Trip to Mars, Link Raid: Great Hunt seasons 12-14; no engine change; scheduled run on main); before: 2026-12-15: game 3.27.0 (win target follows the boss's form, state icon priority; scheduled run on main); before: 2026-12-10: enemy buffs off by default on Score Attack stages, Highest Dmg Calc debuffs on every enemy (SA 33 gap); before: 2026-12-09: data drop (Christmas Market Mayhem, Score Attack 33 Rose Garden Witch; no engine change; scheduled run on main); before: 2026-12-02 (2): game 3.25.1 (battle code identical, @rva tags moved; scheduled run on main); before: 2026-12-01 (4): Best SA Team supports' supports read from the data (Infinite Cheers); before: 2026-12-01 (3): site-wide styles moved to style.css; before: 2026-12-01 (2): Sheet page; before: 2026-12-01: Bars page split from the Kioku Grid, grid overflow; before: 2026-11-30 (5): buff chart dealers keep Lux's own stats in every role; before: 2026-11-30 (4): Kioku Grid at 10% ally HP + 100% HP bars + HP Requirement archetype; before: 2026-11-30 (3): bench battles without round limit (Slow Average Damage); before: 2026-11-30 (2): vortex rule gap (one vortex per user, strict) + Vortex bars on the Kioku Grid; before: 2026-11-30: data drop (4 kioku, Forest Drive, Crisis season 9; no engine change; scheduled run on main); before: 2026-11-27 (2): game 3.25.0 (battle code identical, @rva tags moved; scheduled run on main); before: 2026-11-27: Link Raid quest buff by the Link Raid level, EX bonus on the EX stage only; before: 2026-11-19: Kioku Grid max break bars (Over Break kits), Over Break / Break Gauge Depletion Up archetypes; before: 2026-11-18 (2): ailment toggles in the PvE Max Damage; before: 2026-11-18: enemy buff settings shared + persistent; before: 2026-11-16 (2): enemy buff settings; before: 2026-11-16: Over Break at its cap in Max Damage / Max Burst; before: 2026-11-15 (2): bench precalc speed; before: 2026-11-15: Kioku Grid extra-bar tooltips (effects only that bar gets), Over Break audit; before: 2026-11-12: game 3.24.0 (Element Drive, Drive break bonuses, Over Break ported; scheduled run on main); before: 2026-11-09: per-enemy "Alive" (PvE Simulator + Highest Dmg Calc share the enemy picker); before: 2026-11-05: Highest Dmg Calc "Adds" (enemies summoned mid-fight) toggles; before: 2026-11-02: Crisis score in the PvE Simulator timeline; before: 2026-10-31: Kioku Grid break chart for every character (not only Breakers); before: 2026-10-30 (2): stage-mode buffs in Max Damage / Highest Dmg Calc, quest buffs, Link Raid EX bonus; before: 2026-10-30: Kioku Grid damage dealer chart "Break" display; before: 2026-10-29 (5): game 3.22.0 (battle code identical, @rva tags moved; branch claude/version-3.22.0); before: 2026-10-29 (3): Best SA Team calculator speed (~60x on a large search); before: 2026-10-29 (2): Kioku Grid "Multiple ascensions", merged equal variant bars, precalculated bench file; before: 2026-10-29: Kioku Grid bench gear + average Attacker self buffs on Lux; before: 2026-10-24 (3): second-generation engine and Fight Solver removed (branch `remove-gen2`); before: 2026-10-24 (battle-start passive order: kit -> portrait -> support -> crys; before: Kioku Grid ailment bars: 112/305/309 conditions, Max Damage enemies carry Weakness/Stun); before: 2026-10-15 (game 3.21.0: dumped + decompiled by Claude on Windows, engine re-ported to 3.21.0; branch claude/version-3.21.0); before: 2026-10-14 (Max Damage + Kioku Grid bench on the 1:1 engine); before: 2026-10-10 (1:1 port in src/engine started); before: 2026-10-03 (passive states per giver, UP_HP_FIXED max HP; earlier: duplicate active-skill states); before: 2026-10-02 (game 3.19.1: version diff + newsletter, Magic Seal, break/notice team conditions, IMM_SLIP_DMG burst; branch claude/version-3.19.1)._


## 2026-12-27: Magic Seal timing (port bug, from an in-game recording)
- ActExecutor TurnBegin / TurnEnd / ExecuteSkill lambdas called UpdateParameter; the game calls BattleUnit.Refresh (call at
  0x15497D5). Seal, stun and skill-lock flags now apply at once. New `scripts/sim/checkSealTiming.ts` (fails on the old engine).
- Checked against a full-auto recording of Link Raid 1214120 with the exact in-game team: with the recording's crits and
  ultimate ties, all 64 actions up to the break match, HP after hits is identical, score within ~0.5%. After the break: not compared.
- 120 seeds, median: exported team 156M -> 144M with the fix; the team in the recording 152M (p5 120M, p95 187M), in-game 131.7M.
- Fixtures 16/16, checkEngine321 / 324 / 327 pass. Not checked: whether the Lux bench numbers move (bench not rerun).

## 2026-12-21: game 3.27.1 (scheduled run, on main)
- Steam client 3.27.1 (GameAssembly.dll 2026-12-21 10:46 UTC, PE build 2026-12-18 08:28). Same section layout; of 423,159
  functions (.pdata) one differs: `HeaderItemStamina.SetStaminaInfo` 0xBD3FB0 (menu header). It now disposes the old
  one-second timer for every stamina type; before, only for types without a countdown, so switching between SpQuest (QP)
  and MuitiRaid (LP) left the old OnInterval / OnIntervalLP running and both wrote the same two labels.
- .text, .data and the constants in .rdata are identical (.rdata / .pdata differences are shifted unwind info);
  global-metadata.dat: only the version literal. **Every RVA and the 3.27.0 dump + decompile stay valid**: no 3.27.1 dump
  was made, `GAME_VER` stays 3.27.0, and the next version is compared against 3.27.0/dump.
- No new master data (base_data = the 17 Dec download). No engine or wiki change; no break-gauge errors in errorLogs.txt.
- Checks: engine tsc 0, checkFixturesEngine 16/16, checkEngine321 / 324 / 327 pass, app vue-tsc 220 (no app code changed).
- Tools: unpack_version.sh keeps its Senbei copy in its own temp folder (a /tmp/senbei-linux left by another session's
  user could not be overwritten); `verdiff.py runs` takes method names from `<old>/dump/script.json` (it used the 3.19.0 names).
- Newsletter + Discord notes: docs/versions/3.27.1/.

## 2026-12-19: PvE Simulator "Find ideal config" (Link Raid stages; app side only, no engine change)
- Panel in the Battle Simulator card on Link Raid stages (`components/LinkRaidConfigSearch.vue`, `models/LinkRaidConfigSearch.ts`).
  Per member: portraits / supports / crystalis picked with the usual selectors (PortraitSelector, CharacterSelector with its
  filters, CrysSelector); crystalis can be locked (guaranteed in every set, the other slots try every pick from the rest);
  optional SPD subs: each crystalis' SPD slot at 0-4, as distinct totals in a range (`withSpdTotal`, 0 = empty sub). SPD slot
  (`spdSlotOf`): its SPD sub; slot 0 when its subs were never filled in ([0,0,0] or none saved); for one with stats but no
  SPD, the sub the user picks ("SPD in:" pills, `MemberChoices.spdSlot`). A set whose slots can't reach the range is tested at
  its maximum, the card warns (`spdShortfall`) and the result's SPD badge is marked capped.
  Orders: a manual list (arrows), or "All allowed orders" = permutations where each member stands at one of its allowed
  positions (e.g. a healer on 1 and 5). Configs with a support that is a member, or a support or portrait shared by two members, are skipped.
- Each config plays seeds firstSeed..firstSeed+N-1 (default 10, the same for every config) on full auto, RNG = seed, with the
  page's boss HP at start and enemy buff settings (`battle/EngineLinkRaidRun.ts`; score = TotalDamage). Pool of workers
  (`maxDamageWorker.ts` "raid", one config per message). Results ranked by average / median / worst / best, delta to the
  current config; each row is the team as images (kioku + support + portrait as in TeamRow, crystalis icons, SPD badge), what
  differs from the current config outlined, moved members in blue, a seed spread bar (green dots = cleared), "Use" puts the
  config on the team (dealer star follows its kioku).
- Rows can be selected (checkbox, "Select top N"): "Re-run selected" plays them (plus the current config) again with the
  Seeds / First seed fields (e.g. more seeds on the top 5), "Back" returns to the list they came from; "Add as options" merges
  their portraits / supports / crystalis / SPD totals / orders into the options (members matched by name).
- CPU: a slider for the number of workers (setting pveConfigSearchWorkers, default half the cores, at most cores - 1), live
  during a run (`LinkRaidSearchPool.resize`: busy workers leave after their config), and Pause / Continue (`setPaused`). The
  estimate and time left scale with the worker count.
- Pause, change the options, "Continue with changes": the list is rebuilt from the options, finished configs (same team +
  seeds, matched by order + picks) are kept and only the new ones played (`replay`). "Resume" plays the rest of a search
  that stopped early (cancelled, or the page was reloaded).
- Saved in localStorage (`pveConfigSearchState`, one entry): options, last run inputs, results, for the same stage + set of
  members (`teamKey`); restored on load, options remapped to the members' order. Too big: only the options are kept.
- Racing (setting pveConfigSearchPrune: careful / fast / off): a search from the options plays 3 seeds per config, then
  drops configs clearly behind the round's leader (`pruneBehind`: one-sided t-test on the paired per-seed differences, 99% /
  95%), survivors play 6, 12, ... then all seeds (`raceRounds`); the current config is never dropped. Dropped rows sort last,
  dimmed, "dropped after N seeds". Round 1 plays the current config + a random sample (10%, at least 30) first, then the rest
  by an additive model of the options' effects (`predictOrder`), so strong configs show up early. Progress is in battles.
- Several kioku per place: "+" on a member card adds an alternative (MemberChoices.alts, roster levels / gear, own options);
  the card's kioku icons switch whose options are shown. Picks carry `kioku` (undefined = the team member); configs never
  have a kioku twice or a support that is one of the config's kioku. After "Use" put an alternative on the team, the options
  regroup around it (`regroup`, also used by restore and continue-with-changes); the saved state is per stage.
- "Same subs on every crystalis" (MemberChoices.subsAll, SubCrysBar): every crystalis of the set is tested with those 3 subs;
  the SPD option varies their SPD sub (or one "SPD in" pick for all, spdSlot key 0).
- Big searches: no 20k cap any more (300k max: the config list is ~300 bytes a config; above 100k the search asks first
  with the estimate). The count shown is exact up to 3k configs, else the product ("up to"). Teams are built when a worker
  takes the job (`LinkRaidSearchPool.run` takes a function), not for every config up front. Results are saved in IndexedDB
  (`utils/idbStore`, tagged with the run id; options and run inputs stay in localStorage), every 5 s while running.
- Streamed search (replaces the 300k cap): configs are worked out from their number (`configSpace`: mixed radix over the
  orders and each place's picks, clashes skipped by `validPicks`), in blocks of 2000 ordered by an incremental options
  model (`OptionModel`). Each config races alone against the best kept config (`clearlyBehind`, same t-test); only the best
  `keepTop` (setting pveConfigSearchKeep, default 1000) + the current config are kept. Resume = the cursor + the configs
  done in the open block (saved in lastRun.stream). Continue-with-changes keeps the kept configs still in the options
  (`inSpace`) and skips configs tested this page session (keys in memory, up to 2M). Re-run selected still plays every seed.
- Cost (VM probe, max-level team): ~150 ms per 3-round battle, ~20-40 ms when the team falls in round 1. Cap 20,000 configs.
- Checks: checkFixturesEngine 16/16, app vue-tsc 220 (same as before), eslint clean. Not tried in a browser (VM).

## 2026-12-18: data drop (scheduled run, on main, client still 3.27.0)
- unpack_version.sh: SAME 3.27.0. ma-ex-data download a8c312d1b (17 Dec 16:53 UTC); base_data synced by the bot
  (95581666); main fast-forwarded to origin/main first. `verdiff mst HEAD <manifests>`: only resource lists differ.
- Content (verdiff mst b6bae06e HEAD): kioku Quantum Collapse 11570101 (Akina Abiora Azunika, new character 1157, 5* Flame
  Defender; skills 1360/1361/1362, passive 15088, support 95087; unique state pattern 42 Full Throttle, Crafting Clusters),
  EX crys "A Little Detour Never Hurt Anybody", crys Stardust Simulacrum 4200115 (event 94) and Diving into Year's First
  Light 4300063; story event 94 Our Little Trip to Mars (group 1122, 984101-984115, 18 Dec - 4 Jan); Mirror Layers
  509226-509230; Link Raid: Great Hunt live (getMultiRaidSubjugation* filled): seasons 12/13/14 = Box Witch 1212101-120,
  Rose Garden Witch 1213101-120, Uwasa of the Commoner's Horse 1214101-120 (18-22, 22-26, 26-31 Dec; targets 18M/20M/25M);
  Kioku Training Rewards rows; tower 20, Magia Exedraw lottery 5, login bonuses 79-81, quest buffs 1004/2004.
  New conditions use compareContent 14 / 303 / 304, all in src/engine (BattleUnitConditionChecker case 14,
  BattleUnitTeamConditionChecker 303/304); verdiff "MISSING" is src/models coverage. No balance rows changed.
- engineSweep: WITH="Quantum Collapse" 270/270, 509226-509230 + 984101-984115 360/360, Great Hunt sample (5-8 levels per
  boss, incl. Lvl. 20) 288/288; no exceptions.
- Checks: engine tsc 0, checkFixturesEngine 16/16, checkEngine321 / 324 / 327 pass, app vue-tsc 220 (same as 3.27.0;
  this commit is docs only).
- Wiki: wikicheck only the known DRIVE_UP_BREAK_POINT_DMG_FIXED false positive; errorLogs.txt (1 Dec) has no
  break-gauge errors. No wiki change.
- Newsletter: docs/versions/3.27.0/newsletter-2026-12-18.html.

## 2026-12-15: game 3.27.0 (scheduled run, on main)
- Steam client 3.27.0 (GameAssembly.dll 2026-12-14 15:04 UTC, PE build 2026-12-09 03:01). Dump + decompile by the watcher
  (WINDOWS_READY 2026-12-14). `verdiff.py funcs --prefix ReDriveBattleCore`: 2067 identical, 3415 moved only, 104
  "changed", 134 added / 118 removed (mostly generic-instance and lambda renames). Triage with decdiff: all but the items
  below are inlining differences (SoloRaidGameDirector, Dwn* constructors, StateTeamAbilityEffect constructor, ...).
- Real changes, ported: SoloGameDirectorBase.ChangeMainTargetToCurrentModeChangeEnemy 0x1546CB0 + QuestJudgeResultReferee.
  ChangeMainTarget 0x8B1240 and their callers; UniqueUnitStateBase cached pattern model + IconPriority /
  DetailDisplayPriority (also Cutout, TsubameCore / Link, Unique10030301, Unique10070201); UniqueStatePatternMst.iconPriority.
- 4,195 @rva tags moved (521 files), 9 field offsets, lambda names renumbered, GAME_VER 3.27.0, ledger + xq rebuilt, bundle
  built in the cloud container. ledger: only the known IAccum / QuestEnemyModeChange asset-name entries left.
- Data (base_data synced by the bot, df8db53e = the 15 Dec download): Sorana Magica Chapter 3 "Sorana Nagiboshi's Memory -
  Mars" (group 66302, 47 stages 136101-136316), boss Akina Abiora Azunika (115701, poison kit 7010017 / 7010018),
  Future Witch Minions, 4 portraits. No kit or balance rows changed. Empty tables for Link Raid: Great Hunt
  (getMultiRaidSubjugation*) and Kioku Training Rewards (getStyleEnhanceReward).
- Outside battle (names and texts only): Great Hunt, Kioku Training Rewards, Keeper / Encore Fate Weave, duplicate marker in
  the party editor, per-raid daily play and recovery limits (0 = unset).
- Checks: engine tsc 0, checkFixturesEngine 16/16, checkEngine321 / 324 / 327 pass (4 of the 6 checks in 327 fail on the old
  engine), app vue-tsc 220 with the same error set, engineSweep over the 47 new stages 846/846 without exceptions.
- Wiki: wikicheck only the known DRIVE_UP_BREAK_POINT_DMG_FIXED false positive; no break-gauge errors. No wiki change.
- Newsletter + Discord notes: docs/versions/3.27.0/.

## 2026-12-10: Score Attack enemy buffs off by default; Highest Dmg Calc debuffs on every enemy (user's report)
- Enemy buffs (user's rule): on a Score Attack stage (stageBattleType) a buff without a setting is OFF
  (`useStageEnemies.buffsOffByDefault`; `isDefaultSetting(s, defaultOn)`; `enemyBuffOpts` / new `battleBuffOpts` send
  every unset buff as off, since the engine's missing = on). Other stages unchanged. Card header says "all off (Score
  Attack)". The PvE Simulator battle uses `battleBuffOpts()` (was the raw settings).
- Report: SA 33 Rank 50 (983950), player level 154, top in-game 220,237,811 with Metallicized Projectile (+ Pumpkin Death
  Squall, Scorchin' Summer Spike, Aqua Tempest, Yuletide Gift); calc 199,296,227. Probe (A5, Lv 154, all 5 broken at
  300%, boss buffs off): Ultimate 199,148,083 = the calc. The only per-enemy difference: the outer minions (pos 0 / 4)
  keep DEF 2588 vs 1915, because Yuletide Gift's Ultimate DWN_DEF_RATIO 20% (x1.3 by her A4 = 26%) is range 2:
  [CONFIRMED 3.25] AbilityEffectBase.SelectTargets (0x1963B80): main target + the nearest enemy on each side by
  PositionId. Max Damage gives every debuff with the page's main target (giveEffects -> launchOnce(main = b.main)).
  With that DEF down also on pos 0 / 4 (fieldStates probe): 221,450,453, just above the in-game 220.2M. In battle the
  team can land a splash debuff on different main targets on different turns.
- Rejected (user): adding the Ultimate's own follow-ups (Metal Monsoon) to the score. Only the Ultimate's hits score;
  the boss is dead before the follow-up would fire. Reverted, nothing of it left in the code.
- Fix (user's rule): Highest Dmg Calc gives every single-target / splash (range 1 / 2) enemy-side effect to every
  enemy (`MaxDmgOptions.debuffsOnAll`, set by `battle/EngineTeamScore`; `giveEffects` launches it once per enemy as the
  main target from that enemy's prior state and keeps only the main target's copy, so blending never adds stacks; vortex
  keeps vortexEnemies). The team: 221,450,453 (buffs off) / 205,097,095 (buffs on); boss and inner minions unchanged
  (no extra stacks). PvE Max Damage panel and Kioku Grid bench unchanged (option off), no bench bump.
- Checks: engine tsc 0, checkFixturesEngine 16/16, eslint clean on the .vue files, vue-tsc 220 errors
  (= before, none in the touched files).

## 2026-12-09: data drop (scheduled run, on main, client still 3.25.1)
- unpack_version.sh: SAME 3.25.1. ma-ex-data download b7f95ee1f (9 Dec); base_data synced by the bot (3be08211); main
  fast-forwarded to origin/main 25ea2155 first. `verdiff mst HEAD <manifests>`: only resource lists differ.
- Content: story event 93 Christmas Market Mayhem (group 1119, 15 stages 983801-983815, 9 Dec - 4 Jan), Score Attack 33
  Rose Garden Witch (group 1120, 50 ranks 983901-983950, 9-23 Dec), crys Home for the Holidays (4200112, +7.5% crit),
  Magia Scratch, two login bonuses. Boss passives 7009009-7009012: COMBO 2, CHARGE 50/40/30/20, DEF up and
  DWN_RCV_BREAK_POINT_DMG_RATIO by token (compareContent 17) steps 50/40/30/20/10/1/0, CONSUME_CHARGE_POINT 1-5 on
  simultaneous crits, DWN_RCV_DMG_RATIO 80% while break bonus < 300% (compareContent 21), DWN_EP_RECOVER_RATE_RATIO.
  Enemy skills use LOSE_EP_RATIO. Break templates 60000607-612 (old SA "Prayers and Play..." stages 950115-950150, reused
  by SA 33) retuned: breakPoint lower, initial break bonus 400% -> 100%, max 500% -> 300%, +100% -> +200% per step.
- Engine: no change. The 3 "MISSING" types in verdiff are src/models coverage only; all are in the src/engine factories.
  engineSweep: 983801-983815 (40x2) and all 983901-983950: no exceptions.
- Checks: engine tsc 0, checkFixturesEngine 16/16, checkEngine321 + checkEngine324 pass. App vue-tsc OOMs in the VM
  (exit 134); this commit is docs only, so the app error set cannot change.
- Wiki: wikicheck only the known DRIVE_UP_BREAK_POINT_DMG_FIXED false positive; errorLogs.txt (1 Dec) has no
  break-gauge errors.
- Newsletter: docs/versions/3.25.1/newsletter-2026-12-09.html.

## 2026-12-02 (2): game 3.25.1 (scheduled run, on main)
- Steam client 3.25.1 (GameAssembly.dll 2026-12-02 15:04 UTC, PE build 2026-12-01 11:23). GameAssembly CODE CHANGED, layout
  moved (140.28 MB), **battle logic identical**. Dump + decompile by the watcher (WINDOWS_READY 2026-12-02 18:17 UTC).
  `verdiff.py funcs --prefix ReDriveBattleCore`: 2559 identical, 3073 moved only, 8 "changed" (DamageAbilityEffectBase.
  IncreaseBreakedDamageReceiveRate, Condition.IsMatchCondition, BattleUnitConditionChecker.Check, BattleUnitTeamCondition
  Checker.Check, Float/IntValueComparer.Compare, CharacterParameter.CalculateBreakPoint, GameDirectorBase.Request; all
  same size), 64 added / 64 removed (generic-instance renames, identical name lists). All 8 are the same code under
  `decdiff.py --ignore-offsets` (with and without --loose). dump_parse of both dumps: no type/member/enum change in
  battle code (BattleUnitSkillSet / DamageAbilityEffectBase differ only in attribute order). ledger: only the known
  IAccum artefacts and the old QuestEnemyModeChange asset-name entries (client-only, unchanged since 3.25.0).
- src/engine: 2,558 @rva tags moved (`ledger.py --apply-moves`, 499 files, hex only), `GAME_VER` 3.25.1, ledger + xq
  rebuilt. Bundle rebuilt in the cloud container. Checks: engine tsc 0, checkFixturesEngine 16/16, checkEngine321 +
  checkEngine324 all pass, app vue-tsc 220 errors (as before, none in src/engine).
- Outside battle (names only, no decompile): item icons cancel a pending sprite load (`SetItemIconImageCancelingLoad`,
  `ShouldCancelLoadingOnSpriteSet`, many *ItemIcon*.SetUI), AgeComplianceService / StorefrontObserverBridge (store
  country), LoginHelper / DataTransfer migration, EnhanceQuest battle-count popup, MiniTutorialNumber
  ConvertGachaPtItemPeriod = 496 (no data yet). global-metadata: only the version literal changed.
- Master data: no new download (ma-ex-data 2 Dec: nothing new); base_data = origin/main 968853b0 (1 Dec mini patch).
- Wiki: wikicheck only the known DRIVE_UP_BREAK_POINT_DMG_FIXED false positive; no break-gauge errors in errorLogs.txt.
- Newsletter + Discord notes: docs/versions/3.25.1/.

## 2026-12-02: Kioku Grid bench crystalis (user's request)

- The bench gave every geared unit 4 crystalis (EX + Towering Offense++ + element + Dominant Blow++); the game has 3
  slots, EX counting as one. Now (LuxBench header, `BenchCrysSlot`):
  - damage dealer chart: each character wears the best 3 of EX, Towering Offense++ (Bulwark++ for DEF damage), its
    element's crystalis, Dominant Blow++, Mighty Hit++ (`dealerCrysSets`, 10 sets, the old default first so it wins
    ties), picked by plain Average Damage over a Fast (500 AV) run (`LuxBenchCharts.dealerCrys` / `attackerUnit`), per
    character, ascension and enemy count, and kept in the entry (`BenchCacheEntry.crys`, precalc `[max, avg, null,
    crys]`). Longer runs and Max Burst reuse it: benchPrecalc passes the Fast entry's set to the child when it is
    already done, the page passes it to the worker (`benchCrys`); without it the set is picked again the same way.
    The bar tooltip names the set.
  - the reference Lux (Attacker stats + average Attacker self buffs) picks her set the same way per enemy count
    (`luxCrys`; 1 enemy: Towering Offense++, Radiance++, Dominant Blow++); the buff chart's dealer Lux wears it too.
  - buff chart supports measured: EX, Towering Offense++ / Bulwark++, their element's (`SUPPORT_CRYS`).
  - break chart: EX, Quickstep++, Mana Infusion++ (unchanged).
  - every geared unit: sub crystalis `BENCH_SUB_CRYS` = 3x SPD +4, 3x crit rate +5%, 3x crit DMG +10% (SPD +12,
    crit rate +15%, crit DMG +30%; user: nobody should want other subs).
- Probe (A5, 1 enemy, Fast): Infinite Cheers / Limiti Esterni keep offense, element, Dominant Blow; Helpers on Parade
  picks offense, Dominant Blow, EX. A Fast attacker entry costs ~10 extra 500 AV runs (the pick).
- LUX_BENCH_VERSION 33 (whole precalc file redone). Fixtures 16/16, engine tsc 0, no new vue-tsc errors.

## 2026-12-01 (4): Best SA Team supports' supports read from the data (user's request)

- The supports tried on Buffer / Debuffer members (EngineBestTeam, was the hand list RELEVANT_SUPPORT_SUPPORTS) now
  come from `src/models/SupportRelevance.ts` (relevantSupportSupports, app rule): 5 star, support target = the role,
  support ability at max level has a Max Damage state that reaches past its holder (range != SELF) or a buff / debuff
  strength amplifier, and is not SPD / action advance / MP / HP / heal / barrier / parry / ally DEF up / ally damage
  taken down, nor restricted to skill types other than the Ultimate (actorSkillTypeRestriction; user's catch: Luce della
  Speranza's DMG dealt +15% is follow-up only, set 591). Today: Buffer = Aqua Tempest, Buon Natale Grazioso, Carnival
  Cuddleboom, Flame Waltz, Helpers on Parade, L'Ombre, Pluvia☆Neujahr, Scorchin' Summer Spike; Debuffer =
  Désintégration, Infinite Cheers, Splashin' Kyubey Blast, Vinctio☆Magica (the old 8 + 4 the list had missed). The slip-support prepass uses the same
  Debuffer pool. Timing (all 5 star non-Attackers + Absolute Rain, Aqua): 789 scores / 49 s vs 793 / 49 s with the
  old list; best 17,943 vs 17,465. The Old Best SA Team calculator (BestTeamCalculator.ts) keeps its own old list.
- Reported "Infinite Cheers' support does nothing on Kyoko" (PvE Simulator, Score Attack Rank 30, Absolute Rain): not a
  bug. The support is given and lowers the witch's DEF (699 -> 636 at Lv 10), but the DEF factor is already at its cap
  of 2 there (16,620 ATK vs ~700 DEF; MECHANICS section 2 step 3), so damage cannot change. Against a Crisis minion
  (stage 1401101, Désintégration carrying it) the same support adds +6% to an Ultimate.

## 2026-12-01 (4): Sheet image export (user's request)

- The Sheet page has the image toolbar (download / copy / share, filename sheet.png, share title "<name>'s Kioku Sheet").
  The DOM-to-image export (html-to-image) can't do this table: with every Kioku it is ~6,600 nodes and ~8,800 px wide;
  it inlines all ~350 computed properties per node (Chrome gives no cssText) and the browser then took minutes to paint
  the 24 MB SVG (even limited to 60 properties). So the sheet draws its own image: utils/sheetCanvas.drawSheetImage
  (title, sort, portraits with obtain borders, sections, rows, numbers and coloured chips with their icons), exposed as
  KiokuSheet.renderImage() and passed as ImageActionsToolbar `canvas`.
- ImageActionsToolbar: `canvas` may now be async (a Promise) and Download uses it too (before only copy / share did).
- utils/image safeSettings: the pixel ratio is lowered for elements wider than 8,000 px so the canvas stays within
  16,000 px (before only the height was clamped; a wider export never finished). The sheet canvas does the same.
- Checked in headless Chrome: full sheet (84 Kioku) downloads in 3.8 s as 16000 x 2784 WebP; the grid's download still
  works (5.5 s). vue-tsc 220 (unchanged).

## 2026-12-01 (3): site-wide styles moved to style.css (user's request)

- Inventory of every <style> block (66 .vue files): 37 selectors duplicated across pages went global in src/style.css
  ("Shared page building blocks"), the exact page copies were removed (28 files, about -1100 / +300 lines). Variants
  stay local; where a global rule would add a property to a variant it is reset there; modifiers stay local where the
  page keeps its own base rule. Obtain borders: .limited-border joined free / event (border 2px var(--obtain-color)
  !important, 1px on .gain-char-icon); the per-page limited rules are gone (Kioku Sheet included).
- Verified in headless Chrome: screenshots of all 27 routes at 1280 / 420 px against two baselines (noise masked) and
  computed styles of every element on every route before / after. Remaining differences, intended: .btn buttons that
  had no rule before (Profile "Show graph", RngControls "New seed" in the PvE / PvP / Single simulators) now look like
  every other .btn. Fixed on the way: Profile's .profile-page 960px -> 1100px (what it always showed), TeamSetup's
  .btn-active background, PvE / PvP .btn-accent, Tier List Maker's empty state text-align.
- Not moved (differ per page or would restyle components that use the class without a rule): .card layout, .field,
  .toolbar, .default-border, .section-title, .hint, .link-btn, .progress-bar/-text, .chip.disabled, the share card
  family (.share-*), the roster role headers. Candidates for shared components rather than global CSS.
- Analysis scripts: scripts/sim/tmp/css_inv.py / css_plan.py / css_apply.py / css_restore_mods.py. vue-tsc 220.
- Note: scripts/sim/tmp/ is tracked in git (committed earlier); it holds scratch probes and should probably be ignored.

## 2026-12-01 (2): Sheet page, every Kioku's (de)buff numbers side by side (user's request)

- /kioku-sheet "Sheet", after Bars, same component and filters (KiokuGridPage view "sheet", columns = the filtered
  `allChars` by role chip order, element, rarity, name). Table in components/KiokuSheet.vue, data in models/KiokuSheet.ts.
- Rows = kinds of (de)buff (effectText.effectName + unit), in three sections: on allies (friendly type, range != self),
  on enemies (opponent type, not on the user), on self. From master data only: kitArchetypeRows(d, 5, true) (all
  ascensions + EX crystalis, follow-ups / switch / step-up followed; rows now carry their `detail`). Max skill level.
- Cell: main number = what anyone gets from A0 (rows of one source and limit are tiers -> highest; sources add up;
  *_ACCUM_* at max stacks value2). Extras: element / role / ailment limited (KitLimits.effectLimits), own-HP condition
  (heart), ascension (A1-A5), as coloured chips with icons; tooltip lists every source row. Percent = tenths (as
  effectValue, plus HASTE / SLOW / CT[RD]_FIXED); flat rows marked "(flat)". Left out: damage, DoT damage, heals,
  removals, counters / zone stacks. Conditions are not checked.
- Click an effect to sort the columns by it (main number, then total), click Kioku to select them, "Only selected" shows
  just those; section toggles. Settings: sheetHiddenSections, sheetSelected, sheetOnlySelected, sheetSortRow.
- effectText names added (also on the PvE page): HASTE "Action advance", SLOW "Action delay", GAIN_EP_RATIO, GAIN_SP_FIXED,
  DWN_AIM_GIV_DMG_RATIO, UP_GIV_VORTEX_DMG_RATIO, UP_RCV_CTD_RATIO. 60 rows over every Kioku. Checked in headless Chrome
  (84 columns with the default filters, sort / select / only selected work, sticky header and label column).
  vue-tsc 220 (unchanged).

## 2026-12-01: Bars page split from the Kioku Grid; grid overflow (user's request)

- The bench charts moved to their own page "Bars" (/kioku-bars, next to Kioku Grid in the menu). Same component
  (KiokuGridPage, prop `view` via router props): every filter is a useSetting key, so both pages share them. The grid
  page no longer runs the bench (showBenchCharts = view === "bars"; the old "Show damage simulation charts" setting
  gridShowBenchCharts is unused) and links to Bars. Bars has "Hide explanation" (setting barsHideExplanation, default off).
- Grid overflow: .grid-scroll spans the browser width (inline width / margin-left from documentElement.clientWidth,
  ResizeObserver), the table is centred by margin auto and scrolls right when wider: its left edge never goes past the
  browser's left edge (before: flex centring + overflow visible cut off the left side on narrow screens).
- Checked in headless Chrome: 900px wide -> table at x 0, scrolls 1624/900, no page-level sideways scroll; 1900px ->
  centred; Bars renders both charts, the toggle hides all 17 explanation paragraphs. vue-tsc 220 (unchanged).

## 2026-11-30 (5): buff chart dealers keep Lux's own stats in every role (user's report + choice)

- Helpers on Parade's Attacker bar sat under her plain bar (AoE Max Burst A5: +139.0 vs +150.4). A role identity gave
  the Lux dealer that role's average 5 star HP/ATK/DEF (benchKioku, v15), so a role bar changed the dealer as well as
  the effects it tests. Her ADDITIONAL_DAMAGE (one extra hit at 40% of HER ATK, AdditionalDamageUnitState: damagePower
  = v1/10, user unit's stats) was x1.175 on the Breaker-stat dealer but x1.122 on the stronger Attacker-stat one (hits
  grow ~ATK^2 through GetDefenseCorrectedDamage, 0.12 x (10+ATK)/(10+DEF), cap 2); every other buff of hers multiplied
  the same. At 10% HP her Attacker-only Unique Buff does no damage (its +50% additional DMG needs HP >= 80%).
- Now (user's choice): LuxBenchCharts.dealer passes roleStats false: every buff chart dealer has Lux's own stats, the
  identity only decides who receives what (and the element bars still hit in that element). How hard each role hits
  stays in the damage dealer chart (roleReference keeps the average Attacker stats). The plain dealer changes too (it
  had Breaker stats as the neutral role).
- Helpers on Parade AoE (5 enemies), A5, Fast, Max Burst: plain +152.6, Attacker +152.6 (folded), Attacker 100% HP
  +201.1 (= exactly her Attacker-only additional DMG); Average Damage: plain +260.3, Attacker +326.7 (her Ultimate chain
  buffs for Attackers, no HP condition). Tooltip line "Dealer has X stats." removed, chart texts updated, HP_TEXT added
  to all three charts. Still LUX_BENCH_VERSION 32 (not shipped yet). Fixtures 16/16, vue-tsc 220 (unchanged).

## 2026-11-30 (4): Kioku Grid at 10% ally HP, 100% HP bars, HP Requirement archetype (user's request)

- Every bench run has every ally at 10% HP (BENCH_HP_PERCENT, KitLimits) with own-HP conditions evaluated (user's
  rule: 10% and 100% are the two extremes, so every "HP below X" requirement is in the plain bars and every "HP X or
  higher" one in the 100% HP bars; first written with 50%, which missed "HP below 50%").
  Own-HP condition = HP ratio (CompareContent 2) on Self / Actor (BattleConditionParser.hpConditionUsed);
  "target's HP" (MainTarget / EachTarget) is not one (the enemy in damage effects; dummies are at full HP).
  - Max Burst: new MaxDmgOptions.allyHpPercent (EngineMaxDamage): every ally's HP set (dealerHpPercent still wins for
    the dealer) and the Self / Actor HP conditions kept for every caster's start conditions and every active one
    (hpKept). Before, the bench cleared them all (= met, both "HP >= 80%" and "HP < 50%" at once).
  - Average Damage / break runs: SimOptions.allyHp, set at setup (before battle-start passives) and before every action
    like the SP refill [BENCH]: heals, HP costs and max HP changes don't move it.
  - The dealer / reference Lux's average 5 star Attacker self buffs are filtered by hpConditionsMet at the run's HP
    (averageAttackerSelfBuffs `hp`): every baseline changes a little (Infinite Cheers' Vortex bar 277.8 -> 279.3).
- Kits with own-HP conditions (kitHasHpCondition, 31 today) get every identity again at 100% HP (BenchIdentity.hp,
  identity token `/h100`, all three charts). Helpers on Parade A5, 1 enemy, Fast, buff chart, at 50% (first version): plain Max
  Burst +150.4 / avg +224.7, Attacker dealer +139.0 / +269.1; 100% Attacker +170.9 / +565.0 (= the old shipped full-HP numbers,
  identical to 3 decimals). Break chart 48.3 -> 58.0 at 100%.
- Kioku Grid: an HP bar shows a heart over "100%" under the icon, the plain bars show nothing (labelHp; user's
  choice, unlike labelMaxBreaks); the max break number now has the small Over Break archetype icon over it. HP bars equal (< 1) to the
  same bar at 10% are folded. Tooltip lists the effects gained / lost at 100% (KitLimits.kitHpEffects).
- Archetype `hp` "HP Requirement" (KiokuArchetypes: rows now carry their condition sets): the same 31 kits.
  public/archetypes/hp.png is a placeholder heart; the user picks the real icon.
- LUX_BENCH_VERSION 32: the user reruns the whole precalc. Fixtures 16/16, vue-tsc 220 (unchanged), no src/engine change.

## 2026-11-30 (3): Kioku Grid 100-turn runs hit the round limit (user's report: Limiti Esterni A0 above A1-A5)

- Average Damage plays on past the run to the dealer's next turn (perAv: damage x av / nextTurn). The bench battles are
  quests, and QuestJudgeResultReferee.get_RoundLimit is 100 (0xCB2D20): the Slow run (10,000 AV) reaches it, the battle
  is lost (CheckBattleFinishBeforeAct 0x1516310) before the dealer's next turn, nextTurn stays 0 and the run is NOT
  scaled (scale 1 instead of ~0.995). Whether that happens depends on the exact timing, so a faster kit could rank
  lower: Limiti Esterni A0 (no SPD from ascensions) beat A1-A5 by ~0.5% at 5 enemies although A1's raw damage is higher.
- Fix (bench only, `EngineBench.benchBattle` onSetup): `judgeResultReferee.get_RoundLimit = () => 0` per battle, as Max
  Damage's raid battles pass noRoundLimit. Limiti Esterni buff chart, 5 enemies, Slow, plain: A0 26.127 -> 25.482,
  A1-A3 25.69, A4-A5 25.981 (unchanged). Fast/Medium runs never reach round 100: unchanged. Fixtures 16/16, vue-tsc 220.
- Shipped file: every character's Slow entries to redo (user runs it): `npx tsx scripts/sim/benchPrecalc.ts --turns 100 --force`
  BROWSER_CACHE_REV 7.

## 2026-11-30 (2): vortex rule gap + Vortex bars on the Kioku Grid (user's report: Infinite Cheers' bar "extremely high")

- Infinite Cheers (130% vortex on her Battle Skill, its Switch Skill 7013 and three follow-ups, none on her Ultimate)
  popped TWO vortexes in another member's Ultimate: `vortexOffByDefault` only turned off "the other of Battle Skill /
  Ultimate". Now (user's rule): of a user's vortexes the strongest (value1) is the "Ultimate vortex" (counts when they
  are another member), the weakest the "Battle Skill vortex" (counts when they are the dealer); ties prefer the real
  Ultimate's / Battle Skill's. Exactly one counts, every other is `defaultOff` (the PvE page toggle turns it on).
  Melodia Appassionata (Ultimate 160%, Battle Skill 100%) is unchanged. Only these two kits give vortex (scan).
- Vortex is an ailment bar now (user's rule): giving VORTEX_ATK limits a kit to VORTEX (`KitLimits.GIVEN_LIMITING_AILMENTS`,
  with WEAKNESS), so plain bars run with the dummies immune to vortex and the Vortex bar without the immunity.
- `EngineBench.keepAilment`: the bench's kept vortex (every dummy carries the bar's ailment) never pops
  (RemainAttackCount int max). A popping dummy vortex was fake ongoing damage every 8 hits and set off the team's
  "on ongoing DMG" reactions (Infinite Cheers' Vortex Average Damage bar +106% instead of +157%).
- Infinite Cheers A5, 1 enemy, Fast. Buff chart: Max Burst +440% -> plain +115.5% / Vortex +277.8% (Aqua dealer
  +265% / +509%); Average Damage +157% -> plain +51.5% / Vortex +156.9%. Damage dealer chart: Max Burst +457% -> plain
  +174% / Vortex +316%; Average Damage +497% -> plain -12.8% / Vortex +497.1%. Melodia: buff chart Max Burst Vortex
  184.8% -> 185.5%, everything else identical.
- BROWSER_CACHE_REV 6. Shipped file still to redo for the two kits (user runs it): `npx tsx scripts/sim/benchPrecalc.ts --turns 5,15,100 --only "Infinite Cheers,Melodia Appassionata" --force`.
  Fixtures 16/16, vue-tsc 220 errors (none in the changed files), no src/engine change. Probes in scripts/sim/tmp/.

## 2026-11-30: data drop (client still 3.25.0; scheduled run, on main)
- unpack_version.sh: SAME 3.25.0. The github-actions bot synced base_data (a83442b7, e84832b9); main fast-forwarded to
  origin/main. `verdiff mst a83442b7^ HEAD`: Limiti Esterni (Kazumi, new character, flame Breaker), Evergreen Bloom
  (Kaede, forest Breaker, second Element Drive kit: Forest Drive +15/30/50), Helpers on Parade (Nagisa, forest Buffer),
  Infinite Cheers (Rena, aqua Debuffer); Crisis season 9 (Needle Witch), Link Raid 34, Score Attack 32, Hyades
  Daybreak Part I (43 stages), Kazumi Magica Part I + Fairy Christmas events. Balance: crys Noontide in a Sunken City
  (passive 5087) UP_ELEMENT_DMG_RATE_RATIO element 0 -> 2 (aqua only, as described).
- Engine: nothing to port. The "MISSING" effect types / conditions in the verdiff list are src/models coverage only;
  all are in src/engine (factory entries, CompareContent cases). engineSweep over all 151 new stages (900 + 540 runs)
  and WITH the 4 kioku (713 runs): no exceptions.
- Wiki (ma-ex-data, uncommitted for the user): generator_kioku_pages.py break-gauge text. Generic Element Drive
  (_drive_break_text: the kioku's own DRIVE_UP_BREAK_POINT_DMG_FIXED rows, value1 = Drive level, value2 = depletion)
  -> skill 1355 "Increases break gauge depletion (Lvl. 1: 15, Lvl. 2: 30, Lvl. 3: 50) from ..."; generic one-row-per-
  exact-count scaling (_linear_break_scaling: conditions `== k`, value k * step) -> passive 15084 "(Effect scales with
  Magic; 1 per Magic; max 10)". Both "Could not edit break guage" errors gone; the other 618 kit sections unchanged.
  wikicheck: only the known DRIVE_UP_BREAK_POINT_DMG_FIXED false positive.
- Checks: engine tsc 0, checkFixturesEngine 16/16, checkEngine321 + checkEngine324 pass, checkWavePhases 0 bad,
  app type-check 220 errors (223 at 3.25.0; the user's commits since removed 3; this commit is docs only).
- Newsletter: docs/versions/3.25.0/newsletter-2026-11-30.html. No Discord notes (code unchanged).

## 2026-11-27 (2): game 3.25.0 (scheduled run, on main)
- Steam client 3.25.0 (files 2026-11-27 14:36 UTC, GameAssembly PE build 2026-11-20). GameAssembly CODE CHANGED, battle
  logic identical: `verdiff funcs` ReDriveBattleCore 2225 identical, 3377 moved only, 12 changed, 90/91 added/removed
  (generic renames only); `decdiff --ignore-offsets --loose` on the 12: 11 same, MultiRaidGameDirector.<>c.cctor differs
  only in a global's address. No battle type, field, enum or factory change (dump_parse both dumps; only attribute order).
- src/engine: 4,198 @rva tags moved (`ledger.py --apply-moves`, 521 files), `GAME_VER` 3.25.0. Bundle rebuilt in the
  cloud container.
- unpack_version.sh: baselib.dll ships without Crackproof since 3.25.0 (Senbei: "not a Crackproof-protected file",
  exit 1, aborted the script); the plain file is now kept as baselib.unpack.dll. The watcher only needs GameAssembly.
- Client (outside battle): scratch-card event, shop renewal (tabs, subscriptions), Kioku ticket exchange (backgrounds,
  BGM, models), wish-list bonus Kioku pick, rebuilt sort/filter, Kazumi Magica story unlocks, Step-Up button UI.
- Master data: no download after the patch yet (base_data last synced 2026-11-25; ma-ex-data's 27 Nov run was before
  the patch). wikicheck: only the known DRIVE_UP_BREAK_POINT_DMG_FIXED false positive.
- Checks: engine tsc 0, checkFixturesEngine 16/16, checkEngine321 + checkEngine324 pass, engineSweep 90/90 runs
  without exceptions, app type-check 223 = baseline set. (checkMechanics.ts / smokeNew.ts no longer exist.)
- Newsletter + Discord notes: docs/versions/3.25.0/.

## 2026-11-27: Link Raid quest buff + EX bonus scope (bug report; Codex at b5979e57)
- `models/PvE.questCampaign` matched QuestBuffMst on `QuestStageMst.difficulty`, which is 1 on every Link Raid (and
  Crisis) stage, so Lvl. 13-20 and EX got the Lvl. 1-12 buff (DMG dealt +100%, break gauge depletion +50%). It now uses
  `MultiRaidStageMst.difficulty` (`SoloRaidStageMst.difficulty` for Crisis, [UNCERTAIN], no category 14 rows yet).
- `multiRaidInfo` gave the EX character bonus (1900) on every level of the run. It now is on the EX stage only
  (`isEx`: difficulty == `multiRaidConfig.exModeDifficulty` 21; client `MultiRaidConfigModel.ExStageDifficulty`, the EX
  Bonus button of `MultiRaidBattleReadyPopupBase` only on `isExStage`). Fixes EngineBattle.stagePassives, Max Damage
  stageEffectsOf and the StageEnemySelector buff list at once.
- All 222 Link Raid stages checked: buff exactly on Lvl. 1-12, EX bonus exactly on the EX stages.
- Full Link Raid battles (fixture teams, 10 seeds, max / avg boss damage): Lvl. 12 unchanged; Ferris Wheel Lvl. 13
  144,209 / 139,638 -> 78,461 / 75,446; Lvl. 20 (kyubey team, had the EX bonus too) 184,287 / 160,920 -> 77,553 /
  70,202; EX 17,090 / 15,808 -> 9,322 / 8,622.
- Checks: engine tsc 0, checkFixturesEngine 16/16, checkEngine324 pass, app type-check 223 = baseline. src/engine
  unchanged. Bench precalc not affected (no stage).

## 2026-11-18 (2): ailment toggles in the PvE Simulator's Max Damage (user's request: "the ailment missed")
- Buffs & Debuffs gets a row "Ailments on the enemies": one chip per ailment the team inflicts that can land on the
  wave. Off = `MaxDmgOptions.ailmentsOff` (state types): every effect of that type is off (offOf), the dealer's own skill
  rows of that type are dropped (runOnce), and it leaves enemyStates, so every effect / damage row with a condition on
  it fails. Cards say why ("Needs Curse on the enemies, which is turned off above"). Reset, saved setups
  (`PvESetup.ailmentsOff`) and "Got less in game?" (candidate "<ailment> missed", `VariantChange.ailmentsOff`, Apply)
  know it. PvE page only (the Highest Dmg Calc has no per-team effect list).
- Unique debuffs / buffs whose text is a "when <ailment>" effect (Bebe-O'-Lantern's Candyholic 12091003, "When cursed,
  DEF -15% ..."): the card shows off with the ailment off (user's call). Numbers unchanged: the effect lives in her
  ability rows 150381004 / 150381005 (active condition 2122 Candyholic + CURSE), which go off; the unique state stays
  given because "while a Candyholic enemy is present" effects (150381002) don't need Curse. Text match on the
  description (`AILMENT_WORD`). Clicking any card that is off because of an ailment puts the ailment back.
- Probe `scripts/sim/probeAilmentsOff.ts` (104113, Bebe-O'-Lantern + All Souls' Repose + Assault Paranoia): Ultimate
  906,962 -> 843,230 with Curse off, 24 -> 16 effects counted.
- Checks: app type-check 223 = baseline.

## 2026-11-18: enemy buff settings shared between the pages and persistent (user's request)
- `useStageEnemies.enemyBuffs` is now the setting `enemyBuffSettings` (settingsStore: kept across reloads), shared by
  the PvE Simulator and the Highest Dmg Calc: set the stage's enemy buffs on either page and the other one (and its
  search) uses them. Keyed per appearance id, so another enemy shows its own (default unless set) and coming back
  shows the old ones. Reset in the panel clears the field's enemies only.
- PvE Simulator with a saved team loaded: its own copy (`setBuffsLocal`, initialized from the team's saved setup,
  switched with a sync watcher on `saved.currentTeam` id before the saved-team watchers compare), so loading / editing
  a saved team never changes the shared settings. A new (unsaved) team uses the shared ones.
- components/EnemyBuffs.vue redone (user's request): always shown (no collapsible), centred title / hint, one column
  per enemy in its position's column (as EnemyCards), one card per buff in the Buffs & Debuffs card style (amber;
  click = on / off, ON/OFF pill, start stacks / "Active at start" in the foot). EnemySelfBuff.trigger is now just the
  timing words, `triggerConditional` says whether it needs its start conditions.
- Then: collapsible again (chevron on the title), expanded by default, the state kept in the setting
  `enemyBuffsCollapsed` (both pages); a single enemy spans the full width with its cards side by side.
- Checks: app type-check 223 = baseline. Not checked in a browser (no dev server reachable).

## 2026-11-19: Kioku Grid max break bars, two archetypes (user's request)
- Relative buff strength: kits with Over Break (KitLimits.kitHasOverBreak, today only Overdrive Impulse) are also tested
  against dummies with a max break of 300 / 700 / 900% (BENCH_MAX_BREAKS; BenchIdentity.maxBreak, EngineBench break
  tables per rate with initial = max, so the dummy sits at its cap). Over Break adds a fixed bonus on top of that cap,
  so it weighs more on a low cap. The bar shows the rate as a number under the icon (GainRow.breakLabel; "500" on the
  matching usual bar). A max break bar equal (< 1) to the same bar at 500% is folded. Precalc identity token `/b300`.
  Probe (1 enemy, 5 turns, A5): Void Breaker Max Burst 92.5 / 73.2 / 65.0 / 60.4%, avg 36.6 / 35.2 / 34.5 / 34.2%.
- Average Damage plays the battle once per identity for all four rates (LuxBenchCharts.simBreaks, baselines too):
  the battle runs at 500% and trackBrokenHits rescales every hit the dealer lands on a broken dummy by
  (rate' + Over Break) / (500 + Over Break) (the broken rate is the first factor of GetAttackDamageResult /
  GetSlipDamageValue, everything after is linear up to the Ceiling). Only when the team plays the same at every rate
  (breakRateSafe: no condition on the broken rate 21/206/207, none on a damage amount above 1 (101/102/304/305), no
  vortex); otherwise one battle per rate. Checked against separate battles (Void Breaker / Flame Attacker Lux, with and
  without Overdrive Impulse, 1/3/5 enemies, 5 turns): within 0.001% (the Ceiling).
- Overdrive Impulse's support entries were removed from public/bench-precalc.json (BROWSER_CACHE_REV 5): the user
  reruns the precalc herself.
- Archetypes: `overbreak` (OVER_BREAK_DAMAGE_RECEIVE_RATE_DRIVE) and `bgd_up` (UP_RCV_BREAK_POINT_DMG_RATIO on enemies,
  or (CPN_)UP_GIV_BREAK_POINT_DMG_* with range > 0; self rows, range -1, don't count). bgd_up today: Atomo Arrabbiato,
  La Danse Macabre, Melodia Appassionata, Thoughtless.

## 2026-11-16 (2): enemy buff settings on the PvE Simulator + Highest Dmg Calc (user's request)
- Why: Score Attack 31 (Lunar Excavator Witch, passive 7090005) gains DEF +2% / SPD +1.5% per stack (max 99) each time
  it is hit while not broken; Max Damage counted 0 stacks.
- `battle/EngineEnemyBuffs.ts` (app side): `enemySelfBuffs(appearance)` = every state the enemy gives itself (range -1,
  UNIT_STATE_TYPES, COMBO hidden: not a buff to players) from its passive and every skill it can reach (`models/PvE.enemyReachableSkillIds`). Per buff:
  on/off and start stacks (accum: 0..value2; others: "active at start"). Battle-start passive states are on/off only.
  Removable = skill-given IBuff ([CONFIRMED 3.24] RemoveAllBuffAbilityEffect.IsRemovable 0x1949EF0: origin
  ActiveSkill + IBuff); passive states are never removable.
- `hookEnemyBuffs(director, settings)` is installed on the BattleUnitBundle before SetupBattleStage (EngineBattle.
  createDirector `enemyBuffs`), used by both battles and Max Damage (buildBattle): every enemy that joins (start,
  waves, summons, form changes) gets an AddUnitState filter that refuses its own states of the turned-off detail ids,
  and its start stacks once it has its director (SetActiveConditionCheckDataBundle), cloned from its own effect object
  and blended like in battle [APPROXIMATION: start conditions / probability / buff strength not applied].
- Settings: `useStageEnemies.enemyBuffs` (appearance id -> key -> {on, stacks}, only non-default kept),
  `MaxDmgOptions.enemyBuffs`, `TeamScoreStage.enemyBuffs` (Best SA Team), `EngineBattleOptions.enemyBuffs` (all
  waves), saved PvE setups (`PvESetup.enemyBuffs`). UI `components/EnemyBuffs.vue`, under the enemy cards, collapsed.
- Probe `scripts/sim/probeEnemyBuffs.ts` (983550, Light of Reckoning + Summer Spike / Cuddleboom / La Danse, broken,
  Ultimate crit): default 8.86M, DEF 10 stacks 7.39M, 50 -> 4.45M, 99 (and 500, capped) -> 2.99M; not broken
  0.59M, with "DMG taken -80% while break bonus < 300%" off 2.95M. Battle seed 1: 6 stacks after 6 actions; off -> none;
  20 at start -> 26.
- "Got less in game?" (PvESimulatorPage diagCandidates): no longer suggests effects that can't be missing in battle
  (`alwaysOn`, user's rule): a passive of the dealer itself or of the stage mode, battle-start timing only, permanent,
  no start / active condition (e.g. Towering Offense). Other members' abilities and anything conditional stay.
- "Open team in PvE Simulator" (Highest Dmg Calc, components/TeamRow) handed over only the stage id: the PvE page
  opened on wave 1 / phase 1 with default target / broken / rate / alive and no enemy buffs, so its Max Damage differed.
  Now the run's selection (StageEnemySelector `selection.pveSetup`, a PvESetup stage part) goes through the setting
  `pvePendingStage`; the PvE page applies it once on mount (`openPendingStage` -> `applyStageSetup`, shared with saved
  setups; same stage, < 1 min old). Probe `scripts/sim/probeEnemyBuffsScore.ts`: EngineTeamScore and the PvE page's
  Max Damage give the same Ultimate crit on 983550 with and without DEF 30 stacks (8,862,233 / 5,552,786).
  Not carried: the calc's "Attacker HP when using ultimate" (the PvE page has no such input).
- Highest Dmg Calc vs PvE Simulator, same team (user's report: 34.8M vs 31.4M on 983550): the calc gave every enemy a
  generic state of every ailment that can land on the stage (giveAilmentStates, with its own effect), so Weakness
  (ATK / DEF -10%) counted with nobody inflicting it, or twice next to the team's own (Sacred Gift). User's rule:
  **only what the team can actually apply**. New `MaxDmgOptions.landableAilments` (EngineTeamScore, both paths, and
  the PvE page): enemyStates = the landable ailments some not-turned-off enemy-side team effect inflicts (for the
  ailment conditions), and no generic ailment state is given (Ctx.ailmentGive = []). Kioku Grid / Max Burst bench keep
  `enemyStates` as before. Probe `scripts/sim/probeCalcVsPve.ts` (bench team Light of Reckoning + Sacred Gift / Yuletide
  Gift / La Danse Macabre / Hollow Woman): calc 10,801,210 -> 9,733,055 = PvE page.
- Checks: checkFixturesEngine 16/16, app type-check 223 = baseline (none in changed files). No src/engine change.

## 2026-11-15 (2): bench precalc speed (user's request)
- `scripts/sim/benchPrecalc.ts`: one shared work queue (children read items on stdin) instead of fixed round-robin
  shards, in battle-length order (all Fast, then Medium, then Slow), a save as soon as a config finishes, and an ETA
  from per-config ms per item divided by the worker count (the old one divided wall time by one finished item).
- [BENCH] Average Damage / break runs rolled 10 seeds for every team, Lux's baselines included: GameDirectorBase.
  InitializeBattle (0x14DA2D0) picks the player's selected ally and the enemies' targets at random, and that roll made
  `report.random` true. Now (app side, `EngineBench.benchBattle`): the bench player selects the dealer as the ally
  target (`selectedAlly`, like it taps the middle dummy), and the enemies' random targets count only when something
  reads them (`watchSetupTargets`; CheckTargetUnit's is-it-still-active check doesn't count while every unit is
  active). Kits that roll crits or have proc chances still take 10 seeds. Bench battles also skip the per-action unit
  snapshots (`EngineBattleOptions.unitSnapshots: false`, ~11% of a run). Checked: 54 precalc entries (all three charts,
  1/3/5 enemies, 5t and 15t, A0 and A5) identical to the v31 file, so LUX_BENCH_VERSION stays 31; most characters
  2-5x faster, crit-reacting ones (20 of 119) unchanged.

## 2026-11-16: Over Break at its cap in Max Damage / Max Burst (user's request)
- User's report: Best SA Team (La Danse Macabre required, A5 max) on Stellar Photo Op Hunt Score Attack gave the
  Sacred Gift team 54M and the Lilly Candy team 50M. Cause: Max Damage left Element Drive / Over Break out, because
  `UNIT_STATE_TYPES` (StateAddFilter.ts, Max Damage's list of factory state types) was never updated for 3.24.0.
- User's rule: whenever the team gives an Over Break effect (any OVER_BREAK_DAMAGE_RECEIVE_RATE_DRIVE kit, now and in
  the future), count it **at its cap** (the Void Ultimates that build it are assumed to have landed first).
- `UNIT_STATE_TYPES` += UNIQUE_ELEMENT_DRIVE, OVER_BREAK_DAMAGE_RECEIVE_RATE_DRIVE, DRIVE_UP_BREAK_POINT_DMG_FIXED/_RATIO
  (now matches UnitStateFactory except STEP_UP_SKILL, which is still missing and was left alone: adding it may change
  other kits' Max Damage, to decide with the user; UNIQUE_ELEMENT_BREAK kept).
- `EngineMaxDamage.overBreakAtCap` (after giveEffects, before the skill is launched): on every enemy that holds an
  active Over Break state, is broken at its break-bonus cap and holds an Element Drive from the same giver (the game's
  conditions; UnitCondition.Refresh clears the bonus without an active Drive), open the cap (v1/10) and fill the
  bonus to it. The bonus applies to every hit on the enemy (no attacker check in GetAppliedDamageOfBreakSituation),
  so a non-Void attacker in a Lilly team gains too, as in battle. Drive level not raised [APPROXIMATION].
- Probe, stage 983550 (difficulty 50, break cap 300% -> 400%), attacker Light of Reckoning with Scorchin' Summer Spike /
  Carnival Cuddleboom / La Danse Macabre: + Sacred Gift 12.50M (unchanged), + Overdrive Impulse 11.35M -> 15.13M.
  Only passive 15082 (Overdrive Impulse) has the effect in today's data.
- bench-precalc.json: Overdrive Impulse's Fast / Medium entries were redone with the fix; her Slow entries are missing
  (the page simulates them) - **the user reruns** `npx tsx scripts/sim/benchPrecalc.ts --all --only "Overdrive Impulse"`.
  No LUX_BENCH_VERSION bump (no other character changes). User: never run the bench precalc yourself (too slow).
- Checks: checkFixturesEngine 16/16, app type-check 223 = baseline (none in changed files). No src/engine change.
- Effect list (PvESimulatorPage effectStatus): a state restricted to some skill types (active condition ActorSkillType,
  e.g. Overdrive Impulse's ascension 2 "battle skill DMG +30%", set 6) was shown as on the dealer even when the reported
  column is another one (`reach` is filled with every skill type allowed). Now N/A "Only for Battle Skill: not counted
  in Ultimate". The damage itself was already right (runOnce gives such states only to their columns): probe, Light of
  Reckoning + Overdrive Impulse / La Danse Macabre / Aqua Tempest / Nine Phases on 983550: Ultimate 5,389,066 with and
  without it, Battle Skill 2,478,561 vs 2,013,831.

## 2026-11-15: Kioku Grid extra-bar tooltips, Over Break audit (user's request)
- Clicking a striped (extra) bar now also lists the character's effects that reach that bar's dealer but not the plain
  bar's (element and role both met, ailment on the enemies), marks those Max Burst doesn't apply ("battles only"),
  gives the difference to the plain bar, and for role bars on the support chart that the Lux dealer has that role's
  average stats. New `src/models/KitLimits.ts` (no engine import) holds the
  per-effect limits; `LuxBench.kitRestrictions` / `neutral` now call it (bench results unchanged, checked with
  benchOne on Overdrive Impulse).
- Found: Lilly Candy's Breaker bar (+2.1 Max Burst points) came from no Breaker effect of hers: the Breaker Lux dealer
  had no The Universe's Edge passive (Attackers only), so the same buffs weighed more (probe: leave out each effect,
  MaxDamage `excluded`). User's choice: the bench support now gives its stats only, never its passive, for every unit
  (`LuxBench.supportStatsOnly`, damage gear only; the break chart keeps Cherry Blizzard's SPD). LUX_BENCH_VERSION 31:
  **public/bench-precalc.json must be regenerated** (`npx tsx scripts/sim/benchPrecalc.ts`). Lilly after: plain and
  Breaker 40.4% Max Burst (no Breaker extra bar any more), Void Breaker 44.3% / 35.2% avg (Drive + Over Break).
- Over Break (ApplyOverBreakAddition, AddOverBreakBonus, GetAppliedDamageOfBreakSituation) re-read against the
  3.24.0 decompile: matches. Average Damage reaches the cap (+100 on the broken rate) for a Void Breaker dealer with
  Lilly. **Max Burst leaves Element Drive / Over Break out** (not unit states in collectTeamEffects): open question
  whether Max Burst should count Over Break at its cap.
 (scheduled version check, on main)
- SAME 3.24.0 (no client update). ma-ex-data's download (12:15 local) had the 16 Nov content: Overdrive Impulse
  (Lilly Candy, new character 1155, 5* Void Breaker, first Element Drive kit: Void Drive pattern 30001, Poppin' Candy 36,
  Web Clusters), Stellar Photo Op Hunt (story event 89, groups 1115/1116, Score Attack 31 Lunar Excavator Witch),
  Sorana story ch. 2 (group 66301), Mirror Layers 121-125, Link Raid Ferris Wheel EX, Multi Raid 33.
- base_data: the github-actions bot synced it (ec7501f3, 7410ded0). My own organize_data.py sync was identical
  (bot adds kioku_data.json + images) and was dropped; main was rebuilt on origin/main. Existing rows unchanged
  except SkillDetail 108400301/108500301, two enemy ATK UP rows.
- New conditions 104/14/115 are all evaluated by src/engine; the static src/models parser lacked 115
  (AddRemovableBuffCount) and printed "Unknown CompareContent": f1fa8eef adds the enum entry.
- Smoke: engineSweep over all 124 new stages x fixture teams x 2 seeds: 2232/2232 OK; WITH="Overdrive Impulse" on
  15 of them: 270/270 OK. The first try's 18 "Sequence contains no elements" came from stage 134151, which does not
  exist (no enemies): not a bug.
- Checks: checkFixturesEngine 16/16, checkEngine324 and checkEngine321 pass, checkWavePhases OK, engine tsc 0,
  app type-check 223 = baseline set (7a553ac0). checkMechanics.ts no longer exists in scripts/sim.
- wikicheck: one VALUE UNITS line, DRIVE_UP_BREAK_POINT_DMG_FIXED value2, a false positive (see PITFALLS); no wiki change.
- Newsletter docs/versions/3.24.0/newsletter-2026-11-14.html, notes data-2026-11-14.md. No Discord client notes
  (code unchanged).

## 2026-11-12: game 3.24.0 (scheduled version check, on main)

- Client 3.24.0 (Steam files 2026-11-12 17:02 UTC, GameAssembly PE 2026-11-06). Code changed: verdiff funcs over
  ReDriveBattleCore 2035 identical / 3309 moved / 154 changed / 207 added / 127 removed; decdiff --loose left 33
  real bodies. New battle mechanic: **Element Drive** (UNIQUE_ELEMENT_DRIVE, replaces UNIQUE_ELEMENT_BREAK),
  **Drive break-gauge bonuses** (DRIVE_UP_BREAK_POINT_DMG_RATIO / _FIXED) and **Over Break**
  (OVER_BREAK_DAMAGE_RECEIVE_RATE_DRIVE). MECHANICS.md section 13 "Element Drive and Over Break".
- src/engine: 4,125 @rva tags + 41 field offsets moved, 4 new state classes + 2 enums + marker interface
  IDontRemoveOnPassiveSkillUserLeaveBattle, UnitStateFactory rebuilt in the game's order (153 entries), ported:
  BreakPoint.Decrease / CalculateProcessedBreakPointDamage / HasDriveBreakPointUp, BattleUnit Over Break members,
  GetAppliedDamageOfBreakSituation, AbilityEffectLauncher.Triggering (Over Break + after-skill level-ups),
  DamageAbilityEffectBase.UniqueStateLvUpProcess (skillMstId), UniqueLvUnitStateBase.IsMaxLv, UnitCondition.Refresh,
  ActExecutor break resets, PassiveSkill / RemoveByUserUnitDeath predicates, notice op_Addition, situation data
  (UI). The rest of the changed bodies are inlining / AI LinkedList refactors with the same behaviour.
  `GAME_VER` = 3.24.0. Engine tsc 0; checkEngine324 (11 checks) + checkEngine321 + checkFixturesEngine 16/16 +
  checkWavePhases pass; engineSweep 40 stages x 2 seeds 720/720 ok; app type-check error set = HEAD (223).
- Master data: nothing new yet (the 12:05 JST ma-ex-data run was still waiting on a full-screen app; base_data
  last synced 2026-11-06). No unit uses the new types yet. src/models/EffectTargetSide.ts got the 4 types.
- Wiki: wiki_helpers._formatValue labels for the 4 types (ma-ex-data, uncommitted for the user); wikicheck OK.
- Docs: docs/versions/3.24.0 (report, newsletter, Discord client notes, idents).

## 2026-11-09: per-enemy "Alive" on the PvE Simulator and Highest Dmg Calc (user's request)

- The two pages share one stage / enemy setup now: `composables/useStageEnemies` (wave, phase, adds, per enemy alive /
  target / broken / rate, weak elements + ailments of the enemies alive, `maxDmgEnemyOpts()`),
  `components/StageWaveRows` (wave / phase rows) and `components/EnemyCards`. StageEnemySelector is those plus the
  derived rows and mode buffs.
- The "Adds" row (2026-11-05) is gone: the adds a wave can summon are always on the field as enemy cards (where the
  game's summon puts them, while there is room), on both pages; untick Alive to leave one out.
- Every enemy card has an "Alive" chip (on by default, kept per appearance id when an add is toggled, reset with the
  field; the last one alive can't be unticked; unticking the target moves it to the wave's main target / the first
  alive). A dead card is greyed out and loses Target / Broken.
- Max Damage (both pages, loadout search and diagnosis on the PvE Simulator) runs on `aliveWave` with the per-enemy
  options remapped; the PvE Simulator clears vortex enemy choices when an enemy dies / comes back (their indexes
  shift). Its saved setups carry `dead` (indexes into the field, adds included). The battle simulator ignores Alive.
- Engine side (app tool, battle/EngineMaxDamage `removeEnemies`, `MaxDmgOptions.removedEnemies`, EngineTeamScore
  `TeamScoreStage.removed`): after the wave / phase / summons are set up, the dead units leave the field through
  BattleUnitBundle.RemoveUnit (0x14A12F0) and the states they gave others are dropped, so they are not hit, not
  targeted and not counted by enemy-count effects (Oracle Ray's "fewer than 5 enemies" hits). [APPROXIMATION] other
  effects of their battle-start passives stay.
- Layout: every per-unit grid on the PvE Simulator (team, effects, enemies, extra enemy rows, Stats for nerds, share
  image) and EnemyCards is "at most 5 columns, at least 170px each" (`repeat(auto-fill, minmax(max(170px,
  (100% - 4 gaps) / 5), 1fr))`); enemies sit in their position's column from 978px (5 x 170 + 4 x 2rem). Before: 200px
  minimum, so 4 columns at the page's width.
- Probe `scripts/sim/.probe-enemy-off.ts` (982250 wave 1, Oracle Ray team: Ultimate on the last enemy 2,480 with 3
  alive -> 2,640 with 1 alive).

## 2026-11-05: Highest Dmg Calc "Adds" toggles (user's request)

- [Redux] Coordinator 4 Score Attack (group 1114, 983301-983351): the boss (Uwasa of the Anonymous AI) summons 2 more
  E-Mails (summonId 1, 2; skill 5003009 at its turn 3 / 6 / ...), so a full field is 5 enemies; the calc only had the 3
  start units.
- `models/PvE.summonCandidates(stage, units)`: summon templates the field's units can bring in (skill set, condition
  action rows, passives, skills reached through *SKILL* / ADDITIONAL_TURN_UNIT_ACT details, summoned units' own
  skills), in SUMMON value order. App side, not game code; whether the AI ever uses the skill is not checked.
- StageEnemySelector "Adds" row: one chip per candidate, **on by default** (reset on stage / wave / phase change), the
  wave chip shows "+ N adds". On = in `selection.wave` (phaseWave(..., summons) puts them where the game's summon does;
  "no room" when the field is full). Per-enemy target / broken / rate survive an add toggle (kept by appearance id).
- `EngineMaxDamage.summonInto`: buildBattle (and phaseFieldAppearanceIds) summons the listed templates not yet on the
  field through `EnemyAppearanceGameDirectorBase.GetSummonedUnitList` (0x14A56C0) right after enterWave, before the
  team's battle-start states are cleared. [APPROXIMATION] the summon skill itself is not run. Every caller that passes a
  wave list with summon templates gets them (PvE Simulator unchanged: its lists have none at phase 1).
- Probe `scripts/sim/.probe-sa-adds.ts` (983351: field 104,101,100,102,103 = positions 1..5; AoE Ultimates +60-80%,
  single-target unchanged), sweep `.probe-adds-sweep.ts` (410 stages with summon templates, 381 waves with adds, 0
  failures). Fixtures 16/16, app type-check 223 (= HEAD, none in changed files). No src/engine change.

## 2026-11-02: Crisis score in the PvE Simulator (user's request)

- Crisis (Solo Raid) score found: server-side (SoloRaid.ScoreInfo), coefficients in CalculationPointPolicyMst policyType 7
  (MECHANICS.md section 11). `models/PvE.crisisScore(difficulty, battleCount, AV, restPermille)`; BattleTimeline gets an
  optional `crisis` prop and shows "Clear now: N pts" next to the AV on every entry (tooltip = the 4 parts).
  RaidCarry.elapsed (app side) adds earlier attempts' AV [UNCERTAIN whether the server sums AV over attempts].
- clearRoundBonus fit [UNCERTAIN]: rate*360 - floor(rate*AV/1000) reproduces both user screenshots (Graffiti Witch Easy,
  1,251,596 at 140.963 AV / 1,251,496 at 179.756 AV, probe scripts/sim/.probe-crisis-av.ts / .probe-crisis-score.ts).
  A slow clear (round 4, ~400 AV) separates it from a -100/round rule (929,926 vs 930,296).
- Score Attack: formula fitted to 4 user result screens (Sayaka r50, Box Witch EX, a rank 50 event SA, Stellar Photo Op
  Hunt r30), see MECHANICS.md. 2026-11-18: round bonus was 90000-5000r on every non-EX rank (only right at x20); now x coef/20
  (replaces the EX x1.25 special case). Whole-number HP % input = the rounded-up display, scored at d-1 (100 stays); fractional = exact ratio.
  models/PvEScore.scoreAttackStageScore fills Difficulty score + multiplier (x20 / x25) from master data on SA stages
  (PvE Simulator, Best Team Finder); the damage divisor ("Score multiplier") stays manual. Probe .probe-sa-score.ts.
- Fixtures 16/16, app type-check 222 (none in changed files). No src/engine change.

## 2026-10-30 (2): stage-mode buffs everywhere; "Highest Dmg Calc" (user's request)

- Found: Max Damage (PvE page panel and the Best SA Team calculator, both `computeMaxDamageEngine`) dropped every
  stage-mode buff: buildBattle clears the allies' passives (kit AND the Link Raid bonus / Solo Raid Vanguard ones) and
  their battle-start states. The PvE battle itself had them. Quest buffs (campaign) and the Link Raid EX character bonus
  were missing everywhere.
- Now: `EngineBattle.stagePassives(setup)` (Link Raid bonus + EX bonus, Solo Raid common/season/party) feeds both
  `createDirector` and Max Damage (`stageEffectsOf`: role / element filter as GetPassiveSkills, then
  `collectTeamEffects(..., { stagePassives })` lists them with source "Stage", `MaxDmgEffect.abilitySource` keeps
  their AbilitySourceType). They count like kit effects: conditions met (Vanguard Activation Phase active, accum at
  max, ladders at the top rung, e.g. 1028 "per enemy defeated, max 50" = ATK +100%: the user can lower it on the PvE
  page; the Highest Dmg Calc has no per-effect toggles). Start conditions on Self element / role are now kept
  (EngineMaxDamage START_HOLDER_CONDITION; only stage passives use them in the data).
- `questCampaign(stageId)` (QuestBuffMst) -> campUpDmg / campUpBreakPointDmg for quest and Link Raid directors; the
  CPN states have no user unit, so buildBattle keeps them. Link Raid Lvl. 1-12 now deal ~+100% DMG.
- Solo Raid party buff: `MaxDmgOptions.partyBuffId` (PvE page's choice), StageEnemySelector chips (setting
  `<prefix>PartyBuff`, `selection.partyBuffId` -> TeamScoreStage). StageEnemySelector lists the stage's buffs.
- Best SA Team page renamed "Highest Dmg Calc" (route name, title, About); picking another stage sets "Average damage
  (LR)" off for Score Attack, on for anything else (only on a change, not on load).
- Probe (Final Fatebloom team, Ult crit total): Link Raid 1211101 488k -> 851k, 1306101 1.10M -> 3.24M (1028 at 50
  kills, 1031, Dark bonus), Solo Raid 1401101 1.10M -> 1.86M (Vanguard), Score Attack 982250 unchanged.
  fixtures 16/16, checkEngine321 pass, engineMultiRaid 120/120, engine tsc 0, app type-check 222 (unchanged).

## 2026-10-30: Kioku Grid damage dealer chart "Break" display (user's request)

- The damage dealer chart's Display toggle has a third option, Break (setting `gridBenchAttackerBreak`), for **every
  character** (Breakers only until 2026-10-31, user's request: `benchUnits` and `benchPrecalc.ts` no longer filter by
  role): the break gauge each removes as the dealer per 100 AV, over the Simulation depth (5 / 15 / 100 turns). An absolute
  value, not compared to Lux; summed over every enemy hit. Same team and play as Average Damage
  (`LuxBenchCharts.attackerBreak`, `simulatedDealerDamage` `measure: "break"`).
- [BENCH] Its dummies (`benchStage(count, immune, gauge = true)`) have a 1e9 break gauge (BreakMst 990000002). Each is
  broken once on purpose (user's request, 2026-10-30 (5)): at the dealer's first decision every dummy's gauge is set to
  1 point, so its first hit breaks them through the game's code and on-break effects trigger once; a broken dummy is
  recovered (ActExecutor.TurnBegin's ResetValue + broken rate 0) before the next action or the next Decrease.
  `trackBreak` counts the processed break value BreakPoint.Decrease hands to DecreaseValue (before the clamp), so the
  breaking hit counts in full. 15 / 100 turns: within 0-5% of the never-breaking numbers (Glittering Hurricane
  143.2 vs 143.3, 152.5 vs 152.4); 5 turns differ more (on-break effects weigh more, an Ultimate can land just
  past the cut: Glittering Hurricane's A4 haste moves the fillers' turns, her 3rd Ultimate fires at ~507).
- Break gear (user's choice, `benchKioku` `gear: "break"`): EX crystalis + Quickstep++ (3006) + Mana Infusion++ (3011),
  portrait Proof of Friends Again (SPD +20%), support Cherry Blizzard for everyone (Breaker target, SPD +20% at battle
  start: the highest unconditional Breaker-support SPD, tied with Absolute Venus / Assault Paranoia / Groundhog Daze /
  Sacred Gift, which also give break +5; the 25% ones are conditional). Tsukasa's own Cherry Ballad supports Debuffers.
  Non-Breakers wear the same gear, but the game drops Cherry Blizzard for them (support target = Breaker,
  `matchSupportToIdentity` / PvPKioku), like The Universe's Edge on non-Attackers in the damage charts. Their hits also
  use the non-Breaker rows of `BreakPoint.GetDecreaseValue` (0x14A2B70; e.g. Battle Skill single 20 vs a Breaker's 45)
  unless the skill row has its own v3/v4.
- SP cost (`BenchRow.sp`, per 100 AV): [BENCH] `trackSp` wraps NormalAttack.Execute (+1), ActiveSkill.Execute (-cost,
  step-ups included) and GainSpFixedAbilityEffect.Triggering (+v1), the only SpReferee.AddSp callers, and counts the
  dealer's requested amounts (before the 0..6 clamp); the action past the run is taken back. "Break per" toggle
  (`gridBenchBreakPerSp`): break per 100 AV or break per SP (least to most efficient; cost < 0.1 = "SP positive",
  `SP_POSITIVE_BELOW`, drawn at the top). On-break SP gains (Tenebrous Arcana A2) never count there: the dummies never break.
- Tenebrous Arcana's bench play now reads her Magic (Basic Attack at 3, else Battle Skill); the old "3 skills, then
  attack" count spent 3 Battle Skills at full Magic after every Ultimate. Her shipped precalc entries were redone
  (support / attacker x 1/3/5 x 5/15/100, A0-A5); BROWSER_CACHE_REV 1 drops browsers' caches without a
  LUX_BENCH_VERSION bump.
- Own bench job / cache setup / precalc chart `"break"` (entry `brk`, precalc entry `[[], [], rows]`); damage numbers
  unchanged, so LUX_BENCH_VERSION stays 30. Not precalculated yet (the user runs `npx tsx scripts/sim/benchPrecalc.ts
  --charts break --turns 5,15,100`; the page simulates it meanwhile). Reference (A5, 1 enemy, 5 turns): Groundhog Daze
  394, Tenebrous Arcana 398, Sacred Gift 255 (Weakness 337), Cherry Blizzard 218.

## 2026-10-29 (3): Best SA Team calculator speed

User report: Best Team Finder very slow with every option on and 15% pruning. Measured on debugging/characters.json,
Aqua, off-element supports allowed (2 attackers, 19 380 rosters each), in-process scorer:
- Before: 188 ms per team score, 40 277 scores (38 760 in Phase A) = ~2 h of single-core work.
- After: ~45 ms per score, 2 610 scores (1 093 in Phase A); the 1 539 result rows are identical to the exhaustive run.

Changes:
- `EngineTeamScore` passes `scoreOnly` + new `MaxDmgOptions.onlyUltimate` (EngineMaxDamage evaluates only the
  SpecialAttack column; no Battle Skill / Basic Attack / Switch Skill / follow-up runs, no blend-group or reach
  battles). runOnce 15.6 -> 3.5 per score; scores identical on a 24-team sample.
- `PvPKioku.addEffect` looks rows up through an index (`detailRows`) instead of scanning all passive details per
  call: a new PvPKioku went from ~150 ms to ~1 ms (each worker builds its own).
- Engine (app-side perf hint, same records same order): `BattleMstModelRepositoryBase.GetModel` honours `indexHint`
  like GetModelList; `QuestJudgeResultReferee.ctor$int_int` and `WaveReferee.Init` hint `questStageMstId`. These two
  scanned the whole QuestEnemyAppearance table in every createDirector (~30% of a score). Bundle content identical
  apart from those lines; fixtures 16/16; engine tsc 0; ledger unchanged.
- Phase A screening ([APPROXIMATION], `EngineBestTeam.screenRosters`, option `screenRosters`, page checkbox "Smart
  screening", default on, only with Fast search and > 400 rosters per attacker): score a seeded random sample
  (max(120, 3 x members)), fit log(estimate) = bias + one weight per member (ridge least squares), score every roster
  predicted within margin + max(2 sigma, 5%) of the best, refit, repeat until nothing new; survivors are chosen from
  real scores as before. Offline on the full Phase A of both attackers, 30 seeds each: every exhaustive survivor
  found every time with ~550 scores instead of 19 380.

Follow-up the same day (user asked for the remaining ideas):
- `scoreOnly` Max Damage builds the skill pickers' battle under the crit hook and hands it to the member's first
  crit run (`Ctx.spare`) instead of building another: createDirector 4.5 -> 3.5 per score. Identical scores on 184
  sampled teams over 5 elements.
- `MaxDmgOptions.critOnly` / `scoreTeam(..., maxOnly)` / `TeamScorer(team, maxOnly)` (pool + worker carry it):
  estimates (Phase A, slip prepass) skip the non-crit run when optimizing max and `max` doesn't read it (stage, or
  every enabled enemy row crit). A full score answers a max-only request, never the reverse (memo).
- Phase B supports' supports: options are the assignments one support change or two-slot swap away from the
  current one, not the whole joint list ([APPROXIMATION]).
- Bug (user): one row per distinct team. Loadouts differing only in a choice the team ignores (a slip support's
  supports-of-support come from its preset) made identical rows; 5 obligatory Kioku showed one team 12 times.
- Check, Aqua / Flame / Dark off-element (7 attackers) against the previous version: every surviving team's best
  score identical; scores 2610 -> 2204, 2885 -> 2648, 3638 -> 3236. Fixtures 16/16, vue-tsc same as before.

## 2026-10-29 (2): Kioku Grid "Multiple ascensions", merged bars, precalculated bench results

- "Simulate using" has a third mode (setting `gridLevelsMode`: max / mine / multi, replaces `gridSimulateMaxLevels`):
  every character at each selected ascension (`gridMultiAscensions`), results keyed by `benchKey` = id * 10 + asc;
  neighbouring ascensions with the same displayed value share a bar ("0-2"). "My Kioku" / multi show the ascension
  on the icon (`.gain-asc-badge`).
- Variant bars of one character with the same value that differ in one tag merge (`mergeEqualVariants`): Cherry
  Ballad "Dark/Light", one icon cut on a slant; element order Dark, Forest, Light, Void, Flame, Aqua.
- `scripts/sim/benchPrecalc.ts` (`npm run bench:precalc`) writes `public/bench-precalc.json` (version-tagged, resumable,
  child processes); the page loads it first and only simulates what is missing. Shipped so far: 1 enemy, Fast,
  A0-A5, both charts (1356 of 1380 entries).

## 2026-10-29: Kioku Grid bench gear + average Attacker self buffs on Lux (user's choice)

- Every unit the bench measures and the dealer / reference Lux now wear the same gear (`LuxBench.benchKioku(args, as,
  gear = true)`): EX crys + Towering Offense++ (Towering Bulwark++ when the kit's damage rows are mostly DMG_DEF:
  Vampire Fang, Baldamente Fortissimo, Soaring Storyteller), the element's ++ crys (the identity's element for Lux),
  Dominant Blow++, portrait Farewell to a Future Unseen, support The Universe's Edge (A5 max; target Attacker, so it
  only works on Attackers / Attacker-identity Lux). Filler Lux stay bare (their gear only acts on themselves).
- Dealer / reference Lux also get `averageAttackerSelfBuffs(enemies, levels)`: the 20 five-star Attackers' self buffs
  (collectTeamEffects, caster = dealer, `applies`, strongest ladder rung) per type and skill restriction, sum / 20.
  Ultimate / Battle Skill only -> condition sets 317 / 316; follow-up / Ether Blow only and kit-unique states left out;
  enemy-count conditions per run (`unitCountConditionsMet`). Given as a made-up crystalis-like passive
  (`EngineBench.benchPassive`, ids 1990001+), also pushed to `effects` because Max Damage clears battle-start states
  and re-gives passives from the effect list.
- Support passives follow the identity (`matchSupportToIdentity`): PvPKioku checks the support target against the
  unit's own role / element, NetworkUnits against the identity's `data`.
- Effect (1 enemy, Fast): Lux baseline x11.3 Max Burst / x14.7 Average Damage; attacker chart avg 5 star Attacker
  +465% -> +80% (Max), support chart buffers shrink ~0.55-0.65x, debuffers unchanged. benchOne matched the experiment
  (`results/geared-lux/`, git-ignored) exactly. LUX_BENCH_VERSION 30.
- Verify: vue-tsc 222 (none in changed files); checkFixturesEngine 16/16; no src/engine change.

## 2026-10-24 (3): second-generation engine and Fight Solver removed (branch `remove-gen2`)

- User decision: drop the Fight Solver (hidden PvE Simulator panel, `localStorage.solver = "show"`) rather than port
  it, and remove the second-generation "best effort" engine it was the last runtime user of.
- Deleted: `src/models` PvPTeam, PvPBattle, UnitStateEngine, DamageCalculator, AITargetSelector, BreakPoint,
  StateInterfaces, BattleClone, FightSolver* (+ `components/FightSolver.vue`, `workers/fightSolverWorker.ts`); the old
  `computeMaxDamage` (MaxDamage.ts), `createPvEBattle` / `enemyKiokus` (PvEBattle.ts), the enemy AI in PvE.ts
  (`EnemyKioku`, `enemyParams`, `selectEnemySkill`), the live condition checker in BattleConditionParser.ts and
  `BattleState` (KiokuTypes.ts); scripts checkFixtures, checkMechanics, compareEngines, compareFormula, fightSolve,
  maxDamageEngine, replayExport, runPvE, runPvp, smokeNew, solvePvE, .probe_tieprio; `debugging/solver-case/`.
  PvE page: solver buttons / hand-off; BattleTimeline's per-action button; `EngineBattle.applyControl` /
  `aiTargetSides`.
- Moved: `BattleType` -> `types/enums.ts`; `RaidCarry` -> `battle/EngineBattle.ts`; `friendlySkills` / `enemySkills` +
  `isFriendlyEffect` / `isOpponentEffect` -> `models/EffectSide.ts`; `src/models/*.md` notes -> `docs/ai/legacy/`.
- Verify: vue-tsc 242 -> 222 (only change: the moved `BattleType` const enum's erasableSyntaxOnly error now in
  enums.ts); engine tsc 0; checkFixturesEngine 16/16.
- Follow-up: `xq` engine coverage (EFFECT_TYPES.md "TS" column, `xq effect` "TS engine references") still scans
  `src/models` + `src/utils`, so after `xq build` most types read MISSING. It needs to read coverage from `src/engine`
  (factory entries / `notPorted` methods) before VERSION_UPDATE.md step 6 can use it.

## 2026-10-24 (2): battle-start passive order (Structure Destruction's starting MP)

- User report (PvP sim): Structure Destruction started at 85 / 85 / 90 MP instead of the in-game 79 / 79 / 85. The 1:1
  engine's made-up server passive list (`src/engine/adapter/NetworkUnits.ts`) had crystalis second, so her crys'
  +10% MP recovery applied to her ascension-2 +50 MP. Now kit (ability, ascensions) -> portrait -> support -> crystalis
  (AbilitySourceType order; relative order of the last three [UNCERTAIN]). Side effect: barriers given at battle start
  are computed before crys DEF ups. Confirmed in game (PvE): Vampire Fang DEF 5,083 -> 2288/3813 (45% / 75%); the
  sim's PvP 1,144 is that halved (fixture pvp-battle-start-barrier-vampire-fang.json).
- Fixtures: `pvp-battle-start-mp-*.json` (3), asserted by `checkFixturesEngine.ts` on the initial state (action 0,
  `actor` optional). Engine fixtures 16/16; old `checkFixtures.ts` 12/12 (old engine unchanged, still crys second);
  checkMechanics 0 FAIL; engine tsc 0; app vue-tsc 242, none in changed files. benchOne (SD, Glitterjoy, Tiro) unchanged;
  LUX_BENCH_VERSION 27 anyway (bench kits with EX crys may move).

## 2026-10-24: Kioku Grid ailment bars (Sacred Gift had no Weakness bar)

- `ailmentConditionType` now covers compare contents 112 / 305 / 309 besides 12 / 205; `ailmentConditionsMet` checks
  305 by state prefix (the damage part counts as met) and 309 like 205. New ailment bars: Sacred Gift (WEAKNESS),
  Yuletide Gift (BURN).
- Max Damage with `enemyStates` puts WEAKNESS / STUN on the enemies for real (`EngineBench.giveAilmentStates`), as the
  Average Damage bench's `keepAilment` already did (5x Lux Ultimate +11.07% with Weakness in both metrics now).
  Also affects EngineTeamScore (Best SA Team) when the enemy row has Weakness.
- Max Burst now applies the same immunities as Average Damage (`benchImmunities`; team effects giving an immune
  ailment are excluded), so a kit's own ailment shows in its ailment bar in both metrics.
- Sacred Gift applies 2 Weaknesses (Battle Skill + ability "on enemy break, weaken all enemies"; different origins, they
  stack). Average Damage dummies now start unbroken (1-point gauge) so the first hit breaks them and on-break effects
  trigger once, for every kit. Support chart (1 enemy): Max 30.00% / Weakness 60.35%; Average 20.41% / Weakness 48.53%.
- LUX_BENCH_VERSION 26.

## 2026-10-16 (2): Best SA Team Calculator on the 1:1 engine

- `/sa-simulator-multiple` "Best SA Team Calculator" (`BestTeamPage.vue`, same UI) scores teams on the engine:
  `models/EngineBestTeam.ts` (same candidates and result rows as `findBestTeam`; Phase A one score per roster +
  pruning margin, Phase B coordinate ascent over attacker support / portrait / crystalis set / supports' supports
  instead of the full product), `battle/EngineTeamScore.ts` (the attacker's Ultimate as Max Damage computes it on
  dummies from the enemy row: `EngineBench.customStage`, DEF / weak to all or none / broken at the break bonus; crit
  per enemy = the enemy's "crit" flag), scored in a worker pool (`models/EngineTeamPool.ts`, `maxDamageWorker.ts`
  "teams" messages: no extra worker bundle). Old-model inputs become stage states (`MaxDmgOptions.fieldStates`,
  `EngineBench.giveFieldState`, not scaled by anyone's buff strength): buff / debuff bonus reduction ->
  DWN_BUFF / DWN_DEBUFF_EFFECT_VALUE on each ally (off-element value for off-element allies), stage buffs -> that state
  on every ally (or enemy for DWN_ / RCV / WEAKNESS types), DEF up / DMG taken down -> UP_DEF_RATIO /
  DWN_RCV_DMG_RATIO on that enemy. Unused: attacker HP, hits to kill, additional-damage crit.
- The page picks a real stage and wave with the PvE Simulator's picker (`components/StageEnemySelector.vue`: stage
  tree, wave, Target / Broken / broken rate per enemy; settings `saStageId` / `saStageWave`): teams are scored on that
  wave (`TeamScoreScenario.stage`, the stage's battle type), max = every hit crits, avg = the engine's crit chance.
  The old enemy row (dummies) stays for `scripts/sim/engineBestTeam.ts`.
- The old calculator moved to `/sa-simulator-multiple-old` "Old Best SA Team Calculator" (`OldBestTeamPage.vue`,
  unchanged), on its own nav row with "Old Single Hit Calc". CLI: `scripts/sim/engineBestTeam.ts <team.json> [Elements] [--old]`.
- Cost: ~0.2-0.4 s per score (Max Damage's ladder runs, each a fresh battle setup); Dark with the user's roster:
  ~1,900 scores. In-game check page for the engine (`scripts/sim/ingameChecks.ts`): the user's checks matched exactly.

## 2026-10-16: Kioku Grid bench crit handling (user's choice)

- 5-unit teams again (Lux fillers back). No "Crits" toggle: a team where a kit reacts to crits
  (`kitReactsToCrits`: a CTDUnitCount 303 condition or a CTD_CONSUME state; 20 of 116 kits, e.g. Absolute Rain)
  rolls crits as in the game and averages 10 seeded battles; every other team uses the expected-crit APP MOD
  (runtime.AppMods.expectedCritDamage) in one battle, or 10 when something else in it is random. Cache version 20.

## 2026-10-15: Kioku Grid bench speed, expected-crit APP MOD, no filler Lux

- **APP MOD (not game code)** `runtime.AppMods.expectedCritDamage` (off by default, never set by game code): in
  BattleDamageCalculator.GetAttackDamageResult every crit-capable hit deals normal + (crit - normal) x crit chance;
  the crit roll still happens and is reported. Kioku Grid "Crits: Average crits (mod) | Rolled crits (1:1)", default
  the mod. Every reader of an AppMods switch is marked "APP MOD (not game code)".
- Bench teams without filler Lux: support chart = Lux dealer + the character vs Lux alone; attacker chart = the
  character alone vs Lux alone (role stats). The game runs battles with any number of allies.
- Average Damage seeds: adaptive (stop when the mean's standard error < 0.25%, at least 3 seeds; 2 with the mod).
- Parallel bench workers (cores - 1, max 8); runtime.isImpl caches each class's interface set.
- Fixed `scripts/engine/bundle.mjs` on Windows (path matching found 0 modules and wrote an empty bundle).
- Cache version 19.

## 2026-10-14 (4): Link Raid (Multi-Raid), GvG, GvE directors ported; app options

- Ported MultiRaidGameDirector, MultiRaidJudgeResultReferee, GvgGameDirector, GveGameDirector,
  GveJudgeResultReferee, GveBreakBonusFieldParam (28 methods; 53 stubs left, none reachable).
- **Link Raid** stages (MultiRaidStageMst, category "Link Raid") now run on MultiRaidGameDirector in the PvE page
  (EngineBattle kind "multiRaid"): one wave, the boss starts at the raid's HP ("Boss HP at start", default full),
  the stage's round limit, the season's battle bonus passives on every ally (source Bonus 5 [UNCERTAIN: server
  side]; each passive's role / element condition is the engine's). The status shows TotalDamage (damage values to
  the boss, overkill included, as the game counts it). Offline: no participants, so no HP syncs
  (SyncHpScore is only called by the server's answer). `scripts/sim/engineMultiRaid.ts`: 200 stages x 4 teams ok.
- **GvG**: PvP page "Rules: PvP | GvG" (GvgGameDirector). In 3.19 every BattleType check in the core is
  "Pvp or Gvg" and both judges have the 15-round limit, so the result is the same as PvP.
- **GvE**: ported, not offered: the master lists (GveMst, GveStageMst, MapGve*) are empty in this data dump, and
  GvE enemies come from the server (CreateInitialEnemyBattleUnits), not from a stage.

## 2026-10-14 (3): Max Damage + Kioku Grid bench on the 1:1 engine; two port bugs fixed

- **Port bugs found by comparing the old and new bench** (PITFALLS "explicit interface implementations"):
  WeaknessUnitState's ATK/DEF -10% never applied (GetProcessedAtk/Def read `.Addition` of an explicit
  implementation), and the neutral states (Count, LockSpecialAttack, UniqueZone) got `_TargetSide = undefined`.
  `ifaceProp` (runtime.ts) does interface dispatch. Icon numbers of accum / count states fixed the same way.
- **Max Damage panel** (PvE page) runs on the engine: `src/battle/EngineMaxDamage.ts`, in a worker
  (`src/workers/maxDamageWorker.ts`, the last result stays on screen while the next one is computed). Each skill is
  launched in fresh engine battles of the stage's wave with every team effect given through AbilityEffectLauncher,
  conditions met (parsed condition lists emptied, csv kept). Effects that can't count together count once, the
  one giving the most damage (coordinate ascent per column): MaxDmgEffect.tier ladders - "conditions" (exclusive
  conditions / game duplicates) and, new, "alternative": same-type effects of a skill and the switch skill
  replacing it, or of different follow-ups (the user's rule: "only the major buff"). The skill's own rows whose start
  conditions exclude each other also count once (Pluvia☆Magica's HP<80% / HP>=80% rows: the old panel added both).
  Crystalis copies are given once per equipped copy. `scripts/sim/maxDamageEngine.ts` compares with the old panel
  (same numbers except: enemy battle-start passives now count, e.g. 129202's DEF +10%; the cases above).
- **Kioku Grid bench** (`models/LuxBench.ts`) runs on the engine against game-shaped made-up master data
  (`src/battle/EngineBench.ts`, `addMasterRecords`): a bench stage per enemy count / immunity set (DEF 3000, weak to
  all, int.MaxValue HP, SPD 1, break table that stays at 500%, 100% parry for immune ailments), styles for Lux
  identities (element / role; open = Lux's own) and her skills as rows in the tested element. Average Damage is a
  Manual-control EngineBattle answered by BenchRng (ultimates when ready, Battle Skill whenever SP, single targets on
  the middle dummy, ally targets on the dealer, PLAY_PATTERNS). No expected crits in the engine: every run with a
  real roll averages `seeds` battles. Cache version 18.
- **Speed:** `indexHint` on hot GetModelList scans (BattleUnitInfo per request was 55% of a battle): bench battle
  200 -> 40 ms; Max Damage 0.3-0.6 s per evaluation for quests, ~1 s for Solo Raid (in the worker).
- Fight Solver: still on the old engine, marked TODO (user: come back later).

## 2026-10-14 (2): verification of the port, remaining notPorted

- `scripts/engine/callcheck.py` cross-checks every hand-ported body against the game's machine code: for each
  `@rva` method it lists the ReDriveBattleCore functions the game calls and reports callees the TS body never names.
  Default mode accepts a callee that is reached through a helper the TS body names (the game inlined that helper);
  `--strict` shows those too. Result: 0 unexplained callees; `--strict` 30 methods, all reviewed (inlined helpers such as
  IsCriticalDamage / DamageCutByDisableDamage / CountdownReferee.Initialize, Mst getters read as record fields,
  local functions `g__X|N_M` written inline, tail calls). GameDirectorBase.BattleEnd now calls SyncGameSituation (tail call).
- Ported the small leftovers (TargetTypeExtensions, BattleUnitSpeedAccumulator, BackupData.IsValid, GameSituationData
  ctor, BattleSpeedTypeExtensions, InvalidRequest cctor, DebugTurnGaugeEditRequest ctor, CommandSender.Subscription
  Dispose, KnockDownAdditionalEnemyCondition.CheckTargetEnemy, AdditionalEnemyUnit ctor(QuestEnemyAppearanceMstModel)).
- 81 notPorted left, none reachable from a battle (reverse call index over all ReDriveBattleCore functions, cached
  in ~/.cache/exedra-engine/rev.pkl; 0 callers unless noted):
  - backup / JSON restore (BackupAgent, contract resolvers, CommandPack Set/RestoreCommands, BattleUnitSkillSet
    OnSerializing/OnDeserialized): only on a resumed battle; `RestoreLogCommands` is called from
    RespondToClientReadyRequest only when the backup has commands (never here).
  - Gve / Gvg / MultiRaid directors and judges, GveBreakBonusFieldParam: game modes the app does not run.
  - client UI: Vector3 helpers, Style/Enemy texture keys, StyleMst.ReleaseTime/IsReleased, mode-change asset name.
  - `GetSpeedVariationValue(BattleUnitData, ...)` / `CanAddTo(BattleUnitData)` of the speed states: interface
    IRequiredSpeedVariationStateForDecide, used by the client's turn-order preview on states sent in
    CommandDecideSkillContent (BattleUnit.GetStateListForDecide); no battle code calls them.
  - SimulationBattleGameDirector / FinishBattleData ctors, LinqExtension.Max/Min/Priority (shared generic, no caller),
    BattleMstReaderContainer.GetReader reflection fallback (every reader is bound).
- Debug code: the shipped build has it stripped. GameDirectorBase.DebugMode and SoloGameDirectorBase.OnForceWinDebugRequested
  are `ret`, Request() ignores SwitchDebug (6) and Debug* (1000-1004), Debug.Log is [Conditional("ARIES_LOGGER")], and
  nothing in the battle code references the DebugTool namespace (log managers, Force*DamageOption, SkillOverwriteOption).

## 2026-10-14: engine runs every battle type; app adapter (branch claude/engine-1to1)

No NOT PORTED errors in quest, PvP or Solo Raid battles (sweeps: quests 150/150, Solo Raid 189/189 incl. 2 seeds,
RANDTEAMS random kioku teams). Ported this session: SoloRaidGameDirector (setup + restart from BattleInfo,
countdown, death, SyncBattleInfo), SoloRaidBuffReferee, SoloRaidJudgeResultReferee, CountdownReferee, PvP
director/provider, remaining unit states / ability effects. Fixed: hidden try/catch in IsMatchConditionSet
(PITFALLS). App side: `src/battle/EngineBattle.ts` runs the engine like the client and returns BattleSnapshot
entries (the shape the pages render); `GameRandom.hook` + `src/battle/EngineRandom.ts` route every random draw
through BattleRng (hit/miss/weighted/seed/manual flips). `scripts/sim/checkFixturesEngine.ts`: all automatic
in-game fixture cases pass on the engine; manual-control PvE cases skipped (manual control not wired yet).
Pages switched (same snapshots, low visual change): PvP simulator and PvE simulator (quests, Solo Raid with attempt
carry, manual control) now run on the engine through EngineBattle. `npm run engine` builds src/engine/dist/engine.js;
`predev` / `prebuild` run it. Verified with a production build and headless Chromium (fixture import, run, pick panel).
Old vs engine (`scripts/sim/compareEngines.ts`, deterministic hit/miss modes, 42 battles): 210 of 247 matching
actions identical; differences traced so far are engine-correct: break deals Max(1, ...) = 1 HP because
LevelReactionBreakDamageValue is 0 (server value unknown), a passive state given during another unit's act expiring at
the holder's next TurnEnd (old kept it), Solo Raid ally buff passives. Turn-order ties among identical units can pick a
different unit than before (time-stop-strike #12, mirrored fixture #5).
Still on the old engine (src/models): Max Damage panel (MaxDamage.ts), Kioku Grid bench (LuxBench.ts), Fight Solver
(hidden, BattleClone), Score Attack calculators (closed-form, not a battle sim).

## 2026-10-10: 1:1 port started in src/engine (branch claude/engine-1to1)

The user's goal for the engine is a 1:1 copy of the game (CLAUDE.md, src/engine/README.md). `src/engine` holds the
generated shells of all 654 ReDriveBattleCore + Network.Definition.Battle types (fields with offsets, every method
with its RVA, `notPorted` bodies), 533 trivial methods filled from the machine code, 1160 auto-property accessors,
and hand ports of: the whole Act namespace, TurnActSystem, TurnReferee, UnitTurnGauge, TurnOrderUnitInfo,
the GameDirectorBase loop (Forward, Register/UnregisterSpecialAttack, CheckHpGaugeRevive, OnBattleUnitDeath,
OnRevival, CheckTargetUnit, ChangeBattlePhase, BattleEnd, StoreCommand), UnitCondition and the UnitStateBase core,
MathExtension.Floor. `tsconfig.engine.json` type-checks it (0 errors); tsconfig.app.json excludes it, so the app,
fixtures and checkMechanics are untouched. Coverage: docs/ai/ENGINE_LEDGER.md. Not runnable yet: BattleUnit,
PassiveSkill/ActiveSkill/AbilityEffectLauncher, BattleDamageCalculator, the condition checkers, readers and the
concrete UnitStates/AbilityEffects are stubs. Next: BattleUnit, then PassiveSkill.Triggering and the condition
checkers, then a director setup that loads base_data, then run fixtures through it next to src/models.
Port fragments of this session (re-applicable with port_apply.py): E:\unpackedExedra\port_frag\.
Findings for src/models: MathExtension.Floor scale (PITFALLS), RegisterSpecialAttack leaves the act's team at Ally.

## Branches and uncommitted work in E:\exedra-dmg-calc

| ref | state |
|---|---|
| `main` | = origin/main 0643b138 on 2026-10-24. The `claude/*` branches (engine-1to1, engine-best-team, version-3.19.1, version-3.19.11, version-3.21.0) are all merged into it. |
| `remove-gen2` | 2026-10-24, from main 0643b138: second-generation engine + Fight Solver removed (entry above). |
| `claude/version-3.22.0` | 2026-10-29, from main e8eb639a: game 3.22.0 (moved @rva tags, GAME_VER, docs/versions/3.22.0). Not pushed. The user's uncommitted `public/bench-precalc.json` was left alone. |

`docs/ai/EFFECT_TYPES.md` is committed per branch (its header says which); rebuild with `xq build` after switching
branches or changing the engine. On battle-engine-3.19 `xq build` still lists UNIQUE_BUFF / UNIQUE_DEBUFF /
UNIQUE_10030301 / UNIQUE_10070201 (pure marker states: stored generically, read by conditions 12/26 - nothing more to
do) and UP_BREAK_EFFECT (blocked, open question 1).

## Game 3.22.0 (Steam files 2026-10-29 07:26 UTC, PE build 2026-10-22), compared with 3.21.0

CODE CHANGED, layout moved (139.26 -> 139.31 MB), **battle logic identical**. Dump and decompile by the Windows watcher
(`3.22.0\dump`, `3.22.0\decompiled`, 5,513 functions). `verdiff.py funcs --prefix ReDriveBattleCore`: 2185 identical,
3340 moved only, 13 "changed", 87 added / 87 removed (all generic-instance renames: same names once `<...>` is
stripped). All 13 are the same code under `decdiff.py --ignore-offsets --loose` (RIP-relative globals moved; the size
changes of ZoneStackAbilityEffect.Triggering, AbilityEffectInfo..ctor and ActionBase.get_IsAvailable are folding /
function-boundary noise in script.json). Network.Definition.Battle unchanged. No enum, factory or field-offset change
in battle code (fields_check's 2 GONE FIELDs on AbilityEffectListComparer / IntListComparer and ledger's 2
GONE/CHANGED IAccum entries are parser artefacts: the dump lines are identical). Engine: 4,138 @rva tags moved
(`ledger.py --apply-moves`, 516 files, hex only), `GAME_VER` = 3.22.0, ledger written. Checks: engine tsc 0,
checkFixturesEngine 16/16, checkEngine321 all pass; app type-check not re-run (only comments changed in src/engine).
Bundle rebuilt in the cloud container (the VM needs > 180 s). Master data 0a3d40e8^..HEAD: no new rows, no balance
change (isRewardGuideTarget, appealPriority, end times). Outside battle: Solo Raid time limit and practice removed,
last-used party per QuestCategory + target (SelectedQuestPartyInfo, server-side), gacha main pick-up, mission
reward guide / jump by MissionTitle, monthly-reset skip per shop series. Report: docs/versions/3.22.0/.

## Game 3.21.0 (Steam files 2026-10-15 16:12 UTC, PE build 2026-10-08), compared with 3.19.11

CODE CHANGED and the layout moved. Il2CppDumper + Ghidra were run by Claude on Windows (computer use, launchers
`E:\Il2CppDumper\run_dump.bat`, `E:\unpackedExedra\Ghidra\run_ghidra.bat`): dump in `3.21.0\dump`, decompile in
`3.21.0\decompiled` (5,513 functions). **src/engine is now a port of 3.21.0** (scripts default to it through
`scripts/ai/GAME_VER`): 4,073 moved @rva tags (`ledger.py --apply-moves`), 30 moved field offsets
(`fields_check.py --apply`), new members merged (`merge_members.py`), new types StepUpSkillHandler,
StepUpSkillUnitState, CommandStepUpSkill, StepUpSkillRequest, ConsumeSelfHpAbilityEffect, enums RequestType 16 /
CommandType 34 / CompareContent 117. Logic re-ported: see MECHANICS "Step-Up skills and self HP cost". Of 186
changed functions (`verdiff.py funcs`) ~50 had real changes after `decdiff.py --ignore-offsets --loose`; the rest
is inlining / folding noise. Master data: nothing uses the new mechanics yet. Checks: engine tsc 0,
checkEngine321 7/7 (new), checkFixturesEngine 12/12, engineSweep 400/400 runs ok, engineMultiRaid 600/600 ok,
checkFixtures 12/12 and checkMechanics 19/19 (old engine, unchanged), app type-check 232 (no error in src/engine or
src/battle). Not ported (stubs as before): BattleUnitSkillSet.OnSerializing / OnDeserialized (backup only).
[UNCERTAIN] BattleUnitSkillSet ctor stores stepUpSkills through a helper call (Array.Empty when null?).

## Game 3.19.11 (patched 2026-10-05 18:26 UTC), compared with 3.19.0

GameAssembly code changed only in LotteryMstRecordUnpacker.TryReadByIndex 0x10e0a70 and LotteryMstModel
get_DisplayableLotteryNumberDigit 0x19c2a90 / get_IsSetLotteryNumberUpperLimit 0x19c2b50 (`lotteryNumberUpperLimit`
int -> long); section layout unchanged, so every battle RVA and the 3.19.0 decompile stay valid. Metadata: only the
version literal. Master data: nothing newer than base_data (last download 2026-10-02; 3.19.11 data not downloaded
yet). Smoke run (12 new stages, all 115 kiokus), wikicheck (only the 3 known unknowns): clean. Report and newsletter:
docs/versions/3.19.11/.

## Fixed 2026-10-03: no skill in TurnStart / TurnEnd passes (uncommitted on main)

User report (same Rose Garden run): after Hollow Woman's battle skill the minions had 4/5 Magic and their follow-ups
fired; in-game 2/5, no follow-ups, Tiro Finale next. `fireTiming` now passes no action type to the TurnStart / TurnEnd
passes (and their AfterProcess), as ActExecutor.TurnBegin/TurnEnd do. Fixture extended with the action-3 decisions
(checkFixtures handles a pending manual decision as `<pending: label>`); both new cases fail without the fix.
Lux bench before/after: only Absolute Venus attacker avg changes (158.19% -> 144.59%, max unchanged) - its
AfterProcess follow-up 653410 (IsActor + ActiveSkill + 20 tokens) no longer fires early from the TurnStart pass.

## Fixed 2026-10-03: passive states per giver + UP_HP_FIXED max HP (uncommitted on main)

User report (Rose Garden Witch Extra, solo raid 1407105): HP after the minions' AoE was 8% lower in the sim for every
ally, and Hollow Woman's max HP 460 short. Causes: `storePermanentState` deduped the same passive detail across givers
(two Indomitable Guard++ = one -8%; the game keeps two states, GetDuplicateUnitState b__2 0x15c7d90 compares the giver),
and `updateMaxHp` ignored UP_HP_FIXED (Max HP +420/+40 sub-crys). Both fixed; now exact for all 5 allies.
`checkFixtures.ts` replays PvE exports too; new fixture `rose-garden-indomitable-guard-x2.json` (2 cases).

## Fixed 2026-10-03: duplicate active-skill states (uncommitted on main)

`storeTimedEffect` now removes an existing active-skill state of the same type, giver, role, element and active
condition csv before adding (GetDuplicateUnitState 0x15c8f90). User report: Light of Reckoning showed "special attack
DMG +48%" 3x after one ultimate (follow-ups 652410/652510/652610) -> now 1x. Same detail from another giver gets its own
key. The Max Damage estimate (`MaxDamage.ts` `assignTiers`, `isGameDuplicate`) now puts such duplicates on one tier
ladder, so only the strongest counts (it had LoR at 3 x 35%). checkMechanics #15 (fails without the change), fixtures + mechanics all pass, type-check 230 = baseline.
Open: accum (IBlendable) states from active skills still merge per detail id, not per the b__1 rule; subclass matching
(UpWeakElementDmgAccumRatio < UpWeakElementDmgRatio) approximated by effect type.

## Fixed 2026-09-30: state duration exempt-once

`storeTimedEffect` / `mergeUniqueState` now set `_isExemptPassingTurnOnce` only via `isOwnSkillState`: the holder
gave the state to itself, from an active skill, or from a passive during its own act (MECHANICS.md section 8).
Confirmed by the user's in-game observation. Buffs from allies now tick at the holder's next TurnEnd.

## Decisions taken with the user (2026-09-30)

- Break bonus damage (UP_BREAK_EFFECT): fixed at 0 (`BREAK_BONUS_DAMAGE` in BreakPoint.ts, TODO). Negligible in game.
- Solo Raid score: `PvPBattle.teamPointsUsed` = round(20 × elapsed AV), shown as "N team points used" after a raid
  run (2.5 turns = 250 AV -> 5000). An approximation; the real score is server-side.

## Open questions (most useful first)

1. (Parked: set to 0 by decision) Break bonus damage (`GetBreakDamage` 0x137d340) needs `LevelReactionBreakDamageValue` (client-provided, not in
   data): one in-game break-bonus number per attacker level would let us back-solve it. UP_BREAK_EFFECT depends on it.
2. Character HealRate / RecoveryEpRate / EffectHit/ParryRate come from styles/params not in base_data (treated 0).
3. EP on hit received: per hit or per act? (applied per damage effect).
4. HP-gauge revive: its turn-gauge effect (`TurnGauge.DecreaseGaugeValue(..., NextTurnOrderPriority)`) read as
   "acts next" [?]; exact debuff-removal flags.
5. Equal-priority enemy condition rows: reader order assumed master-id ascending.
6. FuaMap keyed by skill id only: two units with the same follow-up skill in one timing collapse into one.
7. RE_ACTION_TURN_UNIT_ACT has its own class (ReActionTurnUnitAct) but is still treated as ADDITIONAL_TURN_UNIT_ACT.
8. RCV_FINAL_DAMAGE applied per damage effect; the game sums the skill per target first (possible ±1).
   Additional-damage hits get their own per-hit final damage the same way; targets that died earlier in the skill are
   skipped for the additional hit (the game still lists them) [?]. TURN_START / TURN_END passive start conditions still
   see the turn's chosen action as ActorSkillType (game: probably no skill at those timings, not checked).
9. Waves: a new wave's passives run as BATTLE_START instead of WAVE_START [APPROXIMATION].
10. Score formulas (Score Attack, PvP points; Solo Raid approximated as 20 × AV) are not in the battle core; would need Assembly-CSharp
    UI classes decompiled (`PopupScoreAttackReadyController` ...) or fitting against real results.
11. Team counters 302/306 details for some enemies; target filters of non-damage effects when an enemy casts.

12. Team content 310 SlipDamageTotalCount (6 conditions) still returns false: notices don't record slip-damage types.
13. IMM_SLIP_DMG does not pop Vortex (VortexUnitStateBase overrides GetSlipDamageValue; not read yet).
14. Whether a blended unique state (mergeUniqueState) still adds an AddStateInfo for 315/316 (assumed yes).

## Useful in-game verification the user could do
- A fixture (browser export + notes) for any crys/kit fix, e.g. Tenebrous Arcana 3/3 Magic at start, Diamond
  Splash +3 on first turn only.
- Sandbox Witch (509140) rotation, to confirm TurnNum-per-turn in combo enemies.

## Session log (newest first, one line each)
- 2026-10-31: Kioku Grid break chart for every character, not only Breakers (user's request). Same gear (Cherry Blizzard only works on Breakers). Probe 1 enemy / 5 turns A5: Cherry Blizzard 226.7, Cherry Ballad 48.0, Baldamente Fortissimo 31.0, All Souls' Repose 30.9 (Curse 39.0), A Tale of Cherry Blossoms 23.2 (crit 34.2), Aqua Tempest 17.1. Existing Breaker entries unchanged (no cache bump); non-Breakers are not in bench-precalc.json yet (the user runs `benchPrecalc.ts --charts break` later), so the page simulates them in the browser. fixtures 16/16, app type-check 222 (unchanged).
- 2026-10-30 (7): Break chart: every identity (main, each ailment) also gets a 100% crit version (ailment + crit bars). Assault Paranoia: Curse + crit = crit (Curse only gives crit rate +35% vs cursed enemies), so that bar folds into the crit bar.
- 2026-10-30 (6): Break chart "100% crit" extra bar (BenchIdentity.crit, SimOptions.teamCrit: every ally's BattleParameter._CTR set to 1000 before each action; all hits crit, 337/337 in a check). Differs for Assault Paranoia, Crimson Confectioner, Strada Futuro (1 enemy, 15 turns); icon = archetypes/crit.png; BROWSER_CACHE_REV 3.
- 2026-10-30 (5): Break chart breaks each dummy once (on-break effects trigger), counts processed break per hit (trackBreak); BROWSER_CACHE_REV 2. Tenebrous Arcana's precalc entries redone again (a merge of the user's precalc run had restored her pre-fix entries).
- 2026-10-30 (4): Kioku Grid bench texts reviewed against code + runs (gear passive ids on the engine units, 0 break events in the break chart, 1 per enemy in damage runs incl. 10000 AV, broken x rate/100, weak break +20%, Universe's Edge = Attackers, fillers bare, support dealer identity = neutral + kit-limited ones, both metrics use immunities, fight types = enemy count); SP under the icons 2 decimals without "SP"; MECHANICS broken-damage formula fixed (x rate/100, not 1 + rate/100).
- 2026-10-30 (3): Break display: SP cost per 100 AV + "Break per" 100 AV / SP toggle; Tenebrous Arcana plays by her Magic (her precalc entries redone, BROWSER_CACHE_REV 1).
- 2026-10-30 (2): Kioku Grid damage dealer chart: Break display, Breakers only with SPD / MP gear (break gauge per 100 AV on never-breaking dummies), not precalculated yet; fixtures 16/16, damage precalc entries unchanged, app type-check 222.
- 2026-10-30: data drop under client 3.22.0 (scheduled run, code unchanged): base_data be3d827f (bot sync) adds Pumpkin Death Squall (Karin, Flame Debuffer), Doppel of Agitation (Felicia, Dark Breaker), All Souls' Repose (Kyoko, Dark Healer, 6 Nov), Halloween Part I/II + Felicia Doppel story, Crisis 8 Graffiti Witch, Score Attack 30, Link Raid Kumanoko no Yume EX, enemy countdown/summon skills. New conditions 208/210/211/304/313 and every new effect type were already in src/engine (verdiff's coverage column reads the old src/models parser). engineSweep new stages + WITH new kiokus: 0 exceptions; fixtures 16/16, checkEngine321 pass, engine tsc 0, app type-check 222 (docs-only commit). wikicheck OK unchanged. Report docs/versions/3.22.0/data-2026-10-30.md, newsletter-2026-10-30.html.
- 2026-10-29 (5): game 3.22.0 (scheduled run): battle code identical, 4,138 @rva tags moved, GAME_VER 3.22.0, fixtures 16/16; newsletter + Discord client notes (queued via jobs\\post_3.22.0.req); wikicheck OK unchanged. Branch claude/version-3.22.0.
- 2026-10-29 (4): Best SA Team: reuse of the pickers' battle, max-only estimates, neighbour moves for supports' supports, one row per distinct team (duplicate rows with obligatory Kioku).
- 2026-10-29 (3): Best SA Team ~60x faster on a large search: Ultimate-only team scores, PvPKioku row index, indexHint in two createDirector scans (engine, perf only), model-guided Phase A screening ("Smart screening"); identical result rows vs the exhaustive search on Aqua off-element.
- 2026-10-27: Kioku Grid damage-dealer chart: one baseline for every role again, Lux with the average 5 star Attacker
  stats (the per-role baseline made a Defender's 0% a third of an Attacker's; Baldamente showed +386%, now +48%).
  LUX_BENCH_VERSION 28.
- 2026-10-25 (2): Best SA Team (engine) page drops Buff / Debuff Bonus Reduction (incl. off-element) and Stage Buffs (user: no longer needed): BestTeamPage no longer shows DamageReductionInputs / ArenaBuffs (Attacker HP input moved onto the page), TeamScoreScenario loses arenaEffects / weakElements / *MultReduction and EngineTeamScore.teamFieldStates is gone (only the enemy row's DEF up / DMG taken down remain as field states). Old pages keep both components. Kugatachi probe unchanged (65,803 / 61,147).
- 2026-10-25: Best SA Team (engine) honours "Attacker HP when using ultimate" (it was ignored: every condition met). MaxDmgOptions.dealerHpPercent (EngineTeamScore passes TeamScoreScenario.attackerHp from scenarioOf): buildBattle sets the dealer's _HP to ceil(MaxHP x %) (again after giveEffects, which can raise MaxHP) and clearConditions keeps HPRatio (CompareContent 2) conditions on Self / Actor - start conditions only for effects the dealer casts and its own skill rows, active conditions always (holder) - so the game's checker (CalculationHpRate 0x13AA310) decides. Other allies stay at full HP with their HP conditions met; EachTarget HP conditions still assumed met. PvE Simulator Max Damage unchanged (option not passed). Probe Kugatachi alone, Flame dummy DEF 3000 broken: 100% / 50% = 65,803 (ATK 4093, SPD 117), 49% / 10% = 61,147 (ATK 3803, SPD 99.8: Assault Haste's ATK >=50% and SPD >=80% off). Fixtures 16/16, no app type errors in the changed files.
- 2026-10-24 (7): PvE Simulator gets the Old Single Hit Calc's "find best attacker loadout" anvil buttons (max / avg) on the engine: models/EngineAttackerLoadout (same candidates as findBestAttackerLoadout: portraitsBestOnly, highest-ATK + element/role support targets, 3-sets of getBestCrystalises with locked crys kept, plus the current loadout), coordinate ascent support -> portrait -> crys set (max 3 passes, as EngineBestTeam) instead of the full product, scored by the page's own Max Damage (same stage / wave / effect choices; dealer's strongest column crit or avg) in a worker pool (maxDamageWorker "loadout", MaxDmgOptions.scoreOnly: no follow-ups / blend groups / reach bookkeeping; identical numbers, 0.5 s vs 2.7 s). And a collapsed-by-default "Stats for nerds" section (setting pveStatsForNerds): DMG Calculation / Enemy Stats / Kioku Stats from MaxDmgOptions.trace = the dealer's best column run once more with every hit a crit while battle/EngineDamageTrace wraps BattleDamageCalculator's static steps (no engine change). Probe stage 982250 Aqua team: per-enemy traced hit sums == the column's crit totals (3,726,590); loadout search 49 scores, 5,880,105 -> 8,924,682. Fixtures 16/16, engine tsc 0, no app type errors in the changed files.
- 2026-10-24 (6): PvE Simulator Max Damage merges the effect cards that feed one stack counter: EngineMaxDamage.blendGroups gives every effect once in a scratch battle and watches UnitCondition.AddUnitState from outside (no engine change): a state not added whose GetDuplicateUnitState is IBlendable and was created by an earlier effect of the same caster joins its group (MaxDmgEffect.blendGroup). The card shows every id / source / condition, toggles and sets stacks for all (stacks: first effect gets them, the others 0). On the user's export: Melodia's 13 UP_ATK_ACCUM_RATIO rows -> 1 card, Yuletide's Battle Skill + ability + ascension Yuletide Trouble rows -> 1 card; damage unchanged (3,655,920), card off = 3,591,918. checkMechanics 19/19, checkFixtures 12/12.
- 2026-10-24 (5): PvE Simulator Max Damage effect cards show the skill detail id (click copies) and S/A condition set ids, as the old single hit calc. Checked a user export (Rose Garden Witch (Crisis), Atomo / Melodia / Marigold / Yuletide / Aqua Tempest) for duplicate same-text effects: none are double counted. Same-text rows are distinct detail rows (per-trigger rows 315/316/317, enemy-count thresholds 2171-2175, debuff-count tiers 3216/3390-3392, separate conditions 2203/2245) and giveEffects hands each to the game's AddUnitState, which blends accum/unique states: Melodia's 10 ability + 3 ascension UP_ATK_ACCUM_RATIO rows are ONE state (ability-only = ascension-only = all = 3,655,920; both off 3,591,918), Yuletide's ascension UNIQUE_DEBUFF_ACCUM blends into the ability one (no change when off). The cards still list every row.
- 2026-10-24 (4): Best SA Team (engine) slip supports (vortex users; DoT appliers when the attacker has IMM_SLIP_DMG) get a preset from a prepass instead of the hardcoded EX + Towering Offense++ + Dominant Blow++ / The Savior's Apostle (user's rule, [APPROXIMATION]): per attacker, attacker (first loadout) + that support alone, coordinate ascent over its support, portrait and 3 crystalis (relevantCrys); the main search uses the preset (next best support when the best one is on the team). Result rows [21..24] carry every support's crystalis and the row shows the preset portrait/support, so "Open team in PvE Simulator" equips the same. Finding: the prepass prefers Farewell to a Future Unseen over The Savior's Apostle by ~1% on every DoT applier tried (Marigold Dadaism, Flame dummies) - check whether The Savior's Apostle's DoT effect counts in engine Max Damage.
- 2026-10-24 (3): engine Max Damage never gave DoT ailments (collectTeamEffects isState dropped BURN/POISON/CURSE/BLEED), so IMM_SLIP_DMG (My Creations ult) popped nothing. EngineMaxDamage now collects them (collectTeamEffects slipDamage option; the old model is unchanged), gives ADD_BUFF/DEBUFF_TURN before other states (turns added at give time), and gives the self-only buffs of a DoT owner to that owner when the dealer's kit has IMM_SLIP_DMG (forVortex -> forOwner). PvE page: those owner buffs are blue (dark red for debuffs), hidden unless 'Show support buffs' (setting pveShowSupportBuffs, default off), counted either way. Probe stage 1208120, My Creations + Atomo Arrabbiato: ult 37,618 -> 102,163, 116,608 with Towering Offense++ + Intensification++ on Atomo; My Creations solo 21,107 -> 33,971. Fixtures / mechanics 0 FAIL, type-check 242 unchanged. LUX_BENCH_VERSION 25.
- 2026-10-24 (2): user report: Melodia's crystalis didn't change Max Damage. A vortex pops through its owner's pipeline (GetSlipDamageResult 0x13A7580 attackUnit = state._UserUnitId; owner's processed ATK, DMG dealt, ongoing / vortex DMG dealt), but Max Damage dropped every self-only buff of a non-dealer. EngineMaxDamage now gives the self-only buffs of members whose vortex counts to them (MaxDmgEffect.forVortex, shown as used on the PvE page). Probe stage 1208120 (user's team, Floral Ironspike dealer): ult 5,693,008 for any crys -> 5,868,914 none / 6,013,613 EX+Intensification+Heroic Grace / 6,027,963 EX+Towering+Intensification. Fixtures / mechanics 0 FAIL, type-check 242 unchanged. LUX_BENCH_VERSION 24.
- 2026-10-24: Vortex rules for the engine Max Damage (user's rules, app side, [APPROXIMATION]): a given vortex always pops (EngineMaxDamage.giveEffects sets RemainAttackCount 1, so the evaluated skill's first hit sets it off); a vortex user's vortex counts from one skill by default (vortexOffByDefault: dealer = Battle Skill's, other member = Ultimate's; the other is MaxDmgEffect.defaultOff, back on via MaxDmgOptions.included = the PvE page's toggle, saved in PvESetup.included). Best SA Team (EngineBestTeam): vortex users in support slots get Savior's Apostle + EX + Towering Offense++ + Dominant Blow++, a Debuffer's support-supports whatever their role, the highest ATK 5* support when none is available, and the portrait hint always. Probe stage 107208, Melodia + Aqua Tempest: Melodia ult 1,835,041 -> 1,602,870, Aqua Tempest ult 601,315 -> 835,586. Fixtures 0 FAIL, mechanics 0 FAIL, no type errors in the changed files. LUX_BENCH_VERSION 23.
- 2026-10-16 (3): PvE Max Damage assumed enemy-count conditions met, so Oracle Ray got her >=N-enemies DMG buffs and her <N-enemies extra hits together on every wave. EngineMaxDamage now evaluates AliveUnitCount (202, FriendTeam/OpponentTeam) against the wave / team size (BattleConditionParser.unitCountConditionsMet) for team effects (before laddering, so e.g. a crys ==N ladder keeps only the right rung) and the dealer's own skill rows. Oracle Ray ult per enemy 500,192 -> 375,144 (1 enemy) / 357,280 (5 enemies). Page hint text updated. Fixtures 12/12, mechanics 0 FAIL, type-check 232, sweep clean. LUX_BENCH_VERSION 22.
- 2026-10-16 (2): PvE Max Damage gave Scorchin' Summer Spike's Attacker-only / Boon-holder buffs to every dealer (user report: Glitterjoy Snow Globe). EngineMaxDamage now keeps start EachTarget role/element and active Self role/element/UniqueAbilityEffect conditions (keepHolderConditions) and reports reach only for states that are active on the holder. Probe: Glitterjoy ult crit 171,269 -> 122,837, Attacker dealer unchanged. Fixtures 12/12, checkMechanics 0 FAIL, app type-check 232 = baseline, maxDamageEngine sweep clean. LUX_BENCH_VERSION 21. Old models/MaxDamage (Fight Solver upper bound only) still assumes them met.
- 2026-10-16: 16 Oct download synced into base_data on claude/version-3.21.0 (Venusta Dissonanza: first STEP_UP_SKILL / CONSUME_SELF_HP / content 117 user; Score Attack 29 Sayaka (Anomalia), Link Raid Dessert Witch, Halloween reruns, Mirror Layers 116-120; report docs/versions/3.21.0/data-2026-10-16.md). Engine sweeps ok (Step-Up used on auto); manual menu offers Step-Up options (EngineBattle.decide); wiki condition_parser / wiki_helpers mirror the engine (117 ConsumedHp, STEP_UP_SKILL, CONSUME_SELF_HP, SWITCH_SKILL v1/v2, *_TURN_IMM v3), wikicheck SYNC COND check. Old src/models engine: Venusta deals 0 DMG there (Fight Solver only).
- 2026-10-15 (3): ran Il2CppDumper + Ghidra on the user's Windows desktop (File Explorer double-click on .bat launchers), re-ported src/engine to 3.21.0 (Step-Up skills, self HP cost, Link Raid linked HP, Magic Seal AI, 4,073 RVAs); newsletter rewritten for players; skill + runbook updated.
- 2026-10-15 (2): game 3.21.0 (scheduled run): GameAssembly code changed and moved (needs Il2CppDumper/Ghidra); metadata names Step-Up skills, CONSUME_SELF_HP, Link Raid EX character bonus, none used by data yet; no new content. Report/newsletter/idents in docs/versions/3.21.0 and E:\unpackedExedra\3.21.0\version_report. Branch claude/version-3.21.0.
- 2026-10-07 (3): PvE Simulator page: "Actions" card above the Fight Solver (`actionSteps` in PvESimulatorPage.vue): one scrolling row of the allies' inputs (Ult / Skill / Basic + picked target, extra actions marked), numbered like the timeline, R/Wave markers, pending decision chip, Copy as text. For replaying a run in game.
- 2026-10-07 (2): manual turn prompt: ultimates fired from it run before the turn unit's gauge reset, and the TimeForward between-acts requests (endless refill, Vanguard) run after each (`PvPTeam.betweenActsHook`, set in `PvPBattle.bindSnapshotHooks`), so an ult that wipes the minions keeps the turn. Fixture pve-rose-garden-own-ult-refill.json (fixtures 15/15). Also traced two reported tie orders: both were a missing Heroic Grace++ on Floral in the sim build.
- 2026-10-02 (2): scheduled task made manual; `unpack_version.sh` + senbei-linux unpack the Steam install in the VM; wiki condition_parser.py / wiki_helpers._formatValue updated (real content names, ids -> names, % units, 212/403/313-316, value slots) + `scripts/ai/wikicheck.py`; engine contents 28/30/212/403 (checkMechanics #14). The 2026-10-02 download (Aqua Tempest, Link Raid Darkness Witch, Sorana event) is in ma-ex-data manifests but NOT in base_data yet: report docs/versions/3.19.1/data-2026-10-02.md.
- 2026-10-02: game 3.19.1 (patch 2026-09-27): client code byte-identical to 3.19.0, only the version literal changed; master data diff 4ea7254^..HEAD (Metallicized Projectile, Solo Raid 7 Rose Garden Witch, Score Attack 28 Box Witch, LOCK_SPECIAL_ATTACK). Report + newsletter in E:\unpackedExedra\3.19.1\version_report and docs/versions/3.19.1. Engine: Magic Seal, conds 22/206/207/313/314/315/316, break rate 0 at start, IMM_SLIP_DMG burst (was misread as DOT immunity). New tools verdiff.py, disasm.py, smokeNew.ts; runbook VERSION_UPDATE.md.
- 2026-10-01 (11): main rebased onto claude/verify-priority-3.19 (old main kept as backup/main-pre-rebase; diverges from origin/main, needs a force push). Both sides had bumped LUX_BENCH_VERSION 4->5 independently: now 6.
- 2026-10-01 (10): BpCharger (basic +1, skill +2, GAIN_EP_* received +1) and IsReceivedRecovery on full-HP heals; checkMechanics #9. Replay: debugging/pvp-sim-Hollow-Woman-seed2405608212.json (Vinctio ults at actions 19, 32).
- 2026-10-01 (9): (claude/verify-priority-3.19) BP system: MaxBP units (Vinctio☆Magica, Metallicized Projectile) ult on BP (IsSpecialAttackPointMax), GAIN/LOSE_BP_FIXED implemented, EP/BP zeroed on death; BattleTimeline/export show a BP bar and charge (max 1000) as %. MECHANICS 10.
- 2026-10-01 (8): (claude/verify-priority-3.19) Max Damage stacked every rung of tier ladders (Focused Guard "N enemies",
  Light Chain Lv 1-5, Magic/token counts...) because it strips active conditions: now one rung per ladder
  (`ConditionTiers.ts`, `MaxDamage.assignTiers`), UI shows the others as "Other tier" (click = use that tier). Max Damage
  also never counted RCV_FINAL_DAMAGE: added. Engine itself was already right (probe of the user's export). LUX_BENCH_VERSION 5.
- 2026-10-01 (7): (claude/verify-priority-3.19) checked another session's 8 open assumptions in the decompile. Fixed: EachTarget
  given to every unit / falling back to the holder (now user-only, null = false, also for passives and heals); IS_ROLE /
  IS_ELEMENT NotEqual (set 349, skill detail 200600401, inverted before); team SP uncapped (now 0..6); vortex damage
  missing from the hit's notice (DMG 101 / team 304); enemy additional damage used the enemy's element (now none).
  Confirmed as implemented: per-target start conditions, additional damage on its giver, ailment prefix match.
  checkMechanics #4-#8 added. MECHANICS 2/6/10/13, PITFALLS, CODE_MAP.
- 2026-10-01 (6b, main): Kioku Grid bench support chart gets ST/Prox/AoE (1/3/5 enemies); bench allies aim single/proximity
  skills at the middle enemy (`PvPTeam.opponentTargetPolicy`). Max Damage applies enemy debuffs by range around the
  main target (was: every debuff on every enemy). Cache version 5.
- 2026-10-01 (7): Kioku Grid bench support chart gets ST/Prox/AoE (1/3/5 enemies); bench allies aim single/proximity
  skills at the middle enemy (`PvPTeam.opponentTargetPolicy`). Max Damage applies enemy debuffs by range around the
  main target (was: every debuff on every enemy). Cache version 5.
- 2026-10-01 (6): Kioku Grid bench Lux back to A5 max levels (user request); no-buff supports read about -3.5% in Average
  Damage from her A1 follow-up timing (hidden by the >1% support filter). Cache version 4.
- 2026-10-01 (5): engine: state active conditions see the processed target as EachTarget ("DMG to cursed enemies"
  now applies) [?]; additionalHit events got sourcePos/vortex. MaxDamage `enemyStates` (ailment conditions checked
  against them). Kioku Grid bench: ailment variants (support + attacker charts), dummies break gauge 1.
- 2026-10-01 (4): bench back to 500 AV; scripted play hooks `PvPTeam.allyActionPolicy` / `allyTargetPolicy` (+
  `KiokuState.skillStreak`) used by LuxBench only (Tenebrous Arcana skill x3 then basic, Thunder Torrent always skills
  the dealer); Kioku Grid bench results cached in localStorage with a Recalculate button.
- 2026-10-01 (3): Kioku Grid Average Damage = 1000 AV with SP topped up to 5 whenever time advances; neutral bench
  dealer is a Light Breaker unless the kit is limited to those. ~160 s single-thread for the full roster.
- 2026-10-01 (2): engine: IsElementType/IsRoleType conditions compared ids to names (never matched), and EACH_TARGET
  start conditions of friendly effects were checked on the caster only - both fixed (Attacker/element-only buffs now
  land). Max Damage: additional damage in the attacker's element, TSUBAME_LINK extra hit included. Lux bench dealer
  gets an element the support's kit isn't limited to. Fixtures 6/6, type-check 231.
- 2026-10-01: (claude/actor-skill-type-3.19) verified a report from another session in the decompile: state active conditions use each unit's ActiveConditionCheckDataBundle, filled by AbilityEffectLauncher.Triggering for the whole skill (0x1373550 / RemoveTransientData 0x17ec1f0), so ~1000 skill-type / IsActor gated states were never active in TS; ADDITIONAL_DAMAGE / TSUBAME_LINK are one hit per launch per opponent hit (not per row); Ether Blow = ActorSkillType "EtherBlow". Fixed engine + MaxDamage, added checkMechanics.ts, MECHANICS 2/6, PITFALLS, CODE_MAP.
- 2026-10-01: (main, uncommitted) PvE Max Damage: Switch Skill + Follow-up columns (strongest SWITCH_SKILL / ADDITIONAL_SKILL_ACT skill, EtherBlow = SkillType 5), switch-skill states added to Buffs & Debuffs; `BattleSnapshot.field` (zone owner + stock) shown and tinted in BattleTimeline. Known: Max Damage counts each DMG_RANDOM row as one v1 hit on every enemy and counts all its mutually exclusive conditional rows (Falsified Phenomena ult: 6 rows instead of 10 random hits), so random-hit skills are only approximate.
- 2026-10-02: Kioku Grid beta charts: Length toggle Fast/Medium/Slow = 5/10/100 turns (500/1000/10000 AV, setting
  `gridBenchSpeed`, default Fast; AV is in the cache setup key so each length is cached separately, MAX_SETUPS 24).
  Average Damage = one battle with expected crit damage (`BattleRng.expectedCrits`, [APPROXIMATION]); falls back to the
  10-seed mean when the battle rolls anything else or reads crits (CTD_UNIT_COUNT): 22/76 5* kits at 500 AV. Expected
  vs 10-seed mean within 1% (median 0.1-0.2%) for the rest. Dummy SPD 1 -> 0.1 (they acted at ~9999.99 AV in a Slow
  run). LUX_BENCH_VERSION 8. Fixtures/mechanics 24 PASS, type-check 229 = baseline. Probe: debugging/probeExpectedCrit.ts.
- 2026-10-01: Kioku Grid beta "(battle engine)" charts (LuxBench.ts + luxBenchWorker.ts); BattleEvent.sourcePos /
  vortex, BattleRng.draw hook + BattleOptions.rng, computeMaxDamage onlyPos, skill-detail index in getDetails /
  triggerFua (~5x faster sims). Fixtures 6/6, type-check 231 (baseline 232). No game-rule change.
- 2026-09-30 night: applied the 2026-09-27 stash, fixed a CsDecimal.fromInt crash (effect-value-scaled FIXED break states), finished the Solo Raid UI check, committed; MISSING_AND_UNCERTAIN.md revision 10.
- 2026-09-30 evening: rebased battle-engine-3.19 onto origin/main; Time Stop Strike Magic already right on the
  engine branch (bug only on main: AND of condition sets); added fixture time-stop-strike-magic.json + line checks
  in checkFixtures.ts.
- 2026-10-07 (solver): `SolverOptions.search` "best" (default on page + CLI `--search best|dfs`): global best-first heap on (dev, est), no beam pre-pass; "dfs" = old sweep. General tactic `spreadBreaks` (page Tactics > General, CLI `--break-spread`): soft `dev` penalty for breaking several enemies in one action / breaking while break-advance recipients (HASTE on break: Fatebloom A4, Heroic Grace) sit at 0 AV; wins/checkpoints never penalised. `maxBranch` job option (`--max-branch`). Rose Garden 1407105 case (debugging/solver-case): dfs 0 checkpoints vs best-first 23 in ~1.7k nodes. No game-rule change; fixtures not run (solver only), type-check: no errors in FightSolver*.
- 2026-10-07: Fight Solver UI: "Import tactics" (reads the Export tactics file or a bare {goals,strategies}); "Max depth" option
  (SolverOptions.maxDepth, CLI --max-depth: a node N decisions deep becomes a "cap" leaf). No game-rule change.
- 2026-09-30: built docs/ai + scripts/ai/xq.py; skills proposed; no engine change.
- 2026-09-27: kit mechanics + full Solo Raid (stash@{0}, unfinished).
- 2026-09-26: EX crys magic (trigger order, TurnNum), RNG modes, manual PvE, exports, ailments, summons, link HP,
  countdown, form change, heal/EP/roll formulas (commits on battle-engine-3.19).
- 2026-09-25/26: 3.19 decompile pipeline, decimal damage, break, passives rework, turn priority, Cutaway, PvE engine.
- 2026-10-30: PvE Simulator "Got less in game?" box above the Max Damage number: enter the damage seen in game (skill column, crit / no crit / not sure, all enemies or one) and it lists which of the buffs / debuffs Max Damage counts were probably missing (models/EngineDamageDiagnosis, app side only, no engine change). Candidates = the 'used' / 'partial' effect cards, off (vortex on chosen enemies: []) or at 1 / half stacks; each run alone through the page's own Max Damage (worker "variant", MaxDmgOptions.onlyColumn evaluates just that column), interchangeable ones (same type + same damage) merged as "or" alternatives, subsets of up to 4 ranked by an estimate (same abilityEffectType adds, types multiply) and the best 10 re-run together on the engine; "Apply" turns a row's effects off. Probe scripts/sim/probeDiagnosis.ts (bench stage, 28 candidates): the removed set comes back as an exact match in ~0.3 s. Fixtures 16/16, engine tsc 0.
- 2026-10-30 (2): Crisis wave 2 Max Damage showed 0: battle/EngineMaxDamage called `WaveTransition()` without `waveReferee.BeginTransition()`, so the battle stayed on wave 1 and no page enemy matched (every stage's later waves were affected, in Max Damage, the loadout search, "what was missing" and the Best Team Finder's stage scores). Now `enterWave` does BeginTransition -> WaveTransition -> result reset -> EndTransition as SoloGameDirectorBase.RunBattleToEnd. New: wave "phases" = the boss's forms (models/PvEBattle.wavePhases): PvE Simulator and the Best Team Finder's StageEnemySelector get a Phase row (Graffiti Witch Crisis wave 2: 1 start ATK 4200 / 2 from 70% ATK 4500 / 3 from 35% ATK 3800); the engine drops the boss's HP to the threshold and runs the game's own form change (ActExecutor.ExecuteModeChange), then the form's battle-start follow-ups that SUMMON (phase 2 starts with 2 summoned minions, 5 enemies); the other follow-ups (e.g. a 2-turn DMG dealt down on the team) are left out as at wave start [APPROXIMATION]. Saved PvE setups keep the phase. scripts/sim/checkWavePhases.ts: 4897 stage waves / 97 phases set up, 0 exceptions, wave starts == page lists. Fixtures 16/16, checkEngine321 pass, engine tsc 0, app type-check 222 (none in changed files). No src/engine change.
- 2026-11-11: PvE Simulator loadout search: portrait and support locks next to the crys locks (components/LockToggle, shared by all three; TeamSlot.portraitLocked / supportLocked, saved with the team in savedTeams). EngineAttackerLoadout.loadoutSearch takes `locks`: a locked portrait / support is the only option of its choice (ignored when the slot has none; a locked support that is also in the team is an error). App side only, no engine change.
