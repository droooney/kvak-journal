import { defineConfig, globalIgnores } from 'eslint/config';
import prettier from 'eslint-config-prettier/flat';
import importPlugin from 'eslint-plugin-import';
import tsEslint from 'typescript-eslint';

const eslintConfig = defineConfig([
  prettier,
  importPlugin.flatConfigs.recommended,
  tsEslint.configs.recommended,
  {
    files: ['**/*.{mjs,js,jsx,ts,tsx}'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-unused-vars': 'off',

      'prefer-const': 'warn',

      'import/no-unresolved': 'off',
      'import/order': [
        'error',
        {
          groups: ['builtin', 'external', 'parent', 'sibling', 'index'],
          'newlines-between': 'always',
          alphabetize: {
            order: 'asc',
            caseInsensitive: true,
          },
        },
      ],

      'padding-line-between-statements': [
        'error',
        {
          blankLine: 'always',
          prev: ['return', 'block', 'block-like', 'break', 'continue'],
          next: '*',
        },
        {
          blankLine: 'always',
          prev: '*',
          next: ['return', 'block', 'block-like', 'break', 'continue'],
        },
        {
          blankLine: 'always',
          prev: ['const', 'let', 'var'],
          next: '*',
        },
        {
          blankLine: 'always',
          prev: '*',
          next: ['const', 'let', 'var'],
        },
        {
          blankLine: 'any',
          prev: ['const', 'let', 'var'],
          next: ['const', 'let', 'var'],
        },
        {
          blankLine: 'any',
          prev: 'case',
          next: ['case', 'default'],
        },
        {
          blankLine: 'always',
          prev: 'import',
          next: '*',
        },
        {
          blankLine: 'always',
          prev: '*',
          next: 'import',
        },
        {
          blankLine: 'any',
          prev: 'import',
          next: 'import',
        },
      ],
    },
  },
  globalIgnores(['web/**', 'tiled/**']),
]);

export default eslintConfig;
