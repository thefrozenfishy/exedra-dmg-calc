// App side: one Link Raid battle on full auto, numbers only (PvE Simulator "find ideal config",
// models/LinkRaidConfigSearch). The same battle as the page's "Run Simulation" with Control = Auto and RNG = seed:
// EngineBattle (src/engine MultiRaidGameDirector) with the stage's round limit, the boss HP at start and the enemy buff
// settings, run until the battle is over. Score = MultiRaidGameDirector.TotalDamage (what the game reports as the
// battle's damage, overkill included).
import { EngineBattle } from "./EngineBattle"
import type { EnemyBuffSettings } from "./EngineEnemyBuffs"
import type { PvPKioku } from "../models/PvPKioku"

export interface LinkRaidRunContext {
    stageId: number
    /** The boss's HP when joining (undefined = a fresh raid at full HP). */
    bossHp?: number
    enemyBuffs?: EnemyBuffSettings
}

export interface LinkRaidSeedResult {
    seed: number
    damage: number
    /** win = boss defeated; limit = the stage's round limit reached; defeat = the team fell. */
    end: "win" | "limit" | "defeat"
    /** The round the battle ended in (on a win; past the limit otherwise). */
    rounds: number
    /** Ended without the round limit or a result (safety cap hit). */
    unfinished?: boolean
    error?: string
}

/** Safety cap on turn acts per battle (a Link Raid has a round limit, so a battle ends long before this). */
const MAX_ACTIONS = 3000

export function runLinkRaid(allies: PvPKioku[], ctx: LinkRaidRunContext, seed: number): LinkRaidSeedResult {
    try {
        const b = new EngineBattle({ kind: "multiRaid", allies, stageId: ctx.stageId, bossHp: ctx.bossHp }, {
            seed, rngMode: "seed", manualTargeting: false, enemyBuffs: ctx.enemyBuffs, unitSnapshots: false,
        })
        let n = 0
        while (!b.isOver && n++ < MAX_ACTIONS) b.executeNextAction()
        const end = b.result === "win" ? "win" : b.finishedByRoundLimit ? "limit" : "defeat"
        return { seed, damage: b.raidTotalDamage ?? 0, end, rounds: b.currentRound, unfinished: !b.isOver || undefined }
    } catch (e) {
        return { seed, damage: 0, end: "defeat", rounds: 0, error: String((e as Error)?.message ?? e) }
    }
}
