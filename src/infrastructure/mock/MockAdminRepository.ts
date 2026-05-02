/**
 * src/infrastructure/mock/MockAdminRepository.ts
 *
 * Local-only admin repository for development.
 *
 * SECURITY CONTRACT:
 *   - Superadmin login always throws — it MUST go through a real backend.
 *   - Sub-admin login uses local password hashing (SHA-256 + salt) and issues
 *     a non-signed local token.  This is acceptable for prototype use only.
 *   - All mutating operations (approve, block, verify) write to AsyncStorage
 *     locally.  In production these must be replaced by FirebaseAdminRepository
 *     or RestAdminRepository which validate the admin JWT server-side before
 *     writing to Firestore / your database.
 *
 * Replace with FirebaseAdminRepository in production.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { IAdminRepository, AdminCredentials, AdminSession } from '@/src/domain/repositories/IAdminRepository';
import type { Result } from '@/src/domain/result';
import { ok, fail, fromThrown } from '@/src/domain/result';
import type { UserVerificationLevel } from '@/types/user';

const ADMIN_TOKEN_KEY = 'admin_session_token_v2';
const ADMIN_USER_KEY  = 'admin_session_user_v2';

function uuid4(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

async function hashPassword(password: string, salt?: string): Promise<{ hash: string; salt: string }> {
  const s   = salt ?? uuid4();
  const enc = new TextEncoder();
  const buf = await crypto.subtle.digest('SHA-256', enc.encode(`${s}:${password}`));
  const hex = Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
  return { hash: `${s}:${hex}`, salt: s };
}

async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const [salt] = storedHash.split(':');
  if (!salt) return false;
  const { hash } = await hashPassword(password, salt);
  // Constant-time comparison via HMAC
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode('cmp'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const a   = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(hash)));
  const b   = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(storedHash)));
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

function isTokenExpired(token: string): boolean {
  try {
    const parts = token.split('.');
    if (parts.length < 2) return true;
    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
    return typeof payload.exp === 'number' && Date.now() / 1000 > payload.exp;
  } catch { return true; }
}

export class MockAdminRepository implements IAdminRepository {

  async login(credentials: AdminCredentials): Promise<Result<AdminSession>> {
    try {
      // Superadmin MUST use a real backend — never authenticate client-side
      const normalized = credentials.emailOrUsername.trim().toLowerCase();
      const subAdmins  = await this._readSubAdmins();
      const match      = subAdmins.find(a => a.isActive && a.email === normalized);

      if (match && await verifyPassword(credentials.password, match.passwordHash)) {
        const session: AdminSession = {
          token: `local.${btoa(JSON.stringify({ sub: match.id, role: 'admin', exp: Math.floor(Date.now() / 1000) + 4 * 3600 }))}`,
          user:  { id: match.id, name: match.name, email: match.email, username: match.email, role: 'admin' },
        };
        await AsyncStorage.setItem(ADMIN_TOKEN_KEY, session.token);
        await AsyncStorage.setItem(ADMIN_USER_KEY, JSON.stringify(session.user));
        return ok(session);
      }

      // Superadmin path — must be handled by a real backend
      return fail(
        'UNAUTHORIZED',
        'Superadmin login requires a backend. ' +
        'Implement FirebaseAdminRepository or RestAdminRepository and register it in the DI container.',
      );
    } catch (e) { return fromThrown(e, 'Admin login failed'); }
  }

  async logout(): Promise<Result<void>> {
    try {
      await AsyncStorage.multiRemove([ADMIN_TOKEN_KEY, ADMIN_USER_KEY]);
      return ok(undefined);
    } catch (e) { return fromThrown(e); }
  }

  async getSession(): Promise<Result<AdminSession | null>> {
    try {
      const token    = await AsyncStorage.getItem(ADMIN_TOKEN_KEY);
      const userJson = await AsyncStorage.getItem(ADMIN_USER_KEY);
      if (!token || !userJson) return ok(null);
      if (isTokenExpired(token)) { await this.logout(); return ok(null); }
      return ok({ token, user: JSON.parse(userJson) });
    } catch (e) { return fromThrown(e); }
  }

  // ── User moderation — local only, replace with server calls in production ──

  async approveUser(userId: string): Promise<Result<void>> {
    return this._patchLocalUser(userId, { status: 'active', isBlocked: false });
  }

  async blockUser(userId: string): Promise<Result<void>> {
    return this._patchLocalUser(userId, { status: 'blocked', isBlocked: true });
  }

  async unblockUser(userId: string): Promise<Result<void>> {
    return this._patchLocalUser(userId, { status: 'active', isBlocked: false });
  }

  async setUserVerification(userId: string, level: UserVerificationLevel): Promise<Result<void>> {
    return this._patchLocalUser(userId, { verificationLevel: level, isPremium: level === 'premium' });
  }

  // ── Property moderation — delegates to MockPropertyRepository via storage ──

  async approveProperty(propertyId: string): Promise<Result<void>> {
    return this._patchLocalProperty(propertyId, { status: 'active' });
  }

  async rejectProperty(propertyId: string): Promise<Result<void>> {
    return this._patchLocalProperty(propertyId, { status: 'rejected' });
  }

  async toggleFeatured(propertyId: string, featured: boolean): Promise<Result<void>> {
    return this._patchLocalProperty(propertyId, { isFeatured: featured });
  }

  async removeProperty(propertyId: string): Promise<Result<void>> {
    try {
      const raw  = await AsyncStorage.getItem('user_submitted_properties_v3');
      const list = raw ? JSON.parse(raw) : [];
      await AsyncStorage.setItem('user_submitted_properties_v3', JSON.stringify(list.filter((p: any) => p.id !== propertyId)));
      return ok(undefined);
    } catch (e) { return fromThrown(e); }
  }

  // ── Private helpers ────────────────────────────────────────────────────────

  private async _patchLocalUser(id: string, patch: object): Promise<Result<void>> {
    try {
      const raw = await AsyncStorage.getItem('app_user_v2');
      if (!raw) return fail('NOT_FOUND', 'User session not found');
      const user = JSON.parse(raw);
      if (user.id !== id) return fail('NOT_FOUND', 'User not in local session');
      await AsyncStorage.setItem('app_user_v2', JSON.stringify({ ...user, ...patch }));
      return ok(undefined);
    } catch (e) { return fromThrown(e); }
  }

  private async _patchLocalProperty(id: string, patch: object): Promise<Result<void>> {
    try {
      const raw  = await AsyncStorage.getItem('user_submitted_properties_v3');
      const list = raw ? JSON.parse(raw) : [];
      const idx  = list.findIndex((p: any) => p.id === id);
      if (idx < 0) return fail('NOT_FOUND', `Property ${id} not found`);
      list[idx] = { ...list[idx], ...patch, updatedAt: new Date().toISOString() };
      await AsyncStorage.setItem('user_submitted_properties_v3', JSON.stringify(list));
      return ok(undefined);
    } catch (e) { return fromThrown(e); }
  }

  private async _readSubAdmins(): Promise<any[]> {
    try {
      const raw = await AsyncStorage.getItem('sub_admins_list_v2');
      return raw ? JSON.parse(raw) : [];
    } catch { return []; }
  }
}
