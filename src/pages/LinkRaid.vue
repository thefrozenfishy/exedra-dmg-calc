<template>
    <div class="add-user">
        <h2>Link Raid Automation</h2>
        <p>One app, three tools: it plays Link Raid for you (and farms crys), reads your crystalis for
            the <router-link to="/character-crys">Toolbox</router-link>, and rerolls crys boost effects
            until your targets are in. For Windows and Android. Download it <a
                href="https://github.com/thefrozenfishy/exedra-link-raid-automation/releases/latest">here</a>.</p>
        <p>If you wish to add yourself to the community priority list add yourself to the list here</p>
        <form @submit.prevent="submitUsername" class="form">
            <input v-model="username" placeholder="Enter your username" required />
            <button type="submit" :disabled="loading">Submit</button>
        </form>

        <p v-if="message" :class="status">{{ message }}</p>
    </div>
    <div class="shots">
        <figure v-for="s in shots" :key="s.file">
            <img :src="`${base}link-raid/${s.file}`" :alt="s.caption" loading="lazy" />
            <figcaption>{{ s.caption }}</figcaption>
        </figure>
    </div>
</template>

<script setup lang="ts">
import { ref } from "vue";

const username = ref("");
const message = ref("");
const status = ref("");
const loading = ref(false);

const base = import.meta.env.BASE_URL;
const shots = [
    { file: "lr-player.webp", caption: "LR player" },
    { file: "crys-reader.webp", caption: "Read crys" },
    { file: "crys-reroller.webp", caption: "Reroll crys" },
];

async function submitUsername() {
    message.value = "";
    status.value = "";
    loading.value = true;

    try {
        const res = await fetch(
            "https://exedra-link-raid-add-username.thefrozenfishy.workers.dev//",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ username: username.value }),
            }
        );

        if (res.ok) {
            message.value = `✅ Successfully requested to add "${username.value}"!`;
            status.value = "success";
            username.value = "";
        } else {
            const text = await res.text();
            message.value = `❌ Failed: ${res.status} – ${text}`;
            status.value = "error";
        }
    } catch (err) {
        message.value = `❌ Error: ${err.message}`;
        status.value = "error";
    } finally {
        loading.value = false;
    }
}

</script>

<style scoped>
.add-user {
    max-width: 400px;
    margin: 1em auto;
    text-align: center;
}

.form {
    display: flex;
    gap: 0.5em;
    justify-content: center;
}

input {
    flex: 1;
    padding: 0.5em;
}

button {
    padding: 0.5em 1em;
}

.shots {
    display: flex;
    flex-wrap: wrap;
    gap: 1.5em;
    justify-content: center;
    align-items: flex-start;
    margin: 1.5em auto;
    max-width: 1100px;
}

.shots figure {
    margin: 0;
    text-align: center;
}

.shots img {
    display: block;
    max-width: 100%;
    height: 360px;
    width: auto;
}

.shots figcaption {
    margin-top: 0.4em;
    font-size: 0.9em;
    opacity: 0.8;
}

.success {
    color: green;
}

.error {
    color: red;
}
</style>
