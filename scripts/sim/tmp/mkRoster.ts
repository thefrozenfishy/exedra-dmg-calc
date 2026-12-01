import "../../../src/models/BestTeamCalculator";
import fs from "fs";
import { kiokuData } from "../../../src/utils/helpers";
const keepAtk = new Set(["Absolute Rain", "Aqua Tempest"])
const out = Object.entries(kiokuData as any).filter(([n, v]: any) => v.rarity === 5 && (v.role !== "Attacker" || keepAtk.has(n))).map(([name]) => ({ name, enabled: true }))
fs.writeFileSync("/tmp/roster.json", JSON.stringify(out)); console.log(out.length)
