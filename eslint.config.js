import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

// Folder boundaries, see docs/architecture.md (Dependency rules). Tests and src/test/ may import anything.
const tests = ['**/*.test.{ts,tsx}', 'src/test/**']

/** Forbids imports whose path matches one of the regexes, with the rule's reason. */
function boundary(files, rules) {
  return {
    files,
    ignores: tests,
    rules: {
      'no-restricted-imports': ['error', { patterns: rules.map(([regex, message]) => ({ regex, message })) }],
    },
  }
}

const notApi = ['^(\\.\\./)+api/(?!types$)', 'Only types from api/types.ts may be imported here.']

export default defineConfig([
  globalIgnores(['dist', 'src/api/schema.d.ts']),
  {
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
  },
  boundary(['src/lib/**'], [
    ['^(\\.\\./)+(app|features|ui|test)/', 'lib/ only imports itself and types from api/types.ts.'],
    notApi,
  ]),
  boundary(['src/api/**'], [['^(\\.\\./)+(app|features|ui|test)/', 'api/ only imports lib/.']]),
  boundary(['src/ui/**'], [
    ['^(\\.\\./)+(app|features|test)/', 'ui/ components get their data as props: no feature, app or test import.'],
    notApi,
  ]),
  // A feature may have subfolders (admin/sources/): one block per depth, since the number of `../` that
  // leaves the feature grows with it. Covers three levels; add one here before nesting deeper.
  ...[1, 2, 3].map((depth) => {
    const up = '\\.\\./'.repeat(depth)
    return boundary([`src/features/*/${'*/'.repeat(depth - 1)}*.{ts,tsx}`], [
      [
        `^${up}(?!(auth|tracking|topics)/|\\.\\./)`,
        'A feature may only import the cross-cutting features auth/, tracking/ and topics/. Move shared code to ui/ or api/.',
      ],
      ['^(\\.\\./)+(app|test)/', 'Features do not import app/ (it assembles them) nor test helpers.'],
      ['^(\\.\\./)+features/', 'A feature may only import the cross-cutting features auth/, tracking/ and topics/.'],
    ])
  }),
])
