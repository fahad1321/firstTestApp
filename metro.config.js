// Node.js CommonJS config file — require() is the correct pattern here. nosec javascript-lazy-load-module
const { getDefaultConfig } = require('expo/metro-config');
// nosec javascript-lazy-load-module
const path = require('path');

const projectRoot = __dirname;
const config = getDefaultConfig(projectRoot);

// ── @/ alias — mirrors tsconfig.json paths so Metro resolves the same way ────
// tsc reads tsconfig paths natively; Metro needs this explicit mapping.
config.resolver.alias = {
  ...config.resolver.alias,
  '@': projectRoot,
};

// On web, replace react-native-maps with a no-op stub
const webStubs = {
  'react-native-maps': path.resolve(projectRoot, 'mocks/react-native-maps.js'),
};

const originalResolver = config.resolver.resolveRequest;

config.resolver.resolveRequest = (context, moduleName, platform) => {
  // Web stub override
  if (platform === 'web' && webStubs[moduleName]) {
    return { filePath: webStubs[moduleName], type: 'sourceFile' };
  }

  // @/ alias resolution — handles @/src/... @/constants/... @/services/... etc.
  if (moduleName.startsWith('@/')) {
    const relativePath = moduleName.slice(2); // strip '@/'
    const absolutePath = path.resolve(projectRoot, relativePath);
    return context.resolveRequest(context, absolutePath, platform);
  }

  if (originalResolver) {
    return originalResolver(context, moduleName, platform);
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
