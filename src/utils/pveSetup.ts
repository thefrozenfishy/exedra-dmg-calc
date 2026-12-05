// The PvE Simulator's setup as it is saved with a team (saved teams "extra") and shared by link: the stage and
// how its enemies are set up, the damage dealer and effect choices for Max Damage, and everything needed to
// replay the battle exactly: control mode, RNG mode + seed, turn count, every decision (manual picks and changed
// rolls) and the Solo Raid settings/attempts.
//
// Shared setups come from other users, so `sanitizePvESetup` coerces everything into range. It must return the
// page's own state unchanged, because saved teams compare the two to know whether the page matches the team.
import type { RngDecision, RngKind, RngMode } from "../models/BattleRng"
import type { RaidCarry } from "../battle/EngineBattle"
import { QUEST_CATEGORY_NAMES, questStages } from "../models/PvE"
import { getScoreAttackStage } from "../models/PvEScore"
import questGroupJson from "../assets/base_data/getQuestGroupMstList.json"

export type PvEControl = "auto" | "manual"

export interface PvESetup {
    stageId: number
    wave: number                     // wave shown in Max Damage (index)
    phase?: number                   // that wave's boss form step shown in Max Damage (1 = first; models/PvEBattle.wavePhases)
    target: number                   // main target of single-target skills (index in that wave)
    broken: boolean[]                // per enemy of that wave
    breakRate: (number | null)[]     // per enemy broken DMG rate in %, null = the enemy's max
    dead: number[]                   // enemies of that wave taken out of Max Damage (indexes; "Alive" unticked)
    dealer: number                   // team slot of the damage dealer
    excluded: string[]               // Max Damage effects left out (MaxDmgEffect.key)
    included?: string[]              // Max Damage effects that are off by default turned on (MaxDmgEffect.defaultOff)
    vortexEnemies?: Record<string, number[]> // Max Damage vortex effect key -> the enemy indexes it is put on ([] = off)
    allyTargets?: Record<string, number[]>   // Max Damage single-target ally buff key -> the team positions given it ([] = off)
    stacks: Record<string, number>   // Max Damage stack overrides (MaxDmgEffect.key -> stacks)
    // the enemies' own buffs turned off / started with N stacks (appearance id -> EnemySelfBuff.key -> setting;
    // battle/EngineEnemyBuffs), Max Damage and the battle
    enemyBuffs?: Record<number, Record<string, { on: boolean, stacks: number, tokens?: number }>>
    ailmentsOff?: string[]           // Max Damage: ailments the team inflicts turned off (they missed), state types
    control: PvEControl
    rngMode: RngMode
    seed: number
    turns: number
    decisions: [number, RngDecision][] // by decision index: manual picks and changed rolls
    ran: boolean                     // the battle had been simulated (so loading re-runs it)
    // noRoundLimit: no longer offered on the page (always false); kept so older saved setups still read the same.
    raid: { partyBuffId: number, noRoundLimit: boolean, attempts: RaidCarry[] } | null
}

const MAX_ENEMIES = 10
const MAX_EFFECT_KEYS = 400
const MAX_DECISIONS = 800
const MAX_LABEL_LENGTH = 500
const MAX_ATTEMPTS = 30
const RNG_MODES: RngMode[] = ["hit", "miss", "weighted", "seed", "manual"]
const RNG_KINDS: RngKind[] = ["crit", "effect", "target", "skill", "action"]
const EFFECT_KEY = /^\d{1,2}:\d{1,12}$/

const asRecord = (value: unknown): Record<string, unknown> =>
    value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {}
const asArray = (value: unknown): unknown[] => Array.isArray(value) ? value : []
const int = (value: unknown, min: number, max: number, fallback: number): number =>
    typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : fallback
const num = (value: unknown, fallback = 0): number =>
    typeof value === "number" && Number.isFinite(value) ? value : fallback

function sanitizeDecision(raw: unknown): RngDecision | null {
    const d = asRecord(raw)
    if (!RNG_KINDS.includes(d.kind as RngKind)) return null
    // The engine matches a stored decision by kind + label, so a label can't be shortened: drop odd ones instead.
    if (typeof d.label !== "string" || d.label.length > MAX_LABEL_LENGTH) return null
    if (typeof d.value !== "boolean" && !(typeof d.value === "number" && Number.isInteger(d.value) && d.value >= 0 && d.value < 1000)) return null
    const decision: RngDecision = { kind: d.kind as RngKind, label: d.label, value: d.value }
    if (d.pick === true) decision.pick = true
    return decision
}

function sanitizeAttempt(raw: unknown): RaidCarry {
    const a = asRecord(raw)
    const carry: RaidCarry = {
        wave: int(a.wave, 1, 100, 1),
        nextEnemyIndex: int(a.nextEnemyIndex, 0, 1000, 0),
        linkHp: Math.max(0, num(a.linkHp)),
        enemies: asArray(a.enemies).slice(0, MAX_ENEMIES * 3).map(raw => {
            const e = asRecord(raw)
            return {
                appearanceId: int(e.appearanceId, 0, 1e12, 0),
                positionId: int(e.positionId, 0, 100, 0),
                hp: Math.max(0, num(e.hp)),
                breakGauge: num(e.breakGauge),
                breakBonus: num(e.breakBonus),
                turnGauge: num(e.turnGauge),
            }
        }),
    }
    const countdown = asRecord(a.countdown)
    if (a.countdown) carry.countdown = { num: int(countdown.num, 0, 1e6, 0), damage: Math.max(0, num(countdown.damage)) }
    const season = asRecord(a.seasonBuff)
    if (a.seasonBuff) carry.seasonBuff = { active: season.active === true, point: num(season.point), gauge: num(season.gauge) }
    return carry
}

export function sanitizePvESetup(raw: unknown): PvESetup {
    const s = asRecord(raw)

    const excluded = [...new Set(asArray(s.excluded).filter((k): k is string => typeof k === "string" && EFFECT_KEY.test(k)))]
    const included = [...new Set(asArray(s.included).filter((k): k is string => typeof k === "string" && EFFECT_KEY.test(k)))]
        .slice(0, MAX_EFFECT_KEYS).sort()
    const vortexIn = asRecord(s.vortexEnemies)
    const vortexEnemies = Object.fromEntries(Object.keys(vortexIn).filter(k => EFFECT_KEY.test(k)).sort().slice(0, MAX_EFFECT_KEYS)
        .map(k => [k, [...new Set(asArray(vortexIn[k]).filter((i): i is number => Number.isInteger(i) && (i as number) >= 0 && (i as number) < MAX_ENEMIES))].sort((a, b) => a - b)]))
    const allyIn = asRecord(s.allyTargets)
    const allyTargets = Object.fromEntries(Object.keys(allyIn).filter(k => EFFECT_KEY.test(k)).sort().slice(0, MAX_EFFECT_KEYS)
        .map(k => [k, [...new Set(asArray(allyIn[k]).filter((i): i is number => Number.isInteger(i) && (i as number) >= 0 && (i as number) < 5))].sort((a, b) => a - b)]))
    const stacksIn = asRecord(s.stacks)
    const stacks = Object.fromEntries(Object.keys(stacksIn).filter(k => EFFECT_KEY.test(k)).sort().slice(0, MAX_EFFECT_KEYS)
        .map(k => [k, int(stacksIn[k], 0, 999, 0)]))

    const enemyBuffs: NonNullable<PvESetup["enemyBuffs"]> = {}
    for (const [id, own] of Object.entries(asRecord(s.enemyBuffs)).slice(0, 50)) {
        if (!/^\d{1,12}$/.test(id)) continue
        const out: Record<string, { on: boolean, stacks: number, tokens?: number }> = {}
        for (const [k, v] of Object.entries(asRecord(own)).slice(0, 100)) {
            const r = asRecord(v)
            if (k === "tokens") { // start tokens (EngineEnemyBuffs TOKENS_KEY)
                if (typeof r.tokens === "number") out[k] = { on: true, stacks: 0, tokens: int(r.tokens, 0, 999, 0) }
                continue
            }
            if (!/^[ps]\d{1,12}$/.test(k)) continue
            out[k] = { on: r.on !== false, stacks: int(r.stacks, 0, 999, 0) }
        }
        if (Object.keys(out).length) enemyBuffs[Number(id)] = out
    }

    const seen = new Set<number>()
    const decisions: [number, RngDecision][] = []
    for (const entry of asArray(s.decisions)) {
        const [index, value] = asArray(entry)
        if (!Number.isInteger(index) || (index as number) < 0 || (index as number) > 1e7 || seen.has(index as number)) continue
        const decision = sanitizeDecision(value)
        if (!decision) continue
        seen.add(index as number)
        decisions.push([index as number, decision])
        if (decisions.length >= MAX_DECISIONS) break
    }
    decisions.sort((a, b) => a[0] - b[0])

    const raidIn = s.raid ? asRecord(s.raid) : null

    return {
        stageId: int(s.stageId, 0, 1e12, 0),
        wave: int(s.wave, 0, 50, 0),
        phase: int(s.phase, 1, 20, 1),
        target: int(s.target, 0, MAX_ENEMIES - 1, 0),
        broken: asArray(s.broken).slice(0, MAX_ENEMIES).map(b => b === true),
        breakRate: asArray(s.breakRate).slice(0, MAX_ENEMIES).map(r => typeof r === "number" && Number.isFinite(r) ? int(r, 0, 100000, 0) : null),
        dead: [...new Set(asArray(s.dead).filter((i): i is number => Number.isInteger(i) && (i as number) >= 0 && (i as number) < MAX_ENEMIES))].sort((a, b) => a - b),
        dealer: int(s.dealer, 0, 4, 0),
        excluded,
        included,
        vortexEnemies,
        allyTargets,
        stacks,
        enemyBuffs,
        ailmentsOff: [...new Set(asArray(s.ailmentsOff).filter((t): t is string => typeof t === "string" && /^[A-Z_]{2,40}$/.test(t)))].sort().slice(0, 10),
        control: s.control === "manual" ? "manual" : "auto",
        rngMode: RNG_MODES.includes(s.rngMode as RngMode) ? s.rngMode as RngMode : "seed",
        seed: int(s.seed, 0, 2 ** 32 - 1, 0),
        turns: int(s.turns, 1, 200, 40),
        decisions,
        ran: s.ran === true,
        raid: raidIn ? {
            partyBuffId: int(raidIn.partyBuffId, 0, 1e12, 0),
            noRoundLimit: raidIn.noRoundLimit === true,
            attempts: asArray(raidIn.attempts).slice(0, MAX_ATTEMPTS).map(sanitizeAttempt),
        } : null,
    }
}

// ── Stage names ──

const questGroups = new Map<number, any>((questGroupJson as any[]).map(g => [g.questGroupMstId, g]))

/** Score Attack stages are all called "Score Attack Rank N": show the difficulty instead. */
export function stageLabel(questStageMstId: number): string {
    const sa = getScoreAttackStage(questStageMstId)
    return sa ? `Difficulty ${sa.difficulty}` : questStages.get(questStageMstId)?.name ?? `Stage ${questStageMstId}`
}

/** "Category › Quest › Stage" */
export function stagePath(questStageMstId: number): string {
    const stage = questStages.get(questStageMstId)
    if (!stage) return ""
    const group = questGroups.get(stage.questGroupMstId)
    return [QUEST_CATEGORY_NAMES[group?.questCategoryMstId] ?? "", group?.name ?? "", stageLabel(questStageMstId)].filter(Boolean).join(" › ")
}

/** One line for a shared team's banner. */
export function describePvESetup(raw: unknown): string {
    const s = sanitizePvESetup(raw)
    const picks = s.decisions.filter(([, d]) => d.pick).length
    const rolls = s.decisions.length - picks
    return [
        stagePath(s.stageId) || "Unknown stage",
        s.control === "manual" ? "Manual control" : "Auto control",
        s.rngMode === "seed" ? `seed ${s.seed}` : `${s.rngMode} RNG`,
        picks ? `${picks} decision${picks === 1 ? "" : "s"}` : "",
        rolls ? `${rolls} changed roll${rolls === 1 ? "" : "s"}` : "",
    ].filter(Boolean).join(" · ")
}
