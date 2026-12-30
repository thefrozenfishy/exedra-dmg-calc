<template>
    <div class="setup-page">
        <h1 class="page-title">{{ view === "bars" ? "Bars" : view === "sheet" ? "Sheet" : "Kioku Grid" }}</h1>

        <section v-if="view === 'bars'" class="filters card">
            <label class="filter-chip" :class="{ active: hideBarsExplanation }"
                title="Hides the explanation text of every chart below">
                <input type="checkbox" v-model="hideBarsExplanation" /> Hide explanation
            </label>
        </section>

        <section v-if="view === 'grid'" class="toolbar card">
            <div class="toolbar-left">
                <ImageActionsToolbar target=".grid-scroll" filename="grid.png" :export-options="exportOpts"
                    :share-options="shareOptionsForGrid" />
            </div>
        </section>

        <section v-if="view === 'sheet'" class="toolbar card">
            <div class="toolbar-left">
                <!-- the sheet draws its own image (KiokuSheet renderImage, utils/sheetCanvas) -->
                <ImageActionsToolbar target=".sheet-scroll" filename="sheet.png" :canvas="() => sheetRef?.renderImage()"
                    :share-options="shareOptionsForSheet" />
            </div>
        </section>

        <section class="filters card">
            <span class="filters-heading">Roster</span>
            <label class="filter-chip" :class="{ active: show5stars }">
                <input type="checkbox" v-model="show5stars" /> ★★★★★
            </label>
            <label class="filter-chip" :class="{ active: show4stars }">
                <input type="checkbox" v-model="show4stars" /> ★★★★
            </label>
            <label class="filter-chip" :class="{ active: show3stars }">
                <input type="checkbox" v-model="show3stars" /> ★★★
            </label>
            <label class="filter-chip" :class="{ active: showUnowned }">
                <input type="checkbox" v-model="showUnowned" /> Unowned
            </label>
            <label class="filter-chip" :class="{ active: showLimiteds }">
                <input type="checkbox" v-model="showLimiteds" /> Limiteds
            </label>
            <label class="filter-chip" :class="{ active: showStandards }">
                <input type="checkbox" v-model="showStandards" /> Standards
            </label>
        </section>

        <section class="filters card">
            <span class="filters-heading">Display</span>
            <label class="filter-chip" :class="{ active: splitAttackerRange }">
                <input type="checkbox" v-model="splitAttackerRange" /> Split Attacker ranges
            </label>
            <label class="filter-chip" :class="{ active: splitBreakerRange }">
                <input type="checkbox" v-model="splitBreakerRange" /> Split Breaker ranges
            </label>
            <label class="filter-chip" :class="{ active: splitDebufferRange }">
                <input type="checkbox" v-model="splitDebufferRange" /> Split Debuffer ranges
            </label>
            <label class="filter-chip" :class="{ active: displayArchetypes }">
                <input type="checkbox" v-model="displayArchetypes" /> Display Archetypes
            </label>
        </section>

        <section v-if="view === 'grid'" class="card axis-row">
            <span class="filters-heading">Axes</span>
            <label class="field">
                <span class="field-label">Rows</span>
                <select :value="yAxisKey" class="axis-select" @change="onYChange">
                    <option v-for="opt in axisOptions" :key="opt.key" :value="opt.key">
                        {{ opt.label }} {{ opt.key === xAxisKey ? "🗘" : "" }}
                    </option>
                </select>
            </label>
            <label class="field">
                <span class="field-label">Columns</span>
                <select :value="xAxisKey" class="axis-select" @change="onXChange">
                    <option v-for="opt in axisOptions" :key="opt.key" :value="opt.key">
                        {{ opt.label }} {{ opt.key === yAxisKey ? "🗘" : "" }}
                    </option>
                </select>
            </label>
        </section>

        <div class="options-bar">
            <div class="options-row">
                <button v-for="el in allElementValues" :key="el" class="chip"
                    :class="hiddenElements.includes(el) ? 'chip--hidden' : 'chip--visible'"
                    @click="toggleElement(el as KiokuElement)"
                    :title="hiddenElements.includes(el) ? `Show ${el}` : `Hide ${el}`">
                    <img :src="`/exedra-dmg-calc/elements/${el}.png`" :alt="el" />
                </button>
            </div>
            <div class="options-row">
                <button v-for="vRole in allVirtualRoleValues" :key="vRole" class="chip"
                    :class="hiddenVirtualRoles.includes(vRole) ? 'chip--hidden' : 'chip--visible'"
                    @click="toggleVirtualRole(vRole)"
                    :title="hiddenVirtualRoles.includes(vRole) ? `Show ${virtualRoleLabel(vRole)}` : `Hide ${virtualRoleLabel(vRole)}`">
                    <div class="role-chip-inner">
                        <img :src="`/exedra-dmg-calc/roles/${virtualRoleBase(vRole)}.png`" :alt="vRole" />
                        <span v-if="isVirtualSplitRole(vRole)" class="role-chip-label">{{ virtualRoleRangeTag(vRole)
                        }}</span>
                    </div>
                </button>
                <button class="chip chip-all" :class="allVirtualRolesVisible ? 'chip--visible' : 'chip--hidden'"
                    @click="toggleAllVirtualRoles" title="Enable/Disable all roles">
                    <span class="chip-all-label">All</span>
                </button>
            </div>
            <div class="options-row" v-if="displayArchetypes && archetypeRules.length">
                <button v-for="rule in archetypeRules" :key="rule.id" class="chip"
                    :class="hiddenArchetypes.includes(rule.id) ? 'chip--hidden' : 'chip--visible'"
                    @click="toggleArchetype(rule.id)"
                    :title="hiddenArchetypes.includes(rule.id) ? `Show ${rule.label}` : `Hide ${rule.label}`">
                    <img :src="`/exedra-dmg-calc/archetypes/${rule.id}.png`" :alt="rule.label" />
                </button>
                <button class="chip archetype-none-chip"
                    :class="hiddenArchetypes.includes(NONE_ARCHETYPE_ID) ? 'chip--hidden' : 'chip--visible'"
                    @click="toggleArchetype(NONE_ARCHETYPE_ID)"
                    :title="hiddenArchetypes.includes(NONE_ARCHETYPE_ID) ? 'Show characters with no archetype' : 'Hide characters with no archetype'">
                    <img :src="`/exedra-dmg-calc/archetypes/none.png`" alt="None" />
                </button>
                <button class="chip chip-all" :class="allArchetypesVisible ? 'chip--visible' : 'chip--hidden'"
                    @click="toggleAllArchetypes" title="Enable/Disable all archetypes">
                    <span class="chip-all-label">All</span>
                </button>
            </div>
        </div>
        <div v-if="view === 'sheet'" class="sheet-host"
            :style="{ width: `${viewportWidth}px`, marginLeft: `calc(50% - ${viewportWidth / 2}px)` }">
            <KiokuSheet ref="sheetRef" :characters="sheetCharacters" />
        </div>

        <div v-if="view === 'grid'" class="grid-scroll"
            :style="{ width: `${viewportWidth}px`, marginLeft: `calc(50% - ${viewportWidth / 2}px)` }">
            <table class="er-grid">
                <thead>
                    <tr>
                        <th class="corner-cell"></th>
                        <th v-for="xVal in visibleXValues" :key="xVal" class="header-cell element-header">
                            <img v-if="xAxisKey === 'element'" :src="`/exedra-dmg-calc/elements/${xVal}.png`"
                                :alt="xVal" :title="`Hide ${xVal}`" class="header-icon header-icon-btn"
                                @click="toggleElement(xVal as KiokuElement)" />
                            <template v-else-if="xAxisKey === 'role'">
                                <div class="role-header-inner" @click="toggleVirtualRole(xVal)"
                                    :title="`Hide ${virtualRoleLabel(xVal)}`">
                                    <img :src="`/exedra-dmg-calc/roles/${virtualRoleBase(xVal)}.png`" :alt="xVal"
                                        class="header-icon header-icon-btn" />
                                    <span v-if="isVirtualSplitRole(xVal)" class="role-header-label">{{
                                        virtualRoleRangeTag(xVal) }}</span>
                                </div>
                            </template>
                            <span v-else class="ascension-header-label">{{ xVal === "-1" ? "Not Owned" : `A${xVal}`
                                }}</span>
                        </th>
                    </tr>
                </thead>
                <tbody>
                    <tr v-for="yVal in visibleYValues" :key="yVal">
                        <td class="header-cell role-header">
                            <img v-if="yAxisKey === 'element'" :src="`/exedra-dmg-calc/elements/${yVal}.png`"
                                :alt="yVal" :title="`Hide ${yVal}`" class="header-icon header-icon-btn"
                                @click="toggleElement(yVal as KiokuElement)" />
                            <template v-else-if="yAxisKey === 'role'">
                                <div class="role-header-inner" @click="toggleVirtualRole(yVal)"
                                    :title="`Hide ${virtualRoleLabel(yVal)}`">
                                    <img :src="`/exedra-dmg-calc/roles/${virtualRoleBase(yVal)}.png`" :alt="yVal"
                                        class="header-icon header-icon-btn" />
                                    <span v-if="isVirtualSplitRole(yVal)" class="role-header-label">{{
                                        virtualRoleRangeTag(yVal) }}</span>
                                </div>
                            </template>
                            <span v-else class="ascension-header-label">{{ yVal === "-1" ? "Not Owned" : `A${yVal}`
                                }}</span>
                        </td>
                        <td v-for="xVal in visibleXValues" :key="xVal" class="grid-cell">
                            <template v-for="r in [5, 4, 3]" :key="r">
                                <div v-if="shouldShow(r)" class="rarity-band" :class="`rarity-${r}`"
                                    :style="{ '--band-rows': bandRows(yVal, r), '--band-cols': bandCols(xVal) }">
                                    <div v-for="ch in getChars(xVal, yVal, r)" :key="ch.id" class="char-thumb">
                                        <div class="character-img-wrapper">
                                            <div class="avatar-slot">
                                                <a :href="`https://exedra.wiki/wiki/${ch.name}`" target="_blank">
                                                    <img :src="`/exedra-dmg-calc/kioku_images/${ch.id}_thumbnail.png`"
                                                        :alt="ch.name" :title="ch._title" class="char-img"
                                                        :class="ch._borderClass" />
                                                </a>
                                                <div class="axis-info-badge level-badge"
                                                    :class="ascTierClass(ch.ascension, ch.role)"
                                                    v-if="infoAxisKey === 'ascension'">
                                                    {{ ch.ascension === -1 ? "X" : `A${ch.ascension}` }}
                                                </div>
                                                <div class="axis-info-badge level-badge info-badge-img"
                                                    v-else-if="infoAxisKey === 'element'">
                                                    <img :src="`/exedra-dmg-calc/elements/${ch.element}.png`"
                                                        :alt="ch.element" class="info-badge-icon" />
                                                </div>
                                                <div class="axis-info-badge level-badge"
                                                    v-else-if="infoAxisKey === 'role' && shouldShowRangeBadge(ch)">
                                                    <div class="role-badge-inner">
                                                        <img :src="`/exedra-dmg-calc/roles/${ch.role}.png`"
                                                            :alt="ch.role" class="info-badge-icon" />
                                                        <span class="role-badge-tag">{{ rangeTag(ch.range, ch.role)[0]
                                                            }}</span>
                                                    </div>
                                                </div>
                                                <div class="axis-info-badge level-badge info-badge-img"
                                                    v-else-if="infoAxisKey === 'role'">
                                                    <img :src="`/exedra-dmg-calc/roles/${ch.role}.png`" :alt="ch.role"
                                                        class="info-badge-icon" />
                                                </div>
                                            </div>
                                            <div v-if="displayArchetypes && ch._archetypes.length"
                                                class="archetype-icons">
                                                <img v-for="arche in ch._archetypes" :key="arche.id"
                                                    :src="`/exedra-dmg-calc/archetypes/${arche.id}.png`"
                                                    :alt="arche.label" :title="arche.label" class="archetype-icon" />
                                            </div>

                                        </div>
                                    </div>
                                </div>
                            </template>
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>

        <section v-for="bc in (showBenchCharts ? benchCharts : [])" :key="bc.sectionClass" class="card gain-section" :class="bc.sectionClass">
            <div class="chart-export-toolbar">
                <ImageActionsToolbar :target="`.${bc.sectionClass}`" :filename="bc.filename"
                    :export-options="() => chartExportOpts(`.${bc.sectionClass}`)"
                    :share-options="shareOptionsForBenchChart(bc.title)" :disabled="!bc.chart.bars.length" />
            </div>
            <div class="gain-header filters-heading">{{ bc.title }}</div>
            <template v-if="!hideBarsExplanation">
                <p v-for="line in bc.desc" :key="line" class="gain-desc">{{ line }}</p>
            </template>

            <div class="gain-bar-options">
                <div class="fight-mode-row">
                    <span class="fight-mode-label">Display</span>
                    <div class="fight-mode-toggle" :style="{ '--count': bc.metrics.length }" role="radiogroup" aria-label="Damage metric">
                        <div class="fight-mode-highlight"
                            :style="{ transform: `translateX(${bc.metricIndex * 100}%)` }">
                        </div>
                        <button v-for="(opt, i) in bc.metrics" :key="opt.label" type="button"
                            class="fight-mode-option" :class="{ active: bc.metricIndex === i }"
                            :title="opt.title" @click="opt.select()">
                            {{ opt.label }}
                        </button>
                    </div>
                </div>

                <div v-if="bc.battleLength" class="fight-mode-row">
                    <span class="fight-mode-label">Simulation depth</span>
                    <div class="fight-mode-toggle" style="--count: 3" role="radiogroup" aria-label="Battle length">
                        <div class="fight-mode-highlight"
                            :style="{ transform: `translateX(${benchSpeedIndex * 100}%)` }"></div>
                        <button v-for="opt in benchSpeedOptions" :key="opt.value" type="button"
                            class="fight-mode-option" :class="{ active: benchSpeed === opt.value }" :title="opt.title"
                            @click="benchSpeed = opt.value">
                            {{ opt.label }}
                        </button>
                    </div>
                </div>

                <div v-if="bc.kind === 'break'" class="fight-mode-row">
                    <span class="fight-mode-label">Break per</span>
                    <div class="fight-mode-toggle" style="--count: 2" role="radiogroup" aria-label="Break per">
                        <div class="fight-mode-highlight"
                            :style="{ transform: `translateX(${benchBreakPerSp ? 100 : 0}%)` }"></div>
                        <button v-for="opt in breakPerOptions" :key="opt.label" type="button" class="fight-mode-option"
                            :class="{ active: benchBreakPerSp === opt.value }" :title="opt.title"
                            @click="benchBreakPerSp = opt.value">
                            {{ opt.label }}
                        </button>
                    </div>
                </div>

                <div v-if="bc.fightType" class="fight-mode-row">
                    <span class="fight-mode-label">Fight type</span>
                    <div class="fight-mode-toggle" role="radiogroup" aria-label="Fight type">
                        <div class="fight-mode-highlight"
                            :style="{ transform: `translateX(${fightModeIndex * 100}%)` }"></div>
                        <button v-for="opt in fightModeOptions" :key="opt.value" type="button" class="fight-mode-option"
                            :class="{ active: fightMode === opt.value }" :title="opt.title"
                            @click="fightMode = opt.value">
                            {{ opt.label }}
                        </button>
                    </div>
                </div>
                <div class="fight-mode-row">
                    <span class="fight-mode-label">Simulate using</span>
                    <div class="fight-mode-toggle" style="--count: 3" role="radiogroup" aria-label="Simulate using">
                        <div class="fight-mode-highlight"
                            :style="{ transform: `translateX(${levelsModeIndex * 100}%)` }"></div>
                        <button v-for="opt in levelsModeOptions" :key="opt.label" type="button"
                            class="fight-mode-option" :class="{ active: levelsMode === opt.value }"
                            :title="opt.title" @click="levelsMode = opt.value">
                            {{ opt.label }}
                        </button>
                    </div>
                </div>
                <div v-if="levelsMode === 'multi'" class="fight-mode-row" role="group" aria-label="Ascensions">
                    <span class="fight-mode-label">Ascensions</span>
                    <button v-for="a in ALL_ASCENSIONS" :key="a" type="button" class="filter-chip"
                        :class="{ active: multiAscensions.includes(a) }" :aria-pressed="multiAscensions.includes(a)"
                        :title="multiAscensions.includes(a) && multiAscensions.length === 1 ? 'At least one ascension stays selected' : `Show A${a}`"
                        @click="toggleMultiAscension(a)">A{{ a }}</button>
                </div>
                <button type="button" class="filter-chip" :disabled="bc.running"
                    title="Most results come precalculated with the site; anything missing is simulated here and saved in this browser. Recalculate simulates this whole chart again in your browser."
                    @click="runBench(bc.kind, { fresh: true })">Recalculate</button>
            </div>
            <p v-if="bc.chart.error" class="gain-empty">{{ bc.chart.error }}</p>
            <p v-else-if="!bc.chart.bars.length" class="gain-empty">
                {{ bc.status || "No characters to show with the current filters." }}</p>
            <template v-else>
                <p v-if="bc.status" class="gain-desc">{{ bc.status }}</p>
                <div class="gain-legend">
                    <span v-for="role in bc.chart.roles" :key="role" class="gain-legend-item">
                        <span class="gain-legend-swatch" :style="{ background: roleColor(role) }"></span>{{
                            virtualRoleLabel(role) }}
                    </span>
                    <span v-if="bc.chart.hasVariants" class="gain-legend-item"
                        title="The same character tested as what the icons under its bar show (see the text above)">
                        <span class="gain-legend-swatch striped"></span>Extra bar (icons below it)
                    </span>
                </div>
                <div class="gain-scroll">
                    <div class="gain-chart">
                        <div v-for="bar in bc.chart.bars" :key="bar.id" class="gain-col bench-col"
                            :class="{ variant: bar.variant, active: activeBarTip?.id === bar.id, negative: bar.gain < 0 }"
                            :title="activeBarTip?.id === bar.id ? undefined : bar.title"
                            @click.stop="toggleBarTip(bar, $event)">
                            <div class="gain-track">
                                <div class="gain-zero" :style="{ bottom: `${bc.chart.zeroPct}%` }"></div>
                                <div class="gain-bar-wrap" :style="bar.style">
                                    <div class="gain-bar" :style="{ backgroundColor: roleColor(bar.vRole) }">
                                    </div>
                                    <span class="gain-value">{{ bar.label }}</span>
                                </div>
                            </div>
                            <div class="gain-name" :title="bar.name">
                                <span class="gain-char-icon-wrap">
                                    <img class="gain-char-icon" :class="bar._borderClass"
                                        :src="`/exedra-dmg-calc/kioku_images/${bar.charId}_thumbnail.png`"
                                        :alt="bar.name" />
                                    <span v-if="bar.ascension !== undefined" class="gain-asc-badge"
                                        :class="ascBadgeClass(bar.ascension, virtualRoleBase(bar.vRole))"
                                        :title="`Calculated at A${bar.ascension}`">{{ bar.ascension }}</span>
                                </span>
                                <span v-if="bar.spLabel" class="gain-sp" title="SP the rotation costs per 100 AV">{{ bar.spLabel }}</span>

                                <div v-if="bar.iconTags.length || bar.breakLabel || bar.hpLabel" class="gain-tag-icons">
                                    <template v-for="tag in bar.iconTags" :key="`${tag.kind}:${tag.value}`">
                                        <span v-if="tag.icons && tag.icons.length > 1" class="gain-tag-icon gain-tag-split"
                                            :title="tag.value" role="img" :aria-label="tag.value">
                                            <img v-for="(icon, i) in tag.icons" :key="icon" :src="icon" alt=""
                                                :style="{ clipPath: slantSlice(i, tag.icons.length) }" />
                                            <svg class="gain-tag-split-lines" viewBox="0 0 100 100" preserveAspectRatio="none"
                                                aria-hidden="true">
                                                <line v-for="k in tag.icons.length - 1" :key="k"
                                                    :x1="(k / tag.icons.length) * 100 + SLANT" y1="0"
                                                    :x2="(k / tag.icons.length) * 100 - SLANT" y2="100" />
                                            </svg>
                                        </span>
                                        <img v-else class="gain-tag-icon" :src="tag.icon" :alt="tag.value" :title="tag.value" />
                                    </template>
                                    <span v-if="bar.breakLabel" class="gain-break"
                                        :title="`Enemy max break ${bar.breakLabel}%`">
                                        <img class="gain-break-icon" :src="`/exedra-dmg-calc/archetypes/overbreak.png`" alt="" />
                                        {{ bar.breakLabel }}%</span>
                                    <span v-if="bar.hpLabel" class="gain-break"
                                        :title="`Every ally at ${bar.hpLabel}% HP`">
                                        <svg class="gain-break-icon gain-hp-heart" viewBox="0 0 24 24" aria-hidden="true">
                                            <path d="M12 21s-7.5-4.6-9.6-9.1C.9 8.6 2.9 4.5 6.6 4.5c2.2 0 3.9 1.2 5.4 3.1 1.5-1.9 3.2-3.1 5.4-3.1 3.7 0 5.7 4.1 4.2 7.4C19.5 16.4 12 21 12 21z" />
                                        </svg>
                                        {{ bar.hpLabel }}%</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                <p v-for="note in bc.chart.notes" :key="note" class="gain-desc">{{ note }}</p>
            </template>
        </section>

        <div v-if="activeBarTip" class="gain-tip" :class="{ below: activeBarTip.below }"
            :style="{ left: `${activeBarTip.x}px`, top: `${activeBarTip.y}px` }" @click.stop="closeBarTip">
            {{ activeBarTip.text }}
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch, type ShallowRef } from "vue"
import { useCharacterStore } from "../store/characterStore"
import { Character, KiokuConstants, withMaxLevelsForPlayerLevel } from "../types/KiokuTypes"
import { Ailment, KiokuElement, KiokuObtain, KiokuRole, LuxMagica, obtainBorderClass } from '../types/enums'
import { useSetting } from "../store/settingsStore"
import KiokuSheet from "../components/KiokuSheet.vue"
import { ScoreAttackKioku } from "../models/ScoreAttackKioku"
import { kiokuData } from "../utils/helpers"
import { skillDetails } from "../utils/skillData"
import { PvPKioku } from "../models/PvPKioku"
import { BENCH_HP_PERCENT, exCrysIds, kitHpEffects, kitLimitedEffects, kitLimits, neutralIdentity } from "../models/KitLimits"
import ImageActionsToolbar from "../components/ImageActionsToolbar.vue"
import type { ImageExportOptions } from "../utils/image"
import { useFriendStore } from "../store/friendStore"
import { archetypeRules, archetypesForKit } from "../models/KiokuArchetypes"
import type { LuxBenchJob, LuxBenchMessage } from "../workers/luxBenchWorker"
import type { BenchRow } from "../models/LuxBench"
import { BENCH_CRYS_PICK_AV, BENCH_INFINITE_SP, BENCH_SEEDS, benchCharKey, benchEntryComplete, clearBenchCache, loadBenchCache, loadBenchPrecalc, precalcEntry, saveBenchCache, type BenchCacheEntry, type BenchSetup } from "../utils/luxBenchCache"

const store = useCharacterStore()

type AxisKey = "element" | "role" | "ascension"

const axisOptions: { key: AxisKey; label: string }[] = [
    { key: "element", label: "Element" },
    { key: "role", label: "Role" },
    { key: "ascension", label: "Ascension" },
]

const xAxisKey = useSetting<AxisKey>("gridXAxis", "role")
const yAxisKey = useSetting<AxisKey>("gridYAxis", "ascension")

const infoAxisKey = computed<AxisKey>(() =>
    axisOptions.find(o => o.key !== xAxisKey.value && o.key !== yAxisKey.value)!.key
)

const onXChange = (e: Event) => {
    const newVal = (e.target as HTMLSelectElement).value as AxisKey
    if (newVal === yAxisKey.value) yAxisKey.value = xAxisKey.value
    xAxisKey.value = newVal
}

const onYChange = (e: Event) => {
    const newVal = (e.target as HTMLSelectElement).value as AxisKey
    if (newVal === xAxisKey.value) xAxisKey.value = yAxisKey.value
    yAxisKey.value = newVal
}

const shouldShow = (r: number) => {
    if (r === 5) return show5stars.value
    if (r === 4) return show4stars.value
    if (r === 3) return show3stars.value
    return false
}

const show5stars = useSetting("showGrid5stars", true)
const show4stars = useSetting("showGrid4stars", false)
const show3stars = useSetting("showGrid3stars", false)
const showUnowned = useSetting("showGridUnowned", true)
const showLimiteds = useSetting("showGridLimiteds", true)
const showStandards = useSetting("showGridStandards", true)
const splitAttackerRange = useSetting("splitAttackerRange", true)
const splitBreakerRange = useSetting("splitBreakerRange", true)
const splitDebufferRange = useSetting("splitDebufferRange", true)
const displayArchetypes = useSetting("displayArchetypes", true)
type LevelsMode = "max" | "mine" | "multi"
// gridLevelsMode replaced the boolean gridSimulateMaxLevels (its value is the default, so the old choice is kept)
const legacySimulateMaxLevels = useSetting("gridSimulateMaxLevels", true)
const levelsMode = useSetting<LevelsMode>("gridLevelsMode", legacySimulateMaxLevels.value ? "max" : "mine")
const simulateMaxLevels = computed(() => levelsMode.value === "max")
const levelsModeOptions = [
    { value: "max", label: "All A5", title: "Every Kioku is simulated at A5 with max Kioku, Magic, Heartphial and Special level" },
    { value: "mine", label: "My Kioku", title: "Your own Kioku's ascension is used with max Kioku, Magic, Heartphial and Special level, and unowned Kioku are left out" },
    { value: "multi", label: "Multiple ascensions", title: "Every Kioku is simulated at each selected ascension with max levels: one bar per ascension (equal bars are merged, e.g. A0-2)" },
] as const satisfies readonly { value: LevelsMode, label: string, title: string }[]
const levelsModeIndex = computed(() => Math.max(0, levelsModeOptions.findIndex(o => o.value === levelsMode.value)))
const ALL_ASCENSIONS = [0, 1, 2, 3, 4, 5] as const
const multiAscensions = useSetting<number[]>("gridMultiAscensions", [...ALL_ASCENSIONS])
// at least one stays selected; always a new, sorted array (the setting is replaced, not mutated)
const toggleMultiAscension = (a: number) => {
    const cur = multiAscensions.value
    if (cur.includes(a)) { if (cur.length > 1) multiAscensions.value = cur.filter(x => x !== a) }
    else multiAscensions.value = [...cur, a].sort((x, y) => x - y)
}

const fightModeOptions = [
    { value: "st", label: "ST", title: "One enemy" },
    { value: "prox", label: "Prox", title: "Three enemies: proximity and AoE skills hit all three" },
    { value: "aoe", label: "AoE", title: "Five enemies: proximity skills hit the middle three, AoE skills all five" },
] as const
type FightMode = typeof fightModeOptions[number]["value"]
const fightMode = useSetting<FightMode>("fightMode", "aoe")
const fightModeIndex = computed(() => fightModeOptions.findIndex(opt => opt.value === fightMode.value))

// Beta charts (battle engine): opt-in, because they spin up several workers per chart that each load the game data,
// which crashes the tab on low-memory phones ("Aw, Snap!" on Android Chrome).
// The Kioku Grid, Bars and Sheet pages are this one component (router: /kioku-grid, /kioku-bars and /kioku-sheet, prop
// `view`), so they share every filter (useSetting keys). Only the Bars page shows, and runs, the bench charts.
const props = withDefaults(defineProps<{ view?: "grid" | "bars" | "sheet" }>(), { view: "grid" })
const view = computed(() => props.view)
const showBenchCharts = computed(() => props.view === "bars")
const hideBarsExplanation = useSetting("barsHideExplanation", false)
// Beta charts (battle engine): their own metric toggle, since "average" means something else there.
const benchAverageDmg = useSetting("gridBenchAverageDmg", false)
const benchMetricOptions = [
    { value: false, label: "Max Burst", title: "The damage dealer's Ultimate, every hit a crit, with every buff and debuff at full stacks" },
    { value: true, label: "Average Damage", title: "The damage dealer's total damage over 5, 15 or 100 turns of simulated battle with SP refilled every turn (average crit damage per hit; crits rolled over 10 battles when a kit reacts to crits)" },
] as const
const benchMetricIndex = computed(() => benchMetricOptions.findIndex(opt => opt.value === benchAverageDmg.value))
// The damage dealer chart's third display: break gauge removed per 100 AV (its own bench job, "break").
const benchAttackerBreak = useSetting("gridBenchAttackerBreak", false)
// Break shown per 100 AV, or per SP the rotation costs (sorted from least to most SP efficient)
const benchBreakPerSp = useSetting("gridBenchBreakPerSp", false)
const breakPerOptions = [
    { value: false, label: "100 AV", title: "Break gauge removed per 100 AV (one turn)" },
    { value: true, label: "SP", title: "Break gauge removed per SP the rotation costs, least to most SP efficient" },
] as const

// Average Damage battle length. Each length is its own setup in the bench cache (the AV is part of its key), so
// switching back and forth reuses the results of every length already calculated.
const benchSpeedOptions = [
    { value: "fast", label: "Fast (5 turns)", turns: 5, title: "5 turns (500 AV) per battle. Less accurate" },
    { value: "medium", label: "Medium (15 turns)", turns: 15, title: "15 turns (1500 AV) per battle" },
    { value: "slow", label: "Slow (100 turns)", turns: 100, title: "100 turns (10000 AV) per battle. Very accurate" },
] as const
type BenchSpeed = typeof benchSpeedOptions[number]["value"]
const benchSpeed = useSetting<BenchSpeed>("gridBenchSpeed", "fast")
const benchSpeedIndex = computed(() => Math.max(0, benchSpeedOptions.findIndex(opt => opt.value === benchSpeed.value)))
const benchTurns = computed(() => benchSpeedOptions[benchSpeedIndex.value].turns)

type VirtualRole = string

const SPLITTABLE_ROLES: string[] = [KiokuRole.Attacker, KiokuRole.Debuffer, KiokuRole.Breaker]

const splitSettingForRole = (role: string) => {
    if (role === KiokuRole.Attacker) return splitAttackerRange
    if (role === KiokuRole.Breaker) return splitBreakerRange
    if (role === KiokuRole.Debuffer) return splitDebufferRange
    return null
}

const rangeTag = (range: number, role: KiokuRole): string => {
    if (range === 1) return "ST"
    if (range === 3) return "AOE"
    if (role === KiokuRole.Breaker) return "AOE"
    return "Prox"
}

const virtualRoleForChar = (ch: { role: KiokuRole; range: number }): VirtualRole => {
    const setting = splitSettingForRole(ch.role)
    if (setting && setting.value) {
        return `${ch.role}-${rangeTag(ch.range, ch.role)}`
    }
    return ch.role
}

const isVirtualSplitRole = (vRole: VirtualRole): boolean =>
    SPLITTABLE_ROLES.some(role => vRole === `${role}-ST` || vRole === `${role}-Prox` || vRole === `${role}-AOE`)

const virtualRoleBase = (vRole: VirtualRole): string => {
    const role = SPLITTABLE_ROLES.find(r => vRole === `${r}-ST` || vRole === `${r}-Prox` || vRole === `${r}-AOE`)
    return role ?? vRole
}

const virtualRoleRangeTag = (vRole: VirtualRole): string =>
    isVirtualSplitRole(vRole) ? vRole.slice(vRole.lastIndexOf("-") + 1) : ""

const virtualRoleLabel = (vRole: VirtualRole): string =>
    isVirtualSplitRole(vRole) ? `${virtualRoleBase(vRole)} (${virtualRoleRangeTag(vRole)})` : vRole

const shouldShowRangeBadge = (ch: { role: string }): boolean => {
    const setting = splitSettingForRole(ch.role)
    return !!setting && setting.value
}

const hiddenElements = useSetting<KiokuElement[]>("hiddenGridElements", [])
const hiddenVirtualRoles = useSetting<VirtualRole[]>("hiddenGridRoles", [])
const NONE_ARCHETYPE_ID = "__no_archetype__"
// The hidden ones are saved, not the shown ones, so an archetype added later starts visible for everyone (the old
// "activeGridArchetypes" setting left it off for anyone who had ever clicked a chip).
const hiddenArchetypes = useSetting<string[]>("hiddenGridArchetypes", [])

const toggleElement = (el: KiokuElement) => {
    hiddenElements.value = hiddenElements.value.includes(el)
        ? hiddenElements.value.filter(e => e !== el)
        : [...hiddenElements.value, el]
}

const toggleVirtualRole = (vRole: VirtualRole) => {
    hiddenVirtualRoles.value = hiddenVirtualRoles.value.includes(vRole)
        ? hiddenVirtualRoles.value.filter(r => r !== vRole)
        : [...hiddenVirtualRoles.value, vRole]
}

const toggleArchetype = (id: string) => {
    hiddenArchetypes.value = hiddenArchetypes.value.includes(id)
        ? hiddenArchetypes.value.filter(a => a !== id)
        : [...hiddenArchetypes.value, id]
}

const toggleAllVirtualRoles = () => {
    hiddenVirtualRoles.value = hiddenVirtualRoles.value.length === 0
        ? [...allVirtualRoleValues.value]
        : []
}

const allVirtualRolesVisible = computed(() => hiddenVirtualRoles.value.length === 0)

const toggleAllArchetypes = () => {
    hiddenArchetypes.value = hiddenArchetypes.value.length === 0
        ? [...archetypeRules.map(r => r.id), NONE_ARCHETYPE_ID]
        : []
}

const allArchetypesVisible = computed(() => hiddenArchetypes.value.length === 0)

const skillDetailsBySkillMstId = (() => {
    const map = new Map<number, (typeof skillDetails[keyof typeof skillDetails])[]>()
    for (const v of Object.values(skillDetails)) {
        const arr = map.get(v.skillMstId) ?? []
        arr.push(v)
        map.set(v.skillMstId, arr)
    }
    return map
})()

const computeSkillRange = (k: ScoreAttackKioku): number => {
    const effects = skillDetailsBySkillMstId.get(k.data.special_id * 100 + 10) ?? []
    const relevant = effects.filter(e => e.abilityEffectType.startsWith("DMG_"))
    const highest = relevant.reduce((max, e) => (e.value1 > max ? e.value1 : max), 1)
    let range = 1
    for (const e of relevant) {
        if (e.value1 >= highest * 0.6) range = Math.max(range, e.range)
    }
    return range
}

const markedCharacters = computed(() => store.characters.map(c => {
    let range = 1
    if (c.name === LuxMagica) c.rarity = 4
    if (!c.enabled) c.ascension = -1
    const k = new ScoreAttackKioku({ ...c, ascension: 2 })
    range = computeSkillRange(k)
    return {
        ...c,
        range,
        _borderClass: borderClass(c),
        _title: makeTitle(c),
        _archetypes: archetypesForKit(k.data),
    }
}))

const baseRoleOrder = computed(() =>
    Object.values(KiokuRole).sort((a, b) => {
        if (a === KiokuRole.Defender) return 1
        if (b === KiokuRole.Defender) return -1
        if (a === KiokuRole.Healer) return 1
        if (b === KiokuRole.Healer) return -1
        return 0
    })
)

const allVirtualRoleValues = computed<VirtualRole[]>(() => {
    const result: VirtualRole[] = []
    for (const role of baseRoleOrder.value) {
        const setting = splitSettingForRole(role)
        if (setting && setting.value) {
            if (role === KiokuRole.Breaker) {
                result.push(`${role}-ST`, `${role}-AOE`)
            } else {
                result.push(`${role}-ST`, `${role}-Prox`, `${role}-AOE`)
            }
        } else {
            result.push(role)
        }
    }
    return result
})

const displayedVirtualRoles = computed(() =>
    allVirtualRoleValues.value.filter(vr => !hiddenVirtualRoles.value.includes(vr))
)

const allChars = computed(() =>
    markedCharacters.value
        .filter(c => showUnowned.value ? true : c.enabled)
        .filter(c => showLimiteds.value ? true : !c.isLimitedChar)
        .filter(c => showStandards.value ? true : c.isLimitedChar)
        .filter(c => !hiddenElements.value.includes(c.element as KiokuElement))
        .filter(c => !hiddenVirtualRoles.value.includes(virtualRoleForChar(c)))
        .filter(c => shouldShow(c.rarity))
        .filter(c => {
            // the archetype chips are only on screen with Display Archetypes on: never filter by chips nobody can see
            if (!displayArchetypes.value) return true
            if (c._archetypes.length === 0) return !hiddenArchetypes.value.includes(NONE_ARCHETYPE_ID)
            return c._archetypes.some(a => !hiddenArchetypes.value.includes(a.id))
        })
)

// Sheet columns: the filtered Kioku by role (the role chips' order), then element, rarity and name
const sheetCharacters = computed(() => {
    const roleIdx = (c: (typeof allChars.value)[number]) => allVirtualRoleValues.value.indexOf(virtualRoleForChar(c))
    const elIdx = (c: (typeof allChars.value)[number]) => Object.values(KiokuElement).indexOf(c.element as KiokuElement)
    return [...allChars.value]
        .sort((a, b) => roleIdx(a) - roleIdx(b) || elIdx(a) - elIdx(b) || b.rarity - a.rarity || a.name.localeCompare(b.name))
        .map(c => ({ id: c.id, name: c.name, borderClass: c._borderClass }))
})

const ROLE_COLORS: Record<string, string> = {
    [KiokuRole.Attacker]: "#926262",
    [KiokuRole.Breaker]: "#9d955d",
    [KiokuRole.Buffer]: "#8f6f55",
    [KiokuRole.Debuffer]: "#7a6986",
    [KiokuRole.Healer]: "#658169",
    [KiokuRole.Defender]: "#5e638c",
}

// Colours used by the bar charts when a role's range split is enabled (same split as the grid).
// Keys match the virtual roles, e.g. "Attacker-ST". Placeholder colours, change as you like.
const SPLIT_ROLE_COLORS: Record<string, string> = {
    [`${KiokuRole.Attacker}-ST`]: "#a83a3a",
    [`${KiokuRole.Attacker}-Prox`]: "#d97a4e",
    [`${KiokuRole.Attacker}-AOE`]: "#e8a9a9",
    [`${KiokuRole.Breaker}-ST`]: "#a8902a",
    [`${KiokuRole.Breaker}-AOE`]: "#dfd26f",
    [`${KiokuRole.Debuffer}-ST`]: "#5b4a85",
    [`${KiokuRole.Debuffer}-Prox`]: "#8b6fc0",
    [`${KiokuRole.Debuffer}-AOE`]: "#bfa8e3",
}
// Accepts either a plain role ("Buffer") or a virtual split role ("Attacker-Prox")
const roleColor = (vRole: string) =>
    SPLIT_ROLE_COLORS[vRole] ?? ROLE_COLORS[vRole] ?? "#9ca3af"

const maxLevelsForChart = (c: Character): Character =>
    withMaxLevelsForPlayerLevel({ ...c, ascension: KiokuConstants.maxAscension }, KiokuConstants.maxKiokuLvl)

// Lux is the fixed yardstick (dealer, filler and reference), so she always uses max levels.
// "My Kioku" keeps the account's ascension but uses max levels.
const prepareForChart = (c: Character): Character =>
    simulateMaxLevels.value ? maxLevelsForChart(c) : withMaxLevelsForPlayerLevel({ ...c }, KiokuConstants.maxKiokuLvl)

// Only "My Kioku" is limited to owned characters.
const chartCharacters = () =>
    markedCharacters.value.filter(c => c.name !== LuxMagica && (levelsMode.value !== "mine" || c.enabled))

// One bench unit to simulate: a character at the chart's levels. `benchKey` identifies it in the results and the worker
// messages: the character id, or in "Multiple ascensions" one per ascension (id * 10 + ascension).
type BenchUnitChar = Character & { benchKey: number }
// Every chart (the break chart included) has every character.
const benchUnits = (): BenchUnitChar[] => chartCharacters().flatMap(c => levelsMode.value === "multi"
    ? multiAscensions.value.map(a => ({
        ...withMaxLevelsForPlayerLevel({ ...c, ascension: a }, KiokuConstants.maxKiokuLvl), benchKey: c.id * 10 + a,
    }))
    : [{ ...prepareForChart(c), benchKey: c.id }])

// What the bench charts call the reference / dealer unit. Under the hood it is an A0 Lux☆Magica with generic stats, gear
// and self buffs (LuxBenchCharts), but users read "Lux" as Lux's own strength, so the charts never name her.
const AVG_ATTACKER = "Average Attacker"

// The levels part alone (the break chart has its own gear text).
const levelsOnlyDescription = computed(() => levelsMode.value === "max"
    ? `All characters are A5 and max level.`
    : levelsMode.value === "multi"
        ? `Every character is simulated at max level at each selected ascension (${multiAscensions.value.map(a => `A${a}`).join(", ")}), one bar per ascension; ascensions with the same result share one bar (e.g. A0-2). The number on the icon is the ascension. The ${AVG_ATTACKER} is always the same.`
        : `All characters use your current ascension with max levels, unowned characters are left out. The ${AVG_ATTACKER} is always the same.`)
const levelsDescription = computed(() => levelsOnlyDescription.value + ` Every character measured and the ${AVG_ATTACKER} wear the same gear instead of your own: 3 crystalis with the sub crystalis SPD +12, crit rate +15% and crit DMG +30%, the portrait Farewell to a Future Unseen (crit rate +15%) and The Universe's Edge (A5, max level) as support, of which only the stats count: its passive works only on Attackers in game, so nobody gets it here and every role wears the same. The ${AVG_ATTACKER} also gets the average self buffs of the 5 star Attackers (ATK, DMG, crit, SPD, MP recovery, ...; Ultimate- and Battle Skill-only ones only for those). The filler units in the team have no gear. Crystalis: in the damage dealer chart each character (and the ${AVG_ATTACKER} it is compared to) wears the 3 of EX, Towering Offense++ (Towering Bulwark++ for DEF-based damage), the crystalis of its element, Dominant Blow++ and Mighty Hit++ that give it the most Average Damage in a Fast battle (shown in each bar's tooltip), for every battle length; in the buff chart the ${AVG_ATTACKER} wears that same ${AVG_ATTACKER} set and the characters measured their EX, Towering Offense++ (Bulwark++) and the crystalis of their element.`)

type ChartTargetContext = {
    role?: KiokuRole
    element?: KiokuElement
}

const toKioku = (c: Character, targetContext?: ChartTargetContext): ScoreAttackKioku => {
    return new ScoreAttackKioku(
        { ...c, portrait: undefined, supportKey: undefined, crysIDs: [], subCrysIDs: [], },
        0,
        0,
        targetContext,
    )
}

type ContextKind = "element" | "role" | "ailment" | "noConsume" | "crit" | "maxBreak" | "hp"

interface DealerTag {
    kind: ContextKind
    value: string
    icon: string
    icons?: string[] // a merged tag ("Dark/Light"): one icon per value, drawn as one split icon
}

interface DealerContext {
    element?: KiokuElement
    role?: KiokuRole
    ailment?: Ailment
    noConsume?: boolean
    crit?: boolean // break chart: the whole team at 100% crit rate
    maxBreak?: number // buff chart, Over Break kits: the enemies' max break (broken damage rate, %); undefined = 500
    hp?: number // kits with own-HP conditions: every ally's HP (%); undefined = the bench's default (BENCH_HP_PERCENT)
    tags: DealerTag[]
}

interface DmgResult {
    max: number
    avg: number
    critRate: string
}


const capitalize = (s: string) => s[0].toUpperCase() + s.slice(1).toLowerCase()

const makeTag = (kind: ContextKind, value: string): DealerTag => ({
    kind,
    value,
    icon:
        kind === "element"
            ? `/exedra-dmg-calc/elements/${value}.png`
            : kind === "role"
                ? `/exedra-dmg-calc/roles/${value}.png`
                : kind === "ailment"
                    ? `/exedra-dmg-calc/aliments/${capitalize(value)}.png`
                    : kind === "crit"
                        ? `/exedra-dmg-calc/archetypes/crit.png` // the Crit archetype's icon
                        : kind === "maxBreak" || kind === "hp"
                            ? "" // shown as its number (GainRow.breakLabel / hpLabel), not an icon
                            : `/exedra-dmg-calc/no-consume.png`,
})

const makeContext = (
    element?: KiokuElement,
    role?: KiokuRole,
    ailment?: Ailment,
    noConsume = false,
    crit = false,
    maxBreak?: number,
    hp?: number,
): DealerContext => ({
    element,
    role,
    ailment,
    noConsume,
    crit,
    maxBreak,
    hp,
    tags: [
        element !== undefined ? makeTag("element", element) : null,
        role !== undefined ? makeTag("role", role) : null,
        ailment !== undefined ? makeTag("ailment", ailment) : null,
        noConsume ? makeTag("noConsume", "No 1 time buffs") : null,
        crit ? makeTag("crit", "100% crit") : null,
        maxBreak !== undefined ? makeTag("maxBreak", String(maxBreak)) : null,
        hp !== undefined ? makeTag("hp", String(hp)) : null,
    ].filter((tag): tag is DealerTag => tag !== null),
})

const contextKey = (context: DealerContext): string =>
    JSON.stringify([
        context.element ?? null,
        context.role ?? null,
        context.ailment ?? null,
        context.noConsume ?? false,
        context.crit ?? false,
        context.maxBreak ?? null,
        context.hp ?? null,
    ])

type Metric = "max" | "avg"
type MarkedChar = (typeof markedCharacters.value)[number]

interface GainRow {
    ch: MarkedChar
    tags: DealerTag[]
    gain: number
    maxGain: number
    avgGain: number
    critRate: string
    sp?: number // break chart: SP the rotation costs per 100 AV
    ascension?: string // the ascension(s) the bar was calculated at, shown on the icon ("3", or "0-2" for merged bars)
    plain?: Pick<GainRow, "maxGain" | "avgGain"> // extra bars: the character's plain bar (for the tooltip's difference)
    breakLabel?: string // buff chart, Over Break kits: the enemies' max break this bar is at, shown under the icon
    hpLabel?: string // kits with own-HP conditions: the allies' HP this bar is at, shown under the icon
    crys?: string // damage dealer chart: the crystalis set it wore (BenchCell.crys)
}

interface CharGainResult {
    main: GainRow
    variants: GainRow[]
}

// One entry per support character. Both metrics are computed in the same pass, so
// flipping the "average dmg" toggle is instant and never re-runs the simulation.
interface SupportGainEntry {
    ch: MarkedChar
    max: CharGainResult
    avg: CharGainResult
}

const fmt = (g: number) =>
    `${g > 0 ? "+" : ""}${g.toFixed(1)}%`

const makeBarTitle = (
    row: Pick<GainRow, "avgGain" | "maxGain" | "critRate">,
    label = "dmg increase",
) => [
    `Avg ${label}: ${fmt(row.avgGain)}`,
    `Max ${label}: ${fmt(row.maxGain)}`,
    `Crit rate: ${row.critRate}%`,
].join("\n")


const NONE_CONTEXT_KEY = contextKey(makeContext())

// What buildCharGainResult reads of a DealerGain (the beta charts build these without a ScoreAttackKioku).
interface GainLike {
    dealer: { context: DealerContext; tags: DealerTag[] }
    result: { critRate: string }
    maxGain: number
    avgGain: number
    sp?: number
    crys?: string
}

const buildCharGainResult = (
    ch: MarkedChar,
    gains: GainLike[],
    metric: Metric,
): CharGainResult | null => {
    const gainOf = (g: GainLike) => metric === "avg" ? g.avgGain : g.maxGain
    // two "SP positive" bars (Infinity) are equal; plain subtraction would give NaN
    const gainDiff = (a: GainLike, b: GainLike) => gainOf(a) === gainOf(b) ? 0 : Math.abs(gainOf(a) - gainOf(b))

    const toRow = (g: GainLike, tags: DealerTag[]): GainRow => ({
        ch,
        tags,
        gain: gainOf(g),
        maxGain: g.maxGain,
        avgGain: g.avgGain,
        critRate: g.result.critRate,
        sp: g.sp,
        crys: g.crys,
    })

    const gainByContext = new Map<string, GainLike>()
    for (const g of gains) {
        gainByContext.set(contextKey(g.dealer.context), g)
    }

    const noneGain = gainByContext.get(NONE_CONTEXT_KEY)
    if (!noneGain) return null

    // A max break / HP tag always stays (its bar is about that rate / HP); a max break bar equal to the same bar at 500%,
    // or an HP bar equal to the same bar at the default HP, is folded.
    const meaningfulTagsFor = (g: GainLike): DealerTag[] =>
        g.dealer.tags.filter(tag => {
            if (tag.kind === "maxBreak" || tag.kind === "hp") return true
            const reducedContext: DealerContext = {
                ...g.dealer.context,
                [tag.kind]: undefined,
            }

            const reducedGain = gainByContext.get(contextKey(reducedContext))

            if (!reducedGain) return true

            return gainDiff(g, reducedGain) >= 1
        })

    const variantMap = new Map<string, GainRow>()

    for (const g of gains) {
        if (g.dealer.tags.length === 0) continue
        if (gainDiff(g, noneGain) < 1) continue
        if (g.dealer.context.maxBreak !== undefined) {
            const at500 = gainByContext.get(contextKey({ ...g.dealer.context, maxBreak: undefined }))
            if (at500 && gainDiff(g, at500) < 1) continue
        }
        if (g.dealer.context.hp !== undefined) {
            const atDefault = gainByContext.get(contextKey({ ...g.dealer.context, hp: undefined }))
            if (atDefault && gainDiff(g, atDefault) < 1) continue
        }

        const meaningfulTags = meaningfulTagsFor(g)
        if (!meaningfulTags.length) continue

        const tagKey = meaningfulTags
            .map(tag => `${tag.kind}:${tag.value}`)
            .join("|")

        const existing = variantMap.get(tagKey)

        if (!existing || gainOf(g) > existing.gain) {
            variantMap.set(tagKey, { ...toRow(g, meaningfulTags), plain: { maxGain: noneGain.maxGain, avgGain: noneGain.avgGain } })
        }
    }

    return labelHp(labelMaxBreaks({ main: toRow(noneGain, []), variants: [...variantMap.values()] }))
}

/** Over Break kits (buff chart): every bar with a max break bar of the same identity shows its rate under the icon,
 *  the one at the bench's usual rate as "500". */
const BENCH_PLAIN_MAX_BREAK = 500 // the bench dummies' usual broken rate (EngineBench BENCH_BROKEN_RATE; LuxBench is worker-only)
const labelMaxBreaks = (r: CharGainResult): CharGainResult => {
    const others = (row: GainRow) => row.tags.filter(t => t.kind !== "maxBreak").map(t => `${t.kind}:${t.value}`).join("|")
    const withBreak = new Set([r.main, ...r.variants].filter(row => row.tags.some(t => t.kind === "maxBreak")).map(others))
    if (!withBreak.size) return r
    const label = (row: GainRow): GainRow => {
        const tag = row.tags.find(t => t.kind === "maxBreak")
        return tag ? { ...row, breakLabel: tag.value } : withBreak.has(others(row)) ? { ...row, breakLabel: String(BENCH_PLAIN_MAX_BREAK) } : row
    }
    return { main: label(r.main), variants: r.variants.map(label) }
}

/** Kits with own-HP conditions: their full HP bars show the HP under the icon (a heart over the number); the bars at the
 *  bench's default HP show nothing (user's choice). */
const labelHp = (r: CharGainResult): CharGainResult => {
    const label = (row: GainRow): GainRow => {
        const tag = row.tags.find(t => t.kind === "hp")
        return tag ? { ...row, hpLabel: tag.value } : row
    }
    return { main: label(r.main), variants: r.variants.map(label) }
}

// Turns rows of { character, tags, gain } into everything the bar chart template needs.
// Negative gains are drawn below the zero line.
const buildBarChart = (
    rows: GainRow[],
    { idPrefix = "", titleLabel = "dmg increase", title = makeBarTitle, format = fmt, note }: {
        idPrefix?: string
        titleLabel?: string
        title?: (row: Pick<GainRow, "avgGain" | "maxGain" | "critRate" | "sp">, label: string) => string
        format?: (gain: number) => string // the bar's label (default: a signed %)
        note?: (row: GainRow) => string // more tooltip text after `title` (bench extra bars: variantNote)
    } = {},
) => {
    const sorted = [...rows].sort((a, b) => a.gain - b.gain)

    // An infinite value (break per SP of an "SP positive" character, SP_POSITIVE_BELOW) is drawn a bit above the highest finite one.
    const finite = sorted.map(r => r.gain).filter(Number.isFinite)
    const top = Math.max(0, ...finite) * 1.15 || 1
    const gains = sorted.map(r => Number.isFinite(r.gain) ? r.gain : top)

    const max = Math.max(0, ...gains)
    const min = Math.min(0, ...gains)
    const span = max - min || 1

    const bars = sorted.map(row => {
        const { ch, tags, gain: value, maxGain, avgGain, critRate, sp, ascension, breakLabel, hpLabel, crys } = row
        const gain = Number.isFinite(value) ? value : top
        return {
        id: `${idPrefix}${ch.id}:${tags.map(t => `${t.kind}-${t.value}`).join("|") || "none"}${ascension !== undefined ? `:A${ascension}` : ""}`,

        name: (tags.length
            ? `${ch.name} (${tags.map(t => t.kind === "maxBreak" ? `max break ${t.value}%` : t.kind === "hp" ? `${t.value}% HP` : t.value).join("/")})`
            : ch.name) + (ascension !== undefined ? ` A${ascension}` : ""),

        charId: ch.id,
        tags,

        role: ch.role as string,
        vRole: virtualRoleForChar(ch) as string,
        isStandardChar: ch.isStandardChar,
        isLimitedChar: ch.isLimitedChar,
        _borderClass: borderClass(ch),

        gain,
        ascension,
        // break chart: the SP cost per 100 AV under the icon
        spLabel: sp !== undefined ? sp.toFixed(2) : "",
        breakLabel: breakLabel ?? "",
        hpLabel: hpLabel ?? "",
        iconTags: tags.filter(t => t.icon),
        variant: tags.length > 0,
        label: format(value),
        title: [title({ avgGain, maxGain, critRate, sp }, titleLabel),
            breakLabel ? `Enemies broken at their max break of ${breakLabel}% damage taken.` : "",
            hpLabel ? `Every ally at ${hpLabel}% HP.` : "", crys ? `Crystalis: ${benchCrysNames(crys, ch.element as string)}` : "",
            note?.(row)].filter(Boolean).join("\n\n"),

        style: gain < 0
            ? {
                top: `${(max / span) * 100}%`,
                height: `${(-gain / span) * 100}%`,
            }
            : {
                bottom: `${(-min / span) * 100}%`,
                height: `${(gain / span) * 100}%`,
            },
        }
    })

    const presentRoles = new Set(bars.map(b => b.vRole))

    return {
        bars,
        roles: allVirtualRoleValues.value.filter(r => presentRoles.has(r)) as string[],
        zeroPct: (-min / span) * 100,
        hasVariants: bars.some(b => b.variant),
    }
}

const emptyBarChart = () => ({
    bars: [] as ReturnType<typeof buildBarChart>["bars"],
    roles: [] as string[],
    zeroPct: 0,
    hasVariants: false,
})

const CRIT_TEXT = "Crits: every hit deals its average crit damage (a shortcut, not how the game works), except in teams where a kit reacts to crits (e.g. Absolute Rain's \"on critical hit\"): those roll crits as in the game and average 10 battles, as do teams with other random effects (proc chances, random targets)."
// Average Damage / Break are rates, not a hard cut (LuxBench SimOptions.perAv).
const RATE_TEXT = (av: number) => `It is a rate: what the dealer does in its actions within the battle, divided by the time of its next own turn and scaled to ${av} AV, so a faster unit counts even when it doesn't fit one more action in.`
const benchAv = () => benchTurns.value * 100 // 100 AV = 1 turn (the Length toggle)
// Results shipped with the site (scripts/sim/benchPrecalc.ts): the charts wait for the file, then only simulate what
// it doesn't have.
const benchPrecalcReady = ref(false)
loadBenchPrecalc().finally(() => { benchPrecalcReady.value = true })

type BenchChartKind = LuxBenchJob["chart"]

// One dealer identity (no element/role, or one the character's kit is limited to) of one character.
interface BenchCell {
    context: DealerContext
    maxGain: number
    avgGain?: number
    critRate?: number
    sp?: number // break chart: SP cost per 100 AV
    charId: number
    ascension: number // the character's ascension this was calculated at
    crys?: string // damage dealer chart: the crystalis set it wore (BenchCacheEntry.crys)
}

interface BenchProgress {
    running: boolean
    total: number
    maxDone: number
    avgDone: number
    failed: number
    error: string
}

const idleBench = (): BenchProgress => ({ running: false, total: 0, maxDone: 0, avgDone: 0, failed: 0, error: "" })

// "break": the damage dealer chart's Break display; its cells hold the break gauge per 100 AV in maxGain and avgGain.
const benchResults: Record<BenchChartKind, ShallowRef<Map<number, BenchCell[]>>> = {
    support: shallowRef(new Map()),
    attacker: shallowRef(new Map()),
    break: shallowRef(new Map()),
}
const benchProgress: Record<BenchChartKind, ShallowRef<BenchProgress>> = {
    support: shallowRef(idleBench()),
    attacker: shallowRef(idleBench()),
    break: shallowRef(idleBench()),
}
// Several workers per chart: the characters are dealt out round-robin (each worker computes Lux's baselines itself).
const benchWorkers: Partial<Record<BenchChartKind, Worker[]>> = {}
const BENCH_WORKERS = Math.max(1, Math.min(8, (typeof navigator !== "undefined" ? navigator.hardwareConcurrency || 2 : 2) - 1))

const stopBench = (kind: BenchChartKind) => {
    for (const w of benchWorkers[kind] ?? []) w.terminate()
    delete benchWorkers[kind]
}

const fightModeEnemies = () => fightMode.value === "st" ? 1 : fightMode.value === "prox" ? 3 : 5

const benchSetup = (kind: BenchChartKind, lux: Character): BenchSetup => ({
    chart: kind,
    enemies: fightModeEnemies(),
    seeds: BENCH_SEEDS,
    av: benchAv(),
    infiniteSp: BENCH_INFINITE_SP,
    lux: maxLevelsForChart(lux),
})

const runBench = (kind: BenchChartKind, { fresh = false } = {}) => {
    stopBench(kind)
    const results = new Map<number, BenchCell[]>()
    benchResults[kind].value = results

    const lux = store.characters.find(c => c.name === LuxMagica)
    if (!lux) {
        benchProgress[kind].value = { ...idleBench(), error: `${LuxMagica} was not found in your roster.` }
        return
    }

    const identityKey = (r: BenchRow) => contextKey(makeContext(r.element, r.role, r.ailment, false, r.crit, r.maxBreak, r.hp))
    const setMax = (id: number, rows: BenchRow[], crys?: string) => results.set(id, rows.map(r => ({
        context: makeContext(r.element, r.role, r.ailment, false, r.crit, r.maxBreak, r.hp),
        maxGain: r.gain,
        critRate: r.critRate,
        sp: r.sp,
        charId: unitOf.get(id)!.id,
        ascension: unitOf.get(id)!.ascension,
        crys,
    })))
    const setAvg = (id: number, rows: BenchRow[]) => {
        const cells = results.get(id)
        if (!cells) return
        const avg = new Map(rows.map(r => [identityKey(r), r.gain]))
        results.set(id, cells.map(c => ({ ...c, avgGain: avg.get(contextKey(c.context)) })))
    }
    const setBreak = (id: number, rows: BenchRow[]) => { setMax(id, rows); setAvg(id, rows) }
    // a cache / precalc entry with everything this chart shows (same test as scripts/sim/benchPrecalc.ts)
    const complete = (e?: BenchCacheEntry) => benchEntryComplete(kind, e)

    // Cached characters are shown right away; only new or changed ones are simulated.
    const setup = benchSetup(kind, lux)
    if (fresh) clearBenchCache(setup)
    const cache = loadBenchCache(setup)
    const chars = benchUnits()
    // The cache key includes the ascension (benchCharKey), so a character whose ascension changed in the roster is
    // simulated again; its bar shows the ascension it was calculated at. Results are keyed by benchKey.
    const keyOf = new Map(chars.map(c => [c.benchKey, benchCharKey(c)]))
    const unitOf = new Map(chars.map(c => [c.benchKey, c]))
    const todo: BenchUnitChar[] = []
    const progress: BenchProgress = { ...idleBench(), total: chars.length }
    for (const c of chars) {
        // this browser's results first, then the shipped ones ("Recalculate" simulates everything again)
        const key = keyOf.get(c.benchKey)!
        const hit = cache[key] ?? (fresh ? undefined : precalcEntry(setup, key)) // only complete entries (both metrics)
        if (hit && complete(hit)) {
            if (hit.brk) setBreak(c.benchKey, hit.brk)
            else {
                setMax(c.benchKey, hit.max!, hit.crys)
                setAvg(c.benchKey, hit.avg!)
            }
            progress.maxDone++
            progress.avgDone++
        } else todo.push(c)
    }
    progress.running = todo.length > 0
    benchResults[kind].value = new Map(results)
    benchProgress[kind].value = { ...progress }
    if (!todo.length) return

    // The cache keeps only characters still on the chart (every ascension / level set of them, so switching between
    // "All A5", "My Kioku" and "Multiple ascensions" reuses results). benchCharKey starts with the character id.
    const kept: Record<string, BenchCacheEntry> = {}
    const chartIds = new Set(chars.map(c => String(c.id)))
    for (const [k, entry] of Object.entries(cache)) if (complete(entry) && chartIds.has(k.split(":")[0])) kept[k] = entry
    let saveTimer: ReturnType<typeof setTimeout> | undefined
    const save = (now = false) => {
        clearTimeout(saveTimer)
        if (now) saveBenchCache(setup, kept)
        else saveTimer = setTimeout(() => saveBenchCache(setup, kept), 1000)
    }

    const plain = <T,>(value: T): T => JSON.parse(JSON.stringify(value))
    // A damage dealer's longer runs wear the crystalis set its Fast run picked (this browser's or the shipped entry);
    // without one the worker picks it the same way (LuxBenchCharts.dealerCrys).
    const fastSetup: BenchSetup = { ...setup, av: BENCH_CRYS_PICK_AV }
    const fastCache = kind === "attacker" && setup.av !== BENCH_CRYS_PICK_AV ? loadBenchCache(fastSetup) : undefined
    const fastCrys = (c: BenchUnitChar) => {
        if (!fastCache) return undefined
        const key = keyOf.get(c.benchKey)!
        return (fastCache[key] ?? precalcEntry(fastSetup, key))?.crys
    }
    const job: LuxBenchJob = {
        chart: kind,
        lux: plain(setup.lux as Character),
        chars: todo.map(c => ({ ...plain(c), benchCrys: fastCrys(c) })),
        enemies: setup.enemies,
        seeds: setup.seeds,
        av: setup.av,
        infiniteSp: BENCH_INFINITE_SP,
    }

    const count = Math.min(BENCH_WORKERS, todo.length)
    const workers = Array.from({ length: count }, () => new Worker(new URL("../workers/luxBenchWorker.ts", import.meta.url), { type: "module" }))
    benchWorkers[kind] = workers
    let running = count

    // One message per character: re-render at most once per frame.
    let scheduled = false
    const publish = () => {
        if (scheduled) return
        scheduled = true
        requestAnimationFrame(() => {
            scheduled = false
            if (benchWorkers[kind] !== workers && progress.running) return // superseded
            benchResults[kind].value = new Map(results)
            benchProgress[kind].value = { ...progress }
        })
    }

    const pendingMax = new Map<number, BenchRow[]>()

    const onMessage = (e: MessageEvent<LuxBenchMessage>) => {
        const msg = e.data
        if (msg.type === "max") {
            setMax(msg.id, msg.rows, msg.crys)
            pendingMax.set(msg.id, msg.rows)
            progress.maxDone++
        } else if (msg.type === "avg") {
            setAvg(msg.id, msg.rows)
            const max = pendingMax.get(msg.id)
            if (max) kept[keyOf.get(msg.id)!] = { max, avg: msg.rows, ...(msg.crys ? { crys: msg.crys } : {}) }
            save()
            progress.avgDone++
        } else if (msg.type === "break") {
            setBreak(msg.id, msg.rows)
            kept[keyOf.get(msg.id)!] = { brk: msg.rows }
            save()
            progress.maxDone++
            progress.avgDone++
        } else if (msg.type === "error") {
            progress.failed++
        } else if (--running === 0) { // every worker is done
            progress.running = false
            save(true)
            stopBench(kind)
        }
        publish()
    }

    workers.forEach((worker, i) => {
        worker.onmessage = onMessage
        worker.onerror = (e) => {
            console.error(`Lux bench (${kind}) worker failed:`, e)
            progress.running = false
            progress.error = "The battle simulation failed (see console)."
            stopBench(kind)
            publish()
        }
        worker.postMessage({ ...job, chars: job.chars.filter((_, k) => k % count === i) })
    })
}

onBeforeUnmount(() => {
    stopBench("support")
    stopBench("attacker")
    stopBench("break")
})

// The damage dealer chart's crystalis set (LuxBench BenchCrysSlot list) by name.
const ELEMENT_CRYS_NAME: Record<string, string> = { Flame: "Inferno++", Aqua: "Torrent++", Forest: "Verdure++", Light: "Radiance++", Dark: "Chaos++", Void: "Nullity++" }
const benchCrysNames = (crys: string, element: string) => crys.split(",").map(s => ({
    ex: "EX", offense: "Towering Offense++", bulwark: "Towering Bulwark++", element: ELEMENT_CRYS_NAME[element] ?? "element crystalis",
    weakness: "Dominant Blow++", crit: "Mighty Hit++",
} as Record<string, string>)[s] ?? s).join(", ")

const benchBarTitle = (row: Pick<GainRow, "avgGain" | "maxGain" | "critRate">, label: string) => [
    `Max Burst ${label}: ${fmt(row.maxGain)}`,
    `Average Damage ${label}: ${Number.isNaN(row.avgGain) ? "calculating…" : fmt(row.avgGain)}`,
    `Ultimate crit rate: ${row.critRate}%`,
].join("\n")
// Break per SP says nothing about a character whose rotation costs (almost) no SP or gains SP: below this cost per
// 100 AV its value is Infinity and its bar just says "SP positive" (user's choice, not strictly true for 0 to 0.1).
const SP_POSITIVE_BELOW = 0.1
const fmtBreak = (v: number) => Number.isFinite(v) ? v.toFixed(1) : "SP positive"
const benchBreakTitle = (row: Pick<GainRow, "avgGain" | "maxGain" | "critRate" | "sp">) => [
    `Break gauge removed per 100 AV: ${row.maxGain.toFixed(1)}`,
    `SP cost per 100 AV: ${row.sp?.toFixed(2) ?? "?"}`,
    `Break per SP: ${Number.isFinite(row.avgGain) ? row.avgGain.toFixed(1) : `SP positive (costs less than ${SP_POSITIVE_BELOW} SP per 100 AV)`}`,
].join("\n")

// Merged tag icons (mergeEqualVariants): slices cut on a slant, top edge SLANT% further right than the bottom ("/").
const SLANT = 18
const slantSlice = (i: number, n: number): string => {
    const edge = (k: number, top: boolean) => k <= 0 ? -100 : k >= n ? 200 : (k / n) * 100 + (top ? SLANT : -SLANT)
    return `polygon(${edge(i, true)}% 0, ${edge(i + 1, true)}% 0, ${edge(i + 1, false)}% 100%, ${edge(i, false)}% 100%)`
}

// Left-to-right order of a merged tag's values (and its split icon): elements Dark, Forest, Light, Void, Flame, Aqua.
const TAG_ORDER: Record<string, readonly string[]> = {
    element: [KiokuElement.Dark, KiokuElement.Forest, KiokuElement.Light, KiokuElement.Void, KiokuElement.Flame, KiokuElement.Aqua],
    role: Object.values(KiokuRole),
}
const tagOrder = (t: DealerTag) => (TAG_ORDER[t.kind]?.indexOf(t.value) ?? -1)

/** Variant bars of one character (and ascension) that show the same value and differ in one tag only (Cherry Ballad:
 *  Dark and Light) become one bar whose tag lists both ("Dark/Light", one split icon). */
const mergeEqualVariants = (rows: GainRow[]): GainRow[] => {
    const plain: GainRow[] = [], groups = new Map<string, GainRow[]>()
    for (const r of rows) {
        if (!r.tags.length) { plain.push(r); continue }
        const k = [r.ch.id, r.ascension ?? "", fmt(r.gain), r.tags.map(t => t.kind).join(",")].join("|")
        groups.set(k, [...(groups.get(k) ?? []), r])
    }
    const out = [...plain]
    for (let list of groups.values()) {
        for (let j = 0; j < list[0].tags.length; j++) {
            if (list[0].tags[j].kind === "maxBreak" || list[0].tags[j].kind === "hp") continue // different rates / HPs are different bars
            const buckets = new Map<string, GainRow[]>()
            for (const r of list) {
                const other = r.tags.map((t, i) => i === j ? "" : t.value).join("|")
                buckets.set(other, [...(buckets.get(other) ?? []), r])
            }
            list = [...buckets.values()].map(b => {
                if (b.length < 2) return b[0]
                const parts = b.flatMap(r => r.tags[j].icons
                    ? r.tags[j].value.split("/").map((value, i) => ({ value, icon: r.tags[j].icons![i] }))
                    : [{ value: r.tags[j].value, icon: r.tags[j].icon }])
                parts.sort((a, b2) => tagOrder({ ...b[0].tags[j], value: a.value }) - tagOrder({ ...b[0].tags[j], value: b2.value }) || a.value.localeCompare(b2.value))
                const tag: DealerTag = { kind: b[0].tags[j].kind, value: parts.map(p => p.value).join("/"), icon: parts[0].icon, icons: parts.map(p => p.icon) }
                return { ...b[0], tags: b[0].tags.map((t, i) => i === j ? tag : t) }
            })
        }
        out.push(...list)
    }
    return out
}

/** Ascension colour tier: Attackers are red A0-2, blue A3-4, green A5; every other role red A0-1, blue A2-3, green A4+. */
const ascTierClass = (a: number, role: string) => {
    const [midFrom, highFrom] = role === KiokuRole.Attacker ? [3, 5] : [2, 4]
    return { low: a < midFrom, mid: midFrom <= a && a < highFrom, high: a >= highFrom }
}
const ascBadgeClass = (label: string, role: string) =>
    ascTierClass(Number(label.split("-").pop()), role) // a merged bar ("0-2") is coloured by its highest ascension

/** "Multiple ascensions": one bar per ascension and dealer identity (main bar / element, role, ailment variant), with
 *  neighbouring selected ascensions merged into one bar ("0-2") while the bar shows the same value. */
const mergeAscensionBars = (list: { ascension: number, rows: GainRow[] }[]): GainRow[] => {
    const tagKey = (r: GainRow) => r.tags.map(t => `${t.kind}-${t.value}`).join("|")
    const byTags = new Map<string, { ascension: number, row: GainRow }[]>()
    for (const { ascension, rows } of [...list].sort((a, b) => a.ascension - b.ascension)) {
        for (const row of rows) {
            const k = tagKey(row)
            byTags.set(k, [...(byTags.get(k) ?? []), { ascension, row }])
        }
    }
    const order = multiAscensions.value
    const out: GainRow[] = []
    for (const entries of byTags.values()) {
        let run: { ascension: number, row: GainRow }[] = []
        const flush = () => {
            if (!run.length) return
            const first = run[0].ascension, last = run[run.length - 1].ascension
            out.push({ ...run[0].row, ascension: first === last ? `${first}` : `${first}-${last}` })
            run = []
        }
        for (const e of entries) {
            const prev = run[run.length - 1]
            // neighbours among the selected ascensions with the same bar (same label = same height on the chart)
            const adjacent = prev && order.indexOf(e.ascension) === order.indexOf(prev.ascension) + 1
            if (prev && !(adjacent && fmt(prev.row.gain) === fmt(e.row.gain))) flush()
            run.push(e)
        }
        flush()
    }
    return out
}

// Extra bars' tooltips: the character's effects that only apply in what the bar tests (KitLimits, the same rule that
// makes the bench test that bar), and what else changes against the plain bar. The kit is built without the bench gear
// (everyone wears the same), at max levels and the bar's ascension; cached per character and ascension.
const variantKits = new Map<string, PvPKioku>()
const variantKit = (name: string, ascension: number): PvPKioku => {
    const key = `${name}:${ascension}`
    let k = variantKits.get(key)
    if (!k) variantKits.set(key, k = new PvPKioku({
        name, ascension, kiokuLvl: KiokuConstants.maxKiokuLvl, magicLvl: KiokuConstants.maxMagicLvl,
        heartphialLvl: KiokuConstants.maxHeartphialLvl, specialLvl: KiokuConstants.maxSpecialLvl,
        crysIDs: exCrysIds(name), subCrysIDs: [],
    } as any))
    return k
}
const points = (v: number) => `${v > 0 ? "+" : ""}${v.toFixed(1)}`
const variantNote = (kind: BenchChartKind, row: GainRow): string => {
    const tags = row.tags.filter(t => t.kind === "element" || t.kind === "role" || t.kind === "ailment")
    const hpTag = row.tags.find(t => t.kind === "hp")
    if (!tags.length && !hpTag) return ""
    let k: PvPKioku
    try {
        k = variantKit(row.ch.name, Number((row.ascension ?? `${KiokuConstants.maxAscension}`).split("-")[0]))
    } catch (e) {
        console.warn(`Kioku Grid: no kit for ${row.ch.name}'s extra bar tooltip:`, e)
        return ""
    }
    const element = tags.find(t => t.kind === "element")?.value
    const role = tags.find(t => t.kind === "role")?.value as KiokuRole | undefined
    const ailment = tags.find(t => t.kind === "ailment")?.value
    const ailmentName = ailment?.split("/").map(capitalize).join("/")
    const dealer = [element, role].filter(Boolean).join(" ")
    const lines: string[] = []

    if (row.plain && kind !== "break") {
        lines.push(`vs plain bar: Max Burst ${points(row.maxGain - row.plain.maxGain)}, Average ${Number.isNaN(row.avgGain) ? "…" : points(row.avgGain - row.plain.avgGain)}`)
    }

    // HP bars: the kit's effects whose own-HP conditions hold at this HP but not at the bench's default
    if (hpTag) {
        const hp = Number(hpTag.value)
        const gained = kitHpEffects(k, hp, BENCH_HP_PERCENT), lost = kitHpEffects(k, BENCH_HP_PERCENT, hp)
        const line = (e: { source: string, text: string, maxBurst: boolean }) => `• ${e.source}: ${e.text}${kind !== "break" && !e.maxBurst ? " (battles only)" : ""}`
        if (!gained.length && !lost.length) lines.push(`No effects that change at ${hp}% HP.`)
        if (gained.length) lines.push(`Only at ${hp}% HP (plain bars: ${BENCH_HP_PERCENT}%):`, ...gained.map(line))
        if (lost.length) lines.push(`Lost at ${hp}% HP (only at ${BENCH_HP_PERCENT}%):`, ...lost.map(line))
    }
    if (!tags.length) return lines.join("\n")

    // The dealer on this bar and on the plain bar: the support chart's Lux takes the tested element / role (the rest
    // neutral, LuxBenchCharts.resolve); the attacker chart's dealer is the character itself, only the ailment changes.
    const lux = kiokuData[LuxMagica]
    const plainDealer = kind === "support"
        ? neutralIdentity(kitLimits(k), { element: lux.element as KiokuElement, role: lux.role as KiokuRole })
        : { element: k.data.element as KiokuElement, role: k.data.role as KiokuRole }
    // a merged tag ("Dark/Light") stands for bars of equal value: the effects of each
    const seen = new Set<string>()
    const effects = (element?.split("/") ?? [plainDealer.element]).flatMap(el => kitLimitedEffects(k,
        { element: el, role: role ?? plainDealer.role, ailment: ailment?.split("/")[0] }, plainDealer))
        .filter(e => !seen.has(`${e.source}|${e.text}`) && !!seen.add(`${e.source}|${e.text}`))
    const what = [dealer && (kind === "support" ? `a ${dealer} dealer` : dealer), ailmentName && `${ailmentName} on enemies`].filter(Boolean).join(" + ")
    // which tested value each effect needs, only when the bar tests more than one
    const several = new Set(effects.flatMap(e => e.limitedTo)).size > 1
    lines.push(effects.length ? `Only with ${what}:` : `No effects limited to ${what}.`)
    for (const e of effects) {
        const needs = several ? ` [${e.limitedTo.map(v => Object.values(Ailment).includes(v as Ailment) ? capitalize(v) : v).join(", ")}]` : ""
        lines.push(`• ${e.source}: ${e.text}${needs}${kind !== "break" && !e.maxBurst ? " (battles only)" : ""}`)
    }
    return lines.join("\n")
}

const buildBenchChart = (kind: BenchChartKind) => {
    const progress = benchProgress[kind].value
    if (progress.error) return { ...emptyBarChart(), error: progress.error, notes: [] as string[] }

    // the break chart: "max" = break per 100 AV, "avg" = break per SP (see the cells below)
    const metric: Metric = kind === "break" ? (benchBreakPerSp.value ? "avg" : "max") : benchAverageDmg.value ? "avg" : "max"
    const visible = new Map(allChars.value.map(c => [c.id, c]))
    const rows: GainRow[] = []

    // Per character, the bars of each ascension it was calculated at (one ascension unless "Multiple ascensions").
    const byChar = new Map<number, { ascension: number, rows: GainRow[] }[]>()
    for (const cells of benchResults[kind].value.values()) {
        const ch = visible.get(cells[0]?.charId)
        if (!ch) continue
        // Average Damage: a character shows up once all of its battles are done.
        if (metric === "avg" && cells.some(c => c.avgGain === undefined)) continue

        const gains: GainLike[] = cells.map(c => ({
            dealer: { context: c.context, tags: c.context.tags },
            result: { critRate: c.critRate?.toFixed(1) ?? "?" },
            maxGain: c.maxGain,
            // break per SP; Infinity = "SP positive"
            avgGain: kind === "break" ? (c.sp! >= SP_POSITIVE_BELOW ? c.maxGain / c.sp! : Infinity) : c.avgGain ?? NaN,
            sp: c.sp,
            crys: c.crys,
        }))
        const result = buildCharGainResult(ch, gains, metric)
        if (!result) continue
        const list = byChar.get(ch.id) ?? []
        list.push({ ascension: cells[0].ascension, rows: [result.main, ...result.variants] })
        byChar.set(ch.id, list)
    }
    for (const list of byChar.values()) {
        // With max levels everyone is A5: no badge. "My Kioku": the ascension it was calculated at.
        if (levelsMode.value === "max") rows.push(...list.flatMap(l => l.rows))
        else if (levelsMode.value === "mine") rows.push(...list.flatMap(l => l.rows.map(r => ({ ...r, ascension: String(l.ascension) }))))
        else rows.push(...mergeAscensionBars(list))
    }

    // Like the legacy charts: the support chart only shows real gains, the attacker chart everything.
    const merged = mergeEqualVariants(rows)
    const shown = kind === "support" ? merged.filter(r => r.gain > 1) : merged

    return {
        ...buildBarChart(shown, kind === "break"
            ? { idPrefix: `bench-${kind}:`, title: benchBreakTitle, format: fmtBreak, note: row => variantNote(kind, row) }
            : {
                idPrefix: `bench-${kind}:`,
                titleLabel: kind === "support" ? "dmg increase" : "dmg vs Average Attacker",
                title: benchBarTitle,
                note: row => variantNote(kind, row),
            }),
        error: "",
        notes: progress.failed ? [`${progress.failed} character(s) could not be simulated (see console).`] : [],
    }
}

const benchStatusText = (kind: BenchChartKind): string => {
    if (!benchPrecalcReady.value) return "Loading results…"
    const p = benchProgress[kind].value
    if (!p.running) return ""
    return `Simulating battles… ${p.avgDone + p.failed}/${p.total}`
}

const enemyDamageText = () => `${benchEnemyText.value} with 3000 DEF, weak to every element and, once broken, broken for the rest of the battle (500% damage taken, x5): in Average Damage they start unbroken and the first hit breaks each of them, so on-break effects trigger once per enemy; in Max Burst they are broken from the start. They never act. Single-target and proximity skills aim at the middle enemy, so a single-target debuff covers one enemy and an AoE one all of them.`
const AILMENT_TEXT = "Ailment bonuses get their own bar when they change the result: in it the enemies carry that ailment (Curse, Burn, ...) for the whole battle and are immune to the kit's other ailments; in every other bar they are immune to all the ailments the kit reacts to, so a character that applies an ailment itself and reacts to it shows that only in its ailment bar."
// The allies' HP in every bench chart (LuxBench BenchIdentity.hp, KitLimits BENCH_HP_PERCENT)
const HP_TEXT = `Every ally fights at ${BENCH_HP_PERCENT}% HP, so effects that need low HP ("HP below X%") count in every bar. Characters with effects that check their own or the damage dealer's current HP also get bars with every ally at full HP (a heart over "100%" under the icon), where the "HP X% or higher" effects count instead.`
// What the striped bars are (buildCharGainResult / mergeEqualVariants): `what` lists the extra bars the chart has.
const VARIANT_TEXT = (what: string) => `Striped bars are extra bars of the same character, tested as the icons under the bar show: ${what}. An extra bar only shows when it differs from the character's plain bar by at least 1 (and a combination only when it also differs from each of its parts alone; otherwise it is folded into the bar it matches). Extra bars with the same value that differ only in element or role are merged into one, with a split icon (e.g. Dark/Light).`

const benchEnemyText = computed(() =>
    fightMode.value === "st" ? "One enemy" : fightMode.value === "aoe" ? "Five enemies" : "Three enemies")

const damageMetrics = (onSelect?: () => void) => benchMetricOptions.map(opt => ({
    label: opt.label, title: opt.title, select: () => { benchAverageDmg.value = opt.value; onSelect?.() },
}))

const attackerMetrics = () => [
    ...damageMetrics(() => { benchAttackerBreak.value = false }),
    { label: "Break", title: "Break gauge each character removes per 100 AV (one turn) as the damage dealer", select: () => { benchAttackerBreak.value = true } },
]

const benchCharts = computed(() => [
    {
        kind: "support" as BenchChartKind,
        metrics: damageMetrics(),
        metricIndex: benchMetricIndex.value,
        battleLength: benchAverageDmg.value,
        sectionClass: "bench-buff-chart-section",
        filename: "relative-buff-strength-battle-engine.png",
        title: "Relative buff strength",
        fightType: true,
        desc: [
            `How much each character increases the damage of the ${AVG_ATTACKER} as the damage dealer. The ${AVG_ATTACKER} is a Light Breaker here (another element or role when the character's kit is limited to Light or Breakers), with the same HP, ATK and DEF in every element and role. It is also simulated as each element and role the character's kit is limited to (striped bars, see below), with the same stats, so a striped bar differs from the plain bar only by the effects it tests (how hard each role hits is the damage dealer chart's business). Bars of +1% or less are left out. ${levelsDescription.value}`,
            benchAverageDmg.value
                ? `Average Damage: ${benchAv()} AV (${benchTurns.value} turns) of battle on the game's battle code with infinite SP (topped up to 5 before every turn): ultimates as soon as they are ready, Battle Skill every turn, ally-target skills on the damage dealer (a few kits have their own play, e.g. Tenebrous Arcana uses her Basic Attack at 3 Magic). The character is next to the damage dealer, with three filler units in the rest of the team. ${CRIT_TEXT} Only the damage dealer's own damage counts (including additional damage it deals), never the rest of the team's. ${RATE_TEXT(benchAv())}`
                : `Max Burst: the damage dealer's Ultimate with every buff and debuff of the team at full stacks and every hit a crit.`,
            enemyDamageText(),
            VARIANT_TEXT(`an element or role the kit is limited to (or both: e.g. a Forest Attacker), an ailment on the enemies (its icon), or an ailment together with one of those`),
            `${AILMENT_TEXT} A bonus can show in one metric only: crit rate and procs (chains, follow-ups) don't change Max Burst, and Max Burst counts every buff as already applied.`,
            HP_TEXT,
            `Over Break (e.g. Overdrive Impulse) adds a fixed bonus on top of the enemy's max break, so it is worth more against a low max break than a high one: such characters are also tested against enemies with a max break of 300%, 700% and 900% (broken at that cap from the start), and the number under the icon is the max break of that bar (the usual bars are at 500%). Their max break bars are left out where they don't differ from the same bar at 500% by at least 1.`,
            benchAverageDmg.value
                ? `Be aware: additional damage and vortex scale on the ATK of the character giving them, not on the damage dealer's, and the ${AVG_ATTACKER} has a fairly low ATK here, so they weigh more than they would on an Attacker with higher ATK.`
                : ``,
        ],
        chart: buildBenchChart("support"),
        status: benchStatusText("support"),
        running: benchProgress.support.value.running,
    },
    benchAttackerBreak.value ? {
        kind: "break" as BenchChartKind,
        metrics: attackerMetrics(),
        metricIndex: 2,
        battleLength: true,
        sectionClass: "bench-attacker-chart-section",
        filename: "break-per-100-av-battle-engine.png",
        title: benchBreakPerSp.value ? "Break gauge depletion per SP" : "Break gauge depletion per 100 AV",
        fightType: true,
        desc: [
            `The break gauge each character removes as the damage dealer per 100 AV (one turn), over ${benchAv()} AV (${benchTurns.value} turns) of battle on the game's battle code with infinite SP (topped up to 5 before every turn): ultimates as soon as they are ready and Battle Skill every turn (Tenebrous Arcana: Basic Attack at 3 Magic), the other four units being filler units without gear. Not compared to the ${AVG_ATTACKER}: the bar is the gauge itself, added up over every enemy the character hits; only its own hits count. A hit's break value is the skill's own when it has one, otherwise the game's table by skill (Basic Attack, Battle Skill, Ultimate), range and the attacker's role, where a Breaker's hit depletes about twice as much as any other role's. ${RATE_TEXT(100)}`,
            `Every character wears its EX crystalis, Quickstep++ (SPD +8) and Mana Infusion++ (MP recovery +10%) with the sub crystalis SPD +12, crit rate +15% and crit DMG +30%, the portrait Proof of Friends Again (SPD +20%) and Cherry Blizzard (A5, max level) as support, which only works on Breakers: SPD +20%, and +2 MP on dealing damage while the enemies carry 2 or more debuffs.`,
            `The number under each icon is the SP the character's own actions cost per 100 AV: its Battle Skills minus the SP it generates itself (+1 per Basic Attack, its own SP gain effects). SP gained on enemy break (e.g. Tenebrous Arcana's A2) counts too: each enemy is broken once (see below). ${benchBreakPerSp.value ? "Break per SP sorts the characters from least to most SP efficient; a character that costs less than ${SP_POSITIVE_BELOW} SP shows as \"SP positive\" at the end." : "Switch \"Break per\" to SP to see the break per SP spent."}`,
            `${levelsOnlyDescription.value} ${benchEnemyText.value} with 3000 DEF, weak to every element (+20% break gauge depletion) and a break gauge that never runs out, with one exception: the damage dealer's first hit on each enemy breaks it, so on-break effects (Weakness, follow-ups, SPD, SP, ...) trigger once per enemy, as in the damage charts. The enemy recovers right away, the way a broken enemy recovers at its turn start, and is never broken again. Every hit counts the full break value the game computes for it, the breaking hit included, so the bars show what the character removes from a gauge that never runs out, plus what its on-break effects add. They never act. Single-target and proximity skills aim at the middle enemy. ${AILMENT_TEXT} ${HP_TEXT}`,
            VARIANT_TEXT("an ailment on the enemies (its icon), the 100% crit battles (the crit icon), or both"),
            `The 100% crit bars: the same battles (the main one and each ailment one) with every unit of the team critting on every hit (base crit rate set to 100%), for kits that react to crits (on-crit effects, crit-consuming buffs). Crits themselves don't change the break value. Like the other extra bars, a crit bar only shows when it changes the result, and an ailment + crit bar only when it differs from both the ailment bar and the crit bar (otherwise it is folded into the one it matches).`,
        ],
        chart: buildBenchChart("break"),
        status: benchStatusText("break"),
        running: benchProgress.break.value.running,
    } : {
        kind: "attacker" as BenchChartKind,
        metrics: attackerMetrics(),
        metricIndex: benchMetricIndex.value,
        battleLength: benchAverageDmg.value,
        sectionClass: "bench-attacker-chart-section",
        filename: "attacker-strength-vs-average-attacker-battle-engine.png",
        title: `Damage dealer strength compared to the ${AVG_ATTACKER}`,
        fightType: true,
        desc: [
            `Damage each character deals as the damage dealer, compared to the ${AVG_ATTACKER} in the same spot: a generic Attacker with the average HP, ATK and DEF of the 5 star Attackers, the same for every role.`,
            `The ${AVG_ATTACKER} is the 0% line; 100% means double its damage.`,
            benchAverageDmg.value
                ? `Average Damage: ${benchAv()} AV (${benchTurns.value} turns) of battle on the game's battle code with infinite SP (topped up to 5 before every turn): ultimates as soon as they are ready and Battle Skill every turn (a few kits have their own play, e.g. Tenebrous Arcana uses her Basic Attack at 3 Magic), the other four units being filler units without gear. ${CRIT_TEXT} Only the damage dealer's own damage counts. ${RATE_TEXT(benchAv())}`
                : `Max Burst: the Ultimate with the damage dealer's own buffs and debuffs at full stacks and every hit a crit.`,
            levelsDescription.value,
            enemyDamageText(),
            VARIANT_TEXT("an ailment on the enemies (its icon); the character always plays as its own element and role"),
            AILMENT_TEXT,
            HP_TEXT,
            benchAverageDmg.value
                ? `Be aware: DoT poppers (e.g. Marigold Dadaism) need a team of DoT appliers and scale on the whole team's DoTs, not just their own; with filler units as the rest of the team their damage is not well reflected here.`
                : ``,
        ],
        chart: buildBenchChart("attacker"),
        status: benchStatusText("attacker"),
        running: benchProgress.attacker.value.running,
    },
])

const shareOptionsForBenchChart = (title: string) => () => ({
    title,
    backUrl: window.location.href,
})

// Click/tap tooltip for the bar chart (native `title` tooltips don't work on touch screens)
const activeBarTip = ref<{ id: string; text: string; x: number; y: number; below: boolean } | null>(null)

const closeBarTip = () => {
    activeBarTip.value = null
}

const toggleBarTip = (bar: { id: string; title: string }, e: MouseEvent) => {
    if (activeBarTip.value?.id === bar.id) {
        closeBarTip()
        return
    }

    const halfWidth = Math.min(150, window.innerWidth / 2 - 8) // half the tooltip's max width, keeps it fully on screen
    activeBarTip.value = {
        id: bar.id,
        text: bar.title,
        x: Math.min(Math.max(e.clientX, halfWidth + 8), window.innerWidth - halfWidth - 8),
        y: e.clientY,
        below: e.clientY < 110, // flip under the finger when too close to the top
    }
}

// The grid spans the browser's width (not the page column): centred when it fits, otherwise its left edge sits at the
// browser's left edge and the rest scrolls sideways. clientWidth leaves out the vertical scrollbar (100vw doesn't).
const viewportWidth = ref(document.documentElement.clientWidth)
const viewportObserver = new ResizeObserver(() => { viewportWidth.value = document.documentElement.clientWidth })

onMounted(() => {
    viewportObserver.observe(document.documentElement)
    document.addEventListener("click", closeBarTip)
    window.addEventListener("scroll", closeBarTip, true) // capture: also fires for the chart's own scroll
    window.addEventListener("resize", closeBarTip)
})

onBeforeUnmount(() => {
    viewportObserver.disconnect()
    document.removeEventListener("click", closeBarTip)
    window.removeEventListener("scroll", closeBarTip, true)
    window.removeEventListener("resize", closeBarTip)
})

const allElementValues = computed(() => Object.values(KiokuElement))
const displayedElements = computed(() => allElementValues.value.filter(el => !hiddenElements.value.includes(el)))

const valuesFor = (key: AxisKey): string[] => {
    if (key === "element") return displayedElements.value as string[]
    if (key === "role") return displayedVirtualRoles.value
    if (showUnowned.value) return ["5", "4", "3", "2", "1", "0", "-1"]
    return ["5", "4", "3", "2", "1", "0"]
}

const visibleXValues = computed(() => valuesFor(xAxisKey.value))
const visibleYValues = computed(() => valuesFor(yAxisKey.value))

const charMap = computed(() => {
    const xVals = visibleXValues.value
    const yVals = visibleYValues.value
    const xKey = xAxisKey.value
    const yKey = yAxisKey.value
    const chars = allChars.value

    const matchVal = (axisKey: AxisKey, val: string, c: typeof chars[0]): boolean => {
        if (axisKey === "element") return c.element === val
        if (axisKey === "ascension") return val === (c.enabled ? String(c.ascension) : "-1")
        return virtualRoleForChar(c) === val
    }

    const map = new Map<string, typeof chars>()

    for (const yVal of yVals) {
        for (const xVal of xVals) {
            for (const r of [3, 4, 5] as const) {
                const key = `${xVal}|${yVal}|${r}`
                map.set(key, chars.filter(c =>
                    c.rarity === r && matchVal(xKey, xVal, c) && matchVal(yKey, yVal, c)
                ))
            }
        }
    }
    return map
})

const getChars = (xVal: string, yVal: string, rarity: number) =>
    charMap.value.get(`${xVal}|${yVal}|${rarity}`) ?? []

const maxCharsPerRarityPerRow = computed(() => {
    const result: Record<string, Record<number, number>> = {}
    for (const yVal of visibleYValues.value) {
        result[yVal] = { 3: 0, 4: 0, 5: 0 }
        for (const xVal of visibleXValues.value) {
            for (const r of [3, 4, 5]) {
                const count = (charMap.value.get(`${xVal}|${yVal}|${r}`) ?? []).length
                if (count > result[yVal][r]) result[yVal][r] = count
            }
        }
    }
    return result
})

const maxCharsPerColumn = computed(() => {
    const result: Record<string, number> = {}
    for (const xVal of visibleXValues.value) {
        let max = 0
        for (const yVal of visibleYValues.value) {
            for (const r of [3, 4, 5] as const) {
                if (!shouldShow(r)) continue
                const count = (charMap.value.get(`${xVal}|${yVal}|${r}`) ?? []).length
                if (count > max) max = count
            }
        }
        result[xVal] = max
    }
    return result
})

const bandCols = (xVal: string): number => {
    const maxInColumn = maxCharsPerColumn.value[xVal] ?? 0
    return maxInColumn <= 1 ? 1 : 2
}

const bandRows = (yVal: string, rarity: number): number => {
    const maxInRow = maxCharsPerRarityPerRow.value[yVal]?.[rarity] ?? 0
    return Math.max(1, Math.ceil(maxInRow / 2))
}

const borderClass = (ch: Character): string => {
    return obtainBorderClass(ch.obtain)
}

const makeTitle = (ch: Character): string => {
    let title = `${ch.name}`
    if (!ch.isStandardChar) {
        title += ` - ${ch.obtain}`
    }
    return title
}

const exportOpts = { exportClass: "exporting" }

const shareOptionsForGrid = () => ({
    title: `${useFriendStore().getFormattedDisplayNamePossessive()} Kioku Grid`,
    backUrl: window.location.href,
})

const sheetRef = ref<InstanceType<typeof KiokuSheet> | null>(null)

const shareOptionsForSheet = () => ({
    title: `${useFriendStore().getFormattedDisplayNamePossessive()} Kioku Sheet`,
    backUrl: window.location.href,
})

// The bar charts scroll sideways on the page; the exported image shows the whole chart instead,
// never narrower than the section is on screen.
const chartExportOpts = (selector: string): ImageExportOptions => {
    const el = document.querySelector<HTMLElement>(selector)
    return {
        exportClass: "chart-exporting",
        // Runs before the export class widens the section, so this is its on-screen width.
        onBefore: () => { if (el) el.style.minWidth = `${el.offsetWidth}px` },
        onAfter: () => { el?.style.removeProperty("min-width") },
    }
}

// The bench only runs while its charts are shown; hiding them stops the workers.
// The damage dealer chart runs either its damage job or its break job, whichever it shows.
const benchKinds: BenchChartKind[] = ["support", "attacker", "break"]
watch([showBenchCharts, markedCharacters, levelsMode, multiAscensions, fightMode, benchSpeed, benchPrecalcReady, benchAttackerBreak], () => {
    if (!benchPrecalcReady.value) return
    for (const kind of benchKinds) {
        const shown = kind === "support" || (kind === "break") === benchAttackerBreak.value
        if (showBenchCharts.value && shown) runBench(kind)
        else stopBench(kind)
    }
}, { immediate: true })
</script>

<style scoped>
.bench-toggle-section {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.5rem;
}



.card {
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    padding: 0.65rem 1rem;
    margin-bottom: 0.6rem;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
}

.toolbar {
    justify-content: space-between;
}

.toolbar-left {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin: 0 auto;
}






.fight-mode-row {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
}

.fight-mode-label {
    font-size: 0.8rem;
    color: var(--muted);
}

.fight-mode-toggle {
    position: relative;
    display: inline-grid;
    grid-template-columns: repeat(var(--count, 3), minmax(0, 1fr));
    padding: 3px;
    border: 1px solid var(--border);
    border-radius: 20px;
    background: var(--panel);
}

.fight-mode-highlight {
    position: absolute;
    top: 3px;
    bottom: 3px;
    left: 3px;
    width: calc((100% - 6px) / var(--count, 3));
    border-radius: 16px;
    background: var(--accent-glow);
    border: 1px solid var(--border-strong);
    transition: transform 0.2s ease;
    z-index: 0;
}

.fight-mode-option {
    position: relative;
    z-index: 1;
    padding: 0.2rem 0.9rem;
    border: none;
    background: transparent;
    color: var(--muted);
    font-size: 0.8rem;
    font-family: inherit;
    cursor: pointer;
    border-radius: 16px;
    transition: color 0.12s;
    white-space: nowrap;
}

.fight-mode-option.active {
    color: var(--accent);
}

.axis-row {
    gap: 1.25rem;
}

.field {
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
    font-size: 0.85rem;
    align-items: flex-start;
}


.exporting {
    overflow: visible !important;
}

.grid-scroll.exporting {
    display: block !important;
    width: max-content !important;
    margin-left: 0 !important;
}

.er-grid {
    border-collapse: collapse;
    min-width: max-content;
    margin: 0 auto;
}

.options-bar {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.5rem;
    margin-bottom: 0.75rem;
}

.options-row {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    align-items: center;
    gap: 0.75rem;
}

.axis-select {
    background: rgba(255, 255, 255, 0.05);
    color: var(--text);
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: var(--radius-sm);
    padding: 0.25rem 0.4rem;
    font-size: 0.85rem;
    cursor: pointer;
}

.info-axis-label {
    font-size: 0.82rem;
    opacity: 0.7;
}

.ascension-header-label {
    display: block;
    text-align: center;
    font-size: 0.85rem;
    font-weight: bold;
    padding: 0.3rem 0.5rem;
}

.info-badge-img {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 1px;
}

.info-badge-icon {
    width: 16px;
    height: 16px;
    display: block;
}

.role-chip-inner {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
}

.role-chip-label {
    position: absolute;
    bottom: -2px;
    right: -4px;
    font-size: 0.5rem;
    font-weight: bold;
    background: rgba(0, 0, 0, 0.75);
    color: var(--text);
    border-radius: 3px;
    padding: 0 2px;
    line-height: 1.3;
    pointer-events: none;
}

.role-header-inner {
    position: relative;
    display: inline-flex;
    flex-direction: column;
    align-items: center;
    cursor: pointer;
}

.role-header-label {
    font-size: 0.7rem;
    font-weight: bold;
    color: var(--text);
    margin-top: 2px;
    line-height: 1;
}

.role-badge-inner {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 1px;
}

.role-badge-tag {
    font-weight: bold;
    line-height: 1;
    color: var(--text);
    right: 2px;
    position: absolute;
    top: 30%;
}

.chips-label {
    font-size: 0.78rem;
    opacity: 0.6;
}

.chip {
    display: flex;
    align-items: center;
    padding: 2px;
    background: rgba(255, 255, 255, 0.05);
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: 6px;
    cursor: pointer;
    opacity: 0.55;
    transition: opacity 0.15s, background 0.15s;
    color: inherit;
    font-size: inherit;
    gap: normal;
    user-select: auto;
}

.chip--visible {
    opacity: 1;
}

.chip--hidden {
    opacity: 0.3;
    filter: grayscale(60%);
}

.chip:hover {
    opacity: 1;
    background: rgba(255, 255, 255, 0.08);
}

.chip img {
    height: 28px;
    display: block;
}

.chip-all-label {
    height: 28px;
    width: 28px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 0.65rem;
    font-weight: 700;
    letter-spacing: 0.02em;
    color: var(--text);
}

.archetype-none-label {
    height: 28px;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0 8px;
    font-size: 0.75rem;
    font-weight: 600;
    color: var(--text);
}

.header-icon-btn {
    cursor: pointer;
    transition: opacity 0.15s, transform 0.15s;
}

.header-icon-btn:hover {
    opacity: 0.5;
    transform: scale(0.9);
}

.er-grid {
    border-collapse: collapse;
    min-width: max-content;
}

/* width / margin-left set inline (viewportWidth): the browser's full width; the table is centred in it by its
   margin: 0 auto and scrolls to the right when wider */
.grid-scroll {
    overflow-x: auto;
}

.corner-cell,
.header-cell {
    background: rgba(255, 255, 255, 0.05);
    padding: 0.4rem 0.5rem;
    border: 1px solid rgba(255, 255, 255, 0.08);
}

.header-icon {
    height: 50px;
    display: block;
    margin: 0 auto;
}

.rarity-band {
    --icon: 64px;
    --gap: 2px;
    --pad: 3px;
    display: grid;
    grid-template-columns: repeat(var(--band-cols, 2), var(--icon));
    padding: var(--pad) 4px;
    min-height: calc(var(--band-rows, 1) * var(--icon) + (var(--band-rows, 1) - 1) * var(--gap) + 4 * var(--pad));
    border-radius: 4px;
    box-sizing: border-box;
}

@media (max-width: 768px) {
    .rarity-band {
        grid-template-columns: repeat(1, var(--icon));
        min-height: calc(2 * var(--band-rows, 1) * var(--icon) + (var(--band-rows, 1) - 1) * var(--gap) + 4 * var(--pad));
    }
}

.rarity-5 {
    background: rgba(255, 215, 0, 0.07);
}

.rarity-4 {
    background: rgba(192, 132, 252, 0.07);
}

.rarity-3 {
    background: rgba(125, 211, 252, 0.07);
}

.char-thumb {
    display: contents;
}

.character-img-wrapper {
    position: relative;
    display: inline-block;
}

.character-img-wrapper>.avatar-slot {
    position: inherit;
}

.char-img {
    height: 60px;
    width: 60px;
    border-radius: 50%;
    display: block;
}

.char-img:hover {
    transform: scale(1.1);
}



.default-border {
    border: 2px solid transparent;
}

.level-badge {
    position: absolute;
    width: 25px;
    transform: translateX(-50%);
    background: rgba(0, 0, 0, 0.8);
    color: var(--text);
    font-size: 0.6rem;
    text-align: center;
    border-radius: 15rem;
    font-weight: bold;
}

.level-badge.low {
    color: pink;
}

.level-badge.mid {
    color: rgb(154, 149, 212);
}

.level-badge.high {
    color: palegreen;
}


.axis-info-badge {
    left: 22%;
    top: 0;
}

.archetype-icons {
    position: absolute;
    right: -2px;
    top: 0;
    display: grid;
    grid-auto-flow: column;
    grid-template-rows: repeat(4, auto);
    grid-auto-columns: 16px;
    direction: rtl;
    gap: 1px;
    z-index: 2;
    cursor: help;
}

.archetype-icon {
    width: 16px;
    height: 16px;
    display: block;
    background: rgba(0, 0, 0, 0.8);
    border-radius: 50%;
    filter: drop-shadow(0 0 1px rgba(0, 0, 0, 0.85));
}

.copy-btn {
    margin: 10px;
    padding: 0.6rem 1rem;
    background: rgba(255, 255, 255, 0.06);
    color: var(--text);
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 14px;
    cursor: pointer;
    transition: background 0.2s ease, border-color 0.2s ease, transform 0.15s ease;
}

.copy-btn:hover {
    background: rgba(255, 255, 255, 0.12);
    border-color: rgba(255, 209, 110, 0.35);
}

.gain-section {
    flex-direction: column;
    align-items: stretch;
    margin-top: 1rem;
}

.chart-export-toolbar {
    display: flex;
    justify-content: flex-end;
}

/* Image export of a bar chart: show the whole chart (no sideways scroll) and hide the toolbar. */
.gain-section.chart-exporting {
    width: max-content !important;
    max-width: none !important;
}

.chart-exporting .chart-export-toolbar {
    display: none;
}

/* Shared images only show the chart title, the active settings and the bars: no explanation/status/note text,
   no Recalculate button, and only the selected ascension chips. */
.chart-exporting .gain-desc,
.chart-exporting .gain-bar-options > button.filter-chip,
.chart-exporting .fight-mode-row > .filter-chip:not(.active) {
    display: none;
}

.chart-exporting .gain-scroll {
    overflow: visible;
    width: max-content;
    margin: 0 auto;
}

.gain-header {
    width: 100%;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 0.75rem;
}

.gain-desc,
.gain-empty {
    width: 100%;
    max-width: 50rem;
    margin: 0 auto;
    text-align: center;
    font-size: 0.8rem;
    color: var(--muted);
}

.gain-legend {
    width: 100%;
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.25rem 0.9rem;
    font-size: 0.75rem;
    color: var(--muted);
}

.gain-legend-item {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
}

.gain-legend-swatch {
    width: 10px;
    height: 10px;
    border-radius: 2px;
}

.gain-legend-swatch.striped,
.gain-col.variant .gain-bar {
    background-image: repeating-linear-gradient(45deg, rgba(255, 255, 255, 0.4) 0 3px, transparent 3px 6px);
}

.gain-legend-swatch.striped {
    background-color: var(--muted);
}

.gain-col.variant .gain-name {
    font-style: italic;
}

.gain-scroll {
    width: 100%;
    height: 500px;
    overflow-x: scroll;
}

.gain-chart {
    --track-height: 240px;
    display: flex;
    align-items: flex-start;
    width: max-content;
    margin: 0 auto;
    padding-top: 3.5rem;
}

.gain-col {
    width: 32px;
    display: flex;
    flex-direction: column;
    align-items: center;
    cursor: pointer;
}

.gain-track {
    position: relative;
    width: 100%;
    height: var(--track-height);
}

.gain-zero {
    position: absolute;
    left: 0;
    right: 0;
    height: 1px;
    background: var(--border-strong);
}

.gain-bar-wrap {
    position: absolute;
    left: 4px;
    right: 4px;
}

/* Beta charts fill in while they are computed: each new bar grows in from the zero line, and the others glide to
   their new size when the scale changes. */
.bench-col .gain-bar-wrap {
    transition: height 0.3s ease, top 0.3s ease, bottom 0.3s ease;
}

.bench-col .gain-bar {
    transform-origin: bottom;
    animation: bench-bar-in 0.4s ease-out;
}

.bench-col.negative .gain-bar {
    transform-origin: top;
}

.bench-col .gain-value {
    animation: bench-value-in 0.4s ease-out;
}

@keyframes bench-bar-in {
    from {
        transform: scaleY(0);
    }

    to {
        transform: scaleY(1);
    }
}

@keyframes bench-value-in {
    from {
        opacity: 0;
    }

    to {
        opacity: 1;
    }
}

@media (prefers-reduced-motion: reduce) {
    .bench-col .gain-bar-wrap {
        transition: none;
    }

    .bench-col .gain-bar,
    .bench-col .gain-value {
        animation: none;
    }
}

.gain-bar {
    width: 100%;
    height: 100%;
    min-height: 1px;
    border-radius: 3px 3px 0 0;
}

.gain-col:hover .gain-bar,
.gain-col.active .gain-bar {
    filter: brightness(1.25);
}

.gain-tip {
    position: fixed;
    z-index: 1000;
    width: max-content;
    max-width: min(300px, calc(100vw - 16px));
    padding: 0.4rem 0.6rem;
    transform: translate(-50%, calc(-100% - 12px));
    background: var(--panel);
    color: var(--text);
    border: 1px solid var(--border-strong);
    border-radius: var(--radius);
    box-shadow: 0 4px 14px rgba(0, 0, 0, 0.35);
    font-size: 0.8rem;
    line-height: 1.4;
    text-align: left;
    white-space: pre-line;
}

.gain-tip.below {
    transform: translate(-50%, 12px);
}

.gain-value {
    position: absolute;
    left: 50%;
    font-size: 0.72rem;
    white-space: nowrap;
    color: var(--text);
}

.gain-bar-wrap .gain-value {
    bottom: 100%;
    margin-bottom: 2px;
    transform: rotate(-45deg);
    transform-origin: left bottom;
}

.gain-bar-options {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    flex-direction: column;
}

.gain-name {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: flex-start;
    gap: 2px;
    margin-top: 0.35rem;
    width: 28px;
    transform: none;
}

.gain-char-icon,
.gain-tag-icon {
    width: 28px;
    height: 28px;
    object-fit: contain;
    display: block;
}

.gain-char-icon,
.gain-tag-icon {
    border-radius: 50%;
}

.gain-tag-split {
    position: relative;
    overflow: hidden;
}

.gain-tag-split img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: contain;
}

.gain-tag-split-lines {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
}

.gain-tag-split-lines line {
    stroke: rgba(255, 255, 255, 0.85);
    stroke-width: 1;
    vector-effect: non-scaling-stroke;
}

.gain-char-icon-wrap {
    position: relative;
    display: block;
}

.gain-sp {
    font-size: 0.6rem;
    line-height: 1;
    color: var(--muted);
    white-space: nowrap;
}

.gain-asc-badge {
    position: absolute;
    right: -4px;
    bottom: -3px;
    min-width: 12px;
    padding: 0 2px;
    white-space: nowrap;
    box-sizing: border-box;
    background: rgba(0, 0, 0, 0.8);
    color: var(--text);
    font-size: 0.55rem;
    font-weight: bold;
    line-height: 12px;
    text-align: center;
    border-radius: 6px;
    pointer-events: none;
}

.gain-asc-badge.low {
    color: pink;
}

.gain-asc-badge.mid {
    color: rgb(154, 149, 212);
}

.gain-asc-badge.high {
    color: palegreen;
}

.gain-break {
    /* same box as the tag icons (28px): a small icon over the number */
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    height: 28px;
    min-width: 28px;
    font-size: 0.6rem;
    font-weight: bold;
    line-height: 1;
    color: var(--text);
    white-space: nowrap;
}

.gain-break-icon {
    width: 12px;
    height: 12px;
    object-fit: contain;
    margin-bottom: 1px;
}

.gain-hp-heart {
    fill: #e2475e;
}

.gain-tag-icons {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
}
</style>
