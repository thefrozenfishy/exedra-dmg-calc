import { kiokuData } from './src/utils/helpers'
const v = Object.values(kiokuData)
console.log('3star eps', [...new Set(v.filter(k=>k.rarity===3).map(k=>k.ep))])
console.log('bp users', v.filter(k=>(k.bp??0)>0).map(k=>`${k.name ?? ''} ${k.character_en} r${k.rarity} ep${k.ep} bp${k.bp}`))
console.log('ep0 non3', v.filter(k=>k.rarity!==3 && !k.ep).map(k=>`${k.character_en} bp${k.bp}`))
