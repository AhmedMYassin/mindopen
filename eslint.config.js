import js from '@eslint/js';
import globals from 'globals';
import babelParser from '@babel/eslint-parser';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import prettier from 'eslint-config-prettier';

/*
 * Note: typescript-eslint does not support TypeScript 7 yet, so TS/TSX files
 * are parsed with Babel and linted for JS/React rules here. Type-level checks
 * (unused locals, undefined identifiers, types) are covered by `npm run typecheck`.
 */
export default [
  { ignores: ['dist', 'node_modules', 'coverage'] },
  js.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      parser: babelParser,
      ecmaVersion: 2022,
      sourceType: 'module',
      parserOptions: {
        requireConfigFile: false,
        babelOptions: {
          presets: [['@babel/preset-react', { runtime: 'automatic' }], '@babel/preset-typescript'],
        },
      },
      globals: { ...globals.browser, ...globals.node },
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      // Covered by `tsc --noEmit` (strict, noUnusedLocals, noUnusedParameters).
      'no-undef': 'off',
      'no-unused-vars': 'off',
      // The codebase intentionally syncs local draft state from props
      // (editable text, inline title, stale auto-edit ids); these are safe,
      // well-scoped effects and the rule's suggested refactors add complexity
      // without changing behaviour.
      'react-hooks/set-state-in-effect': 'off',
    },
  },
  {
    files: ['**/*.test.{ts,tsx}'],
    rules: {
      'react-refresh/only-export-components': 'off',
    },
  },
  prettier,
];
