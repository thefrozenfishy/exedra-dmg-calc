<!-- PvE Simulator, Link Raid stages: "Find ideal config". Concrete options per member (portraits, supports, a crystalis
     pool whose every set of 3 is tried, optionally the SPD sub crystalis 0-4) and concrete member orders; every
     combination is played on full auto with the same seeds (models/LinkRaidConfigSearch) and ranked by damage to the boss. -->
<template>
    <div class="cfg-search">
        <div class="cfg-head" @click="open = !open">
            <span class="filters-heading">Find ideal config</span>
            <span class="row-hint">plays every combination of the options below on full auto with the same seeds and ranks them by
                damage to the boss</span>
            <span class="cfg-toggle">{{ open ? '▾' : '▸' }}</span>
        </div>
        <template v-if="open">
            <div class="cfg-members">
                <div v-for="(m, mi) in members" :key="m.name" class="cfg-member">
                    <div class="cfg-member-head">
                        <!-- the kioku tried in this place: buttons to switch whose options are shown once there are several -->
                        <div class="cfg-cands">
                            <span v-for="(cd, ci) in candidatesOf(m)" :key="cd.name" class="cfg-cand"
                                :class="{ on: activeIdx(mi) === ci, multi: !!m.alts?.length }" :title="ci === 0 ? `${cd.name} (on the team)` : `${cd.name}: try in ${m.name}'s place`"
                                @click="active[mi] = ci">
                                <img :src="kiokuImage(candMainOf(mi, ci)?.id ?? 0)" alt="" class="cfg-thumb" @error="hideImg" />
                                <button v-if="ci > 0" type="button" class="cfg-cand-x" title="Stop trying this kioku here" @click.stop="removeAlt(mi, ci)">×</button>
                            </span>
                            <button type="button" class="cfg-cand-add" :class="{ on: adding === mi }" :title="`Also try another kioku in ${m.name}'s place`"
                                @click="adding = adding === mi ? null : mi">+</button>
                        </div>
                        <div>
                            <div class="cfg-name">{{ activeOf(mi).name }}</div>
                            <div class="row-hint">{{ perMember[mi] ?? 0 }} option{{ perMember[mi] === 1 ? '' : 's' }}<template v-if="m.alts?.length">
                                    with {{ m.alts.length + 1 }} kioku</template></div>
                        </div>
                    </div>
                    <div v-if="adding === mi" class="cfg-alt-picker">
                        <span class="field-label">Also try in {{ m.name }}'s place:</span>
                        <CharacterSelector :selected="undefined" :filter="altFilter(mi)" @select="(ch: Character | undefined) => addAlt(mi, ch)" />
                    </div>

                    <template v-for="c in [activeOf(mi)]" :key="c.name">
                        <div class="cfg-group">
                            <span class="field-label">Portraits</span>
                            <div v-for="(p, i) in c.portraits" :key="p" class="cfg-opt" :title="portraitDesc(p)">
                                <img v-if="p && portraits[p]" :src="portraitImage(p)" alt="" class="cfg-opt-img" @error="hideImg" />
                                <span class="cfg-opt-name">{{ p || 'No portrait' }}</span>
                                <span v-if="isCurrent(mi, 'portrait', p)" class="cfg-now">now</span>
                                <button type="button" class="cfg-x" title="Remove" @click="c.portraits.splice(i, 1)">×</button>
                            </div>
                            <PortraitSelector :model-value="''" :element="candMain(mi).element"
                                @update:model-value="(v: string) => { if (v && !c.portraits.includes(v)) c.portraits.push(v) }" />
                        </div>

                        <div class="cfg-group">
                            <span class="field-label">Crystalis <span class="muted">· {{ setCount(c) }} set{{ setCount(c) === 1 ? '' : 's' }}</span></span>
                            <template v-for="id in crysShown(c)" :key="id">
                            <div class="cfg-opt crys-opt" :class="{ locked: c.lockedCrys.includes(id) }" :title="crysDesc(id)">
                                <LockToggle :locked="c.lockedCrys.includes(id)" lock-title="Guaranteed: in every set (only the other slots are searched)"
                                    unlock-title="Not guaranteed" @toggle="toggleLock(c, id)" />
                                <img v-if="crystalises[id]" :src="crysImage(id)" alt="" class="cfg-opt-img" @error="hideImg" />
                                <span class="cfg-opt-name">{{ crysName(id) }}</span>
                                <span v-if="c.lockedCrys.includes(id)" class="cfg-lock-tag">guaranteed</span>
                                <span v-if="isPrimary(mi) && currentPicks[mi]?.crys.includes(id)" class="cfg-now">now</span>
                                <button type="button" class="cfg-x" title="Remove" @click="removeCrys(c, id)">×</button>
                            </div>
                            <!-- SPD subs on, a crystalis with stats but no SPD sub: which of its subs is tested as SPD -->
                            <div v-if="c.spd.on && needsSpdPick(mi, id)" class="cfg-spd-pick"
                                :class="{ missing: spdSlotOf(candMain(mi), c, id) < 0 }">
                                <span class="cfg-spd-pick-label">SPD in:</span>
                                <button v-for="(sub, si) in subsOf(candMain(mi), id)" :key="si" type="button" class="cfg-sub-pill"
                                    :class="{ on: c.spdSlot[id] === si }" :title="`Test SPD in place of ${subName(sub)} on ${crysName(id)}`"
                                    @click="pickSpdSlot(c, id, si)">{{ subName(sub) }}</button>
                            </div>
                            </template>
                            <CrysSelector :model-value="0" :character-id="candMain(mi).id" :character-element="candMain(mi).element" include-low-rarity
                                placeholder="+ crystalis…" @update:model-value="(id: number) => { if (id && !c.crys.includes(id)) c.crys.push(id) }" />
                            <span v-if="c.lockedCrys.length > 3" class="row-hint warn">At most 3 can be guaranteed</span>
                            <span v-else class="row-hint cfg-crys-plan">Locked crys are guaranteed in all searches</span>
                            <label class="cfg-check" title="Test every crystalis above with these 3 sub crystalis instead of its own (e.g. HP / DEF / SPD on all of them); Try SPD subs then varies their SPD sub">
                                <input type="checkbox" :checked="hasSubsAll(c)" @change="toggleSubsAll(mi, c)" /> Same subs on every crystalis
                            </label>
                            <template v-if="hasSubsAll(c)">
                                <SubCrysBar :sub-crys="c.subsAll!" :grouped-sub-crys="groupedSubCrys" @update="(v: number[]) => { c.subsAll = v }" />
                                <div v-if="c.spd.on && !c.subsAll!.some(isSpdSub) && !c.subsAll!.every(x => !x)" class="cfg-spd-pick"
                                    :class="{ missing: c.spdSlot[0] === undefined }">
                                    <span class="cfg-spd-pick-label">SPD in:</span>
                                    <button v-for="(sub, si) in c.subsAll!" :key="si" type="button" class="cfg-sub-pill"
                                        :class="{ on: c.spdSlot[0] === si }" :title="`Test SPD in place of ${subName(sub)} on every crystalis`"
                                        @click="pickSpdSlot(c, 0, si)">{{ subName(sub) }}</button>
                                </div>
                            </template>
                        </div>

                        <div class="cfg-group">
                            <span class="field-label">Supports</span>
                            <div v-for="(sp, i) in c.supports" :key="sp ?? '-'" class="cfg-opt" :title="supportDesc(sp)">
                                <img v-if="sp && charByName.get(sp)" :src="kiokuImage(charByName.get(sp)!.id)" alt="" class="cfg-opt-img" @error="hideImg" />
                                <span class="cfg-opt-name">{{ sp ?? 'No support' }}</span>
                                <span v-if="isCurrent(mi, 'support', sp)" class="cfg-now">now</span>
                                <button type="button" class="cfg-x" title="Remove" @click="c.supports.splice(i, 1)">×</button>
                            </div>
                            <!-- CharacterSelector puts its two filter checkboxes 1.5rem above its search box: room for them -->
                            <div class="cfg-supp-picker">
                                <CharacterSelector :selected="undefined" :main="candMain(mi)" :filter="supportFilter(c)"
                                    @select="(ch: Character | undefined) => { if (ch && !c.supports.includes(ch.name)) c.supports.push(ch.name) }" />
                            </div>
                        </div>

                        <div class="cfg-group">
                            <label class="cfg-check" :title="'Each crystalis\' SPD slot at 0-4 (its SPD sub; the first sub when its subs are not filled in; for one with other stats, the sub you pick under it); SPD totals in the range are tried. SPD decides who acts first.'">
                                <input v-model="c.spd.on" type="checkbox" /> Try SPD subs
                            </label>
                            <div v-if="c.spd.on" class="cfg-spd">
                                <label title="The SPD totals to test: numbers and ranges, e.g. 1-4,8,12 (= 1 2 3 4 8 12), 0,4,8,12 for whole SPD +4 subs, 0-12 for every value">totals
                                    <input class="cfg-spd-list" :value="c.spd.values ?? spdRangeText(c)" type="text" placeholder="0-12"
                                        @change="e => setSpdList(c, (e.target as HTMLInputElement).value)" /></label>
                                <span v-if="c.spd.values && !parseSpdList(c.spd.values)" class="row-hint warn">not readable</span>
                                <span class="row-hint cfg-spd-help">Totals from 0 to 12, separated by commas; a dash for a range: <code>1-4,8,12</code> tests
                                    1, 2, 3, 4, 8 and 12</span>
                                <span class="row-hint">now {{ nowSpd(mi) }}</span>
                            </div>
                            <p v-if="c.spd.on && shortfall(mi).sets" class="row-hint warn cfg-spd-warn">
                                ⚠ {{ shortfall(mi).sets }} of {{ shortfall(mi).total }} crystalis set{{ shortfall(mi).total === 1 ? '' : 's' }} can't reach SPD
                                {{ c.spd.max }} (4 per SPD sub){{ shortfall(mi).noSlot.length ? (hasSubsAll(c) ? ': pick an "SPD in" sub under the shared subs' : `: pick an "SPD in" sub on ${shortfall(mi).noSlot.map(crysName).join(', ')}`)
                                    : ''}}. Those sets are tested at their maximum.</p>
                        </div>
                    </template>
                </div>
            </div>

            <div class="cfg-orders">
                <div class="cfg-orders-head">
                    <span class="field-label">Orders (positions left to right)</span>
                    <button type="button" class="btn btn-sm" @click="orders.push([...(orders[orders.length - 1] ?? identity)])">+ Add order</button>
                    <button type="button" class="btn btn-sm" :disabled="!allowed.length"
                        :title="`Every order where each member stands at one of its allowed positions (below)`" @click="orders = allowed">All allowed orders
                        ({{ allowed.length }})</button>
                    <button type="button" class="btn btn-sm" @click="orders = [identity]">Only current</button>
                </div>
                <div class="cfg-positions">
                    <div v-for="(m, mi) in members" :key="m.name" class="cfg-pos-row">
                        <img :src="kiokuImage(mains[mi].id)" alt="" class="cfg-order-thumb" :title="m.name" @error="hideImg" />
                        <button v-for="pos in members.length" :key="pos" type="button" class="cfg-pos"
                            :class="{ on: posAllowed(m, pos - 1) }" :title="`Allow ${m.name} at position ${pos}`"
                            @click="togglePos(m, pos - 1)">{{ pos }}</button>
                        <button type="button" class="cfg-link" title="Only this member's current position" @click="m.positions = [mi]">lock here</button>
                        <button v-if="m.positions.length" type="button" class="cfg-link" @click="m.positions = []">any</button>
                    </div>
                    <span class="row-hint">Allowed positions for "All allowed orders" (e.g. a healer on 1 and {{ members.length }} only)</span>
                </div>
                <div v-for="(o, oi) in orders" :key="oi" class="cfg-order">
                    <span v-for="(mi, p) in o" :key="p" class="cfg-order-cell">
                        <button type="button" class="cfg-arrow" :disabled="p === 0" title="Move left" @click="swap(o, p, p - 1)">‹</button>
                        <img :src="kiokuImage(mains[mi].id)" alt="" class="cfg-order-thumb" :title="members[mi].name" @error="hideImg" />
                        <button type="button" class="cfg-arrow" :disabled="p === o.length - 1" title="Move right" @click="swap(o, p, p + 1)">›</button>
                    </span>
                    <span v-if="isIdentity(o)" class="cfg-now">now</span>
                    <span v-if="duplicateOrder(oi)" class="row-hint warn">duplicate</span>
                    <button v-if="orders.length > 1" type="button" class="cfg-x" title="Remove this order" @click="orders.splice(oi, 1)">×</button>
                </div>
            </div>

            <div class="cfg-run">
                <label class="field-inline"><span class="field-label">Seeds</span>
                    <input v-model.number="seedCount" type="number" min="1" max="200" /></label>
                <label class="field-inline" title="The seeds are this one and the next ones; every config plays the same seeds"><span class="field-label">First seed</span>
                    <input v-model.number="firstSeed" type="number" min="0" /></label>
                <span class="row-hint" :title="countApprox ? 'Before configs that put a kioku, support or portrait twice are left out (counted exactly when you start)' : ''">{{
                    countApprox ? 'up to ' : '' }}{{ fmt(configCount) }} config{{ configCount === 1 ? '' : 's' }} × {{ seeds.length }} seeds =
                    <b :class="{ warn: battleCount > WARN_BATTLES }">{{ fmt(battleCount) }} battles</b><span v-if="estimate && !running" title="If every config played every seed (nothing dropped or skipped), at the last run's speed per battle"> · worst case ~{{ estimate }}</span></span>
                <label class="field-inline" :title="PRUNE_TITLE"><span class="field-label">Drop weak configs</span>
                    <select v-model="pruneMode" class="cfg-select">
                        <option value="careful">Careful</option>
                        <option value="fast">Fast</option>
                        <option value="scout" :title="SCOUT_TITLE">Scout (skip weak teams)</option>
                        <option value="off">Off (every seed)</option>
                    </select></label>
                <label class="field-inline" title="Only the best this many configs are kept (with every seed played); the rest are forgotten as the search goes, so a search can be as big as you like"><span
                        class="field-label">Keep best</span>
                    <input v-model.number="keepTop" type="number" min="10" max="100000" step="100" /></label>
                <span class="cfg-cpu" :title="`Worker threads playing battles at once (each uses one CPU core; this computer has ${maxWorkers + 1}). Can be changed while it runs: fewer workers take effect as each finishes its config.`">
                    <span class="field-label">CPU</span>
                    <input v-model.number="workers" type="range" min="1" :max="maxWorkers" step="1" />
                    <span class="row-hint">{{ workers }} / {{ maxWorkers + 1 }} cores</span>
                </span>
                <button v-if="running" type="button" class="btn" :title="paused ? 'Continue the search' : 'Stop starting new configs (the ones being played finish); the CPU is free until you continue'"
                    @click="togglePause">{{ !paused ? '⏸ Pause' : optionsChanged ? '▶ Continue with changes' : '▶ Continue' }}</button>
                <span v-if="paused && optionsChanged" class="row-hint">options changed: continuing keeps the finished configs
                    that are still in the options and plays only the new ones</span>
                <button v-if="canResume" type="button" class="btn"
                    :title="`The last search stopped after ${results.length} of ${lastRun?.total} configs: play the rest (same seeds, its own options)`"
                    @click="resume">▶ Resume ({{ results.length }} / {{ lastRun?.total }})</button>
                <button v-if="!running" type="button" class="btn btn-accent" :disabled="!configCount" @click="run">Find ideal config</button>
                <button v-else type="button" class="btn" @click="cancel">Cancel</button>
            </div>
            <p v-if="!configCount && clashes.length" class="row-hint warn">Nothing to run: {{ clashes.join('; ') }}. Each portrait and
                support can only be on one member, so give one of them another option.</p>
            <p v-if="configCount > WARN_CONFIGS && !running" class="row-hint warn">Big search: {{ bigSearchText }}.</p>
            <p class="row-hint">Full auto, seeded RNG, the boss HP at start, enemy buff and season / EX bonus settings as on this page. A
                support that is a team member, or two members with the same support or portrait, are skipped.</p>

            <div v-if="running && streamStatus.phase" class="cfg-progress row-hint">
                <span class="cfg-spinner" />
                <template v-if="streamStatus.phase === 'scanning'">Finding the next configs to play (most combinations can clash: a kioku, support or
                    portrait twice){{ streamStatus.scanned ? ` · ${fmt(streamStatus.scanned)} checked, ${fmt(streamStatus.valid)} playable so far` : '' }}…</template>
                <template v-else-if="!streamStatus.hasLeader">Playing the first {{ fmt(streamStatus.inFlight) }} configs with every seed: weak configs are
                    dropped after 3 seeds once one has finished and leads…</template>
                <template v-else>{{ fmt(streamStatus.inFlight) }} configs in play{{ paused ? ' (paused: those finish, no new ones start)' : '' }}</template>
            </div>
            <div v-if="running || results.length" class="cfg-progress">
                <progress :value="done" :max="total" />
                <span class="row-hint"><template v-if="lastRun?.stream && !running && lastRun.stream.cursor >= lastRun.stream.total">Done: all {{
                        fmt(lastRun.stream.playable ?? lastRun.stream.tested) }} playable configs tested<template v-if="skippedText(lastRun.stream)"> (skipped: {{
                        skippedText(lastRun.stream) }})</template></template><template v-else-if="lastRun?.stream">{{ fmt(lastRun.stream.tested) }}
                        configs tested ({{ Math.floor(100 * (lastRun.stream.progress ?? 0)) }}% of the search)<template v-if="lastRun.stream.dropped"> · {{ fmt(lastRun.stream.dropped) }} dropped early</template> · best {{ fmt(results.length) }}
                        kept</template><template v-else>{{ fmt(done) }} / {{ fmt(total) }} battles<template v-if="prunedCount"> · {{ prunedCount }} of {{
                            results.length }} configs dropped early</template></template><template
                        v-if="running && eta"> · {{ eta }} left</template></span>
            </div>

            <div v-if="results.length" class="cfg-results">
                <div class="cfg-results-head">
                    <span class="field-label">Rank by</span>
                    <select v-model="sortKey">
                        <option value="mean">Average</option>
                        <option value="median">Median</option>
                        <option value="min">Worst seed</option>
                        <option value="max">Best seed</option>
                    </select>
                    <span v-if="baseline" class="row-hint">current config: {{ fmt(baseline[sortKey]) }}</span>
                    <span class="row-hint cfg-legend"><span class="lg changed" /> differs from now · <span class="lg moved" /> moved ·
                        bar = seed spread (<span class="lg dot" /> seed, <span class="lg dot win" /> cleared)</span>
                </div>
                <div class="cfg-select-bar">
                    <span class="row-hint">{{ runLabel }}</span>
                    <button v-if="history.length" type="button" class="btn btn-sm" :disabled="running" title="The results this re-run came from"
                        @click="back">‹ Back</button>
                    <span class="cfg-select-actions">
                        <label class="field-inline"><button type="button" class="btn btn-sm" :disabled="running" @click="selectTop">Select top</button>
                            <input v-model.number="topN" type="number" min="1" max="100" /></label>
                        <button v-if="selected.size" type="button" class="btn btn-sm" @click="selected = new Set()">Clear ({{ selected.size }})</button>
                        <button type="button" class="btn btn-sm btn-accent" :disabled="running || !selected.size"
                            :title="`Play the selected configs (and the current one) again with ${seeds.length} seeds from seed ${seeds[0]} (Seeds / First seed above)`"
                            @click="rerunSelected">Re-run selected ({{ seeds.length }} seeds)</button>
                        <button type="button" class="btn btn-sm" :disabled="running || !selected.size"
                            title="Add the selected configs' portraits, supports, crystalis, SPD totals and orders to the options above, as the base of a new search"
                            @click="addSelectedAsOptions">Add as options</button>
                    </span>
                </div>
                <div class="cfg-rows">
                    <div v-for="(r, i) in shownRows" :key="r.index" class="cfg-row"
                        :class="{ current: r === baseline, top: i === 0 && !r.pruned, picked: selected.has(r.index), pruned: !!r.pruned }">
                        <input type="checkbox" class="cfg-pick" :checked="selected.has(r.index)" title="Select (re-run or use as options)"
                            @change="toggleSelect(r)" />
                        <div class="cfg-rank">{{ i + 1 }}</div>
                        <div class="cfg-team">
                            <div v-for="t in tiles(r)" :key="t.mi" class="cfg-tile" :class="{ moved: t.moved }"
                                :title="t.moved ? `${t.name} (another position than on the team now)` : t.name">
                                <div class="cfg-tile-imgs">
                                    <img :src="kiokuImage(t.id)" :alt="t.name" class="cfg-kioku" @error="hideImg" />
                                    <img v-if="t.supportId" :src="kiokuImage(t.supportId)" :alt="t.support ?? ''" :title="`Support: ${t.support}`"
                                        class="cfg-sub-img cfg-supp" :class="{ changed: t.supportChanged }" @error="hideImg" />
                                    <img v-if="t.portrait && portraits[t.portrait]" :src="portraitImage(t.portrait)" :alt="t.portrait"
                                        :title="portraitDesc(t.portrait)" class="cfg-sub-img cfg-port" :class="{ changed: t.portraitChanged }" @error="hideImg" />
                                </div>
                                <div class="cfg-tile-crys">
                                    <span v-for="c in t.crys" :key="c.id" class="cfg-crys-cell" :title="crysDesc(c.id)">
                                        <img :src="crysImage(c.id)" :alt="crysName(c.id)" class="cfg-crys-icon"
                                            :class="{ changed: c.changed, locked: c.locked }" @error="hideImg" />
                                        <span class="cfg-crys-short" :class="{ changed: c.changed }">{{ crysShort(c.id) }}</span>
                                    </span>
                                </div>
                                <div v-if="t.spd !== undefined" class="cfg-spd-badge" :class="{ changed: t.spdChanged, capped: t.spdCapped }"
                                    :title="t.spdCapped ? `SPD from the SPD subs: capped at +${t.spd}, this crystalis set can't reach your range` : 'SPD from the SPD subs'">SPD +{{ t.spd }}<template v-if="t.spdCapped"> ⚠</template></div>
                            </div>
                        </div>
                        <div class="cfg-score">
                            <div class="cfg-mean">{{ fmt(r[sortKey]) }}<span v-if="runMaxHp" class="cfg-hp-pct"
                                    :title="`${fmt(r[sortKey])} of the boss's ${fmt(runMaxHp)} max HP`">{{ hpPct(r[sortKey]) }} of boss HP</span><span
                                    v-if="baseline && r !== baseline" class="delta"
                                    :class="r[sortKey] >= baseline[sortKey] ? 'up' : 'down'">{{ pct(r[sortKey], baseline[sortKey]) }}</span></div>
                            <div class="cfg-range" :title="seedTitle(r)">
                                <span class="cfg-range-bar" :style="rangeStyle(r)" />
                                <span class="cfg-range-mean" :style="{ left: barPos(r.mean) }" />
                                <span v-for="s in r.seeds" :key="s.seed" class="cfg-range-seed" :class="{ win: s.end === 'win' }"
                                    :style="{ left: barPos(s.damage) }" :title="`${seedLine(s)}\nClick: put this config on the team and replay this seed in the simulator`"
                                    @click.stop="replay(r, s.seed)" />
                            </div>
                            <div class="cfg-score-sub">{{ sortKey === 'mean' ? 'avg' : sortKey === 'median' ? 'median' : sortKey === 'min' ? 'worst' : 'best' }}
                                · {{ fmtShort(r.min) }} – {{ fmtShort(r.max) }}<template v-if="runMaxHp"> ({{ hpPct(r.min) }} – {{ hpPct(r.max) }})</template><span v-if="r.wins" class="cfg-wins"> · {{ r.wins }}/{{ r.seeds.length }} clears</span><span
                                    v-if="r.errors" class="warn" :title="errorTitle(r)"> · ⚠ {{ r.errors }}</span><span v-if="r.pruned" class="cfg-pruned-tag"
                                    title="Clearly behind the best config on the same seeds: not played further"> · dropped after {{ r.pruned }} seeds</span><span
                                    v-else-if="ran && lastRun && r.seeds.length < lastRun.seeds.length" class="row-hint"> · {{ r.seeds.length }}/{{ lastRun.seeds.length }} seeds so far</span></div>
                        </div>
                        <div class="cfg-act">
                            <span v-if="r === baseline" class="cfg-now">current</span>
                            <button v-else type="button" class="btn btn-sm" title="Put this config on the team above" @click="apply(r)">Use</button>
                        </div>
                    </div>
                </div>
                <button v-if="sorted.length > shownRows.length" type="button" class="btn btn-sm" @click="showAll = true">Show all {{ sorted.length }}</button>
            </div>
        </template>
    </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, reactive, ref, shallowRef, watch } from 'vue'
import type { TeamSlot } from '../types/BestTeamTypes'
import type { Character } from '../types/KiokuTypes'
import { getPortraitDescription, getSubCrystalises } from '../types/KiokuTypes'
import { crystalises, portraits } from '../utils/helpers'
import PortraitSelector from './PortraitSelector.vue'
import CrysSelector from './CrysSelector.vue'
import CharacterSelector from './CharacterSelector.vue'
import LockToggle from './LockToggle.vue'
import SubCrysBar from './SubCrysBar.vue'
import { useSetting } from '../store/settingsStore'
import { idbGet, idbSet } from '../utils/idbStore'
import { toast } from 'vue3-toastify'
import type { EnemyBuffSettings } from '../battle/EngineEnemyBuffs'
import type { LinkRaidSeedResult } from '../battle/EngineLinkRaidRun'
import {
    LinkRaidSearchPool, maxPoolSize, allowedOrders, configSlots, currentPick, currentSpdTotal, enumerateConfigs, sameCrys, searchSize, summarize,
    crysSets, parseSpdList, type Clash, type ScoutSkip, SCOUT, ScoutStats, scoutGroups, configSpace, inSpace, clearlyBehind, OptionModel, candidatesOf, hasSubsAll, DEFAULT_SUB_CRYS, type MainOf, raceRounds, pruneBehind, predictOrder, type PruneMode, type RaceEntry, spdSlotOf, subsOf, blankSubs, spdShortfall, type ConfigResult, type SearchConfig, type MemberChoices, type MemberPick,
} from '../models/LinkRaidConfigSearch'

const props = defineProps<{
    /** The page's filled slots, in team order (plain copies). */
    slots: TeamSlot[]
    stageId: number
    bossHp?: number
    /** The boss's max HP (the raid's full HP): results show their damage as a share of it. */
    bossMaxHp?: number
    enemyBuffs?: EnemyBuffSettings
    /** The roster (support candidates; a support plays at its roster levels). */
    characters: Character[]
}>()
const emit = defineEmits<{ apply: [slots: TeamSlot[]], replay: [slots: TeamSlot[], seed: number] }>()

// a search streams its configs (no list) and keeps the best `keepTop`: no size limit; above WARN_CONFIGS it asks first
const WARN_CONFIGS = 100_000
// the config count is exact (clashing kioku / supports / portraits dropped) up to this many, else the product of the options
const EXACT_COUNT = 3_000
const WARN_BATTLES = 5_000
const open = useSetting('pveConfigSearchOpen', false)
// CPU: worker threads (one core each); half the cores by default so the computer stays usable
const maxWorkers = maxPoolSize()
const workers = useSetting('pveConfigSearchWorkers', Math.max(1, Math.floor((maxWorkers + 1) / 2)))
const paused = ref(false)
// racing: drop configs that are clearly behind the leader after 3, 6, 12, ... seeds
const pruneMode = useSetting<PruneMode>('pveConfigSearchPrune', 'careful')
const PRUNE_TITLE = 'Every config first plays 3 seeds; one that is clearly behind the best config found so far on the same seeds (a statistical test on the per-seed differences) is dropped, the rest play 6, 12, ... then all seeds. Careful: 99% sure before dropping; Fast: 95%. The current config always plays every seed.'
const seedCount = useSetting('pveConfigSearchSeeds', 10)
const firstSeed = useSetting('pveConfigSearchFirstSeed', 1)

const fmt = (n: number) => Math.round(n).toLocaleString()
const pct = (a: number, b: number) => b ? `${a >= b ? '+' : ''}${((a / b - 1) * 100).toFixed(1)}%` : ''
const kiokuImage = (id: number) => `/exedra-dmg-calc/kioku_images/${id}_thumbnail.png`
const hideImg = (ev: Event) => { (ev.target as HTMLImageElement).style.visibility = 'hidden' }
const crysName = (id: number) => crystalises[id]?.name ?? `#${id}`
// short names under the crystalis icons in the results (by the name without its "+" rarity marks); every kioku's own is
// EX, the six elemental ones (same effect for their element) are Elem
const CRYS_SHORT: Record<string, string> = {
    'Vitality': 'VI', 'Rigorous Offense': 'RO', 'Rigorous Bulwark': 'RB', 'Towering Offense': 'TO', 'Towering Bulwark': 'TB',
    'Quickstep': 'QS', 'Direct Hit': 'DH', 'Mighty Hit': 'MH', 'Crushing Blow': 'CB', 'Healing': 'HE', 'Mana Infusion': 'MP',
    'Precise Impairment': 'PI', 'Perseverance': 'PE', 'Inferno': 'Elem', 'Torrent': 'Elem', 'Verdure': 'Elem', 'Radiance': 'Elem',
    'Chaos': 'Elem', 'Nullity': 'Elem', 'Precise Malady': 'PM', 'Onslaught': 'ON', 'Intensification': 'IT', 'Dominant Blow': 'DB',
    'Indomitable Guard': 'IG', 'Focused Guard': 'FG', 'Indomitable Endurance': 'IE', 'Focused Endurance': 'FE', 'Heroic Grace': 'HG',
    'Swift Grace': 'SG',
}
function crysShort(id: number): string {
    const c = crystalises[id]
    if (!c) return '?'
    if (c.styleMstId) return 'EX'
    const base = c.name.replace(/\+/g, '').trim()
    return CRYS_SHORT[base] ?? base.split(/\s+/).map(w => w[0]?.toUpperCase() ?? '').join('').slice(0, 3)
}

const mains = computed(() => props.slots.map(s => s.main!))
const currentPicks = computed<MemberPick[]>(() => props.slots.map(currentPick))
const identity = computed(() => props.slots.map((_, i) => i))

// ---- options ----
const initChoices = (slot: TeamSlot, p: MemberPick): MemberChoices => ({
    name: slot.main!.name, portraits: [p.portrait], supports: [p.support], crys: [...p.crys], lockedCrys: [], positions: [], spd: { on: false, min: 0, max: 12 }, spdSlot: {},
})
const members = ref<MemberChoices[]>([])
const orders = ref<number[][]>([])

// ---- several kioku per place: the member and its alternatives (MemberChoices.alts) ----
const active = ref<number[]>([])          // by place: whose options the card shows (0 = the team member)
const adding = ref<number | null>(null)   // the place whose "try another kioku" picker is open
const activeIdx = (mi: number) => Math.min(active.value[mi] ?? 0, candidatesOf(members.value[mi]).length - 1)
const activeOf = (mi: number) => candidatesOf(members.value[mi])[activeIdx(mi)]
const isPrimary = (mi: number) => activeIdx(mi) === 0
/** A kioku from the roster (the alternatives play with their roster levels and gear). */
const mainOf: MainOf = name => charByName.value.get(name)
const candMainOf = (mi: number, ci: number) => ci === 0 ? mains.value[mi] : mainOf(candidatesOf(members.value[mi])[ci]?.name ?? '')
const candMain = (mi: number) => candMainOf(mi, activeIdx(mi)) ?? mains.value[mi]
/** Options for a kioku from the roster: its own portrait and equipped crystalis, the place's support. */
function newChoices(main: Character, support: string | null): MemberChoices {
    const crys = Object.entries(main.crysOptions ?? {}).filter(([, o]) => o.useIndex > 0).sort(([, a], [, b]) => a.useIndex - b.useIndex).map(([id]) => Number(id))
    return { name: main.name, portraits: [main.portrait ?? ''], supports: [support === main.name ? null : support], crys, lockedCrys: [], positions: [],
        spd: { on: false, min: 0, max: 12 }, spdSlot: {} }
}
// not already tried in this place, not on the team
const altFilter = (mi: number) => (c: Character) => !candidatesOf(members.value[mi]).some(x => x.name === c.name) && !props.slots.some(s => s.main?.name === c.name)
function addAlt(mi: number, ch: Character | undefined) {
    const main = ch && (charByName.value.get(ch.name) ?? ch)
    if (!main) return
    const m = members.value[mi]
    m.alts = [...(m.alts ?? []), newChoices(main, props.slots[mi]?.support?.name ?? null)]
    const next = [...active.value]
    next[mi] = m.alts.length
    active.value = next
    adding.value = null
}
function removeAlt(mi: number, ci: number) {
    const m = members.value[mi]
    m.alts = (m.alts ?? []).filter((_, i) => i !== ci - 1)
    const next = [...active.value]
    next[mi] = 0
    active.value = next
}
function reset() {
    members.value = props.slots.map((s, i) => initChoices(s, currentPicks.value[i]))
    orders.value = [identity.value]
}
// (fields added later default for options saved before them)
const normalized = (m: MemberChoices): MemberChoices => ({ ...m, lockedCrys: m.lockedCrys ?? [], positions: m.positions ?? [], spdSlot: m.spdSlot ?? {},
    alts: m.alts?.map(a => ({ ...normalized(a), alts: undefined })) })
/** `prev`'s places matched to the team `names` (in team order): each name is the member or one of the alternatives of one
 *  place, and that kioku becomes the place's own (e.g. after "Use" put an alternative on the team). null = another team. */
function regroup(prev: MemberChoices[], prevOrders: number[][], names: string[]): { members: MemberChoices[], orders: number[][] } | null {
    if (names.length !== prev.length) return null
    const place = names.map(n => prev.findIndex(m => candidatesOf(m).some(c => c.name === n)))
    if (place.some(i => i < 0) || new Set(place).size !== place.length) return null
    const next = names.map((n, i) => {
        const old = normalized(prev[place[i]])
        const cands = candidatesOf(old).map(c => ({ ...c, alts: undefined }))
        const own = cands.find(c => c.name === n)!
        return { ...own, positions: old.positions, alts: cands.filter(c => c !== own) }
    })
    // an order lists member indices by position: rename them to the new indices
    const oldToNew = prev.map((_, oi) => place.indexOf(oi))
    return { members: next, orders: prevOrders.map(o => o.map(mi => oldToNew[mi])) }
}
// a new team (members added or removed): start over; the same places in another order or with an alternative now on the
// team (e.g. after "Use"): the options and orders follow; a changed loadout: its current pick is added to the options
watch(() => props.slots.map(s => s.main?.name ?? ''), (names, old) => {
    if (!old) return // first run: at the end of setup (restore needs the run state declared below)
    const g = regroup(members.value, orders.value, names)
    if (!g) return reset()
    members.value = g.members
    orders.value = g.orders
    active.value = []
}, { immediate: true })
// another stage: this team's saved state for it, else the options stay and the results go (they were for the old stage)
watch(() => props.stageId, () => {
    if (running.value || restore()) return
    ran.value = null
    results.value = []
    lastRun.value = null
    done.value = total.value = 0
})
watch(currentPicks, picks => picks.forEach((p, i) => {
    const m = members.value[i]
    if (!m) return
    if (!m.portraits.includes(p.portrait)) m.portraits.unshift(p.portrait)
    if (!m.supports.includes(p.support)) m.supports.unshift(p.support)
    for (const id of p.crys) if (!m.crys.includes(id)) m.crys.push(id)
}))

// ---- saved between visits: the options and the last run in localStorage, its results (too big for localStorage on a big
// search) in IndexedDB (utils/idbStore), tagged with the run's id
const STORE_KEY = 'pveConfigSearchState'
// one saved search per stage; restored when this team fits its places (regroup)
const teamKey = () => `${props.stageId}`
type LastRun = { search: boolean, seeds: number[], total: number, runId?: number, stream?: StreamPos & { total: number } }
interface SavedState {
    v: 1, team: string, members: MemberChoices[], orders: number[][]
    ran?: RunInputs | null, runLabel?: string, runMaxHp?: number, lastRun?: LastRun | null
    results?: ConfigResult[] // only in states saved before the results moved to IndexedDB
}
interface SavedResults { team: string, runId: number, results: ConfigResult[] }
/** The progress of `rs` in battles: done, and the most it can still come to. */
function battleProgress(rs: ConfigResult[], last: LastRun | null) {
    const n = last?.seeds.length ?? 0
    const doneB = rs.reduce((t, r) => t + r.seeds.length, 0)
    const totalB = rs.reduce((t, r) => t + (r.pruned ? r.seeds.length : n), 0) + Math.max(0, (last?.total ?? 0) - rs.length) * n
    return { doneB, totalB }
}
function showRestored(rs: ConfigResult[]) {
    results.value = rs
    const st = lastRun.value?.stream
    const { doneB, totalB } = battleProgress(rs, lastRun.value)
    // a streamed search: its share of the live work done (saved with it)
    done.value = st ? (st.cursor >= st.total ? 1 : st.progress ?? st.cursor / Math.max(1, st.total)) : doneB
    total.value = st ? 1 : totalB
}
/** The saved state of this team, if any: options mapped to the members' order now (the results follow from IndexedDB). */
function restore(): boolean {
    let st: SavedState | undefined
    try { st = JSON.parse(localStorage.getItem(STORE_KEY) ?? 'null') ?? undefined } catch { st = undefined }
    // (states saved before v1.1 keyed the team as "stage|names")
    if (!st || st.v !== 1 || st.team.split('|')[0] !== teamKey()) return false
    const g = regroup(st.members, st.orders, props.slots.map(s => s.main?.name ?? ''))
    if (!g) return false
    members.value = g.members
    orders.value = g.orders
    active.value = []
    if (st.ran) {
        ran.value = st.ran
        runLabel.value = st.runLabel ?? ''
        runMaxHp.value = st.runMaxHp
        lastRun.value = st.lastRun ?? null
        if (st.results) showRestored(st.results)
        const runId = st.lastRun?.runId
        if (runId) idbGet<SavedResults>(STORE_KEY).then(rec => {
            // still the same run on the page (nothing started meanwhile)
            if (rec && rec.team === teamKey() && rec.runId === runId && lastRun.value?.runId === runId && !running.value) showRestored(rec.results)
        })
    }
    return true
}
let saveTimer: ReturnType<typeof setTimeout> | undefined
let lastResultsSave = 0
function save() {
    clearTimeout(saveTimer)
    saveTimer = setTimeout(() => {
        const st: SavedState = { v: 1, team: teamKey(), members: members.value, orders: orders.value, ran: ran.value,
            runLabel: runLabel.value, runMaxHp: runMaxHp.value, lastRun: lastRun.value }
        try { localStorage.setItem(STORE_KEY, JSON.stringify(st)) } catch {
            try { localStorage.setItem(STORE_KEY, JSON.stringify({ ...st, ran: null, lastRun: null })) } catch { /* full */ }
        }
        // the results: at most every 5 s while a search runs (a big list takes a moment to store), always when it is not
        const runId = lastRun.value?.runId
        if (runId && (!running.value || Date.now() - lastResultsSave > 5000)) {
            lastResultsSave = Date.now()
            const rec: SavedResults = { team: teamKey(), runId, results: results.value }
            idbSet(STORE_KEY, rec).then(ok => { if (!ok) idbSet(STORE_KEY, JSON.parse(JSON.stringify(rec))) })
        }
    }, 600)
}

const isCurrent = (mi: number, key: 'portrait' | 'support', v: string | null) => isPrimary(mi) && currentPicks.value[mi]?.[key] === v
const isIdentity = (o: number[]) => o.every((x, i) => x === i)
const duplicateOrder = (oi: number) => orders.value.findIndex(o => o.join() === orders.value[oi].join()) !== oi
const swap = (o: number[], a: number, b: number) => { [o[a], o[b]] = [o[b], o[a]] }
const setCount = (m: MemberChoices) => crysSets(m).length
const nowSpd = (mi: number) => currentSpdTotal(candMain(mi), isPrimary(mi) ? currentPicks.value[mi].crys : activeOf(mi).crys.slice(0, 3))
// allowed positions: none listed = any
const posAllowed = (m: MemberChoices, pos: number) => !m.positions.length || m.positions.includes(pos)
const togglePos = (m: MemberChoices, pos: number) => {
    const cur = m.positions.length ? m.positions : members.value.map((_, i) => i)
    const next = cur.includes(pos) ? cur.filter(p => p !== pos) : [...cur, pos].sort()
    m.positions = next.length === members.value.length ? [] : next
}
const allowed = computed(() => allowedOrders(members.value))

// ---- SPD slots ----
const subNames = new Map(getSubCrystalises().map(c => [c.selectionAbilityMstId, c.description]))
const subName = (id: number) => id ? subNames.get(id) ?? `#${id}` : 'empty'
// stats on its subs but no SPD sub: the user picks the sub to test as SPD
const isSpdSub = (x: number) => x >= 4031 && x <= 4034
// (with the same subs on every crystalis, the pick is made once, under those subs)
const needsSpdPick = (mi: number, id: number) => !hasSubsAll(activeOf(mi)) && !blankSubs(candMain(mi), id) && !subsOf(candMain(mi), id).some(isSpdSub)
const subCrysFlat = getSubCrystalises()
const groupedSubCrys = (() => {
    // the team editor's grouping (CharacterEditor): one entry per stat, its rarest sub as the name
    const groups: Record<string, { id: number, key: number, name: string, subs: typeof subCrysFlat }> = {}
    for (const sc of subCrysFlat) {
        const key = sc.selectionAbilityEffectId
        if (!groups[key]) groups[key] = { id: key, key: 0, name: '', subs: [] }
        groups[key].subs.push(sc)
        if (sc.rarity === 10) { groups[key].name = sc.description; groups[key].key = sc.selectionAbilityMstId }
    }
    return Object.values(groups)
})()
function toggleSubsAll(mi: number, c: MemberChoices) {
    if (hasSubsAll(c)) { c.subsAll = undefined; return }
    // start from the subs of the first crystalis (the default set when it has none)
    const first = c.crys[0]
    c.subsAll = first ? subsOf(candMain(mi), first) : [...DEFAULT_SUB_CRYS]
    c.spdSlot = { ...c.spdSlot }
    delete c.spdSlot[0]
}
const pickSpdSlot = (m: MemberChoices, id: number, si: number) => {
    const next = { ...m.spdSlot }
    if (next[id] === si) delete next[id]; else next[id] = si
    m.spdSlot = next
}
const shortfall = (mi: number) => spdShortfall(candMain(mi), activeOf(mi))
// why there are no configs: members whose only portrait / support is the same, or whose only support is a team member
const clashes = computed(() => {
    const out: string[] = []
    // places with alternatives are left out (another kioku there can avoid the clash)
    const ms = members.value.filter(m => !m.alts?.length)
    const only = (xs: (string | null)[]) => xs.length === 1 ? xs[0] : undefined
    ms.forEach((a, i) => ms.slice(i + 1).forEach(b => {
        const pa = only(a.portraits), sa = only(a.supports)
        if (pa && pa === only(b.portraits)) out.push(`${a.name} and ${b.name} both have only the portrait ${pa}`)
        if (sa && sa === only(b.supports)) out.push(`${a.name} and ${b.name} both have only the support ${sa}`)
    }))
    for (const m of ms) {
        const sa = only(m.supports)
        if (sa && ms.some(x => x.name === sa)) out.push(`${m.name}'s only support ${sa} is in the team`)
    }
    return out
})
// SPD totals as a list ("1-4,8,12"): min / max follow it (for options saved before the list, min-max is its text)
const spdRangeText = (m: MemberChoices) => { const st = Math.max(1, m.spd.step ?? 1); return st > 1 ? Array.from({ length: Math.floor((m.spd.max - m.spd.min) / st) + 1 }, (_, i) => m.spd.min + i * st).join(',') : `${m.spd.min}-${m.spd.max}` }
function setSpdList(m: MemberChoices, text: string) {
    const vals = parseSpdList(text)
    m.spd = { ...m.spd, values: text.trim(), ...(vals ? { min: vals[0], max: vals[vals.length - 1] } : {}) }
}
const toggleLock = (m: MemberChoices, id: number) => {
    const i = m.lockedCrys.indexOf(id)
    if (i >= 0) m.lockedCrys.splice(i, 1); else m.lockedCrys.push(id)
}
const removeCrys = (m: MemberChoices, id: number) => {
    m.crys = m.crys.filter(x => x !== id)
    m.lockedCrys = m.lockedCrys.filter(x => x !== id)
}
// guaranteed ones first, then the pool in the order added
const crysShown = (m: MemberChoices) => [...m.crys.filter(id => m.lockedCrys.includes(id)), ...m.crys.filter(id => !m.lockedCrys.includes(id))]
// option cards: the same images and descriptions as the team editor's selectors
const portraitImage = (p: string) => portraits[p] ? `/exedra-dmg-calc/portrait_images/${portraits[p].resourceName}_thumbnail.png` : ''
const portraitDesc = (p: string) => p && portraits[p] ? `${p}\n${getPortraitDescription(portraits[p])}` : 'No portrait'
const crysImage = (id: number) => `/exedra-dmg-calc/selection_ability/${crystalises[id]?.resourceIconName}.png`
const crysDesc = (id: number) => crystalises[id] ? `${crystalises[id].name}\n${String(crystalises[id].description ?? '').replace(/<br>/g, ' ')}` : ''
const charByName = computed(() => new Map(props.characters.map(c => [c.name, c])))
const supportDesc = (n: string | null) => n ? `${n}\n${charByName.value.get(n)?.supportDescription ?? ''}` : 'No support'
// the selector lists the whole roster: not team members nor supports already listed
// a kioku that is in every config (a place with no alternatives) can't be a support; one in a place with alternatives can:
// the configs where it plays are skipped (enumerateConfigs / validPicks), the others use it as a support
const supportFilter = (m: MemberChoices) => (c: Character) => c.name !== m.name && !m.supports.includes(c.name)
    && !members.value.some(x => !x.alts?.length && x.name === c.name)

// unique orders only
const uniqueOrders = computed(() => {
    const seen = new Set<string>()
    return orders.value.filter(o => { const k = o.join(); if (seen.has(k)) return false; seen.add(k); return true })
})
const spec = computed(() => ({ members: members.value, orders: uniqueOrders.value }))
const size = computed(() => searchSize(mains.value, spec.value, mainOf))
const perMember = computed(() => size.value.perMember)
const countApprox = computed(() => size.value.total > EXACT_COUNT)
const configCount = computed(() => countApprox.value ? size.value.total : enumerateConfigs(mains.value, spec.value, EXACT_COUNT + 1, mainOf).length)
const seeds = computed(() => [...Array(Math.max(1, Math.min(200, seedCount.value || 1))).keys()].map(i => (firstSeed.value || 0) + i))
const battleCount = computed(() => configCount.value * seeds.value.length)

// ---- run ----
const running = ref(false)
const done = ref(0)
const total = ref(0)
const results = shallowRef<ConfigResult[]>([])
const msPerBattle = ref<number | undefined>(undefined)  // core time per battle (last run): wall time x workers
const eta = ref('')
const prunedCount = computed(() => results.value.filter(r => r.pruned).length)
const sortKey = ref<'mean' | 'median' | 'min' | 'max'>('mean')
const showAll = ref(false)
let pool: LinkRaidSearchPool | null = null
let cancelled = false
// the inputs of the run the results belong to
const ran = shallowRef<{ slots: TeamSlot[], members: MemberChoices[], orders: number[][], picks: MemberPick[] } | null>(null)

const duration = (ms: number) => ms < 60_000 ? `${Math.max(1, Math.round(ms / 1000))} s` : ms < 3_600_000 ? `${Math.round(ms / 60_000)} min` : `${(ms / 3_600_000).toFixed(1)} h`
const bigSearchText = computed(() => `up to ${fmt(battleCount.value)} battles${estimate.value ? `, about ${estimate.value} if every config played every seed`
    : ''}${pruneMode.value === 'off' ? '' : ` (dropping weak configs usually cuts that a lot)`}`)
const estimate = computed(() => msPerBattle.value ? duration(msPerBattle.value * battleCount.value / Math.max(1, Math.min(maxWorkers, workers.value || 1))) : '')

const plain = <T,>(x: T): T => JSON.parse(JSON.stringify(x))

type RunInputs = NonNullable<typeof ran.value>
// the last play: a search from the options or a re-run, its seeds and how many configs it had (saved, for "Resume")
const lastRun = shallowRef<{ search: boolean, seeds: number[], total: number, runId?: number, stream?: StreamPos & { total: number } } | null>(null)
// earlier result lists (a re-run of selected rows keeps the list it came from, for "Back")
const history = shallowRef<{ results: ConfigResult[], ran: RunInputs, label: string }[]>([])
const runLabel = ref('')
// the boss max HP of the run the results belong to
const runMaxHp = ref<number | undefined>(undefined)
const hpPct = (v: number) => {
    const p = runMaxHp.value ? (v / runMaxHp.value) * 100 : 0
    return `${p >= 10 ? p.toFixed(1) : p.toFixed(2)}%`
}

/** A new search from the options above. */
function run() {
    if (running.value) return
    if (configCount.value > WARN_CONFIGS && !window.confirm(`Start a big search? ${bigSearchText.value}.`)) return
    history.value = []
    testedKeys = new Set()
    const inputs = { slots: plain(props.slots), members: plain(members.value), orders: plain(uniqueOrders.value), picks: plain(currentPicks.value) }
    startStream(inputs, [...seeds.value], { cursor: 0, blockDone: [], tested: 0, dropped: 0 }, [])
}

// ---- the streamed search: configs are worked out one by one from the options (configSpace), raced, and only the best
// `keepTop` are kept; a cursor (and the configs done in the block being played) is all it needs to go on later ----
const keepTop = useSetting('pveConfigSearchKeep', 1000)
// what a running streamed search is doing right now (shown under the progress bar)
const streamStatus = reactive({ phase: '' as '' | 'scanning' | 'playing', scanned: 0, valid: 0, inFlight: 0, hasLeader: false })
const BLOCK = 2000
/** Where a streamed search is: configs before `cursor` are done, plus `blockDone` (config numbers) of the block after it. */
interface StreamPos {
    cursor: number, blockDone: number[], tested: number, dropped: number, v?: number
    /** Over the numbers scanned so far: playable configs, and the combinations skipped by why (configSpace.explain). */
    playable?: number, skipped?: Partial<Record<Clash | ScoutSkip, number>>
    /** Done share of the live work (0-1), for the text next to the bar. */
    progress?: number
}
// the config numbering (configSpace): 2 = kioku digits fastest, then supports, portraits, crystalis, order (a cursor saved
// with another numbering points at other configs, so it can't be resumed)
const STREAM_V = 2
const streamPos = shallowRef<(StreamPos & { total: number }) | null>(null)
// configs tested in this page session (a "continue with changes" skips them; not saved: the space can be huge)
let testedKeys = new Set<string>()
const MAX_TESTED_KEYS = 2_000_000

const CLASH_TEXT: Record<Clash | ScoutSkip, string> = { kioku: 'a kioku twice', support: 'a support on two members', supportPlays: 'a support that is also on the team',
    portrait: 'a portrait on two members',
    weakTeam: `a team whose best was under ${SCOUT.team.ratio * 100}% of the leader (scout)`,
    weakOption: `a support or portrait whose best was under ${SCOUT.option.ratio * 100}% of the leader (scout)` }
const skippedText = (st: StreamPos) => Object.entries(st.skipped ?? {}).filter(([, n]) => n).map(([k, n]) => `${fmt(n!)} with ${CLASH_TEXT[k as Clash | ScoutSkip]}`).join(', ')
const SCOUT_TITLE = `For huge searches, to find what to look into later: as Fast, and a team (the kioku in each place) whose best config is under ${SCOUT.team.ratio * 100}% of the leader after ${SCOUT.team.min} configs is skipped, as is a support or portrait of one kioku whose best is under ${SCOUT.option.ratio * 100}% after ${SCOUT.option.min}. Re-run the best ones with Careful afterwards.`
const cfgKey = (c: SearchConfig) => `${c.order.join()}|${JSON.stringify(c.picks)}`
const optionsKey = () => JSON.stringify({ members: members.value, orders: uniqueOrders.value })
/** The running play: whether it is a search from the options (not a re-run of selected rows), and what it was built from. */
const playMeta = shallowRef<{ search: boolean, options: string, seeds: string, slots: string } | null>(null)
let currentPlay: Promise<void> | null = null
let currentOut: ConfigResult[] = []
const optionsChanged = computed(() => {
    const m = playMeta.value
    // (members / orders are deep: JSON.stringify reads every field, so this follows any edit)
    return !!m?.search && running.value && optionsKey() !== m.options
})

function startStream(inputs: RunInputs, seedList: number[], pos: StreamPos, prior: ConfigResult[]) {
    currentPlay = streamSearch(inputs, seedList, pos, prior)
}

async function streamSearch(inputs: RunInputs, seedList: number[], pos: StreamPos, prior: ConfigResult[]) {
    const base = inputs.slots
    const roster = new Map(props.characters.map(c => [c.name, plain(c)]))
    const N = seedList.length
    const mode = pruneMode.value
    const rounds = raceRounds(N, mode)
    const K = Math.max(10, keepTop.value || 1000)
    const space = configSpace(base.map(s => s.main!), { members: inputs.members, orders: inputs.orders }, n => roster.get(n))
    ran.value = inputs
    runMaxHp.value = props.bossMaxHp || undefined
    runLabel.value = `up to ${fmt(space.places.reduce((t, p) => t * p.length, space.orders.length))} configs · seeds ${seedList[0]}–${seedList[N - 1]}`
    playMeta.value = { search: true, options: JSON.stringify({ members: inputs.members, orders: inputs.orders }),
        seeds: JSON.stringify(seedList), slots: JSON.stringify(base) }
    const isNow = (c: SearchConfig) => isIdentity(c.order) && c.picks.every((p, i) => !p.kioku && isCurrentPick(p, inputs.picks[i], currentSpdTotal(base[i].main!, inputs.picks[i].crys)))
    // the kept configs (all seeds played), best first by mean; the current config is always kept (the comparison)
    let kept: ConfigResult[] = prior.filter(r => !r.pruned && r.seeds.length >= N)
    const model = new OptionModel()
    const scout = new ScoutStats()
    for (const r of kept) { model.add(r.config, r.mean); if (mode === 'scout') scout.add(scoutGroups(inputs, r.config), r.mean) }
    const state: StreamPos & { total: number } = { ...pos, blockDone: [...pos.blockDone], total: space.total, v: STREAM_V }
    streamPos.value = { ...state }
    lastRun.value = { search: true, seeds: seedList, total: space.total, runId: Date.now(), stream: { ...state } }
    const publish = () => {
        kept.sort((a, b) => b.mean - a.mean)
        results.value = [...kept]
        currentOut = results.value
        streamPos.value = { ...state, blockDone: [...state.blockDone] }
        lastRun.value = { ...lastRun.value!, stream: streamPos.value }
        // the bar: the work still alive. Numbers gone through count as done (inside a block, by the share of its configs
        // done); of the numbers left, only the live share is work (liveFraction: real combinations whose team and options
        // scout has not ruled out, and the kioku digits change fastest so every stretch has the same mix). A team ruled out
        // takes its share of everything left off at once. Finished = 100%.
        const inBlock = blockLen ? Math.min(1, state.blockDone.length / blockLen) : 0
        const scanned = state.cursor + (blockEnd - state.cursor) * inBlock
        const lead = leadMean()
        const liveNow = mode === 'scout' && lead > 0
            ? space.liveFraction(t => scout.teamDead(t, lead), k => scout.optionDead(k, lead)) : live0
        const left = state.cursor >= space.total ? 0 : Math.max(0, space.total - scanned) * liveNow
        total.value = space.total * live0
        done.value = Math.max(0, total.value - left)
        state.progress = total.value ? done.value / total.value : 1
        // time left: the live work left at the pace of the work actually gone through (each stretch of numbers scanned since
        // the last update, at the live share it had then), not counting what scout ruled out (those jumps would make the
        // pace look huge and the time left tiny)
        if (scanned > lastScanned) { liveWorked += (scanned - lastScanned) * liveNow; lastScanned = scanned }
        const el = performance.now() - t0 - pausedMs
        const rate = liveWorked / Math.max(1, el)
        if (running.value && rate > 0 && el > 3000) eta.value = duration(left / rate)
    }
    let blockEnd = state.cursor, blockLen = 0
    // the live share of the numbers with nothing ruled out yet (past a kioku's own lists = not real combinations)
    const live0 = Math.max(1e-12, space.liveFraction(() => false, () => false))
    const leadMean = () => kept.length ? kept.reduce((b, r) => r.mean > b.mean ? r : b).mean : 0
    let liveWorked = 0, lastScanned = state.cursor
    const t0 = performance.now()
    let pausedMs = 0
    publish()
    selected.value = new Set()
    showAll.value = false
    running.value = true
    cancelled = false
    paused.value = false
    const p = pool = new LinkRaidSearchPool({ stageId: props.stageId, bossHp: props.bossHp, enemyBuffs: props.enemyBuffs ? plain(props.enemyBuffs) : undefined },
        Math.max(1, Math.min(maxWorkers, workers.value || 1)), err => console.warn('Link Raid config failed', err))
    let pauseStart = 0, workerTime = 0, played = 0, lastFlush = 0, testedHere = 0
    const stopPauseWatch = watch(paused, v => { if (v) pauseStart = performance.now(); else pausedMs += performance.now() - pauseStart })
    Object.assign(streamStatus, { phase: '', scanned: 0, valid: 0, inFlight: 0, hasLeader: kept.length > 0 })
    const meanOf = (xs: LinkRaidSeedResult[]) => { const d = xs.filter(x => !x.error); return d.length ? d.reduce((a, x) => a + x.damage, 0) / d.length : 0 }
    const leaderSeeds = () => kept.length ? kept.reduce((b, r) => r.mean > b.mean ? r : b).seeds : undefined

    /** One config: race it through the rounds; kept when it played every seed and is in the top K. */
    const raceOne = async (n: number, config: SearchConfig) => {
        streamStatus.inFlight++
        try { await raceInner(n, config) } finally { streamStatus.inFlight-- }
    }
    const raceInner = async (n: number, config: SearchConfig) => {
        const keep = isNow(config)
        // scout: a team or an option far behind the leader is not played (decided now: the stats grow while a block plays)
        const groups = mode === 'scout' ? scoutGroups(inputs, config) : undefined
        if (groups && !keep) {
            const why = scout.skip(groups, leadMean())
            if (why) {
                (state.skipped ??= {})[why] = (state.skipped[why] ?? 0) + 1
                state.blockDone.push(n)
                // the bar moves for skipped configs too
                const el = performance.now() - t0 - pausedMs
                if (el - lastFlush > 500) { lastFlush = el; publish() }
                return
            }
        }
        const got: LinkRaidSeedResult[] = []
        for (const t of rounds) {
            const todo = seedList.slice(got.length, t)
            if (todo.length) {
                const r = await p.run(() => configSlots(base, config, roster, nm => roster.get(nm)), todo)
                if (cancelled || !r) return
                got.push(...r)
                played += r.length
                workerTime += p.size * r.length
            }
            if (t < N && !keep) {
                const lead = leaderSeeds()
                if (lead && clearlyBehind(got, lead, t, mode)) {
                    state.dropped++
                    finish(n, config, meanOf(got))
                    return
                }
            }
        }
        const res = summarize(n, config, got)
        kept.push(res)
        // the first kept config is the leader the others are raced against: show it at once
        if (!streamStatus.hasLeader) { streamStatus.hasLeader = true; lastFlush = -Infinity }
        if (kept.length > K + 1) {
            // drop the weakest (never the current config)
            kept.sort((a, b) => b.mean - a.mean)
            for (let i = kept.length - 1; i >= 0; i--) if (!isNow(kept[i].config)) { kept.splice(i, 1); break }
        }
        finish(n, config, res.mean)
    }
    const finish = (n: number, config: SearchConfig, mean: number) => {
        state.tested++
        testedHere++
        state.blockDone.push(n)
        model.add(config, mean)
        if (mode === 'scout') scout.add(scoutGroups(inputs, config), mean)
        if (testedKeys.size < MAX_TESTED_KEYS) testedKeys.add(cfgKey(config))
        const el = performance.now() - t0 - pausedMs
        msPerBattle.value = played ? el * (workerTime / played) / played : msPerBattle.value
        void testedHere // (time left: publish, from the live work left)
        if (el - lastFlush > 500) { lastFlush = el; publish() }
    }

    try {
        while (state.cursor < space.total && !cancelled) {
            streamStatus.phase = 'scanning'
            streamStatus.scanned = 0
            streamStatus.valid = 0
            // the next block: configs not done yet (a resumed block skips its done ones), not tested earlier this session
            const doneSet = new Set(state.blockDone)
            const block: { n: number, config: SearchConfig }[] = []
            let end = state.cursor, scanned = 0
            const scanLead = leadMean()
            while (block.length < BLOCK && end < space.total) {
                if (!doneSet.has(end)) {
                    const { config: c, why } = space.explain(end)
                    if (c) {
                        state.playable = (state.playable ?? 0) + 1
                        // scout: a team / option already ruled out is skipped here, so a block fills with live configs
                        const why = mode === 'scout' && scanLead > 0 && !isNow(c) ? scout.skip(scoutGroups(inputs, c), scanLead) : undefined
                        if (why) (state.skipped ??= {})[why] = (state.skipped[why] ?? 0) + 1
                        else if (!testedKeys.has(cfgKey(c))) block.push({ n: end, config: c })
                    } else if (why && why !== 'unused') (state.skipped ??= {})[why] = (state.skipped[why] ?? 0) + 1
                }
                end++
                // a long run of clashes: let the page breathe (and show how far the scan is)
                if (++scanned % 20000 === 0) {
                    streamStatus.scanned = scanned
                    streamStatus.valid = block.length
                    await new Promise(r => setTimeout(r, 0))
                    if (cancelled) break
                }
            }
            streamStatus.phase = 'playing'
            blockEnd = end
            blockLen = block.length + doneSet.size
            // best guesses first: the current config, then by the options' effects so far
            block.sort((a, b) => (isNow(b.config) ? 1 : 0) - (isNow(a.config) ? 1 : 0) || model.score(b.config) - model.score(a.config))
            // a few configs at a time (2 per worker), each raced through its rounds: the first ones finish within seconds and
            // become the leader the rest are dropped against. (Queueing the whole block at once played every config's 3
            // seeds before any config could finish, so nothing was dropped in the first block.)
            await new Promise<void>(resolve => {
                let next = 0, active = 0
                const pump = () => {
                    while (!cancelled && active < Math.max(2, p.size * 2) && next < block.length) {
                        const b = block[next++]
                        active++
                        raceOne(b.n, b.config).finally(() => { active--; pump() })
                    }
                    if (!active && (cancelled || next >= block.length)) resolve()
                }
                pump()
            })
            if (cancelled) break
            state.cursor = end
            state.blockDone = []
            publish()
        }
    } finally {
        streamStatus.phase = ''
        stopPauseWatch()
        paused.value = false
        publish()
        p.close()
        if (pool === p) pool = null
        running.value = false
    }
}

/** Paused, options changed: stop, go on over the options now, keep the kept configs that are still among them. */
async function continueWithChanges() {
    const meta = playMeta.value
    if (!meta) return
    const old = [...currentOut]
    cancelled = true
    pool?.close()
    await currentPlay
    // the run's own team (its levels and gear; "Use" may have changed the page's team since): the options are matched to
    // its places (regroup). A team with other members starts over from the page's team.
    const x = ran.value
    const g = x && regroup(plain(members.value), plain(uniqueOrders.value), x.slots.map(s => s.main!.name))
    const inputs: RunInputs = x && g ? { ...x, members: g.members, orders: g.orders }
        : { slots: plain(props.slots), members: plain(members.value), orders: plain(uniqueOrders.value), picks: plain(currentPicks.value) }
    const seedList = [...seeds.value]
    const reuse = JSON.stringify(inputs.slots) === meta.slots && JSON.stringify(seedList) === meta.seeds
    if (!reuse) {
        testedKeys = new Set()
        if (old.length) toast.info('The team or the seeds changed: every config is played again', { position: toast.POSITION.TOP_RIGHT, icon: false })
    }
    const roster = new Map(props.characters.map(c => [c.name, c]))
    const space = configSpace(inputs.slots.map(s => s.main!), { members: inputs.members, orders: inputs.orders }, n => roster.get(n))
    // the kept ones still among the options carry over; configs tested this session are skipped (testedKeys)
    const prior = reuse ? old.filter(r => inSpace(space, r.config)) : []
    startStream(inputs, seedList, { cursor: 0, blockDone: [], tested: prior.length, dropped: 0 }, prior)
}

// a search that stopped before the end (cancelled, or the page was closed / reloaded): go on from where it was
const canResume = computed(() => !running.value && !!lastRun.value?.search && !!ran.value && !!lastRun.value.stream
    && lastRun.value.stream.v === STREAM_V && lastRun.value.stream.cursor < lastRun.value.stream.total)
function resume() {
    const x = ran.value, last = lastRun.value
    if (!x || !last?.stream || running.value) return
    history.value = []
    startStream(x, last.seeds, last.stream, results.value)
}

/** The selected rows again (with the current config for comparison) with the seeds set above. */
function rerunSelected() {
    const x = ran.value
    if (running.value || !x || !selected.value.size) return
    const rows = results.value.filter(r => selected.value.has(r.index) || r === baseline.value)
    history.value = [...history.value, { results: results.value, ran: x, label: runLabel.value }]
    play(x, rows.map(r => r.config), `${selected.value.size} selected, re-run`)
}

function back() {
    const h = history.value[history.value.length - 1]
    if (!h || running.value) return
    history.value = history.value.slice(0, -1)
    ran.value = h.ran
    results.value = h.results
    runLabel.value = h.label
    selected.value = new Set()
}

type PlayOpts = { search?: boolean, prior?: ConfigResult[], seeds?: number[] }
function play(inputs: RunInputs, configs: SearchConfig[], label: string, opts: PlayOpts = {}) {
    const p = currentPlay = playConfigs(inputs, configs, label, opts)
    return p
}

async function playConfigs(inputs: RunInputs, configs: SearchConfig[], label: string, opts: PlayOpts) {
    const base = inputs.slots
    const supports = new Map(props.characters.map(c => [c.name, plain(c)]))
    const seedList = opts.seeds ?? [...seeds.value]
    const N = seedList.length
    // a search from the options races (re-runs of selected rows play every seed)
    const mode: PruneMode = opts.search ? pruneMode.value : 'off'
    ran.value = inputs
    runMaxHp.value = props.bossMaxHp || undefined
    runLabel.value = `${label} · seeds ${seedList[0]}–${seedList[N - 1]}`
    playMeta.value = { search: !!opts.search, options: JSON.stringify({ members: inputs.members, orders: inputs.orders }),
        seeds: JSON.stringify(seedList), slots: JSON.stringify(base) }
    // every config of the run: the ones kept from before (continue / resume: done, part done or dropped) first, renumbered
    const isNow = (c: SearchConfig) => isIdentity(c.order) && c.picks.every((p, i) => !p.kioku && isCurrentPick(p, inputs.picks[i], currentSpdTotal(base[i].main!, inputs.picks[i].crys)))
    const entries: RaceEntry[] = [
        ...(opts.prior ?? []).map((r, i) => ({ index: i, config: r.config, seeds: [...r.seeds], pruned: r.pruned })),
        ...configs.map((c, i) => ({ index: (opts.prior?.length ?? 0) + i, config: c, seeds: [] as LinkRaidSeedResult[] })),
    ]
    for (const e of entries) if (isNow(e.config)) e.keep = true // the current config always plays every seed (the comparison)
    const toResult = (e: RaceEntry): ConfigResult => ({ ...summarize(e.index, e.config, e.seeds), pruned: e.pruned })
    const publish = () => { results.value = entries.filter(e => e.seeds.length).map(toResult); currentOut = results.value }
    const battlesDone = () => entries.reduce((t, e) => t + e.seeds.length, 0)
    const battlesTotal = () => entries.reduce((t, e) => t + (e.pruned ? e.seeds.length : N), 0)
    publish()
    selected.value = new Set()
    showAll.value = false
    done.value = battlesDone()
    total.value = battlesTotal()
    lastRun.value = { search: !!opts.search, seeds: seedList, total: entries.length, runId: Date.now() }
    running.value = true
    cancelled = false
    paused.value = false
    const p = pool = new LinkRaidSearchPool({ stageId: props.stageId, bossHp: props.bossHp, enemyBuffs: props.enemyBuffs ? plain(props.enemyBuffs) : undefined },
        Math.max(1, Math.min(maxWorkers, workers.value || 1)), err => console.warn('Link Raid config failed', err))
    const t0 = performance.now()
    let pausedMs = 0, pauseStart = 0, workerTime = 0, played = 0, lastFlush = 0
    const stopPauseWatch = watch(paused, v => { if (v) pauseStart = performance.now(); else pausedMs += performance.now() - pauseStart })

    // one entry up to `t` seeds
    const playTo = async (e: RaceEntry, t: number) => {
        const todo = seedList.slice(e.seeds.length, t)
        if (!todo.length) return
        // the team is built when a worker takes the job (a big search queues every config at once)
        const r = await p.run(() => configSlots(base, e.config, supports, n => supports.get(n)), todo)
        if (cancelled || !r) return
        e.seeds.push(...r)
        played += r.length
        done.value = battlesDone()
        const el = performance.now() - t0 - pausedMs
        // core time per battle (follows the CPU slider): wall time x the average workers so far
        workerTime += p.size * r.length
        msPerBattle.value = el * (workerTime / played) / played
        eta.value = duration(msPerBattle.value * Math.max(0, total.value - done.value) / Math.max(1, p.size))
        if (el - lastFlush > 400) { lastFlush = el; publish() }
    }
    const mean = (e: RaceEntry) => { const d = e.seeds.filter(x => !x.error); return d.length ? d.reduce((a, x) => a + x.damage, 0) / d.length : 0 }

    try {
        const rounds = raceRounds(N, mode)
        for (const [ri, t] of rounds.entries()) {
            const live = entries.filter(e => !e.pruned && e.seeds.length < t)
            if (ri === 0 && live.length > 40) {
                // best guesses first: the current config and a random sample, then the rest by the options' effects
                const shuffled = [...live].sort(() => Math.random() - 0.5)
                const sample = [...live.filter(e => e.keep), ...shuffled.filter(e => !e.keep).slice(0, Math.max(30, Math.round(live.length * 0.1)))]
                await Promise.all(sample.map(e => playTo(e, t)))
                if (cancelled) break
                const rest = live.filter(e => !sample.includes(e))
                const order = predictOrder(entries.filter(e => e.seeds.length).map(e => ({ config: e.config, mean: mean(e) })), rest.map(e => e.config))
                const byCfg = new Map(rest.map(e => [e.config, e]))
                await Promise.all(order.map(c => playTo(byCfg.get(c)!, t)))
            } else {
                // later rounds: the strongest so far first
                await Promise.all(live.sort((a, b) => mean(b) - mean(a)).map(e => playTo(e, t)))
            }
            if (cancelled) break
            if (t < N) {
                pruneBehind(entries, t, mode)
                total.value = battlesTotal()
                publish()
            }
        }
    } finally {
        stopPauseWatch()
        paused.value = false
        publish()
        done.value = battlesDone()
        total.value = battlesTotal()
        p.close()
        if (pool === p) pool = null
        running.value = false
    }
}

// ---- selection ----
const selected = ref(new Set<number>())
const topN = ref(5)
const toggleSelect = (r: ConfigResult) => {
    const next = new Set(selected.value)
    if (next.has(r.index)) next.delete(r.index); else next.add(r.index)
    selected.value = next
}
const selectTop = () => { selected.value = new Set(sorted.value.slice(0, Math.max(1, topN.value || 1)).map(r => r.index)) }

/** The selected configs' choices merged into the options above (members matched by name), their orders added. */
function addSelectedAsOptions() {
    const x = ran.value
    if (!x) return
    // the run's places to the places now (a place is matched by any of its kioku)
    const toNow = x.members.map(m => { const i = members.value.findIndex(n => candidatesOf(n).some(c => c.name === m.name)); return i < 0 ? undefined : i })
    if (toNow.some(i => i === undefined)) {
        toast.warning('The team changed since this run: these configs no longer fit the options', { position: toast.POSITION.TOP_RIGHT, icon: false })
        return
    }
    const rows = results.value.filter(r => selected.value.has(r.index))
    for (const r of rows) {
        r.config.picks.forEach((p, mi) => {
            const place = members.value[toNow[mi]!]
            const name = p.kioku ?? x.members[mi].name
            let m = candidatesOf(place).find(c => c.name === name)
            if (!m) {
                // an alternative the options no longer have: added back
                const main = mainOf(name)
                if (!main) return
                place.alts = [...(place.alts ?? []), m = newChoices(main, p.support)]
                m = place.alts[place.alts.length - 1]
            }
            if (!m.portraits.includes(p.portrait)) m.portraits.push(p.portrait)
            if (!m.supports.includes(p.support)) m.supports.push(p.support)
            for (const id of p.crys) if (!m.crys.includes(id)) m.crys.push(id)
            if (p.spd !== undefined) {
                // the total goes into the member's list of SPD totals
                const now = m.spd.on ? parseSpdList(m.spd.values ?? spdRangeText(m)) ?? [] : []
                setSpdList(m, [...new Set([...now, p.spd])].sort((a, b) => a - b).join(','))
                m.spd = { ...m.spd, on: true }
            }
        })
        // an order lists member indices of the run: to the indices of the options now
        const o = r.config.order.map(mi => toNow[mi]!)
        if (!orders.value.some(x2 => x2.join() === o.join())) orders.value.push(o)
    }
    toast.success(`${rows.length} config${rows.length === 1 ? '' : 's'} added to the options above`, { position: toast.POSITION.TOP_RIGHT, icon: false })
}

watch(workers, n => pool?.resize(Math.max(1, Math.min(maxWorkers, n || 1))))
function togglePause() {
    // continuing after the options changed: rebuild the list, keep the finished configs
    if (paused.value && optionsChanged.value) { continueWithChanges(); return }
    paused.value = !paused.value
    pool?.setPaused(paused.value)
}
function cancel() { cancelled = true; pool?.close() }
onBeforeUnmount(() => pool?.close())

// ---- results ----
const sorted = computed(() => [...results.value].sort((a, b) => (a.pruned ? 1 : 0) - (b.pruned ? 1 : 0) || b[sortKey.value] - a[sortKey.value] || b.mean - a.mean))
const shownRows = computed(() => showAll.value ? sorted.value : sorted.value.slice(0, 100))
const isCurrentPick = (p: MemberPick, now: MemberPick, spdNow?: number) =>
    p.portrait === now.portrait && p.support === now.support && sameCrys(p.crys, now.crys) && (p.spd === undefined || p.spd === spdNow)
// the team on the page now, by member name: its position, its pick and its SPD sub total. Compared live, so after "Use"
// that row becomes the current one and the others show what differs from it.
const live = computed(() => new Map(props.slots.map((s, pos) => {
    const pick = currentPicks.value[pos]
    return [s.main!.name, { pos, pick, spd: currentSpdTotal(s.main!, pick.crys) }] as const
})))
const baseline = computed(() => {
    const r = ran.value
    if (!r) return undefined
    const nameAt = (c: SearchConfig, mi: number) => c.picks[mi].kioku ?? r.members[mi].name
    return results.value.find(x => x.config.order.every((mi, pos) => live.value.get(nameAt(x.config, mi))?.pos === pos)
        && x.config.picks.every((p, mi) => { const n = live.value.get(nameAt(x.config, mi)); return !!n && isCurrentPick(p, n.pick, n.spd) }))
})

// result rows: the team in the config's order; what differs from the current config is outlined
interface Tile {
    mi: number, id: number, name: string, moved: boolean
    portrait: string, portraitChanged: boolean
    support: string | null, supportId?: number, supportChanged: boolean
    crys: { id: number, changed: boolean, locked: boolean }[]
    spd?: number, spdChanged: boolean, spdCapped: boolean
}
function tiles(r: ConfigResult): Tile[] {
    const x = ran.value
    if (!x) return []
    return r.config.order.map((mi, pos) => {
        const p = r.config.picks[mi]
        // an alternative kioku in this place: its roster entry and its own options
        const main = (p.kioku ? charByName.value.get(p.kioku) : undefined) ?? x.slots[mi].main!
        const m = (p.kioku ? x.members[mi].alts?.find(a => a.name === p.kioku) : undefined) ?? x.members[mi]
        const n = live.value.get(main.name), now = n?.pick ?? x.picks[mi]
        const supportId = p.support ? charByName.value.get(p.support)?.id ?? (p.support === x.slots[mi].support?.name ? x.slots[mi].support!.id : undefined) : undefined
        return {
            mi, id: main.id, name: main.name, moved: pos !== (n?.pos ?? mi),
            portrait: p.portrait, portraitChanged: p.portrait !== now.portrait,
            support: p.support, supportId, supportChanged: p.support !== now.support,
            crys: p.crys.map(id => ({ id, changed: !now.crys.includes(id), locked: m.lockedCrys.includes(id) })),
            spd: p.spd, spdChanged: p.spd !== undefined && p.spd !== (n?.spd ?? currentSpdTotal(main, now.crys)), spdCapped: !!p.spdCapped,
        }
    })
}
// the seed spread bar: one scale for every row (lowest worst seed .. highest best seed of the run)
const scale = computed(() => {
    const rs = results.value
    if (!rs.length) return { lo: 0, hi: 1 }
    const lo = Math.min(...rs.map(r => r.min)), hi = Math.max(...rs.map(r => r.max))
    return { lo, hi: hi > lo ? hi : lo + 1 }
})
const barPos = (v: number) => `${((v - scale.value.lo) / (scale.value.hi - scale.value.lo)) * 100}%`
const rangeStyle = (r: ConfigResult) => ({ left: barPos(r.min), width: `calc(${barPos(r.max)} - ${barPos(r.min)})` })
const fmtShort = (n: number) => n >= 1e9 ? `${(n / 1e9).toFixed(2)}B` : n >= 1e6 ? `${(n / 1e6).toFixed(2)}M` : n >= 1e3 ? `${(n / 1e3).toFixed(1)}K` : fmt(n)
const seedTitle = (r: ConfigResult) => r.seeds.map(s => `seed ${s.seed}: ${s.error ? 'error' : `${fmt(s.damage)}${s.end === 'win' ? ` (cleared in round ${s.rounds})` : s.end === 'defeat' ? ' (defeated)' : ''}`}`).join('\n')
const errorTitle = (r: ConfigResult) => r.seeds.filter(s => s.error).map(s => `seed ${s.seed}: ${s.error}`).join('\n')

function apply(r: ConfigResult) {
    const x = ran.value
    if (!x) return
    const roster = new Map(props.characters.map(c => [c.name, c]))
    emit('apply', configSlots(x.slots, r.config, roster, n => roster.get(n)))
}
/** A seed's dot: the page puts the config on the team and plays that seed (full auto, seeded RNG) in the simulator. */
function replay(r: ConfigResult, seed: number) {
    const x = ran.value
    if (!x) return
    const roster = new Map(props.characters.map(c => [c.name, c]))
    emit('replay', configSlots(x.slots, r.config, roster, n => roster.get(n)), seed)
}
const seedLine = (s: LinkRaidSeedResult) => `seed ${s.seed}: ${s.error ? 'error' : `${fmt(s.damage)}${s.end === 'win' ? ` (cleared in round ${s.rounds})` : s.end === 'defeat' ? ' (defeated)' : ''}`}`

// first state: this team's saved search, else the options from the team now; then keep it saved
if (!restore()) reset()
watch([members, orders], save, { deep: true })
watch([results, ran, lastRun, running], save)
</script>

<style scoped>
.cfg-search {
    border: 1px solid var(--border);
    border-radius: var(--radius-sm);
    margin: 0 auto 1rem;
    padding: 0.6rem 0.8rem;
}

.cfg-head {
    align-items: baseline;
    cursor: pointer;
    display: flex;
    flex-wrap: wrap;
    gap: 0.6rem;
}

.cfg-toggle {
    color: var(--muted);
    margin-left: auto;
}

.cfg-members {
    display: grid;
    gap: 0.75rem;
    grid-template-columns: repeat(auto-fill, minmax(max(190px, calc((100% - 4 * 0.75rem) / 5)), 1fr));
    margin-top: 0.75rem;
}

.cfg-member {
    background: var(--bg-soft);
    border-radius: var(--radius-sm);
    display: flex;
    flex-direction: column;
    gap: 0.55rem;
    padding: 0.55rem;
}

.cfg-member-head {
    /* kioku icons on one row, the name and option count on their own row under them, all centred like the groups below */
    align-items: center;
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
    text-align: center;
}

.cfg-thumb {
    border-radius: 8px;
    height: 40px;
    width: 40px;
}

.cfg-name {
    font-size: 0.85rem;
    font-weight: 600;
}

.cfg-group {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
}

.cfg-opt {
    position: relative; /* LockToggle sits on the card's top left corner */
    align-items: center;
    background: var(--accent-glow);
    border: 1px solid var(--border-strong);
    border-radius: 8px;
    display: flex;
    font-size: 0.76rem;
    gap: 0.35rem;
    padding: 0.15rem 0.3rem;
}

.cfg-opt.crys-opt {
    margin-left: 0.45rem;
    padding-left: 1rem;
}

.cfg-opt.locked {
    background: var(--accent-glow-strong);
    border-color: var(--accent);
}

.cfg-lock-tag {
    color: var(--accent);
    font-size: 0.64rem;
    text-transform: uppercase;
}

.cfg-crys-plan {
    font-size: 0.72rem;
}

.cfg-opt-img {
    border-radius: 4px;
    flex: none;
    height: 26px;
    object-fit: cover;
    width: 26px;
}

.cfg-opt-name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}


.cfg-now {
    color: var(--success);
    font-size: 0.66rem;
    text-transform: uppercase;
}

.cfg-x {
    background: none;
    border: none;
    color: var(--muted);
    cursor: pointer;
    font-size: 0.9rem;
    line-height: 1;
    padding: 0 0.15rem;
}

.cfg-x:hover {
    color: var(--danger);
}

.cfg-select,
.cfg-results-head select {
    background: var(--panel-strong);
    border: 1px solid var(--border);
    border-radius: 8px;
    color: var(--text);
    font-size: 0.76rem;
    padding: 0.15rem 0.3rem;
}

.cfg-check {
    align-items: center;
    display: flex;
    font-size: 0.78rem;
    gap: 0.35rem;
}

.cfg-spd {
    align-items: center;
    display: flex;
    flex-wrap: wrap;
    font-size: 0.76rem;
    gap: 0.4rem;
}

.cfg-spd input,
.field-inline input {
    background: var(--panel-strong);
    border: 1px solid var(--border);
    border-radius: 8px;
    color: var(--text);
    padding: 0.15rem 0.3rem;
    width: 4.2rem;
}

.cfg-orders {
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
    margin-top: 0.8rem;
}

.cfg-orders-head,
.cfg-order,
.cfg-run,
.cfg-results-head,
.cfg-progress {
    align-items: center;
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
}

.cfg-spinner {
    animation: cfg-spin 0.9s linear infinite;
    border: 2px solid var(--border-strong);
    border-radius: 50%;
    border-top-color: var(--accent);
    display: inline-block;
    flex: none;
    height: 0.8rem;
    width: 0.8rem;
}

@keyframes cfg-spin {
    to {
        transform: rotate(360deg);
    }
}

.cfg-positions {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    margin: 0.2rem 0 0.4rem;
}

.cfg-pos-row {
    align-items: center;
    display: flex;
    gap: 0.3rem;
}

.cfg-pos {
    background: none;
    border: 1px solid var(--border);
    border-radius: 6px;
    color: var(--muted);
    cursor: pointer;
    font-size: 0.74rem;
    height: 1.5rem;
    width: 1.5rem;
}

.cfg-pos.on {
    background: var(--accent-glow);
    border-color: var(--border-strong);
    color: var(--accent);
}

.cfg-link {
    background: none;
    border: none;
    color: var(--muted);
    cursor: pointer;
    font-size: 0.72rem;
    padding: 0 0.2rem;
}

.cfg-link:hover {
    color: var(--accent);
}

.cfg-order-cell {
    align-items: center;
    display: inline-flex;
}

.cfg-order-thumb {
    border-radius: 6px;
    height: 30px;
    width: 30px;
}

.cfg-arrow {
    background: none;
    border: none;
    color: var(--muted);
    cursor: pointer;
    font-size: 1rem;
    padding: 0 0.2rem;
}

.cfg-arrow:disabled {
    cursor: default;
    opacity: 0.25;
}

.cfg-run {
    margin-top: 0.8rem;
}

.cfg-cpu {
    align-items: center;
    display: inline-flex;
    gap: 0.4rem;
}

.cfg-cpu input[type="range"] {
    accent-color: var(--accent);
    width: 110px;
}

.field-inline {
    align-items: center;
    display: inline-flex;
    gap: 0.35rem;
}

.cfg-progress {
    margin-top: 0.5rem;
}

.cfg-progress progress {
    flex: 1;
    max-width: 320px;
}

.warn {
    color: var(--warning);
}

.cfg-results {
    margin-top: 0.6rem;
}

.cfg-legend {
    margin-left: auto;
}

.lg {
    border: 1px solid var(--border);
    border-radius: 3px;
    display: inline-block;
    height: 9px;
    vertical-align: -1px;
    width: 9px;
}

.lg.moved {
    border-color: var(--info);
}

.lg.dot {
    background: var(--muted);
    border: none;
    border-radius: 50%;
    height: 5px;
    width: 5px;
}

.lg.dot.win {
    background: var(--success);
}

.cfg-select-bar {
    align-items: center;
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    margin-top: 0.4rem;
}

.cfg-select-actions {
    align-items: center;
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
    margin-left: auto;
}

.cfg-row.pruned {
    opacity: 0.5;
}

.cfg-pruned-tag {
    color: var(--warning);
}

.cfg-row.picked {
    border-color: var(--info);
}

.cfg-pick {
    accent-color: var(--accent);
    cursor: pointer;
}

.cfg-rows {
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
    margin: 0.4rem 0;
    max-height: 640px;
    overflow: auto;
}

.cfg-row {
    align-items: center;
    border: 1px solid var(--border);
    border-radius: var(--radius-sm);
    display: flex;
    gap: 0.75rem;
    padding: 0.35rem 0.6rem;
}

.cfg-row.top {
    border-color: var(--accent);
}

.cfg-row.current {
    background: var(--accent-glow);
}

.cfg-rank {
    color: var(--muted);
    font-size: 0.9rem;
    font-weight: 700;
    min-width: 1.6rem;
    text-align: center;
}

.cfg-row.top .cfg-rank {
    color: var(--accent);
}

.cfg-team {
    display: flex;
    gap: 0.45rem;
}

.cfg-tile {
    align-items: center;
    border: 1px solid transparent;
    border-radius: 8px;
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
    padding: 0.15rem;
}

.cfg-tile.moved {
    border-color: var(--info);
}

/* same layout as TeamRow: support on the top right, portrait on the bottom left of the kioku */
.cfg-tile-imgs {
    height: 50px;
    position: relative;
    width: 56px;
}

.cfg-kioku {
    border-radius: 6px;
    display: block;
    margin: 0 auto;
    width: 45px;
}

.cfg-sub-img {
    border: 1px solid transparent;
    border-radius: 4px;
    position: absolute;
    width: 24px;
}

.cfg-supp {
    right: -2px;
    top: -4px;
}

.cfg-port {
    bottom: -2px;
    left: -2px;
}

.cfg-tile-crys {
    display: flex;
    gap: 2px;
}

.cfg-crys-cell {
    align-items: center;
    display: flex;
    flex-direction: column;
    min-width: 18px;
}

.cfg-crys-short {
    color: var(--muted);
    font-size: 0.58rem;
    font-weight: 600;
    letter-spacing: 0.02em;
    line-height: 1.1;
}

.cfg-crys-short.changed {
    border: none !important;
    box-shadow: none;
    color: var(--accent);
}

.cfg-crys-icon {
    border: 1px solid transparent;
    border-radius: 4px;
    height: 18px;
    width: 18px;
}

.cfg-crys-icon.locked {
    opacity: 0.55;
}

.changed {
    border-color: var(--accent) !important;
    box-shadow: 0 0 0 1px var(--accent);
}

.cfg-cands {
    align-items: center;
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem;
    justify-content: center;
}

.cfg-cand {
    border: 1px solid transparent;
    border-radius: 10px;
    display: inline-flex;
    padding: 1px;
    position: relative;
}

.cfg-cand.multi {
    cursor: pointer;
    opacity: 0.55;
}

.cfg-cand.multi.on {
    border-color: var(--accent);
    opacity: 1;
}

.cfg-cand-x {
    background: var(--panel-strong);
    border: 1px solid var(--border);
    border-radius: 50%;
    color: var(--muted);
    cursor: pointer;
    font-size: 0.7rem;
    height: 1rem;
    line-height: 1;
    padding: 0;
    position: absolute;
    right: -5px;
    top: -5px;
    width: 1rem;
}

.cfg-cand-x:hover {
    color: var(--danger);
}

.cfg-cand-add {
    background: none;
    border: 1px dashed var(--border-strong);
    border-radius: 10px;
    color: var(--muted);
    cursor: pointer;
    font-size: 1rem;
    height: 40px;
    width: 30px;
}

.cfg-cand-add:hover,
.cfg-cand-add.on {
    border-color: var(--accent);
    color: var(--accent);
}

.cfg-alt-picker {
    display: flex;
    flex-direction: column;
    gap: 0.3rem;
}

.cfg-supp-picker {
    padding-top: 1.6rem;
}

.cfg-spd-help {
    flex-basis: 100%;
    font-size: 0.7rem;
}

.cfg-spd-help code {
    color: var(--accent);
}

.cfg-spd-list {
    width: 7rem !important;
}

.cfg-spd-pick {
    align-items: center;
    display: flex;
    flex-wrap: wrap;
    gap: 0.2rem;
    margin: -0.1rem 0 0.15rem 1.4rem;
}

.cfg-spd-pick.missing .cfg-spd-pick-label {
    color: var(--warning);
}

.cfg-spd-pick-label {
    color: var(--muted);
    font-size: 0.66rem;
}

.cfg-sub-pill {
    background: none;
    border: 1px solid var(--border);
    border-radius: 6px;
    color: var(--muted);
    cursor: pointer;
    font-size: 0.64rem;
    padding: 0.05rem 0.3rem;
}

.cfg-sub-pill:hover {
    border-color: var(--border-strong);
}

.cfg-sub-pill.on {
    background: var(--accent-glow);
    border-color: var(--accent);
    color: var(--accent);
}

.cfg-spd-warn {
    margin: 0.2rem 0 0;
}

.cfg-spd-badge.capped {
    border-color: var(--warning);
    color: var(--warning);
}

.cfg-spd-badge {
    border: 1px solid var(--border);
    border-radius: 6px;
    color: var(--muted);
    font-size: 0.62rem;
    padding: 0 0.25rem;
}

.cfg-score {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 0.2rem;
    min-width: 170px;
}

.cfg-mean {
    font-size: 1.05rem;
    font-variant-numeric: tabular-nums;
    font-weight: 700;
}

.cfg-row.top .cfg-mean {
    color: var(--accent);
}

.cfg-hp-pct {
    color: var(--info);
    font-size: 0.74rem;
    font-weight: 600;
    margin-left: 0.4rem;
}

.cfg-range {
    background: var(--bg-soft);
    border-radius: 4px;
    height: 10px;
    position: relative;
}

.cfg-range-bar {
    background: var(--accent-glow-strong);
    border-radius: 4px;
    height: 100%;
    position: absolute;
}

.cfg-range-seed {
    background: var(--muted);
    border-radius: 50%;
    cursor: pointer;
    height: 4px;
    position: absolute;
    top: 3px;
    transform: translateX(-50%);
    width: 4px;
    z-index: 1;
}

/* a bigger click target than the dot */
.cfg-range-seed::before {
    content: '';
    inset: -5px;
    position: absolute;
}

.cfg-range-seed:hover {
    background: var(--accent);
    box-shadow: 0 0 0 2px var(--accent-glow-strong);
    transform: translateX(-50%) scale(1.8);
}

.cfg-range-seed.win {
    background: var(--success);
}

.cfg-range-mean {
    background: var(--accent);
    height: 100%;
    position: absolute;
    transform: translateX(-50%);
    width: 2px;
}

.cfg-score-sub {
    color: var(--muted);
    font-size: 0.7rem;
}

.cfg-wins {
    color: var(--success);
}

.cfg-act {
    min-width: 3.4rem;
    text-align: right;
}

.delta {
    font-size: 0.68rem;
    margin-left: 0.3rem;
}

.delta.up {
    color: var(--success);
}

.delta.down {
    color: var(--danger);
}
</style>
