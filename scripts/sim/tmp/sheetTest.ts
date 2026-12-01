import { buildSheet, fmtPart, SHEET_SECTIONS } from "../../../src/models/KiokuSheet";
const names = process.argv.slice(2)
const rows = buildSheet(names)
for (const sec of SHEET_SECTIONS) {
  console.log(`\n== ${sec.label}`)
  for (const r of rows.filter(r => r.section === sec.id)) {
    const cells = names.map(n => { const c = r.cells.get(n); if (!c) return "-".padEnd(26)
      const extras = c.extras.map(p => `(+${fmtPart(p.value, r.unit)}${p.elements.length ? " " + p.elements.join("/") : ""}${p.roles.length ? " " + p.roles.join("/") : ""}${p.ailments.length ? " " + p.ailments.join("/") : ""}${p.hp ? " HP" : ""}${p.ascension ? " A" + p.ascension : ""})`).join(" ")
      return `${c.main ? fmtPart(c.main.value, r.unit) : ""} ${extras}`.trim().padEnd(26) })
    console.log(`${(r.label + (r.unit ? "" : " (flat)")).padEnd(28)} ${cells.join(" | ")}`)
  }
}
