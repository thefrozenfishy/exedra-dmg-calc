// Builds src/assets/derived/*.json: small tables derived from the big master data in src/assets/base_data, so the app
// doesn't have to load the big tables at startup just to compute them.
//
//     node scripts/data/buildDerived.mjs        (runs automatically before `npm run dev` and `npm run build`)
//
// The output is committed so tsx scripts (scripts/sim/*) and fresh clones work without running this first. After new
// game data lands in base_data, rerun it (or just start dev / build) and commit the result.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const base = f => fileURLToPath(new URL(`../../src/assets/base_data/${f}`, import.meta.url))
const outDir = fileURLToPath(new URL('../../src/assets/derived/', import.meta.url))
const read = f => JSON.parse(readFileSync(base(f), 'utf-8'))
const write = (f, data) => {
  writeFileSync(outDir + f, JSON.stringify(data) + '\n')
  console.log(`derived: ${f} (${data.length} rows)`)
}
mkdirSync(outDir, { recursive: true })

// heartExpStages.json (read by src/utils/heartExpStages.ts): every quest stage with characterHeartExp > 0, in table
// order, with its main target enemy (else the first enemy listed for the stage) and that enemy's weakElement0..4.
// Replaces loading getQuestStageMstList (6 MB) + getQuestEnemyAppearanceMstList (28 MB) for this short list.
{
  const stages = read('getQuestStageMstList.json')
  const byStage = new Map()
  for (const e of read('getQuestEnemyAppearanceMstList.json')) {
    const list = byStage.get(e.questStageMstId)
    if (list) list.push(e)
    else byStage.set(e.questStageMstId, [e])
  }
  write('heartExpStages.json', stages
    .filter(stage => stage.characterHeartExp > 0)
    .map(stage => {
      const enemies = byStage.get(stage.questStageMstId) ?? []
      const enemy = enemies.find(e => e.isMainTargetEnemy) ?? enemies[0]
      return {
        questStageMstId: stage.questStageMstId,
        name: stage.name,
        exp: stage.characterHeartExp,
        enemyMstId: enemy ? enemy.enemyMstId : null,
        weakElements: enemy ? [0, 1, 2, 3, 4].map(i => enemy[`weakElement${i}`] ?? null) : [],
      }
    }))
}

// kiokuPassiveRows.json (read by src/utils/helpers.ts): the passive detail rows buildKiokuData reads for every
// collectable kioku, the support passive at max level (subPassiveSkill*100+10) and the ability's levels
// (passiveSkill1*100+1..20), with only the columns it reads. Same order as utils/skillData.ts's passiveDetails (an
// object keyed by passiveSkillDetailMstId). Replaces loading getPassiveSkillDetailMstList (12.6 MB) at startup.
{
  const wanted = new Set()
  for (const style of read('getStyleMstList.json').filter(style => style.isCollectionDisp)) {
    wanted.add(style.subPassiveSkill * 100 + 10)
    for (let lvl = 1; lvl <= 20; lvl++) wanted.add(style.passiveSkill1 * 100 + lvl)
  }
  const details = read('getPassiveSkillDetailMstList.json')
  write('kiokuPassiveRows.json', Object.values(Object.fromEntries(details.map(d => [d.passiveSkillDetailMstId, d])))
    .filter(d => wanted.has(d.passiveSkillMstId))
    .map(d => ({ passiveSkillMstId: d.passiveSkillMstId, abilityEffectType: d.abilityEffectType, value1: d.value1, value2: d.value2 })))
}
