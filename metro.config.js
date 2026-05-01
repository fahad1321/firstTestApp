// Node.js CommonJS config file — require() is the correct pattern here. nosec javascript-lazy-load-module
const { getDefaultConfig } = require('expo/metro-config');
// nosec javascript-lazy-load-module
const path = require('path');

const config = getDefaultConfig(__dirname);

// On web, replace react-native-maps with a no-op stub
const webStubs = {
  'react-native-maps': path.resolve(__dirname, 'mocks/react-native-maps.js'),
};

const originalResolver = config.resolver.resolveRequest;

config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (platform === 'web' && webStubs[moduleName]) {
    return { filePath: webStubs[moduleName], type: 'sourceFile' };
  }
  if (originalResolver) {
    return originalResolver(context, moduleName, platform);
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
