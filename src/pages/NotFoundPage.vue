<script setup lang="ts">
import { ref } from 'vue'

// Shown at the bare root and for any path no route matches.

// Rika's comment under the image, one per visit: [quote, weight, image?], picked like the app title in App.vue.
// image is a file in public/ ('not-found/karaoke.webp') or a full URL; without one the default image is shown.
const quotes: [string, number, string?][] = [
    ["Huh? There's sooo nothing here!", 1],
    ["You've gotta be kidding me! There's, like, nothing here!", 1],
    ["Hmmm... Nope! I've looked everywhere, and there's no page!", 1],
    ["Wait, wasn't there supposed to be a page here? ...Or is it just my imagination?", 1],
    ["Oh no! I think we're toootally lost... Heheh!", 1],
    ["I'm super, super sorry! I really thought there was a page here!", 1],
    ["Please don't be mad! I only took my eyes off this page for a second!", 1],
    ["No page? Then it's decided! Tonight is karaoke night!", 1],
    ["Since we're here anyway, wanna go get some cake? I can never pick just one!", 1],
    ['Maybe Emirin knows where the page went? Heeey, Emirin!', 1],
    ['Akira-chi! Miko-senpai! Has anyone seen a page around here?', 1],
    ["Ren drew something for this page, but you can't look, okay? She hasn't given me permission!", 1],
    ["It's just you and me here... Not that I mind! But Ren's waiting, so I gotta go!", 1],
    ["You and this page just weren't meant to be... But don't give up! Your perfect page is out there!", 1],
    ["I came here to meet my Prince Charming, and there's not even a page?!", 1],
    ['I waited and waited, but this page never showed up...', 1],
    ['...Nope. Still nothing here. Ooh, but we could make it snow!', 1],
    ["It's so quiet here... I wonder what Konoka's up to. ...I miss you, Nono.", 1],
    ['Nono?! ...Oh. S-sorry! I thought you were someone else... Um, there\'s no page here, by the way!', 1],
]

function pickQuote(): [string, number, string?] {
    let random = Math.random() * quotes.reduce((sum, [, weight]) => sum + weight, 0)
    for (const entry of quotes) {
        random -= entry[1]
        if (random < 0) return entry
    }
    return quotes[0]
}

const [quote, , image] = pickQuote()

// Tried in order until one loads: the quote's own image, the default in public/, the original emoji on Discord's CDN.
const sources = [
    ...(image ? [image] : []),
    'not-found.webp',
    'https://cdn.discordapp.com/emojis/1532368236308594768.webp?size=512&quality=lossless',
].map((path) => (/^https?:/.test(path) ? path : `${import.meta.env.BASE_URL}${path}`))
const sourceIndex = ref(0)
</script>

<template>
    <div class="not-found">
        <img v-if="sourceIndex < sources.length" :src="sources[sourceIndex]" alt="" width="256" height="256" draggable="false" @error="sourceIndex++" />
        <p class="quote">"{{ quote }}"</p>
    </div>
</template>

<style scoped>
.not-found {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    justify-content: center;
    align-items: center;
    min-height: 50vh;
}

.not-found img {
    width: min(256px, 60vw);
    height: auto;
    max-height: 50vh;
    object-fit: contain;
    image-rendering: auto;
    user-select: none;
}

.quote {
    max-width: 32rem;
    margin: 0;
    padding: 0 1rem;
    font-size: 1.1rem;
    font-style: italic;
    text-align: center;
}
</style>
