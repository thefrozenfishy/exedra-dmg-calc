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
                        <img :src="kiokuImage(mains[mi].id)" alt="" class="cfg-thumb" @error="hideImg" />
                        <div>
                            <div class="cfg-name">{{ m.name }}</div>
                            <div class="row-hint">{{ perMember[mi] ?? 0 }} option{{ perMember[mi] === 1 ? '' : 's' }}</div>
                        </div>
                    </div>

                    <div class="cfg-group">
                        <span class="field-label">Portraits</span>
                        <div v-for="(p, i) in m.portraits" :key="p" class="cfg-opt" :title="portraitDesc(p)">
                            <img v-if="p && portraits[p]" :src="portraitImage(p)" alt="" class="cfg-opt-img" @error="hideImg" />
                            <span class="cfg-opt-name">{{ p || 'No portrait' }}</span>
                            <span v-if="isCurrent(mi, 'portrait', p)" class="cfg-now">now</span>
                            <button type="button" class="cfg-x" title="Remove" @click="m.portraits.splice(i, 1)">×</button>
                        </div>
                        <PortraitSelector :model-value="''" :element="mains[mi].element"
                            @update:model-value="(v: string) => { if (v && !m.portraits.includes(v)) m.portraits.push(v) }" />
                    </div>

                    <div class="cfg-group">
                        <span class="field-label">Crystalis <span class="muted">· {{ setCount(m) }} set{{ setCount(m) === 1 ? '' : 's' }}</span></span>
                        <template v-for="id in crysShown(m)" :key="id">
                        <div class="cfg-opt crys-opt" :class="{ locked: m.lockedCrys.includes(id) }" :title="crysDesc(id)">
                            <LockToggle :locked="m.lockedCrys.includes(id)" lock-title="Guaranteed: in every set (only the other slots are searched)"
                                unlock-title="Not guaranteed" @toggle="toggleLock(m, id)" />
                            <img v-if="crystalises[id]" :src="crysImage(id)" alt="" class="cfg-opt-img" @error="hideImg" />
                            <span class="cfg-opt-name">{{ crysName(id) }}</span>
                            <span v-if="m.lockedCrys.includes(id)" class="cfg-lock-tag">guaranteed</span>
                            <span v-if="currentPicks[mi]?.crys.includes(id)" class="cfg-now">now</span>
                            <button type="button" class="cfg-x" title="Remove" @click="removeCrys(m, id)">×</button>
                        </div>
                        <!-- SPD subs on, a crystalis with stats but no SPD sub: which of its subs is tested as SPD -->
                        <div v-if="m.spd.on && needsSpdPick(mi, id)" class="cfg-spd-pick"
                            :class="{ missing: spdSlotOf(mains[mi], m, id) < 0 }">
                            <span class="cfg-spd-pick-label">SPD in:</span>
                            <button v-for="(sub, si) in subsOf(mains[mi], id)" :key="si" type="button" class="cfg-sub-pill"
                                :class="{ on: m.spdSlot[id] === si }" :title="`Test SPD in place of ${subName(sub)} on ${crysName(id)}`"
                                @click="pickSpdSlot(m, id, si)">{{ subName(sub) }}</button>
                        </div>
                        </template>
                        <CrysSelector :model-value="0" :character-id="mains[mi].id" :character-element="mains[mi].element" include-low-rarity
                            placeholder="+ crystalis…" @update:model-value="(id: number) => { if (id && !m.crys.includes(id)) m.crys.push(id) }" />
                        <span v-if="m.lockedCrys.length > 3" class="row-hint warn">At most 3 can be guaranteed</span>
                        <span v-else class="row-hint cfg-crys-plan">Locked crys are guaranteed in all searches</span>
                    </div>

                    <div class="cfg-group">
                        <span class="field-label">Supports</span>
                        <div v-for="(sp, i) in m.supports" :key="sp ?? '-'" class="cfg-opt" :title="supportDesc(sp)">
                            <img v-if="sp && charByName.get(sp)" :src="kiokuImage(charByName.get(sp)!.id)" alt="" class="cfg-opt-img" @error="hideImg" />
                            <span class="cfg-opt-name">{{ sp ?? 'No support' }}</span>
                            <span v-if="isCurrent(mi, 'support', sp)" class="cfg-now">now</span>
                            <button type="button" class="cfg-x" title="Remove" @click="m.supports.splice(i, 1)">×</button>
                        </div>
                        <!-- CharacterSelector puts its two filter checkboxes 1.5rem above its search box: room for them -->
                        <div class="cfg-supp-picker">
                            <CharacterSelector :selected="undefined" :main="mains[mi]" :filter="supportFilter(m)"
                                @select="(c: Character | undefined) => { if (c && !m.supports.includes(c.name)) m.supports.push(c.name) }" />
                        </div>
                    </div>

                    <div class="cfg-group">
                        <label class="cfg-check" :title="'Each crystalis\' SPD slot at 0-4 (its SPD sub; the first sub when its subs are not filled in; for one with other stats, the sub you pick under it); SPD totals in the range are tried. SPD decides who acts first.'">
                            <input v-model="m.spd.on" type="checkbox" /> Try SPD subs
                        </label>
                        <div v-if="m.spd.on" class="cfg-spd">
                            <label>total <input v-model.number="m.spd.min" type="number" min="0" max="12" /></label>
                            <label>to <input v-model.number="m.spd.max" type="number" min="0" max="12" /></label>
                            <span class="row-hint">now {{ nowSpd(mi) }}</span>
                        </div>
                        <p v-if="m.spd.on && shortfall(mi).sets" class="row-hint warn cfg-spd-warn">
                            ⚠ {{ shortfall(mi).sets }} of {{ shortfall(mi).total }} crystalis set{{ shortfall(mi).total === 1 ? '' : 's' }} can't reach SPD
                            {{ m.spd.max }} (4 per SPD sub){{ shortfall(mi).noSlot.length ? `: pick an "SPD in" sub on ${shortfall(mi).noSlot.map(crysName).join(', ')}`
                                : ''}}. Those sets are tested at their maximum.</p>
                    </div>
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
                <span class="row-hint">{{ fmt(configCount) }} config{{ configCount === 1 ? '' : 's' }} × {{ seeds.length }} seeds =
                    <b :class="{ warn: battleCount > WARN_BATTLES }">{{ fmt(battleCount) }} battles</b><template v-if="estimate"> · ~{{ estimate }}</template></span>
                <label class="field-inline" :title="PRUNE_TITLE"><span class="field-label">Drop weak configs</span>
                    <select v-model="pruneMode" class="cfg-select">
                        <option value="careful">Careful</option>
                        <option value="fast">Fast</option>
                        <option value="off">Off (every seed)</option>
                    </select></label>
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
                <button v-if="!running" type="button" class="btn btn-accent" :disabled="!configCount || configCount > MAX_CONFIGS" @click="run">Find ideal config</button>
                <button v-else type="button" class="btn" @click="cancel">Cancel</button>
            </div>
            <p v-if="!configCount && clashes.length" class="row-hint warn">Nothing to run: {{ clashes.join('; ') }}. Each portrait and
                support can only be on one member, so give one of them another option.</p>
            <p v-if="configCount > MAX_CONFIGS" class="row-hint warn">Too many configs (at most {{ fmt(MAX_CONFIGS) }}): remove some options.</p>
            <p class="row-hint">Full auto, seeded RNG, the boss HP at start, enemy buff and season / EX bonus settings as on this page. A
                support that is a team member, or two members with the same support or portrait, are skipped.</p>

            <div v-if="running || results.length" class="cfg-progress">
                <progress :value="done" :max="total" />
                <span class="row-hint">{{ fmt(done) }} / {{ fmt(total) }} battles<template v-if="prunedCount"> · {{ prunedCount }} of {{ results.length }} configs dropped early</template><template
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
                                    <img v-for="c in t.crys" :key="c.id" :src="crysImage(c.id)" :alt="crysName(c.id)" :title="crysDesc(c.id)"
                                        class="cfg-crys-icon" :class="{ changed: c.changed, locked: c.locked }" @error="hideImg" />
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
                                    :style="{ left: barPos(s.damage) }" />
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
import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import type { TeamSlot } from '../types/BestTeamTypes'
import type { Character } from '../types/KiokuTypes'
import { getPortraitDescription, getSubCrystalises } from '../types/KiokuTypes'
import { crystalises, portraits } from '../utils/helpers'
import PortraitSelector from './PortraitSelector.vue'
import CrysSelector from './CrysSelector.vue'
import CharacterSelector from './CharacterSelector.vue'
import LockToggle from './LockToggle.vue'
import { useSetting } from '../store/settingsStore'
import { toast } from 'vue3-toastify'
import type { EnemyBuffSettings } from '../battle/EngineEnemyBuffs'
import type { LinkRaidSeedResult } from '../battle/EngineLinkRaidRun'
import {
    LinkRaidSearchPool, maxPoolSize, allowedOrders, configSlots, currentPick, currentSpdTotal, enumerateConfigs, sameCrys, searchSize, summarize,
    crysSets, raceRounds, pruneBehind, predictOrder, type PruneMode, type RaceEntry, spdSlotOf, subsOf, blankSubs, spdShortfall, type ConfigResult, type SearchConfig, type MemberChoices, type MemberPick,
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
const emit = defineEmits<{ apply: [slots: TeamSlot[]] }>()

const MAX_CONFIGS = 20_000
const WARN_BATTLES = 5_000
const open = useSetting('pveConfigSearchOpen', false)
// CPU: worker threads (one core each); half the cores by default so the computer stays usable
const maxWorkers = maxPoolSize()
const workers = useSetting('pveConfigSearchWorkers', Math.max(1, Math.floor((maxWorkers + 1) / 2)))
const paused = ref(false)
// racing: drop configs that are clearly behind the leader after 3, 6, 12, ... seeds
const pruneMode = useSetting<PruneMode>('pveConfigSearchPrune', 'careful')
const PRUNE_TITLE = 'Every config first plays 3 seeds; one that is clearly behind the best on the same seeds (a statistical test on the per-seed differences) is dropped, the rest play 6, 12, ... then all seeds. Careful: 99% sure before dropping; Fast: 95%. The current config always plays every seed.'
const seedCount = useSetting('pveConfigSearchSeeds', 10)
const firstSeed = useSetting('pveConfigSearchFirstSeed', 1)

const fmt = (n: number) => Math.round(n).toLocaleString()
const pct = (a: number, b: number) => b ? `${a >= b ? '+' : ''}${((a / b - 1) * 100).toFixed(1)}%` : ''
const kiokuImage = (id: number) => `/exedra-dmg-calc/kioku_images/${id}_thumbnail.png`
const hideImg = (ev: Event) => { (ev.target as HTMLImageElement).style.visibility = 'hidden' }
const crysName = (id: number) => crystalises[id]?.name ?? `#${id}`

const mains = computed(() => props.slots.map(s => s.main!))
const currentPicks = computed<MemberPick[]>(() => props.slots.map(currentPick))
const identity = computed(() => props.slots.map((_, i) => i))

// ---- options ----
const initChoices = (slot: TeamSlot, p: MemberPick): MemberChoices => ({
    name: slot.main!.name, portraits: [p.portrait], supports: [p.support], crys: [...p.crys], lockedCrys: [], positions: [], spd: { on: false, min: 0, max: 12 }, spdSlot: {},
})
const members = ref<MemberChoices[]>([])
const orders = ref<number[][]>([])
function reset() {
    members.value = props.slots.map((s, i) => initChoices(s, currentPicks.value[i]))
    orders.value = [identity.value]
}
// a new team (members added or removed): start over; the same members in another order (e.g. after "Use"): the options
// and orders follow their members; a changed loadout: its current pick is added to the options
watch(() => props.slots.map(s => s.main?.name ?? ''), (names, old) => {
    const prev = members.value
    if (!old) return // first run: at the end of setup (restore needs the run state declared below)
    if (names.length !== prev.length || [...names].sort().join('|') !== prev.map(m => m.name).sort().join('|')) return reset()
    const newIndex = new Map(names.map((n, i) => [n, i]))
    const oldToNew = prev.map(m => newIndex.get(m.name)!)
    members.value = names.map(n => prev.find(m => m.name === n)!)
    // an order lists member indices by position: rename them to the new indices
    orders.value = orders.value.map(o => o.map(mi => oldToNew[mi]))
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

// ---- saved between visits (localStorage): the options, the last run and its results, for the same team on the same stage
const STORE_KEY = 'pveConfigSearchState'
const teamKey = () => `${props.stageId}|${props.slots.map(s => s.main?.name ?? '').sort().join('|')}`
interface SavedState {
    v: 1, team: string, members: MemberChoices[], orders: number[][]
    ran?: RunInputs | null, results?: ConfigResult[], runLabel?: string, runMaxHp?: number, lastRun?: { search: boolean, seeds: number[], total: number } | null
}
/** The saved state of this team, if any: options mapped to the members' order now. */
function restore(): boolean {
    let st: SavedState | undefined
    try { st = JSON.parse(localStorage.getItem(STORE_KEY) ?? 'null') ?? undefined } catch { st = undefined }
    if (!st || st.v !== 1 || st.team !== teamKey()) return false
    const names = props.slots.map(s => s.main?.name ?? '')
    const byName = new Map(st.members.map(m => [m.name, m]))
    if (names.some(n => !byName.has(n))) return false
    // (fields added later default for a state saved before them)
    members.value = names.map(n => { const m = byName.get(n)!; return { ...m, lockedCrys: m.lockedCrys ?? [], positions: m.positions ?? [], spdSlot: m.spdSlot ?? {} } })
    const toNow = st.members.map(m => names.indexOf(m.name))
    orders.value = st.orders.map(o => o.map(mi => toNow[mi]))
    if (st.ran && st.results) {
        ran.value = st.ran
        results.value = st.results
        runLabel.value = st.runLabel ?? ''
        runMaxHp.value = st.runMaxHp
        lastRun.value = st.lastRun ?? null
        done.value = st.results.length
        total.value = st.lastRun?.total ?? st.results.length
    }
    return true
}
let saveTimer: ReturnType<typeof setTimeout> | undefined
function save() {
    clearTimeout(saveTimer)
    saveTimer = setTimeout(() => {
        const st: SavedState = { v: 1, team: teamKey(), members: members.value, orders: orders.value, ran: ran.value, results: results.value,
            runLabel: runLabel.value, runMaxHp: runMaxHp.value, lastRun: lastRun.value }
        try { localStorage.setItem(STORE_KEY, JSON.stringify(st)) } catch {
            // too big for localStorage: keep the options at least
            try { localStorage.setItem(STORE_KEY, JSON.stringify({ ...st, ran: null, results: [], lastRun: null })) } catch { /* full */ }
        }
    }, 600)
}

const isCurrent = (mi: number, key: 'portrait' | 'support', v: string | null) => currentPicks.value[mi]?.[key] === v
const isIdentity = (o: number[]) => o.every((x, i) => x === i)
const duplicateOrder = (oi: number) => orders.value.findIndex(o => o.join() === orders.value[oi].join()) !== oi
const swap = (o: number[], a: number, b: number) => { [o[a], o[b]] = [o[b], o[a]] }
const setCount = (m: MemberChoices) => crysSets(m).length
const nowSpd = (mi: number) => currentSpdTotal(mains.value[mi], currentPicks.value[mi].crys)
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
const needsSpdPick = (mi: number, id: number) => !blankSubs(mains.value[mi], id) && !subsOf(mains.value[mi], id).some(x => x >= 4031 && x <= 4034)
const pickSpdSlot = (m: MemberChoices, id: number, si: number) => {
    const next = { ...m.spdSlot }
    if (next[id] === si) delete next[id]; else next[id] = si
    m.spdSlot = next
}
const shortfall = (mi: number) => spdShortfall(mains.value[mi], members.value[mi])
// why there are no configs: members whose only portrait / support is the same, or whose only support is a team member
const clashes = computed(() => {
    const out: string[] = []
    const ms = members.value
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
const supportFilter = (m: MemberChoices) => (c: Character) => !props.slots.some(s => s.main?.name === c.name) && !m.supports.includes(c.name)

// unique orders only
const uniqueOrders = computed(() => {
    const seen = new Set<string>()
    return orders.value.filter(o => { const k = o.join(); if (seen.has(k)) return false; seen.add(k); return true })
})
const spec = computed(() => ({ members: members.value, orders: uniqueOrders.value }))
const size = computed(() => searchSize(mains.value, spec.value))
const perMember = computed(() => size.value.perMember)
// the exact count (clashing supports / portraits dropped) while enumerating is cheap, else the product
const configCount = computed(() => size.value.total <= 50_000
    ? enumerateConfigs(mains.value, spec.value, MAX_CONFIGS + 1).length : size.value.total)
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
const estimate = computed(() => msPerBattle.value ? duration(msPerBattle.value * battleCount.value / Math.max(1, Math.min(maxWorkers, workers.value || 1))) : '')

const plain = <T,>(x: T): T => JSON.parse(JSON.stringify(x))

type RunInputs = NonNullable<typeof ran.value>
// the last play: a search from the options or a re-run, its seeds and how many configs it had (saved, for "Resume")
const lastRun = shallowRef<{ search: boolean, seeds: number[], total: number } | null>(null)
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
    const base = plain(props.slots)
    const choices = plain(members.value)
    const configs = enumerateConfigs(base.map(s => s.main!), { members: choices, orders: plain(uniqueOrders.value) }, MAX_CONFIGS)
    if (!configs.length) return
    history.value = []
    play({ slots: base, members: choices, orders: plain(uniqueOrders.value), picks: plain(currentPicks.value) }, configs,
        `${configs.length} configs`, { search: true })
}

// ---- continue a paused search with changed options: keep what is done, play only what is new ----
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

/** Play `inputs`' configs, keeping the ones in `old` that were played on the same team (`oldSlots`) and seeds. */
function replay(inputs: RunInputs, seedList: number[], old: ConfigResult[], oldSlots: string, oldSeeds: string) {
    const configs = enumerateConfigs(inputs.slots.map(s => s.main!), { members: inputs.members, orders: inputs.orders }, MAX_CONFIGS)
    const reuse = JSON.stringify(inputs.slots) === oldSlots && JSON.stringify(seedList) === oldSeeds
    const doneByKey = new Map(reuse ? old.map(r => [cfgKey(r.config), r]) : [])
    const prior = configs.map(c => doneByKey.get(cfgKey(c))).filter((r): r is ConfigResult => !!r)
    const todo = configs.filter(c => !doneByKey.has(cfgKey(c)))
    if (!reuse && old.length) toast.info('The team or the seeds changed: every config is played again', { position: toast.POSITION.TOP_RIGHT, icon: false })
    play(inputs, todo, `${configs.length} configs`, { search: true, prior, seeds: seedList })
}

/** Paused, options changed: stop, rebuild the list from the options now, keep the finished configs. */
async function continueWithChanges() {
    const meta = playMeta.value
    if (!meta) return
    const old = [...currentOut]
    cancelled = true
    pool?.close()
    await currentPlay
    // the run's own team (its levels and gear; "Use" may have changed the page's team since): the options are matched to
    // its members by name. A team with other members starts over from the page's team.
    const x = ran.value
    const runNames = x?.slots.map(s => s.main!.name) ?? []
    const sameMembers = !!x && runNames.length === members.value.length && runNames.every(n => members.value.some(m => m.name === n))
    if (!sameMembers) {
        replay({ slots: plain(props.slots), members: plain(members.value), orders: plain(uniqueOrders.value), picks: plain(currentPicks.value) },
            [...seeds.value], old, meta.slots, meta.seeds)
        return
    }
    const nowToRun = members.value.map(m => runNames.indexOf(m.name))
    const choices = plain(runNames.map(n => members.value.find(m => m.name === n)!))
    const runOrders = plain(uniqueOrders.value).map(o => o.map(mi => nowToRun[mi]))
    replay({ ...x!, members: choices, orders: runOrders }, [...seeds.value], old, meta.slots, meta.seeds)
}

// a search that stopped before the end (cancelled, or the page was closed / reloaded): play the rest
const canResume = computed(() => !running.value && !!lastRun.value?.search && !!ran.value && (results.value.length < lastRun.value.total
    || results.value.some(r => !r.pruned && r.seeds.length < lastRun.value!.seeds.length)))
function resume() {
    const x = ran.value, last = lastRun.value
    if (!x || !last || running.value) return
    history.value = []
    replay(x, last.seeds, results.value, JSON.stringify(x.slots), JSON.stringify(last.seeds))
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
    const isNow = (c: SearchConfig) => isIdentity(c.order) && c.picks.every((p, i) => isCurrentPick(p, inputs.picks[i], currentSpdTotal(base[i].main!, inputs.picks[i].crys)))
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
    lastRun.value = { search: !!opts.search, seeds: seedList, total: entries.length }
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
        const r = await p.run(configSlots(base, e.config, supports), todo)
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
    const byName = new Map(members.value.map((m, i) => [m.name, i]))
    const toNow = x.members.map(m => byName.get(m.name))
    if (toNow.some(i => i === undefined)) {
        toast.warning('The team changed since this run: these configs no longer fit the options', { position: toast.POSITION.TOP_RIGHT, icon: false })
        return
    }
    const rows = results.value.filter(r => selected.value.has(r.index))
    for (const r of rows) {
        r.config.picks.forEach((p, mi) => {
            const m = members.value[toNow[mi]!]
            if (!m.portraits.includes(p.portrait)) m.portraits.push(p.portrait)
            if (!m.supports.includes(p.support)) m.supports.push(p.support)
            for (const id of p.crys) if (!m.crys.includes(id)) m.crys.push(id)
            if (p.spd !== undefined) {
                if (!m.spd.on) m.spd = { on: true, min: p.spd, max: p.spd }
                else m.spd = { on: true, min: Math.min(m.spd.min, p.spd), max: Math.max(m.spd.max, p.spd) }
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
    return results.value.find(x => x.config.order.every((mi, pos) => live.value.get(r.members[mi].name)?.pos === pos)
        && x.config.picks.every((p, mi) => { const n = live.value.get(r.members[mi].name); return !!n && isCurrentPick(p, n.pick, n.spd) }))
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
        const p = r.config.picks[mi], main = x.slots[mi].main!, m = x.members[mi]
        const n = live.value.get(main.name), now = n?.pick ?? x.picks[mi]
        const supportId = p.support ? (p.support === x.slots[mi].support?.name ? x.slots[mi].support!.id : charByName.value.get(p.support)?.id) : undefined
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
    emit('apply', configSlots(x.slots, r.config, new Map(props.characters.map(c => [c.name, c]))))
}

// first state: this team's saved search, else the options from the team now; then keep it saved
if (!restore()) reset()
watch([members, orders], save, { deep: true })
watch([results, ran, lastRun], save)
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
    align-items: center;
    display: flex;
    gap: 0.5rem;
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

.cfg-supp-picker {
    padding-top: 1.6rem;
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
    height: 4px;
    position: absolute;
    top: 3px;
    transform: translateX(-50%);
    width: 4px;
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
