import { createRouter, createWebHashHistory } from 'vue-router'
import { ref } from 'vue'
import logEvent from '../utils/analytics'

const routes = [
    { path: '/profile', name: 'Profile + Friends', component: () => import('../pages/ProfilePage.vue'), meta: { version: 0 } },
    { path: '/team-setup', name: 'Kioku Setup', component: () => import('../pages/TeamSetupPage.vue'), meta: { version: 3 } },
    { path: '/portraits', name: 'Portraits', component: () => import('../pages/PortraitSetupPage.vue'), meta: { version: 1 } },
    { path: '/account-compare', name: 'Account Comparison', component: () => import('../pages/AccountComparisonPage.vue'), meta: { version: 0 } },
    { path: '/sa-simulator-multiple', name: 'Highest Dmg Calc', component: () => import('../pages/BestTeamPage.vue'), meta: { version: 0 } },
    { path: '/sa-simulator-single', name: 'Old Single Hit Calc', component: () => import('../pages/SingleTeamPage.vue'), meta: { version: 0 } },
    { path: '/sa-simulator-multiple-old', name: 'Old Best SA Team Calculator', component: () => import('../pages/OldBestTeamPage.vue'), meta: { version: 0 } },
    { path: '/pvp-simulator', name: 'PvP Simulator', component: () => import('../pages/PvpTeamPage.vue'), meta: { version: 1 } },
    { path: '/pve-simulator', name: 'PvE Simulator', component: () => import('../pages/PvESimulatorPage.vue'), meta: { version: 1 } },
    { path: '/pvp-how-to', name: 'PvP 101', component: () => import('../pages/Pvp101Page.vue'), meta: { version: 0 } },
    { path: '/kioku-grid', name: 'Grid', component: () => import('../pages/KiokuGridPage.vue'), meta: { version: 1 } },
    { path: '/kioku-bars', name: 'Bars', component: () => import('../pages/KiokuGridPage.vue'), props: { view: 'bars' }, meta: { version: 0 } },
    { path: '/kioku-sheet', name: 'Sheet', component: () => import('../pages/KiokuGridPage.vue'), props: { view: 'sheet' }, meta: { version: 1 } },
    { path: '/heartphial', name: 'Heartphial', component: () => import('../pages/HeartphialPage.vue'), meta: { version: 1 } },
    { path: '/link-raid', name: 'Link Raid Tool', component: () => import('../pages/LinkRaid.vue'), meta: { version: 0 } },
    { path: '/crys-reroll', name: 'Crystalis Reroller', component: () => import('../pages/CrysReroll.vue'), meta: { version: 0 } },
    { path: '/character-crys', name: 'Crystalis', component: () => import('../pages/CharacterCrysPage.vue'), meta: { version: 2 } },
    { path: '/character-crys-edit', name: 'Crystalis Edit', component: () => import('../pages/CharacterCrysEditPage.vue'), meta: { version: 1 } },
    { path: '/tier-lists', name: 'Tier Lists', component: () => import('../pages/TierLists.vue'), meta: { version: 0 } },
    { path: '/about', name: 'About', component: () => import('../pages/About.vue'), meta: { version: 0 } },
    { path: '/my-kioku', name: 'My Box', component: () => import('../pages/AccountHasPage.vue'), meta: { version: 1 } },
    { path: '/gacha-rate', name: 'Gacha Rate+Sim', component: () => import('../pages/GachaRatePage.vue'), meta: { version: 0 } },
    { path: '/tier-list-maker', name: 'Tier List Maker', component: () => import('../pages/TierListMakerPage.vue'), meta: { version: 1 } },
    { path: '/analytics', name: 'Analytics Dashboard', component: () => import('../pages/AnalyticsDashboard.vue') },
    { path: '/analytics-user', name: 'User Analytics Dashboard', component: () => import('../pages/AnalyticsUserPage.vue') },
    { path: '/kanban', name: 'Kanban Board', component: () => import('../pages/KanbanBoardPage.vue') },
    { path: '/beta', name: 'Beta Settings', component: () => import('../pages/BetaStuff.vue'), meta: { reloadOnLeave: true } },
    // Bare root and unknown paths. Last, so every real route matches first.
    { path: '/:pathMatch(.*)*', name: 'Not Found', component: () => import('../pages/NotFoundPage.vue') },
]

const router = createRouter({
    history: createWebHashHistory(),
    routes
})

// Pages are loaded on demand, and the heavy ones (simulators, calculators) take a while to download and parse.
// pageLoading drives the loading indicator in App.vue; it only turns on after a short delay so fast navigations
// don't flash it. pageLoadError is set when a page could not be loaded at all.
export const pageLoading = ref(false)
export const pageLoadError = ref<string | null>(null)
let loadingTimer: ReturnType<typeof setTimeout> | undefined
const stopLoading = () => {
    clearTimeout(loadingTimer)
    loadingTimer = undefined
    pageLoading.value = false
}
router.beforeEach(() => {
    pageLoadError.value = null
    clearTimeout(loadingTimer)
    loadingTimer = setTimeout(() => { pageLoading.value = true }, 150)
})
router.afterEach(stopLoading)

// Pages are loaded on demand. After a deploy the old chunk files are gone, so a tab opened before the deploy fails
// to load the next page: reload once to pick up the new build (the session flag stops a reload loop).
router.onError((error, to) => {
    stopLoading()
    const chunkFailed = /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/i.test(String(error?.message ?? error))
    if (!chunkFailed || sessionStorage.getItem('chunkReload') === to.fullPath) {
        console.error('Failed to open page', to.fullPath, error)
        pageLoadError.value = String(to.name ?? to.fullPath)
        return
    }
    sessionStorage.setItem('chunkReload', to.fullPath)
    window.location.hash = to.fullPath
    window.location.reload()
})

router.afterEach((to, from) => {
    if (from.meta?.reloadOnLeave) {
        window.location.reload()
        return
    }

    try {
        logEvent('page_view', { path: to.fullPath, name: to.name })
    } catch (err) {
        console.error('Failed to log page view', err)
    }
})
export default router
