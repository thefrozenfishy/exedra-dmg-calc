<template>
    <div class="team-page">
        <h1 class="page-title">PvE Simulator</h1>

        <SavedTeamsPanel :saved="saved" />

        <section class="toolbar card share-card-actions">
            <div class="toolbar-left">
                <ImageActionsToolbar :target="() => shareCardRef!" filename="pve-simulator.png"
                    :export-options="exportOpts" :share-options="() => saved.shareOptions()"
                    :disabled="!teamKiokus.length" :share-handler="saved.generateShareUrl" share-label="Share team" />
            </div>
        </section>

        <!-- What the image export / share preview shows (hidden on the page). -->
        <div class="share-card-preview" ref="shareCardRef">
            <div class="share-header">
                <div class="share-stage">{{ stagePath(stageId) || 'No stage selected' }}</div>
                <div class="share-sub">{{ runSummary }}</div>
            </div>
            <div class="share-card-grid">
                <div v-for="(slot, index) in team.slots" :key="index" class="share-slot"
                    :class="{ 'share-slot-dealer': index === attackerIndex }">
                    <template v-if="slot.main">
                        <div v-if="index === attackerIndex" class="share-dealer-tag">Damage Dealer</div>
                        <div class="share-slot-top">
                            <div class="share-slot-kioku-image">
                                <img :src="kiokuImage(slot.main.id)" :alt="slot.main.name" />
                                <div class="share-overlay-badges">
                                    <span class="share-overlay-badge ascension">A{{ slot.main.ascension }}</span>
                                    <span class="share-overlay-badge heart">H{{ slot.main.heartphialLvl }}</span>
                                    <span class="share-overlay-badge magic">ML{{ slot.main.magicLvl }}</span>
                                    <span v-if="slot.main.rarity !== 3" class="share-overlay-badge special">SP{{
                                        slot.main.specialLvl
                                        }}</span>
                                </div>
                            </div>
                        </div>
                        <div class="share-slot-portrait-support">
                            <div v-if="slot.main.portrait" class="share-slot-portrait-block">
                                <img class="share-slot-portrait-icon" :src="portraitImage(slot.main.portrait)"
                                    :alt="slot.main.portrait" />
                                <div class="share-slot-label">{{ slot.main.portrait }}</div>
                            </div>
                            <div v-if="slot.support" class="share-slot-support-block">
                                <img class="share-slot-support-image" :src="kiokuImage(slot.support.id)"
                                    :alt="slot.support.name" />
                                <div class="share-slot-label">{{ slot.support.name }}</div>
                            </div>
                        </div>
                    </template>
                    <div v-else class="share-slot-empty">Empty</div>
                </div>
            </div>
            <div class="share-enemies-grid">
                <div v-for="(e, i) in enemyInfo" v-show="alive[i]" :key="e.id" class="share-enemy-slot">
                    <img class="share-enemy-img" :src="enemyImage(e.enemyMstId)" :alt="e.name" />
                    <div class="share-enemy-name">{{ e.name }}</div>
                    <div class="share-enemy-hp">HP {{ fmt(e.hp) }}<span v-if="e.gauges > 1"> ×{{ e.gauges }}</span>
                    </div>
                    <div class="share-enemy-toggles">
                        <span v-if="mainTargetIdx === i" class="share-chip">Target</span>
                        <span v-if="broken[i]" class="share-chip">Broken {{ breakRate[i] ?? e.maxRate }}%</span>
                    </div>
                </div>
            </div>
            <div class="share-results">
                <div v-if="dealer?.best" class="share-result">
                    <span class="share-result-label">Max damage · {{ dealer.name }} · {{ skillLabel(dealer.best)
                        }}</span>
                    <span class="share-result-value">{{ fmt(dealer.best.total.crit) }}</span>
                    <span class="share-result-sub">{{ fmt(dealer.best.total.avg) }} average</span>
                </div>
                <div v-if="battleResult || pending" class="share-result">
                    <span class="share-result-label">Battle simulator</span>
                    <span class="share-result-value" :class="pending ? 'waiting' : battleResult">{{ battleResultText
                        }}</span>
                    <span class="share-result-sub">after {{ actionCount }} action{{ actionCount === 1 ? '' : 's'
                        }}</span>
                </div>
            </div>
        </div>

        <!-- Stage -->
        <section class="card section-card">
            <h2 class="section-title">Stage</h2>
            <StagePicker v-model="stageId" />

            <StageWaveRows :s="stageView" :wiki-url="wikiUrl"
                wave-hint="Max Damage uses the enemies on the field when the selected wave starts; the battle simulator plays every wave. Untick Alive on an enemy to leave it out of Max Damage entirely."
                phase-hint="Max Damage uses the selected form, with the enemies on the field when it comes in." />
        </section>

        <!-- Enemies, in the same 5 columns as the team below -->
        <div v-if="enemyInfo.length" class="enemies-block">
            <h2 class="section-title page-section-title">Enemies <span class="title-sub">· wave {{ waveIdx + 1 }}<template v-if="phases.length"> · phase {{ phase }}</template></span>
            </h2>
            <EnemyCards :s="stageView" />
            <EnemyBuffs :s="stageView" battles />

            <template v-for="row in extraEnemyRows" :key="row.title">
                <h3 class="enemy-row-title">{{ row.title }}</h3>
                <p class="enemy-row-hint">{{ row.hint }}</p>
                <div class="team-grid enemy-grid">
                    <div v-for="e in row.enemies" :key="e.id" class="enemy-card enemy-card-extra">
                        <div class="enemy-top">
                            <img class="enemy-img" :src="enemyImage(e.enemyMstId)" :alt="e.name" @error="hideImg" />
                            <div class="enemy-title">
                                <div class="enemy-name" :title="e.name">{{ e.name }}</div>
                                <div class="enemy-break">
                                    <template v-if="e.breakPoint > 0">Break {{ e.breakPoint }} · broken {{ e.initRate
                                        }}–{{ e.maxRate
                                        }}%</template>
                                    <template v-else>Can't be broken</template>
                                </div>
                            </div>
                        </div>
                        <div v-if="e.tag" class="enemy-tag">{{ e.tag }}</div>
                        <div class="enemy-stat-grid">
                            <div class="enemy-stat"><span class="enemy-stat-label">HP</span>
                                <span class="enemy-stat-value">{{ fmt(e.hp) }}<span v-if="e.gauges > 1" class="muted">
                                        ×{{ e.gauges
                                        }}</span></span>
                            </div>
                            <div class="enemy-stat"><span class="enemy-stat-label">ATK</span><span
                                    class="enemy-stat-value">{{
                                    fmt(e.atk) }}</span></div>
                            <div class="enemy-stat"><span class="enemy-stat-label">DEF</span><span
                                    class="enemy-stat-value">{{
                                    fmt(e.def) }}</span></div>
                            <div class="enemy-stat"><span class="enemy-stat-label">SPD</span><span
                                    class="enemy-stat-value">{{ e.spd
                                    }}</span></div>
                        </div>
                        <div v-if="e.weak.length" class="enemy-elements weak" title="Weak to">Weak
                            <img v-for="w in e.weak" :key="w" :src="`/exedra-dmg-calc/elements/${w}.png`" :alt="w"
                                :title="w" class="elem-icon" />
                        </div>
                        <!-- Every resisted element has the same rate, so one number covers them all. -->
                        <div v-if="e.resists.length" class="enemy-elements resist" title="Resists">Resist
                            <img v-for="r in e.resists" :key="r.el" :src="`/exedra-dmg-calc/elements/${r.el}.png`"
                                :alt="r.el" :title="r.el" class="elem-icon" />
                            −{{ e.resists[0].pct }}%
                        </div>
                    </div>
                </div>
            </template>
        </div>

        <!-- Team -->
        <h2 class="section-title page-section-title">Team</h2>
        <div class="team-grid">
            <div v-for="(slot, index) in team.slots" :key="index" class="team-slot"
                :class="{ dealer: attackerIndex === index, 'swap-source': swapSourceIndex === index }">
                <button type="button" class="dealer-slot-btn" :class="{ active: attackerIndex === index }"
                    :title="attackerIndex === index ? 'This member is the damage dealer' : 'Make this member the damage dealer'"
                    @click="attackerIndex = index">
                    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
                        <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"
                            fill="currentColor" />
                    </svg>
                </button>
                <button type="button" class="swap-slot-btn" :class="{ active: swapSourceIndex === index }"
                    :title="swapSourceIndex === null ? 'Select this member to swap position' : swapSourceIndex === index ? 'Cancel swap' : 'Swap position with the selected member'"
                    @click="handleSwapClick(index)">
                    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
                        <path d="M6 3L2 7l4 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"
                            stroke-linejoin="round" />
                        <path d="M2 7h13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"
                            stroke-linejoin="round" />
                        <path d="M18 21l4-4-4-4" fill="none" stroke="currentColor" stroke-width="2"
                            stroke-linecap="round" stroke-linejoin="round" />
                        <path d="M22 17H9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"
                            stroke-linejoin="round" />
                    </svg>
                </button>
                <h3 class="slot-title">
                    {{ index === attackerIndex ? 'Damage Dealer' : `Member ${index < attackerIndex ? index + 1 : index}`
                        }}
                    <AttackerOptimizer v-if="index === attackerIndex" :busy="loadoutBusy"
                        :disabled="!slot.main || !wave.length"
                        disabled-title="Pick a damage dealer and a stage first"
                        max-title="Find the best portrait, support & crystalis for the damage dealer (highest crit damage in Max Damage, on this wave)"
                        avg-title="Find the best portrait, support & crystalis for the damage dealer (highest average damage in Max Damage, on this wave)"
                        @optimize="optimizeAttackerLoadout" />
                </h3>
                <div v-if="index === attackerIndex && loadoutBusy" class="loadout-progress">
                    <span>Testing loadouts · {{ loadoutProgress.done }} / {{ loadoutProgress.total }}</span>
                    <button type="button" class="link-btn" @click="cancelLoadoutSearch">Cancel</button>
                </div>
                        <CharacterEditor :index="index" :slot="slot" :setMain="team.setMain"
                            :setSupport="team.setSupport" keep-overrides
                            :extraData="slotStats(index)" />
            </div>
        </div>

        <!-- Max damage -->
        <section class="card section-card">
            <h2 class="section-title">Max Damage <span v-if="maxDmgBusy" class="title-sub">· calculating…</span></h2>
            <p class="hint-text">The best case against wave {{ waveIdx + 1 }}<template v-if="phases.length">, phase {{ phase }}</template>: every buff and debuff listed under "Buffs
                &amp; Debuffs" below is active at the same time, at full stacks, with its conditions met. Effects that
                can't count together count once, whichever gives the most damage: tiers that exclude each other (like
                Light Chain Lv 1-5), and the same kind of buff from a skill
                and the switch skill replacing it, or from different follow-ups. Each skill is then launched in the
                game's battle code against this wave.</p>

            <p v-if="!teamKiokus.length" class="empty-hint">Add team members to calculate damage.</p>
            <template v-else-if="maxDmg">
                <!-- What was missing: the damage seen in game -> which buffs / debuffs taken away give it -->
                <div v-if="diagColumns.length" class="diag-block">
                    <div class="diag-head">
                        <span class="diag-title">Got less in game?</span>
                        <span class="diag-sub">Enter the damage you saw and find which buffs / debuffs were probably
                            missing.</span>
                    </div>
                    <div class="diag-fields">
                        <label class="field"><span class="field-label">In-game damage</span>
                            <input v-model.number="diagObserved" class="num diag-input" type="number" min="0" step="1"
                                placeholder="e.g. 1234567" @keydown.enter="runDiagnosis" /></label>
                        <div class="field"><span class="field-label">Skill</span>
                            <div class="diag-chips">
                                <button v-for="c in diagColumns" :key="c.id" type="button" class="chip"
                                    :class="{ active: diagColumnId === c.id }" @click="diagColumnId = c.id">{{ c.text }}</button>
                            </div>
                        </div>
                        <div class="field"><span class="field-label">Hit</span>
                            <SegmentedToggle v-model="diagHit" :options="DIAG_HIT_OPTIONS" />
                        </div>
                        <div v-if="maxDmg.enemies.length > 1" class="field"><span class="field-label">Damage on</span>
                            <div class="diag-chips">
                                <button type="button" class="chip" :class="{ active: diagEnemy === 'all' }"
                                    title="Summed over every enemy the skill hits" @click="diagEnemy = 'all'">All enemies</button>
                                <button v-for="(en, i) in maxDmg.enemies" :key="i" type="button" class="chip"
                                    :class="{ active: diagEnemy === i }" @click="diagEnemy = i">{{ i + 1 }}. {{ en.name }}</button>
                            </div>
                        </div>
                        <div class="diag-actions">
                            <button v-if="!diagBusy" type="button" class="btn btn-accent"
                                :disabled="!(diagObserved > 0) || maxDmgBusy" @click="runDiagnosis">Find what was missing</button>
                            <template v-else>
                                <span class="diag-progress">Testing · {{ diagProgress.done }} / {{ diagProgress.total }}</span>
                                <button type="button" class="link-btn" @click="cancelDiagnosis">Cancel</button>
                            </template>
                        </div>
                    </div>
                    <div v-if="diagResult" class="diag-results" :class="{ stale: diagStale }">
                        <p v-if="diagStale" class="diag-note diag-stale">These results are for the setup before your last
                            change. Click "Find what was missing" again to update them.</p>
                        <p v-if="diagResult.aboveMax" class="diag-note">{{ fmt(diagResult.observed) }} is more than this
                            page's Max Damage ({{ diagBaseText }}): nothing missing explains it. Check the levels, crystalis,
                            portraits and supports in the team, the stage and the wave, or whether it was a crit.</p>
                        <p v-else-if="diagResult.atMax" class="diag-note">{{ fmt(diagResult.observed) }} is this page's
                            Max Damage ({{ diagBaseText }}): nothing looks missing.</p>
                        <p v-else-if="!diagResult.rows.length" class="diag-note">No combination of up to 4 missing
                            buffs / debuffs gives {{ fmt(diagResult.observed) }} (Max Damage: {{ diagBaseText }}).</p>
                        <template v-else>
                            <p class="diag-note">Max Damage: {{ diagBaseText }}. Closest matches, best first (each
                                row run in the game's battle code with those effects taken away):</p>
                            <div v-for="(r, i) in diagRows" :key="i" class="diag-row"
                                :class="{ exact: Math.abs(r.diff) < 0.002 }">
                                <div class="diag-missing">
                                    <span v-for="(c, k) in r.missing" :key="c.id" class="diag-effect"
                                        :class="c.side === 'ally' ? 'diag-buff' : 'diag-debuff'"
                                        :title="r.alternatives[k].length ? 'Changes the damage exactly as much as: ' + r.alternatives[k].map(a => a.label).join(', ') : undefined">{{
                                            c.label }}<span v-if="r.alternatives[k].length" class="diag-alt"> or {{
                                            r.alternatives[k].map(a => a.label).join(' or ') }}</span></span>
                                </div>
                                <div class="diag-numbers">
                                    <span class="diag-dmg">{{ fmt(r.damage) }}</span>
                                    <span class="diag-hit">{{ r.hit === 'crit' ? 'crit' : 'no crit' }}</span>
                                    <span class="diag-diff" :title="'Compared with ' + fmt(diagResult.observed)">{{
                                        Math.abs(r.diff) < 0.002 ? 'match' : signedPct(r.diff * 100) }}</span>
                                    <button type="button" class="link-btn" title="Turn these off in Buffs & Debuffs below"
                                        @click="applyDiagnosis(r)">Apply</button>
                                </div>
                            </div>
                            <p class="diag-foot">Only buffs and debuffs Max Damage counts are tested (off, or at fewer
                                stacks). A close match is a likely answer, not a certain one: different effects can
                                add up to the same number.</p>
                        </template>
                    </div>
                </div>

                <div v-if="dealer?.best" class="result-block">
                    <div class="result-label">{{ dealer.name }} · {{ skillLabel(dealer.best) }}</div>
                    <div class="result-value">{{ fmt(dealer.best.total.crit) }} <span class="result-unit">if it
                            crits</span></div>
                    <div class="result-sub">{{ fmt(dealer.best.total.normal) }} without a crit · {{
                        fmt(dealer.best.total.avg) }}
                        on average at {{ dealer.best.critChance.toFixed(1) }}% crit rate</div>
                </div>

                <div class="sa-block">
                    <div class="sa-score-row" :title="saScoreTitle">
                        <span class="sa-score-label">Score Attack score (estimate)</span>
                        <span class="sa-score-value">{{ saScore }}</span>
                    </div>
                    <p v-if="!isScoreAttack" class="sa-hint">This stage is not a Score Attack stage; the score
                        uses {{ dealer?.name ?? 'the dealer' }}'s crit damage above with the numbers below.</p>
                    <div class="sa-fields">
                        <div v-if="saStageScore" class="field"
                            title="From the master data: the stage's fixed difficulty score, else the table value for its rank; the multiplier is the rank's difficulty coefficient">
                            <span class="field-label">Difficulty score ({{ saStageScore.isEx ? 'EX' : `rank ${saStageScore.difficulty}` }})</span>
                            <span>{{ saStageScore.difficultyScore.toLocaleString() }} · ×{{ saStageScore.coefficient.toFixed(2) }}</span></div>
                        <label v-else class="field"
                            title="To find: check the final score screen. This changes for each difficulty">
                            <span class="field-label">Difficulty score</span>
                            <input v-model.number="difficultyScore" type="number" /></label>
                        <label class="field"><span class="field-label" title="As shown on the result screen (rounded up there; the score uses it rounded down)">HP remaining (%)</span>
                            <input v-model.number="hpPercentTeam" type="number" step="1" min="0" max="100" /></label>
                        <label class="field"><span class="field-label">Turns</span>
                            <input v-model.number="saTurns" type="number" step="1" min="1" max="16" /></label>
                        <label class="field"
                            title="Damage per Max DMG point: (DMG shown under Max DMG) / (Max DMG points) on a result screen. Differs per Score Attack (e.g. 56, 140; Box Witch EX 9.5)">
                            <span class="field-label">Score multiplier</span>
                            <input v-model.number="scoreMultiplier" type="number" step="0.1" min="0" /></label>
                    </div>
                </div>

                <div class="table-wrap">
                    <table class="dmg-table">
                        <thead>
                            <tr>
                                <th>Member</th>
                                <th v-for="col in visibleDmgCols" :key="col.label" :title="col.title">{{ col.label }}
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-for="m in maxDmg.members" :key="m.pos" :class="{ dealer: m.pos === dealerPos }">
                                <td>
                                    <div class="member-cell">
                                        <img v-if="memberId(m.pos)" class="member-thumb"
                                            :src="kiokuImage(memberId(m.pos)!)" :alt="m.name" />
                                        <span>{{ m.name }}</span>
                                        <span v-if="m.pos === dealerPos" class="dealer-badge">Dealer</span>
                                    </div>
                                </td>
                                <td v-for="col in visibleDmgCols" :key="col.label">
                                    <template v-if="col.get(m)">
                                        <div :title="perEnemyTitle(col.get(m)!)" class="dmg-crit">{{
                                            fmt(col.get(m)!.total.crit) }}</div>
                                        <div class="dmg-sub">{{ fmt(col.get(m)!.total.normal) }} · avg {{
                                            fmt(col.get(m)!.total.avg) }}</div>
                                        <div v-if="col.get(m)!.name || col.get(m)!.note" class="dmg-name">{{
                                            col.get(m)!.name }}<span v-if="col.get(m)!.note" class="dmg-note">{{
                                                col.get(m)!.name ? ' · ' : '' }}{{ col.get(m)!.note }}</span></div>
                                    </template>
                                    <span v-else class="muted">–</span>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
                <p class="table-note">Big number: every hit crits. Below: no crits · average. Totals are summed over
                    every
                    enemy the skill hits; hover a value for the per-enemy split. Switch Skill and Follow-up show the
                    strongest one
                    the
                    member has.</p>
            </template>
        </section>

        <!-- Buffs & debuffs used by Max Damage, by where they come from -->
        <div v-if="maxDmg && maxDmg.effects.length" class="effects-block">
            <h2 class="section-title page-section-title">Buffs &amp; Debuffs</h2>
            <p class="hint-text">Every buff and debuff your team gives, grouped by what applies it. Max Damage counts
                the
                ones that are on: buffs on {{ dealerName }} (green) and debuffs on the enemies (red). Click one to turn
                it off
                or back on; lower its stacks to use fewer. Tiered effects and alternatives count one at a time (the one that gives the most damage):
                click another one to use it instead. A vortex always pops here, and a vortex user's vortex counts from one
                skill only: the Battle Skill's when they deal the damage, the Ultimate's otherwise (the other is off; click
                it to turn it on). On a wave with several enemies, the numbers on a vortex pick which enemies it is on; on a single-target buff, the portraits on a skill's top single-target buff pick which allies get all of that skill's single-target buffs (the dealer by default; another member's vortex / DoT damage uses its own buffs, and "while it has X" buffs follow X). A popped vortex or DoT deals its damage with its owner's own ATK and DMG buffs, so
                those count too ("Show support buffs" shows them in blue).</p>

            <div class="effects-summary">
                <span class="legend legend-buff">{{ effectCounts.buff }} buff{{ effectCounts.buff === 1 ? '' : 's' }} on
                    {{
                    dealerName }}</span>
                <span class="legend legend-debuff">{{ effectCounts.debuff }} debuff{{ effectCounts.debuff === 1 ? '' :
                    's' }}
                    on the enemies</span>
                <span v-if="effectCounts.off" class="legend legend-off">{{ effectCounts.off }} turned off</span>
                <button v-if="excluded.size || included.size || stacks.size || ailmentsOff.size || Object.keys(vortexEnemies).length || Object.keys(allyTargets).length" type="button" class="link-btn" @click="resetEffects">Reset
                    to the defaults</button>
                <span v-if="effectCounts.support && showSupportBuffs" class="legend legend-support">{{ effectCounts.support }}
                    support buff{{ effectCounts.support === 1 ? '' : 's' }}</span>
                <label v-if="effectCounts.support" class="chip" :class="{ active: showSupportBuffs }"
                    title="Self-only buffs of members whose vortex / DoT damage counts here: a vortex or popped DoT deals its damage with its owner's ATK and DMG buffs, so these are on the owner, not on the damage dealer. They count whether shown or not.">
                    <input type="checkbox" v-model="showSupportBuffs" /> Show support buffs
                </label>
                <label v-if="effectCounts.na" class="chip" :class="{ active: showUnreachable }"
                    title="Effects that only affect their own caster, or are limited to other elements/roles">
                    <input type="checkbox" v-model="showUnreachable" /> Show {{ effectCounts.na }} that can't reach {{
                    dealerName
                    }} or the enemies
                </label>
            </div>

            <!-- ailments the team inflicts: turn one off when it missed (MaxDmgOptions.ailmentsOff) -->
            <div v-if="teamAilments.length" class="ailment-row">
                <span class="ailment-row-label" title="Ailments your team inflicts that can land on these enemies. Turn one off when it missed: its effects and everything that needs it on the enemies stop counting.">Ailments on the enemies</span>
                <button v-for="a in teamAilments" :key="a.type" type="button" class="chip ailment-chip" :class="{ active: a.on }"
                    :title="a.on ? `${a.label} is on the enemies: click if it missed (its effects and everything that needs it stop counting)` : `${a.label} missed: click to put it back`"
                    @click="toggleAilment(a.type)">
                    <img :src="`/exedra-dmg-calc/aliments/${a.label}.png`" :alt="a.label" class="ailment-icon" @error="($event.target as HTMLImageElement).style.display = 'none'" />
                    <span :class="{ struck: !a.on }">{{ a.label }}</span>
                </button>
            </div>

            <div v-for="sec in effectSections" :key="sec.source" class="fx-section">
                <div class="fx-section-head">
                    <span class="fx-section-title">{{ sec.source }}</span>
                    <span class="fx-section-count">{{ sec.onCount }} of {{ sec.total }} on</span>
                    <button v-if="sec.total > 1" type="button" class="link-btn"
                        @click="setSectionOn(sec.toggleable, sec.onCount < sec.total)">{{ sec.onCount < sec.total
                            ? 'Turn all on' : 'Turn all off' }}</button>
                </div>
                <template v-for="row in sec.rows" :key="row.side">
                    <h4 class="fx-row-title" :class="row.side === 'ally' ? 'fx-row-buffs' : 'fx-row-debuffs'">{{
                        row.title }}</h4>
                    <!-- One cell per team slot, in the same columns as the team. -->
                    <div class="team-grid fx-grid">
                        <div v-for="(cell, slot) in row.cells" :key="slot" class="fx-cell">
                            <div v-if="cell.length" class="fx-cell-head">
                                <img v-if="team.slots[slot]?.main" class="fx-thumb"
                                    :src="kiokuImage(team.slots[slot].main!.id)" :alt="cell[0].casterName" />
                                <span class="fx-caster">{{ cell[0].casterName }}</span>
                            </div>
                            <div v-for="e in cell" :key="e.key" class="fx-card"
                                :class="[e.side === 'ally' ? 'fx-buff' : 'fx-debuff', e.forOwner ? (e.side === 'ally' ? 'fx-support-buff' : 'fx-support-debuff') : '', `fx-${e.status}`]"
                                :title="e.status === 'na' ? e.statusText : e.status === 'alt' ? `${e.type}\nClick to use this tier instead` : `${e.type}\nClick to turn ${e.status === 'off' ? 'on' : 'off'}`"
                                @click="e.status !== 'na' && toggleCard(e)">
                                <div class="fx-effect">
                                    <span class="fx-name">{{ e.name }}</span>
                                    <span v-if="e.value" class="fx-value">{{ e.value }}</span>
                                </div>
                                <div v-if="e.rate !== 1 && e.value" class="fx-rate"
                                    :title="`${e.casterName}'s ${e.side === 'ally' ? 'buff' : 'debuff'} strength multiplies this effect's value`">
                                    ×{{ +e.rate.toFixed(2) }} from {{ e.side === 'ally' ? 'buff' : 'debuff' }} strength
                                </div>
                                <div v-if="e.description" class="fx-desc">{{ e.description }}</div>
                                <!-- vortex: which enemies it is on (default: where its range reaches; pick any) -->
                                <div v-if="e.vortex && e.status !== 'na' && (maxDmg?.enemies.length ?? 0) > 1" class="fx-enemies" @click.stop>
                                    <span class="fx-enemies-label">On</span>
                                    <button v-for="(en, i) in maxDmg!.enemies" :key="i" type="button" class="fx-enemy"
                                        :class="{ on: e.status !== 'off' && e.onEnemies.includes(i) }"
                                        :title="`${en.name}: click to ${e.status !== 'off' && e.onEnemies.includes(i) ? 'take this vortex off it' : 'put this vortex on it'}`"
                                        @click="toggleVortexEnemy(e, i)">{{ i + 1 }}</button>
                                </div>
                                <!-- single-target ally buff: which allies get it (default: the dealer; pick any) -->
                                <div v-if="e.allyPick && e.status !== 'na' && (maxDmg?.members.length ?? 0) > 1" class="fx-enemies" @click.stop>
                                    <span class="fx-enemies-label">On</span>
                                    <button v-for="m in maxDmg!.members" :key="m.pos" type="button" class="fx-enemy fx-ally"
                                        :class="{ on: e.status !== 'off' && e.onAllies.includes(m.pos) }"
                                        :title="`${m.name}${m.pos === dealerPos ? ' (damage dealer)' : ''}: click to ${e.status !== 'off' && e.onAllies.includes(m.pos) ? 'take this buff away' : 'give this buff to it too'}`"
                                        @click="toggleAllyTarget(e, m.pos)">
                                        <img v-if="memberId(m.pos)" class="fx-ally-thumb" :src="kiokuImage(memberId(m.pos)!)" :alt="m.name" />
                                        <span v-else>{{ m.pos + 1 }}</span>
                                    </button>
                                </div>
                                <!-- skill detail id (click to copy) and condition set ids: rows with the same text differ here -->
                                <div class="fx-meta">
                                    <span v-for="id in e.ids" :key="id" class="fx-id" title="Skill detail id: click to copy"
                                        @click.stop="copyId(id)">{{ id }}</span>
                                    <span v-if="e.startConds.length" class="fx-cond" title="Start condition set ids">S{{ e.startConds.join(' / ') }}</span>
                                    <span v-if="e.activeConds.length" class="fx-cond" title="Active condition set ids">A{{ e.activeConds.join(' / ') }}</span>
                                    <span v-if="e.keys.length > 1" class="fx-cond"
                                        :title="`${e.keys.length} effects that add to one stack counter in battle: shown and toggled as one`">{{ e.keys.length }} merged · {{ e.sources.join(' + ') }}</span>
                                </div>
                                <div class="fx-foot">
                                    <span class="fx-target">{{ e.statusText }}</span>
                                    <span class="fx-switch">{{ e.status === 'off' ? 'Off' : e.status === 'na' ? 'N/A' :
                                        e.status === 'alt' ? 'Other tier' : 'On' }}</span>
                                </div>
                                <label v-if="e.maxStacks > 1 && e.status !== 'na'" class="fx-stacks" @click.stop>
                                    Stacks <input class="num" type="number" min="0" :max="e.maxStacks" :value="e.stacks"
                                        @change="setCardStacks(e, Number(($event.target as HTMLInputElement).value))" />
                                    /
                                    {{ e.maxStacks }}
                                </label>
                            </div>
                        </div>
                    </div>
                </template>
            </div>
        </div>

        <!-- Stats for nerds: the engine's numbers behind the dealer's best Max Damage skill (collapsed by default) -->
        <section v-if="teamKiokus.length && wave.length" class="card section-card nerd-card">
            <button type="button" class="nerd-toggle" :aria-expanded="statsForNerds" @click="statsForNerds = !statsForNerds">
                <svg class="nerd-chevron" :class="{ open: statsForNerds }" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                    <path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
                <span class="section-title nerd-title">Stats for nerds</span>
                <span v-if="statsForNerds && nerdTrace" class="title-sub">· {{ dealerName }} · {{ nerdTrace.skill }}</span>
            </button>
            <template v-if="statsForNerds">
                <p class="hint-text">{{ dealerName }}'s strongest skill from Max Damage above, launched once more in the game's
                    battle code with every hit a crit, and what each step of the game's damage formula did to each hit
                    (break, DEF, DMG dealt, DMG taken, element resist, weak element, crit, ...). Stats are read with every
                    buff and debuff above given, just before the skill. A vortex or DoT popped by the skill goes through its
                    owner's stats, so it is listed under its owner.</p>
                <p v-if="!nerdTrace" class="empty-hint">{{ maxDmgBusy ? 'Calculating…' : 'Nothing to show: the damage dealer has no damaging skill here.' }}</p>
                <div v-else class="debug-sections">
                    <div v-for="sec in [{ label: 'DMG Calculation', cols: nerdCalc }, { label: 'Enemy Stats', cols: nerdEnemies }, { label: 'Kioku Stats', cols: nerdKioku }]"
                        :key="sec.label" class="debug-section-row">
                        <div class="debug-section-header">{{ sec.label }}</div>
                        <div class="debug-section-grid">
                            <div v-for="(col, i) in sec.cols" :key="i" class="debug-slot">
                                <h3 class="debug-slot-title">{{ col.title }}</h3>
                                <pre class="debug-pre">{{ col.text }}</pre>
                            </div>
                        </div>
                    </div>
                </div>
            </template>
        </section>

        <!-- Battle simulator -->
        <section class="card section-card battle-card">
            <h2 class="section-title">Battle Simulator</h2>
            <p class="hint-text">Plays the stage with the battle engine: enemy skills follow their skill rotation and
                conditions, enemies pick targets by role aggro, and later waves appear when a wave is cleared. Summons,
                boss
                form changes and Solo Raid linked HP / endless minions / countdowns are simulated.</p>

            <div class="sim-controls">
                <SegmentedToggle v-model="targetMode" :options="TARGET_MODE_OPTIONS" label="Control" />
                <p class="sim-hint">{{TARGET_MODE_OPTIONS.find(o => o.value === targetMode)?.title}}</p>
                <RngControls v-model:mode="rngMode" :seed="seed" :changed="changedRolls" :disabled="!canRun"
                    @update:seed="setSeed" @reset="resetRolls" />
                <div v-if="raid && partyBuffViews.length" class="party-buff-row">
                    <span class="party-buff-label">Party buff</span>
                    <div class="party-buff" :style="{ '--count': partyBuffViews.length }">
                        <SegmentedToggle v-model="partyBuffChoice" :options="partyBuffOptions" />
                        <div class="party-buff-effects">
                            <div v-for="p in partyBuffViews" :key="p.value" class="party-buff-col"
                                :class="{ active: p.value === partyBuffChoice }" @click="partyBuffChoice = p.value">
                                <div v-for="(line, i) in p.buffs" :key="i" class="party-buff-effect">{{ line }}</div>
                                <div v-if="p.charge" class="party-buff-charge">{{ p.charge }}</div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div v-if="raid" class="raid-panel">
                <div class="raid-head">
                    <span class="filters-heading">Solo Raid</span>
                    <span>Difficulty {{ raid.difficulty }} · {{ raid.limitRoundCount }}-round limit · attempt {{
                        raidAttempts.length + 1 }}</span>
                </div>
                <div class="raid-row">
                    <button class="btn" :disabled="!battle || !battle.isOver" @click="nextAttempt"
                        title="Start the next attempt from where this one ended: enemy HP, break gauges, turn gauges, the linked HP pool, the countdown and Vanguard points carry over (buffs and debuffs do not; the round count restarts)">Next
                        attempt (carry over)</button>
                    <button class="btn" :disabled="!raidAttempts.length" @click="resetAttempts">Back to attempt
                        1</button>
                    <span v-if="raidAttempts.length" class="row-hint">{{ raidAttempts.length }} earlier attempt{{
                        raidAttempts.length === 1 ? '' : 's' }} · linked HP / boss HP at the start of this one: {{
                            fmt(raidAttempts[raidAttempts.length - 1].linkHp) }}</span>
                </div>
            </div>

            <div v-if="linkRaid" class="raid-panel">
                <div class="raid-head">
                    <span class="filters-heading">Link Raid</span>
                    <span>Difficulty {{ linkRaid.difficulty }} · {{ linkRaid.limitRoundCount }}-round limit</span>
                </div>
                <div class="raid-row">
                    <label class="field" title="The boss's HP when you join: the raid's shared HP after the other participants' damage (empty = a fresh raid at full HP). Offline there are no other participants, so their damage does not come in during the battle.">
                        <span class="field-label">Boss HP at start</span>
                        <input v-model.number="linkRaidBossHp" type="number" min="1" :max="linkRaidFullHp"
                            :placeholder="String(linkRaidFullHp)" />
                    </label>
                    <span class="row-hint">of {{ fmt(linkRaidFullHp) }}</span>
                </div>
                <div v-if="linkRaidBonuses.length" class="raid-row">
                    <span class="row-hint">Season buffs (each applies to its role / element):</span>
                    <span v-for="b in linkRaidBonuses" :key="b" class="row-hint">· {{ b }}</span>
                </div>
            </div>

            <!-- after "Use" / a seed dot in Find ideal config: the team as it was before, to go back to -->
            <div v-if="linkRaid && actualChanges.length" class="actual-setup">
                <div class="actual-head">
                    <span class="filters-heading">Your own setup</span>
                    <span class="row-hint">the team was changed by "Use" in Find ideal config; your setup before that:</span>
                </div>
                <ul class="actual-list">
                    <li v-for="(line, i) in actualChanges" :key="i">{{ line }}</li>
                </ul>
                <div class="actual-actions">
                    <button class="btn btn-accent btn-sm" title="Put the team back as it was before the first Use" @click="restoreActual">↩ Restore my setup</button>
                    <button class="btn btn-sm" title="Keep the team as it is now and forget the saved setup" @click="actualTeam = null">Keep this</button>
                </div>
            </div>

            <LinkRaidConfigSearch v-if="linkRaid && canRun" :slots="configSearchSlots" :stage-id="stageId" :boss-hp="linkRaidStartHp" :boss-max-hp="linkRaidFullHp"
                :enemy-buffs="configSearchBuffs" :characters="characterStore.characters" @apply="applyConfig" @replay="replaySeed" />

            <div class="run-sim-row">
                <button class="btn btn-accent" @click="runSimulation" :disabled="!canRun">Run Simulation</button>
            </div>

            <div class="sim-tools">
                <label class="field inline"><span class="field-label">Turns</span>
                    <input v-model.number="simTurns" type="number" min="1" max="200" /></label>
                <button v-if="lastUsedPick" class="btn" @click="undoLastPick" :disabled="!canRun"
                    :title="`Forget your last pick (${lastUsedPick.label} → ${lastUsedPick.options?.[lastUsedPick.outcome as number]?.label ?? '?'}) and everything after it, then ask again`">Undo
                    last pick</button>
                <button v-if="pickCount" class="btn" @click="resetPicks" :disabled="!canRun"
                    title="Forget every decision you made and start the battle over">Reset {{ pickCount }} decision{{
                        pickCount
                    ===
                    1 ? '' : 's' }}</button>
                <button class="btn" @click="exportBattle" :disabled="!canRun"
                    title="Save the stage, team, control and RNG settings, every decision and the simulated sequence to a file">Export
                    to file</button>
                <button class="btn" @click="importInput?.click()"
                    title="Load stage, team, settings and decisions from an exported file and re-run the simulation">Import
                    file</button>
                <input ref="importInput" type="file" accept=".json,application/json" class="hidden-file"
                    @change="importBattle" />
            </div>

            <div v-if="pending || battleResult" class="sim-status">
                <span class="result-pill" :class="pending ? 'waiting' : battleResult">{{ battleResultText }}</span>
                <span v-if="!pending && battleResult && linkRaid && battle" class="row-hint"
                    title="MultiRaidGameDirector.TotalDamage: every damage value dealt to the boss (overkill included), what the game reports as this battle's damage">{{
                        fmt(battle.raidTotalDamage ?? 0) }} damage to the boss</span>
                <span v-if="!pending && battleResult && linkRaid && battle" class="row-hint"
                    title="The round of the last action and the AV spent in it, then the AV since the battle started">R{{
                        battle.currentRound }} of {{ linkRaid.limitRoundCount }} · {{ roundAvText(battle.currentRound, battle.elapsed)
                    }} ({{ battle.elapsed.toFixed(1) }} AV total)</span>
                <span v-if="!pending && battleResult && raid && battle" class="row-hint"
                    title="Approximation: 20 points per AV of elapsed time (the game computes the real score on the server)">{{
                        battle.teamPointsUsed.toLocaleString() }} team points used ({{ Math.round(battle.elapsed) }}
                    AV)</span>
            </div>

            <BattleTimeline :states="battleOutput" :show-sp="false" :rng-editable="rngMode === 'manual'"
                :crisis="crisisTimeline" show-av :show-total-av="!!linkRaid" @decide="onDecide" />
            <div v-if="pending" ref="pickPanel" class="pick-panel">
                <div class="pick-head">{{ pending.kind === 'target' ? 'Pick a target' :
                    pending.label.startsWith('Between') ?
                    'Fire an ultimate?' : 'Choose an action' }}
                    <span class="muted">· after action {{ actionCount }}</span>
                </div>
                <div class="pick-label">{{ pending.label }}</div>
                <div v-if="lastUsedPick" class="pick-undo muted small">
                    <span>Last pick: {{ lastUsedPick.label }} → <b>{{ lastUsedPick.options?.[lastUsedPick.outcome as
                        number]?.label ?? '?' }}</b></span>
                    <button type="button" class="btn" @click="undoLastPick"
                        title="Forget that pick and everything after it, then ask it again">Undo</button>
                </div>
                <div class="pick-options">
                    <button v-for="(o, i) in pending.options" :key="i" type="button" class="btn pick-btn"
                        @click="pickTarget(i)">
                        <span>{{ o.label }}</span>
                        <span v-if="hpOf(o.label)" class="muted small">{{ hpOf(o.label) }}</span>
                    </button>
                </div>
                <p class="muted small">Every decision can be changed later from that action's roll list; the battle then
                    re-runs
                    from the start. Decisions are saved with the team when a saved team is selected above.</p>
            </div>
        </section>

        <!-- Actions: the allies' inputs in order, one row, to replay the run in game -->
        <section v-if="actionSteps.some(x => !x.divider)" class="card section-card actions-card">
            <div class="actions-head">
                <h2 class="section-title">Actions</h2>
                <span class="muted small">your inputs in order · numbers match the timeline</span>
                <button class="btn" @click="copyActions" title="Copy the list as text">Copy</button>
            </div>
            <div ref="actionsRow" class="actions-row">
                <template v-for="(x, i) in actionSteps" :key="i">
                    <span v-if="x.divider" class="act-div">{{ x.divider }}</span>
                    <span v-else class="act-chip" :class="x.kind" :title="x.title"><b>{{ x.n }}</b>{{ x.text }}</span>
                </template>
                <span v-if="pendingStepText" class="act-chip next" :title="pending?.label">{{ pendingStepText }}</span>
            </div>
        </section>
    </div>
</template>

<script setup lang="ts">
import { computed, markRaw, nextTick, reactive, ref, shallowRef, watch, onBeforeUnmount, onMounted } from 'vue'
import { useTeamStore } from '../store/singleTeamStore'
import { useSetting } from '../store/settingsStore'
import CharacterEditor from '../components/CharacterEditor.vue'
import StagePicker from '../components/StagePicker.vue'
import BattleTimeline from '../components/BattleTimeline.vue'
import SegmentedToggle from '../components/SegmentedToggle.vue'
import RngControls from '../components/RngControls.vue'
import ImageActionsToolbar from '../components/ImageActionsToolbar.vue'
import SavedTeamsPanel from '../components/SavedTeamsPanel.vue'
import { useSavedTeams } from '../store/savedTeams'
import { PendingDecision, type RngDecision, type RngEvent, type RngMode } from '../models/BattleRng'
import { toast } from 'vue3-toastify'
import { TargetType, skillDetailId, type BattleSnapshot, type SkillDetail } from '../types/KiokuTypes'
import { stageWaves, summonTemplates, questStages, soloRaidInfo, isSoloRaidStage, multiRaidInfo, roundAvText } from '../models/PvE'
import { stageBattleType } from '../models/PvEBattle'
import passiveMstJson from '../assets/base_data/getPassiveSkillMstList.json'
import { getScoreAttackStage, scoreAttackStageScore, scoreAttackScoreParts, type ScoreAttackScoreInputs } from '../models/PvEScore'
import { isEffectValueType, type MaxDmgEffect, type MaxDmgResult, type MemberDamage, type SkillDamage } from '../models/MaxDamage'
import { buildSlotKioku, buildPvEExport, parsePvEExport, downloadText, exportToText, rekeyPicks, type PvEExport } from '../utils/pvpExport'
import { describePvESetup, sanitizePvESetup, stagePath, type PvESetup } from '../utils/pveSetup'
import { effectDescription, effectName, effectRestriction, effectValue } from '../utils/effectText'
import { actorSkillTypeRestriction, ailmentConditionValues } from '../models/BattleConditionParser'
import { portraits } from '../utils/helpers'
import { passiveDetailsByMstId } from '../utils/skillData'
import { EngineBattle, type RaidCarry } from '../battle/EngineBattle'
import { AILMENT_STATE } from '../battle/EngineBench'
import { Ailment } from '../types/enums'
import type { MaxDamageMessage, MaxDamageRequest } from '../workers/maxDamageWorker'
import { newMaxDamageWorker } from '../workers/newMaxDamageWorker'
import type { PvPKioku } from '../models/PvPKioku'
import AttackerOptimizer from '../components/AttackerOptimizer.vue'
import LinkRaidConfigSearch from '../components/LinkRaidConfigSearch.vue'
import { useCharacterStore } from '../store/characterStore'
import { EngineLoadoutPool, findBestAttackerLoadoutEngine, loadoutSearch, mainWithLoadout, slotsWithLoadout, type AttackerLoadoutRow, type LoadoutMode } from '../models/EngineAttackerLoadout'
import type { LoadoutContext, VariantContext } from '../workers/maxDamageWorker'
import { diagnoseDamage, EngineVariantPool, mergeChanges, type DiagnosisCandidate, type DiagnosisResult, type DiagnosisRow, type HitKind } from '../models/EngineDamageDiagnosis'
import type { TeamSlot } from '../types/BestTeamTypes'
import type { MaxDmgOptions } from '../models/MaxDamage'
import type { HitTrace } from '../battle/EngineDamageTrace'
import { crystalises } from '../utils/helpers'
import { wikiBattleUrl } from '../utils/wikiBattlePage'
import { useStageEnemies, enemyView } from '../composables/useStageEnemies'
import StageWaveRows from '../components/StageWaveRows.vue'
import EnemyCards from '../components/EnemyCards.vue'
import EnemyBuffs from '../components/EnemyBuffs.vue'

const team = useTeamStore()
const stageId = useSetting<number>('pveStageId', 982250)
const attackerIndex = useSetting('pveAttackerIndex', 2)

// Swap two members' positions (main + support). The damage dealer star follows its kioku.
const swapSourceIndex = ref<number | null>(null)
const swapSlots = (a: number, b: number) => {
    const { main: aMain, support: aSupport } = team.slots[a]
    const { main: bMain, support: bSupport } = team.slots[b]
    team.setMain(a, bMain)
    team.setSupport(a, bSupport)
    team.setMain(b, aMain)
    team.setSupport(b, aSupport)
    if (attackerIndex.value === a) attackerIndex.value = b
    else if (attackerIndex.value === b) attackerIndex.value = a
}
const handleSwapClick = (index: number) => {
    if (swapSourceIndex.value === null) swapSourceIndex.value = index
    else if (swapSourceIndex.value === index) swapSourceIndex.value = null
    else {
        swapSlots(swapSourceIndex.value, index)
        swapSourceIndex.value = null
    }
}
const scoreMultiplier = useSetting('scoreMultiplier', 35)
const saTurns = useSetting('turns', 3)
const hpPercentTeam = useSetting('hp_percentage_team', 20)
const difficultyScore = useSetting('difficulty_score', 6_000_000)
const simTurns = useSetting('pveSimTurns', 40)

const fmt = (n: number) => Math.round(n).toLocaleString()
const hideImg = (ev: Event) => { (ev.target as HTMLImageElement).style.visibility = 'hidden' }
const kiokuImage = (id: number) => `/exedra-dmg-calc/kioku_images/${id}_thumbnail.png`
const enemyImage = (enemyMstId: number) => `/exedra-dmg-calc/enemy/${enemyMstId}_thumbnail.png`
const portraitImage = (portrait: string) => portraits[portrait] ? `/exedra-dmg-calc/portrait_images/${portraits[portrait].resourceName}_thumbnail.png` : ''

// ---- stage / enemies ----
// Shared with the Highest Dmg Calc (composables/useStageEnemies, StageWaveRows, EnemyCards): wave, boss phase (Crisis
// "phase 1/2/3": Max Damage uses one form), adds summoned mid-fight (on the field), and per enemy alive / target / broken / rate.
const waveIdx = ref(0)
const phase = ref(1)
const se = useStageEnemies(stageId, waveIdx, phase)
const stageView = reactive(se)
const { waves, waveMeta, phases, wave, aliveWave, aliveInfo, alive, mainTargetIdx, broken, breakRate, enemyInfo, formLabel } = se
const wikiUrl = computed(() => stageId.value ? wikiBattleUrl(stageId.value) : undefined)
const currentPhase = () => se.phasePos.value
// Endless waves list more than 5 enemies: only 5 can be on the field, the rest come in as those are defeated.
// Summons are defined for the whole stage (identical templates shown once).
const extraEnemyRows = computed(() => {
    const backups = (waveMeta.value?.appearances ?? []).slice(wave.value.length).map(a => enemyView(a))
    const seen = new Set<string>()
    const summons = [...(stageId.value ? summonTemplates(stageId.value).values() : [])].map(a => enemyView(a)).filter(e => {
        const key = `${e.enemyMstId}:${e.hp}:${e.atk}:${e.def}:${e.spd}`
        return !seen.has(key) && !!seen.add(key)
    })
    const forms = (waveMeta.value?.modeChanges ?? []).filter(m => m.step !== currentPhase()).map(m => enemyView(m.appearance, formLabel(m)))
    return [
        { title: 'Other forms', enemies: forms, hint: 'The boss above changes form when its HP drops to each threshold, keeping its position. Pick a phase above to use another form in Max Damage.' },
        { title: 'Backups', enemies: backups, hint: 'Only 5 enemies can be on the field at once. These wait in the back and come in as the ones on the field are defeated. Not part of Max Damage.' },
        { title: 'Summons', enemies: summons, hint: 'Enemies that can be summoned during the battle. Not part of Max Damage, except the adds on the field above and the ones a boss form brings in when its phase starts (shown above when that phase is selected).' },
    ].filter(r => r.enemies.length)
})

// ---- team ----
// Members in slot order; an empty slot is skipped (quests can be played with fewer than 5).
const filledSlots = computed(() => team.slots.map((s, i) => [s, i] as const).filter(([s]) => !!s.main))
const teamKiokus = computed<PvPKioku[]>(() => {
    try {
        return filledSlots.value.map(([s]) => markRaw(buildSlotKioku(s)))
    } catch (e) {
        console.warn('Could not build team', e)
        return []
    }
})
// a member's battle stats at the start (SPD, initial AV, base ATK, ...) for the team editor, from the battle's first state
const slotStats = (index: number) => {
    const pos = filledSlots.value.findIndex(([, i]) => i === index)
    const u = pos >= 0 ? battleOutput.value[0]?.allies.team[pos] : undefined
    return u && u.name === team.slots[index]?.main?.name ? u : undefined
}
const dealerPos = computed(() => Math.max(0, filledSlots.value.findIndex(([, i]) => i === attackerIndex.value)))
const memberId = (pos: number) => filledSlots.value[pos]?.[0].main?.id

// ---- max damage ----
const excluded = reactive(new Set<string>())
// Effects that are off by default (MaxDmgEffect.defaultOff: a vortex user's other vortex) and were turned on.
const included = reactive(new Set<string>())
const stacks = reactive(new Map<string, number>())
// A vortex put on chosen enemies (effect key -> page enemy indexes, [] = off): replaces its default and on/off.
const vortexEnemies = reactive<Record<string, number[]>>({})
// A single-target ally buff (range 1) given to chosen allies (effect key -> team positions, [] = off) instead of the
// dealer only: another member's vortex / DoT damage uses that member's own buffs.
const allyTargets = reactive<Record<string, number[]>>({})
// Ailments the team inflicts that are turned off (they missed): Max Damage leaves out every effect of that ailment and
// everything that needs it on the enemies (MaxDmgOptions.ailmentsOff). Ailment state types ("CURSE_ATK", "WEAKNESS").
const ailmentsOff = reactive(new Set<string>())
const AILMENT_OF_STATE = Object.fromEntries(Object.entries(AILMENT_STATE).map(([a, t]) => [t, a as Ailment])) as Record<string, Ailment>
const ailmentText = (a: Ailment) => a === Ailment.WOUND ? 'Bleed' : a.charAt(0) + a.slice(1).toLowerCase()
// the ailments some member inflicts that can land on the wave (the row of toggles)
const teamAilments = computed(() => {
    const landable = new Set(se.ailments.value.map(a => AILMENT_STATE[a]))
    const types = new Set((maxDmg.value?.effects ?? []).filter(e => e.side === 'enemy' && landable.has(e.detail.abilityEffectType)).map(e => e.detail.abilityEffectType))
    return [...types].map(t => ({ type: t, ailment: AILMENT_OF_STATE[t], label: ailmentText(AILMENT_OF_STATE[t]), on: !ailmentsOff.has(t) }))
})
const toggleAilment = (t: string) => { if (ailmentsOff.has(t)) ailmentsOff.delete(t); else ailmentsOff.add(t) }
// the ailment turned off that an effect is, or needs on the enemies
function missedAilmentTypeOf(e: MaxDmgEffect): string | undefined {
    if (!ailmentsOff.size) return undefined
    if (ailmentsOff.has(e.detail.abilityEffectType)) return e.detail.abilityEffectType
    const needs = ailmentConditionValues([e.detail.startConditionSetIdCsv, e.detail.activeConditionSetIdCsv]).find(a => ailmentsOff.has(AILMENT_STATE[a]))
    if (needs) return AILMENT_STATE[needs]
    if (/^UNIQUE_/.test(e.detail.abilityEffectType)) {
        const text = effectDescription(e.detail)
        return [...ailmentsOff].find(t => AILMENT_WORD[AILMENT_OF_STATE[t]]?.test(text))
    }
    return undefined
}
const missedAilmentOf = (e: MaxDmgEffect) => { const t = missedAilmentTypeOf(e); return t && !/^UNIQUE_/.test(e.detail.abilityEffectType) ? ailmentText(AILMENT_OF_STATE[t]) : undefined }
// A unique debuff / buff whose text is a "when cursed" effect (e.g. Bebe-O'-Lantern's Candyholic, 12091003: "When
// cursed, decreases DEF by 15% ..."): with the ailment off that effect never happens, so the card shows off (user's
// call). The numbers already agree: the effect itself lives in other rows (her ability's 150381004 / 150381005, active
// condition "Candyholic + Curse"), which are off; the unique state stays given, as its own marker feeds effects that
// don't need the ailment (e.g. "while a Candyholic enemy is present", 150381002).
const AILMENT_WORD: Partial<Record<Ailment, RegExp>> = {
    [Ailment.CURSE]: /\bcurse/i, [Ailment.BURN]: /\bburn/i, [Ailment.POISON]: /\bpoison/i, [Ailment.WOUND]: /\bbleed/i,
    [Ailment.STUN]: /\bstun/i, [Ailment.WEAKNESS]: /\bweaken/i, [Ailment.VORTEX]: /\bvortex/i,
}
function withUniqueNote(e: MaxDmgEffect, st: { status: EffectStatus, statusText: string }) {
    if (st.status !== 'used' || !ailmentsOff.size || !/^UNIQUE_/.test(e.detail.abilityEffectType)) return st
    const text = effectDescription(e.detail)
    const a = [...ailmentsOff].map(t => AILMENT_OF_STATE[t]).find(a => a && AILMENT_WORD[a]?.test(text))
    return a ? { status: 'off' as EffectStatus, statusText: `Needs ${ailmentText(a)} on the enemies, which is turned off above: click to put it back` } : st
}
const isOffByDefault = (k: string) => !!maxDmg.value?.effects.find(x => x.key === k)?.defaultOff
// A rung of a tier ladder (MaxDmgEffect.tier, one rung counts at a time; the engine uses the rung that gives the most
// damage): clicking the rung in use turns the whole ladder off; clicking any other rung uses that one only.
const toggleEffect = (k: string) => {
    const e = maxDmg.value?.effects.find(x => x.key === k)
    // a vortex on chosen enemies: off everywhere, or (when off) on every enemy
    if (vortexEnemies[k]) {
        vortexEnemies[k] = vortexEnemies[k].length ? [] : (maxDmg.value?.enemies ?? []).map((_, i) => i)
        return
    }
    // single-target ally buffs given to chosen allies: the top card (the group's anchor) turns the whole skill off, or
    // (when off) back on the dealer; the others turn off / on one by one
    const g = e?.allyGroup
    if (g && allyTargets[g] && !excluded.has(k)) {
        if (k === g) allyTargets[g] = allyTargets[g].length ? [] : [dealerPos.value]
        else excluded.add(k)
        return
    }
    if (e?.tier) {
        const inUse = !excluded.has(k) && !e.tierUsed && !!e.reach
        if (inUse) e.tier.keys.forEach(key => excluded.add(key))
        else e.tier.keys.forEach(key => { if (key !== k) excluded.add(key); else excluded.delete(key) })
        return
    }
    if (isOffByDefault(k)) {
        excluded.delete(k)
        if (included.has(k)) included.delete(k); else included.add(k)
        return
    }
    if (excluded.has(k)) excluded.delete(k); else excluded.add(k)
}
const setStacks = (k: string, v: number, max: number) => {
    const n = Math.max(0, Math.min(max, Number.isFinite(v) ? v : max))
    if (n === max) stacks.delete(k); else stacks.set(k, n)
}
const resetEffects = () => {
    excluded.clear(); included.clear(); stacks.clear(); ailmentsOff.clear()
    for (const k of Object.keys(vortexEnemies)) delete vortexEnemies[k]
    for (const k of Object.keys(allyTargets)) delete allyTargets[k]
}
// One ally chip on the top single-target buff card of a skill: gives that skill's single-target buffs to that ally
// too, or takes them away.
function toggleAllyTarget(e: EffectView, i: number) {
    const on = new Set(e.status === 'off' ? [] : e.onAllies)
    if (on.has(i)) on.delete(i); else on.add(i)
    allyTargets[e.key] = [...on].sort((a, b) => a - b)
}
// One enemy chip of a vortex card: puts the vortex on that enemy or takes it off (starting from where it is now).
function toggleVortexEnemy(e: EffectView, i: number) {
    const on = new Set(e.onEnemies)
    if (on.has(i)) on.delete(i); else on.add(i)
    vortexEnemies[e.key] = [...on].sort((a, b) => a - b)
}

// Computed in a worker (workers/maxDamageWorker.ts: battle/EngineMaxDamage, the game's own battle code); the last
// result stays on screen while a new one is computed (`maxDmgBusy`).
const maxDmg = shallowRef<MaxDmgResult | undefined>()
const maxDmgBusy = ref(false)
let maxDmgWorker: Worker | undefined
let maxDmgReq = 0
// Solo Raid party buff (the battle's and Max Damage's)
const partyBuffId = useSetting<number>('pveRaidPartyBuff', 0)
// The page's Max Damage inputs (also the attacker loadout search's, so it scores what the panel shows).
function maxDmgOpts(): MaxDmgOptions {
    return {
        battleType: stageBattleType(stageId.value),
        excluded: new Set(excluded), included: new Set(included), stacks: new Map(stacks),
        vortexEnemies: JSON.parse(JSON.stringify(vortexEnemies)),
        allyTargets: JSON.parse(JSON.stringify(allyTargets)),
        ...se.maxDmgEnemyOpts(),
        // the ailments that can land on the wave: only those the team inflicts count (MaxDmgOptions.landableAilments)
        landableAilments: se.ailments.value.map(a => AILMENT_STATE[a]).filter(Boolean),
        ailmentsOff: [...ailmentsOff],
        partyBuffId: isSoloRaidStage(stageId.value) ? partyBuffId.value || undefined : undefined,
    }
}
const currentWaveIdx = () => se.wavePos.value
function requestMaxDamage() {
    if (!teamKiokus.value.length || !aliveWave.value.length) { maxDmg.value = undefined; maxDmgBusy.value = false; return }
    try {
        if (!maxDmgWorker) {
            maxDmgWorker = newMaxDamageWorker()
            maxDmgWorker.onmessage = (e: MessageEvent<MaxDamageMessage>) => {
                if (e.data.id !== maxDmgReq) return
                maxDmgBusy.value = false
                if (e.data.error) { console.warn('Max damage failed', e.data.error); maxDmg.value = undefined; return }
                maxDmg.value = markRaw(e.data.result!)
            }
            maxDmgWorker.onerror = (e) => { console.warn('Max damage worker failed', e.message); maxDmgBusy.value = false }
        }
        maxDmgBusy.value = true
        maxDmgWorker.postMessage({
            id: ++maxDmgReq,
            slots: JSON.parse(JSON.stringify(filledSlots.value.map(([s]) => s))),
            stageId: stageId.value, waveIdx: currentWaveIdx(), phase: currentPhase(),
            wave: JSON.parse(JSON.stringify(aliveWave.value)), dealerPos: dealerPos.value,
            opts: { ...maxDmgOpts(), trace: statsForNerds.value },
        } satisfies MaxDamageRequest)
    } catch (e) {
        console.warn('Max damage failed', e)
        maxDmgBusy.value = false
    }
}
// "Stats for nerds" (collapsed by default): the engine's damage steps for the dealer's best skill, recorded only while open
const statsForNerds = useSetting('pveStatsForNerds', false)
// a vortex's chosen enemies are indexes of the enemies alive: they start over when one dies / comes back
watch(alive, (a, old) => { if (old && a.length === old.length && a.some((x, i) => x !== old[i])) for (const k of Object.keys(vortexEnemies)) delete vortexEnemies[k] })
watch([teamKiokus, aliveWave, dealerPos, () => [...excluded], () => [...included], () => JSON.stringify(vortexEnemies), () => JSON.stringify(allyTargets), () => [...stacks], broken, breakRate, mainTargetIdx, partyBuffId, () => JSON.stringify(se.enemyBuffs.value), () => [...ailmentsOff]], requestMaxDamage, { deep: true, immediate: true })
watch(statsForNerds, open => { if (open && !maxDmg.value?.trace) requestMaxDamage() })
onBeforeUnmount(() => { maxDmgWorker?.terminate(); loadoutPool?.close() })
const dealer = computed(() => maxDmg.value?.members[dealerPos.value])
const dealerName = computed(() => dealer.value?.name ?? 'the damage dealer')
const skillOf = (m: MemberDamage, t: TargetType) => m.skills.find(s => s.type === t)
// Switch skill: the strongest skill a SWITCH_SKILL state swaps in (e.g. Falsified Phenomena's battle skill while her
// field is up). Follow-up: the strongest AdditionalSkill / Ether Blow the kit can trigger, on top of an action.
const dmgCols: { label: string, title?: string, get: (m: MemberDamage) => SkillDamage | undefined }[] = [
    { label: 'Ultimate', get: m => skillOf(m, TargetType.specialId) },
    { label: 'Battle Skill', get: m => skillOf(m, TargetType.skillId) },
    { label: 'Basic Attack', get: m => skillOf(m, TargetType.attackId) },
    { label: 'Switch Skill', title: 'A skill that replaces one of the above while its condition holds (e.g. while a field is up). Strongest one if there are several.', get: m => m.switchSkill },
    { label: 'Follow-up', title: 'Damage of one follow-up / Ether Blow, dealt on top of an action. Strongest one if there are several.', get: m => m.followUp },
]
// Hide a column when no team member has anything in it (e.g. no Switch Skills or Follow-ups in the team)
const visibleDmgCols = computed(() => dmgCols.filter(col => maxDmg.value?.members.some(m => col.get(m))))
const skillLabel = (s: SkillDamage) => s.name ? `${s.label} (${s.name})` : s.label
const perEnemyTitle = (s: SkillDamage) => s.perEnemy.map((x, i) => x.crit ? `${aliveInfo.value[i]?.name}: ${fmt(x.crit)} crit / ${fmt(x.normal)} / avg ${fmt(x.avg)}` : '').filter(Boolean).join('\n')

// ---- find best attacker loadout (models/EngineAttackerLoadout): portrait, support and crystalis of the damage dealer
// that give the highest Max Damage above (crit total, or average total), with everything else as on the page
const characterStore = useCharacterStore()
const loadoutBusy = ref(false)
const loadoutProgress = reactive({ done: 0, total: 0 })
let loadoutPool: EngineLoadoutPool | null = null
let loadoutCancelled = false
const cancelLoadoutSearch = () => { loadoutCancelled = true; loadoutPool?.close() }
const plain = <T,>(x: T): T => JSON.parse(JSON.stringify(x))
const loadoutText = (r: AttackerLoadoutRow) => [r.portrait, r.support?.name ?? 'no support',
    r.crysIds.map(id => crystalises[id]?.name ?? id).join(', ')].filter(Boolean).join(' · ')

async function optimizeAttackerLoadout(mode: LoadoutMode) {
    const slot = team.slots[attackerIndex.value]
    if (loadoutBusy.value || !slot?.main || !aliveWave.value.length) return
    const pos = dealerPos.value
    const slots = plain(filledSlots.value.map(([s]) => s)) as TeamSlot[]
    // what the panel shows now (the search fills empty sub crystalis with the defaults, so its start can differ)
    const d = maxDmg.value?.members[pos]
    const cols = d ? [...d.skills, ...(d.switchSkill ? [d.switchSkill] : [])] : []
    const nowValue = cols.length ? Math.max(...cols.map(c => mode === 'avg' ? c.total.avg : c.total.crit)) : undefined
    let search: ReturnType<typeof loadoutSearch>
    try {
        search = loadoutSearch(plain(slot.main), slot.support ? plain(slot.support) : undefined,
            slots.map(s => s.main!.name), plain(characterStore.characters.filter(c => c.enabled)), mode,
            { portrait: !!slot.portraitLocked, support: !!slot.supportLocked })
    } catch (e) {
        toast.error(String((e as Error)?.message ?? e), { position: toast.POSITION.TOP_RIGHT, icon: false })
        return
    }
    const context: LoadoutContext = { stageId: stageId.value, waveIdx: currentWaveIdx(), phase: currentPhase(), wave: plain(aliveWave.value), dealerPos: pos, opts: maxDmgOpts() }
    const pool = loadoutPool = new EngineLoadoutPool(context, undefined, err => console.warn('Loadout score failed', err))
    loadoutBusy.value = true
    loadoutCancelled = false
    loadoutProgress.done = 0
    loadoutProgress.total = 0
    try {
        const { rows } = await findBestAttackerLoadoutEngine(search, mode, l => pool.score(slotsWithLoadout(slots, pos, l)),
            (done, total) => { loadoutProgress.done = done; loadoutProgress.total = total }, () => loadoutCancelled)
        if (loadoutCancelled) return
        const best = rows[0]
        if (!best) {
            toast.error("Couldn't score any loadout for this damage dealer", { position: toast.POSITION.TOP_RIGHT, icon: false })
            return
        }
        // the team may have changed while searching: only apply to the same dealer
        const now = team.slots[attackerIndex.value]
        if (now?.main?.name !== slot.main.name) return
        const what = mode === 'avg' ? 'average' : 'crit'
        if (nowValue !== undefined && best.value <= nowValue) {
            toast.info(`The current loadout is already the best one found (${fmt(nowValue)} ${what} damage, ${rows.length} loadouts tested)`, { position: toast.POSITION.TOP_RIGHT, icon: false })
            return
        }
        const updated = mainWithLoadout(now.main, best)
        now.main.portrait = updated.portrait
        for (const [id, o] of Object.entries(updated.crysOptions)) {
            const cur = now.main.crysOptions[Number(id)]
            if (cur) { cur.useIndex = o.useIndex; cur.subCrys = o.subCrys }
            else now.main.crysOptions[Number(id)] = o
        }
        const supportChar = best.support && characterStore.characters.find(c => c.name === best.support!.name)
        if (supportChar) team.setSupport(attackerIndex.value, supportChar)
        toast.success(`${loadoutText(best)}: ${fmt(best.value)} ${what} damage${nowValue !== undefined ? ` (was ${fmt(nowValue)})` : ''}`, { position: toast.POSITION.TOP_RIGHT, icon: false })
    } finally {
        pool.close()
        if (loadoutPool === pool) loadoutPool = null
        loadoutBusy.value = false
    }
}

// ---- what was missing (models/EngineDamageDiagnosis): the damage seen in game for one of the dealer's skills -> which
// of the effects Max Damage counts (cards 'used' / 'partial' below) taken away give it, on the page's other choices
type DiagCandidate = DiagnosisCandidate & { side: 'ally' | 'enemy' }
const DIAG_HIT_OPTIONS = [
    { value: 'crit', label: 'Crit' }, { value: 'normal', label: 'No crit' },
    { value: 'either', label: 'Not sure', title: 'Try both: crit and no crit' },
] as const
const diagObserved = ref<number>(NaN)
const diagHit = ref<HitKind | 'either'>('crit')
const diagEnemy = ref<number | 'all'>('all')
const diagColumnId = ref('')
const diagBusy = ref(false)
const diagProgress = reactive({ done: 0, total: 0 })
const diagResult = shallowRef<(DiagnosisResult<DiagCandidate> & { observed: number, hit: HitKind | 'either' }) | undefined>()
let diagPool: EngineVariantPool | null = null
let diagCancelled = false
// The dealer's columns that can be checked (skills + switch skill; a follow-up comes on top of an action)
const diagColumns = computed(() => {
    const d = dealer.value
    if (!d) return []
    return [...d.skills, ...(d.switchSkill ? [d.switchSkill] : [])].filter(s => s.total.crit > 0)
        .map(s => ({ id: `${s.label}|${s.name ?? ''}`, text: skillLabel(s), label: s.label, name: s.name }))
})
watch(diagColumns, cols => {
    if (!cols.some(c => c.id === diagColumnId.value)) {
        const best = dealer.value?.best
        diagColumnId.value = cols.find(c => best && c.id === `${best.label}|${best.name ?? ''}`)?.id ?? cols[0]?.id ?? ''
    }
}, { immediate: true })
watch(() => maxDmg.value?.enemies.length ?? 0, n => { if (diagEnemy.value !== 'all' && diagEnemy.value >= n) diagEnemy.value = 'all' })
// Results are for the setup they were run on: a new Max Damage (team, wave, toggles, "Apply") marks them as older
const diagStale = ref(false)
watch(maxDmg, () => { if (!diagBusy.value && diagResult.value) diagStale.value = true })
// The closest rows only: within 1% of the in-game number, or twice as far off as the best row (at most 6)
const diagRows = computed(() => {
    const rows = diagResult.value?.rows ?? []
    const limit = Math.max(0.01, 2 * Math.abs(rows[0]?.diff ?? 0))
    return rows.filter(r => Math.abs(r.diff) <= limit).slice(0, 6)
})
const diagBaseText = computed(() => {
    const b = diagResult.value?.base
    if (!b) return ''
    return [b.crit !== undefined ? `${fmt(b.crit)} crit` : '', b.normal !== undefined ? `${fmt(b.normal)} no crit` : ''].filter(Boolean).join(' / ')
})

// Taking a card away: every effect of it off (a vortex on chosen enemies: off on all of them); a stackable one also at
// fewer stacks (1, and half).
function diagCandidates(): DiagCandidate[] {
    const out: DiagCandidate[] = []
    // an ailment the team inflicts that missed: everything of it and everything that needs it
    for (const a of teamAilments.value) if (a.on) out.push({
        id: `ailment:${a.type}`, group: `ailment:${a.type}`, side: 'enemy', bucket: `ailment|${a.type}`,
        label: `${a.label} missed (not on the enemies)`, change: { ailmentsOff: [a.type] },
    })
    for (const e of effectViews.value) {
        if (e.status !== 'used' && e.status !== 'partial') continue
        if (e.alwaysOn) continue // can't be missing in battle (alwaysOn)
        const who = `${e.casterName} ${e.source}`
        const what = `${e.name}${e.value ? ' ' + e.value : ''}`
        const vortexOff: Record<string, number[]> = {}
        const off: string[] = []
        for (const k of e.keys) { if (vortexEnemies[k]) vortexOff[k] = []; else off.push(k) }
        const bucket = `${e.type}|${e.side}`
        out.push({ id: `${e.key}:off`, group: e.key, side: e.side, bucket, label: `${what} (${who})${e.tierGroup ? ', lower tier' : ''}`, change: { excluded: off, vortexEnemies: vortexOff } })
        if (e.maxStacks > 1 && e.stacks > 1) {
            for (const n of [...new Set([1, Math.floor(e.stacks / 2)])].filter(n => n >= 1 && n < e.stacks)) {
                out.push({
                    id: `${e.key}:${n}`, group: e.key, side: e.side, bucket, label: `${e.name} at ${n}/${e.maxStacks} stacks (${who})`,
                    change: { stacks: e.keys.map((k, i) => [k, i ? 0 : n] as [string, number]) },
                })
            }
        }
    }
    return out
}

const cancelDiagnosis = () => { diagCancelled = true; diagPool?.close() }
async function runDiagnosis() {
    const col = diagColumns.value.find(c => c.id === diagColumnId.value)
    const observed = diagObserved.value
    if (diagBusy.value || !col || !(observed > 0) || !aliveWave.value.length) return
    const hit = diagHit.value
    const context: VariantContext = {
        slots: plain(filledSlots.value.map(([s]) => s)) as TeamSlot[], stageId: stageId.value, waveIdx: currentWaveIdx(), phase: currentPhase(),
        wave: plain(aliveWave.value), dealerPos: dealerPos.value, opts: { ...maxDmgOpts(), onlyColumn: col.label },
    }
    const pool = diagPool = new EngineVariantPool(context, undefined, err => console.warn('Damage check failed', err))
    diagBusy.value = true
    diagCancelled = false
    diagProgress.done = 0
    diagProgress.total = 0
    diagResult.value = undefined
    try {
        const r = await diagnoseDamage(diagCandidates(), { column: { label: col.label, name: col.name }, enemy: diagEnemy.value, hit, observed },
            c => pool.score(c), (done, total) => { diagProgress.done = done; diagProgress.total = total }, () => diagCancelled)
        if (diagCancelled) return
        if (!r) { toast.error("Couldn't evaluate this skill", { position: toast.POSITION.TOP_RIGHT, icon: false }); return }
        diagResult.value = { ...r, observed, hit }
        diagStale.value = false
    } finally {
        pool.close()
        if (diagPool === pool) diagPool = null
        diagBusy.value = false
    }
}
onBeforeUnmount(() => diagPool?.close())

// "Apply": the row's effects off (or at its stacks) in Buffs & Debuffs, so Max Damage shows that case
function applyDiagnosis(r: DiagnosisRow<DiagCandidate>) {
    const c = mergeChanges(r.missing.map(m => m.change))
    for (const k of c.excluded ?? []) { excluded.add(k); included.delete(k) }
    for (const [k, v] of Object.entries(c.vortexEnemies ?? {})) vortexEnemies[k] = v
    for (const [k, n] of c.stacks ?? []) stacks.set(k, n)
    for (const t of c.ailmentsOff ?? []) ailmentsOff.add(t)
    toast.info(`Turned off: ${r.missing.map(m => m.label).join(', ')}`, { position: toast.POSITION.TOP_RIGHT, icon: false })
}

// ---- stats for nerds: what the engine computed for the dealer's best skill (MaxDmgResult.trace)
const nerdTrace = computed(() => statsForNerds.value ? maxDmg.value?.trace : undefined)
const ELEMENT_NAMES: Record<number, string> = { 1: 'Flame', 2: 'Aqua', 3: 'Forest', 4: 'Light', 5: 'Dark', 6: 'Void' }
const elName = (e: number) => ELEMENT_NAMES[e] ?? (e ? `Element ${e}` : 'None')
const pct = (f: number) => `${+(f * 100).toFixed(1)}%`
const signedPct = (v: number) => `${v > 0 ? '+' : ''}${+v.toFixed(1)}%`
const line = (label: string, value: string | number) => `${label.padEnd(16)}- ${typeof value === 'number' ? fmt(value) : value}`
// Factors that apply per hit; a group shows "(varies)" when its hits differ.
const FACTORS: [string, (h: HitTrace) => number][] = [
    ['Break factor', h => h.breakFactor], ['DEF factor', h => h.defFactor], ['DMG dealt fact', h => h.giveFactor],
    ['DMG taken fact', h => h.receiveFactor], ['Elem res fact', h => h.resistFactor], ['Weak elem fact', h => h.weakFactor],
    ['Crit factor', h => h.critFactor], ['Difficulty fact', h => h.difficultyFactor], ['Final give fact', h => h.finalGiveFactor],
    ['Shield factor', h => h.shieldFactor],
]
const nerdCalc = computed(() => {
    const t = nerdTrace.value
    if (!t) return []
    return t.enemies.map((en, i) => {
        const hits = t.hits.filter(h => h.enemyIdx === i)
        const out: string[] = [line('Skill', t.skill)]
        // one block per attacker + kind of hit (a vortex / DoT goes through its owner's pipeline)
        const groups = new Map<string, HitTrace[]>()
        for (const h of hits) { const k = `${h.category} · ${h.attacker}`; groups.set(k, [...(groups.get(k) ?? []), h]) }
        for (const [k, g] of groups) {
            const h = g[0]
            const varies = (f: (x: HitTrace) => number) => g.some(x => Math.abs(f(x) - f(h)) > 1e-9) ? ' (varies)' : ''
            out.push('', `[${k}] ×${g.length}`)
            if (h.statType) out.push(line(`${h.statType} (buffed)`, h.atk ?? h.stat ?? 0))
            if (h.stat !== undefined && h.atk !== undefined && Math.round(h.stat) !== Math.round(h.atk)) out.push(line(`Base from ${h.statType}`, h.stat))
            if (h.def !== undefined) out.push(line('Enemy DEF', h.def))
            if (h.resist !== undefined) out.push(line('Elem resist', `${signedPct(h.resist)} (${elName(h.element)})`))
            for (const [label, f] of FACTORS) out.push(line(label, pct(f(h)) + varies(f)))
            g.forEach((x, n) => out.push(`  ${String(n + 1).padStart(2)}. ${x.power !== undefined ? `${pct(x.power).padStart(7)} ` : ''}base ${fmt(x.base)} → ${fmt(x.preCrit)}${x.crit ? ' → crit' : ''} = ${fmt(x.result)}`))
            out.push(line('Subtotal', g.reduce((s, x) => s + x.result, 0)))
        }
        const traced = hits.reduce((s, x) => s + x.result, 0)
        const dealt = t.dealt[i] ?? 0
        out.push('')
        if (dealt !== traced) out.push(line('Other (final..)', dealt - traced))
        out.push(line('Result', dealt))
        return { title: en?.name ?? aliveInfo.value[i]?.name ?? `Enemy ${i + 1}`, text: hits.length || dealt ? out.join('\n') : `${line('Skill', t.skill)}\n\nNot hit.` }
    })
})
const nerdEnemies = computed(() => {
    const t = nerdTrace.value
    if (!t) return []
    return t.enemies.map((en, i) => {
        if (!en) return { title: aliveInfo.value[i]?.name ?? `Enemy ${i + 1}`, text: '(not on the field)' }
        const brk = !en.canBreak ? "can't break" : en.broken ? `broken, ${en.breakRate}% DMG (max ${en.maxBreakRate}%)` : 'not broken'
        return {
            title: en.name, text: [
                line('Enemies alive', t.enemies.filter(Boolean).length),
                line('HP', en.hp),
                line('Base DEF', en.defBase),
                line('DEF (debuffed)', en.def),
                line('DEF change', en.defBase ? signedPct((en.def / en.defBase - 1) * 100) : '–'),
                line('Break', brk),
                line('Weak to', en.weakElements.length ? en.weakElements.map(elName).join(', ') : 'nothing'),
                line(`Res vs ${elName(t.dealer.element)}`, signedPct(en.resist)),
                line('Crit rate taken', signedPct(en.rcvCtr)),
                line('Crit DMG taken', signedPct(en.rcvCtd)),
                line('States on it', en.states),
            ].join('\n'),
        }
    })
})
const nerdKioku = computed(() => {
    const t = nerdTrace.value
    if (!t) return []
    return t.allies.map((u, pos) => {
        const k = teamKiokus.value[pos] as any
        const slot = filledSlots.value[pos]?.[0]
        const m = slot?.main
        const lines: string[] = []
        if (k && m) {
            const asc = k.ascension ?? 0
            lines.push(
                line('Kioku Lvl', k.kiokuLvl), line('Ascension', asc), line('Magic Lvl', k.magicLvl), line('Heartphial Lvl', k.heartphialLvl),
                line('Ult / Skill Lvl', `${k.specialLvl} / ${k.skillLvl}`), line('Ability / Basic', `${k.abilityLvl} / ${k.attackLvl}`),
                line('Portrait', m.portrait || 'none'),
                line('Support', slot?.support ? `${slot.support.name} (Lv ${k.support?.supportLvl ?? '?'})` : 'none'),
                line('Crystalis', ((k.inputCrysIDs ?? []) as number[]).map(id => crystalises[id]?.name ?? id).join(', ') || 'none'),
                '',
                line('Kioku ATK', Math.floor(k.kiokuAtk ?? 0)),
                line('Ascension ATK', Math.floor((k.kiokuAtk ?? 0) * 0.02 * asc)),
                line('Portrait ATK', k.portrait?.stats?.[5]?.atk ?? 0),
                line('Support ATK', Math.floor((k.support?.getBaseAtk?.() ?? 0) * 0.16)),
                line('Magic ATK', k.magicAtk ?? 0), line('Heartphial ATK', k.heartAtk ?? 0),
                line('Base ATK (app)', k.getBaseAtk?.() ?? 0),
                '',
            )
        }
        lines.push(
            line('Base ATK (eng.)', u.atkBase), line('ATK (buffed)', u.atk),
            line('Base DEF', u.defBase), line('DEF (buffed)', u.def),
            line('Max HP', u.hp),
            line('Base SPD', u.spdBase), line('SPD (buffed)', +u.spd.toFixed(2)),
            line('Crit rate', `${+u.ctrBase.toFixed(1)}% → ${+u.ctr.toFixed(1)}%`),
            line('Crit DMG', `${+u.ctdBase.toFixed(1)}% → ${+u.ctd.toFixed(1)}%`),
            line('Element', elName(u.element)),
            line('States on it', u.states),
        )
        return { title: `${u.name}${pos === dealerPos.value ? ' (dealer)' : ''}`, text: lines.join('\n') }
    })
})

// ---- buffs & debuffs: where each effect comes from and whether it counts ----
// 'alt': a rung of a tier ladder left out because another rung of it is used (MaxDmgEffect.tierUsed).
type EffectStatus = 'used' | 'partial' | 'alt' | 'off' | 'na'
const SKILL_TYPE_NAME: Record<string, string> = { SpecialAttack: 'Ultimate', ActiveSkill: 'Battle Skill', NormalAttack: 'Basic Attack', AdditionalSkill: 'Follow-up', EtherBlow: 'Ether Blow' }
const STATUS_ORDER: Record<EffectStatus, number> = { used: 0, partial: 1, alt: 2, off: 3, na: 4 }
// Sections, in this order: active skills first, then the kit's passives and what's equipped.
const SOURCE_ORDER = ['Battle Skill', 'Ultimate', 'Basic Attack', 'Switch Skill', 'Follow-up', 'Ability', 'Ascension', 'Crystalis', 'Portrait', 'Support', 'Passive', 'Stage']
const showUnreachable = useSetting('pveShowUnreachableEffects', false)
// Buffs on a vortex / DoT owner who isn't the dealer (MaxDmgEffect.forOwner): hidden unless asked for, still counted.
const showSupportBuffs = useSetting('pveShowSupportBuffs', false)

function effectStatus(e: MaxDmgEffect): { status: EffectStatus, statusText: string } {
    const restriction = effectRestriction(e.detail)
    const only = restriction ? ` (only ${restriction})` : ''
    const enemyCount = maxDmg.value?.enemies.length ?? 0
    // Buff/debuff strength: makes everything this member gives stronger (weaker for DWN_).
    if (isEffectValueType(e.detail.abilityEffectType)) {
        if (excluded.has(e.key)) return { status: 'off', statusText: 'Turned off: click to turn on' }
        const what = e.detail.abilityEffectType.includes('DEBUFF') ? 'debuffs' : 'buffs'
        return { status: 'used', statusText: `${e.detail.abilityEffectType.startsWith('UP') ? 'Strengthens' : 'Weakens'} the ${what} ${e.casterName} gives` }
    }
    if (e.forOwner) {
        if (excluded.has(e.key)) return { status: 'off', statusText: 'Turned off: click to turn on' }
        return { status: 'used', statusText: `On ${e.casterName}: its vortex / DoT damage uses its own ATK and DMG buffs` }
    }
    const missed = missedAilmentOf(e)
    if (missed) return { status: 'off', statusText: ailmentsOff.has(e.detail.abilityEffectType) ? `${missed} is turned off above (it missed): click to put it back` : `Needs ${missed} on the enemies, which is turned off above: click to put it back` }
    if (!e.applies) {
        return e.side === 'ally'
            ? { status: 'na', statusText: `Only affects ${e.casterName} itself` }
            : { status: 'na', statusText: `A drawback on ${e.casterName} itself, not on enemies` }
    }
    const allyChosen = e.allyGroup ? allyTargets[e.allyGroup] : undefined
    if (allyChosen && excluded.has(e.key)) return { status: 'off', statusText: 'Turned off: click to turn on' }
    if (allyChosen) {
        if (!allyChosen.length) return { status: 'off', statusText: 'Off on every ally: pick allies below, or click to give it to the dealer' }
        const names = allyChosen.map(i => maxDmg.value?.members[i]?.name).filter(Boolean)
        return { status: 'used', statusText: `On ${names.join(', ')}` }
    }
    const chosen = vortexEnemies[e.key]
    if (chosen && !chosen.length) return { status: 'off', statusText: 'Off on every enemy: pick enemies below, or click to put it on all' }
    if (!chosen && excluded.has(e.key)) return { status: 'off', statusText: 'Turned off: click to turn on' }
    if (!chosen && e.defaultOff && !included.has(e.key)) return {
        status: 'off', statusText: `Off by default: a vortex counts from one skill only (the dealer's Battle Skill, another member's Ultimate). Click to turn on`,
    }
    if (e.tierUsed) return {
        status: 'alt', statusText: e.tier?.reason === 'alternative'
            ? 'Same kind of effect from a skill that stands in for another (switch skill / other follow-up): only the strongest counts'
            : 'Only one tier is active at a time (its conditions exclude each other)',
    }
    if (!e.reach) return { status: 'off', statusText: 'Set to 0 stacks' }
    // Max Damage gives a state restricted to some skill types (active condition ActorSkillType, e.g. "on battle skill
    // use") only to those columns (battle/EngineMaxDamage runOnce); `reach` is filled with every skill type allowed,
    // so say here when it doesn't count in the column the page reports.
    const best = dealer.value?.best
    const skillTypes = actorSkillTypeRestriction(e.detail.activeConditionSetIdCsv)
    if (best && skillTypes && !skillTypes.has(best.type)) {
        const names = [...skillTypes].map(t => SKILL_TYPE_NAME[t] ?? t).join(' / ')
        return { status: 'na', statusText: `Only for ${names}: not counted in ${skillLabel(best)}` }
    }
    if (e.side === 'ally') {
        return e.reach.dealer
            ? { status: 'used', statusText: `On ${dealerName.value}` }
            : { status: 'na', statusText: `Only for ${restriction || 'other'} allies: ${dealerName.value} isn't one` }
    }
    const hit = e.reach.enemies.length
    if (!hit) return { status: 'na', statusText: `No enemy in this wave can receive it${only}` }
    return hit < enemyCount
        ? { status: 'partial', statusText: `On ${hit} of ${enemyCount} enemies${only}` }
        : { status: 'used', statusText: enemyCount === 1 ? 'On the enemy' : `On all ${enemyCount} enemies` }
}

// An effect that can't be missing in battle (user's rule for "Got less in game?"): a passive of the dealer itself
// (ability, ascension, crystalis, portrait, support) or of the stage mode, given at battle start, for the whole fight,
// with no start or active condition (e.g. Towering Offense equipped). Passive states can't be removed by buff removal
// ([CONFIRMED 3.24] RemoveAllBuffAbilityEffect.IsRemovable 0x1949EF0: origin ActiveSkill only). Another member's
// abilities stay candidates.
function alwaysOn(e: MaxDmgEffect): boolean {
    const d: any = e.detail
    if (!('passiveSkillDetailMstId' in d)) return false
    if (e.casterPos !== dealerPos.value && e.source !== 'Stage') return false
    if (d.startConditionSetIdCsv || d.activeConditionSetIdCsv || (d.turn ?? 0) > 0) return false
    const timings = String(d.startTimingIdCsv ?? '').split(',').filter(Boolean)
    return timings.length > 0 && timings.every(t => t === '1')
}
const effectRows = computed(() => (maxDmg.value?.effects ?? []).map(e => {
    const count = Math.max(0, Math.min(e.maxStacks, stacks.get(e.key) ?? e.maxStacks))
    return {
        key: e.key, side: e.side, type: e.detail.abilityEffectType, name: effectName(e.detail.abilityEffectType),
        // Team slot (0-4) of the caster: the column its card goes in.
        slot: filledSlots.value[e.casterPos]?.[1] ?? e.casterPos, casterName: e.casterName, source: e.source, maxStacks: e.maxStacks, stacks: count,
        // Shown as given: after the caster's buff/debuff strength (e.rate).
        value: effectValue(e.rate && e.rate !== 1 ? { ...e.detail, value1: e.detail.value1 * e.rate } : e.detail, e.maxStacks > 1 ? count : 1),
        rate: e.rate ?? 1,
        tierGroup: e.tier?.group,
        forOwner: !!e.forOwner,
        // vortex: which enemies it is on (enemy chips on its card)
        vortex: e.detail.abilityEffectType === 'VORTEX_ATK',
        onEnemies: vortexEnemies[e.key] ?? e.reach?.enemies ?? [],
        // single-target ally buff: which allies get it (ally chips on its card; the dealer by default)
        // (one choice per skill, on its first such buff: MaxDmgEffect.allyGroup)
        allyPick: !!e.allyGroup && e.allyGroup === e.key && !e.forOwner,
        onAllies: (e.allyGroup ? allyTargets[e.allyGroup] : undefined) ?? e.reach?.allies ?? [],
        description: effectDescription(e.detail),
        blendGroup: e.blendGroup,
        // a card of merged effects (blendGroup) lists every one of these
        keys: [e.key],
        ids: [skillDetailId(e.detail)],
        sources: [e.source],
        startConds: e.detail.startConditionSetIdCsv ? [e.detail.startConditionSetIdCsv] : [] as string[],
        activeConds: e.detail.activeConditionSetIdCsv ? [e.detail.activeConditionSetIdCsv] : [] as string[],
        alwaysOn: alwaysOn(e),
        ...withUniqueNote(e, effectStatus(e)),
        // off because of an ailment turned off above: clicking the card puts that ailment back
        ailmentOff: missedAilmentTypeOf(e),
    }
}))
// Effects that feed one state in battle (MaxDmgEffect.blendGroup: one stack counter, e.g. an ATK +2% (max 15 stacks)
// given by several triggers of the ability and the ascension) are one card: the first effect's text and stacks, every
// effect's id, source and conditions, the best status. Toggling or setting stacks on it acts on all of them.
const effectViews = computed(() => {
    const out: (typeof effectRows.value)[number][] = []
    const byGroup = new Map<string, (typeof effectRows.value)[number]>()
    const addUnique = (list: string[], items: string[]) => { for (const x of items) if (!list.includes(x)) list.push(x) }
    for (const row of effectRows.value) {
        const card = row.blendGroup ? byGroup.get(row.blendGroup) : undefined
        if (!card) {
            const v = { ...row, keys: [...row.keys], ids: [...row.ids], sources: [...row.sources], startConds: [...row.startConds], activeConds: [...row.activeConds] }
            if (row.blendGroup) byGroup.set(row.blendGroup, v)
            out.push(v)
            continue
        }
        card.keys.push(row.key)
        card.ids.push(...row.ids)
        addUnique(card.sources, row.sources)
        addUnique(card.startConds, row.startConds)
        addUnique(card.activeConds, row.activeConds)
        if (row.description && !card.description.split('\n').includes(row.description)) card.description = card.description ? `${card.description}\n${row.description}` : row.description
        card.forOwner ||= row.forOwner
        card.alwaysOn &&= row.alwaysOn
        card.ailmentOff ??= row.ailmentOff
        if (STATUS_ORDER[row.status] < STATUS_ORDER[card.status]) { card.status = row.status; card.statusText = row.statusText }
    }
    return out
})
type EffectView = (typeof effectViews.value)[number]

// A card's click: one effect as before; a merged card turns all its effects on or off together.
function toggleCard(e: EffectView) {
    if (e.ailmentOff && e.status === 'off') return toggleAilment(e.ailmentOff)
    if (e.keys.length === 1) return toggleEffect(e.key)
    const on = e.status === 'off'
    for (const k of e.keys) {
        if (on) { excluded.delete(k); if (isOffByDefault(k)) included.add(k) }
        else { excluded.add(k); included.delete(k) }
    }
}
// Stacks on a merged card: its stack counter gets them from the first effect, the others give none (at the max, all
// give theirs: the counter is capped anyway).
function setCardStacks(e: EffectView, v: number) {
    setStacks(e.key, v, e.maxStacks)
    const n = stacks.get(e.key) ?? e.maxStacks
    for (const k of e.keys.slice(1)) { if (n === e.maxStacks) stacks.delete(k); else stacks.set(k, 0) }
}

function copyId(id: number) {
    const text = String(id)
    navigator.clipboard?.writeText(text).then(() => toast.success(`Copied: ${text}`), () => toast.warning('Could not copy'))
}

const effectCounts = computed(() => {
    const counts = { buff: 0, debuff: 0, off: 0, na: 0, support: 0 }
    for (const e of effectViews.value) {
        if (e.forOwner) {
            if (e.status !== 'off') counts.support++
            else if (showSupportBuffs.value) counts.off++
            continue
        }
        if (e.status === 'off' || e.status === 'na') counts[e.status]++
        else if (e.status !== 'alt') counts[e.side === 'ally' ? 'buff' : 'debuff']++
    }
    return counts
})

const effectSections = computed(() => {
    const bySource = new Map<string, EffectView[]>()
    for (const e of effectViews.value) {
        if (e.status === 'na' && !showUnreachable.value) continue
        if (e.forOwner && !showSupportBuffs.value) continue
        bySource.set(e.source, [...(bySource.get(e.source) ?? []), e])
    }
    const rank = (source: string) => { const i = SOURCE_ORDER.indexOf(source); return i < 0 ? SOURCE_ORDER.length : i }
    return [...bySource].sort(([a], [b]) => rank(a) - rank(b)).map(([source, effects]) => {
        const toggleable = effects.filter(e => e.status !== 'na')
        // the card that picks a skill's single-target targets (allyPick) goes on top of its cell
        const sorted = effects.sort((a, b) => Number(b.allyPick) - Number(a.allyPick) || STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || a.name.localeCompare(b.name))
        // A tier ladder counts as one effect.
        const unit = (e: EffectView) => e.tierGroup ?? e.key
        return {
            source,
            toggleable,
            total: new Set(toggleable.map(unit)).size,
            onCount: new Set(toggleable.filter(e => e.status === 'used' || e.status === 'partial').map(unit)).size,
            // A "Buffs" and a "Debuffs" row, each with one cell per team slot.
            rows: ([['ally', 'Buffs'], ['enemy', 'Debuffs']] as const)
                .map(([side, title]) => ({ side, title, cells: [0, 1, 2, 3, 4].map(i => sorted.filter(e => e.side === side && e.slot === i)) }))
                .filter(row => row.cells.some(c => c.length)),
        }
    })
})

function setSectionOn(effects: EffectView[], on: boolean) {
    for (const k of effects.flatMap(e => e.keys)) {
        if (on) { excluded.delete(k); if (isOffByDefault(k)) included.add(k) }
        else { excluded.add(k); included.delete(k) }
    }
}

// Score Attack score, same estimate as the previous version of this page.
const isScoreAttack = computed(() => !!getScoreAttackStage(stageId.value))
const saDamage = computed(() => dealer.value?.best?.total.crit ?? 0)
const saStageScore = computed(() => scoreAttackStageScore(stageId.value))
const saInputs = computed<ScoreAttackScoreInputs>(() => {
    const st = saStageScore.value
    return { difficultyScore: st ? st.difficultyScore : difficultyScore.value, scoreMultiplier: scoreMultiplier.value, turns: saTurns.value,
        hpPercent: hpPercentTeam.value, coefficient: st?.coefficient ?? 20 }
})
const saScore = computed(() => scoreAttackScoreParts(saDamage.value, saInputs.value).final.toLocaleString())
const saScoreTitle = computed(() => {
    const i = saInputs.value, p = scoreAttackScoreParts(saDamage.value, i)
    return `${i.difficultyScore.toLocaleString()} + ${i.coefficient} × (Max DMG ${p.maxDmg.toLocaleString()} + Clear Rounds ${p.clearRounds.toLocaleString()} + Remaining HP ${p.remainingHp.toLocaleString()})`
})

// ---- battle simulator ----
// shallowRef + markRaw: keep the engine out of Vue reactivity (object identity matters, see PvP page).
const battle = shallowRef<EngineBattle | null>(null)
const battleOutput = ref<BattleSnapshot[]>([])
const battleResult = ref<'win' | 'lose' | undefined>()
const canRun = computed(() => !!teamKiokus.value.length && !!stageId.value)

// RNG (models/BattleRng.ts) and targeting. Auto: the targeting AI picks, and its random picks are
// rolls like any other. Manual: the battle stops at every target decision (either team) until
// you pick; picks and changed rolls are replayed from the start (decisions, by roll index).
const TARGET_MODE_OPTIONS = [
    { value: 'auto', label: 'Auto', title: 'Full auto: allies use Battle Skill whenever there is SP, fire ultimates as soon as they are ready, and targets follow the game\'s targeting rules (AI); where those pick at random, the RNG setting below decides.' },
    { value: 'manual', label: 'Manual', title: 'You play the allies: on each ally turn choose Battle Skill or Basic Attack (or fire a ready ultimate first), choose which ultimates to fire between actions, and pick every target, for both teams. The battle stops at each decision until you choose.' },
] as const
const targetMode = useSetting<'auto' | 'manual'>('pveTargetMode', 'auto')
const rngMode = useSetting<RngMode>('pveRngMode', 'seed')
const seed = ref(Math.floor(Math.random() * 2 ** 32))
const decisions = shallowRef(new Map<number, RngDecision>())
const pending = shallowRef<RngEvent | null>(null)
const pickPanel = ref<HTMLElement | null>(null)
const changedRolls = computed(() => [...decisions.value.values()].filter(d => !d.pick).length)
const pickCount = computed(() => [...decisions.value.values()].filter(d => d.pick).length)
const actionCount = computed(() => battleOutput.value.slice(1).filter(s => !s.wave).length)

// ---- Actions strip: what to press in game, in order ----
// One chip per ally input (ultimate, battle skill, basic attack; a picked target is added), numbered like the
// timeline's actions. Enemy acts, follow-ups and Vanguard entries are left out (nothing to press); rounds and
// waves are markers between the chips.
type ActionStep = { divider?: string, n?: number, text?: string, kind?: string, title?: string }
const shortUnit = (u: string) => u.replace(/ \(Ally \d+\)$/, '').replace(/^.* \(Enemy (\d+)\)$/, '#$1')
const actionSteps = computed<ActionStep[]>(() => {
    const out: ActionStep[] = []
    let n = 0, round = 1
    const divider = (d: string) => {
        if (out.length && out[out.length - 1].divider) out[out.length - 1].divider += ` · ${d}`
        else out.push({ divider: d })
    }
    for (const s of battleOutput.value.slice(1)) {
        if (s.wave) { divider(`Wave ${s.wave}`); continue }
        n++
        if (s.round && s.round !== round) { round = s.round; divider(`R${round}`) }
        if (!s.lastTeamIsTeam1 || !s.lastActor) continue
        const t = s.lastTargetType
        if (t !== TargetType.specialId && t !== TargetType.skillId && t !== TargetType.attackId) continue
        const target = (s.rngEvents ?? []).find(e => e.kind === 'target' && e.label.startsWith(`${s.lastActor} (`))
        const targetText = target ? ` → ${shortUnit(target.options?.[target.outcome as number]?.label ?? '?')}` : ''
        const extra = s.actionLabel && s.actionLabel !== 'Cutaway' ? ` (${s.actionLabel.toLowerCase()})` : ''
        const what = t === TargetType.specialId ? 'Ult' : t === TargetType.skillId ? 'Skill' : 'Basic'
        out.push({
            n, kind: t === TargetType.specialId ? 'ult' : t === TargetType.skillId ? 'skill' : 'basic',
            text: t === TargetType.specialId ? `Ult ${s.lastActor}${targetText}` : `${s.lastActor} ${what}${targetText}${extra}`,
            title: `Action ${n} · round ${s.round ?? round}${s.round && s.elapsed !== undefined ? ` (${roundAvText(s.round, s.elapsed)})` : ''}${s.actionLabel ? ` · ${s.actionLabel}` : ''}`,
        })
    }
    if (out.length && out[out.length - 1].divider) out.pop()
    return out
})
// The decision the battle is waiting for, as the strip's last chip.
const pendingStepText = computed(() => {
    const p = pending.value
    if (!p) return ''
    if (p.label.startsWith('Between')) return 'next: fire an ult?'
    const who = shortUnit(p.label.split(' · ')[0])
    return p.kind === 'target' ? `next: ${who}'s target?` : `next: ${who}?`
})
const actionsRow = ref<HTMLElement | null>(null)
watch(actionSteps, () => nextTick(() => { const el = actionsRow.value; if (el) el.scrollLeft = el.scrollWidth }))
function copyActions() {
    const text = actionSteps.value.map(x => x.divider ? `[${x.divider}]` : `${x.n}. ${x.text}`).join('  ')
    navigator.clipboard?.writeText(text).then(() => toast.success('Actions copied'), () => toast.warning('Could not copy'))
}
const battleResultText = computed(() => pending.value ? 'Waiting for your decision'
    : battleResult.value === 'win' ? 'Cleared'
        : battleResult.value === 'lose' ? (battle.value?.finishedByRoundLimit ? 'Round limit reached' : 'Defeated') : '')

// ---- Solo Raid: party buff, round limit, attempts carrying over (PvEBattle / PvPBattle.raidCarry) ----
const raid = computed(() => stageId.value ? soloRaidInfo(stageId.value) : undefined)
// Link Raid (MultiRaidGameDirector): the boss's HP when you join, empty = full (a fresh raid).
const linkRaid = computed(() => stageId.value ? multiRaidInfo(stageId.value) : undefined)
const linkRaidFullHp = computed(() => linkRaid.value ? EngineBattle.multiRaidBossHp(stageId.value) : 0)
const linkRaidBossHp = ref<number | ''>('')
watch(stageId, () => { linkRaidBossHp.value = '' })
watch(linkRaidBossHp, () => { if (hasRun()) runSimulation(); else buildBattle() })
const linkRaidStartHp = computed(() => linkRaidBossHp.value && linkRaidBossHp.value > 0 ? Math.min(linkRaidBossHp.value, linkRaidFullHp.value) : undefined)
// "Find ideal config" (components/LinkRaidConfigSearch): the team as plain slots, the battle's enemy buff settings
const configSearchSlots = computed(() => JSON.parse(JSON.stringify(filledSlots.value.map(([s]) => s))) as TeamSlot[])
const configSearchBuffs = computed(() => se.battleBuffOpts())
// "Use": the config's members in the team's filled positions (each with its own portrait / crystalis / support and
// slot settings); the damage dealer star follows its kioku.
// the team before the first "Use" (Find ideal config), kept until restored or forgotten: searches should start from what
// the player really has, not from a setup a search put on the team
const actualTeam = useSetting<{ slots: TeamSlot[], attackerIndex: number } | null>('pveConfigActualTeam', null)
const equippedCrys = (m?: TeamSlot['main']) => Object.entries(m?.crysOptions ?? {}).filter(([, o]) => o.useIndex > 0)
    .sort(([, a], [, b]) => a.useIndex - b.useIndex).map(([id, o]) => ({ id: Number(id), subs: (o.subCrys ?? []).join(',') }))
/** What differs between the saved setup and the team now, as lines ("Aqua Tempest: portrait A → B"). */
const actualChanges = computed<string[]>(() => {
    const was = actualTeam.value?.slots
    if (!was) return []
    const out: string[] = []
    const crysName = (id: number) => crystalises[id]?.name ?? `#${id}`
    team.slots.forEach((now, i) => {
        const old = was[i]
        const o = old?.main, n = now.main
        if (!o && !n) return
        if (o?.name !== n?.name) { out.push(`Slot ${i + 1}: ${o?.name ?? 'empty'} → ${n?.name ?? 'empty'}`); return }
        const who = n!.name
        if ((o!.portrait ?? '') !== (n!.portrait ?? '')) out.push(`${who}: portrait ${o!.portrait || 'none'} → ${n!.portrait || 'none'}`)
        if ((old.support?.name ?? '') !== (now.support?.name ?? '')) out.push(`${who}: support ${old.support?.name ?? 'none'} → ${now.support?.name ?? 'none'}`)
        const oc = equippedCrys(o), nc = equippedCrys(n)
        if (oc.map(c => c.id).join() !== nc.map(c => c.id).join()) out.push(`${who}: crystalis ${oc.map(c => crysName(c.id)).join(', ')} → ${nc.map(c => crysName(c.id)).join(', ')}`)
        else if (oc.map(c => c.subs).join('|') !== nc.map(c => c.subs).join('|')) out.push(`${who}: sub crystalis changed (e.g. SPD subs)`)
    })
    if (out.length && actualTeam.value!.attackerIndex !== attackerIndex.value) out.push('Damage dealer star moved')
    return out
})
function restoreActual() {
    const was = actualTeam.value
    if (!was) return
    was.slots.forEach((s, i) => {
        if (!team.slots[i]) return
        team.setMain(i, s.main)
        team.setSupport(i, s.support)
        Object.assign(team.slots[i], { buffMultReduction: s.buffMultReduction, debuffMultReduction: s.debuffMultReduction,
            portraitLocked: s.portraitLocked, supportLocked: s.supportLocked })
    })
    attackerIndex.value = was.attackerIndex
    actualTeam.value = null
    toast.success('Your own setup is back on the team', { position: toast.POSITION.TOP_RIGHT, icon: false })
}

function applyConfig(slots: TeamSlot[]) {
    // the first "Use": remember the team as it is (the player's own setup)
    if (!actualTeam.value) actualTeam.value = { slots: JSON.parse(JSON.stringify(team.slots)), attackerIndex: attackerIndex.value }
    const positions = filledSlots.value.map(([, i]) => i)
    if (positions.length !== slots.length) {
        toast.warning('The team has a different number of members than this config', { position: toast.POSITION.TOP_RIGHT, icon: false })
        return
    }
    const dealer = team.slots[attackerIndex.value]?.main?.name
    slots.forEach((s, p) => {
        const idx = positions[p]
        team.setMain(idx, s.main)
        team.setSupport(idx, s.support)
        Object.assign(team.slots[idx], { buffMultReduction: s.buffMultReduction, debuffMultReduction: s.debuffMultReduction,
            portraitLocked: s.portraitLocked, supportLocked: s.supportLocked })
    })
    const at = slots.findIndex(s => s.main?.name === dealer)
    if (at >= 0) attackerIndex.value = positions[at]
    toast.success('Config put on the team', { position: toast.POSITION.TOP_RIGHT, icon: false })
}
// "Find ideal config" seed dot: that config on the team, then that seed played here on full auto with seeded RNG (the
// search's own settings), and the battle in view
function replaySeed(slots: TeamSlot[], s: number) {
    applyConfig(slots)
    targetMode.value = 'auto'
    rngMode.value = 'seed'
    seed.value = s
    // after the team / mode watchers (they rebuild the battle and clear the decisions)
    nextTick(() => {
        decisions.value = new Map()
        runSimulation()
        document.querySelector('.battle-card')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
}
const linkRaidBonuses = computed(() => (linkRaid.value?.bonusPassiveIds ?? []).map(id => {
    const p = (passiveMstJson as any[]).find(x => x.passiveSkillMstId === id)
    return p ? String(p.description).replace(/<br>/g, ' ') : `#${id}`
}))
// Solo Raid party buff choices: the buffs each gives every ally, and how it earns Vanguard points.
const partyBuffViews = computed(() => (raid.value?.partyBuffs ?? []).map(p => ({
    value: String(p.soloRaidPartyBuffMstId),
    label: passiveInfo(p.passiveSkillMstId).name,
    title: passiveInfo(p.passiveSkillMstId).description,
    buffs: (passiveDetailsByMstId.get(p.passiveSkillMstId) ?? []).map(d =>
        effectDescription(d as unknown as SkillDetail) || `${effectName(d.abilityEffectType)} ${effectValue(d as unknown as SkillDetail) ?? ''}`.trim()),
    charge: (passiveDetailsByMstId.get(p.buffPointChargePassiveSkillMstId) ?? [])
        .map(d => String(d.description ?? '').replace(/grants \d+ Vanguard points?/, 'grants Vanguard points'))[0] ?? '',
})))
const partyBuffOptions = computed(() => partyBuffViews.value.map(({ value, label, title }) => ({ value, label, title })))
const partyBuffChoice = computed<string>({
    get: () => String(partyBuffId.value || raid.value?.partyBuffs[0]?.soloRaidPartyBuffMstId || ''),
    set: v => { partyBuffId.value = Number(v) },
})
const raidAttempts = shallowRef<RaidCarry[]>([])
const crisisTimeline = computed(() => raid.value ? { difficulty: raid.value.difficulty, battleCount: raidAttempts.value.length + 1, avBefore: raidAttempts.value.reduce((t, a) => t + (a.elapsed ?? 0), 0) } : undefined)
const passiveNames = new Map<number, { name: string, description: string }>((passiveMstJson as any[]).map(p => [p.passiveSkillMstId, { name: p.name, description: String(p.description ?? '').replace(/<br>/g, '\n') }]))
const passiveInfo = (id: number) => passiveNames.get(id) ?? { name: `Passive ${id}`, description: '' }

function nextAttempt() {
    const carry = battle.value?.isOver ? battle.value.raidCarry() : undefined
    if (!carry) return
    raidAttempts.value = [...raidAttempts.value, carry]
    decisions.value = new Map()
    seed.value = Math.floor(Math.random() * 2 ** 32)
    runSimulation()
}
function resetAttempts() {
    raidAttempts.value = []
    decisions.value = new Map()
    runSimulation()
}
watch(partyBuffId, () => { if (hasRun()) runSimulation(); else buildBattle() })

// Set for the first run of an imported file: its picks may sit at shifted indices (engine changes since the export).
let relaxedPicksRun = false

function newBattle(): EngineBattle {
    // Fresh units: a battle mutates its units' state. The 1:1 game engine (src/engine) through src/battle/EngineBattle.
    const allies = filledSlots.value.map(([s]) => buildSlotKioku(s))
    const carry = raidAttempts.value[raidAttempts.value.length - 1]
    const opts = {
        seed: seed.value, rngMode: rngMode.value, decisions: decisions.value, relaxedPicks: relaxedPicksRun,
        manualTargeting: targetMode.value === 'manual',
        // every enemy's own buff settings (all waves: the battle plays them all; off by default on a Score Attack stage)
        enemyBuffs: se.battleBuffOpts(),
    }
    if (linkRaid.value) {
        return markRaw(new EngineBattle({ kind: 'multiRaid', allies, stageId: stageId.value, bossHp: linkRaidStartHp.value }, opts))
    }
    return markRaw(isSoloRaidStage(stageId.value)
        ? new EngineBattle({ kind: 'soloRaid', allies, stageId: stageId.value, partyBuffId: partyBuffId.value || undefined, carry }, opts)
        : new EngineBattle({ kind: 'quest', allies, stageId: stageId.value }, opts))
}

// Initial state only (no simulation yet).
function buildBattle() {
    battleResult.value = undefined
    pending.value = null
    if (!canRun.value || !waves.value.length) {
        battle.value = null
        battleOutput.value = []
        return
    }
    try {
        battle.value = newBattle()
        battleOutput.value = [battle.value.initialState]
    } catch (e) {
        console.warn('Could not build battle', e)
        battle.value = null
        battleOutput.value = []
    }
}
watch([() => team.slots, stageId], () => {
    decisions.value = new Map()
    raidAttempts.value = []
    buildBattle()
}, { deep: true, immediate: true })


function runSimulation() {
    if (!canRun.value || !waves.value.length) return buildBattle()
    let b: EngineBattle
    try {
        b = newBattle()
    } catch (e) {
        console.warn('Could not build battle', e)
        return buildBattle()
    }
    battle.value = b
    pending.value = null
    const states: BattleSnapshot[] = [b.initialState]
    for (let t = 0; t < simTurns.value && !b.isOver; t++) {
        try {
            states.push(...b.executeNextAction())
        } catch (e) {
            if (e instanceof PendingDecision) {
                pending.value = e.event
                break
            }
            toast.warning(String(e))
            console.warn('Failed to execute next action:', e)
            break
        }
    }
    battleOutput.value = states
    battleResult.value = pending.value ? undefined : b.result
    if (pending.value) nextTick(() => pickPanel.value?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }))
}

const hasRun = () => battleOutput.value.length > 1 || !!pending.value
watch([rngMode, targetMode], () => { if (hasRun()) runSimulation(); else buildBattle() })
watch(() => JSON.stringify(se.enemyBuffs.value), () => { if (hasRun()) runSimulation(); else buildBattle() })

function setSeed(v: number) {
    seed.value = v
    runSimulation()
}

// `branch`: the decision starts a new line from that point, so every later decision (picks and flipped rolls) is
// dropped. Decisions match by roll index + kind + label only, and the same label comes back all the time ("Tiro
// Finale (Ally 1) · turn: choose an action"), so a pick left over from the old line would be replayed in the new one
// as whatever option sits at its index there (e.g. an ultimate you never chose).
function setDecision(index: number, d: RngDecision | undefined, branch = false) {
    const next = new Map(branch ? [...decisions.value].filter(([i]) => i < index) : decisions.value)
    if (d) next.set(index, d); else next.delete(index)
    decisions.value = next
    runSimulation()
}

// Answering the waiting decision: anything stored past it is from an abandoned line (see setDecision).
function pickTarget(i: number) {
    const ev = pending.value
    if (ev) setDecision(ev.index, { kind: ev.kind, label: ev.label, value: i, pick: true }, true)
}

// Changing a pick in the timeline branches (later decisions go); flipping a roll keeps them (labels name the actor
// and target, so a stale flip rarely matches, and re-flipping every later crit after one change would be tedious).
function onDecide(ev: RngEvent, value: boolean | number) {
    if (ev.userPick) return setDecision(ev.index, { kind: ev.kind, label: ev.label, value, pick: true }, true)
    setDecision(ev.index, value === ev.defaultOutcome ? undefined : { kind: ev.kind, label: ev.label, value })
}

// The last pick the current run actually used, read from the battle's own roll record (it includes the rolls of
// an action cut short by the waiting decision, which no snapshot shows yet).
const lastUsedPick = computed(() => {
    const evs = battle.value?.rng.events ?? []
    for (let k = evs.length - 1; k >= 0; k--) if (evs[k].userPick) return evs[k]
    return undefined
})

// Undo: forget the last pick and everything after it; the battle re-runs and asks that question again.
function undoLastPick() {
    const ev = lastUsedPick.value
    if (!ev) return
    decisions.value = new Map([...decisions.value].filter(([i]) => i < ev.index))
    runSimulation()
}

function resetRolls() {
    decisions.value = new Map([...decisions.value].filter(([, d]) => d.pick))
    if (hasRun()) runSimulation(); else buildBattle()
}

function resetPicks() {
    decisions.value = new Map([...decisions.value].filter(([, d]) => !d.pick))
    runSimulation()
}

// ---- export / import (utils/pvpExport.ts: buildPvEExport / parsePvEExport) ----
const importInput = ref<HTMLInputElement | null>(null)

function exportBattle() {
    if (!canRun.value) return
    if (!hasRun()) runSimulation()
    const data = buildPvEExport({
        stageId: stageId.value, stageName: questStages.get(stageId.value)?.name,
        control: targetMode.value, rngMode: rngMode.value, seed: seed.value, turns: simTurns.value,
        decisions: decisions.value, slots: team.slots, snapshots: battleOutput.value, pending: pending.value,
        soloRaid: raid.value ? { partyBuffId: partyBuffId.value || undefined, attempts: raidAttempts.value } : undefined,
    })
    const tag = rngMode.value === 'seed' ? `seed${seed.value}` : rngMode.value
    downloadText(`pve-sim-${stageId.value}-${targetMode.value}-${tag}.json`, exportToText(data))
    toast.success(`Exported the run${data.decisionLog.length ? ` with ${data.decisionLog.length} decision${data.decisionLog.length === 1 ? '' : 's'}` : ''}`)
}

async function importBattle(ev: Event) {
    const input = ev.target as HTMLInputElement
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    try {
        const data = parsePvEExport(await file.text())
        await applyPvEExport(data)
        toast.success(`Imported ${data.stageName ?? `stage ${data.stageId}`} (${data.control} control, ${data.rngMode} RNG)`)
    } catch (e) {
        toast.error(`Could not import: ${(e as Error).message}`)
    }
}

// Puts an export's stage, team, settings and decisions on the page and runs it (Import file).
async function applyPvEExport(data: PvEExport) {
    if (!stageWaves(data.stageId).length) throw new Error(`stage ${data.stageId} is not in this build's data`)
    saved.detach() // an imported file is a new setup, not an edit of the selected saved team
    stageId.value = data.stageId
    team.importSlots(data.slots)
    await nextTick() // lets the team/stage watcher reset its state first
    seed.value = data.seed
    simTurns.value = data.turns
    rngMode.value = data.rngMode ?? 'seed'
    targetMode.value = data.control ?? 'auto'
    decisions.value = new Map(Object.entries(data.decisions ?? {}).map(([k, v]) => [Number(k), v]))
    if (data.soloRaid) {
        partyBuffId.value = data.soloRaid.partyBuffId ?? 0
        raidAttempts.value = data.soloRaid.attempts ?? []
    }
    await nextTick() // the mode watchers re-run first; run once more with everything in place
    // Picks are matched by label where an engine change shifted their indices, then stored at the indices they
    // were used at (BattleRng relaxedPicks / rekeyPicks).
    relaxedPicksRun = true
    try { runSimulation() } finally { relaxedPicksRun = false }
    decisions.value = rekeyPicks(decisions.value, battleOutput.value)
}

// "Name (Enemy 2)" -> that unit's HP in the latest state, for the pick buttons.
function hpOf(label: string): string {
    const m = /\((Ally|Enemy) (\d+)\)$/.exec(label)
    const last = battleOutput.value[battleOutput.value.length - 1]
    if (!m || !last) return ''
    const u = (m[1] === 'Ally' ? last.allies : last.enemies).team[Number(m[2]) - 1]
    return u ? `HP ${fmt(u.hp)} / ${fmt(u.maxHp)}` : ''
}

// ---- saved teams: the team plus this page's whole setup (utils/pveSetup.ts) ----
function currentSetup(): PvESetup {
    return {
        stageId: stageId.value,
        wave: waveIdx.value,
        phase: phase.value,
        target: mainTargetIdx.value,
        broken: [...broken.value],
        breakRate: breakRate.value.map(r => r ?? null),
        dead: alive.value.map((a, i) => a ? -1 : i).filter(i => i >= 0),
        dealer: attackerIndex.value,
        excluded: [...excluded],
        included: [...included],
        vortexEnemies: JSON.parse(JSON.stringify(vortexEnemies)),
        allyTargets: JSON.parse(JSON.stringify(allyTargets)),
        stacks: Object.fromEntries(stacks),
        enemyBuffs: JSON.parse(JSON.stringify(se.enemyBuffs.value)),
        ailmentsOff: [...ailmentsOff],
        control: targetMode.value,
        rngMode: rngMode.value,
        seed: seed.value,
        turns: simTurns.value,
        decisions: [...decisions.value],
        ran: hasRun(),
        raid: raid.value ? { partyBuffId: partyBuffId.value, noRoundLimit: false, attempts: raidAttempts.value } : null,
    }
}

// The stage part of a setup: stage, dealer, wave, phase and the per-enemy settings (saved teams, and the Highest Dmg
// Calc's "Open team in PvE Simulator", which hands over its stage selection: openPendingStage).
async function applyStageSetup(s: PvESetup) {
    stageId.value = s.stageId
    attackerIndex.value = s.dealer
    await nextTick()
    waveIdx.value = Math.min(s.wave, Math.max(0, waves.value.length - 1))
    await nextTick()
    if (phases.value.some(f => f.step === s.phase)) phase.value = s.phase!
    await nextTick()
    if (s.dead.length && s.dead.length < wave.value.length && s.dead.every(i => i < wave.value.length)) alive.value = wave.value.map((_, i) => !s.dead.includes(i))
    if (s.target < wave.value.length) mainTargetIdx.value = s.target
    if (s.broken.length === wave.value.length) broken.value = [...s.broken]
    if (s.breakRate.length === wave.value.length) breakRate.value = s.breakRate.map(r => r ?? undefined)
    se.enemyBuffs.value = s.enemyBuffs ?? {}
    if (s.raid) partyBuffId.value = s.raid.partyBuffId
}
// The Highest Dmg Calc's "Open team in PvE Simulator" (components/TeamRow): its stage selection, picked up once by the
// tab it opens (within a minute, same stage).
const pendingStage = useSetting<(Record<string, unknown> & { at: number }) | null>('pvePendingStage', null)
async function openPendingStage() {
    const p = pendingStage.value
    if (!p) return
    pendingStage.value = null
    if (Date.now() - p.at > 60_000) return
    const s = sanitizePvESetup(p)
    if (s.stageId !== stageId.value || !stageWaves(s.stageId).length) return
    await applyStageSetup(s)
}
onMounted(() => { void openPendingStage() })

// Called right after the team's slots were loaded. Staged like importBattle: the stage and team watchers
// reset the wave, target, decisions and attempts first, then the saved values go in.
async function applySetup(raw: unknown) {
    if (!raw) return
    const s = sanitizePvESetup(raw)
    if (!stageWaves(s.stageId).length) {
        toast.warning(`This team's stage (${s.stageId}) isn't in this version's data, so only the team was loaded.`)
        return
    }
    await applyStageSetup(s)
    resetEffects()
    s.excluded.forEach(k => excluded.add(k))
    s.included?.forEach(k => included.add(k))
    Object.entries(s.vortexEnemies ?? {}).forEach(([k, v]) => { vortexEnemies[k] = [...v] })
    Object.entries(s.allyTargets ?? {}).forEach(([k, v]) => { allyTargets[k] = [...v] })
    Object.entries(s.stacks).forEach(([k, v]) => stacks.set(k, v))
    s.ailmentsOff?.forEach(t => ailmentsOff.add(t))
    seed.value = s.seed
    simTurns.value = s.turns
    rngMode.value = s.rngMode
    targetMode.value = s.control
    if (s.raid) {
        partyBuffId.value = s.raid.partyBuffId
        raidAttempts.value = s.raid.attempts
    }
    decisions.value = new Map(s.decisions)
    await nextTick() // the mode / raid watchers re-run first
    if (s.ran || s.decisions.length) runSimulation(); else buildBattle()
}

const shareCardRef = ref<HTMLElement | null>(null)
const exportOpts = { exportClass: 'exporting' }

const runSummary = computed(() => [
    targetMode.value === 'manual' ? 'Manual control' : 'Auto control',
    rngMode.value === 'seed' ? `seed ${seed.value}` : `${rngMode.value} RNG`,
    pickCount.value ? `${pickCount.value} decision${pickCount.value === 1 ? '' : 's'}` : '',
    changedRolls.value ? `${changedRolls.value} changed roll${changedRolls.value === 1 ? '' : 's'}` : '',
].filter(Boolean).join(' · '))

const saved = useSavedTeams({
    kind: 'pve',
    routePath: '/pve-simulator',
    label: 'PvE Team',
    getSlots: () => [team.slots],
    applySlots: slots => team.importSlots(slots[0]),
    shareTarget: () => shareCardRef.value!,
    exportOptions: exportOpts,
    extra: {
        get: currentSetup,
        sanitize: sanitizePvESetup,
        apply: applySetup,
        describe: describePvESetup,
    },
    saveHint: 'The team, stage, settings and every decision are saved to this team automatically.',
})
// Enemy buffs: a new (unsaved) team uses the setting shared with the Highest Dmg Calc; a saved team keeps its own (from
// its setup), so loading or editing one never changes the shared ones. Switched synchronously, before the saved-team
// watchers compare the setup with the team.
watch(() => saved.currentTeam.value?.id ?? '', (id, old) => {
    if (id && id === old) return
    se.setBuffsLocal(!!id, id ? sanitizePvESetup(saved.currentTeam.value!.extra ?? {}).enemyBuffs ?? {} : undefined)
}, { immediate: true, flush: 'sync' })
</script>

<style scoped>
.actual-setup {
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-sm);
    margin: 0 auto 0.75rem;
    padding: 0.5rem 0.8rem;
}

.actual-head,
.actual-actions {
    align-items: baseline;
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
}

.actual-list {
    color: var(--muted);
    font-size: 0.8rem;
    margin: 0.35rem 0;
    padding-left: 1.2rem;
}

/* ── Page (same look as the Single Battle Calculator and PvP Simulator) ── */
.team-page {
    max-width: 1200px;
    margin: 0 auto;
    padding: 0 0 4rem;
    display: flex;
    flex-direction: column;
    gap: 1rem;
}

.page-title {
    font-size: 2rem;
    margin: 0 0 0.25rem;
    color: var(--text);
    text-align: center;
}

.card {
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    padding: 1rem;
}

.section-title {
    font-size: 1.2rem;
    color: var(--accent-soft);
    margin: 0 0 0.75rem;
    text-align: center;
}

.page-section-title {
    margin: 0.5rem 0 0;
}

.subsection-title {
    font-size: 0.95rem;
    color: var(--accent-soft);
    margin: 0 0 0.25rem;
}

.filters-heading {
    font-size: 0.68rem;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--muted);
    flex-shrink: 0;
    opacity: 0.8;
    margin-right: 0;
}

.hint-text {
    color: var(--muted);
    font-size: 0.85rem;
    text-align: center;
    max-width: 820px;
    margin: 0 auto 1rem;
}

.col-hint,
.table-note {
    font-size: 0.78rem;
    color: var(--muted);
}

.col-hint {
    margin: 0 0 0.6rem;
}

.table-note {
    text-align: center;
    margin: 0.6rem 0 0;
}

.empty-hint {
    color: var(--muted);
    font-size: 0.85rem;
    text-align: center;
    margin: 0.5rem 0;
}


.small {
    font-size: 0.8rem;
}

/* Toggle chips, as on Kioku Setup */
.chip {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
    padding: 0.2rem 0.65rem;
    border: 1px solid var(--border);
    border-radius: 20px;
    font-size: 0.8rem;
    font-family: inherit;
    cursor: pointer;
    color: var(--muted);
    background: transparent;
    transition: background 0.12s, border-color 0.12s, color 0.12s;
    user-select: none;
}

.chip.active {
    background: var(--accent-glow);
    border-color: var(--border-strong);
    color: var(--accent);
}



.chip-count {
    opacity: 0.7;
    font-size: 0.72rem;
}

.num {
    width: 4.5em;
    padding: 0.15rem 0.3rem;
    border-radius: 8px;
    border: 1px solid var(--border);
    background: rgba(255, 255, 255, 0.05);
    color: var(--text);
    font: inherit;
    font-size: 0.8rem;
}

.btn {
    border-radius: 14px;
    border: 1px solid rgba(255, 255, 255, 0.08);
    padding: 0.5em 1.2em;
    font-size: 0.9rem;
    font-weight: 600;
    font-family: inherit;
    background: rgba(255, 255, 255, 0.08);
    color: var(--text);
    cursor: pointer;
    transition: background 0.2s ease, border-color 0.2s ease;
}

.btn-accent {
    background: var(--accent-glow);
    border: 1px solid var(--border-strong);
    color: var(--accent);
}


.btn-accent:hover:not(:disabled) {
    background: var(--accent-glow-strong);
    border-color: var(--accent);
}

.btn:disabled {
    opacity: 0.5;
    cursor: default;
}

.link-btn {
    background: none;
    border: none;
    padding: 0;
    color: var(--accent-soft);
    text-decoration: underline;
    cursor: pointer;
    font: inherit;
    font-size: 0.8rem;
}

.field {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    font-size: 0.85rem;
}

.field.inline {
    flex-direction: row;
    align-items: center;
    gap: 0.4rem;
}


.field input {
    width: 8rem;
}

.field.inline input {
    width: 4.5rem;
}

.hidden-file {
    display: none;
}

/* ── Toolbar + share image ── */
.toolbar {
    display: flex;
}

.toolbar-left {
    display: flex;
    align-items: center;
    gap: normal;
}

.share-card-actions {
    justify-content: center;
}

.exporting {
    display: block !important;
    width: 1200px !important;
}

.share-card-preview {
    display: none;
    width: 100%;
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 10px;
    padding: 1rem;
    background: rgba(18, 13, 25, 0.95);
    color: var(--text);
}

.share-header {
    text-align: center;
    margin-bottom: 0.75rem;
}

.share-stage {
    font-size: 1.05rem;
    font-weight: 700;
    color: var(--accent-soft);
}

.share-sub {
    font-size: 0.8rem;
    color: var(--muted);
}

.share-card-grid,
.share-enemies-grid {
    display: grid;
    gap: 0.75rem;
    grid-template-columns: repeat(auto-fill, minmax(max(170px, calc((100% - 4 * 0.75rem) / 5)), 1fr));
}

.share-enemies-grid {
    margin-top: 0.75rem;
}

.share-slot,
.share-enemy-slot {
    position: relative;
    background: rgba(15, 11, 21, 0.95);
    border: 1px solid rgba(255, 209, 110, 0.15);
    border-radius: 12px;
    padding: 0.75rem;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.5rem;
}

.share-slot-dealer {
    border-color: rgba(255, 209, 110, 0.6);
}

.share-dealer-tag {
    font-size: 0.7rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--accent);
}

.share-slot-kioku-image {
    position: relative;
    width: 110px;
    height: 110px;
    border-radius: 14px;
    overflow: hidden;
    background: radial-gradient(circle at top, rgba(255, 207, 109, 0.14), rgba(14, 10, 21, 1));
}

.share-slot-kioku-image img {
    width: 100%;
    height: 100%;
    object-fit: cover;
}

.share-overlay-badges {
    position: absolute;
    inset: 0;
    pointer-events: none;
}

.share-overlay-badge {
    position: absolute;
    min-width: 32px;
    height: 32px;
    transform: translateX(-50%);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0 0.3rem;
    border-radius: 999px;
    background: rgba(15, 12, 20, 0.88);
    color: var(--text);
    font-size: 0.72rem;
    font-weight: 700;
}

.share-overlay-badge.ascension {
    left: 80%;
    top: 0;
}

.share-overlay-badge.heart {
    left: 20%;
    top: 0;
}

.share-overlay-badge.magic {
    left: 20%;
    bottom: 0;
}

.share-overlay-badge.special {
    left: 80%;
    bottom: 0;
}

.share-slot-portrait-support {
    display: flex;
    gap: 1rem;
    justify-content: center;
}

.share-slot-portrait-block,
.share-slot-support-block {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.25rem;
}

.share-slot-portrait-icon,
.share-slot-support-image {
    height: 36px;
    border-radius: 8px;
    object-fit: cover;
}

.share-slot-label {
    font-size: 0.72rem;
    color: var(--muted);
    max-width: 90px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.share-slot-empty {
    color: var(--muted);
    margin: auto;
}

.share-enemy-img {
    width: 56px;
    height: 56px;
    border-radius: 8px;
}

.share-enemy-name {
    font-size: 0.85rem;
    font-weight: 600;
    text-align: center;
}

.share-enemy-hp {
    font-size: 0.78rem;
    color: var(--muted);
}

.share-enemy-toggles {
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem;
    justify-content: center;
}

.share-chip {
    padding: 0.15rem 0.6rem;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid rgba(255, 255, 255, 0.12);
    color: var(--accent);
    font-size: 0.74rem;
}

.share-results {
    display: flex;
    justify-content: center;
    gap: 2.5rem;
    margin-top: 1rem;
}

.share-result {
    display: flex;
    flex-direction: column;
    align-items: center;
}

.share-result-label {
    font-size: 0.72rem;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--muted);
}

.share-result-value {
    font-size: 1.4rem;
    font-weight: 700;
    color: var(--accent);
}

.share-result-value.win {
    color: var(--success);
}

.share-result-value.lose {
    color: var(--danger);
}

.share-result-sub {
    font-size: 0.78rem;
    color: var(--muted);
}

/* ── Stage + enemies ── */
.wave-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.4rem;
    margin: 0.9rem 0 0;
}

.wave-row .row-hint {
    margin-left: 0.4rem;
}

.wiki-link {
    margin-left: auto;
    font-size: 0.85rem;
    font-weight: 600;
    color: var(--accent);
    text-decoration: none;
    white-space: nowrap;
}

.wiki-link:hover {
    text-decoration: underline;
}

/* Same columns as .team-grid (components/EnemyCards: each enemy above its position 1-5 while 5 columns fit). */
.enemies-block {
    container-type: inline-size;
}

.title-sub {
    font-size: 0.9rem;
    font-weight: 400;
    color: var(--muted);
}

.team-grid.enemy-grid {
    margin-top: 0.75rem;
}

/* 5 columns of 170px + 4 gaps of 2rem */
@container (min-width: 978px) {
    .enemy-card.pos-1 {
        grid-column: 1;
    }

    .enemy-card.pos-2 {
        grid-column: 2;
    }

    .enemy-card.pos-3 {
        grid-column: 3;
    }

    .enemy-card.pos-4 {
        grid-column: 4;
    }

    .enemy-card.pos-5 {
        grid-column: 5;
    }
}

.enemy-tag {
    align-self: flex-start;
    font-size: 0.68rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--accent);
    border: 1px solid var(--border-strong);
    border-radius: 999px;
    padding: 0 0.5rem;
}

.enemy-row-title {
    margin: 1.25rem 0 0;
    text-align: center;
    font-size: 0.95rem;
    color: var(--accent-soft);
}

.enemy-row-hint {
    margin: 0.2rem auto 0;
    max-width: 720px;
    text-align: center;
    font-size: 0.78rem;
    color: var(--muted);
}

.enemy-card-extra {
    border-style: dashed;
    opacity: 0.85;
}

.enemy-card {
    display: flex;
    flex-direction: column;
    gap: 0.55rem;
    min-width: 0;
    padding: 0.75rem;
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 20px;
    background: rgba(255, 255, 255, 0.02);
    transition: border-color 0.15s, box-shadow 0.15s;
}

.enemy-card.main {
    border-color: rgba(255, 209, 110, 0.6);
    box-shadow: 0 0 0 1px rgba(255, 209, 110, 0.2);
}

.enemy-top {
    display: flex;
    gap: 0.6rem;
    align-items: center;
    min-width: 0;
}

.enemy-img {
    width: 52px;
    height: 52px;
    border-radius: 10px;
    flex-shrink: 0;
    background: rgba(0, 0, 0, 0.25);
}

.enemy-title {
    min-width: 0;
}

.enemy-name {
    font-weight: 600;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.enemy-break {
    font-size: 0.75rem;
    color: var(--muted);
}

.enemy-stat-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.3rem 0.5rem;
}

.enemy-stat {
    display: flex;
    flex-direction: column;
    min-width: 0;
}

.enemy-stat-label {
    font-size: 0.62rem;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--muted);
}

.enemy-stat-value {
    font-size: 0.82rem;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.enemy-elements {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.25rem;
    font-size: 0.78rem;
}


.weak {
    color: var(--success);
}

.resist {
    color: var(--muted);
}

.enemy-controls {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.4rem;
}

.rate-field {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    font-size: 0.8rem;
    color: var(--muted);
}

/* ── Team ── */
/* At most 5 columns (a full field: 5 members / 5 enemies), at least 170px each: fewer only when 5 don't fit. auto-fill
   keeps empty columns, so the team, its effects and the enemies above line up. */
.team-grid {
    display: grid;
    gap: 2rem;
    grid-template-columns: repeat(auto-fill, minmax(max(170px, calc((100% - 4 * 2rem) / 5)), 1fr));
}

.team-slot {
    position: relative;
    min-width: 0;
    padding: 1rem;
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 20px;
    transition: border-color 0.15s, box-shadow 0.15s;
}

.team-slot.dealer {
    border-color: rgba(255, 209, 110, 0.55);
    box-shadow: 0 0 0 1px rgba(255, 209, 110, 0.2), 0 0 12px rgba(255, 209, 110, 0.12);
}

.slot-title {
    font-size: 0.95rem;
    color: var(--accent-soft);
    text-align: center;
    margin: 0 0 0.5rem;
}

.dealer-slot-btn {
    position: absolute;
    top: -0.6rem;
    left: -0.6rem;
    z-index: 2;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 1.6rem;
    height: 1.6rem;
    padding: 0;
    background: var(--panel);
    border: 1px solid rgba(255, 255, 255, 0.15);
    border-radius: 50%;
    color: var(--muted);
    cursor: pointer;
    transition: background 0.15s, border-color 0.15s, transform 0.1s, color 0.15s;
}

.dealer-slot-btn:hover {
    border-color: rgba(255, 209, 110, 0.5);
    color: var(--accent-soft);
    transform: scale(1.08);
}

.dealer-slot-btn.active {
    background: rgba(255, 209, 110, 0.18);
    border-color: rgba(255, 209, 110, 0.75);
    color: var(--accent);
}

.team-slot.swap-source {
    border-color: rgba(255, 209, 110, 0.7);
    box-shadow: 0 0 0 1px rgba(255, 209, 110, 0.35), 0 0 12px rgba(255, 209, 110, 0.2);
}

.swap-slot-btn {
    position: absolute;
    top: -0.6rem;
    left: 1.2rem;
    z-index: 2;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 1.6rem;
    height: 1.6rem;
    padding: 0;
    background: var(--panel);
    border: 1px solid rgba(255, 255, 255, 0.15);
    border-radius: 50%;
    color: var(--muted);
    cursor: pointer;
    transition: background 0.15s, border-color 0.15s, transform 0.1s, color 0.15s;
}

.swap-slot-btn:hover {
    border-color: rgba(255, 209, 110, 0.5);
    color: var(--accent-soft);
    transform: scale(1.08);
}

.swap-slot-btn.active {
    background: rgba(255, 209, 110, 0.18);
    border-color: rgba(255, 209, 110, 0.75);
    color: var(--accent);
}

/* ── What was missing (damage seen in game) ── */
.diag-block {
    text-align: left;
    margin: 0 0 1rem;
    padding: 0.75rem 0.9rem;
    border: 1px solid var(--border);
    border-radius: var(--radius-sm);
    background: var(--bg-soft);
}

.diag-head {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0.5rem;
    margin-bottom: 0.6rem;
}

.diag-title {
    font-size: 0.78rem;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--accent);
    font-weight: 600;
}

.diag-sub {
    font-size: 0.8rem;
    color: var(--muted);
}

.diag-fields {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    gap: 0.75rem 1.25rem;
}

.diag-fields .field input.diag-input {
    width: 9rem;
    font-size: 0.9rem;
    padding: 0.3rem 0.45rem;
}

.diag-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 0.3rem;
}

.diag-actions {
    display: flex;
    align-items: center;
    gap: 0.5rem;
}

.diag-progress {
    font-size: 0.8rem;
    color: var(--muted);
}

.diag-results {
    margin-top: 0.75rem;
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
}

.diag-results.stale .diag-row {
    opacity: 0.6;
}

.diag-note,
.diag-foot {
    margin: 0;
    font-size: 0.8rem;
    color: var(--muted);
}

.diag-stale {
    color: var(--warning);
}

.diag-row {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 0.4rem 1rem;
    padding: 0.45rem 0.6rem;
    border: 1px solid var(--border);
    border-radius: 8px;
}

.diag-row.exact {
    border-color: var(--success);
}

.diag-missing {
    display: flex;
    flex-wrap: wrap;
    gap: 0.3rem;
    min-width: 0;
}

.diag-effect {
    font-size: 0.78rem;
    padding: 0.15rem 0.5rem;
    border-radius: 6px;
    border: 1px solid var(--border);
}

.diag-buff {
    color: var(--success-soft);
    border-color: rgba(121, 213, 170, 0.4);
}

.diag-debuff {
    color: var(--danger-soft);
    border-color: rgba(255, 155, 143, 0.4);
}

.diag-alt {
    color: var(--muted);
}

.diag-numbers {
    margin-left: auto;
    display: flex;
    align-items: baseline;
    gap: 0.6rem;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
}

.diag-dmg {
    font-weight: 700;
    color: var(--accent);
}

.diag-hit {
    font-size: 0.75rem;
    color: var(--muted);
}

.diag-diff {
    font-size: 0.8rem;
    color: var(--muted);
}

.diag-row.exact .diag-diff {
    color: var(--success);
    font-weight: 600;
}

/* ── Max damage ── */
.result-block {
    text-align: center;
    margin: 0 0 1rem;
}

.result-label {
    font-size: 0.78rem;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--muted);
}

.result-value {
    font-size: 1.8rem;
    font-weight: 700;
    color: var(--accent);
    font-variant-numeric: tabular-nums;
}

.result-unit {
    font-size: 0.85rem;
    font-weight: 500;
    color: var(--muted);
}

.result-sub {
    font-size: 0.85rem;
    color: var(--muted);
}

.sa-block {
    margin-top: 0.75rem;
}

.sa-hint {
    text-align: center;
    font-size: 0.8rem;
    color: var(--muted);
    margin: 0 0 0.6rem;
}

.sa-score-row {
    display: flex;
    justify-content: center;
    align-items: baseline;
    gap: 0.5rem;
    margin-bottom: 0.75rem;
    padding-top: 0.75rem;
    border-top: 1px solid var(--border);
}

.sa-score-label {
    font-size: 0.78rem;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--muted);
}

.sa-score-value {
    font-size: 1.3rem;
    font-weight: 700;
    color: var(--accent);
}

.sa-fields {
    display: flex;
    justify-content: center;
    flex-wrap: wrap;
    gap: 1.25rem;
    margin-bottom: 1rem;
}

.sa-fields .field {
    align-items: center;
}

.table-wrap {
    overflow-x: auto;
}

.dmg-table {
    width: 100%;
    border-collapse: collapse;
    font-variant-numeric: tabular-nums;
}

.dmg-table th,
.dmg-table td {
    padding: 0.45rem 0.65rem;
    border-bottom: 1px solid rgba(255, 255, 255, 0.06);
    text-align: right;
    white-space: nowrap;
}

.dmg-table th {
    font-size: 0.7rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--muted);
}

.dmg-table th:first-child,
.dmg-table td:first-child {
    text-align: left;
}

.dmg-table tr.dealer td {
    background: var(--accent-glow);
}

.dmg-table tr.dealer td:first-child {
    box-shadow: inset 2px 0 0 var(--accent);
}

.member-cell {
    display: flex;
    align-items: center;
    gap: 0.5rem;
}

.member-thumb {
    width: 30px;
    height: 30px;
    border-radius: 50%;
    object-fit: cover;
}

.dealer-badge {
    font-size: 0.62rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--accent);
    border: 1px solid var(--border-strong);
    border-radius: 999px;
    padding: 0 0.4rem;
}

.dmg-crit {
    font-weight: 700;
}

.dmg-name {
    font-size: 0.72rem;
    color: var(--muted);
    max-width: 11rem;
    margin-left: auto;
    overflow: hidden;
    text-overflow: ellipsis;
}

.dmg-note {
    opacity: 0.75;
}

.dmg-sub {
    font-size: 0.75rem;
    color: var(--muted);
}

/* ── Buffs & debuffs (card style of the Single Battle Calculator's "Buffs Received") ── */
.ailment-row {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    align-items: center;
    gap: 0.4rem 0.6rem;
    margin: -0.25rem 0 1rem;
}

.ailment-row-label {
    font-size: 0.8rem;
    color: var(--muted);
}

.ailment-icon {
    width: 16px;
    height: 16px;
}

.ailment-chip .struck {
    text-decoration: line-through;
}

.effects-summary {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    align-items: center;
    gap: 0.5rem 0.9rem;
    margin-bottom: 1rem;
}

.legend {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    font-size: 0.8rem;
}

.legend::before {
    content: "";
    width: 10px;
    height: 10px;
    border-radius: 3px;
}

.legend-buff::before {
    background: var(--success);
}

.legend-debuff::before {
    background: var(--danger);
}

.legend-support::before {
    background: #4a8fe0;
}

.legend-off::before {
    background: rgba(255, 255, 255, 0.25);
}

.fx-section {
    margin-top: 1.1rem;
}

.fx-section-head {
    display: flex;
    align-items: baseline;
    gap: 0.6rem;
    padding: 0 0.2rem 0.3rem;
    margin-bottom: 0.5rem;
    border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.fx-section-title {
    font-size: 0.8rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--accent-soft);
}

.fx-section-count {
    font-size: 0.75rem;
    color: var(--muted);
}

.fx-section-head .link-btn {
    margin-left: auto;
}

.effects-block {
    container-type: inline-size;
}

.fx-row-title {
    margin: 0.6rem 0 0.35rem;
    font-size: 0.72rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
}

.fx-row-buffs {
    color: var(--success);
}

.fx-row-debuffs {
    color: var(--danger);
}

/* Same columns as .team-grid (auto-fill keeps empty slots so each cell stays under its member). */
.team-grid.fx-grid {
    align-items: start;
}

.fx-cell {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    min-width: 0;
}

.fx-cell-head {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    min-width: 0;
}

/* Green: buff on the damage dealer. Red: debuff on the enemies. Grey: turned off / can't reach. */
.fx-card {
    --fx: var(--success);
    --fx-bg: rgba(20, 100, 40, 0.16);
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 0.45rem 0.6rem;
    border-radius: 8px;
    border: 1px solid rgba(255, 255, 255, 0.06);
    border-left: 3px solid var(--fx);
    background: var(--fx-bg);
    font-size: 0.8rem;
    text-align: left;
    cursor: pointer;
    transition: background 0.12s, border-color 0.12s, opacity 0.12s;
}

.fx-card.fx-debuff {
    --fx: var(--danger);
    --fx-bg: rgba(180, 40, 40, 0.16);
}

/* buffs on a vortex / DoT owner who isn't the damage dealer */
.fx-card.fx-support-buff {
    --fx: #4a8fe0;
    --fx-bg: rgba(40, 90, 180, 0.18);
}

.fx-card.fx-support-debuff {
    --fx: #8e1f1f;
    --fx-bg: rgba(110, 20, 20, 0.22);
}

.fx-card:hover {
    filter: brightness(1.15);
}

.fx-card.fx-off,
.fx-card.fx-alt,
.fx-card.fx-na {
    --fx: rgba(255, 255, 255, 0.2);
    --fx-bg: rgba(255, 255, 255, 0.02);
    opacity: 0.6;
}

.fx-card.fx-off .fx-name,
.fx-card.fx-off .fx-value {
    text-decoration: line-through;
}

.fx-card.fx-na {
    border-left-style: dashed;
    cursor: default;
}

.fx-card.fx-na:hover {
    filter: none;
}

.fx-thumb {
    width: 26px;
    height: 26px;
    border-radius: 50%;
    object-fit: cover;
    flex-shrink: 0;
}

.fx-caster {
    font-size: 0.85rem;
    font-weight: 600;
    color: var(--text-light);
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.fx-switch {
    margin-left: auto;
    font-size: 0.66rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--fx);
    border: 1px solid var(--fx);
    border-radius: 999px;
    padding: 0 0.45rem;
}

.fx-effect {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 0.5rem;
}

.fx-name {
    font-weight: 600;
    color: var(--fx);
}

.fx-value {
    font-weight: 700;
    color: var(--fx);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
}

.fx-rate {
    font-size: 0.7rem;
    font-weight: 600;
    color: var(--fx);
    opacity: 0.85;
}

.fx-desc {
    font-size: 0.74rem;
    color: var(--muted);
    line-height: 1.35;
    white-space: pre-line;
}

.fx-meta {
    display: flex;
    gap: 0.4rem;
    flex-wrap: wrap;
}

.fx-id,
.fx-cond {
    color: var(--muted);
    font-size: 0.65rem;
    font-family: monospace;
}

.fx-id {
    cursor: pointer;
    transition: color 0.12s, text-shadow 0.12s;
}

.fx-id:hover {
    color: var(--success);
    text-shadow: 0 0 4px rgba(122, 247, 173, 0.55);
}

.fx-foot {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.3rem 0.6rem;
}

.fx-target {
    font-size: 0.72rem;
    color: var(--muted);
}

.fx-stacks {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
    font-size: 0.72rem;
    color: var(--muted);
}

.fx-stacks .num {
    width: 3.5em;
}

.fx-enemies {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.25rem;
    font-size: 0.72rem;
    color: var(--muted);
}

.fx-enemy {
    min-width: 1.6rem;
    padding: 0.05rem 0.35rem;
    border-radius: 6px;
    border: 1px solid rgba(255, 255, 255, 0.18);
    background: transparent;
    color: var(--muted);
    font-size: 0.72rem;
    cursor: pointer;
}

.fx-enemy.fx-ally {
    padding: 1px;
    line-height: 0;
}

.fx-ally-thumb {
    width: 22px;
    height: 22px;
    border-radius: 5px;
    opacity: 0.45;
}

.fx-enemy.on .fx-ally-thumb {
    opacity: 1;
}

.fx-enemy.on {
    border-color: var(--fx);
    background: var(--fx);
    color: #fff;
}

/* ── Battle simulator ── */
.sim-controls {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.35rem;
    margin-bottom: 1rem;
}

.sim-hint {
    margin: 0 0 0.5rem;
    max-width: 640px;
    text-align: center;
    font-size: 0.78rem;
    color: var(--muted);
}

.party-buff-row {
    display: flex;
    align-items: flex-start;
    gap: 0.5rem;
    margin-top: 0.4rem;
    max-width: 100%;
}

.party-buff-label {
    font-size: 0.8rem;
    color: var(--muted);
    padding-top: 0.3rem;
}

/* The pill toggle stretched over one column per party buff, with that buff's effects in the column below it. */
.party-buff {
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
    width: calc(var(--count) * 190px);
    max-width: calc(100vw - 7rem);
}

.party-buff :deep(.fight-mode-row),
.party-buff :deep(.fight-mode-toggle) {
    display: grid;
    width: 100%;
}

.party-buff-effects {
    display: grid;
    grid-template-columns: repeat(var(--count), minmax(0, 1fr));
    gap: 3px;
    padding: 0 3px;
}

.party-buff-col {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    padding: 0.35rem 0.5rem;
    border-radius: 10px;
    border: 1px solid transparent;
    font-size: 0.74rem;
    color: var(--muted);
    text-align: left;
    cursor: pointer;
}

.party-buff-col.active {
    color: var(--text);
    background: var(--accent-glow);
    border-color: var(--border-strong);
}

.party-buff-charge {
    font-size: 0.7rem;
    opacity: 0.75;
}

.raid-panel {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    margin: 0 auto 1rem;
    max-width: 820px;
    width: 100%;
    padding: 0.75rem 1rem;
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-sm);
    background: rgba(255, 255, 255, 0.02);
}

.raid-head,
.raid-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.4rem 0.6rem;
}

.raid-head {
    font-weight: 600;
}

.actions-card {
    padding: 0.6rem 1rem;
}

.actions-head {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0.3rem 0.8rem;
    margin-bottom: 0.4rem;
}

.actions-head .section-title {
    margin: 0;
}

.actions-head .btn {
    margin-left: auto;
}

.actions-row {
    display: flex;
    flex-wrap: nowrap;
    align-items: center;
    gap: 0.3rem;
    overflow-x: auto;
    padding-bottom: 0.3rem;
    font-size: 0.82rem;
    flex-direction: column;
}

.act-chip {
    flex: none;
    white-space: nowrap;
    padding: 0.15rem 0.5rem;
    border: 1px solid var(--border);
    border-radius: var(--radius-sm);
    background: var(--bg-soft);
}

.act-chip b {
    margin-right: 0.3rem;
    opacity: 0.6;
    font-weight: 600;
}

.act-chip.ult {
    border-color: var(--accent);
    color: var(--accent);
}

.act-chip.skill {
    border-color: var(--accent-soft);
}

.act-chip.next {
    border-style: dashed;
    opacity: 0.75;
}

.act-div {
    flex: none;
    white-space: nowrap;
    font-size: 0.72rem;
    opacity: 0.6;
    padding: 0 0.15rem;
}

.run-sim-row {
    display: flex;
    justify-content: center;
    gap: 0.6rem;
    margin: 0 auto 0.75rem;
}

.run-sim-btn {
    display: block;
    margin: 0 auto 0.75rem;
}

.sim-tools {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    align-items: center;
    gap: 0.5rem;
    margin: 0 auto 1rem;
}

.sim-status {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    align-items: center;
    gap: 0.6rem;
    margin-bottom: 1rem;
}

.result-pill {
    font-weight: 700;
    font-size: 0.85rem;
    padding: 0.2rem 0.8rem;
    border-radius: 999px;
    border: 1px solid currentColor;
}

.result-pill.win {
    color: var(--success);
}

.result-pill.lose {
    color: var(--danger);
}

.result-pill.waiting {
    color: var(--accent);
}

.pick-panel {
    margin: 0.5rem auto 0;
    max-width: 640px;
    width: 100%;
    padding: 0.75rem 1rem;
    border: 1px solid var(--accent);
    border-radius: var(--radius-sm);
    background: var(--bg-soft);
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    scroll-margin: 1rem;
}

.pick-head {
    font-weight: 700;
    color: var(--accent);
}

.pick-label {
    overflow-wrap: anywhere;
}

.pick-undo {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
    overflow-wrap: anywhere;
}

.pick-options {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
}

.pick-btn {
    display: inline-flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.1rem;
    text-align: left;
}

.loadout-progress {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 0.5rem;
    margin: -0.25rem 0 0.5rem;
    font-size: 0.78rem;
    color: var(--muted);
}

.nerd-toggle {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    width: 100%;
    padding: 0;
    background: transparent;
    border: none;
    color: var(--text);
    cursor: pointer;
    text-align: left;
}

.nerd-title {
    margin: 0;
}

.nerd-chevron {
    flex: none;
    transition: transform 0.15s;
}

.nerd-chevron.open {
    transform: rotate(90deg);
}

.nerd-card .hint-text {
    margin-top: 0.75rem;
}

.debug-sections {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    width: 100%;
}

.debug-section-row {
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 6px;
    overflow: hidden;
}

.debug-section-header {
    padding: 0.4rem 0.75rem;
    background: rgba(255, 255, 255, 0.04);
    font-size: 0.85rem;
    font-weight: 600;
}

.debug-section-grid {
    display: grid;
    /* one column per unit, at most 5 (a full field), like the team */
    grid-template-columns: repeat(auto-fill, minmax(max(170px, calc((100% - 4 * 0px) / 5)), 1fr));
}

.debug-slot {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    min-width: 0;
    padding: 0.4rem;
    border-right: 1px solid rgba(255, 255, 255, 0.04);
}

.debug-slot:last-child {
    border-right: none;
}

.debug-slot-title {
    margin: 0.4rem 0 0.2rem;
    padding: 0 0.5rem;
    font-size: 0.95rem;
    color: var(--text);
}

.debug-pre {
    text-align: left;
    margin: 0;
    font-size: 0.78rem;
    overflow-x: auto;
    white-space: pre-wrap;
    word-break: break-word;
}
</style>
