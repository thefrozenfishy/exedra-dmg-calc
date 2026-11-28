<script setup lang="ts">
import { ref } from 'vue'

// Shown at the bare root and for any path no route matches. The image is served from public/ so it doesn't depend on
// Discord's CDN; until that file exists, fall back to the original emoji URL.
const fallback = 'https://cdn.discordapp.com/emojis/1532368236308594768.webp?size=512&quality=lossless'
const src = ref(`${import.meta.env.BASE_URL}not-found.webp`)
const hidden = ref(false)

function onError() {
    if (src.value !== fallback) src.value = fallback
    else hidden.value = true
}
</script>

<template>
    <div class="not-found">
        <img v-if="!hidden" :src="src" alt="" width="256" height="256" draggable="false" @error="onError" />
    </div>
</template>

<style scoped>
.not-found {
    display: flex;
    justify-content: center;
    align-items: center;
    min-height: 50vh;
}

.not-found img {
    width: min(256px, 60vw);
    height: auto;
    image-rendering: auto;
    user-select: none;
}
</style>
