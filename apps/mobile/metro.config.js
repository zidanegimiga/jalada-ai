const path = require("node:path");

const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);

// @jalada/sync lives in packages/ and is linked with a file: dependency (decision 0032).
// Metro watches it, and resolves what its compiled code needs from this app's packages.
config.watchFolders = [path.resolve(__dirname, "../../packages")];
config.resolver.nodeModulesPaths = [path.resolve(__dirname, "node_modules")];

module.exports = withNativeWind(config, { input: "./src/global.css" });
