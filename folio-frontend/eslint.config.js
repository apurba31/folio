import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  // Ignore build output and node_modules
  { ignores: ['dist', 'node_modules'] },

  // Base JS recommended rules
  js.configs.recommended,

  // TypeScript-aware rules for all TS/TSX files.
  // tseslint.configs.recommended wires up @typescript-eslint/parser automatically
  // so ESLint can parse TypeScript syntax (interfaces, generics, enums, etc.)
  ...tseslint.configs.recommended,

  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
      parserOptions: {
        ecmaFeatures: { jsx: true },
        sourceType: 'module',
      },
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],

      // Allow unused vars that start with _ (conventional ignore prefix)
      '@typescript-eslint/no-unused-vars': ['error', {
        varsIgnorePattern: '^_',
        argsIgnorePattern: '^_',
      }],

      // Allow 'any' in a few pragmatic cases during initial development;
      // tighten these to 'error' once the codebase matures.
      '@typescript-eslint/no-explicit-any': 'warn',
    },
  },

  // Vite config files run in Node — give them Node globals so __dirname
  // and process are not flagged as undefined.
  {
    files: ['vite.config.ts', 'vite.config.js'],
    languageOptions: {
      globals: {
        ...globals.node,
      },
    },
  },
)
