// Heart EXP stages. Building this list needs the quest stage table and the 28 MB enemy appearance table, so the join
// is done ahead of time by scripts/data/buildDerived.mjs and only the result ships: one row per stage with
// characterHeartExp > 0, with its main target enemy (else the first enemy) and that enemy's weak elements.
import rawStages from '../assets/derived/heartExpStages.json';
import { elementMap, KiokuElement } from '../types/enums';

export interface HeartExpStage {
    questStageMstId: number;
    name: string;
    exp: number;
    icon: string | null;
    weakElements: KiokuElement[]
}

export const heartExpStages: HeartExpStage[] = rawStages
    .map(stage => ({
        questStageMstId: stage.questStageMstId,
        name: stage.name,
        exp: stage.exp,
        icon: stage.enemyMstId != null ? `enemy/${stage.enemyMstId}_thumbnail.png` : null,
        weakElements: stage.weakElements.filter((e): e is number => !!e).map(e => elementMap[e]),
    }))
    .sort((a, b) => b.exp - a.exp);

export const bestHeartExpStage: HeartExpStage | null = heartExpStages[0] ?? null;
