// Expo's rules for React, hooks and React Native (decision 0034).
const { defineConfig } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ["dist/*", ".expo/*", "src/shared/api/api-types.ts"],
  },
]);
