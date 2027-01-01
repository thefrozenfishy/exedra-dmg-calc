import { toCanvas, toPng, toSvg } from "html-to-image"

// html-to-image, with a workaround for Safari. WebKit can fire `load` for an SVG image before the images embedded in it
// are decoded (https://bugs.webkit.org/show_bug.cgi?id=39059), so the export is painted with a random set of icons
// missing. Waiting a fixed time isn't reliable on slow devices: look at the result, and paint again until every icon
// that should be there is.

export interface CaptureSettings {
    width: number
    height: number
    pixelRatio: number
    backgroundColor: string
    cacheBust?: boolean
    skipFonts?: boolean
    imagePlaceholder?: string
    type?: string
    quality?: number
}

const RETRY_DELAYS_MS = [100, 200, 400, 800, 1500]
const SAMPLE_PX = 12
// Colour range (0-255) under which a sample counts as flat, and over which it counts as having a picture in it
const FLAT_RANGE = 8
const DETAILED_RANGE = 40

// Every iOS browser is WebKit; Chromium browsers also say AppleWebKit, but with Chrome/
const isWebKit = () => /AppleWebKit/i.test(navigator.userAgent) && !/Chrome\/|Chromium\//i.test(navigator.userAgent)

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

const loadSvg = async (url: string): Promise<HTMLImageElement> => {
    const img = new Image()
    await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve()
        img.onerror = () => reject(new Error("Rendering the export failed"))
        img.src = url
    })
    await img.decode().catch(() => undefined)
    return img
}

const paint = (img: HTMLImageElement, { width, height, pixelRatio, backgroundColor }: CaptureSettings): HTMLCanvasElement => {
    const canvas = document.createElement("canvas")
    canvas.width = width * pixelRatio
    canvas.height = height * pixelRatio
    const ctx = canvas.getContext("2d")
    if (!ctx) throw new Error("No canvas context")
    ctx.fillStyle = backgroundColor
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    return canvas
}

// iOS limits the total canvas memory of a page and is slow to free it
const release = (canvas: HTMLCanvasElement) => {
    canvas.width = 0
    canvas.height = 0
}

const colourRange = (data: Uint8ClampedArray): number => {
    let range = 0
    for (let channel = 0; channel < 4; channel++) {
        let min = 255
        let max = 0
        for (let i = channel; i < data.length; i += 4) {
            min = Math.min(min, data[i])
            max = Math.max(max, data[i])
        }
        range = Math.max(range, max - min)
    }
    return range
}

interface ExpectedPicture { x: number, y: number, width: number, height: number }

// The four middle parts of each image that have something in them, in CSS px from the element's top left. Several parts,
// so a badge lying on top of a missing icon doesn't hide that it is missing.
const expectedPictures = (el: HTMLElement, settings: CaptureSettings, sampler: CanvasRenderingContext2D): ExpectedPicture[] => {
    const origin = el.getBoundingClientRect()
    const detailedBySrc = new Map<string, boolean[]>()
    const parts = [[0.25, 0.25], [0.5, 0.25], [0.25, 0.5], [0.5, 0.5]]
    const pictures: ExpectedPicture[] = []

    for (const img of Array.from(el.querySelectorAll("img"))) {
        const rect = img.getBoundingClientRect()
        const x = rect.left - origin.left + el.scrollLeft
        const y = rect.top - origin.top + el.scrollTop
        if (!img.naturalWidth || rect.width < 8 || rect.height < 8) continue
        if (x < 0 || y < 0 || x + rect.width > settings.width || y + rect.height > settings.height) continue

        const src = img.currentSrc || img.src
        let detailed = detailedBySrc.get(src)
        if (!detailed) {
            detailed = parts.map(([px, py]) => {
                sampler.clearRect(0, 0, SAMPLE_PX, SAMPLE_PX)
                sampler.drawImage(img, img.naturalWidth * px, img.naturalHeight * py, img.naturalWidth / 4,
                    img.naturalHeight / 4, 0, 0, SAMPLE_PX, SAMPLE_PX)
                return colourRange(sampler.getImageData(0, 0, SAMPLE_PX, SAMPLE_PX).data) >= DETAILED_RANGE
            })
            detailedBySrc.set(src, detailed)
        }

        parts.forEach(([px, py], i) => {
            if (!detailed[i]) return
            pictures.push({ x: x + rect.width * px, y: y + rect.height * py, width: rect.width / 4, height: rect.height / 4 })
        })
    }
    return pictures
}

const countMissing = (canvas: HTMLCanvasElement, pictures: ExpectedPicture[], ratio: number, sampler: CanvasRenderingContext2D) =>
    pictures.filter(({ x, y, width, height }) => {
        sampler.clearRect(0, 0, SAMPLE_PX, SAMPLE_PX)
        sampler.drawImage(canvas, x * ratio, y * ratio, width * ratio, height * ratio, 0, 0, SAMPLE_PX, SAMPLE_PX)
        return colourRange(sampler.getImageData(0, 0, SAMPLE_PX, SAMPLE_PX).data) <= FLAT_RANGE
    }).length

const webKitCanvas = async (el: HTMLElement, settings: CaptureSettings): Promise<HTMLCanvasElement> => {
    const svgUrl = await toSvg(el, settings)
    let img = await loadSvg(svgUrl)
    let best = paint(img, settings)

    const samplerCanvas = document.createElement("canvas")
    samplerCanvas.width = SAMPLE_PX
    samplerCanvas.height = SAMPLE_PX
    const sampler = samplerCanvas.getContext("2d", { willReadFrequently: true })
    if (!sampler) return best

    try {
        const pictures = expectedPictures(el, settings, sampler)
        let missing = countMissing(best, pictures, settings.pixelRatio, sampler)

        for (let i = 0; i < RETRY_DELAYS_MS.length && missing > 0; i++) {
            await wait(RETRY_DELAYS_MS[i])
            // By turns the same image, now that it had time to decode, and a newly loaded one
            if (i % 2 === 1) img = await loadSvg(svgUrl + "%20".repeat(i))

            const canvas = paint(img, settings)
            const stillMissing = countMissing(canvas, pictures, settings.pixelRatio, sampler)
            if (stillMissing < missing) {
                release(best)
                best = canvas
                missing = stillMissing
            } else {
                release(canvas)
            }
        }
        if (missing > 0) console.warn(`Export may be missing icons (${missing} of ${pictures.length} samples are blank)`)
    } catch (err) {
        // Only the check failed (e.g. an image from another site can't be read back): the export itself is fine
        console.warn("Couldn't check the export for missing icons:", err)
    }
    return best
}

// A PNG if the browser can't encode `type` (Safari and WebP): check the blob's own type
export const captureBlob = async (el: HTMLElement, settings: CaptureSettings): Promise<Blob | null> => {
    // Not html-to-image's toBlob: it ignores `type` and always makes a PNG
    const canvas = await (isWebKit() ? webKitCanvas(el, settings) : toCanvas(el, settings))
    return new Promise(resolve => canvas.toBlob(resolve, settings.type, settings.quality))
}

export const capturePng = async (el: HTMLElement, settings: CaptureSettings): Promise<string> => {
    if (!isWebKit()) return toPng(el, settings)
    return (await webKitCanvas(el, settings)).toDataURL()
}
