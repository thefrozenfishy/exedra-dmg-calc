<template>
    <section class="card">
        <span class="filters-heading">Import</span>
        <div class="toolbar-right">
            <button class="btn btn-sm" @click="triggerImportFile">Import Crys Data and Kioku Levels</button>
            <NewBadge id="import-crys-data" />
            <input ref="importFileInputRef" type="file" accept=".json,application/json" class="hidden-file-input"
                @change="onImportFileChange" />
        </div>
        <a href="https://github.com/thefrozenfishy/exedra-link-raid-automation/releases/latest" class="external-link" target="_blank"
            rel="noopener noreferrer">
            Use the crys reader in the Link Raid Automation tool to generate your import file automatically
            <svg class="external-link-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
                stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                <polyline points="15 3 21 3 21 9" />
                <line x1="10" y1="14" x2="21" y2="3" />
            </svg>
        </a>

        <div class="external-link">Now also on android! <NewBadge id="android-import-crys-data" /></div>

    </section>

    <CrysImportModal v-model="showImportModal" :diff-characters="importDiff" @apply="onApplyImport"
        :version-warning="importVersionWarning" />
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import NewBadge from './NewBadge.vue'
import CrysImportModal from './CrysImportModal.vue'
import { useCharacterStore } from '../store/characterStore'
import { buildCrysImportDiff, applyCrysImportDiff, extractImportVersion, type CrysDiffCharacter, type CrysImportData } from '../utils/crysImport'
import { useSetting } from '../store/settingsStore.js'
import { KiokuConstants } from '../types/KiokuTypes.js'
import { decodeCrysLink } from '../utils/crysLink'

const store = useCharacterStore()
const playerLevel = useSetting("playerLevel", KiokuConstants.maxKiokuLvl)

const importFileInputRef = ref<HTMLInputElement | null>(null)
const showImportModal = ref(false)
const importDiff = ref<CrysDiffCharacter[]>([])
const importVersionWarning = ref<{ message: string; url: string } | null>(null)

function triggerImportFile() {
    importFileInputRef.value?.click()
}

/** Crys reader versions below this are the old standalone tool (exedra-crys-reader, v1-v4x); it is
 *  now part of the link raid tool, whose release numbers (200+) the readings carry from then on. */
const FIRST_LINK_RAID_VERSION = 50

async function checkGitVersionMatch(importedVersion: string) {
    try {
        const cleanImported = Number(importedVersion.replace(/^version-/, "").replace(/^v/, ""))
        if (!Number.isFinite(cleanImported)) return
        const res = await fetch("https://api.github.com/repos/thefrozenfishy/exedra-link-raid-automation/releases/latest")
        if (res.ok) {
            const data = await res.json()
            const gitVersion = (data.tag_name || "").replace(/^version-/, "").replace(/^v/, "")
            const url = `https://github.com/thefrozenfishy/exedra-link-raid-automation/releases/tag/version-${gitVersion}`

            if (cleanImported < FIRST_LINK_RAID_VERSION) {
                importVersionWarning.value = {
                    message: `The crys reader is now part of the Link Raid Automation tool (v${gitVersion}); you are on the old crys reader ${importedVersion}`,
                    url,
                }
            } else if (Number(gitVersion) > cleanImported) {
                importVersionWarning.value = {
                    message: `New version available: v${gitVersion}, you are on ${importedVersion}`,
                    url,
                }
            } else {
                importVersionWarning.value = null
            }
        }
    } catch (e) {
        console.error("Failed to get git version", e)
    }
}

/** Shared by the file picker and "Send to Toolbox" links: diff the reading and show the modal. */
async function importText(text: string) {
    const parsed = JSON.parse(text) as CrysImportData

    importVersionWarning.value = null
    const importedVersion = extractImportVersion(parsed)
    if (importedVersion) {
        await checkGitVersionMatch(importedVersion.toString())
    }

    const [newPlayerLevel, diff] = buildCrysImportDiff(store.characters, parsed)

    if (!diff.length) {
        alert("No differences found between your saved data and this file.")
        return
    }
    if (newPlayerLevel > playerLevel.value) playerLevel.value = newPlayerLevel

    importDiff.value = diff
    showImportModal.value = true
}

// "Send to Toolbox" from the account reader: #/character-crys?crys=<packed reading>
const route = useRoute()
const router = useRouter()
onMounted(async () => {
    const packed = route.query.crys
    if (typeof packed !== 'string' || !packed) return
    // drop it from the address bar right away (it can be long, and shouldn't import twice)
    const { crys: _crys, ...rest } = route.query
    router.replace({ query: rest })
    try {
        await importText(await decodeCrysLink(packed))
    } catch (err) {
        console.error("Failed to read the crys link:", err)
        alert("Couldn't read the data from the account reader. Try sending it again, or import the file.")
    }
})

function onImportFileChange(e: Event) {
    const input = e.target as HTMLInputElement
    const file = input.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = async (ev) => {
        try {
            await importText(ev.target?.result as string)
        } catch (err) {
            console.error("Failed to parse crys import file:", err)
            alert("Couldn't read that file. Make sure it's a valid crys export JSON.")
        }
    }
    reader.onerror = () => {
        console.error("Failed to read crys import file:", reader.error)
        alert("Couldn't read that file.")
    }
    reader.readAsText(file)

    input.value = ""
}

function onApplyImport(selectedKeys: Set<string>) {
    applyCrysImportDiff(store.updateChar, importDiff.value, selectedKeys)
    importDiff.value = []
}
</script>

<style scoped>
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

.toolbar-right {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    flex-wrap: wrap;
}

.hidden-file-input {
    display: none;
}







</style>
