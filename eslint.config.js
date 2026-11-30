// Run with `npm run lint`. Deliberately small: only rules the repo actually enforces.
import vue from 'eslint-plugin-vue'
import vueParser from 'vue-eslint-parser'
import tsParser from '@typescript-eslint/parser'

export default [
    { ignores: ['dist/**', 'node_modules/**', 'src/engine/dist/**'] },
    {
        files: ['src/**/*.vue'],
        languageOptions: {
            parser: vueParser,
            parserOptions: { parser: tsParser, ecmaVersion: 'latest', sourceType: 'module', extraFileExtensions: ['.vue'] },
        },
        plugins: { vue },
        rules: {
            // Vite resolves a static src="/..." as a module import, which breaks files from public/.
            // Always bind it: :src="`/exedra-dmg-calc/items/gold.png`"
            'vue/no-restricted-static-attribute': ['error',
                { key: 'src', message: 'Bind asset paths with :src="`/exedra-dmg-calc/...`" instead of a static src string (see CLAUDE.md).' },
            ],
        },
    },
]
