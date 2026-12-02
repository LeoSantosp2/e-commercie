/* eslint-disable @typescript-eslint/no-require-imports */
const js = require('@eslint/js');
const tseslint = require('typescript-eslint');
const prettierRecommended = require('eslint-plugin-prettier/recommended');
const globals = require('globals');
const { defineConfig } = require('eslint/config');

module.exports = defineConfig([
  { ignores: ['dist/**', 'node_modules/**', 'src/generated/**'] },
  js.configs.recommended,
  tseslint.configs.recommended, // define o parser TS + regras do plugin
  {
    files: ['**/*.ts'],
    languageOptions: {
      globals: { ...globals.node },
    },
    rules: {
      'no-undef': 'off', // o próprio TS já faz essa checagem
    },
  },
  prettierRecommended,
]);
