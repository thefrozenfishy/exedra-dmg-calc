<template>
    <div class="setup-page page">
        <div v-if="character">
            <section class="toolbar card bulk-actions">
                <div class="selected-character-header">
                    <img :src="`/exedra-dmg-calc/kioku_images/${character.id}_thumbnail.png`" :alt="character.name"
                        class="selected-character-icon" />
                    <span class="crys-count-badge">{{ ownedCrysCount }} / {{ totalCrysCount }}</span>
                    <div class="selected-character-names">
                        <span class="selected-character-name">{{ character.name }}</span>
                        <span v-if="character.character_en" class="selected-character-name">{{ character.character_en
                        }}</span>
                    </div>
                    <button class="close-btn" title="Back to overview" @click="goBack">✖</button>
                </div>

                <div class="toolbar-right">
                    <span class="filters-heading">Filters</span>

                    <label class="chip" :class="{ active: hideOffElementalCrys }">
                        <input type="checkbox" v-model="hideOffElementalCrys" />
                        Hide off-elemental crystalis
                    </label>
                </div>

                <div class="mass-edit-panel" :class="{ disabled: !massEditSelection.size }">
                    <div class="mass-edit-header">
                        <span class="mass-edit-title">
                            Multi edit sub-crys
                            <span v-if="massEditSelection.size" class="mass-edit-count">({{ massEditSelection.size
                                }})</span>
                        </span>
                        <button v-if="massEditSelection.size" class="mass-edit-clear" @click="clearMassEditSelection">
                            Clear
                        </button>
                        <button v-else class="mass-edit-clear"
                            @click="massEditSelection = new Set(options.map(c => c.selectionAbilityMstId))">
                            Select all
                        </button>
                    </div>
                    <div class="mass-edit-enable-row">
                        <button class="mass-edit-enable-btn" :disabled="!massEditSelection.size"
                            @click="setEnabledForSelected(true)">
                            Enable selected
                        </button>
                        <button class="mass-edit-enable-btn" :disabled="!massEditSelection.size"
                            @click="setEnabledForSelected(false)">
                            Disable selected
                        </button>
                    </div>
                    <SubCrysBar :sub-crys="massEditSubCrys" :grouped-sub-crys="groupedSubCrys"
                        @update="applyMassEditSubCrys" />
                </div>
            </section>

            <section class="toolbar card">
                <span class="filters-heading">Image Share</span>
                <ImageActionsToolbar target=".crys-compact-card" :filename="compactFilename"
                    :share-options="shareOptionsForCompactCrys" :export-options="compactExportOpts" />
            </section>

            <div class="crys-grid">
                <div v-for="crys in options" :key="crys.selectionAbilityMstId" class="crys-card"
                    :class="{ disabled: !crys.enabled, offElement: offElementalCrys(crys) }">

                    <div class="mass-edit-toggle"
                        :class="{ checked: massEditSelection.has(crys.selectionAbilityMstId) }"
                        @click.stop="toggleMassEditSelection(crys.selectionAbilityMstId)">
                        <svg v-if="massEditSelection.has(crys.selectionAbilityMstId)" viewBox="0 0 16 16"
                            class="check-icon">
                            <path d="M3 8.5L6.2 11.7L13 4.5" fill="none" stroke="currentColor" stroke-width="2"
                                stroke-linecap="round" stroke-linejoin="round" />
                        </svg>
                    </div>

                    <div v-if="crys.enabled" class="use-index-selector">
                        <div v-for="i in 3" :key="i" class="use-index-box" :class="{ active: crys.useIndex === i }"
                            @click.stop="setUseIndex(crys.selectionAbilityMstId, i)">
                            {{ i }}
                        </div>
                    </div>

                    <div class="crys-header" @click="toggleCrys(crys.selectionAbilityMstId)">
                        <img :src="`/exedra-dmg-calc/selection_ability/${crys.resourceIconName}.png`" :alt="crys.name"
                            class="crys-image" :class="{ disabled: !crys.enabled }" />
                        <div class="details">
                            <span>{{ crys.name }}</span>
                            <span>{{ crys.description.replaceAll("<br>", "\n") }}</span>
                        </div>
                    </div>

                    <SubCrysBar :sub-crys="crys.subCrys" :grouped-sub-crys="groupedSubCrys"
                        @update="newSubCrys => updateSubCrys(crys.selectionAbilityMstId, newSubCrys)" />
                </div>
            </div>

            <div class="crys-compact-card">
                <div class="compact-header">
                    <img :src="`/exedra-dmg-calc/kioku_images/${character.id}_thumbnail.png`" :alt="character.name"
                        class="compact-character-icon" />
                    <div class="compact-character-names">
                        <span class="compact-character-name">{{ character.name }}</span>
                        <span v-if="character.character_en" class="compact-character-name-en">{{
                            character.character_en }}</span>
                    </div>
                    <span class="compact-crys-count">{{ ownedCrysCount }} / {{ totalCrysCount }}</span>
                </div>

                <div class="compact-list">
                    <div class="compact-list-header">
                        <span>Crystalis</span>
                        <span>Sub 1</span>
                        <span>Sub 2</span>
                        <span>Sub 3</span>
                    </div>

                    <div v-for="crys in options" :key="crys.selectionAbilityMstId" class="compact-row"
                        :class="{ disabled: !crys.enabled, offElement: offElementalCrys(crys) }">
                        <div class="compact-crys-name">
                            <img :src="`/exedra-dmg-calc/selection_ability/${crys.resourceIconName}.png`"
                                :alt="crys.name" class="compact-crys-icon" :class="{ disabled: !crys.enabled }" />
                            <span>{{ crys.name }}</span>
                        </div>

                        <div class="compact-subcrys">
                            <div v-for="(id, idx) in crys.subCrys.toSorted()" :key="idx" class="compact-subcrys-slot"
                                :class="{
                                    empty: !id,
                                    rare: subCrysTier(id) === 'rare',
                                    uncommon: subCrysTier(id) === 'uncommon'
                                }">
                                <span v-if="id" class="compact-subcrys-name">{{ subCrysById[id]?.name ?? '?' }}</span>
                                <span v-else class="compact-subcrys-empty">—</span>
                            </div>
                        </div>
                    </div>

                    <div v-if="!options.length" class="empty-state">
                        No relevant Crystalis for this Kioku.
                    </div>
                </div>
            </div>
        </div>
        <div v-else class="not-found-state">
            <p>That Kioku couldn't be found.</p>
            <button class="btn" @click="goBack">Back to overview</button>
        </div>
    </div>
</template>

<script setup lang="ts">
import { ref, computed, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { relevantCrys, getSubCrystalises, type CrystalisData } from '../types/KiokuTypes'
import { elementMap, KiokuElement } from '../types/enums'
import SubCrysBar from '../components/SubCrysBar.vue'
import ImageActionsToolbar from '../components/ImageActionsToolbar.vue'
import { useCharacterStore } from '../store/characterStore'
import { passiveDetails } from '../utils/skillData'
import { useSetting } from "../store/settingsStore"

function getCrysElement(crys: CrystalisData): KiokuElement | undefined {
    return elementMap[passiveDetails[crys.value1 * 100 + 1].element]
}

const route = useRoute()
const router = useRouter()
const store = useCharacterStore()

const characterId = ref(Number(route.query.character_id) || 0)
const hideOffElementalCrys = useSetting("hideOffElementalCrys", false)

const character = computed(() => store.characters.find(c => c.id === characterId.value))

const offElementalCrys = (crys: CrystalisData) => {
    const elem = getCrysElement(crys)
    if (elem) return elem !== character.value?.element
    return false
}

const subCrysFlatList = getSubCrystalises()

const groupedSubCrys = computed(() => {
    const groups: Record<string, { id: number; key: number; name: string; subs: typeof subCrysFlatList }> = {}
    for (const s of subCrysFlatList) {
        const key = s.selectionAbilityEffectId
        if (!groups[key]) groups[key] = { id: key, key: 0, name: "", subs: [] }
        groups[key].subs.push(s)
        if (s.rarity === 10) {
            groups[key].name = s.description
            groups[key].key = s.selectionAbilityMstId
        }
    }
    return Object.values(groups)
})

const subCrysById = computed(() => {
    const map: Record<number, CrystalisData> = {}
    for (const s of subCrysFlatList) {
        map[s.selectionAbilityMstId] = s
    }
    return map
})

function subCrysTier(id: number): 'rare' | 'uncommon' | 'common' {
    if (!id) return 'common'
    const rarity = subCrysById.value[id]?.rarity
    if (rarity == null) return 'common'
    if ([9, 10].includes(rarity)) return 'rare'
    if ([6, 7, 8].includes(rarity)) return 'uncommon'
    return 'common'
}

const options = computed(() => {
    if (!characterId.value || !character.value) return []
    return relevantCrys(characterId.value).map(c => {
        const selection = character.value!.crysOptions[c.selectionAbilityMstId]
        return {
            ...c,
            enabled: selection?.enabled ?? false,
            useIndex: selection?.useIndex ?? 0,
            subCrys: selection?.subCrys?.length === 3 ? selection.subCrys : [0, 0, 0],
        }
    })
        .filter(c => !hideOffElementalCrys.value || !offElementalCrys(c))
        .sort((a, b) => b.rarity - a.rarity || b.sortOrder - a.sortOrder)
})

const totalCrysCount = computed(() => characterId.value ? relevantCrys(characterId.value).length : 0)
const ownedCrysCount = computed(() => {
    if (!characterId.value || !character.value) return 0
    return relevantCrys(characterId.value).filter(c => character.value!.crysOptions[c.selectionAbilityMstId]?.enabled).length
})

const compactFilename = computed(() => {
    const label = character.value?.character_en || character.value?.name || 'kioku'
    return `${label.replace(/[^a-z0-9]+/gi, '_')}_crys.png`
})

const shareOptionsForCompactCrys = () => ({
    title: `${character.value?.character_en || character.value?.name} Crystalis Progress`,
    backUrl: window.location.href,
})

const compactExportOpts = {
    exportClass: "exporting",
}

function updateSubCrys(effectId: number, newSubCrys: number[]) {
    const char = character.value
    if (!char) return

    store.updateChar({
        ...char,
        crysOptions: {
            ...char.crysOptions,
            [effectId]: { ...char.crysOptions[effectId], subCrys: newSubCrys },
        },
    })
}

const toggleCrys = (effectId: number) => {
    const char = character.value
    if (!char) return
    const current = char.crysOptions[effectId]
    store.updateChar({
        ...char,
        crysOptions: {
            ...char.crysOptions,
            [effectId]: {
                ...current,
                enabled: !current?.enabled,
                subCrys: current?.subCrys?.length === 3 ? current.subCrys : [0, 0, 0],
            },
        },
    })
}

const massEditSelection = ref<Set<number>>(new Set())
const massEditSubCrys = ref<number[]>([0, 0, 0])

function toggleMassEditSelection(effectId: number) {
    const next = new Set(massEditSelection.value)
    if (next.has(effectId)) next.delete(effectId)
    else next.add(effectId)
    massEditSelection.value = next
}

function clearMassEditSelection() {
    massEditSelection.value = new Set()
    massEditSubCrys.value = [0, 0, 0]
}

function setEnabledForSelected(enabled: boolean) {
    const char = character.value
    if (!char || !massEditSelection.value.size) return

    const updatedOptions = { ...char.crysOptions }
    for (const effectId of massEditSelection.value) {
        const current = updatedOptions[effectId]
        updatedOptions[effectId] = {
            ...current,
            enabled,
            subCrys: current?.subCrys?.length === 3 ? current.subCrys : [0, 0, 0],
        }
    }
    store.updateChar({ ...char, crysOptions: updatedOptions })
}

function applyMassEditSubCrys(newSubCrys: number[]) {
    const char = character.value
    if (!char || !massEditSelection.value.size) {
        massEditSubCrys.value = [0, 0, 0]
        return
    }

    const prev = massEditSubCrys.value
    const targetSlot = newSubCrys.findIndex((id, idx) => id !== prev[idx])
    if (targetSlot === -1) return

    const pickedId = newSubCrys[targetSlot]
    const siblingIds = pickedId !== 0
        ? (groupedSubCrys.value.find(g => g.subs.some(s => s.selectionAbilityMstId === pickedId))
            ?.subs.map(s => s.selectionAbilityMstId) ?? [pickedId])
        : []

    const updatedOptions = { ...char.crysOptions }
    for (const effectId of massEditSelection.value) {
        const current = updatedOptions[effectId]
        const existing = current?.subCrys?.length === 3 ? current.subCrys : [0, 0, 0]

        const shouldRemove = pickedId !== 0 && existing[targetSlot] === pickedId
        const cleared = existing.map(id => siblingIds.includes(id) ? 0 : id)
        if (!shouldRemove && pickedId !== 0) cleared[targetSlot] = pickedId
        if (pickedId === 0) cleared[targetSlot] = 0

        updatedOptions[effectId] = { ...current, subCrys: cleared }
    }

    store.updateChar({ ...char, crysOptions: updatedOptions })

    massEditSubCrys.value = newSubCrys
}

const setUseIndex = (effectId: number, useIndex: number) => {
    const char = character.value
    if (!char) return
    for (const crys of Object.values(char.crysOptions)) {
        if (crys.useIndex === useIndex) crys.useIndex = 0
    }
    char.crysOptions[effectId].useIndex = useIndex
}

function goBack() {
    router.push({ path: '/character-crys' })
}
</script>

<style scoped>
.crys-count-badge {
    font-size: 0.62rem;
    color: var(--accent-soft);
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 0.05rem 0.4rem;
    white-space: nowrap;
    flex-shrink: 0;
}

.setup-page {
    max-width: 1100px;
    margin: 0 auto;
    padding: 0 0 4rem;
}

.page {
    padding: 12px;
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
    gap: 0.5rem;
}

.toolbar {
    justify-content: space-between;
}

.toolbar-right {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin-left: auto;
}

.chip {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
    padding: 0.2rem 0.6rem;
    border: 1px solid var(--border);
    border-radius: 20px;
    font-size: 0.8rem;
    cursor: pointer;
    color: var(--muted);
    transition: background 0.12s, border-color 0.12s, color 0.12s;
    user-select: none;
}

.chip input {
    display: none;
}

.chip.active {
    background: var(--accent-glow);
    border-color: var(--border-strong);
    color: var(--accent);
}

.filters-heading {
    font-size: 0.68rem;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--muted);
    margin-right: 0.25rem;
    flex-shrink: 0;
    opacity: 0.7;
}

.bulk-actions {
    align-items: flex-start;
    gap: 8px;
}

.selected-character-header {
    display: flex;
    align-items: center;
    gap: 0.5rem;
}

.selected-character-icon {
    width: 40px;
    height: 40px;
    object-fit: contain;
    border-radius: 50%;
}

.selected-character-names {
    display: flex;
    flex-direction: column;
    line-height: 1.2;
}

.selected-character-name {
    font-weight: 600;
    color: var(--text);
}

.close-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    padding: 0;
    border: 1px solid var(--border);
    border-radius: 50%;
    background: none;
    color: var(--muted);
    font-size: 0.7rem;
    line-height: 1;
    cursor: pointer;
    transition: border-color 0.15s, color 0.15s, background 0.15s;
}

.close-btn:hover {
    color: var(--danger);
    border-color: var(--danger);
    background: rgba(255, 255, 255, 0.05);
}

.mass-edit-panel {
    margin-left: auto;
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-width: 220px;
    padding: 8px 10px;
    border-radius: 6px;
    border: 1px solid rgba(246, 214, 130, 0.35);
    background: rgba(246, 214, 130, 0.06);
    transition: opacity 0.15s, border-color 0.15s;
}

.mass-edit-panel.disabled {
    opacity: 0.5;
    border-color: rgba(255, 255, 255, 0.10);
    background: rgba(255, 255, 255, 0.02);
}

.mass-edit-panel.disabled :deep(.subcrys-bar) {
    pointer-events: none;
}

.mass-edit-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
}

.mass-edit-title {
    font-size: 0.8em;
    font-weight: 600;
    letter-spacing: 0.02em;
    opacity: 0.85;
}

.mass-edit-count {
    font-weight: 400;
    opacity: 0.7;
}

.mass-edit-clear {
    background: none;
    border: none;
    color: inherit;
    opacity: 0.6;
    font-size: 0.78em;
    cursor: pointer;
    text-decoration: underline;
    padding: 0;
}

.mass-edit-clear:hover {
    opacity: 1;
}

.mass-edit-enable-row {
    display: flex;
    gap: 6px;
}

.mass-edit-enable-btn {
    flex: 1;
    padding: 5px 8px;
    border-radius: 5px;
    border: 1px solid rgba(255, 255, 255, 0.18);
    background: rgba(255, 255, 255, 0.04);
    color: inherit;
    font-size: 0.76em;
    font-weight: 500;
    cursor: pointer;
    transition: border-color 0.15s, background 0.15s, opacity 0.15s;
}

.mass-edit-enable-btn:not(:disabled):hover {
    border-color: rgba(246, 214, 130, 0.55);
    background: rgba(246, 214, 130, 0.14);
}

.mass-edit-enable-btn:disabled {
    opacity: 0.4;
    cursor: default;
}

.mass-edit-toggle {
    position: absolute;
    top: 8px;
    left: 8px;
    width: 18px;
    height: 18px;
    border-radius: 4px;
    border: 1px solid rgba(255, 255, 255, 0.3);
    background: rgba(255, 255, 255, 0.04);
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1;
    transition: border-color 0.15s, background 0.15s;
}

.mass-edit-toggle:hover {
    border-color: rgba(246, 214, 130, 0.6);
}

.mass-edit-toggle.checked {
    background: rgba(246, 214, 130, 0.75);
    border-color: rgba(246, 214, 130, 0.95);
}

.check-icon {
    width: 12px;
    height: 12px;
    color: #1c1c24;
}

.crys-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 12px;
    margin-top: 16px;
}

@media (max-width: 768px) {
    .crys-grid {
        grid-template-columns: repeat(2, 1fr);
    }
}

@media (max-width: 480px) {
    .crys-grid {
        grid-template-columns: 1fr;
    }
}

.crys-card {
    border: 1px solid rgba(255, 255, 255, 0.10);
    border-radius: 6px;
    padding: 10px;
    background: rgba(255, 255, 255, 0.01);
    transition: border-color 0.15s;

    position: relative;
    display: flex;
    flex-direction: column;
}

.crys-card:not(.disabled) {
    background: rgba(255, 255, 255, 0.05);
    border-color: rgba(255, 255, 255, 0.45);
}

.crys-card.offElement {
    background: rgba(80, 18, 24, 0.08);
}

.crys-card.offElement:not(.disabled) {
    background: rgba(80, 18, 24, 0.18);
}

.crys-header {
    display: flex;
    flex: 1;
    align-items: center;
    gap: 8px;
    cursor: pointer;
    user-select: none;
}

.crys-image {
    width: 64px;
    height: 64px;
    object-fit: contain;
    flex-shrink: 0;
    margin: -5px;
}

.crys-image.disabled {
    opacity: 0.3;
}

.use-index-selector {
    position: absolute;
    top: 8px;
    right: 8px;

    display: flex;
    flex-direction: column;
    gap: 4px;
}

.use-index-box {
    width: 22px;
    height: 14px;

    display: flex;
    align-items: center;
    justify-content: center;

    border-radius: 4px;

    font-size: 0.75em;
    cursor: pointer;
    user-select: none;
}

.use-index-box:hover {
    background: rgba(255, 209, 110, 0.28);
}

.use-index-box.active {
    background: rgba(255, 209, 110, 0.72);
    border-color: rgba(255, 209, 110, 0.95);
    font-weight: 600;
}

.crys-card :deep(.subcrys-bar) {
    margin-top: auto;
    padding-top: 8px;
}

.details {
    padding-right: 20px;
}

.details> :first-child {
    font-size: 0.85em;
}

.details> :last-child {
    white-space: pre-line;
}

.btn {
    border-radius: 14px;
    border: 1px solid rgba(255, 255, 255, 0.08);
    padding: 0.4em 0.9em;
    font-size: 0.85rem;
    font-weight: 600;
    font-family: inherit;
    background: rgba(255, 255, 255, 0.08);
    color: var(--text);
    cursor: pointer;
    transition: background 0.2s ease, border-color 0.2s ease;
}

.btn:hover {
    background: rgba(255, 255, 255, 0.14);
    border-color: var(--border-strong);
}

.not-found-state {
    padding: 3rem 1rem;
    text-align: center;
    color: var(--muted);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1rem;
}

.crys-compact-card {
    width: 580px;
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    display: none;
}

.crys-compact-card.exporting {
    display: block;
    width: 900px;
}

.compact-header {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    padding: 0.7rem 1rem;
    border-bottom: 1px solid var(--border-strong);
    background: rgba(255, 255, 255, 0.03);
}

.compact-character-icon {
    width: 36px;
    height: 36px;
    object-fit: contain;
    border-radius: 50%;
    flex-shrink: 0;
}

.compact-character-names {
    display: flex;
    flex-direction: column;
    line-height: 1.2;
    flex: 1;
    min-width: 0;
}

.compact-character-name {
    font-weight: 600;
    color: var(--text);
    font-size: 0.95rem;
}

.compact-character-name-en {
    font-size: 0.74rem;
    color: var(--muted);
}

.compact-crys-count {
    font-size: 0.72rem;
    color: var(--accent-soft);
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 0.1rem 0.5rem;
    white-space: nowrap;
    flex-shrink: 0;
}

.compact-list {
    display: flex;
    flex-direction: column;
}

.compact-list-header {
    display: grid;
    grid-template-columns: 150px repeat(3, 1fr);
    gap: 0.5rem;
    padding: 0.3rem 0.9rem;
    font-size: 0.6rem;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--muted);
    opacity: 0.7;
    border-bottom: 1px solid var(--border-strong);
}

.compact-row {
    display: grid;
    grid-template-columns: 150px repeat(3, 1fr);
    align-items: center;
    gap: 0.5rem;
    padding: 0.4rem 0.9rem;
    border-bottom: 1px solid var(--border);
    background: rgba(255, 255, 255, 0.02);
    transition: opacity 0.15s;
}

.compact-row:last-child {
    border-bottom: none;
}

.compact-row.offElement {
    background: rgba(80, 18, 24, 0.10);
}

.compact-row.disabled {
    opacity: 0.55;
}

.compact-crys-name {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    font-size: 0.8rem;
    font-weight: 600;
    color: var(--text);
    min-width: 0;
}

.compact-crys-name span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.compact-crys-icon {
    width: 26px;
    height: 26px;
    object-fit: contain;
    flex-shrink: 0;
}

.compact-crys-icon.disabled {
    opacity: 0.35;
    filter: grayscale(0.8);
}

/* Makes the 3 subcrys slots direct grid children of .compact-row,
   so they line up under the Sub 1 / Sub 2 / Sub 3 header columns. */
.compact-subcrys {
    display: contents;
}

.compact-subcrys-slot {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 24px;
    padding: 0 0.4rem;
    border-radius: 5px;
    border: 1px solid rgba(255, 255, 255, 0.15);
    background: rgba(255, 255, 255, 0.04);
    font-size: 0.68rem;
    color: var(--text);
    min-width: 0;
}

.compact-subcrys-slot.rare {
    border-color: rgba(246, 214, 130, 0.45);
    background: rgba(246, 213, 130, 0.3);
}

.compact-subcrys-slot.uncommon {
    border-color: rgba(194, 130, 246, 0.45);
    background: rgba(158, 124, 209, 0.3);
}

.compact-subcrys-slot.empty {
    color: var(--muted);
}

.compact-subcrys-name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.compact-subcrys-empty {
    opacity: 0.3;
}
</style>
