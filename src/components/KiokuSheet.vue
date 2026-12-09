<template>
    <div class="sheet-wrap">
        <section class="card sheet-controls">
            <span class="filters-heading">Show</span>
            <label v-for="sec in SHEET_SECTIONS" :key="sec.id" class="filter-chip"
                :class="{ active: !hiddenSections.includes(sec.id) }">
                <input type="checkbox" :checked="!hiddenSections.includes(sec.id)" @change="toggleSection(sec.id)" />
                {{ sec.label }}
            </label>
            <label class="filter-chip" :class="{ active: onlySelected }"
                :title="selected.length ? 'Only the Kioku you clicked in the header' : 'Click Kioku in the header to select them'">
                <input type="checkbox" v-model="onlySelected" :disabled="!selected.length" /> Only selected ({{ selectedShown }})
            </label>
            <button v-if="selected.length" type="button" class="filter-chip" @click="selected = []">Clear selection</button>
            <button v-if="sortRow" type="button" class="filter-chip" @click="sortRow = ''">Unsort</button>
        </section>

        <p class="sheet-desc">Every buff and debuff of each Kioku at max skill level, from its skills, ability, ascensions
            and EX crystalis (follow-ups and switch skills included). The number is what it gives anyone from A0; the
            coloured extras need what their icon shows: an element, role or ailment, an HP condition (heart) or an
            ascension (A1-A5). Tiers of one effect count their highest, different sources add up, stacking effects at
            max stacks. Conditions are not checked. Click an effect to sort by it, a Kioku to select it. Hover a cell for
            its sources.</p>

        <p v-if="!columns.length" class="sheet-empty">No Kioku to show with the current filters.</p>
        <div v-else class="sheet-scroll">
            <table class="sheet">
                <thead>
                    <tr>
                        <th class="sheet-corner">Effect</th>
                        <th v-for="c in columns" :key="c.id" class="sheet-head" :class="{ selected: selected.includes(c.id) }"
                            :title="`${c.name}${selected.includes(c.id) ? ' (selected)' : ''}`" @click="toggleSelected(c.id)">
                            <img class="sheet-thumb" :class="c.borderClass"
                                :src="`/exedra-dmg-calc/kioku_images/${c.id}_thumbnail.png`" :alt="c.name" />
                        </th>
                    </tr>
                </thead>
                <tbody>
                    <template v-for="sec in shownSections" :key="sec.id">
                        <tr class="sheet-section">
                            <th class="sheet-section-label" :colspan="1">{{ sec.label }}</th>
                            <td :colspan="columns.length"></td>
                        </tr>
                        <tr v-for="row in rowsOf(sec.id)" :key="row.key">
                            <th class="sheet-label" :class="{ sorted: sortRow === row.key }"
                                :title="`Sort the Kioku by ${row.label}`" @click="toggleSort(row.key)">
                                {{ row.label }}<span v-if="!row.unit" class="sheet-flat"> (flat)</span>
                                <span v-if="sortRow === row.key" class="sheet-sort">▼</span>
                            </th>
                            <td v-for="c in columns" :key="c.id" class="sheet-cell"
                                :title="cellTitle(row, row.cells.get(c.name))">
                                <template v-if="row.cells.get(c.name)">
                                    <span v-if="row.cells.get(c.name)!.main" class="sheet-main">
                                        {{ fmtPart(row.cells.get(c.name)!.main!.value, row.unit) }}</span>
                                    <span v-for="(p, i) in row.cells.get(c.name)!.extras" :key="i" class="sheet-extra"
                                        :style="{ borderColor: partColor(p), color: partColor(p) }">
                                        {{ fmtExtra(p.value, row.unit) }}
                                        <img v-for="el in p.elements" :key="el" class="sheet-icon"
                                            :src="`/exedra-dmg-calc/elements/${el}.png`" :alt="el" />
                                        <img v-for="r in p.roles" :key="r" class="sheet-icon"
                                            :src="`/exedra-dmg-calc/roles/${r}.png`" :alt="r" />
                                        <img v-for="a in p.ailments" :key="a" class="sheet-icon"
                                            :src="`/exedra-dmg-calc/aliments/${capitalize(a)}.png`" :alt="a" />
                                        <span v-if="p.hp" class="sheet-hp" aria-label="HP condition">♥</span>
                                        <span v-if="p.ascension" class="sheet-asc">A{{ p.ascension }}</span>
                                    </span>
                                </template>
                            </td>
                        </tr>
                    </template>
                </tbody>
            </table>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed } from "vue"
import { buildSheet, fmtExtra, fmtPart, SHEET_SECTIONS, type SheetCell, type SheetPart, type SheetRow, type SheetSection } from "../models/KiokuSheet"
import { drawSheetImage } from "../utils/sheetCanvas"
import { useSetting } from "../store/settingsStore"

/** The Kioku to show (the page's filtered list), in order. */
const props = defineProps<{ characters: { id: number, name: string, borderClass?: string }[] }>()

const hiddenSections = useSetting<SheetSection[]>("sheetHiddenSections", [])
const selected = useSetting<number[]>("sheetSelected", [])
const onlySelected = useSetting("sheetOnlySelected", false)
const sortRow = useSetting("sheetSortRow", "")

const toggleSection = (id: SheetSection) => {
    hiddenSections.value = hiddenSections.value.includes(id) ? hiddenSections.value.filter(s => s !== id) : [...hiddenSections.value, id]
}
const toggleSelected = (id: number) => {
    selected.value = selected.value.includes(id) ? selected.value.filter(s => s !== id) : [...selected.value, id]
}
const toggleSort = (key: string) => { sortRow.value = sortRow.value === key ? "" : key }

const shownSections = computed(() => SHEET_SECTIONS.filter(s => !hiddenSections.value.includes(s.id) && rowsOf(s.id).length))
const selectedShown = computed(() => props.characters.filter(c => selected.value.includes(c.id)).length)

const rows = computed(() => buildSheet(props.characters.map(c => c.name)))

// A cell's total (main + extras), for sorting
const total = (cell?: SheetCell) => cell ? (cell.main?.value ?? 0) + cell.extras.reduce((s, p) => s + p.value, 0) : -1

const columns = computed(() => {
    let list = props.characters.map(c => ({ id: c.id, name: c.name, borderClass: c.borderClass ?? "" }))
    if (onlySelected.value && selectedShown.value) list = list.filter(c => selected.value.includes(c.id))
    const row = rows.value.find(r => r.key === sortRow.value)
    if (row) {
        // by the main number first (what anyone gets), then everything
        list = [...list].sort((a, b) => {
            const ca = row.cells.get(a.name), cb = row.cells.get(b.name)
            return (cb?.main?.value ?? -1) - (ca?.main?.value ?? -1) || total(cb) - total(ca)
        })
    }
    return list
})

// Only rows some shown Kioku has
const rowsOf = (section: SheetSection): SheetRow[] => {
    const names = new Set(columns.value.map(c => c.name))
    return rows.value.filter(r => r.section === section && [...r.cells.keys()].some(n => names.has(n)))
}

const ELEMENT_COLORS: Record<string, string> = {
    Flame: "#ef6b5b", Aqua: "#5aa7f0", Forest: "#6cc46a", Light: "#e9cf5a", Dark: "#b07ae0", Void: "#9fb3c8",
}
const partColor = (p: SheetPart) =>
    p.elements.length === 1 ? ELEMENT_COLORS[p.elements[0]] ?? "#c9a06a"
        : p.roles.length || p.elements.length ? "#d9a35b"
            : p.ailments.length ? "#c08be8"
                : p.hp ? "#e2475e"
                    : "#9fd1a0" // ascension only

const capitalize = (s: string) => s[0].toUpperCase() + s.slice(1).toLowerCase()

/** The sheet as shown (sections, rows, columns, sort) drawn on a canvas, for the page's image export
 *  (utils/sheetCanvas: the DOM-to-image export can't handle a table this big). */
const renderImage = () => {
    const sorted = rows.value.find(r => r.key === sortRow.value)
    return drawSheetImage({
        title: "Kioku Sheet",
        subtitle: sorted ? `Sorted by ${sorted.label}` : undefined,
        columns: columns.value,
        sections: shownSections.value.map(sec => ({
            label: sec.label,
            rows: rowsOf(sec.id).map(r => ({ label: r.label, unit: r.unit, cells: columns.value.map(c => r.cells.get(c.name)) })),
        })),
        partColor,
    })
}
defineExpose({ renderImage })


const RANGE: Record<number, string> = { [-1]: "self", 1: "one target", 2: "proximity", 3: "all" }
const cellTitle = (row: SheetRow, cell?: SheetCell): string => {
    if (!cell) return ""
    const part = (p: SheetPart) => {
        const needs = [...p.elements, ...p.roles, ...p.ailments.map(capitalize), p.hp ? "HP condition" : "", p.ascension ? `A${p.ascension}` : ""].filter(Boolean)
        const lines = p.rows.map(r => `  • ${r.source}: ${fmtPart(r.value, row.unit)}${r.stacks > 1 ? ` × ${r.stacks} stacks` : ""}${r.turns > 0 && r.turns < 99 ? `, ${r.turns} turns` : ""}, ${RANGE[r.range] ?? "?"}${r.text ? ` - ${r.text}` : ""}`)
        return [`${needs.length ? `Needs ${needs.join(" + ")}` : "Anyone"}: ${fmtPart(p.value, row.unit)}`, ...lines].join("\n")
    }
    return [row.label, ...[cell.main, ...cell.extras].filter((p): p is SheetPart => !!p).map(part)].join("\n")
}
</script>

<style scoped>
/* a centred card without the page cards' flex row (the chips use the global .filter-chip) */
.card {
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    padding: 0.65rem 1rem;
    margin: 0 auto 0.6rem;
    max-width: 1100px;
    box-sizing: border-box;
}





.sheet-controls {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
}

.sheet-desc,
.sheet-empty {
    max-width: 1100px;
    margin: 0.5rem auto 0.75rem;
    padding: 0 1rem;
    font-size: 0.85rem;
    color: var(--muted);
    text-align: center;
}

.sheet-scroll {
    overflow: auto;
    max-height: 80vh;
}


.sheet {
    border-collapse: separate;
    border-spacing: 0;
    margin: 0 auto;
    font-size: 0.8rem;
}

.sheet th,
.sheet td {
    border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    border-right: 1px solid rgba(255, 255, 255, 0.05);
    padding: 0.25rem 0.4rem;
    background: var(--bg);
}

/* sticky header row and label column */
.sheet thead th {
    position: sticky;
    top: 0;
    z-index: 2;
}

.sheet-corner,
.sheet-label,
.sheet-section-label {
    position: sticky;
    left: 0;
    z-index: 1;
    text-align: left;
    white-space: nowrap;
}

/* above the header cells scrolling under it (".sheet thead th" alone would win on specificity) */
.sheet thead th.sheet-corner {
    z-index: 3;
    left: 0;
}

.sheet-head {
    cursor: pointer;
    padding: 0.2rem;
    text-align: center;
    vertical-align: middle;
}

.sheet-head.selected {
    background: rgba(233, 207, 90, 0.25);
}

.sheet-thumb {
    width: 40px;
    height: 40px;
    border-radius: 50%;
    display: block;
    margin: 0 auto;
    box-sizing: border-box;
    border: 2px solid transparent;
}

.sheet-section-label {
    color: var(--accent);
    font-size: 0.7rem;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    padding-top: 0.6rem;
}

.sheet-section td {
    padding-top: 0.6rem;
}

.sheet-label {
    cursor: pointer;
    font-weight: 600;
}

.sheet-label.sorted {
    color: var(--accent);
}

.sheet-flat {
    font-weight: 400;
    opacity: 0.6;
}

.sheet-sort {
    font-size: 0.6rem;
}

.sheet-cell {
    text-align: center;
    white-space: nowrap;
    min-width: 48px;
}

.sheet-main {
    font-weight: 700;
}

.sheet-extra {
    display: inline-flex;
    align-items: center;
    gap: 1px;
    margin-left: 3px;
    padding: 0 3px;
    border: 1px solid;
    border-radius: 6px;
    font-size: 0.7rem;
    line-height: 1.3;
}

.sheet-icon {
    width: 12px;
    height: 12px;
    object-fit: contain;
}

.sheet-hp {
    color: #e2475e;
}

.sheet-asc {
    font-size: 0.6rem;
    font-weight: 700;
    color: #9fd1a0;
}
</style>
