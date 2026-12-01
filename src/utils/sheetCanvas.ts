// The Kioku Sheet as an image, drawn straight onto a canvas (ImageActionsToolbar `canvas`: download, copy and share).
// The page's usual DOM-to-image export (html-to-image) can't do this table: with every Kioku it is ~6,600 nodes and
// ~8,800 px wide, and the browser took minutes to paint the resulting 24 MB SVG. Drawing it is instant.
import { fmtPart, type SheetCell, type SheetPart } from "../models/KiokuSheet"

export interface SheetImageColumn { id: number, name: string, borderClass: string }
export interface SheetImageRow { label: string, unit: string, cells: (SheetCell | undefined)[] }
export interface SheetImageSection { label: string, rows: SheetImageRow[] }
export interface SheetImage {
    title: string
    subtitle?: string
    columns: SheetImageColumn[]
    sections: SheetImageSection[]
    partColor: (p: SheetPart) => string
}

// the site's palette (style.css :root) and the export background (utils/image BASE_IMG_SETTINGS)
const C = {
    bg: "#242424", text: "#f8eed7", muted: "#c8b99b", accent: "#f6d485",
    line: "rgba(255, 255, 255, 0.08)", band: "rgba(255, 255, 255, 0.03)", heart: "#e2475e", asc: "#9fd1a0",
}
const OBTAIN_BORDER: Record<string, string> = { "limited-border": "red", "free-border": "#4cd68a", "event-border": "#4aa8ff" }
const MAX_CANVAS_SIDE_PX = 16_000 // as utils/image (browsers and WebP stop around 16k)

const PAD = 14, TITLE_H = 30, SUB_H = 18, HEAD_H = 54, ROW_H = 24, SECTION_H = 26, THUMB = 40, ICON = 12

const imageCache = new Map<string, Promise<HTMLImageElement | null>>()
function loadImage(src: string): Promise<HTMLImageElement | null> {
    let p = imageCache.get(src)
    if (!p) {
        p = new Promise(resolve => {
            const img = new Image()
            img.onload = () => resolve(img)
            img.onerror = () => resolve(null) // a missing icon is left out, not an error
            img.src = src
        })
        imageCache.set(src, p)
    }
    return p
}

const capitalize = (s: string) => s[0].toUpperCase() + s.slice(1).toLowerCase()
const iconSrcs = (p: SheetPart) => [
    ...p.elements.map(e => `/exedra-dmg-calc/elements/${e}.png`),
    ...p.roles.map(r => `/exedra-dmg-calc/roles/${r}.png`),
    ...p.ailments.map(a => `/exedra-dmg-calc/aliments/${capitalize(a)}.png`),
]

export async function drawSheetImage(sheet: SheetImage): Promise<HTMLCanvasElement> {
    const family = getComputedStyle(document.body).fontFamily || "sans-serif"
    const font = (size: number, weight = 400) => `${weight} ${size}px ${family}`
    const measure = document.createElement("canvas").getContext("2d")!
    const width = (text: string, f: string) => { measure.font = f; return measure.measureText(text).width }

    // the images, loaded before drawing
    const thumbs = await Promise.all(sheet.columns.map(c => loadImage(`/exedra-dmg-calc/kioku_images/${c.id}_thumbnail.png`)))
    const icons = new Map<string, HTMLImageElement | null>()
    const allIcons = new Set(sheet.sections.flatMap(s => s.rows.flatMap(r => r.cells.flatMap(c => c ? c.extras.flatMap(iconSrcs) : []))))
    await Promise.all([...allIcons].map(async src => icons.set(src, await loadImage(src))))

    // layout: a cell is the main number then its extras as chips
    const mainFont = font(12, 700), chipFont = font(11, 600), ascFont = font(9, 700), heartFont = font(10, 700)
    const chipW = (p: SheetPart, unit: string) => 6 + width(`+${fmtPart(p.value, unit)}`, chipFont)
        + iconSrcs(p).length * (ICON + 1) + (p.hp ? width("♥", heartFont) + 1 : 0) + (p.ascension ? width(`A${p.ascension}`, ascFont) + 2 : 0)
    const cellW = (c: SheetCell | undefined, unit: string) => !c ? 0
        : (c.main ? width(fmtPart(c.main.value, unit), mainFont) : 0) + c.extras.reduce((s, p) => s + 3 + chipW(p, unit), 0)
    const labelFont = font(12, 600), flatFont = font(12, 400), sectionFont = font(11, 700)
    const labelW = Math.max(120, ...sheet.sections.flatMap(s => [
        width(s.label.toUpperCase(), sectionFont),
        ...s.rows.map(r => width(r.label, labelFont) + (r.unit ? 0 : width(" (flat)", flatFont))),
    ])) + 2 * PAD
    const colW = sheet.columns.map((_, i) => Math.max(THUMB + 12,
        ...sheet.sections.flatMap(s => s.rows.map(r => cellW(r.cells[i], r.unit) + 14))))
    const tableW = labelW + colW.reduce((a, b) => a + b, 0)
    const top = PAD + TITLE_H + (sheet.subtitle ? SUB_H : 0) + 6
    const bodyH = sheet.sections.reduce((h, s) => h + SECTION_H + s.rows.length * ROW_H, 0)
    const W = Math.ceil(tableW + 2 * PAD), H = Math.ceil(top + HEAD_H + bodyH + PAD)

    const scale = Math.min(2, MAX_CANVAS_SIDE_PX / W, MAX_CANVAS_SIDE_PX / H)
    const canvas = document.createElement("canvas")
    canvas.width = Math.round(W * scale)
    canvas.height = Math.round(H * scale)
    const ctx = canvas.getContext("2d")!
    ctx.scale(scale, scale)
    ctx.fillStyle = C.bg
    ctx.fillRect(0, 0, W, H)
    ctx.textBaseline = "middle"

    // title
    ctx.fillStyle = C.text; ctx.font = font(18, 700); ctx.textAlign = "left"
    ctx.fillText(sheet.title, PAD, PAD + TITLE_H / 2)
    if (sheet.subtitle) {
        ctx.fillStyle = C.muted; ctx.font = font(12)
        ctx.fillText(sheet.subtitle, PAD, PAD + TITLE_H + SUB_H / 2)
    }

    const x0 = PAD
    const colX: number[] = []
    let cx = x0 + labelW
    for (const w of colW) { colX.push(cx); cx += w }
    const hLine = (y: number) => { ctx.fillStyle = C.line; ctx.fillRect(x0, y, tableW, 1) }

    // header: "Effect" and the portraits with their obtain border
    ctx.fillStyle = C.muted; ctx.font = labelFont; ctx.textAlign = "left"
    ctx.fillText("Effect", x0 + PAD / 2, top + HEAD_H / 2)
    sheet.columns.forEach((c, i) => {
        const mx = colX[i] + colW[i] / 2, my = top + HEAD_H / 2, r = THUMB / 2
        const img = thumbs[i]
        ctx.save()
        ctx.beginPath(); ctx.arc(mx, my, r, 0, Math.PI * 2); ctx.clip()
        if (img) ctx.drawImage(img, mx - r, my - r, THUMB, THUMB)
        else { ctx.fillStyle = C.band; ctx.fillRect(mx - r, my - r, THUMB, THUMB) }
        ctx.restore()
        const border = OBTAIN_BORDER[c.borderClass]
        if (border) {
            ctx.strokeStyle = border; ctx.lineWidth = 2
            ctx.beginPath(); ctx.arc(mx, my, r - 1, 0, Math.PI * 2); ctx.stroke()
        }
    })
    let y = top + HEAD_H
    hLine(y)

    const roundRect = (x: number, ry: number, w: number, h: number, rad: number) => {
        ctx.beginPath()
        ctx.moveTo(x + rad, ry); ctx.arcTo(x + w, ry, x + w, ry + h, rad); ctx.arcTo(x + w, ry + h, x, ry + h, rad)
        ctx.arcTo(x, ry + h, x, ry, rad); ctx.arcTo(x, ry, x + w, ry, rad); ctx.closePath()
    }

    for (const section of sheet.sections) {
        ctx.fillStyle = C.accent; ctx.font = sectionFont; ctx.textAlign = "left"
        ctx.fillText(section.label.toUpperCase(), x0 + PAD / 2, y + SECTION_H / 2 + 2)
        y += SECTION_H
        section.rows.forEach((row, ri) => {
            if (ri % 2) { ctx.fillStyle = C.band; ctx.fillRect(x0, y, tableW, ROW_H) }
            const my = y + ROW_H / 2
            ctx.fillStyle = C.text; ctx.font = labelFont; ctx.textAlign = "left"
            ctx.fillText(row.label, x0 + PAD / 2, my)
            if (!row.unit) {
                ctx.fillStyle = C.muted; ctx.font = flatFont
                ctx.fillText(" (flat)", x0 + PAD / 2 + width(row.label, labelFont), my)
            }
            row.cells.forEach((cell, i) => {
                if (!cell) return
                let x = colX[i] + (colW[i] - cellW(cell, row.unit)) / 2
                if (cell.main) {
                    const t = fmtPart(cell.main.value, row.unit)
                    ctx.fillStyle = C.text; ctx.font = mainFont; ctx.textAlign = "left"
                    ctx.fillText(t, x, my)
                    x += width(t, mainFont)
                }
                for (const p of cell.extras) {
                    x += 3
                    const w = chipW(p, row.unit), color = sheet.partColor(p)
                    ctx.strokeStyle = color; ctx.lineWidth = 1
                    roundRect(x + 0.5, my - 8.5, w - 1, 17, 6); ctx.stroke()
                    let tx = x + 3
                    const t = `+${fmtPart(p.value, row.unit)}`
                    ctx.fillStyle = color; ctx.font = chipFont; ctx.fillText(t, tx, my); tx += width(t, chipFont)
                    for (const src of iconSrcs(p)) {
                        const img = icons.get(src)
                        if (img) ctx.drawImage(img, tx + 1, my - ICON / 2, ICON, ICON)
                        tx += ICON + 1
                    }
                    if (p.hp) { ctx.fillStyle = C.heart; ctx.font = heartFont; ctx.fillText("♥", tx + 1, my); tx += width("♥", heartFont) + 1 }
                    if (p.ascension) { ctx.fillStyle = C.asc; ctx.font = ascFont; ctx.fillText(`A${p.ascension}`, tx + 2, my) }
                    x += w
                }
            })
            y += ROW_H
            hLine(y)
        })
    }
    return canvas
}
