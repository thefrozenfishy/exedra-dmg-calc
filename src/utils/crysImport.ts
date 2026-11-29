import { relevantCrys, getSubCrystalises, subCrysTranslate, type Character, type CrystalisSelection } from '../types/KiokuTypes'

type CrysImportMeta = {
    equipOrder?: string[],
    kiokuLevel?: string | number,
    magicLevel?: string | number,
    specialLvl?: string | number,
    ascension?: string | number,
    version?: string,
    /**
     * Sub-stats the reader had to guess (the game cut the text off): crys name -> slot indices.
     * Always present ({} when nothing was guessed) from readers that record it.
     */
    guessed?: Record<string, number[]>,
}
export type CrysImportData = Record<string, Record<string, any>>

interface CrysDiffSubSlot {
    oldId: number
    newId: number
    oldLabel: string
    newLabel: string
    changed: boolean
    /** The import had a guessed value of the same stat; the existing one was kept. */
    keptOverGuess?: boolean
}

/** "Increases HP recovery amount by 2%." -> "Increases HP recovery amount by " (the stat itself). */
function subStatKind(label: string): string {
    const m = /^(.*?)\d/.exec(label)
    return (m ? m[1] : label).trim().toLowerCase()
}

/**
 * Sub-stats whose text the game cuts off on some screens, so readers without guess info may have
 * filled in the value: only "Increases HP recovery amount by …" (37 characters; the next longest,
 * debuff hit rate at 34, has always been read whole).
 */
const CUT_OFF_PRONE = 35

/**
 * Should the existing sub-stat be kept over the imported one? Only when both are the same stat
 * and the imported value is (likely) a guess: marked in meta.guessed, or, for files without that
 * info, a value of a stat whose text gets cut off. A guess still fills an empty slot or replaces a
 * different stat, and a value that was read whole always wins.
 */
function keepOverGuess(oldLabel: string, newLabel: string, marked: boolean | undefined): boolean {
    if (subStatKind(oldLabel) !== subStatKind(newLabel)) return false
    if (marked !== undefined) return marked
    return newLabel.length >= CUT_OFF_PRONE
}

interface CrysDiffItem {
    key: string
    selectionAbilityMstId: number
    crysName: string
    oldEnabled: boolean
    newEnabled: boolean
    oldUseIndex: number
    newUseIndex: number
    subSlots: CrysDiffSubSlot[]
    unmatched: string[]
}

export interface CrysDiffCharacter {
    char: Character
    items: CrysDiffItem[]
    equipOrderUnmatched: string[]
    kiokuLvl?: number
    magicLvl?: number
    specialLvl?: number,
    ascension?: number,
    enabled?: boolean,
}

function buildSubCrysMaps() {
    const descToId: Record<string, number> = {}
    const idToLabel: Record<number, string> = {}
    for (const c of getSubCrystalises()) {
        descToId[c.description] = c.selectionAbilityMstId
        idToLabel[c.selectionAbilityMstId] = c.description || "—"
    }
    return { descToId, idToLabel }
}

function splitMeta(entry: Record<string, any>): { meta?: CrysImportMeta; crysMap: Record<string, string[]> } {
    const { meta, ...crysMap } = entry
    return { meta, crysMap }
}

export function extractImportVersion(importData: CrysImportData): number {
    let highestVer = -Infinity
    for (const rawEntry of Object.values(importData)) {
        if (rawEntry?.meta?.version) {
            let ver = String(rawEntry.meta.version)
            if (ver.startsWith("v")) ver = ver.slice(1)
            if (ver === "DEV") ver = "1000"
            if (Number(ver) && Number(ver) > highestVer) highestVer = Number(ver)
        }
    }
    return highestVer
}

export function buildCrysImportDiff(characters: Character[], importData: CrysImportData): [number, CrysDiffCharacter[]] {
    const { descToId, idToLabel } = buildSubCrysMaps()

    const result: CrysDiffCharacter[] = []
    let highestKiokuLevel = 0

    for (const [importCharName, rawEntry] of Object.entries(importData)) {
        const char = characters.find(c => c.name === importCharName)
        if (!char) continue

        const { meta, crysMap } = splitMeta(rawEntry)
        const guessed = meta?.guessed

        const equipOrder = meta?.equipOrder ?? null
        const importedMagicLvl = meta?.magicLevel != null ? Number(meta.magicLevel) : undefined
        const importedSpecialLvl = meta?.specialLvl != null ? Number(meta.specialLvl) : undefined
        const importedAscension = meta?.ascension != null ? Number(meta.ascension) : undefined
        const importedKiokuLvl = meta?.kiokuLevel != null ? Number(meta.kiokuLevel) : undefined
        if (importedKiokuLvl && importedKiokuLvl > highestKiokuLevel) highestKiokuLevel = importedKiokuLvl

        // No equipOrder in the import => leave crys untouched, only levels are imported
        const allCrys = equipOrder ? relevantCrys(char.id) : []

        const equipOrderUnmatched = equipOrder
            ? equipOrder.filter(name => name !== null && !allCrys.some(c => c.name === name))
            : []

        const items: CrysDiffItem[] = []

        for (const crys of allCrys) {
            const rawSubs: string[] | undefined = crysMap[crys.name]
            const impliedByEquip = !!equipOrder && rawSubs == null && equipOrder.includes(crys.name)
            const newEnabled = rawSubs != null || impliedByEquip

            const existing = char.crysOptions[crys.selectionAbilityMstId]
            const oldEnabled = existing?.enabled ?? false
            const oldSubIds = existing?.subCrys?.length === 3 ? existing.subCrys : [0, 0, 0]
            const oldUseIndex = existing?.useIndex ?? 0

            const unmatched: string[] = []
            let newSubIds = oldSubIds

            if (newEnabled) {
                const padded = [...(rawSubs ?? [])].slice(0, 3)
                while (padded.length < 3) padded.push("")

                newSubIds = padded.map(raw => {
                    if (!raw) return 0
                    const translated = subCrysTranslate(raw)
                    const id = descToId[translated]
                    if (id == null) {
                        unmatched.push(raw)
                        return 0
                    }
                    return id
                })
            }

            const newUseIndex = equipOrder
                ? (() => {
                    const idx = equipOrder.indexOf(crys.name)
                    return idx === -1 ? 0 : idx + 1
                })()
                : oldUseIndex

            const subSlots: CrysDiffSubSlot[] = [0, 1, 2].map(i => {
                const oldId = oldSubIds[i] ?? 0
                let newId = newSubIds[i] ?? 0
                const oldLabel = idToLabel[oldId] ?? "—"
                let keptOverGuess = false
                if (oldId && newId && oldId !== newId) {
                    // undefined = a file without guess info (older reader): fall back to the stat
                    const marked = guessed ? (guessed[crys.name] ?? []).includes(i) : undefined
                    if (keepOverGuess(oldLabel, idToLabel[newId] ?? "", marked)) {
                        newId = oldId
                        keptOverGuess = true
                    }
                }
                return {
                    oldId,
                    newId,
                    oldLabel,
                    newLabel: idToLabel[newId] ?? "—",
                    changed: oldId !== newId,
                    keptOverGuess,
                }
            })

            const enabledChanged = oldEnabled !== newEnabled
            const subChanged = subSlots.some(s => s.changed)
            const useIndexChanged = oldUseIndex !== newUseIndex

            if (!enabledChanged && !subChanged && !useIndexChanged) continue

            items.push({
                key: `${char.id}-${crys.selectionAbilityMstId}`,
                selectionAbilityMstId: crys.selectionAbilityMstId,
                crysName: crys.name,
                oldEnabled,
                newEnabled,
                oldUseIndex,
                newUseIndex,
                subSlots,
                unmatched,
            })
        }

        const kiokuChanged = importedKiokuLvl != null && !isNaN(importedKiokuLvl) && importedKiokuLvl !== char.kiokuLvl
        const magicChanged = importedMagicLvl != null && !isNaN(importedMagicLvl) && importedMagicLvl !== char.magicLvl
        const specialChanged = importedSpecialLvl != null && !isNaN(importedSpecialLvl) && importedSpecialLvl !== char.specialLvl
        const ascensionChanged = importedAscension != null && !isNaN(importedAscension) && importedAscension !== char.ascension

        if (items.length || kiokuChanged || magicChanged || specialChanged || ascensionChanged || !char.enabled) {
            result.push({
                char,
                items,
                equipOrderUnmatched,
                kiokuLvl: importedKiokuLvl,
                magicLvl: importedMagicLvl,
                specialLvl: importedSpecialLvl,
                ascension: importedAscension,
                enabled: char.enabled,
            })
        }
    }

    return [highestKiokuLevel, result.sort((a, b) => a.char.id - b.char.id)]
}

export function applyCrysImportDiff(
    updateChar: (char: Character) => void,
    diffCharacters: CrysDiffCharacter[],
    selectedKeys: Set<string>
) {
    for (const { char, items, kiokuLvl, magicLvl, specialLvl, ascension } of diffCharacters) {
        const selectedItems = items.filter(i => selectedKeys.has(i.key))
        if (items.length > 0 && !selectedItems.length) continue

        const updatedOptions: Record<number, CrystalisSelection> = { ...char.crysOptions }
        for (const item of selectedItems) {
            updatedOptions[item.selectionAbilityMstId] = {
                enabled: item.newEnabled,
                useIndex: item.newUseIndex,
                subCrys: item.subSlots.map(s => s.newId),
            }
        }

        const updatedChar: Character = {
            ...char,
            crysOptions: updatedOptions,
        }

        if (kiokuLvl != null && !isNaN(kiokuLvl)) {
            updatedChar.kiokuLvl = kiokuLvl
        }
        if (magicLvl != null && !isNaN(magicLvl)) {
            updatedChar.magicLvl = magicLvl
        }
        if (specialLvl != null && !isNaN(specialLvl)) {
            updatedChar.specialLvl = specialLvl
        }
        if (ascension != null && !isNaN(ascension)) {
            updatedChar.ascension = ascension
        }
        if (!char.enabled) {
            updatedChar.enabled = true
        }

        updateChar(updatedChar)
    }
}
