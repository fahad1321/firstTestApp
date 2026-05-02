/**
 * constants/routes.ts
 *
 * Single source of truth for all Expo Router navigation paths.
 * Import ROUTES instead of hardcoding strings in router.push() / router.replace().
 *
 * Usage:
 *   router.push(ROUTES.tabs.search);
 *   router.replace(ROUTES.auth.welcome);
 *   router.push(ROUTES.property(id));
 */

export const ROUTES = {
  // ── Root ──────────────────────────────────────────────────────────────────
  index:        '/' as const,
  splash:       '/splash' as const,
  onboarding:   '/onboarding' as const,
  map:          '/map' as const,
  notifications:'/notifications' as const,
  verification: '/verification' as const,
  reviews:      '/reviews' as const,

  // ── Auth group ────────────────────────────────────────────────────────────
  auth: {
    welcome:    '/(auth)/welcome'    as const,
    login:      '/(auth)/login'      as const,
    signup:     '/(auth)/signup'     as const,
    otp:        '/(auth)/otp'        as const,
    roleSelect: '/(auth)/role-select' as const,
  },

  // ── Tabs group ────────────────────────────────────────────────────────────
  tabs: {
    home:    '/(tabs)'          as const,
    search:  '/(tabs)/search'   as const,
    add:     '/(tabs)/add'      as const,
    chat:    '/(tabs)/chat'     as const,
    profile: '/(tabs)/profile'  as const,
  },

  // ── Admin group ───────────────────────────────────────────────────────────
  admin: {
    index:      '/(admin)'              as const,
    login:      '/(admin)/login'        as const,
    dashboard:  '/(admin)/dashboard'    as const,
    users:      '/(admin)/users'        as const,
    properties: '/(admin)/properties'   as const,
    agents:     '/(admin)/agents'       as const,
    deals:      '/(admin)/deals'        as const,
    reports:    '/(admin)/reports'      as const,
    settings:   '/(admin)/settings'     as const,
    messages:   '/(admin)/messages'     as const,
    admins:     '/(admin)/admins'       as const,
  },

  // ── Dynamic routes ────────────────────────────────────────────────────────
  property: (id: string) => `/property/${id}` as const,
  chat:     (id: string) => `/chat/${id}`     as const,
  user:     (id: string) => `/user/${id}`     as const,
} as const;

/** Type of any static route string in ROUTES (excludes dynamic functions). */
export type StaticRoute =
  | typeof ROUTES.index
  | typeof ROUTES.splash
  | typeof ROUTES.onboarding
  | typeof ROUTES.map
  | typeof ROUTES.notifications
  | typeof ROUTES.verification
  | typeof ROUTES.reviews
  | typeof ROUTES.auth[keyof typeof ROUTES.auth]
  | typeof ROUTES.tabs[keyof typeof ROUTES.tabs]
  | typeof ROUTES.admin[keyof typeof ROUTES.admin];
