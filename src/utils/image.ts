import { captureBlob, capturePng } from "./domCapture"
import { toast } from "vue3-toastify"
import { ref, onMounted } from "vue"
import { getSupabase } from "./supabase"
import { getUserId } from "../store/user"

const MISSING_IMAGE_PLACEHOLDER =
    "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=="

const BASE_IMG_SETTINGS = {
    cacheBust: true,
    backgroundColor: "#242424",
    skipFonts: false,
    imagePlaceholder: MISSING_IMAGE_PLACEHOLDER,
}

const MAX_CANVAS_SIDE_PX = 16_000

const SHARE_MAX_BYTES = 50 * 1024 * 1024 * 0.8
const EXPORT_MIME = "image/webp"
const EXPORT_EXT = "webp"
const EXPORT_QUALITY = 0.92
const CLIPBOARD_MIME = "image/png"

function withExtension(filename: string, ext: string): string {
    const dot = filename.lastIndexOf(".")
    const base = dot > 0 ? filename.slice(0, dot) : filename
    return `${base}.${ext}`
}

const safeSettings = (el: HTMLElement, requestedPixelRatio: number, maxBytes = Infinity) => {
    const naturalWidth = el.scrollWidth
    const naturalHeight = el.scrollHeight

    // A very wide element at 2x would need a canvas wider than browsers (and WebP, max 16,383 px) allow: the export
    // then never finished. Lower the ratio so the width fits; the height is clamped below.
    const pixelRatio = Math.min(requestedPixelRatio, MAX_CANVAS_SIDE_PX / Math.max(1, naturalWidth))

    const scaledWidth = naturalWidth * pixelRatio

    const maxHeightByCanvas = Math.floor(MAX_CANVAS_SIDE_PX / pixelRatio)

    const maxHeightByBytes = Math.floor(maxBytes / (scaledWidth * pixelRatio * 4))

    const clampedHeight = Math.min(naturalHeight, maxHeightByCanvas, maxHeightByBytes)

    return {
        ...BASE_IMG_SETTINGS,
        pixelRatio,
        width: naturalWidth,
        height: clampedHeight,
    }
}

const imgSettings = (el: HTMLElement) => safeSettings(el, 2)
const highResSettings = (el: HTMLElement) => safeSettings(el, 2)
const shareSettings = (el: HTMLElement) => safeSettings(el, 2, SHARE_MAX_BYTES)

const escapeSvgText = (text: string): string =>
    text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&apos;")

const wrapPlaceholderText = (text: string, maxCharsPerLine = 12, maxLines = 3): string[] => {
    const words = text.split(/\s+/).filter(Boolean)
    const lines: string[] = []
    let current = ""

    for (const word of words) {
        const candidate = current ? `${current} ${word}` : word
        if (candidate.length > maxCharsPerLine && current) {
            lines.push(current)
            current = word
        } else {
            current = candidate
        }
    }
    if (current) lines.push(current)

    if (lines.length > maxLines) {
        return [...lines.slice(0, maxLines - 1), `${lines[maxLines - 1]}…`]
    }
    return lines
}

export const buildBrokenImagePlaceholder = (label?: string | null): string => {
    const trimmedLabel = (label ?? "").trim()
    const isFallback = trimmedLabel === ""
    const lines = isFallback ? ["?"] : wrapPlaceholderText(trimmedLabel)
    const fontSize = isFallback ? 40 : 13
    const lineHeight = fontSize * 1.2
    const startY = 50 - ((lines.length - 1) * lineHeight) / 2

    const tspans = lines
        .map((line, i) => `<tspan x="50" y="${startY + i * lineHeight}">${escapeSvgText(line)}</tspan>`)
        .join("")

    const svg = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <rect width="100" height="100" fill="#3a3a3a"/>
  <text font-size="${fontSize}" fill="#888" text-anchor="middle" dominant-baseline="middle" font-family="sans-serif">${tspans}</text>
</svg>`

    return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

export const BROKEN_IMAGE_PLACEHOLDER = buildBrokenImagePlaceholder()

export const onImgError = (event: Event) => {
    const img = event.target as HTMLImageElement
    if (img.dataset.brokenImage) return
    img.dataset.brokenImage = "true"
    img.onerror = null
    img.src = buildBrokenImagePlaceholder(img.alt)
}

export interface ImageExportOptions {
    exportClass?: string;
    onBefore?: () => void | Promise<void>;
    onAfter?: () => void | Promise<void>;
}

const isBrokenImage = (img: HTMLImageElement) => img.complete && img.naturalWidth === 0

const sanitizeBrokenImages = (root: HTMLElement): (() => void) => {
    const images = Array.from(root.querySelectorAll("img")) as HTMLImageElement[]
    if (root instanceof HTMLImageElement) images.push(root)

    const restores: Array<() => void> = []

    for (const img of images) {
        if (!isBrokenImage(img)) continue

        const originalSrc = img.src
        const originalSrcset = img.srcset

        img.srcset = ""
        img.src = buildBrokenImagePlaceholder(img.alt)

        restores.push(() => {
            img.src = originalSrc
            img.srcset = originalSrcset
        })
    }

    return () => restores.forEach(restore => restore())
}

export const useClipboardSupport = () => {
    const clipboardSupported = ref(true)
    onMounted(async () => {
        clipboardSupported.value = await canWriteToClipboard()
    })
    return { clipboardSupported }
}

export const canWriteToClipboard = async (): Promise<boolean> => {
    if (!navigator.clipboard || !window.ClipboardItem) return false
    if (ClipboardItem.supports && !ClipboardItem.supports(CLIPBOARD_MIME)) return false

    const isFirefoxAndroid = /Android.*Firefox/i.test(navigator.userAgent)
    if (isFirefoxAndroid) return false

    try {
        const result = await navigator.permissions.query({ name: "clipboard-write" as PermissionName })
        return result.state === "granted" || result.state === "prompt"
    } catch {
        return true
    }
}

const getElement = (target: string | HTMLElement): HTMLElement | null => {
    if (typeof target === "string") {
        return document.querySelector(target) as HTMLElement | null
    }
    return target
}

function sanitizeFilename(input: string | null): string {
    return input?.normalize("NFKD").replace(/[<>:"/\\|?*\x00-\x1F]/g, "")
        .replace(/\s+/g, " ")
        .trim()
        .replace(/\.+$/, "") || "unknown"
}

const withExportState = async <T>(el: HTMLElement, options: ImageExportOptions = {}, fn: (el: HTMLElement) => Promise<T>): Promise<T> => {
    if (options.onBefore) await options.onBefore()
    if (options.exportClass) el.classList.add(options.exportClass)

    if (options.exportClass || options.onBefore) {
        await new Promise(requestAnimationFrame)
        await new Promise(requestAnimationFrame)
    }

    const restoreImages = sanitizeBrokenImages(el)

    try {
        return await fn(el)
    } finally {
        restoreImages()
        if (options.exportClass) el.classList.remove(options.exportClass)
        if (options.onAfter) await options.onAfter()
    }
}

const downloadBlob = async (filename: string, blob: Blob) => {
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = sanitizeFilename(filename)
    link.click()
    URL.revokeObjectURL(url)
}

const writeBlobPromiseToClipboard = async (filename: string, blobPromise: Promise<Blob>) => {
    const toastId = toast.loading("Copying to clipboard...", { position: toast.POSITION.TOP_RIGHT, icon: false })

    try {
        await navigator.clipboard.write([
            new ClipboardItem({ [CLIPBOARD_MIME]: blobPromise })
        ])
        toast.update(toastId, { render: "Copied to clipboard!", type: "success", isLoading: false, autoClose: 3000 })
    } catch (err) {
        console.error("Clipboard write failed, triggering fallback:", err)
        try {
            const blob = await blobPromise
            await downloadBlob(filename, blob)
            toast.update(toastId, { render: "Clipboard unavailable, image downloaded instead", type: "info", isLoading: false, autoClose: 3000 })
        } catch (fallbackErr) {
            console.error("Image export failed completely:", fallbackErr)
            toast.update(toastId, { render: "Image export failed", type: "error", isLoading: false, autoClose: 3000 })
        }
    }
}

export const openImageInNewTab = async (target: string | HTMLElement, options?: ImageExportOptions) => {
    const el = getElement(target)
    if (!el) {
        toast.error("Target element not found", { position: toast.POSITION.TOP_RIGHT })
        return
    }

    const newTab = window.open("", "_blank")
    if (!newTab) {
        toast.error("Popup blocked! Please allow popups for this site.", { position: toast.POSITION.TOP_RIGHT })
        return
    }

    newTab.document.write(`
        <html>
        <head>
            <title>Generating Image...</title>
            <style>
                body { background: #242424; color: #eee; display: flex; flex-direction: column; justify-content: center; align-items: center; height: 100vh; margin: 0; font-family: sans-serif; }
                .spinner { width: 48px; height: 48px; border: 5px solid rgba(255, 255, 255, 0.1); border-radius: 50%; border-top-color: #b57edc; animation: spin 1s cubic-bezier(0.4, 0, 0.2, 1) infinite; margin-bottom: 1.25rem; }
                @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
                h2 { font-weight: 500; font-size: 1.1rem; letter-spacing: 0.05em; color: #aaa; margin: 0; }
            </style>
        </head>
        <body>
            <div class="spinner"></div>
            <h2>Generating image...</h2>
        </body>
        </html>
    `)
    newTab.document.close()

    const toastId = toast.loading("Opening tab...", { position: toast.POSITION.TOP_RIGHT, icon: false })

    try {
        const url = await withExportState(el, options, async (element) => {
            const blob = await captureBlob(element, { ...highResSettings(element), type: EXPORT_MIME, quality: EXPORT_QUALITY })
            if (!blob) throw new Error("Image generation failed")
            return URL.createObjectURL(blob)
        })

        newTab.location.href = url
        toast.update(toastId, { render: "Opened new tab!", type: "success", isLoading: false, autoClose: 3000 })
        setTimeout(() => URL.revokeObjectURL(url), 10000)
    } catch (err) {
        console.error("Image generation failed:", err)
        newTab.close()
        toast.update(toastId, { render: "Failed to generate image", type: "error", isLoading: false, autoClose: 3000 })
    }
}

export const copyImageToClipboard = async (filename: string, target: string | HTMLElement, options?: ImageExportOptions) => {
    const el = getElement(target)
    if (!el) {
        toast.error("Target element not found", { position: toast.POSITION.TOP_RIGHT })
        return
    }

    const blobPromise = withExportState(el, options, async (element) => {
        const dataUrl = await capturePng(element, imgSettings(element))
        return fetch(dataUrl).then(r => r.blob())
    })

    await writeBlobPromiseToClipboard(filename, blobPromise)
}

const SHARE_BUCKET = "share-images"

function randomId(): string {
    return crypto.randomUUID().replace(/-/g, "").slice(0, 12)
}

async function ensureWebp(blob: Blob): Promise<Blob> {
    if (blob.type === EXPORT_MIME) return blob

    // Safari can't encode WebP via canvas and silently returns a PNG
    const { encode } = await import("@jsquash/webp")

    const bitmap = await createImageBitmap(blob)
    const canvas = document.createElement("canvas")
    canvas.width = bitmap.width
    canvas.height = bitmap.height
    const ctx = canvas.getContext("2d")!
    ctx.drawImage(bitmap, 0, 0)
    bitmap.close()

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const buffer = await encode(imageData, { quality: EXPORT_QUALITY * 100 })
    return new Blob([buffer], { type: EXPORT_MIME })
}

// Downloads the image as WebP or, if it can't be converted, as the PNG it is: the extension always matches the content
const downloadAsWebp = async (filename: string, rawBlob: Blob): Promise<string> => {
    const blob = await ensureWebp(rawBlob).catch(err => {
        console.warn("WebP conversion failed, downloading the original instead:", err)
        return rawBlob
    })
    const outFilename = withExtension(filename, blob.type === EXPORT_MIME ? EXPORT_EXT : "png")
    await downloadBlob(outFilename, blob)
    return outFilename
}

const uploadBlobForSharing = async (rawBlob: Blob): Promise<{ path: string, publicUrl: string, shareId: string }> => {
    const blob = await ensureWebp(rawBlob)
    const supabase = getSupabase()
    const userId = getUserId() ?? "anon"
    const shareId = randomId()

    const path = `${userId}/${Date.now()}-${shareId}.${EXPORT_EXT}`

    const { error: uploadError } = await supabase.storage
        .from(SHARE_BUCKET)
        .upload(path, blob, {
            contentType: EXPORT_MIME,
            cacheControl: "31536000", // 1 year -- this file never changes once uploaded
        })

    if (uploadError) throw uploadError

    const { data } = supabase.storage.from(SHARE_BUCKET).getPublicUrl(path)

    return { path, publicUrl: data.publicUrl, shareId }
}

export interface ShareLinkOptions {
    title?: string
    backUrl?: string
    // For "live" shares (tier lists, accounts) where a real visitor should land in the actual
    // app rather than the static image page. Bots still get the static page either way, so
    // link unfurls keep working regardless.
    redirectHumans?: boolean
}

// Raw storage URLs are only handed out when the worker is unreachable. refreshSharePreview
// overwrites a fixed path, so give the fallback a fresh query string too -- otherwise
// Discord & co. would keep showing the previous image for that link.
const cacheBusted = (url: string): string => {
    const u = new URL(url)
    u.searchParams.set("v", Math.floor(Date.now() / 1000).toString(36))
    return u.toString()
}

const createSharePage = async (shareId: string, imageUrl: string, opts: ShareLinkOptions = {}): Promise<string> => {
    const supabase = getSupabase()

    const { data, error } = await supabase.functions.invoke("create-share-page", {
        body: {
            shareId,
            imageUrl,
            title: opts.title,
            backUrl: opts.backUrl,
            redirectHumans: opts.redirectHumans,
        },
    })

    if (error) {
        console.error("create-share-page failed, falling back to raw image URL:", error)
        return cacheBusted(imageUrl)
    }

    return data?.url ?? cacheBusted(imageUrl)
}

// Your Cloudflare Worker's own domain (the reverse proxy), not the GitHub Pages one.
const SHARE_WORKER_ORIGIN = "https://exedra-share-worker.thefrozenfishy.workers.dev"

// For reconstructing an already-established pretty URL client-side with no network round
// trip -- used when a viewer copies a link to something they don't own, so nothing gets
// regenerated/overwritten on their behalf.
export const prettyUrl = (shareId: string): string => `${SHARE_WORKER_ORIGIN}/${shareId}`

// Same idea as prettyUrl, but asks the worker for the CURRENT versioned link (`/tffff?v=t5g3xk`).
// Link-preview caches (Discord etc.) key on the full URL, so the bare `/tffff` can keep showing an
// embed cached from before the owner's last refresh. Read-only -- nothing gets written on the
// owner's behalf. Falls back to the bare link if the worker can't be reached.
export const latestPrettyUrl = async (shareId: string): Promise<string> => {
    try {
        const res = await fetch(`${prettyUrl(shareId)}?json=1`)
        if (!res.ok) return prettyUrl(shareId)
        const data: { url?: string } = await res.json()
        return data.url ?? prettyUrl(shareId)
    } catch {
        return prettyUrl(shareId)
    }
}

const slugify = (input: string): string => {
    const slug = input
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 48)
        .replace(/-+$/g, "")
    return slug || "list"
}

// friendCode is already a 5-char [A-Z0-9] code (see getFriendCode()) -- lowercase it for the URL.
export const prettyShareId = (friendCode: string, listName: string): string =>
    `${friendCode.toLowerCase()}/${slugify(listName)}`

// Unlike uploadBlobForSharing (random id + Date.now() path, 1yr cache, "never changes"),
// this always writes to the SAME storage path for a given shareId, so a re-call overwrites
// it in place -- this is what makes edits refresh an already-shared preview.
export const refreshSharePreview = async (
    target: string | HTMLElement,
    shareId: string, // e.g. prettyShareId(friendCode, list.name), or just a friend code alone
    shareOpts: ShareLinkOptions = {},
): Promise<string> => {
    const el = getElement(target)
    if (!el) throw new Error("Target element not found")

    const blob = await withExportState(el, { exportClass: "exporting" }, async (element) => {
        const b = await captureBlob(element, { ...shareSettings(element), type: EXPORT_MIME, quality: EXPORT_QUALITY })
        if (!b) throw new Error("Image generation failed")
        return b
    })

    const path = `previews/${shareId}.${EXPORT_EXT}` // deterministic -- same path every call
    const supabase = getSupabase()
    const { error } = await supabase.storage.from(SHARE_BUCKET).upload(path, await ensureWebp(blob), {
        contentType: EXPORT_MIME,
        cacheControl: "300", // short -- this file DOES change, unlike the one-shot snapshot path
        upsert: true, // lets a re-call overwrite instead of erroring
    })
    if (error) throw error

    const { data } = supabase.storage.from(SHARE_BUCKET).getPublicUrl(path)
    return await createSharePage(shareId, data.publicUrl, shareOpts)
}

export const generateShareLink = async (
    target: string | HTMLElement,
    options?: ImageExportOptions,
    shareOpts?: ShareLinkOptions
): Promise<string> => {
    const el = getElement(target)
    if (!el) {
        throw new Error("Target element not found")
    }

    const blob = await withExportState(el, options, async (element) => {
        const b = await captureBlob(element, { ...shareSettings(element), type: EXPORT_MIME, quality: EXPORT_QUALITY })
        if (!b) throw new Error("Image generation failed")
        return b
    })

    const { publicUrl, shareId } = await uploadBlobForSharing(blob)
    return await createSharePage(shareId, publicUrl, shareOpts)
}

export const copyImageToClipboardOrShareLink = async (
    target: string | HTMLElement,
    options?: ImageExportOptions,
    shareOpts?: ShareLinkOptions
): Promise<{ copied: true } | { copied: false; shareUrl: string }> => {
    const el = getElement(target)
    if (!el) {
        toast.error("Target element not found", { position: toast.POSITION.TOP_RIGHT })
        throw new Error("Target element not found")
    }

    const toastId = toast.loading("Copying to clipboard...", { position: toast.POSITION.TOP_RIGHT, icon: false })

    let blob: Blob
    try {
        blob = await withExportState(el, options, async (element) => {
            const dataUrl = await capturePng(element, imgSettings(element))
            return fetch(dataUrl).then(r => r.blob())
        })
    } catch (err) {
        console.error("Image generation failed:", err)
        toast.update(toastId, { render: "Image export failed", type: "error", isLoading: false, autoClose: 3000 })
        throw err
    }

    try {
        await navigator.clipboard.write([
            new ClipboardItem({ [CLIPBOARD_MIME]: blob })
        ])
        toast.update(toastId, { render: "Copied to clipboard!", type: "success", isLoading: false, autoClose: 3000 })
        return { copied: true }
    } catch (err) {
        console.error("Clipboard write failed, falling back to share link:", err)
        try {
            // Re-render as webp rather than re-using the PNG clipboard blob,
            // so the share link that gets stored is still space-efficient.
            const shareBlob = await withExportState(el, options, async (element) => {
                const b = await captureBlob(element, { ...shareSettings(element), type: EXPORT_MIME, quality: EXPORT_QUALITY })
                if (!b) throw new Error("Image generation failed")
                return b
            })
            const { publicUrl, shareId } = await uploadBlobForSharing(shareBlob)
            const shareUrl = await createSharePage(shareId, publicUrl, shareOpts)
            toast.update(toastId, {
                render: "Couldn't save image to clipboard — use the copy button next to the link instead",
                type: "error",
                isLoading: false,
                autoClose: 6000,
            })
            return { copied: false, shareUrl }
        } catch (fallbackErr) {
            console.error("Share link fallback failed:", fallbackErr)
            toast.update(toastId, { render: "Couldn't copy image or create a share link", type: "error", isLoading: false, autoClose: 3000 })
            throw fallbackErr
        }
    }
}

export const generateShareLinkFromCanvas = async (
    canvas: HTMLCanvasElement,
    shareOpts?: ShareLinkOptions
): Promise<string> => {
    const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob(b => b ? resolve(b) : reject(new Error("toBlob failed")), EXPORT_MIME, EXPORT_QUALITY)
    )

    const { publicUrl, shareId } = await uploadBlobForSharing(blob)
    return await createSharePage(shareId, publicUrl, shareOpts)
}

export const copyTextToClipboard = async (text: string, successMessage = "Copied to clipboard!") => {
    try {
        await navigator.clipboard.writeText(text)
        toast.success(successMessage, { position: toast.POSITION.TOP_RIGHT, icon: false })
        return true
    } catch (err) {
        console.error("Clipboard write failed:", err)
        toast.error("Couldn't copy to clipboard", { position: toast.POSITION.TOP_RIGHT, icon: false })
        return false
    }
}

export const downloadImage = async (filename: string, target: string | HTMLElement, options?: ImageExportOptions) => {
    const el = getElement(target)
    if (!el) {
        toast.error("Target element not found", { position: toast.POSITION.TOP_RIGHT })
        return
    }

    const toastId = toast.loading("Downloading...", { position: toast.POSITION.TOP_RIGHT, icon: false })
    try {
        const rawBlob = await withExportState(el, options, async (element) => {
            const blob = await captureBlob(element, { ...highResSettings(element), type: EXPORT_MIME, quality: EXPORT_QUALITY })
            if (!blob) throw new Error("Image generation failed")
            return blob
        })
        const outFilename = await downloadAsWebp(filename, rawBlob)
        toast.update(toastId, { render: `Downloaded as ${outFilename}`, type: "success", isLoading: false, autoClose: 3000 })
    } catch (err) {
        console.error("Download failed:", err)
        toast.update(toastId, { render: "Download failed", type: "error", isLoading: false, autoClose: 3000 })
    }
}

export const copyCanvasToClipboard = async (filename: string, canvas: HTMLCanvasElement) => {
    const blobPromise = new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(b => b ? resolve(b) : reject(new Error("toBlob failed")), CLIPBOARD_MIME)
    })
    await writeBlobPromiseToClipboard(filename, blobPromise)
}

export const openCanvasInImage = async (canvas: HTMLCanvasElement) => {
    const toastId = toast.loading("Opening image...", { position: toast.POSITION.TOP_RIGHT, icon: false })
    try {
        const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(new Error("toBlob failed")), EXPORT_MIME, EXPORT_QUALITY))
        const url = URL.createObjectURL(blob)
        window.open(url, "_blank")
        toast.update(toastId, { render: "Opened image!", type: "success", isLoading: false, autoClose: 3000 })
        setTimeout(() => URL.revokeObjectURL(url), 10000)
    } catch (err) {
        console.error(err)
        toast.update(toastId, { render: "Failed to open canvas", type: "error", isLoading: false, autoClose: 3000 })
    }
}

export const downloadCanvas = async (filename: string, canvas: HTMLCanvasElement) => {
    const toastId = toast.loading("Downloading...", { position: toast.POSITION.TOP_RIGHT, icon: false })
    try {
        const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(new Error("toBlob failed")), EXPORT_MIME, EXPORT_QUALITY))
        const outFilename = await downloadAsWebp(filename, blob)
        toast.update(toastId, { render: `Downloaded as ${outFilename}`, type: "success", isLoading: false, autoClose: 3000 })
    } catch (err) {
        console.error(err)
        toast.update(toastId, { render: "Download failed", type: "error", isLoading: false, autoClose: 3000 })
    }
}
