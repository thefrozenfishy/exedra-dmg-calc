<template>
    <div v-if="groups.length" class="enemy-buffs">
        <div class="eb-head">
            <button type="button" class="eb-toggle" :aria-expanded="!collapsed" :title="collapsed ? 'Show the enemy buffs' : 'Hide the enemy buffs'"
                @click="collapsed = !collapsed">
                <span class="eb-chevron" :class="{ closed: collapsed }">▾</span>
                <h3 class="eb-title">Enemy buffs</h3>
            </button>
            <span class="eb-count">{{ changedCount ? `${changedCount} changed` : s.buffsOffByDefault ? 'all off (Score Attack)' : 'as in the game' }}</span>
            <button v-if="changedCount" type="button" class="link-btn" @click="s.resetBuffs()">Reset to the defaults</button>
        </div>
        <template v-if="!collapsed">
        <p class="eb-hint">
            The buffs each enemy gives itself. <b>Max Damage</b> counts the ones it has from the start; the ones it gains
            during the fight (like stacks each time it's hit) are at 0 unless you give it start
            stacks<template v-if="battles">, and the <b>battle simulator</b> plays them as they come</template>.
            <template v-if="s.buffsOffByDefault">On a Score Attack stage they start off (the max damage is set with
            the enemies' buffs gone); click one to turn it on.</template>
            <template v-else>Click one to turn it off<template v-if="battles"> (in the battle it never lands)</template>.</template>
            Shared with the {{ battles ? 'Highest Dmg Calc' : 'PvE Simulator' }} for the same enemy.
        </p>
        <div class="eb-grid" :class="{ single: groups.length === 1 }">
            <div v-for="g in groups" :key="g.id" class="eb-col" :class="[`pos-${g.position}`, { dead: !g.alive }]">
                <div class="eb-col-head">
                    <img class="eb-thumb" :src="enemyImage(g.enemyMstId)" :alt="g.name" @error="hideImg" />
                    <span class="eb-enemy" :title="g.name">{{ g.name }}</span>
                </div>
                <div class="eb-cards">
                <div v-for="c in g.cards" :key="c.key" class="eb-card" :class="{ off: !isOn(g, c) }"
                    :title="`${c.type}\nClick to turn ${isOn(g, c) ? 'off' : 'on'}`"
                    @click="setOn(g, c, !isOn(g, c))">
                    <div class="eb-effect">
                        <span class="eb-name">{{ effectName(c.type) }}</span>
                        <span v-if="valueText(c)" class="eb-value">{{ valueText(c) }}</span>
                    </div>
                    <div class="eb-desc">
                        <template v-if="c.tokens && g.tokens">One per stack (its tokens), up to {{ g.tokens.max }}<template v-if="tokenValue(g, c)">; at {{ tokens(g) }}: <b>{{ tokenValue(g, c) }}</b></template>. </template>
                        <template v-else-if="c.tiers.length > 1">{{ c.tiers.length }} stacks, each active only while its own condition holds. </template>
                        <template v-else-if="c.lead.accum">Per stack, up to {{ c.lead.maxStacks }}. </template>
                        <template v-if="c.lead.turn > 0">{{ c.lead.turn }} turn{{ c.lead.turn > 1 ? 's' : '' }}. </template>
                        {{ c.lead.atEntry ? 'Has it from the start' : c.lead.passive ? `Gains it at ${c.lead.trigger}${c.lead.triggerConditional ? ' when its conditions are met' : ''}` : 'Gains it when it uses the skill' }}<template v-if="c.lead.conditional && c.tiers.length === 1">, active only while its condition holds</template>.
                    </div>
                    <div class="eb-meta">
                        <span class="eb-tag" :title="c.lead.sourceDesc">{{ c.lead.passive ? 'Passive' : 'Skill' }}: {{ c.lead.source }}</span>
                        <span class="eb-tag" :class="c.lead.removable ? 'removable' : 'fixed'"
                            :title="c.lead.removable ? 'Given by a skill: buff removal takes it off' : c.lead.passive ? 'Given by a passive: buff removal can\'t take it off' : 'Not a buff that buff removal can take off'">
                            {{ c.lead.removable ? 'Removable' : 'Not removable' }}</span>
                    </div>
                    <div class="eb-foot">
                        <label v-if="c.tokens && g.tokens && isOn(g, c)" class="eb-stacks" @click.stop
                            :title="`Stacks (tokens) it has when the fight starts (0-${g.tokens.max}; the game starts it at ${g.tokens.init}). Shared by all its token buffs; in the battle they then go up and down as the game plays them.`">
                            Start stacks
                            <input class="num" type="number" min="0" :max="g.tokens.max" :value="tokens(g)"
                                @change="setTokens(g, ($event.target as HTMLInputElement).value)" />
                            / {{ g.tokens.max }}
                        </label>
                        <label v-else-if="!c.lead.atEntry && isOn(g, c) && c.tiers.length > 1" class="eb-stacks" @click.stop
                            :title="`The stack it already has when the fight starts (0 = none, 1-${c.tiers.length})`">
                            Start stack
                            <input class="num" type="number" min="0" :max="c.tiers.length" :value="startTier(g, c)"
                                @change="setStartTier(g, c, ($event.target as HTMLInputElement).value)" />
                            / {{ c.tiers.length }}
                        </label>
                        <label v-else-if="!c.lead.atEntry && isOn(g, c) && c.lead.accum" class="eb-stacks" @click.stop
                            :title="`Stacks it already has when the fight starts (0-${c.lead.maxStacks})`">
                            Start stacks
                            <input class="num" type="number" min="0" :max="c.lead.maxStacks" :value="setting(g, c.lead).stacks"
                                @change="setStacks(g, c.lead, ($event.target as HTMLInputElement).value)" />
                            / {{ c.lead.maxStacks }}
                        </label>
                        <label v-else-if="!c.lead.atEntry && isOn(g, c)" class="eb-stacks" @click.stop
                            title="It already has this buff when the fight starts">
                            <input type="checkbox" :checked="setting(g, c.lead).stacks > 0"
                                @change="s.setBuff(g.id, c.lead.key, { stacks: ($event.target as HTMLInputElement).checked ? 1 : 0 })" />
                            Active at start
                        </label>
                        <span class="eb-switch">{{ isOn(g, c) ? 'On' : 'Off' }}</span>
                    </div>
                </div>
                </div>
            </div>
        </div>
        </template>
    </div>
</template>

<script setup lang="ts">
// The enemies' own buffs (battle/EngineEnemyBuffs) on the PvE Simulator and the Highest Dmg Calc, under the enemy
// cards: one column per enemy (in its position's column, like the enemy cards), one card per buff in the style of the
// Buffs & Debuffs cards. Click = on / off; start stacks (composables/useStageEnemies enemyBuffs, shared by both pages).
// Display only: the game gives some enemies one passive row per level of a condition (DMG taken down at 1, 2 ... 30
// tokens: 30 separate states, each with its own active condition). Those rows (same passive / skill, same effect, not
// accum) share one card shown as stacks; its on / off and start stack write the per-row settings the battle reads.
import { computed, type UnwrapNestedRefs } from 'vue'
import type { StageEnemies } from '../composables/useStageEnemies'
import { enemyName } from '../models/PvE'
import { effectName, effectValue } from '../utils/effectText'
import { enemyTokens, isTokenTier, tokenTierActive, TOKENS_KEY, type EnemySelfBuff } from '../battle/EngineEnemyBuffs'
import { useSetting } from '../store/settingsStore'

const props = defineProps<{ s: UnwrapNestedRefs<StageEnemies>, battles?: boolean }>()
// expanded by default; the user's collapse / expand is kept (both pages)
const collapsed = useSetting<boolean>('enemyBuffsCollapsed', false)

// one column per distinct enemy on the field (the same appearance twice shares its settings), at its first position
const groups = computed(() => {
    const seen = new Set<number>()
    const out: Group[] = []
    props.s.wave.forEach((a, i) => {
        const id = a.questEnemyAppearanceMstId
        if (seen.has(id)) return
        seen.add(id)
        const buffs = props.s.buffsOf(i)
        if (!buffs.length) return
        out.push({
            id, enemyMstId: a.enemyMstId, name: enemyName(a), position: props.s.enemyInfo[i]?.position,
            alive: props.s.wave.some((x, j) => x.questEnemyAppearanceMstId === id && props.s.alive[j]), cards: cardsOf(buffs),
            tokens: enemyTokens(a),
        })
    })
    return out
})
// tokens: every tier is gated by the enemy's tokens only (EngineEnemyBuffs.isTokenTier): its stacks are those tokens
interface BuffCard { key: string, type: string, lead: EnemySelfBuff, tiers: EnemySelfBuff[], tokens: boolean }
interface Group { id: number, enemyMstId: number, name: string, position?: number, alive: boolean, cards: BuffCard[], tokens?: { init: number, max: number } }
/** One card per buff, except the per-condition tiers of one passive / skill row set, which share a card (in game order). */
function cardsOf(buffs: EnemySelfBuff[]): BuffCard[] {
    const cards: BuffCard[] = []
    const byKey = new Map<string, BuffCard>()
    for (const b of buffs) {
        const k = b.accum ? '' : `${b.passive ? 'p' : 's'}|${b.source}|${b.type}|${b.atEntry}|${b.removable}|${b.turn}|${isTokenTier(b)}`
        const hit = k ? byKey.get(k) : undefined
        if (hit) { hit.tiers.push(b); continue }
        const card: BuffCard = { key: b.key, type: b.type, lead: b, tiers: [b], tokens: false }
        if (k) byKey.set(k, card)
        cards.push(card)
    }
    for (const c of cards) c.tokens = c.tiers.length > 1 && c.tiers.every(isTokenTier)
    return cards
}
const setting = (g: { id: number }, b: EnemySelfBuff) => props.s.buffSetting(g.id, b.key)
const isOn = (g: { id: number }, c: BuffCard) => c.tiers.some(b => setting(g, b).on)
const setOn = (g: { id: number }, c: BuffCard, on: boolean) => { for (const b of c.tiers) props.s.setBuff(g.id, b.key, { on }) }
const startTier = (g: { id: number }, c: BuffCard) => c.tiers.findIndex(b => setting(g, b).stacks > 0) + 1
function setStartTier(g: { id: number }, c: BuffCard, raw: string) {
    const n = Math.max(0, Math.min(c.tiers.length, Math.trunc(Number(raw) || 0)))
    c.tiers.forEach((b, i) => props.s.setBuff(g.id, b.key, { stacks: i === n - 1 ? 1 : 0 }))
}
/** The enemy's start tokens: the setting, else its CHARGE's value1 (as the game starts it). */
const tokens = (g: Group) => props.s.buffSetting(g.id, TOKENS_KEY).tokens ?? g.tokens?.init ?? 0
function setTokens(g: Group, raw: string) {
    if (!g.tokens) return
    const n = Math.max(0, Math.min(g.tokens.max, Math.trunc(Number(raw) || 0)))
    props.s.setBuff(g.id, TOKENS_KEY, { tokens: n === g.tokens.init ? undefined : n })
}
/** The value of the tiers active at the start tokens ("" when none is). */
function tokenValue(g: Group, c: BuffCard): string {
    const n = tokens(g)
    return c.tiers.filter(b => tokenTierActive(b, n)).map(b => effectValue(b.detail)).filter(Boolean).join(' + ')
}
/** Changed cards (a tiered card counts once) and changed start tokens. */
const changedCount = computed(() => groups.value.reduce((n, g) => n + g.cards.filter(c => c.tiers.some(b => {
    const x = setting(g, b)
    return x.on === props.s.buffsOffByDefault || x.stacks > 0
})).length + (props.s.buffSetting(g.id, TOKENS_KEY).tokens !== undefined ? 1 : 0), 0))
/** One stack: its value; tiers: the lowest to the highest ("2% to 60%"). */
function valueText(c: BuffCard): string | null {
    if (c.tiers.length === 1) return effectValue(c.lead.detail)
    const sorted = c.tiers.filter(b => b.value1).sort((x, y) => x.value1 - y.value1)
    if (!sorted.length) return null
    const lo = effectValue(sorted[0].detail), hi = effectValue(sorted[sorted.length - 1].detail)
    return lo === hi ? lo : `${lo} to ${hi}`
}
function setStacks(g: { id: number }, b: EnemySelfBuff, raw: string) {
    const n = Math.max(0, Math.min(b.maxStacks, Math.trunc(Number(raw) || 0)))
    props.s.setBuff(g.id, b.key, { stacks: n })
}
const hideImg = (ev: Event) => { (ev.target as HTMLImageElement).style.visibility = 'hidden' }
const enemyImage = (enemyMstId: number) => `/exedra-dmg-calc/enemy/${enemyMstId}_thumbnail.png`
</script>

<style scoped>
.enemy-buffs {
    container-type: inline-size;
    width: 100%;
    margin-top: 1.25rem;
}

.eb-head {
    display: flex;
    justify-content: center;
    align-items: baseline;
    flex-wrap: wrap;
    gap: 0.4rem 0.75rem;
}

.eb-toggle {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    background: none;
    border: none;
    padding: 0;
    font: inherit;
    color: inherit;
    cursor: pointer;
}

.eb-chevron {
    color: var(--accent-soft);
    font-size: 0.9rem;
    transition: transform 0.15s;
}

.eb-chevron.closed {
    transform: rotate(-90deg);
}

.eb-title {
    margin: 0;
    font-size: 1rem;
    color: var(--accent-soft);
}

.eb-count {
    font-size: 0.8rem;
    color: var(--muted);
}

.link-btn {
    background: none;
    border: none;
    padding: 0;
    font: inherit;
    font-size: 0.8rem;
    color: var(--accent);
    cursor: pointer;
    text-decoration: underline;
}

.eb-hint {
    color: var(--muted);
    font-size: 0.8rem;
    line-height: 1.45;
    text-align: center;
    max-width: 820px;
    margin: 0.35rem auto 0.75rem;
}

/* same columns as the enemy cards (EnemyCards): at most 5, each enemy above its position while 5 fit */
.eb-grid {
    display: grid;
    gap: 1rem 2rem;
    grid-template-columns: repeat(auto-fill, minmax(max(170px, calc((100% - 4 * 2rem) / 5)), 1fr));
    align-items: start;
}

@container (min-width: 978px) {
    .eb-col.pos-1 { grid-column: 1; }
    .eb-col.pos-2 { grid-column: 2; }
    .eb-col.pos-3 { grid-column: 3; }
    .eb-col.pos-4 { grid-column: 4; }
    .eb-col.pos-5 { grid-column: 5; }
}

/* one enemy: the full width, its cards side by side */
.eb-grid.single {
    grid-template-columns: 1fr;
}

.eb-grid.single .eb-col {
    grid-column: 1 / -1;
}

.eb-cards {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
}

.eb-grid.single .eb-cards {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
    align-items: stretch;
}

.eb-col {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    min-width: 0;
}

.eb-col.dead {
    opacity: 0.45;
    filter: grayscale(1);
}

.eb-col-head {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    min-width: 0;
}

.eb-thumb {
    width: 26px;
    height: 26px;
    border-radius: 50%;
    object-fit: cover;
    flex-shrink: 0;
    background: rgba(0, 0, 0, 0.25);
}

.eb-enemy {
    font-size: 0.85rem;
    font-weight: 600;
    color: var(--text-light, var(--text));
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

/* the Buffs & Debuffs card (PvESimulatorPage .fx-card), in the enemy's colour */
.eb-card {
    --fx: #ffb74d;
    --fx-bg: rgba(200, 120, 20, 0.14);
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

.eb-card:hover {
    filter: brightness(1.15);
}

.eb-card.off {
    --fx: rgba(255, 255, 255, 0.2);
    --fx-bg: rgba(255, 255, 255, 0.02);
    opacity: 0.6;
}

.eb-card.off .eb-name,
.eb-card.off .eb-value {
    text-decoration: line-through;
}

.eb-effect {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 0.5rem;
}

.eb-name {
    font-weight: 600;
    color: var(--fx);
}

.eb-value {
    font-weight: 700;
    color: var(--fx);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
}

.eb-desc {
    font-size: 0.74rem;
    color: var(--muted);
    line-height: 1.35;
}

.eb-meta {
    display: flex;
    gap: 0.3rem;
    flex-wrap: wrap;
}

.eb-tag {
    font-size: 0.66rem;
    border: 1px solid var(--border);
    border-radius: 999px;
    padding: 0 0.45rem;
    color: var(--muted);
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.eb-tag.removable {
    color: var(--success);
    border-color: var(--success);
}

.eb-tag.fixed {
    color: var(--danger);
    border-color: var(--danger);
}

.eb-foot {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.3rem 0.6rem;
}

.eb-switch {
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

.eb-stacks {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
    font-size: 0.72rem;
    color: var(--muted);
    cursor: default;
}

.num {
    width: 3.6em;
    padding: 0.1rem 0.3rem;
    border-radius: 6px;
    border: 1px solid var(--border);
    background: rgba(255, 255, 255, 0.05);
    color: var(--text);
    font: inherit;
    font-size: 0.75rem;
}
</style>
