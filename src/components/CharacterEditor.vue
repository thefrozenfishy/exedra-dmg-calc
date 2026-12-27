<template>
    <CharacterSelector :selected="slot.main" @select="(member: Character) => setMain(index, member)" />

    <div v-if="slot.main" class="stats">
        <StatInputs :member="slot.main" :isSupport="false" @update="setMain(index, $event)" />
    </div>

    <div v-if="extraData" class="stats helper" :title="formatSpdBuffs(extraData.currSpdBuffs)">
        <div class="stat">
            Spd: {{ round(extraData.spd) }} ({{ extraData.baseSpd }}
            <span style="color: aqua">+ {{ round(extraData.spd - extraData.baseSpd) }}</span>)
        </div>
        <div v-if="extraData.secondsLeft > 0.001 || extraData.secondsLeft === 0" class="stat"
            title="AV the girl will have at the start of the match">
            Initial AV: {{ round(extraData.secondsLeft) }}
        </div>
        <div class="not-zero-but-zero" v-else
            title="Due to floating point precision error this will lose the 0 AV race, reorder your speed buffs!">
            Initial AV: Barely not 0!</div>
        <div class="stat" title="How much AA will be required to bring the girl to 0 AV">
            AA needed to act: {{ round(extraData.distanceLeft / 100) }}
        </div>
        <div class="stat" title="What AV the char will reset to after doing their action given their current spd">
            AV after move: {{ round(10_000 / extraData.spd) }}
        </div>
        <div class="stat" title="Base atk, using for Mabayu targetting and being the main contributor to dmg">
            Base atk: {{ round(extraData.atk) }}
        </div>
    </div>

    <div v-if="slot.main" class="stats">
        <div>
            Portrait:
            <!-- the chosen portrait as a card (image, name, lock, remove); none: the search box -->
            <div v-if="slot.main.portrait && portraits[slot.main.portrait]" class="ed-card has-lock" :title="portraitTitle(slot.main.portrait)">
                <LockToggle :locked="!!slot.portraitLocked"
                    lock-title="Lock this portrait (kept when finding best attacker loadout)"
                    unlock-title="Unlock this portrait" @toggle="slot.portraitLocked = !slot.portraitLocked" />
                <img :src="portraitImage(slot.main.portrait)" alt="" class="ed-card-img" />
                <span class="ed-card-name">{{ slot.main.portrait }}</span>
                <button type="button" class="ed-x" title="Remove this portrait" @click="slot.main.portrait = ''; slot.portraitLocked = false">×</button>
            </div>
            <PortraitSelector v-else v-model="slot.main.portrait" :element="slot.main.element" />
        </div>

        <div>
            Crystalis:
            <div class="crys-section">
                <div v-for="slotIndex in 3" :key="slotIndex" class="crys-slot">
                    <!-- the chosen crystalis as a card (icon, name, lock, remove); none: the search box -->
                    <div v-if="getSelectedCrys(slotIndex)" class="ed-card has-lock" :class="{ locked: isCrysLocked(slotIndex) }"
                        :title="crysTitle(getSelectedCrys(slotIndex))">
                        <LockToggle :locked="isCrysLocked(slotIndex)"
                            lock-title="Lock this crys (forced when finding best attacker loadout)"
                            unlock-title="Unlock this crys" @toggle="toggleCrysLock(slotIndex)" />
                        <img v-if="crystalises[getSelectedCrys(slotIndex)]" :src="crysImage(getSelectedCrys(slotIndex))" alt="" class="ed-card-img" />
                        <span class="ed-card-name">{{ crystalises[getSelectedCrys(slotIndex)]?.name ?? '?' }}</span>
                        <button type="button" class="ed-x" title="Remove this crystalis" @click="setCrys(slotIndex, 0)">×</button>
                    </div>
                    <CrysSelector v-else :character-id="slot.main.id" :model-value="0"
                        placeholder="+ crystalis…" @update:model-value="id => setCrys(slotIndex, id)" include-low-rarity
                        :character-element="slot.main.element" />
                    <SubCrysBar v-if="getSelectedCrys(slotIndex)" :sub-crys="getSubCrys(slotIndex)"
                        :grouped-sub-crys="groupedSubCrys"
                        @update="newSubCrys => updateSubCrys(slotIndex, newSubCrys)" />
                </div>
            </div>
        </div>

    </div>
    <div v-if="!extraData || keepOverrides">
        <h3>Effect Overrides</h3>
        <div class="team-page">
            <div key="buffMultReduction">
                <label>Buff Bonus Reduction (%):
                    <div class="input-with-clear">
                        <input type="number" v-model.number="slot.buffMultReduction" @change="applyBuff" />
                        <button class="clear-btn" @click="clearBuff" v-if="slot.buffMultReduction != null">✖</button>
                    </div>
                </label>
            </div>
            <div key="buffMultReduction">
                <label>Debuff Bonus Reduction (%):
                    <div class="input-with-clear">
                        <input type="number" v-model.number="slot.debuffMultReduction" @change="applyDebuff" />
                        <button class="clear-btn" @click="clearDebuff"
                            v-if="slot.debuffMultReduction != null">✖</button>
                    </div>
                </label>
            </div>
        </div>
    </div>

    <div v-if="slot.main" class="support-section">
        <h3>Support</h3>
        <div class="lock-wrap">
            <LockToggle v-if="slot.support" :locked="!!slot.supportLocked"
                lock-title="Lock this support (kept when finding best attacker loadout)"
                unlock-title="Unlock this support" @toggle="slot.supportLocked = !slot.supportLocked" />
            <CharacterSelector :selected="slot.support" :main="slot.main"
                @select="(member: Character) => setSupport(index, member)" />
        </div>
    </div>

    <div v-if="slot.support" class="stats">
        <StatInputs :member="slot.support" :isSupport="true" @update="setSupport(index, $event)" />
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { TeamSlot } from '../types/BestTeamTypes';
import CharacterSelector from './CharacterSelector.vue'
import PortraitSelector from './PortraitSelector.vue';
import SubCrysBar from './SubCrysBar.vue'
import CrysSelector from './CrysSelector.vue'
import StatInputs from './StatInputs.vue'
import LockToggle from './LockToggle.vue'
import { Character, TeamSnapshot, getSubCrystalises, getPortraitDescription } from '../types/KiokuTypes'
import { crystalises, portraits } from '../utils/helpers'

// the chosen portrait / crystalis cards: their images and descriptions (as the selectors show them)
const portraitImage = (p: string) => portraits[p] ? `/exedra-dmg-calc/portrait_images/${portraits[p].resourceName}_thumbnail.png` : ''
const portraitTitle = (p: string) => portraits[p] ? `${p}\n${getPortraitDescription(portraits[p])}` : p
const crysImage = (id: number) => `/exedra-dmg-calc/selection_ability/${crystalises[id]?.resourceIconName}.png`
const crysTitle = (id: number) => crystalises[id] ? `${crystalises[id].name}\n${String(crystalises[id].description ?? '').replace(/<br>/g, ' ')}` : ''

const round = (spd: number) => spd.toFixed(2)

const formatSpdBuffs = (buffs: [number, string, string?][]) => buffs.map(buff => `${round(buff[0])} given by "${buff[1]}" applied by ${buff[2] ?? "UNKNOWN"}`).join("\n")
const subCrysFlatList = getSubCrystalises()

const groupedSubCrys = computed(() => {
    const groups: Record<string, { id: number; key: number; name: string; subs: typeof subCrysFlatList }> = {}
    for (const s of subCrysFlatList) {
        const key = s.selectionAbilityEffectId
        if (!groups[key]) groups[key] = { id: key, key: 0, name: '', subs: [] }
        groups[key].subs.push(s)
        if (s.rarity === 10) {
            groups[key].name = s.description
            groups[key].key = s.selectionAbilityMstId
        }
    }
    return Object.values(groups)
})

function updateSubCrys(slotIndex: number, newSubCrys: number[]) {
    const crys = getSelectedCrysData(slotIndex)
    if (!crys) return

    crys.subCrys = newSubCrys
}

const props = defineProps<{
    index: number
    slot: TeamSlot
    extraData?: TeamSnapshot
    /** Show the effect overrides even with extraData (the PvE Simulator: its battle stats and the overrides) */
    keepOverrides?: boolean
    setMain: (index: number, member: Character) => void
    setSupport: (index: number, member: Character) => void
}>()

function applyBuff() {
    props.slot.buffMultReduction = Number(props.slot.buffMultReduction ?? 0)
}

function applyDebuff() {
    props.slot.debuffMultReduction = Number(props.slot.debuffMultReduction ?? 0)
}

function clearBuff() {
    props.slot.buffMultReduction = undefined
}

function clearDebuff() {
    props.slot.debuffMultReduction = undefined
}
function getSelectedCrys(slotIndex: number) {
    if (!props.slot.main) {
        return 0
    }

    const entry = Object.entries(props.slot.main.crysOptions)
        .find(([, c]) => c.useIndex === slotIndex)

    return entry ? Number(entry[0]) : 0
}

function setCrys(slotIndex: number, newId: number) {
    if (!props.slot.main) {
        return
    }

    Object.values(props.slot.main.crysOptions).forEach(c => {
        if (c.useIndex === slotIndex) {
            c.useIndex = 0
        }
    })

    if (newId === 0) {
        return
    }

    Object.values(props.slot.main.crysOptions).forEach(c => {
        if (c.useIndex !== slotIndex && c.useIndex !== 0) {
            const id = Object.entries(props.slot.main!.crysOptions)
                .find(([, v]) => v === c)?.[0]

            if (Number(id) === newId) {
                c.useIndex = 0
            }
        }
    })

    props.slot.main.crysOptions[newId].useIndex = slotIndex
    props.slot.main.crysOptions[newId].locked = false
}

function getSelectedCrysData(slotIndex: number) {
    if (!props.slot.main) {
        return undefined
    }

    const crysId = getSelectedCrys(slotIndex)

    if (!crysId) {
        return undefined
    }

    return props.slot.main.crysOptions[crysId]
}

function getSubCrys(slotIndex: number): number[] {
    const crys = getSelectedCrysData(slotIndex)

    if (!crys) {
        return []
    }

    if (!crys.subCrys || crys.subCrys.length !== 3) {
        crys.subCrys = [4034, 4044, 4054]
    }

    return crys.subCrys
}

function isCrysLocked(slotIndex: number): boolean {
    return !!getSelectedCrysData(slotIndex)?.locked
}

function toggleCrysLock(slotIndex: number) {
    const crys = getSelectedCrysData(slotIndex)
    if (!crys) return
    crys.locked = !crys.locked
}
</script>

<style scoped>
.not-zero-but-zero {
    color: var(--accent-soft);
    text-decoration: underline;
    text-underline-offset: 2px;
}

.ed-card {
    align-items: center;
    background: var(--accent-glow);
    border: 1px solid var(--border-strong);
    border-radius: 8px;
    box-sizing: border-box;
    display: flex;
    font-size: 0.78rem;
    gap: 0.35rem;
    padding: 0.15rem 0.3rem;
    position: relative; /* LockToggle sits on the card's top left corner */
    text-align: left;
    width: 100%;
}

.ed-card.has-lock {
    margin-left: 0.45rem;
    padding-left: 1rem;
    width: calc(100% - 0.45rem);
}

.ed-card.locked {
    background: var(--accent-glow-strong);
    border-color: var(--accent);
}

.ed-card-img {
    border-radius: 4px;
    flex: none;
    height: 26px;
    object-fit: cover;
    width: 26px;
}

.ed-card-name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

/* a small remove button (not the page's big button style) */
.ed-x {
    background: none !important;
    border: none !important;
    box-shadow: none !important;
    color: var(--muted);
    cursor: pointer;
    flex: none;
    font-size: 1rem;
    line-height: 1;
    margin: 0 !important;
    min-width: 0 !important;
    padding: 0 0.15rem !important;
    width: auto !important;
}

.ed-x:hover {
    color: var(--danger);
}

.crys-section {
    width: 100%;
}

.crys-slot {
    width: 100%;
    display: block;
}

.crys-main-wrap,
.lock-wrap {
    position: relative;
    width: 100%;
}

.helper {
    cursor: help;
}

.support-section {
    margin-top: 1rem;
    padding-top: 0.5rem;
    border-top: 1px dashed #999;
}

.input-with-clear {
    display: flex;
    position: relative;
    align-items: center;
    gap: 2rem;
}

.crys-slot :deep(.subcrys-bar) {
    margin-top: 4px;
    padding-left: 0.5rem;
}

.crys-slot :deep(.subcrys-pill) {
    height: 26px;
    padding: 0 6px;
}
</style>
