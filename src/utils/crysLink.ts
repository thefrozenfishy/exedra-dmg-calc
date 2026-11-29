/**
 * "Send to Toolbox" links from the account reader (exedra-crys-reader): the reading travels in the
 * page link as `#/character-crys?crys=<base64url(raw deflate(json))>`. Everything after `#` stays
 * in the browser (never sent to a server). Built by `crys::toolbox_link` (Windows) and
 * `Store.toolboxLink` (Android) in the reader.
 */
export async function decodeCrysLink(packed: string): Promise<string> {
    const b64 = packed.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (packed.length % 4)) % 4)
    const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0))
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))
    return await new Response(stream).text()
}
