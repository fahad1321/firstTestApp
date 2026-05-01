# PropDeal Real Estate App

PropDeal is an Expo Router React Native app for a global real estate marketplace. The app currently supports browsing listings, search, map discovery, chat, verification, notifications, reviews, deal tracking, and an admin area.

## Tech Stack

- Expo SDK 54 with Expo Router
- React Native 0.81
- TypeScript
- Firebase client SDK for optional auth, Firestore, and real-time chat paths
- AsyncStorage for local prototype data and cached preferences
- Cloudinary unsigned upload support for development media uploads

## Project Structure

```text
app/                 File-based Expo Router screens and route groups
components/          Reusable UI, cards, shell, and shared primitives
constants/           Domain constants, local stores, global countries/currency data
hooks/               Shared React hooks for chat, currency, services, and theme helpers
services/            API client, Firebase adapters, auth, chat, image upload, admin services
types/               Shared app/domain types
assets/              Images, icons, and static app assets
scripts/             Local project utilities
```

## Prerequisites

- Node.js 20 LTS or newer
- npm
- Expo CLI through `npx expo`
- Android Studio or Xcode if running native builds

## First-Time Setup

```bash
npm install
cp .env.example .env
npm run start
```

On Windows PowerShell, use the npm command shims if script execution policy blocks `npm` or `npx`:

```powershell
npm.cmd install
npx.cmd expo start
```

## Environment Variables

The app reads runtime configuration from `app.config.js`. Expo exposes values under `extra` to the client bundle, so do not put production secrets in this file. Admin passwords, JWT secrets, privileged API keys, and signing secrets must live on a backend.

Create `.env` from `.env.example` and fill only the values needed for your local workflow.

| Variable | Purpose | Required |
| --- | --- | --- |
| `FIREBASE_API_KEY` | Firebase app config | Optional for mock mode |
| `FIREBASE_PROJECT_ID` | Firebase project ID | Optional for mock mode |
| `FIREBASE_APP_ID` | Firebase app ID | Optional for mock mode |
| `FIREBASE_MESSAGING_SENDER_ID` | Firebase messaging sender ID | Optional |
| `GOOGLE_CLIENT_ID_IOS` | Google OAuth iOS client ID | Optional |
| `GOOGLE_CLIENT_ID_ANDROID` | Google OAuth Android client ID | Optional |
| `GOOGLE_CLIENT_ID_WEB` | Google OAuth web client ID | Optional |
| `FACEBOOK_APP_ID` | Facebook OAuth app ID | Optional |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name for uploads | Optional |
| `CLOUDINARY_UPLOAD_PRESET` | Unsigned upload preset for development | Optional |
| `ADMIN_EMAIL` | Local prototype admin login | Development only |
| `ADMIN_USERNAME` | Local prototype admin username | Development only |
| `ADMIN_PASSWORD` | Local prototype admin password | Development only |
| `ADMIN_JWT_SECRET` | Local prototype admin JWT secret | Development only |

## Common Commands

```bash
npm run start       # Start Expo
npm run web         # Start Expo web
npm run android     # Build/run Android
npm run ios         # Build/run iOS
npm run lint        # Run Expo ESLint
npm run typecheck   # Run TypeScript without emitting files
```

## Active Expo Config

`app.config.js` is the single source of truth for Expo configuration. Do not reintroduce `app.json`; keeping both files causes stale values and duplicate native settings.

## Data Modes

The app still has prototype/local behavior:

- `services/api-client.ts` controls mock, Firestore, and REST mode flags.
- AsyncStorage stores are used for local data and cache.
- Firebase is used only when the required Firebase config exists.
- Live currency conversion uses cached exchange rates with static fallback rates for offline use.

For production, move user, listing, admin, verification, payment, and moderation logic behind a backend or hardened Firebase security rules.

## Development Notes

- Keep route files in `app/` thin when adding features.
- Put reusable UI in `components/`.
- Put backend or persistence logic in `services/`.
- Keep AsyncStorage for preferences/cache, not authoritative business data.
- Use real server-side authorization for admin and moderation flows.

