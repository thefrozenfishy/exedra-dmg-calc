<template>
    <div class="setup-page ascension-list">
        <h1 class="page-title">Your Kioku</h1>

        <div v-if="isReadonly || isViewingBannerOpen" class="viewing-banner">
            <span class="viewing-label">Viewing:</span>
            <FriendPickerBadge hide-self side="left" :current-code="viewingFriendCode" placeholder="Select a friend…"
                @pick="switchToFriend" />
            <router-link :to="{
                path: '/account-compare',
                query: {
                    left: friendCode,
                    right: viewingFriendCode,
                }
            }" class="compare-to-own" title="Compare with your own kioku">
                Compare
            </router-link>
            <router-link :to="{ path: '/my-kioku' }" class="back-to-own" title="View own kioku">
                ← Your Kioku
            </router-link>
        </div>
        <div v-else class="viewing-banner-own">
            <span class="viewing-own-label">Your Kioku</span>
            <button class="view-friend-btn" @click="isViewingBannerOpen = true">
                View Friend's Kioku
            </button>
        </div>

        <section class="toolbar card">
            <div class="toolbar-left">
                <ImageActionsToolbar target=".ascension-table" filename="ascension.png" :export-options="exportOpts"
                    :share-options="shareOptionsForAscensionList" :share-handler="generateAscensionShareUrl"
                    share-label="Share page">
                </ImageActionsToolbar>
            </div>
        </section>

        <CrysDataImport v-if="!isReadonly" />

        <section class="filters card">
            <span class="filters-heading">Roster</span>

            <label class="chip" :class="{ active: show3stars }">
                <input type="checkbox" v-model="show3stars" /> ★★★
            </label>
            <label class="chip" :class="{ active: show4stars }">
                <input type="checkbox" v-model="show4stars" /> ★★★★
            </label>
            <label class="chip" :class="{ active: showUnowned }">
                <input type="checkbox" v-model="showUnowned" /> Unowned
            </label>
            <label class="chip" :class="{ active: showLimiteds }">
                <input type="checkbox" v-model="showLimiteds" /> Limiteds
            </label>
            <label class="chip" :class="{ active: showStandards }">
                <input type="checkbox" v-model="showStandards" /> Standards
            </label>
            <label v-if="showOffElementalOnesOption" class="chip" :class="{ active: showOffElementalOnes }">
                <input type="checkbox" v-model="showOffElementalOnes" /> Off-elemental crys in count
            </label>
        </section>

        <section class="filters card">
            <span class="filters-heading">Display</span>

            <label class="chip" :class="{ active: showLevels }">
                <input type="checkbox" v-model="showLevels" /> Magic &amp; Special levels
            </label>
            <label style="cursor: help;" class="chip" :class="{ active: showWishlistPriority }" title="Wishlist wizard marks a suggested priority for Kioku Ascensions, 
take this as a guideline rather than an absolute. 
Green numbers indicate very strong ascensions for your account, 
From the six yellow numbers choose the three you think you have the most use for.">
                <NewBadge id="wishlist-helper" />
                <input type="checkbox" v-model="showWishlistPriority" /> Wishlist Wizard
            </label>
            <label class="chip" :class="{ active: showHearts }">
                <input type="checkbox" v-model="showHearts" /> Heartphial levels
            </label>
            <label class="chip" :class="{ active: showDupes }">
                <input type="checkbox" v-model="showDupes" /> Dupes/+500s
            </label>
            <label class="chip" :class="{ active: showCrys }">
                <input type="checkbox" v-model="showCrys" /> Crys counter
            </label>
            <label class="chip" :class="{ active: highlightCompleted }">
                <input type="checkbox" v-model="highlightCompleted" /> Highlight completed
            </label>
            <label class="chip" :class="{ active: colourLevels, disabled: !(showLevels || showHearts) }">
                <input type="checkbox" :disabled="!(showLevels || showHearts)" v-model="colourLevels" /> Colour max
                levels
            </label>
            <label v-if="showLevels" class="chip player-level-chip"
                title="Magic level counts as maxed once it reaches the highest level your Player Level allows">
                Player Level
                <input type="number" min="1" :max="maxPlayerLevel" v-model.number="playerLevel" />
            </label>
        </section>

        <p v-if="isTouchDevice" class="help-text"> Hold icons to enter edit mode, then move by dragging </p>

        <table class="ascension-table" @click.self="isTouchJiggleMode = false">
            <tbody @click.self="isTouchJiggleMode = false">
                <tr :data-index="index" :class="{ 'drag-over': dragOver === index }"
                    @dragover.prevent="dragOver = index" @dragleave="dragLeave" @drop="onDrop(index)"
                    @click.self="isTouchJiggleMode = false" v-for="(chars, index) in groupedByAscension" :key="index"
                    class="asc-row">

                    <td class="asc-cell" @click="isTouchJiggleMode = false">{{ (chars as any).label }}</td>

                    <td class="characters-cell" @click.self="isTouchJiggleMode = false">
                        <div v-for="ch in chars" :key="ch.id" :draggable="!isTouchDevice"
                            @dragstart="onDragStart(ch, $event)" @touchstart="onTouchStart(ch, $event)"
                            @touchmove="onTouchMove($event)" @touchend="onTouchEnd($event)"
                            :class="{ 'jiggling': isTouchJiggleMode }" @contextmenu.prevent>
                            <div class="character-img-wrapper" :class="{
                                'completed-wrapper': shouldHighlightCompleted(ch),
                                'completed-wrapper-diamond': shouldShinyHighlightCompleted(ch),
                                'editing-active': editing?.id === ch.id
                            }">
                                <a v-if="!isTouchDevice" :href="`https://exedra.wiki/wiki/${ch.name}`" target="_blank"
                                    @contextmenu.prevent>
                                    <img class="character-img"
                                        :class="[borderClass(ch), { 'completed-glow': shouldHighlightCompleted(ch) }]"
                                        :src="`/exedra-dmg-calc/kioku_images/${ch.id}_thumbnail.png`" :alt="ch.name"
                                        :title="makeTitle(ch)" />
                                </a>
                                <img v-else class="character-img"
                                    :class="[borderClass(ch), { 'completed-glow': shouldHighlightCompleted(ch) }]"
                                    :src="`/exedra-dmg-calc/kioku_images/${ch.id}_thumbnail.png`" :alt="ch.name"
                                    :title="makeTitle(ch)" @contextmenu.prevent />
                                <template v-if="showCrys && (chars as any).label !== 'Not Owned'">
                                    <router-link v-if="!isTouchDevice" class="crys-count-badge level-badge crys-link"
                                        :to="{
                                            path: '/character-crys-edit',
                                            query: { character_id: ch.id }
                                        }" @click.stop :class="colourLevels
                                            ? getCrysCount(ch, true) >= maxCrysCount ? 'maxLvl' : hasElementalCrys(ch) ? 'notMaxLvlMissingElemCrys' : 'notMaxLvl'
                                            : ''">
                                        {{ getCrysCount(ch, true) }}
                                    </router-link>
                                    <div v-else class="crys-count-badge level-badge" :class="colourLevels
                                        ? getCrysCount(ch, true) >= maxCrysCount ? 'maxLvl' : hasElementalCrys(ch) ? 'notMaxLvlMissingElemCrys' : 'notMaxLvl'
                                        : ''">{{ getCrysCount(ch, true) }}</div>
                                </template>
                                <div class="dupe-badge level-badge editable"
                                    :class="{ 'editing-dupe': isEditing(ch, 'dupes') }"
                                    v-if="showDupes && (chars as any).label === 'A5'"
                                    @click.stop="startEdit(ch, 'dupes', $event)">
                                    <template v-if="isEditing(ch, 'dupes')">
                                        <button type="button" class="dupe-increment-btn" @mousedown.prevent
                                            @click.stop="incrementDupes(ch)">+</button>
                                        <input type="number" v-model.number="editValue" @click.stop
                                            @blur="commitEdit(ch, 'dupes')"
                                            @keydown.enter.prevent="commitEdit(ch, 'dupes')" />
                                    </template>
                                    <template v-else>
                                        + {{ ch.dupes }}
                                    </template>
                                </div>
                                <div class="wishlist-badge level-badge" v-if="showWishlistPriority && wishlistTier(ch)"
                                    :class="wishlistTier(ch) === 'high' ? 'wishlist-high' : 'wishlist-mid'"
                                    :title="wishlistTooltip(ch)" @click.stop="toggleWishlistTooltip(ch, $event)">
                                    {{ wishlistRankByName.get(ch.name) }}
                                </div>
                                <div class="heart-level-badge level-badge editable"
                                    v-if="showHearts && (chars as any).label !== 'Not Owned'" :class="colourLevels
                                        ? ch.heartphialLvl === KiokuConstants.maxHeartphialLvl ? 'maxLvl' : 'notMaxLvl'
                                        : ''" @click.stop="startEdit(ch, 'heartphialLvl', $event)">
                                    <template v-if="isEditing(ch, 'heartphialLvl')">
                                        <input type="number" v-model.number="editValue" :min="1"
                                            :max="getMax(ch, 'heartphialLvl')" @click.stop
                                            @blur="commitEdit(ch, 'heartphialLvl')"
                                            @keydown.enter.prevent="commitEdit(ch, 'heartphialLvl')" />
                                    </template>
                                    <template v-else>
                                        {{ ch.heartphialLvl }}
                                    </template>
                                </div>

                                <div class="magic-level-badge level-badge editable"
                                    v-if="showLevels && (chars as any).label !== 'Not Owned'" :class="colourLevels
                                        ? ch.magicLvl >= maxMagicLvlForPlayer ? 'maxLvl' : 'notMaxLvl'
                                        : ''" @click.stop="startEdit(ch, 'magicLvl', $event)">
                                    <template v-if="isEditing(ch, 'magicLvl')">
                                        <input type="number" v-model.number="editValue" :min="0"
                                            :max="getMax(ch, 'magicLvl')" @click.stop @blur="commitEdit(ch, 'magicLvl')"
                                            @keydown.enter.prevent="commitEdit(ch, 'magicLvl')" />
                                    </template>
                                    <template v-else>
                                        {{ ch.magicLvl }}
                                    </template>
                                </div>

                                <div class="special-level-badge level-badge editable"
                                    v-if="showLevels && (chars as any).label !== 'Not Owned' && ch.rarity !== 3" :class="colourLevels ? getMaxSpecialLvl(ch) === ch.specialLvl ? 'maxLvl' : 'notMaxLvl'
                                        : ''" @click.stop="startEdit(ch, 'specialLvl', $event)">
                                    <template v-if="isEditing(ch, 'specialLvl')">
                                        <input type="number" v-model.number="editValue" :min="1"
                                            :max="getMax(ch, 'specialLvl')" @click.stop
                                            @blur="commitEdit(ch, 'specialLvl')"
                                            @keydown.enter.prevent="commitEdit(ch, 'specialLvl')" />
                                    </template>
                                    <template v-else>
                                        {{ ch.specialLvl }}
                                    </template>
                                </div>

                            </div>
                        </div>
                    </td>
                </tr>
            </tbody>
        </table>

        <Teleport to="body">
            <div v-if="quickEditChar" class="asc-quick-bar" @click.stop @contextmenu.prevent>
                <img class="asc-quick-img" :class="borderClass(quickEditChar)"
                    :src="`/exedra-dmg-calc/kioku_images/${quickEditChar.id}_thumbnail.png`" :alt="quickEditChar.name"
                    :title="quickEditChar.name" />
                <div class="asc-quick-buttons">
                    <button type="button" class="asc-quick-btn asc-quick-unowned"
                        :class="{ active: !quickEditChar.enabled }" title="Not owned"
                        @click="setQuickAscension(null)">✕</button>
                    <button v-for="asc in 6" :key="asc" type="button" class="asc-quick-btn"
                        :class="{ active: quickEditChar.enabled && quickEditChar.ascension === asc - 1 }"
                        @click="setQuickAscension(asc - 1)">{{ asc - 1 }}</button>
                </div>
                <button type="button" class="asc-quick-close" title="Done" @click="isTouchJiggleMode = false">✓</button>
            </div>
        </Teleport>

        <Teleport to="body">
            <div v-if="wishlistTooltipChar" class="wishlist-tooltip-popup"
                :style="{ top: wishlistTooltipPos?.top + 'px', left: wishlistTooltipPos?.left + 'px' }" @click.stop>
                {{ wishlistTooltip(wishlistTooltipChar) }}
            </div>
        </Teleport>

        <div class="card extra-input" v-if="!showDupes">
            <span class="filters-heading">dupes/+500s collected</span>
            <input type="number" v-model.number="extraCollected" />
        </div>
        <section class="card stats-card info-section">
            <span class="filters-heading">Collection stats</span>
            <div class="stat-row">
                <span class="stat-label">Total SSRs collected</span>
                <span class="stat-value">{{ totalAscensions + extraTotal }}</span>
            </div>
            <div class="stat-row">
                <span class="stat-label">Standard roster collected</span>
                <span class="stat-value">{{ totalStandards }} / {{ totalPossibleStandards }}
                    ({{ round(totalStandards / totalPossibleStandards * 100) }}%)</span>
            </div>
            <div class="stat-row stat-row-sub">
                <span class="stat-label">— of which dupes/+500s</span>
                <span class="stat-value">{{ extraTotal }}
                    ({{ round(extraTotal / (totalStandards + extraTotal) * 100) }}%)</span>
            </div>
            <div class="stat-row">
                <span class="stat-label">Limited roster collected</span>
                <span class="stat-value">{{ totalLimiteds }} / {{ totalPossibleLimiteds }}
                    ({{ round(totalLimiteds / totalPossibleLimiteds * 100) }}%)</span>
            </div>
            <div class="stat-row">
                <span class="stat-label">Chance of non-A5 on standard pull</span>
                <span class="stat-value">{{ standardPool.length - ownedA5StandardPool.length }} / {{ standardPool.length
                }}
                    ({{ round((standardPool.length - ownedA5StandardPool.length) / standardPool.length * 100)
                    }}%)</span>
            </div>
            <div class="stat-row stat-row-sub">
                <span class="stat-label">— Meaning if you wish to maximize amount of non-A5 kioku pulled per legacy
                    medal spent,
                    you want to prefer <b>{{ ((standardPool.length -
                        ownedA5StandardPool.length) / standardPool.length) > 0.6 ? 'Standard' : 'Wishlist' }}</b> keys
                    from the legacy shop.<br />
                    As wishlist keys become more cost efficient once the A5 pull rate goes below 60%.</span>
            </div>
        </section>

        <section class="card stats-card">
            <span class="filters-heading">Maxed kioku (Heartphial, Magic &amp; Special level, all on-element
                crys)</span>
            <div class="stat-row">
                <span class="stat-label">5-stars</span>
                <span class="stat-value">{{ maxed5starChars.length }} / {{ ownedFiveStars.length }}
                    ({{ round(maxed5starChars.length / ownedFiveStars.length * 100) }}%)</span>
            </div>
            <div class="stat-row" v-if="show4stars">
                <span class="stat-label">4-stars</span>
                <span class="stat-value">{{ maxed4starChars.length }} / {{ fourStarMembers.length }}
                    ({{ round(maxed4starChars.length / (fourStarMembers.length) * 100) }}%)</span>
            </div>
            <div class="stat-row" v-if="show3stars">
                <span class="stat-label">3-stars</span>
                <span class="stat-value">{{ maxed3starChars.length }} / {{ threeStarMembers.length }}
                    ({{ round(maxed3starChars.length / (threeStarMembers.length) * 100) }}%)</span>
            </div>
        </section>

        <section class="card stats-card" v-if="showCrys">
            <span class="filters-heading">Crys yet to collect</span>
            <div class="stat-row">
                <span class="stat-label">5-stars</span>
                <span class="stat-value">{{ missingCrys5stars }}</span>
            </div>
            <div class="stat-row" v-if="show4stars">
                <span class="stat-label">4-stars</span>
                <span class="stat-value">{{ missingCrys4stars }}</span>
            </div>
            <div class="stat-row" v-if="show3stars">
                <span class="stat-label">3-stars</span>
                <span class="stat-value">{{ missingCrys3stars }}</span>
            </div>
        </section>

        <section class="card about-card">
            <span class="filters-heading">About</span>
            <p>
                You can edit, export, and import your kioku on the <b>Kioku Setup</b> page, or edit here directly.<br />
                Red borders indicate limited characters, green border free characters, and blue borders event only characters. 
                For crys counter, red indicates some crys are missing, pink that some are missing but the elemental
                crys has been collected, and green that all on-element crys have been collected.
                Maxed out kioku are given a golden glow to indicate their completeness.
                <template v-if="showOffElementalOnesOption">Truly perfected kioku with all crys, including
                    off-elemental ones, are given a diamond border! Obtaining one of these also enables you to include
                    off elemental crys in the crys count. Think of it as a little easter egg for the true
                    perfectionists.</template>
            </p>
        </section>
    </div>
</template>

<script setup lang="ts">
import { computed, ref } from "vue"
import { useCharacterStore } from "../store/characterStore"
import { Character, KiokuConstants, relevantCrys, getMaxKiokuLevelForPlayerLevel, getMaxMagicLevelForKiokuLevel } from "../types/KiokuTypes"
import { elementMap, KiokuElement, maxPlayerLevel, obtainBorderClass } from '../types/enums'
import { useSetting } from "../store/settingsStore"
import { nextTick } from "vue"
import { onMounted, onUnmounted } from "vue"
import { useRoute, useRouter } from "vue-router"
import FriendPickerBadge from "../components/FriendPickerBadge.vue"
import ImageActionsToolbar from "../components/ImageActionsToolbar.vue"
import { useFriendStore, SocialProfile } from "../store/friendStore"
import { getProfile, loadCharactersByFriendCode } from "../store/cloud"
import { crystalises } from "../utils/helpers"
import { passiveDetails } from "../utils/skillData"
import { refreshSharePreview, latestPrettyUrl, generateShareLink } from "../utils/image"
import { useBetaValue, WishlistEntry, WishlistException } from "../utils/betaSettings"
import NewBadge from '../components/NewBadge.vue'
import CrysDataImport from '../components/CrysDataImport.vue'

const route = useRoute()
const router = useRouter()
const friendStore = useFriendStore()

const friendCode = computed(() => friendStore.friendCode)
const friendsList = computed(() => friendStore.friends)
const viewingProfile = ref<SocialProfile | null>(null)
const isViewingBannerOpen = ref(false)

const viewingFriendCode = computed(() =>
    typeof route.query.friend === "string" && route.query.friend !== friendCode.value
        ? route.query.friend.toUpperCase()
        : null
)

const store = useCharacterStore()
const displayedCharacters = ref<Character[]>([])
const displayedCharactersComputed = computed(() =>
    isReadonly.value
        ? displayedCharacters.value
        : store.characters
)
const isReadonly = computed(() => !!viewingFriendCode.value)

onMounted(async () => {
    if (!viewingFriendCode.value) return
    await loadFriendKioku(viewingFriendCode.value)
})

const switchToFriend = async (code: string) => {
    isViewingBannerOpen.value = false
    await router.replace({ query: { friend: code } })
    await loadFriendKioku(code)
}

const loadFriendKioku = async (code: string) => {
    const found = friendsList.value.find(f => f.friend_id === code)
    const profPromise: Promise<SocialProfile | null> = found ? Promise.resolve(found) : getProfile(code)
    const [rows, profile] = await Promise.all([
        loadCharactersByFriendCode(code),
        profPromise.catch(() => null),
    ])
    displayedCharacters.value = store.mergeChars(rows)
    viewingProfile.value = profile
}

const fiveStarMembers = computed(() => displayedCharactersComputed.value.filter(c => c.rarity === 5))
const fourStarMembers = computed(() => displayedCharactersComputed.value.filter(c => c.rarity === 4))
const threeStarMembers = computed(() => displayedCharactersComputed.value.filter(c => c.rarity === 3))

const maxed5starChars = computed(() => fiveStarMembers.value.filter(isCompleted))
const maxed4starChars = computed(() => fourStarMembers.value.filter(isCompleted))
const maxed3starChars = computed(() => threeStarMembers.value.filter(isCompleted))

const ownedFiveStars = computed(() => fiveStarMembers.value.filter(c => c.enabled))
const totalAscensions = computed(() => ownedFiveStars.value.reduce((sum, ch) => sum + ch.ascension + 1, 0))
const totalStandards = computed(() => ownedFiveStars.value.filter(ch => ch.isStandardChar).reduce((sum, ch) => sum + ch.ascension + 1, 0))
const totalPossibleStandards = computed(() => fiveStarMembers.value.filter(ch => ch.isStandardChar).reduce((sum, _) => sum + 6, 0))
const totalLimiteds = computed(() => ownedFiveStars.value.filter(ch => ch.isLimitedChar).reduce((sum, ch) => sum + ch.ascension + 1, 0))
const totalPossibleLimiteds = computed(() => fiveStarMembers.value.filter(ch => ch.isLimitedChar).reduce((sum, _) => sum + 6, 0))
const standardPool = computed(() => fiveStarMembers.value.filter(ch => ch.isStandardChar))
const ownedA5StandardPool = computed(() => standardPool.value.filter(ch => ch.enabled && ch.ascension === 5))
const extraCollected = useSetting("extraCollected", 0)
const extraTotal = computed(() => (showDupes.value ? ownedFiveStars.value.filter(ch => ch.ascension === 5).reduce((sum, ch) => sum + ch.dupes, 0) : extraCollected.value))

const missingCrys5stars = computed(() => fiveStarMembers.value.reduce((p, c) => p + (c.enabled ? (maxCrysCount.value - getCrysCount(c, true)) : 0), 0))
const missingCrys4stars = computed(() => fourStarMembers.value.reduce((p, c) => p + (maxCrysCount.value - getCrysCount(c, true)), 0))
const missingCrys3stars = computed(() => threeStarMembers.value.reduce((p, c) => p + (maxCrysCount.value - getCrysCount(c, true)), 0))

const showLevels = useSetting("showLevels", true);
const showHearts = useSetting("showHearts", true);
const showDupes = useSetting("showDupes", true);
const showCrys = useSetting("showCrys", true);
const colourLevels = useSetting("colourLevels", true);
// Shared with Kioku Setup. Kioku level is capped by player level, which in turn caps magic level,
// so magic counts as maxed at the highest level this account can currently reach
const playerLevel = useSetting('playerLevel', KiokuConstants.maxKiokuLvl)
const maxMagicLvlForPlayer = computed(() => getMaxMagicLevelForKiokuLevel(getMaxKiokuLevelForPlayerLevel(playerLevel.value)))
const highlightCompleted = useSetting("highlightCompleted", true);

const showOffElementalOnes = useSetting("showOffElementalCrysCollection", false)
const show4stars = useSetting("show4stars", false);
const show3stars = useSetting("show3stars", false);
const showUnowned = useSetting("showUnowned", true);
const showLimiteds = useSetting("showLimiteds", true);
const showStandards = useSetting("showStandards", true);
const showWishlistPriority = useSetting("showWishlistWizard", true)

const round = (nr: number) => nr.toFixed(2)

const getMaxSpecialLvl = (ch: Character): number => {
    if (ch.ascension === 5) return 10
    if (ch.ascension >= 3) return 7
    return 4
}

const getCrysElement = (selectionAbilityMstId: number) => {
    if (!(selectionAbilityMstId in crystalises)) {
        console.warn(selectionAbilityMstId, "not in crystalises")
        return 0
    }
    return elementMap[passiveDetails[crystalises[selectionAbilityMstId].value1 * 100 + 1].element] ?? 0
}

const shouldFilterOutOffElement = (elem: KiokuElement, selectionAbilityMstId: number) =>
    [0, elem].includes(getCrysElement(selectionAbilityMstId))

const maxCrysCount = computed(() => relevantCrys(10010101).filter(c => showOffElementalOnes.value ? true : shouldFilterOutOffElement(KiokuElement.Light, c.selectionAbilityMstId)).length)
const hasElementalCrys = (ch: Character) => ch?.crysOptions && Object.entries(ch.crysOptions).some(([i, c]) => getCrysElement(Number(i)) === ch.element && c.enabled)

const getCrysCount = (ch: Character, filterOutOffElement: boolean): number => {
    if (!ch.crysOptions) return 0
    return Object
        .entries(ch.crysOptions)
        .filter(([i, c]) => filterOutOffElement ? showOffElementalOnes.value ? true : shouldFilterOutOffElement(ch.element, Number(i)) : true)
        .map(([i, c]) => c)
        .reduce((sum: number, opt: any) => {
            if (!opt?.enabled) return sum
            return sum + 1
        }, 0)
}

const isMaxHeartLevel = (ch: Character): boolean => showHearts.value ? ch.heartphialLvl === KiokuConstants.maxHeartphialLvl : true
const isMaxMagicAndSpecialLevel = (ch: Character): boolean => showLevels.value ? ch.magicLvl >= maxMagicLvlForPlayer.value
    // Since Fuuka sp10 breaks her for pvp allow sp9 to also be considered completed
    && ((ch.name === "Final Fatebloom" && ch.ascension === 5 ? 9 : getMaxSpecialLvl(ch)) <= ch.specialLvl || ch.rarity === 3) : true
const isMaxCrysCollected = (ch: Character): boolean => showCrys.value ? getCrysCount(ch, true) === maxCrysCount.value : true
const isCompleted = (ch: Character): boolean => (ch.enabled || ch.rarity !== 5) && isMaxHeartLevel(ch) && isMaxMagicAndSpecialLevel(ch) && isMaxCrysCollected(ch)
const shouldHighlightCompleted = (ch: Character): boolean => highlightCompleted.value && isCompleted(ch)
const shouldShinyHighlightCompleted = (ch: Character): boolean => highlightCompleted.value && showCrys.value && isCompleted(ch) && getCrysCount(ch, false) === relevantCrys(ch.id).length
const showOffElementalOnesOption = computed(() => displayedCharactersComputed.value.some(char => {
    if (!char?.enabled) return false
    return Object.values(char.crysOptions).every((c) => c.enabled == null || c.enabled)
}))

const groupedByAscension = computed(() => {
    type LabelledGroup = Character[] & { label?: string }
    const groups: LabelledGroup[] = Array.from({ length: 9 }, () => [])

    groups[0].label = "A5"
    groups[1].label = "A4"
    groups[2].label = "A3"
    groups[3].label = "A2"
    groups[4].label = "A1"
    groups[5].label = "A0"
    groups[6].label = "Not Owned"
    groups[7].label = "4 Stars"
    groups[8].label = "3 Stars"

    for (const ch of displayedCharactersComputed.value) {
        if (!showLimiteds.value && ch.isLimitedChar) continue
        if (!showStandards.value && !ch.isLimitedChar) continue

        if (ch.rarity === 4) {
            groups[7].push(ch)
        } else if (ch.rarity === 3) {
            groups[8].push(ch)
        } else if (ch.enabled) {
            groups[5 - ch.ascension].push(ch)
        } else {
            groups[6].push(ch)
        }
    }

    for (let i = 0; i < groups.length; i++) {
        groups[i].sort((a, b) => i === 6 ? a.id - b.id : b.id - a.id)
    }

    if (!show3stars.value) groups.splice(8, 1)
    if (!show4stars.value) groups.splice(7, 1)
    if (!showUnowned.value) groups.splice(6, 1)

    return groups
})

const wishlistPriority = useBetaValue<WishlistEntry[]>("wishlistPriority")

const isConditionMet = (cond: WishlistEntry): boolean => {
    const condCh = displayedCharactersComputed.value.find(c => c.name === cond.name)
    if (!condCh) return false
    const condAscension = condCh.enabled ? condCh.ascension : -1
    return condAscension >= cond.ascension
}

const conditionsMet = (conditions?: WishlistException): boolean => {
    if (!conditions || conditions.conditions.length === 0) return false

    return conditions.mode === "and"
        ? conditions.conditions.every(isConditionMet)
        : conditions.conditions.some(isConditionMet)
}

const wishlistActive = computed(() => {
    const resolved = new Set<string>()
    const active: WishlistEntry[] = []

    for (const entry of wishlistPriority) {
        if (resolved.has(entry.name)) continue

        const ch = displayedCharactersComputed.value.find(c => c.name === entry.name)
        if (!ch || !ch.isStandardChar || ch.rarity !== 5) continue

        const currentAscension = ch.enabled ? ch.ascension : -1
        if (currentAscension >= entry.ascension) continue

        if (entry.ifHave && !conditionsMet(entry.ifHave)) continue

        if (conditionsMet(entry.exceptions)) continue

        active.push(entry)
        resolved.add(entry.name)
    }

    return active
})

const wishlistRankByName = computed(() => {
    const ranks = new Map<string, number>()
    wishlistActive.value.forEach((entry, i) => ranks.set(entry.name, i + 1))
    return ranks
})

const wishlistAscensionByName = computed(() => {
    const ascensions = new Map<string, number>()
    wishlistActive.value.forEach(entry => ascensions.set(entry.name, entry.ascension))
    return ascensions
})

const wishlistTier = (ch: Character): "high" | "mid" | null => {
    const rank = wishlistRankByName.value.get(ch.name)
    if (!rank) return null
    if (rank < 8) return "high"
    if (rank <= 13) return "mid"
    return null
}

const wishlistTooltip = (ch: Character): string => {
    const tier = wishlistTier(ch)
    const targetAscension = wishlistAscensionByName.value.get(ch.name)

    if (targetAscension === 0 && !ch.enabled) {
        return `Owning this character so you can use it as a support should have a ${tier} priority in your kioku wishlist`
    }

    return `Getting this character to A${targetAscension} should have a ${tier} priority in your kioku wishlist`
}

const makeTitle = (ch: Character): string => {
    let title = `${ch.name}`
    if (!ch.isStandardChar) {
        title += ` - ${ch.obtain}`
    }
    return title
}

const borderClass = (ch: Character): string => {
    return obtainBorderClass(ch.obtain)
}

type EditableField = "magicLvl" | "heartphialLvl" | "specialLvl" | "dupes"

const editing = ref<{ id: number; field: EditableField } | null>(null)
const editValue = ref<number>(0)

const startEdit = async (ch: Character, field: EditableField, e: MouseEvent) => {
    if (isReadonly.value) return

    const host = e.currentTarget as HTMLElement | null

    editing.value = { id: ch.id, field }
    editValue.value = ch[field]

    await nextTick()

    const input = host?.querySelector("input")
    input?.focus()
    input?.select()
}

const isEditing = (ch: Character, field: EditableField) =>
    editing.value?.id === ch.id && editing.value.field === field

const fieldMax: Partial<Record<EditableField, number>> = {
    magicLvl: KiokuConstants.maxMagicLvl,
    heartphialLvl: KiokuConstants.maxHeartphialLvl,
    specialLvl: KiokuConstants.maxSpecialLvl,
}

const getMax = (ch: Character, field: EditableField) => {
    if (field === "specialLvl") return getMaxSpecialLvl(ch)
    return fieldMax[field] ?? Infinity
}

const commitEdit = async (ch: Character, field: EditableField) => {
    if (isReadonly.value) return
    await nextTick()

    const max = getMax(ch, field)
    const min = field === "magicLvl" || field === "dupes" ? 0 : 1
    const value = Math.max(min, Math.min(editValue.value, max))

    store.updateChar({ ...ch, [field]: value })
    editing.value = null
}

const incrementDupes = (ch: Character) => {
    if (isReadonly.value) return

    const max = getMax(ch, "dupes")
    const value = Math.max(0, Math.min((editValue.value ?? 0) + 1, max))

    editValue.value = value
    store.updateChar({ ...ch, dupes: value })
}

const draggedChar = ref<Character | null>(null)
const dragOver = ref<number | null>(null)

const onDragStart = (ch: Character, e: DragEvent) => {
    if (isReadonly.value) return
    draggedChar.value = ch

    // Override Safari's default behaviour of dragging the <img> or <a>
    if (e.dataTransfer) {
        e.dataTransfer.setData('text/plain', String(ch.id))
        const wrapper = (e.currentTarget as HTMLElement)
        e.dataTransfer.setDragImage(wrapper, wrapper.offsetWidth / 2, wrapper.offsetHeight / 2)
    }
}

const onDrop = (targetIndex: number) => {
    if (isReadonly.value) return
    if (!draggedChar.value) return

    const ch = draggedChar.value
    if (targetIndex === 6) {
        ch.enabled = false
    } else {
        ch.enabled = true
        ch.ascension = 5 - targetIndex
    }

    store.updateChar({ ...ch })
    draggedChar.value = null
}

const dragLeave = (e: DragEvent) => {
    if (isReadonly.value) return
    if (!e.currentTarget || !(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node)) {
        dragOver.value = null
    }
}

const exportOpts = { exportClass: "exporting" }

const currentPageUrl = () => {
    const friendId = viewingFriendCode.value ?? friendCode.value
    return friendId
        ? `${window.location.origin}/exedra-dmg-calc/#/my-kioku?friend=${friendId}`
        : `${window.location.origin}/exedra-dmg-calc/#/my-kioku`
}

const displayedName = computed(() =>
    viewingFriendCode.value
        ? `${(viewingProfile.value?.display_name || "A player")}'s`
        : (friendStore.displayName ? `${friendStore.displayName}'s` : "My")
)

const shareOptionsForAscensionList = () => ({
    title: `${friendStore.getFormattedDisplayNamePossessive(displayedName.value)} Kioku Collection`,
    backUrl: currentPageUrl(),
})

const generateAscensionShareUrl = async (): Promise<string> => {
    const friendId = viewingFriendCode.value ?? friendCode.value

    if (!friendId) {
        // Not synced, so there's no friend code to build a pretty link from. Fall back to the legacy
        // one-shot snapshot link (random id, a frozen image of the table as it is right now).
        return await generateShareLink(".ascension-table", exportOpts, shareOptionsForAscensionList())
    }

    if (viewingFriendCode.value) {
        // Viewing a friend's kioku: reuse their existing link, don't regenerate it on their behalf.
        return await latestPrettyUrl(friendId.toLowerCase())
    }

    // Your own kioku: confirm/refresh the preview, then hand back the pretty link.
    return await refreshSharePreview(".ascension-table", friendId.toLowerCase(), {
        ...shareOptionsForAscensionList(),
        redirectHumans: true,
    })
}

const isTouchDevice = ref(false)
const isTouchJiggleMode = ref(false)

const touchDragged = ref<Character | null>(null)
// Kioku shown in the quick-ascension bar at the top while in touch edit mode (the one held / last tapped).
// Only 5★ kioku have ascension rows, so 4★/3★ never get the bar.
const quickEditId = ref<number | null>(null)
const quickEditChar = computed(() => {
    if (!isTouchJiggleMode.value || quickEditId.value === null || isReadonly.value) return null
    const ch = displayedCharactersComputed.value.find(c => c.id === quickEditId.value)
    return ch && ch.rarity === 5 ? ch : null
})
const selectQuickEdit = (ch: Character) => {
    quickEditId.value = ch.id
}
const setQuickAscension = (asc: number | null) => {
    const ch = quickEditChar.value
    if (!ch || isReadonly.value) return
    if (asc === null) {
        ch.enabled = false
    } else {
        ch.enabled = true
        ch.ascension = asc
    }
    store.updateChar({ ...ch })
}
const touchStartPos = ref<{ x: number; y: number } | null>(null)
const touchIsDragging = ref(false)
const touchHoldTimer = ref<ReturnType<typeof setTimeout> | null>(null)
const HOLD_DURATION = 500
const MOVE_CANCEL_THRESHOLD = 8

onMounted(() => {
    isTouchDevice.value = window.matchMedia("(pointer: coarse)").matches
    document.addEventListener("touchstart", onDocumentTouchToExitJiggle, { passive: true })
    document.addEventListener("touchstart", onDocumentTouchToCloseWishlistTooltip, { passive: true })
    window.addEventListener("scroll", closeWishlistTooltip, { passive: true, capture: true })
    window.addEventListener("resize", closeWishlistTooltip, { passive: true })
})

onUnmounted(() => {
    document.removeEventListener("touchstart", onDocumentTouchToExitJiggle)
    document.removeEventListener("touchstart", onDocumentTouchToCloseWishlistTooltip)
    window.removeEventListener("scroll", closeWishlistTooltip, true)
    window.removeEventListener("resize", closeWishlistTooltip)
})

const onDocumentTouchToExitJiggle = (e: TouchEvent) => {
    if (!isTouchJiggleMode.value) return
    const target = e.target as HTMLElement
    if (!target.closest(".jiggling") && !target.closest(".asc-row") && !target.closest(".asc-quick-bar")) {
        isTouchJiggleMode.value = false
    }
}

const wishlistTooltipChar = ref<Character | null>(null)
const wishlistTooltipPos = ref<{ top: number; left: number } | null>(null)

const closeWishlistTooltip = () => {
    wishlistTooltipChar.value = null
    wishlistTooltipPos.value = null
}

const toggleWishlistTooltip = (ch: Character, e: MouseEvent) => {
    if (!isTouchDevice.value) return

    if (wishlistTooltipChar.value?.id === ch.id) {
        closeWishlistTooltip()
        return
    }

    const badgeEl = e.currentTarget as HTMLElement
    const rect = badgeEl.getBoundingClientRect()
    const TOOLTIP_WIDTH = 160
    const MARGIN = 8

    const left = Math.min(
        Math.max(rect.left + rect.width / 2 - TOOLTIP_WIDTH / 2, MARGIN),
        window.innerWidth - TOOLTIP_WIDTH - MARGIN
    )
    const top = rect.bottom + 6

    wishlistTooltipPos.value = { top, left }
    wishlistTooltipChar.value = ch
}

const onDocumentTouchToCloseWishlistTooltip = (e: TouchEvent) => {
    if (wishlistTooltipChar.value === null) return
    const target = e.target as HTMLElement
    if (!target.closest(".wishlist-badge") && !target.closest(".wishlist-tooltip-popup")) {
        closeWishlistTooltip()
    }
}

const onTouchStart = (ch: Character, e: TouchEvent) => {
    if (isReadonly.value) return

    isTouchDevice.value = true
    touchStartPos.value = { x: e.touches[0].clientX, y: e.touches[0].clientY }
    touchIsDragging.value = false

    if (isTouchJiggleMode.value) {
        touchDragged.value = ch
        draggedChar.value = ch
        selectQuickEdit(ch)
    } else {
        touchHoldTimer.value = setTimeout(() => {
            isTouchJiggleMode.value = true
            selectQuickEdit(ch)
            touchDragged.value = ch
            draggedChar.value = ch
            if (navigator.vibrate) navigator.vibrate(40)
        }, HOLD_DURATION)
    }
}

const onTouchMove = (e: TouchEvent) => {
    if (isReadonly.value) return
    if (!touchStartPos.value) return

    const dx = e.touches[0].clientX - touchStartPos.value.x
    const dy = e.touches[0].clientY - touchStartPos.value.y
    const dist = Math.sqrt(dx * dx + dy * dy)

    if (!isTouchJiggleMode.value) {
        if (dist > MOVE_CANCEL_THRESHOLD && touchHoldTimer.value) {
            clearTimeout(touchHoldTimer.value)
            touchHoldTimer.value = null
        }
        return
    }

    if (dist > MOVE_CANCEL_THRESHOLD) {
        touchIsDragging.value = true
    }

    if (!touchIsDragging.value) return

    e.preventDefault()

    const touch = e.touches[0]
    const element = document.elementFromPoint(touch.clientX, touch.clientY)
    const row = element?.closest("tr.asc-row")
    dragOver.value = row ? Number(row.getAttribute("data-index")) : null
}

const onTouchEnd = (e: TouchEvent) => {
    if (isReadonly.value) return

    if (touchHoldTimer.value) {
        clearTimeout(touchHoldTimer.value)
        touchHoldTimer.value = null
    }

    if (!isTouchJiggleMode.value) {
        e.preventDefault()
        const touch = e.changedTouches[0]
        const target = document.elementFromPoint(touch.clientX, touch.clientY) as HTMLElement | null
        target?.click()
    } else if (touchIsDragging.value) {
        if (dragOver.value != null) onDrop(dragOver.value)
    }

    dragOver.value = null
    touchDragged.value = null
    draggedChar.value = null
    touchStartPos.value = null
    touchIsDragging.value = false
}
</script>

<style scoped>
/* ── Page (shared design system) ── */
.setup-page {
    padding: 0 0 4rem;
    max-width: none;
    margin: 0;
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





.player-level-chip {
    cursor: default;
}

.player-level-chip input {
    display: inline-block;
    width: 3.2rem;
    padding: 0.05rem 0.3rem;
    border: 1px solid var(--border);
    border-radius: 6px;
    background: rgba(255, 255, 255, 0.07);
    color: var(--text);
    font-size: 0.8rem;
}

.chip.disabled {
    opacity: 0.5;
    cursor: default;
}


/* ── Stats / about cards ── */
.stats-card,
.about-card {
    flex-direction: column;
    align-items: stretch;
    gap: 0.3rem;
}

.info-section {
    margin-top: 0.5rem;
}

.stat-row {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 0.4rem 1rem;
    font-size: 0.88rem;
    padding: 0.15rem 0;
}

@media (max-width: 480px) {
    .stat-row {
        font-size: 0.82rem;
    }

    .stat-value {
        text-align: left;
    }
}

.stat-row-sub {
    padding-left: 1rem;
    font-size: 0.8rem;
    opacity: 0.8;
}

.stat-label {
    color: var(--muted);
}

.stat-value {
    color: var(--text);
    font-weight: 600;
    text-align: right;
    flex-shrink: 0;
}

.about-card p {
    margin: 0.3rem 0 0;
    font-size: 0.85rem;
    color: var(--muted);
    line-height: 1.5;
}

.ascension-list {
    max-width: 900px;
    margin: 0 auto;
    color: var(--text);
}

.exporting {
    width: 900px !important;
}

.exporting .characters-cell {
    display: grid;
    grid-template-columns: repeat(10, 1fr);
    gap: 0.5rem;
    min-height: 0;
}

.exporting .character-img-wrapper {
    width: 100%;
}

.exporting .character-img {
    width: 100%;
    height: auto;
    aspect-ratio: 1 / 1;
}

.exporting .asc-cell {
    width: 85px;
    font-size: 1.2rem;
    padding: 0.5rem;
}

@media (max-width: 768px) {
    .ascension-list {
        max-width: 100%;
    }
}

.ascension-table {
    width: 100%;
    border-collapse: collapse;
}

td {
    border: 1px solid rgba(255, 255, 255, 0.08);
    padding: 0.5rem;
    vertical-align: top;
}

.asc-cell {
    width: 85px;
    font-weight: bold;
    background-color: var(--accent-glow);
    font-size: 1.2rem;
    color: var(--accent);
    vertical-align: middle;
    box-sizing: border-box;
}

@media (max-width: 480px) {
    .asc-cell {
        width: 65px;
        font-size: 1rem;
        padding: 0.4rem;
    }
}

.characters-cell {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    min-height: 68px;
}

.character-img {
    width: 68px;
    height: 68px;
    border-radius: 50%;
    border: 1px solid rgba(255, 255, 255, 0.12);
    display: block;
    transition: transform 0.15s ease;
    border: 2px solid transparent;

    -webkit-user-drag: none;
    user-drag: none;
    -webkit-touch-callout: none;
}

@media (max-width: 600px) {
    .characters-cell {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 0.4rem;
        min-height: 0;
    }

    .character-img-wrapper {
        width: 100%;
    }

    .character-img {
        width: 100%;
        height: auto;
        aspect-ratio: 1 / 1;
    }
}

.character-img:hover {
    transform: scale(1.08);
}


.completed-glow {
    border-color: rgba(255, 215, 0, 0.7);
    box-shadow:
        0 0 5px 1px rgba(255, 215, 0, 0.7),
        0 0 15px 3px rgba(255, 190, 0, 0.25);
}

.completed-wrapper-diamond .completed-glow {
    animation: platinum-pulse 4s cubic-bezier(0.45, 0, 0.55, 1) infinite;
}

@keyframes platinum-pulse {
    0% {
        border-color: rgba(210, 235, 255, 0.55);
        box-shadow:
            0 0 5px 2px rgba(210, 235, 255, 0.55),
            0 0 12px 2px rgba(185, 215, 240, 0.15);
    }

    50% {
        border-color: rgba(225, 242, 255, 0.95);
        box-shadow:
            0 0 5px 2px rgba(225, 242, 255, 0.95),
            0 0 12px 2px rgba(195, 225, 248, 0.22);
    }

    100% {
        border-color: rgba(210, 235, 255, 0.55);
        box-shadow:
            0 0 5px 2px rgba(210, 235, 255, 0.55),
            0 0 12px 2px rgba(185, 215, 240, 0.15);
    }
}

.completed-wrapper .level-badge {
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.15s ease;
}

.level-badge input {
    min-width: 2rem;

}

.completed-wrapper:hover .level-badge,
.completed-wrapper.editing-active .level-badge {
    opacity: 1;
    pointer-events: auto;
}

.asc-row.drag-over {
    background-color: rgba(255, 255, 255, 0.1);
}

@keyframes jiggle {
    0% {
        transform: rotate(0deg);
    }

    20% {
        transform: rotate(-3deg);
    }

    40% {
        transform: rotate(3deg);
    }

    60% {
        transform: rotate(-2deg);
    }

    80% {
        transform: rotate(2deg);
    }

    100% {
        transform: rotate(0deg);
    }
}

.jiggling {
    animation: jiggle 0.8s ease-in-out infinite;
    cursor: grab;
}

.jiggling:active {
    cursor: grabbing;
}

.jiggle-hint {
    width: 100%;
    font-size: 0.7rem;
    color: var(--accent-soft);
    background: var(--accent-glow);
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-sm);
    padding: 0.25rem 0.5rem;
    margin-bottom: 0.25rem;
    text-align: center;
    animation: fadeIn 0.2s ease;
}

@keyframes fadeIn {
    from {
        opacity: 0;
        transform: translateY(-4px);
    }

    to {
        opacity: 1;
        transform: translateY(0);
    }
}

.extra-input input {
    padding: 0.2rem 0.5rem;
    width: 90px;
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: var(--radius-sm);
    color: var(--text);
}

.character-img-wrapper {
    position: relative;
    display: inline-block;
    touch-action: none;
}

.character-img-wrapper a {
    -webkit-touch-callout: none;
    user-select: none;
}

.level-badge {
    position: absolute;
    width: 30px;
    transform: translateX(-50%);
    background: rgba(0, 0, 0, 0.8);
    color: var(--text);
    font-size: 0.6rem;
    text-align: center;
    border-radius: 15rem;
    font-weight: bold;
}

.level-badge:hover {
    border: 1px solid var(--border-strong);
}

.special-level-badge {
    left: 80%;
    bottom: 0;
}

.heart-level-badge {
    left: 20%;
    top: 0;
}

.wishlist-badge {
    left: 80%;
    top: 0;
    opacity: 1 !important;
    pointer-events: auto !important;
    font-weight: 800;
    cursor: help;
}

.asc-quick-bar {
    position: fixed;
    top: calc(env(safe-area-inset-top, 0px) + 6px);
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0.3rem 0.4rem;
    max-width: calc(100vw - 12px);
    background: rgba(12, 12, 16, 0.92);
    border: 1px solid var(--border-strong);
    border-radius: 12px;
    box-shadow: 0 6px 16px rgba(0, 0, 0, 0.45);
    z-index: 1000;
    -webkit-user-select: none;
    user-select: none;
    touch-action: manipulation;
}

.asc-quick-img {
    width: 36px;
    height: 36px;
    border-radius: 50%;
    object-fit: cover;
    flex-shrink: 0;
    -webkit-user-drag: none;
    -webkit-touch-callout: none;
}

.asc-quick-buttons {
    display: flex;
    gap: 0.25rem;
}

.asc-quick-btn,
.asc-quick-close {
    width: 34px;
    height: 34px;
    flex-shrink: 0;
    padding: 0;
    border-radius: 50%;
    border: 1px solid var(--border);
    background: var(--panel);
    color: var(--text);
    font-size: 0.85rem;
    font-weight: 700;
    cursor: pointer;
}

.asc-quick-btn.active {
    background: var(--accent);
    border-color: var(--accent-strong);
    color: #1a1408;
}

.asc-quick-unowned.active {
    background: #555;
    border-color: #777;
}

.asc-quick-close {
    background: transparent;
    color: var(--muted);
}

.wishlist-tooltip-popup {
    position: fixed;
    width: 160px;
    padding: 0.45rem 0.55rem;
    background: rgba(12, 12, 16, 0.97);
    color: var(--text);
    font-size: 0.66rem;
    font-weight: 500;
    line-height: 1.35;
    text-align: left;
    white-space: normal;
    border: 1px solid var(--border-strong);
    border-radius: 8px;
    box-shadow: 0 6px 16px rgba(0, 0, 0, 0.45);
    z-index: 1000;
    cursor: default;
}

.wishlist-badge.wishlist-high {
    background: rgba(46, 204, 113, 0.92);
    color: #06341c;
}

.wishlist-badge.wishlist-mid {
    background: rgba(241, 196, 15, 0.92);
    color: #453800;
}

.dupe-badge {
    left: 80%;
    top: 0;
    opacity: 1 !important;
}

.dupe-badge.editing-dupe {
    display: flex;
    align-items: center;
    gap: 2px;
    width: auto;
    padding: 1px 3px;
    border-radius: 8px;
}

.dupe-increment-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 16px;
    height: 16px;
    padding: 0;
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: 4px;
    background: rgba(255, 255, 255, 0.08);
    color: var(--text);
    font-size: 0.65rem;
    line-height: 1;
    cursor: pointer;
    flex-shrink: 0;
}

.dupe-increment-btn:hover {
    background: var(--accent-glow-strong);
    border-color: var(--accent);
    color: var(--accent);
}

.crys-count-badge {
    right: 0;
    top: 50%;
    transform: translate(50%, -50%);
}

.crys-link {
    text-decoration: none;
    cursor: pointer;
}

.crys-link:hover {
    transform: translate(50%, -50%) scale(1.08);
}

.magic-level-badge {
    left: 20%;
    bottom: 0;
}

.maxLvl {
    color: palegreen;
}

.notMaxLvlMissingElemCrys {
    color: rgb(255, 0, 234);
}

.notMaxLvl {
    color: pink;
}

.level-badge.editable {
    cursor: pointer;
}

.level-badge input {
    width: 32px;
    background: rgba(255, 255, 255, 0.04);
    color: var(--text);
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: 6px;
    font-size: 0.6rem;
    text-align: center;
    padding: 1px;
}



.back-to-own {
    margin-left: auto;
    padding: 0.3rem 0.75rem;
    background: var(--accent-glow);
    border: 1px solid var(--border-strong);
    border-radius: 999px;
    color: var(--accent-soft);
    font-size: 0.82rem;
    font-weight: 600;
    text-decoration: none;
    cursor: pointer;
    transition: background 0.15s;
    flex-shrink: 0;
}

.back-to-own:hover {
    background: var(--accent-glow-strong);
}


.compare-to-own {
    margin-right: auto;
    padding: 0.3rem 0.75rem;
    background: var(--accent-glow);
    border: 1px solid var(--border-strong);
    border-radius: 999px;
    color: var(--accent-soft);
    font-size: 0.82rem;
    font-weight: 600;
    text-decoration: none;
    cursor: pointer;
    transition: background 0.15s;
    flex-shrink: 0;
}

.compare-to-own:hover {
    background: var(--accent-glow-strong);
}

.viewing-banner-own {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    margin-bottom: 1rem;
    padding: 0.5rem 0.9rem;
    border-radius: var(--radius-sm);
    background: var(--accent-glow);
    border: 1px solid var(--border-strong);
}

.viewing-own-label {
    font-size: 0.82rem;
    font-weight: 700;
    color: var(--accent);
    text-transform: uppercase;
    letter-spacing: 0.06em;
}

.view-friend-btn {
    margin-left: auto;
    padding: 0.3rem 0.75rem;
    background: var(--bg-soft);
    border: 1px solid var(--border-strong);
    border-radius: 999px;
    color: var(--accent-soft);
    font-size: 0.82rem;
    font-weight: 600;
    cursor: pointer;
    transition: background 0.15s, border-color 0.15s;
    flex-shrink: 0;
}

.view-friend-btn:hover {
    background: var(--accent-glow-strong);
    border-color: var(--accent);
    color: var(--accent);
}


.help-text {
    background: var(--panel);
    margin-bottom: 0.6rem;
    font-size: 0.7rem;
    color: var(--muted);
}
</style>
