<script setup lang="ts">
import CloudSyncWidget from './components/CloudSyncWidget.vue'
import NewBadge from './components/NewBadge.vue'
import TitleSelfBuffAnim from './components/TitleSelfBuffAnim.vue'
import { isBeta } from './utils/betaSettings';
import { useRouter } from 'vue-router'
import { computed } from 'vue'
import { useSetting } from './store/settingsStore'
import { pageLoading, pageLoadError } from './router'

const icon = (document.getElementById('app-icon') as HTMLLinkElement | null)?.href ?? ''
const beta = isBeta()
const router = useRouter()

const titles: [string, number, number?][] = [
    ["TFF's Exedra Toolbox", 50, 34],
    ["TFF's Mess of a Toolbox", 47, 34],
    ["TFF's Ever Changing Beta Toolbox", 0, 20],
    ["TFF is not a whale!", 0, 1],
    ["[img:haru.webp] is the biggest whale!", 0, 1],
    ["[img:haru2.webp]", 0, 1],
    ["Time to [img:hyperwhale.webp]", 0, 1],
    ["[img:feliwhale.webp]", 0, 1],
    ["[img:whale.svg]", 0, 1],
    ["[img:ren.webp]", 0, 1],
    ["[img:nya.webp]", 1],
    ["[img:rika_bonked.webp][img:lys_bonking.webp]", 0, 1],
    ["[img:lys_bonked.webp][img:rika_bonking.webp]", 0, 1],
    ["[img:rika.webp]", 1],
    ["[anim:selfbuff.webp]", 1],
]

function pickWeightedTitle(titles: [string, number, number?][]): string {
    const weights = titles.map(([title, normalWeight, betaWeight]) => ({
        title,
        weight: beta ? (betaWeight ?? normalWeight) : normalWeight,
    }))

    const totalWeight = weights.reduce((sum, { weight }) => sum + weight, 0)
    let random = Math.random() * totalWeight

    for (const { title, weight } of weights) {
        random -= weight
        if (random < 0) {
            return title
        }
    }

    return weights[0].title
}

const title = pickWeightedTitle(titles)

type TitlePart = { type: 'text'; value: string } | { type: 'img' | 'anim'; src: string }

const IMG_BASE = '/exedra-dmg-calc/header_images/'

function resolveImgSrc(path: string): string {
    if (path.startsWith('/') || /^https?:\/\//.test(path)) return path
    return IMG_BASE + path
}

function parseTitle(raw: string): TitlePart[] {
    const parts: TitlePart[] = []
    const re = /\[(img|anim):([^\]]+)\]/g
    let last = 0
    let m: RegExpExecArray | null
    while ((m = re.exec(raw)) !== null) {
        if (m.index > last) parts.push({ type: 'text', value: raw.slice(last, m.index) })
        parts.push({ type: m[1] as 'img' | 'anim', src: resolveImgSrc(m[2].trim()) })
        last = m.index + m[0].length
    }
    if (last < raw.length) parts.push({ type: 'text', value: raw.slice(last) })
    return parts
}

const titleParts = parseTitle(title)

const navRoutes = computed(() =>
    router.getRoutes().filter(r => r.meta?.version != null)
)

const seenVersions = computed(() => {
    const map = new Map<string, ReturnType<typeof useSetting<number>>>()
    for (const route of navRoutes.value) {
        const key = `page_version:${route.path}`
        map.set(route.path, useSetting<number>(key, 0))
    }
    return map
})

function isNew(path: string): boolean {
    const route = router.resolve(path)
    const currentVersion = (route.meta?.version as number | undefined) ?? 0
    const seen = seenVersions.value.get(path)
    return currentVersion > (seen?.value ?? 0)
}

router.afterEach((to) => {
    const version = to.meta?.version as number | undefined
    if (version == null) return
    const seen = seenVersions.value.get(to.path)
    if (seen && seen.value < version) {
        seen.value = version
    }
})

const group1Paths = [
    '/team-setup',
    '/my-kioku',
    '/heartphial',
    '/character-crys',
    '/portraits',
    '/kioku-grid',
    '/kioku-bars',
    '/kioku-sheet',
].filter(Boolean)
const group2Paths = [
    '/profile',
    '/account-compare',
    '/sa-simulator-multiple',
    '/pve-simulator',
    '/pvp-simulator',
].filter(Boolean)
const group3Paths = [
    '/pvp-how-to',
    '/gacha-rate',
    '/link-raid',
    '/tier-list-maker',
    '/about',
].filter(Boolean)

// The old single-hit model's pages (models/ScoreAttackTeam), kept next to each other on their own row.
const oldModelPaths = [
    '/sa-simulator-single',
    '/sa-simulator-multiple-old',
]

function routeForPath(path: string) {
    return router.getRoutes().find(r => r.path === path)
}
</script>

<template>
    <div id="app">
        <header>
            <CloudSyncWidget />
            <div class="title-row">
                <img :src="icon" alt="App Icon" class="app-icon" />
                <h1>
                    <template v-for="(part, i) in titleParts" :key="i">
                        <img v-if="part.type === 'img'" :src="part.src" alt="" class="title-img" />
                        <TitleSelfBuffAnim v-else-if="part.type === 'anim'" :src="part.src" />
                        <template v-else>{{ part.value }}</template>
                    </template>
                </h1>
            </div>
            <nav>
                <div v-for="paths in [group1Paths, group2Paths, group3Paths, oldModelPaths]">
                    <template v-for="path in paths" :key="path">
                        <router-link :to="path" :class="{ 'nav-new': isNew(path) }">
                            {{ routeForPath(path)?.name }}
                            <NewBadge v-if="isNew(path)" />
                        </router-link>
                    </template>
                </div>
                <div v-if="beta">
                    <router-link to="/beta">Beta Settings</router-link>
                    <router-link to="/analytics">Analytics</router-link>
                    <router-link to="/analytics-user">User Analytics</router-link>
                    <router-link to="/kanban">TO-DOs</router-link>
                </div>
            </nav>
        </header>

        <div v-if="pageLoading" class="page-loading-bar" role="progressbar" aria-label="Loading page"></div>
        <main>
            <div v-if="pageLoading" class="page-loading" aria-live="polite">
                <span class="page-loading-spinner"></span>
                Loading page…
            </div>
            <div v-else-if="pageLoadError" class="page-load-error" role="alert">
                Couldn't open {{ pageLoadError }}. Check your connection and try again, or reload the page.
            </div>
            <router-view v-show="!pageLoading" />
        </main>
    </div>
</template>


<style>
#app {
    font-family: Avenir, Helvetica, Arial, sans-serif;
    margin: 0 auto auto auto;
    padding: 0;
    text-align: center;
    min-width: 850px;
}

header {
    padding: 1rem;
    align-items: center;
}

main {
    margin: 0 auto;
    padding: 2rem;
}

nav a {
    margin: 0 1rem;
    text-decoration: none;
    color: var(--accent-soft);
}

nav a.router-link-active {
    font-weight: bold;
    color: var(--accent-strong);
}

nav a.nav-new {
    position: relative;
    background: linear-gradient(90deg,
            var(--accent-soft) 0%,
            #ffe066 40%,
            #ffb347 60%,
            var(--accent-soft) 100%);
    background-size: 200% auto;
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
    animation: shimmer 2s linear infinite;
    font-weight: 600;
}

nav a.nav-new.router-link-active {
    -webkit-text-fill-color: transparent;
}

@keyframes shimmer {
    0% {
        background-position: 200% center;
    }

    100% {
        background-position: -200% center;
    }
}

.title-row {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 1rem;
    /* Clears the fixed profile buttons in the top right corner (CloudSyncWidget). */
    margin-top: 40px;
    margin-bottom: 1rem;
}

.app-icon {
    width: 52px;
    height: 52px;
    object-fit: contain;
}

.title-row h1 {
    margin: 0;
    line-height: 1;
}

.title-img {
    height: 1.1em;
    width: auto;
    vertical-align: middle;
    object-fit: contain;
}

@media (max-width: 768px) {
    #app {
        min-width: 100%;
    }

    main {
        padding: 1rem;
    }

    .title-row h1 {
        font-size: 1.5em;
    }

    nav a {
        margin: 0 0.25rem;
        font-size: 0.8em;
    }
}

@media (max-width: 480px) {
    main {
        padding: 0.75rem;
    }

    header {
        padding: 0.75rem;
    }

    .title-row h1 {
        font-size: 1.2em;
    }

    .app-icon {
        width: 36px;
        height: 36px;
    }

    nav a {
        margin: 0 0.15rem;
        font-size: 0.65em;
    }
}

/* Loading indicator while an on-demand page is downloaded (see pageLoading in router/index.ts). */
.page-loading-bar {
    position: fixed;
    top: 0;
    left: 0;
    height: 3px;
    width: 30%;
    background: var(--accent);
    z-index: 1000;
    animation: page-loading-slide 1.1s ease-in-out infinite;
}

@keyframes page-loading-slide {
    0% { transform: translateX(-100%); }
    100% { transform: translateX(400%); }
}

.page-loading,
.page-load-error {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 0.6em;
    padding: 3em 1em;
    font-size: 1.1em;
    opacity: 0.85;
}

.page-load-error {
    color: var(--danger);
}

.page-loading-spinner {
    width: 1.1em;
    height: 1.1em;
    border: 3px solid currentColor;
    border-right-color: transparent;
    border-radius: 50%;
    animation: page-loading-spin 0.8s linear infinite;
}

@keyframes page-loading-spin {
    to { transform: rotate(360deg); }
}

@media (prefers-reduced-motion: reduce) {
    .page-loading-bar,
    .page-loading-spinner {
        animation-duration: 3s;
    }
}
</style>
