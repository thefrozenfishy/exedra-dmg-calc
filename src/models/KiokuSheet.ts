// The Sheet page (KiokuGridPage view "sheet"): every Kioku's buffs and debuffs as numbers, one row per kind of
// (de)buff, one column per Kioku, for comparing them side by side ("a fancy excel sheet").
//
// Read from master data alone (no simulation): the basic attack, battle skill, ultimate (max level), ability (max
// level), all five ascensions and the EX crystalis, with follow-ups, switch skills and step-up skills followed
// (KiokuArchetypes.kitArchetypeRows). Conditions are not evaluated: a conditional row still counts.
//
// A cell's main number is what the Kioku gives anyone, from A0: rows of one source and one limit are tiers (only one
// holds at a time, e.g. "DEF +5/10/15/20% for 1/2/3/4 debuffs"), so the highest counts; different sources add up
// (separate states). Rows limited to an element / role / ailment (KitLimits.effectLimits), rows with an own-HP condition
// and rows from an ascension are extra parts next to it, marked with what they need. Stacking rows (*_ACCUM_*) count at max stacks (value2).
import { kitArchetypeRows } from "./KiokuArchetypes"
import { effectLimits } from "./KitLimits"
import { hpConditionUsed } from "./BattleConditionParser"
import { isFriendlyEffect, isOpponentEffect } from "./EffectSide"
import { effectDescription, effectName } from "../utils/effectText"
import { kiokuData } from "../utils/helpers"
import { targetRange, type SkillDetail } from "../types/KiokuTypes"

export type SheetSection = "team" | "self" | "enemy"
export const SHEET_SECTIONS: { id: SheetSection, label: string }[] = [
    { id: "team", label: "Buffs on allies" },
    { id: "enemy", label: "Debuffs on enemies" },
    { id: "self", label: "Buffs on self" },
]

/** One part of a cell: the main part (no limit, A0) or an extra part with what it needs. */
export interface SheetPart {
    value: number
    elements: string[]   // only for these elements (empty: any)
    roles: string[]      // only for these roles
    ailments: string[]   // only while the enemy has one of these ailments
    hp: boolean          // only at some HP (an own-HP condition, BattleConditionParser.hpConditionUsed)
    ascension: number    // 0, or the ascension that unlocks it
    rows: SheetSourceRow[]
}

/** A detail row behind a part (the cell's tooltip). */
export interface SheetSourceRow {
    source: string       // "Ultimate", "A2", "Battle Skill (follow-up)", ...
    value: number
    stacks: number
    turns: number
    range: number
    text: string         // the game's description of the effect
}

export interface SheetCell { main?: SheetPart, extras: SheetPart[] }
export interface SheetRow { key: string, section: SheetSection, label: string, unit: string, cells: Map<string, SheetCell> }

// Not (de)buff sizes: attacks (damage rows, DoT ailments' damage), heals, removals and counters.
const DAMAGE = /^(DMG_|IMM_SLIP_DMG$|REMOVE_|RESET_|RECOVERY|COUNT|CONSUME_|GAIN_COUNT_POINT$|GAIN_BP_FIXED$|RE_ACTION_|CUTOUT$|(GAIN_)?ZONE_STACK$|(BURN|POISON|CURSE|BLEED)_(ATK|DEF|HP)$)/

/** The size of one application as a number: percent types store tenths of a percent (effectText.effectValue's rule:
 *  *_RATIO, *_EFFECT_VALUE, ADDITIONAL_DAMAGE, RCV_FINAL_DAMAGE, and FIXED types whose description shows a "%"); flat
 *  amounts (SPD, break gauge) as they are. null for types whose value1 isn't a size (ids, counts). */
function amount(d: SkillDetail): { value: number, unit: string } | null {
    const t = d.abilityEffectType
    // Over Break has no single size (cap and per-hit growth, MECHANICS §13): the row only says whether the Kioku gives it
    if (t === "OVER_BREAK_DAMAGE_RECEIVE_RATE_DRIVE") return { value: 1, unit: FLAG }
    if (/^(SWITCH_SKILL|UNIQUE|DRIVE_|OVER_BREAK|TSUBAME|COUNT|SHIELD|BARRIER|VORTEX|REFLECTION|ADD_BUFF_TURN|ADD_DEBUFF_TURN|UP_HATE|CONTINUOUS_RECOVERY|REGAIN|WEAKNESS|CHARGE|GAIN_CHARGE_POINT|CONSUME_CHARGE_POINT)/.test(t)) return null
    if (!d.value1) return null
    // crit rate / DMG FIXED rows are tenths of a percent too (Helpers on Parade's "crit rate +10%" ability row is 150 at Lv. 10)
    const percent = /_RATIO$|_EFFECT_VALUE$|^ADDITIONAL_DAMAGE$|^RCV_FINAL_DAMAGE$|^HASTE$|^SLOW$|CT[RD]_FIXED$/.test(t) || String(d.description ?? "").includes("%")
    return percent ? { value: d.value1 / 10, unit: "%" } : { value: d.value1, unit: "" }
}

function sectionOf(d: SkillDetail): SheetSection | undefined {
    const t = d.abilityEffectType
    if (isFriendlyEffect(t)) return d.range === targetRange.SELF ? "self" : "team"
    // an enemy-side type on the user itself is a drawback, not a debuff it gives
    if (isOpponentEffect(t)) return d.range === targetRange.SELF ? undefined : "enemy"
    return undefined
}

const SOURCE: Record<string, string> = { attack: "Basic Attack", skill: "Battle Skill", special: "Ultimate", ability: "Ability", EX: "EX Crystalis" }
function sourceLabel(src: string): { label: string, ascension: number } {
    const [top, ...chain] = src.split(">")
    const asc = /^A(\d)$/.exec(top)
    const base = asc ? `A${asc[1]}` : SOURCE[top] ?? top
    const via = chain.includes("ADDITIONAL_SKILL_ACT") || chain.some(c => c.startsWith("ADDITIONAL_COUNTDOWN")) ? " (follow-up)"
        : chain.includes("SWITCH_SKILL") ? " (switch skill)" : chain.includes("STEP_UP_SKILL") ? " (step-up)" : ""
    return { label: base + via, ascension: asc ? Number(asc[1]) : 0 }
}

const sheetCache = new Map<string, { key: string, section: SheetSection, label: string, unit: string, cell: SheetCell }[]>()

/** One Kioku's cells, keyed by row. */
export function kiokuSheetCells(name: string): { key: string, section: SheetSection, label: string, unit: string, cell: SheetCell }[] {
    const hit = sheetCache.get(name)
    if (hit) return hit
    const data = kiokuData[name]
    if (!data) return []
    // row key -> part key -> group (source + limits + ascension) -> rows
    const byRow = new Map<string, { section: SheetSection, label: string, unit: string, groups: Map<string, { part: Omit<SheetPart, "value" | "rows">, rows: SheetSourceRow[] }> }>()
    for (const r of kitArchetypeRows(data, 5, true)) { // every ascension (their parts are marked) and the EX crystalis
        const d = r.detail
        if (!d || DAMAGE.test(d.abilityEffectType)) continue
        const section = sectionOf(d)
        const a = amount(d)
        if (!section || !a) continue
        const stacks = d.abilityEffectType.includes("_ACCUM_") && d.value2 > 0 ? d.value2 : 1
        const { label: source, ascension } = sourceLabel(r.src)
        const lim = effectLimits(d)
        const label = effectName(d.abilityEffectType)
        const key = `${section}|${label}|${a.unit}`
        let row = byRow.get(key)
        if (!row) byRow.set(key, row = { section, label, unit: a.unit, groups: new Map() })
        const hp = hpConditionUsed([d.startConditionSetIdCsv, d.activeConditionSetIdCsv])
        const part = { elements: [...lim.elements], roles: [...lim.roles], ailments: [...lim.ailments], hp, ascension }
        const groupKey = JSON.stringify([source, part])
        const g = row.groups.get(groupKey) ?? row.groups.set(groupKey, { part, rows: [] }).get(groupKey)!
        g.rows.push({ source, value: a.value, stacks, turns: d.turn, range: d.range, text: effectDescription(d).split("\n")[0] })
    }
    const out = [...byRow].map(([key, row]) => {
        // tiers: the highest of a group; groups of one part add up
        const parts = new Map<string, SheetPart>()
        for (const g of row.groups.values()) {
            const top = Math.max(...g.rows.map(x => x.value * x.stacks))
            const pk = JSON.stringify(g.part)
            const p = parts.get(pk)
            if (p) { p.value = row.unit === FLAG ? 1 : p.value + top; p.rows.push(...g.rows) }
            else parts.set(pk, { ...g.part, value: top, rows: [...g.rows] })
        }
        const isMain = (p: SheetPart) => !p.elements.length && !p.roles.length && !p.ailments.length && !p.hp && !p.ascension
        const all = [...parts.values()]
        const cell: SheetCell = {
            main: all.find(isMain),
            extras: all.filter(p => !isMain(p)).sort((x, y) => x.ascension - y.ascension || x.value - y.value),
        }
        return { key, section: row.section, label: row.label, unit: row.unit, cell }
    })
    sheetCache.set(name, out)
    return out
}

/** The rows any of these Kioku has, each with their cells (keyed by name), in section order then by label. */
export function buildSheet(names: string[]): SheetRow[] {
    const rows = new Map<string, SheetRow>()
    for (const name of names) {
        for (const c of kiokuSheetCells(name)) {
            const row = rows.get(c.key) ?? rows.set(c.key, { key: c.key, section: c.section, label: c.label, unit: c.unit, cells: new Map() }).get(c.key)!
            row.cells.set(name, c.cell)
        }
    }
    const order = (s: SheetSection) => SHEET_SECTIONS.findIndex(x => x.id === s)
    return [...rows.values()].sort((a, b) => order(a.section) - order(b.section) || a.label.localeCompare(b.label) || a.unit.localeCompare(b.unit))
}

/** The unit of yes/no rows (Over Break): a cell shows "Yes", an empty cell means no. */
export const FLAG = "yes"

/** "12.5%" / "+40" style number for a part ("Yes" on a yes/no row). */
export const fmtPart = (value: number, unit: string) => unit === FLAG ? "Yes" : `${Math.round(value * 100) / 100}${unit}`
/** An extra part's chip text: "+12.5%", or "Yes" on a yes/no row. */
export const fmtExtra = (value: number, unit: string) => unit === FLAG ? "Yes" : `+${fmtPart(value, unit)}`
