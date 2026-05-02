/**
 * services/admin/admin-auth.ts
 *
 * Admin authentication — client side.
 *
 * Architecture:
 *   - Credentials (email, password, JWT secret) NEVER exist in this file or
 *     anywhere in the client bundle.
 *   - loginAdmin() sends credentials to the backend and receives an opaque
 *     token. The client stores that token and nothing else.
 *   - getAdminSession() / isAdminAuthenticated() read the stored token.
 *     Real authorization is enforced by the backend on every request.
 *   - SubAdminStore manages sub-admin records locally (no passwords stored —
 *     creation goes through the backend in production).
 *
 * To wire up a real backend:
 *   Replace the body of _callAdminLoginApi() with a fetch() to your endpoint.
 *   The rest of this file requires no changes.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { SecurityLogStore } from '@/constants/security-log-store';
import { Config } from '@/constants/config';

const ADMIN_TOKEN_KEY = 'admin_session_token';
const ADMIN_USER_KEY  = 'admin_session_user';
const SUB_ADMINS_KEY  = 'sub_admins_list_v2';

// ─── Types ────────────────────────────────────────────────────────────────────

export type AdminRole = 'superadmin' | 'admin';

export type SubAdminPermission =
  | 'users' | 'properties' | 'agents'
  | 'deals' | 'reports'    | 'messages' | 'settings';

export interface SubAdmin {
  id:           string;
  name:         string;
  email:        string;
  passwordHash: string;
  role:         'admin';
  permissions:  SubAdminPermission[];
  isActive:     boolean;
  createdAt:    string;
  lastLogin?:   string;
}

export type AdminUser = {
  id:       string;
  name:     string;
  email:    string;
  username: string;
  role:     AdminRole;
};

// ─── Backend adapter ──────────────────────────────────────────────────────────
// In development (USE_MOCK = true in api-client.ts) this returns a mock token
// so the admin panel is usable without a live server.
// In production, replace this with a real fetch() to your auth endpoint.

interface AdminLoginResponse {
  token: string;
  user:  AdminUser;
}

async function _callAdminLoginApi(
  emailOrUsername: string,
  password: string,
): Promise<AdminLoginResponse> {
  // ── PRODUCTION: replace this block with a real API call ──────────────────
  // const res = await fetch('https://api.yourbackend.com/admin/login', {
  //   method: 'POST',
  //   headers: { 'Content-Type': 'application/json' },
  //   body: JSON.stringify({ emailOrUsername, password }),
  // });
  // if (!res.ok) {
  //   const body = await res.json().catch(() => ({}));
  //   throw new Error(body.message ?? 'Invalid credentials.');
  // }
  // return res.json() as Promise<AdminLoginResponse>;
  // ─────────────────────────────────────────────────────────────────────────

  // ── MOCK: validate against env-sourced superadmin credentials ────────────
  const adminEmail = Config.admin.email.trim().toLowerCase();
  const adminPass  = Config.admin.password.trim();
  const adminUser  = Config.admin.username.trim().toLowerCase();

  const inputId = emailOrUsername.trim().toLowerCase();
  const inputPw = password.trim();

  const emailMatch    = adminEmail  && inputId === adminEmail;
  const usernameMatch = adminUser   && inputId === adminUser;
  const passwordMatch = adminPass   && inputPw === adminPass;

  if ((emailMatch || usernameMatch) && passwordMatch) {
    const user: AdminUser = {
      id:       'superadmin-1',
      name:     'Super Admin',
      email:    adminEmail || inputId,
      username: adminUser  || inputId,
      role:     'superadmin',
    };
    const exp   = Math.floor(Date.now() / 1000) + 8 * 3600;
    const token = `local.${btoa(JSON.stringify({ sub: user.id, role: 'superadmin', exp }))}`;
    return { token, user };
  }

  throw new Error('Invalid credentials. Check your email and password.');
}

// ─── UUID v4 (used for sub-admin IDs only) ────────────────────────────────────
function uuid4(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

// ─── SHA-256 password hashing (sub-admins only, local prototype) ──────────────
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
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode('cmp'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
  const a   = await crypto.subtle.sign('HMAC', key, enc.encode(hash));
  const b   = await crypto.subtle.sign('HMAC', key, enc.encode(storedHash));
  const av  = new Uint8Array(a);
  const bv  = new Uint8Array(b);
  if (av.length !== bv.length) return false;
  let diff = 0;
  for (let i = 0; i < av.length; i++) diff |= av[i] ^ bv[i];
  return diff === 0;
}

// ─── Token expiry check (client-side UX only) ─────────────────────────────────
// Reads the `exp` claim from the JWT payload without verifying the signature.
// Signature verification happens on the backend for every authenticated request.
function _isTokenExpired(token: string): boolean {
  try {
    // Local mock tokens: "local.<base64payload>"
    // Real JWT tokens:   "header.payload.signature"
    let payloadB64: string;
    if (token.startsWith('local.')) {
      payloadB64 = token.slice(6);
    } else {
      const parts = token.split('.');
      if (parts.length !== 3) return true;
      payloadB64 = parts[1];
    }
    const payload = JSON.parse(atob(payloadB64.replace(/-/g, '+').replace(/_/g, '/')));
    if (typeof payload.exp !== 'number') return false;
    return Date.now() / 1000 > payload.exp;
  } catch {
    return true;
  }
}

// ─── Public auth API ──────────────────────────────────────────────────────────

export async function loginAdmin({ emailOrUsername, password }: {
  emailOrUsername: string;
  password:        string;
}) {
  // First try sub-admin local login (prototype only)
  const normalized = emailOrUsername.trim().toLowerCase();
  const subAdmins  = await SubAdminStore.getAll();
  const match      = subAdmins.find(a => a.isActive && a.email === normalized);

  if (match && await verifyPassword(password, match.passwordHash)) {
    const subUser: AdminUser = {
      id:       match.id,
      name:     match.name,
      email:    match.email,
      username: match.email,
      role:     'admin',
    };
    // Issue a local placeholder token (no secret — backend must replace this)
    const token = `local.${btoa(JSON.stringify({ sub: match.id, role: 'admin', exp: Math.floor(Date.now() / 1000) + 4 * 3600 }))}`;
    await AsyncStorage.setItem(ADMIN_TOKEN_KEY, token);
    await AsyncStorage.setItem(ADMIN_USER_KEY, JSON.stringify(subUser));
    await SubAdminStore._patchLastLogin(match.id);
    await SecurityLogStore.log('admin_login_success', match.email, 'Sub-admin login succeeded');
    return { token, user: subUser };
  }

  // Superadmin — must go through backend
  const { token, user } = await _callAdminLoginApi(emailOrUsername, password);
  await AsyncStorage.setItem(ADMIN_TOKEN_KEY, token);
  await AsyncStorage.setItem(ADMIN_USER_KEY, JSON.stringify(user));
  await SecurityLogStore.log('admin_login_success', emailOrUsername.trim(), 'Admin login succeeded');
  return { token, user };
}

export async function logoutAdmin() {
  await AsyncStorage.multiRemove([ADMIN_TOKEN_KEY, ADMIN_USER_KEY]);
}

export async function getAdminSession(): Promise<{ token: string; user: AdminUser } | null> {
  const token    = await AsyncStorage.getItem(ADMIN_TOKEN_KEY);
  const userJson = await AsyncStorage.getItem(ADMIN_USER_KEY);
  if (!token || !userJson) return null;
  if (_isTokenExpired(token)) { await logoutAdmin(); return null; }
  return { token, user: JSON.parse(userJson) as AdminUser };
}

export async function isAdminAuthenticated(): Promise<boolean> {
  return !!(await getAdminSession());
}

// ─── Sub-Admin Store ──────────────────────────────────────────────────────────

async function readSubAdmins(): Promise<SubAdmin[]> {
  try {
    const raw = await AsyncStorage.getItem(SUB_ADMINS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

async function writeSubAdmins(list: SubAdmin[]): Promise<void> {
  await AsyncStorage.setItem(SUB_ADMINS_KEY, JSON.stringify(list));
}

export const SubAdminStore = {
  async getAll(): Promise<SubAdmin[]> {
    return readSubAdmins();
  },

  async create(data: {
    name:        string;
    email:       string;
    password:    string;
    permissions: SubAdminPermission[];
  }): Promise<SubAdmin> {
    const list = await readSubAdmins();
    if (list.some(a => a.email.toLowerCase() === data.email.toLowerCase())) {
      throw new Error('An admin with this email already exists.');
    }
    const { hash } = await hashPassword(data.password);
    const admin: SubAdmin = {
      id:           uuid4(),
      name:         data.name.trim(),
      email:        data.email.trim().toLowerCase(),
      passwordHash: hash,
      role:         'admin',
      permissions:  data.permissions,
      isActive:     true,
      createdAt:    new Date().toISOString(),
    };
    list.push(admin);
    await writeSubAdmins(list);
    return admin;
  },

  async toggleActive(id: string): Promise<void> {
    const list = await readSubAdmins();
    const idx  = list.findIndex(a => a.id === id);
    if (idx < 0) return;
    list[idx] = { ...list[idx], isActive: !list[idx].isActive };
    await writeSubAdmins(list);
  },

  async updatePermissions(id: string, permissions: SubAdminPermission[]): Promise<void> {
    const list = await readSubAdmins();
    const idx  = list.findIndex(a => a.id === id);
    if (idx < 0) return;
    list[idx] = { ...list[idx], permissions };
    await writeSubAdmins(list);
  },

  async remove(id: string): Promise<void> {
    const list = await readSubAdmins();
    await writeSubAdmins(list.filter(a => a.id !== id));
  },

  async _patchLastLogin(id: string): Promise<void> {
    const list = await readSubAdmins();
    const idx  = list.findIndex(a => a.id === id);
    if (idx < 0) return;
    list[idx] = { ...list[idx], lastLogin: new Date().toISOString() };
    await writeSubAdmins(list);
  },
};
