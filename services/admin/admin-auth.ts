import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { SecurityLogStore } from '@/constants/security-log-store';

const ADMIN_KEY      = 'admin_session_token';
const ADMIN_USER_KEY = 'admin_session_user';
const SUB_ADMINS_KEY = 'sub_admins_list_v2'; // v2: hashed passwords, no plaintext

// ─── Read secrets from app.config.js `extra` field ───────────────────────────
const _extra = (Constants.expoConfig ?? (Constants as any).manifest)?.extra ?? {};
const JWT_SECRET: string = (_extra.adminJwtSecret as string) || 'change_me_in_env';

// ─── Types ────────────────────────────────────────────────────────────────────
export type AdminRole = 'superadmin' | 'admin';

export type SubAdminPermission =
  | 'users' | 'properties' | 'agents'
  | 'deals' | 'reports'    | 'messages' | 'settings';

export interface SubAdmin {
  id:           string;
  name:         string;
  email:        string;
  passwordHash: string;   // SHA-256 hex — never plaintext
  role:         'admin';
  permissions:  SubAdminPermission[];
  isActive:     boolean;
  createdAt:    string;
  lastLogin?:   string;
}

export type AdminUser = {
  id: 'admin-001';
  name: string;
  email: string;
  username: string;
  role: AdminRole;
};

// ─── Credentials (superadmin — from .env, never stored) ──────────────────────
const ADMIN_CREDENTIALS = {
  email:    (_extra.adminEmail    as string) ?? '',
  username: (_extra.adminUsername as string) ?? '',
  password: (_extra.adminPassword as string) ?? '',
};

const ADMIN_PROFILE: AdminUser = {
  id:       'admin-001',
  name:     'PropDeal Admin',
  email:    ADMIN_CREDENTIALS.email,
  username: ADMIN_CREDENTIALS.username,
  role:     'superadmin',
};

// ─── UUID v4 ──────────────────────────────────────────────────────────────────
function uuid4(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

// ─── Web Crypto helpers ───────────────────────────────────────────────────────
// React Native (Hermes ≥ 0.71, JSC) exposes the Web Crypto API via
// `globalThis.crypto.subtle`. This gives us real HMAC-SHA256 and SHA-256
// without any native module or third-party library.

async function _importHmacKey(secret: string): Promise<CryptoKey> {
  const enc = new TextEncoder();
  return crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify'],
  );
}

function _base64UrlEncode(buf: ArrayBuffer): string {
  const bytes  = new Uint8Array(buf);
  let binary   = '';
  bytes.forEach(b => { binary += String.fromCharCode(b); });
  return btoa(binary).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function _base64UrlDecode(str: string): string {
  const padded = str.padEnd(str.length + ((4 - (str.length % 4)) % 4), '=');
  return atob(padded.replace(/-/g, '+').replace(/_/g, '/'));
}

// ─── Real HMAC-SHA256 JWT ─────────────────────────────────────────────────────

async function createJwt(payload: Record<string, unknown>): Promise<string> {
  const enc    = new TextEncoder();
  const header = _base64UrlEncode(enc.encode(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).buffer as ArrayBuffer);
  const body   = _base64UrlEncode(enc.encode(JSON.stringify(payload)).buffer as ArrayBuffer);
  const key    = await _importHmacKey(JWT_SECRET);
  const sigBuf = await crypto.subtle.sign('HMAC', key, enc.encode(`${header}.${body}`));
  const sig    = _base64UrlEncode(sigBuf);
  return `${header}.${body}.${sig}`;
}

async function verifyJwt(token: string): Promise<Record<string, unknown> | null> {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  try {
    const enc    = new TextEncoder();
    const key    = await _importHmacKey(JWT_SECRET);
    const sigBuf = Uint8Array.from(atob(sig.padEnd(sig.length + ((4 - (sig.length % 4)) % 4), '=').replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
    const valid  = await crypto.subtle.verify('HMAC', key, sigBuf, enc.encode(`${header}.${body}`));
    if (!valid) return null;
    const data = JSON.parse(_base64UrlDecode(body)) as Record<string, unknown>;
    if (typeof data.exp === 'number' && Date.now() > data.exp) return null;
    return data;
  } catch { return null; }
}

// ─── SHA-256 password hashing ─────────────────────────────────────────────────
// Passwords are NEVER stored in plaintext. We hash with SHA-256 + a
// per-password salt. For a production backend, use bcrypt/argon2 server-side.
// This is the strongest option available without a native module on-device.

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
  // Constant-time comparison via HMAC verify to prevent timing attacks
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

// ─── Superadmin credential check ─────────────────────────────────────────────
// Superadmin password lives only in .env — never in AsyncStorage.
async function _checkSuperAdminPassword(password: string): Promise<boolean> {
  const expected = ADMIN_CREDENTIALS.password;
  if (!expected) return false;
  // Constant-time comparison via HMAC
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode('cmp'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
  const a   = await crypto.subtle.sign('HMAC', key, enc.encode(password));
  const b   = await crypto.subtle.sign('HMAC', key, enc.encode(expected));
  const av  = new Uint8Array(a);
  const bv  = new Uint8Array(b);
  if (av.length !== bv.length) return false;
  let diff = 0;
  for (let i = 0; i < av.length; i++) diff |= av[i] ^ bv[i];
  return diff === 0;
}

// ─── Super Admin Auth ─────────────────────────────────────────────────────────
export async function loginAdmin({ emailOrUsername, password }: {
  emailOrUsername: string; password: string;
}) {
  const normalized    = emailOrUsername.trim().toLowerCase();
  const validEmail    = normalized === ADMIN_CREDENTIALS.email.toLowerCase();
  const validUsername = normalized === ADMIN_CREDENTIALS.username.toLowerCase();

  if ((validEmail || validUsername) && await _checkSuperAdminPassword(password)) {
    const payload = {
      sub:  ADMIN_PROFILE.id,
      name: ADMIN_PROFILE.name,
      role: ADMIN_PROFILE.role,
      iat:  Math.floor(Date.now() / 1000),
      exp:  Math.floor(Date.now() / 1000) + 4 * 60 * 60, // 4 hours
    };
    const token = await createJwt(payload);
    await AsyncStorage.setItem(ADMIN_KEY, token);
    await AsyncStorage.setItem(ADMIN_USER_KEY, JSON.stringify(ADMIN_PROFILE));
    await SecurityLogStore.log('admin_login_success', emailOrUsername.trim(), 'Admin login succeeded');
    return { token, user: ADMIN_PROFILE };
  }

  // Sub-admin login
  const subAdmins = await SubAdminStore.getAll();
  const match = subAdmins.find(a => a.isActive && a.email === normalized);
  if (match && await verifyPassword(password, match.passwordHash)) {
    const subUser: AdminUser = {
      id:       'admin-001',
      name:     match.name,
      email:    match.email,
      username: match.email,
      role:     'admin',
    };
    const payload = {
      sub:  match.id,
      name: match.name,
      role: 'admin',
      iat:  Math.floor(Date.now() / 1000),
      exp:  Math.floor(Date.now() / 1000) + 4 * 60 * 60,
    };
    const token = await createJwt(payload);
    await AsyncStorage.setItem(ADMIN_KEY, token);
    await AsyncStorage.setItem(ADMIN_USER_KEY, JSON.stringify(subUser));
    await SubAdminStore._patchLastLogin(match.id);
    await SecurityLogStore.log('admin_login_success', match.email, 'Sub-admin login succeeded');
    return { token, user: subUser };
  }

  await SecurityLogStore.log('admin_login_failure', emailOrUsername.trim(), 'Invalid admin credentials');
  throw new Error('Invalid credentials. Check email and password.');
}

export async function logoutAdmin() {
  await AsyncStorage.multiRemove([ADMIN_KEY, ADMIN_USER_KEY]);
}

export async function getAdminSession() {
  const token    = await AsyncStorage.getItem(ADMIN_KEY);
  const userJson = await AsyncStorage.getItem(ADMIN_USER_KEY);
  if (!token || !userJson) return null;
  const payload = await verifyJwt(token);
  if (!payload) { await logoutAdmin(); return null; }
  return { token, user: JSON.parse(userJson) as AdminUser };
}

export async function isAdminAuthenticated() {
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
      passwordHash: hash,       // hashed — plaintext is never stored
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
