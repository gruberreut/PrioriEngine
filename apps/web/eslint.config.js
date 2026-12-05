// For more info, see https://github.com/storybookjs/eslint-plugin-storybook#configuration-flat-config-format
import storybook from "eslint-plugin-storybook";

import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

// ---- Layer rules (apps/web/CLAUDE.md § Layers) ----
// Which src/ folder may import which. A later no-restricted-imports block
// replaces an earlier one for the same file rather than adding to it, so each
// block lists every restriction for its folder.

const noTanstack = {
  group: ['@tanstack/*'],
  message: 'Only data/, the app root, the Storybook decorator and tests import TanStack Query (apps/web/CLAUDE.md § Server data).',
}
const layer = (folder, message) => ({ group: [`**/${folder}/*`, `**/${folder}/**`], message })

const noRestrictedImports = (...patterns) => ({
  'no-restricted-imports': ['error', { patterns }],
})

const presentational = [
  noTanstack,
  layer('data', 'Presentational components get data as props; only Page/Container components call data/ hooks.'),
  layer('services', 'Presentational components never call services/; only data/ does.'),
]

export default defineConfig([globalIgnores(['dist', 'coverage', 'storybook-static']), {
  files: ['**/*.{ts,tsx}'],
  extends: [
    js.configs.recommended,
    tseslint.configs.recommended,
    reactHooks.configs.flat.recommended,
    reactRefresh.configs.vite,
  ],
  languageOptions: {
    globals: globals.browser,
  },
}, {
  // Everywhere in src/ except data/ and tests: no TanStack Query.
  files: ['src/**/*.{ts,tsx}'],
  ignores: ['src/data/**', 'src/**/*.test.{ts,tsx}'],
  rules: noRestrictedImports(noTanstack),
}, {
  // Everywhere in src/: export where declared, never re-export (apps/web/CLAUDE.md § Shared types).
  files: ['src/**/*.{ts,tsx}'],
  rules: {
    'no-restricted-syntax': ['error',
      {
        selector: 'ExportNamedDeclaration[declaration=null]',
        message: 'Export where the type or value is declared, not in a separate export list or re-export. Data shapes live in src/types/ (apps/web/CLAUDE.md § Shared types).',
      },
      {
        selector: 'ExportAllDeclaration',
        message: 'No re-exports. Data shapes live in src/types/ (apps/web/CLAUDE.md § Shared types).',
      },
    ],
  },
}, {
  // domain/: pure rules. No React, no store, no UI; services/ for its types only.
  files: ['src/domain/**/*.{ts,tsx}'],
  ignores: ['src/**/*.test.{ts,tsx}'],
  rules: noRestrictedImports(
    noTanstack,
    { group: ['react', 'react-dom', 'react/*', 'react-dom/*'], message: 'domain/ holds pure rules: no React (apps/web/CLAUDE.md § Layers).' },
    layer('data', 'domain/ is below data/: data/ imports domain/, not the other way round.'),
    { ...layer('services', 'domain/ does no I/O: it may import types from services/, nothing else.'), allowTypeImports: true },
    layer('features', 'domain/ knows nothing about UI.'),
    layer('components', 'domain/ knows nothing about UI.'),
    layer('entity', 'domain/ knows nothing about UI.'),
  ),
}, {
  // data/: the store. No UI imports, so no display concepts reach it that way.
  // DataStoreContainer is the one exception: it mounts the store and renders
  // the central failure dialog (client-data-store lld.md § 3).
  files: ['src/data/**/*.{ts,tsx}'],
  ignores: ['src/**/*.test.{ts,tsx}', 'src/data/core/DataStoreContainer.tsx'],
  rules: noRestrictedImports(
    layer('features', 'data/ knows nothing about UI: a display rule belongs in a component or a UI utility (apps/web/CLAUDE.md § Layers).'),
    layer('components', 'data/ knows nothing about UI (apps/web/CLAUDE.md § Layers).'),
    layer('entity', 'data/ knows nothing about UI (apps/web/CLAUDE.md § Layers).'),
  ),
}, {
  // components/ and entity/: presentational. Data arrives as props.
  // entity/ may still import features/ until tasks/TASKS-TECH.md § 66.
  files: ['src/entity/**/*.{ts,tsx}'],
  ignores: ['src/**/*.test.{ts,tsx}'],
  rules: noRestrictedImports(...presentational),
}, {
  files: ['src/components/**/*.{ts,tsx}'],
  ignores: ['src/**/*.test.{ts,tsx}'],
  rules: noRestrictedImports(
    ...presentational,
    layer('features', 'components/ holds generic primitives: they never depend on a feature.'),
  ),
}, ...storybook.configs["flat/recommended"]])
