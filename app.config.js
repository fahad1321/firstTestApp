// app.config.js — replaces app.json, reads secrets from .env
// Install: npx expo install expo-constants
// Run:     npx expo start  (Expo CLI auto-loads .env)

/** @type {import('expo/config').ExpoConfig} */
module.exports = ({ config }) => ({
  ...config,
  name: 'Propreity_deal',
  slug: 'prop',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  scheme: 'propreitydeal',
  userInterfaceStyle: 'automatic',
  newArchEnabled: true,
  ios: { supportsTablet: true },
  android: {
    adaptiveIcon: {
      backgroundColor: '#E6F4FE',
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
    },
    edgeToEdgeEnabled: true,
    predictiveBackGestureEnabled: false,
    permissions: [
      'android.permission.RECORD_AUDIO',
      'android.permission.ACCESS_COARSE_LOCATION',
      'android.permission.ACCESS_FINE_LOCATION',
    ],
    package: 'com.khan1321sorganization.prop',
  },
  web: { output: 'single', favicon: './assets/images/favicon.png' },
  plugins: [
    'expo-router',
    ['expo-image-picker', { photosPermission: 'PropDeal needs access to your photos to update your profile picture.' }],
    ['expo-location', {
      locationAlwaysAndWhenInUsePermission: 'PropDeal needs your location to show nearby properties.',
      locationWhenInUsePermission: 'PropDeal needs your location to show nearby properties.',
    }],
    ['expo-splash-screen', {
      image: './assets/images/splash-icon.png',
      imageWidth: 200,
      resizeMode: 'contain',
      backgroundColor: '#ffffff',
      dark: { backgroundColor: '#000000' },
    }],
    'expo-web-browser',
  ],
  experiments: { typedRoutes: true, reactCompiler: true },
  extra: {
    router: {},
    eas: { projectId: '6b5e9cb4-06ec-43ae-8a16-e97e02437f86' },
    // ── API ────────────────────────────────────────────────────────────────────
    apiBaseUrl:   process.env.API_BASE_URL   ?? 'https://api.propdeal.app/v1',
    useMock:      process.env.USE_MOCK        !== 'false',
    useFirestore: process.env.USE_FIRESTORE   === 'true',
    // ── Firebase ───────────────────────────────────────────────────────────
    firebaseApiKey:            process.env.FIREBASE_API_KEY            ?? '',
    firebaseProjectId:         process.env.FIREBASE_PROJECT_ID         ?? '',
    firebaseAppId:             process.env.FIREBASE_APP_ID             ?? '',
    firebaseMessagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID ?? '',
    // ── Google OAuth ───────────────────────────────────────────────────────
    googleClientIdIos:         process.env.GOOGLE_CLIENT_ID_IOS        ?? '',
    googleClientIdAndroid:     process.env.GOOGLE_CLIENT_ID_ANDROID    ?? '',
    googleClientIdWeb:         process.env.GOOGLE_CLIENT_ID_WEB        ?? '',
    // ── Facebook ───────────────────────────────────────────────────────────
    facebookAppId:             process.env.FACEBOOK_APP_ID             ?? '',
    // ── Cloudinary image uploads ───────────────────────────────────────────
    // Leave blank to use local URIs (mock mode). Fill both to enable real uploads.
    cloudinaryCloudName:       process.env.CLOUDINARY_CLOUD_NAME       ?? '',
    cloudinaryUploadPreset:    process.env.CLOUDINARY_UPLOAD_PRESET    ?? '',
    // ── Support contact (safe to show in UI, not a secret) ──────────────────────────
    supportEmail:              process.env.SUPPORT_EMAIL               ?? '',
    supportPhone:              process.env.SUPPORT_PHONE               ?? '',
    // ── Admin credentials (dev/testing only — never ship real secrets here) ──
    adminEmail:                process.env.ADMIN_EMAIL                 ?? '',
    adminPassword:             process.env.ADMIN_PASSWORD              ?? '',
    adminUsername:             process.env.ADMIN_USERNAME              ?? '',
  },
  owner: 'khan1321s-organization',
  runtimeVersion: { policy: 'appVersion' },
  updates: {
    url: 'https://u.expo.dev/6b5e9cb4-06ec-43ae-8a16-e97e02437f86',
    enabled: false,
    checkAutomatically: 'NEVER',
  },
});
