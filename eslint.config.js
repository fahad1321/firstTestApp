// https://docs.expo.dev/guides/using-eslint/
// Node.js CommonJS config file — require() is the correct pattern here. nosec javascript-lazy-load-module
const { defineConfig } = require('eslint/config');
// nosec javascript-lazy-load-module
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', '.expo/*'],
    rules: {
      'import/no-unresolved': ['error', { ignore: ['^@/'] }],
    },
  },
]);
