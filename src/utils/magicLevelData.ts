// Magic level tables (~9 MB of JSON). Split out of utils/helpers.ts so they only load on pages and workers that
// actually use them, not at app startup.
import styleParamUpJson from '../assets/base_data/getStyleParamUpMstList.json';
import styleParamUpCostJson from '../assets/base_data/getStyleParamUpCostMstList.json'
import type { StyleParamUp } from '../types/KiokuTypes';

export const styleParamUp = Object.fromEntries(
    styleParamUpJson.map((item: any) => [item.styleParamUpMstId, item])
) as Record<string, StyleParamUp>;

// Indexed by styleMstId (character id), built once here instead of scanning every character's
// magic-level entries to find one character's on every Kioku construction.
export const styleParamUpByStyleId: Record<number, StyleParamUp[]> = {};
for (const v of Object.values(styleParamUp)) {
    (styleParamUpByStyleId[v.styleMstId] ??= []).push(v);
}

interface StyleParamUpCost {
    styleParamUpCostMstId: number;
    useItemMstId1: number;
    useItemMstId2: number;
    useItemMstId3: number;
    useItemMstId4: number;
    useItemMstId5: number;
    useItemMstId6: number;
    useItemMstId7: number;
    useItemMstId8: number;
    useItemNum1: number;
    useItemNum2: number;
    useItemNum3: number;
    useItemNum4: number;
    useItemNum5: number;
    useItemNum6: number;
    useItemNum7: number;
    useItemNum8: number;
    useMoney: number;
}

const styleParamUpCost = Object.fromEntries(
    styleParamUpCostJson.map((item: any) => [item.styleParamUpCostMstId, item])
) as Record<string, StyleParamUpCost>;

export interface MagicLevelCost {
    gold: number;
    items: Record<number, number>;
}

export const magicLevelCosts: Record<string, Record<number, MagicLevelCost>> = {};
{
    const styleParamUpByStyle: Record<string, any[]> = {};
    (styleParamUpJson as any[]).forEach((item: any) => {
        (styleParamUpByStyle[item.styleMstId] ??= []).push(item);
    });

    Object.entries(styleParamUpByStyle).forEach(([styleMstId, levels]) => {
        const sortedLevels = [...levels].sort((a, b) => a.priority - b.priority);
        const perStyle: Record<number, MagicLevelCost> = { 0: { gold: 0, items: {} } };

        sortedLevels.forEach((lvl: any) => {
            const cost = styleParamUpCost[lvl.styleParamUpCostMstId];
            const prev = perStyle[lvl.priority - 1] ?? { gold: 0, items: {} };
            const items: Record<number, number> = { ...prev.items };

            for (let j = 1; j <= 8; j++) {
                items[j] = (items[j] ?? 0) + ((cost as any)?.[`useItemNum${j}`] ?? 0);
            }

            perStyle[lvl.priority] = {
                gold: prev.gold + (cost?.useMoney ?? 0),
                items,
            };
        });

        magicLevelCosts[styleMstId] = perStyle;
    });
}
