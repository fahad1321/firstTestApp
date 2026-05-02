/**
 * src/infrastructure/container.ts
 *
 * Dependency Injection container — the ONLY place in the app that decides
 * which concrete repository implementation is used.
 *
 * ┌─────────────────────────────────────────────────────────────────────┐
 * │  HOW TO SWITCH BACKENDS                                             │
 * │                                                                     │
 * │  Development (default):                                             │
 * │    EXPO_PUBLIC_BACKEND=mock  → MockUserRepository, etc.             │
 * │                                                                     │
 * │  Firebase (staging / production):                                   │
 * │    EXPO_PUBLIC_BACKEND=firebase  → FirebaseUserRepository, etc.     │
 * │    Requires FIREBASE_API_KEY etc. in .env                           │
 * │                                                                     │
 * │  REST API (production with custom backend):                         │
 * │    EXPO_PUBLIC_BACKEND=rest  → RestUserRepository, etc.             │
 * │    Requires API_BASE_URL in .env                                    │
 * │                                                                     │
 * │  No other file in the codebase should contain backend-selection     │
 * │  logic.  UI → ApplicationService → IRepository ← Container         │
 * └─────────────────────────────────────────────────────────────────────┘
 */

import Constants from 'expo-constants';

import type { IUserRepository }     from '@/src/domain/repositories/IUserRepository';
import type { IPropertyRepository } from '@/src/domain/repositories/IPropertyRepository';
import type { IAdminRepository }    from '@/src/domain/repositories/IAdminRepository';

import { UserApplicationService }     from '@/src/application/services/UserApplicationService';
import { PropertyApplicationService } from '@/src/application/services/PropertyApplicationService';
import { AdminApplicationService }    from '@/src/application/services/AdminApplicationService';

// ── Lazy singletons ───────────────────────────────────────────────────────────
let _userService:     UserApplicationService     | null = null;
let _propertyService: PropertyApplicationService | null = null;
let _adminService:    AdminApplicationService    | null = null;

type Backend = 'mock' | 'firebase' | 'rest';

function resolveBackend(): Backend {
  const extra   = (Constants.expoConfig ?? (Constants as any).manifest)?.extra ?? {};
  const backend = (extra.backend as string | undefined)
    ?? process.env.EXPO_PUBLIC_BACKEND
    ?? 'mock';
  if (backend === 'firebase' || backend === 'rest') return backend;
  return 'mock';
}

// ── Repository factories ──────────────────────────────────────────────────────

async function buildUserRepository(backend: Backend): Promise<IUserRepository> {
  if (backend === 'firebase') {
    const { db } = await import('@/services/firebase');
    if (!db) throw new Error('Firebase is not configured. Set FIREBASE_API_KEY in .env');
    const { FirebaseUserRepository } = await import('@/src/infrastructure/firebase/FirebaseUserRepository');
    return new FirebaseUserRepository(db);
  }
  if (backend === 'rest') {
    // RestUserRepository follows the same pattern as RestPropertyRepository.
    // Implement it when your backend is ready and register it here.
    throw new Error('RestUserRepository not yet implemented. Set EXPO_PUBLIC_BACKEND=mock or firebase.');
  }
  const { MockUserRepository } = await import('@/src/infrastructure/mock/MockUserRepository');
  return new MockUserRepository();
}

async function buildPropertyRepository(backend: Backend): Promise<IPropertyRepository> {
  if (backend === 'firebase') {
    const { db } = await import('@/services/firebase');
    if (!db) throw new Error('Firebase is not configured. Set FIREBASE_API_KEY in .env');
    const { FirebasePropertyRepository } = await import('@/src/infrastructure/firebase/FirebasePropertyRepository');
    return new FirebasePropertyRepository(db);
  }
  if (backend === 'rest') {
    const extra   = (Constants.expoConfig ?? (Constants as any).manifest)?.extra ?? {};
    const baseUrl = (extra.apiBaseUrl as string) || 'https://api.propdeal.app/v1';
    const { HttpClient }               = await import('@/src/infrastructure/api/HttpClient');
    const { RestPropertyRepository }   = await import('@/src/infrastructure/api/RestPropertyRepository');
    return new RestPropertyRepository(new HttpClient(baseUrl));
  }
  const { MockPropertyRepository } = await import('@/src/infrastructure/mock/MockPropertyRepository');
  return new MockPropertyRepository();
}

async function buildAdminRepository(backend: Backend): Promise<IAdminRepository> {
  // Admin always uses Mock locally.
  // For production, implement FirebaseAdminRepository that calls a
  // Firebase Callable Function or a hardened REST endpoint — never
  // validates credentials client-side.
  if (backend === 'firebase' || backend === 'rest') {
    // TODO: return new FirebaseAdminRepository() or new RestAdminRepository()
    // Both must POST credentials to a server and receive a signed JWT back.
    // Until implemented, fall through to Mock which will reject superadmin login.
    console.warn('[Container] Admin repository not implemented for backend:', backend, '— falling back to Mock.');
  }
  const { MockAdminRepository } = await import('@/src/infrastructure/mock/MockAdminRepository');
  return new MockAdminRepository();
}

// ── Public API ────────────────────────────────────────────────────────────────

/**
 * Initialise the container.  Call once from app/_layout.tsx before rendering.
 * Subsequent calls are no-ops (singletons are reused).
 */
export async function initContainer(): Promise<void> {
  if (_userService && _propertyService && _adminService) return;

  const backend = resolveBackend();

  const [userRepo, propertyRepo, adminRepo] = await Promise.all([
    buildUserRepository(backend),
    buildPropertyRepository(backend),
    buildAdminRepository(backend),
  ]);

  _userService     = new UserApplicationService(userRepo);
  _propertyService = new PropertyApplicationService(propertyRepo);
  _adminService    = new AdminApplicationService(adminRepo);
}

function assertInit<T>(service: T | null, name: string): T {
  if (!service) throw new Error(`[Container] ${name} is not initialised. Call initContainer() first.`);
  return service;
}

export const Container = {
  users():      UserApplicationService     { return assertInit(_userService,     'UserApplicationService'); },
  properties(): PropertyApplicationService { return assertInit(_propertyService, 'PropertyApplicationService'); },
  admin():      AdminApplicationService    { return assertInit(_adminService,    'AdminApplicationService'); },
};
