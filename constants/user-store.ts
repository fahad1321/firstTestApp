import AsyncStorage from '@react-native-async-storage/async-storage';
import type { User, UserRole, UserStatus, UserVerificationLevel } from '@/types/user';

export type { User, UserRole, UserStatus, UserVerificationLevel };
export type AppUser = User;

// ─── Storage key — single current-user session only ──────────────────────────
// ALL_USERS has been removed. Multi-user data lives in Firestore (DbUsers).
// This device stores exactly one authenticated user at a time.
// Storage key — not a credential; identifies the AsyncStorage slot for this user's session.
// nosec CWE-798
// AsyncStorage slot identifier — not a credential. nosec CWE-798
const SESSION_KEY = 'app_user';

// ─── UUID v4 ──────────────────────────────────────────────────────────────────
// Replaces Date.now() to eliminate ID collisions across devices/sessions.
function uuid4(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

// ─── UserStore ────────────────────────────────────────────────────────────────
export const UserStore = {

  // ── Register / update current user session ────────────────────────────────
  // Writes only to the local session key. Firestore sync is handled by
  // userService.register() which calls DbUsers.save() when USE_FIRESTORE=true.
  async save(data: {
    name:               string;
    phone:              string;
    email:              string;
    role:               UserRole;
    countryCode?:       string;
    countryName?:       string;
    countryFlag?:       string;
    city?:              string;
    timezone?:          string;
    preferredCurrency?: string;
    preferredLanguage?: string;
  }): Promise<User> {
    // Preserve existing id if re-saving the same user (e.g. profile update)
    const existing = await UserStore.get();
    const user: User = {
      id:                existing.id || uuid4(),
      name:              data.name.trim(),
      phone:             data.phone.trim(),
      email:             data.email.trim(),
      role:              data.role,
      status:            existing.status || 'pending',
      verificationLevel: existing.verificationLevel || 'basic',
      isBlocked:         existing.isBlocked ?? false,
      isPremium:         existing.isPremium  ?? false,
      countryCode:       data.countryCode       ?? 'US',
      countryName:       data.countryName       ?? 'United States',
      countryFlag:       data.countryFlag       ?? '🇺🇸',
      city:              data.city              ?? '',
      timezone:          data.timezone          ?? 'UTC',
      preferredCurrency: data.preferredCurrency ?? 'USD',
      preferredLanguage: data.preferredLanguage ?? 'en',
      createdAt:         existing.createdAt || new Date().toISOString(),
    };
    await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(user));
    return user;
  },

  // ── Get current session user ──────────────────────────────────────────────
  async get(): Promise<User> {
    try {
      const raw = await AsyncStorage.getItem(SESSION_KEY);
      if (!raw) return UserStore._defaultUser();
      return JSON.parse(raw) as User;
    } catch { return UserStore._defaultUser(); }
  },

  // ── Refresh — re-reads from local session (Firestore hydration is done
  //    in userService.getCurrentUser, not here) ──────────────────────────────
  async refresh(): Promise<User> {
    return UserStore.get();
  },

  async isBlocked():  Promise<boolean> { const u = await UserStore.get(); return u.isBlocked || u.status === 'blocked'; },
  async isApproved(): Promise<boolean> { const u = await UserStore.get(); return u.status === 'active' && !u.isBlocked; },

  async getName():     Promise<string> { return (await UserStore.get()).name || 'User'; },
  async getInitials(): Promise<string> {
    const name  = (await UserStore.get()).name || 'U';
    const parts = name.trim().split(' ');
    if (parts.length === 1) return parts[0][0].toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  },

  async getCurrency(): Promise<string> { return (await UserStore.get()).preferredCurrency || 'USD'; },
  async getCountry():  Promise<string> { return (await UserStore.get()).countryCode || 'US'; },
  async getLanguage(): Promise<string> { return (await UserStore.get()).preferredLanguage || 'en'; },

  // ── Clear session (logout) ────────────────────────────────────────────────
  async clear(): Promise<void> {
    await AsyncStorage.removeItem(SESSION_KEY);
  },

  // ── getById — checks local session first, then delegates to Firestore ─────
  // Callers that need cross-user lookup should use DbUsers.getById() directly.
  async getById(id: string): Promise<User | null> {
    const current = await UserStore.get();
    if (current.id === id) return current;
    return null; // cross-user lookup requires Firestore (DbUsers.getById)
  },

  // ── getAllUsers — returns only the current session user ───────────────────
  // This shim keeps admin code that calls UserStore.getAllUsers() working
  // locally. Real multi-user data comes from DbUsers.getAll() via Firestore.
  async getAllUsers(): Promise<User[]> {
    const u = await UserStore.get();
    return u.id ? [u] : [];
  },

  // ── Admin patch — only applies to the current session user ───────────────
  // Cross-user admin operations must go through DbUsers.patch() + Firestore.
  async _patch(id: string, patch: Partial<User>): Promise<void> {
    const current = await UserStore.get();
    if (current.id !== id) return; // cannot patch a different user locally
    const updated = { ...current, ...patch };
    await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(updated));
  },

  // ── Convenience admin wrappers (local session only) ───────────────────────
  async approveUser(id: string):   Promise<void> { await UserStore._patch(id, { status: 'active',  isBlocked: false }); },
  async blockUser(id: string):     Promise<void> { await UserStore._patch(id, { status: 'blocked', isBlocked: true  }); },
  async unblockUser(id: string):   Promise<void> { await UserStore._patch(id, { status: 'active',  isBlocked: false }); },
  async setVerification(id: string, level: UserVerificationLevel): Promise<void> {
    await UserStore._patch(id, { verificationLevel: level, isPremium: level === 'premium' });
  },

  _defaultUser(): User {
    return {
      id: '', name: 'User', phone: '', email: '',
      role: 'Buyer', status: 'active',
      verificationLevel: 'basic', isBlocked: false, isPremium: false,
      countryCode: 'US', countryName: 'United States', countryFlag: '🇺🇸',
      city: '', timezone: 'UTC',
      preferredCurrency: 'USD', preferredLanguage: 'en',
      createdAt: '',
    };
  },
};
