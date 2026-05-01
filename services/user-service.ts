// ─────────────────────────────────────────────────────────────────────────────
// USER SERVICE
// USE_MOCK = true  → AsyncStorage (local)
// USE_MOCK = true  + USE_FIRESTORE = true → Firestore (cloud) + AsyncStorage cache
// USE_MOCK = false → REST API
// ─────────────────────────────────────────────────────────────────────────────

import { API_CONFIG, api, ok, err, clearAuthToken, type ApiResponse } from './api-client';
import { UserStore } from '@/constants/user-store';
import { DbUsers }   from '@/services/firestore/db-users';
import { FIREBASE_READY } from '@/services/firebase';
import type { User, UserRole, UserVerificationLevel } from '@/types/user';

// ── Types ─────────────────────────────────────────────────────────────────────
export interface RegisterInput {
  name:              string;
  phone:             string;
  email:             string;
  role:              UserRole;
  countryCode?:      string;
  countryName?:      string;
  countryFlag?:      string;
  city?:             string;
  timezone?:         string;
  preferredCurrency?: string;
  preferredLanguage?: string;
}

export interface LoginInput {
  phone?:    string;
  email?:    string;
  password?: string;
  otp?:      string;
}

export interface AuthResult {
  user:  User;
  token: string;
}

const _fs = () => API_CONFIG.USE_FIRESTORE && FIREBASE_READY;

// ── Service ───────────────────────────────────────────────────────────────────
export const userService = {

  // ── register ───────────────────────────────────────────────────────────────
  async register(input: RegisterInput): Promise<ApiResponse<User>> {
    try {
      if (API_CONFIG.USE_MOCK) {
        const user = await UserStore.save(input);
        if (_fs()) await DbUsers.save(user);
        return ok(user);
      }
      const res = await api.post<User>('/auth/register', input);
      if (res.data) await UserStore.save(input);
      return res;
    } catch (e: any) {
      return err(e.message ?? 'Registration failed');
    }
  },

  // ── login ──────────────────────────────────────────────────────────────────
  async login(input: LoginInput): Promise<ApiResponse<AuthResult>> {
    try {
      if (API_CONFIG.USE_MOCK) {
        const user = await UserStore.refresh();
        if (user.isBlocked || user.status === 'blocked') {
          return err('Your account has been blocked. Contact support.', 403);
        }
        return ok({ user, token: 'mock_token_' + user.id });
      }
      return await api.post<AuthResult>('/auth/login', input);
    } catch (e: any) {
      return err(e.message ?? 'Login failed');
    }
  },

  // ── verifyOtp ──────────────────────────────────────────────────────────────
  async verifyOtp(phone: string, otp: string): Promise<ApiResponse<AuthResult>> {
    try {
      if (API_CONFIG.USE_MOCK) {
        if (otp === '000000') return err('Invalid OTP', 401);
        const user = await UserStore.refresh();
        if (user.isBlocked) return err('Account blocked', 403);
        return ok({ user, token: 'mock_token_' + user.id });
      }
      return await api.post<AuthResult>('/auth/verify-otp', { phone, otp });
    } catch (e: any) {
      return err(e.message ?? 'OTP verification failed');
    }
  },

  // ── getCurrentUser ─────────────────────────────────────────────────────────
  async getCurrentUser(): Promise<ApiResponse<User>> {
    try {
      if (API_CONFIG.USE_MOCK) {
        const local = await UserStore.refresh();
        // Hydrate from Firestore — picks up cross-device admin changes
        if (_fs() && local.id) {
          const remote = await DbUsers.getById(local.id);
          if (remote) {
            await UserStore._patch(local.id, remote);
            return ok(remote);
          }
        }
        return ok(local);
      }
      return await api.get<User>('/users/me');
    } catch (e: any) {
      return err(e.message ?? 'Failed to load user');
    }
  },

  // ── getUserById ────────────────────────────────────────────────────────────
  async getUserById(id: string): Promise<ApiResponse<User>> {
    try {
      if (API_CONFIG.USE_MOCK) {
        if (_fs()) {
          const remote = await DbUsers.getById(id);
          if (remote) return ok(remote);
        }
        const user = await UserStore.getById(id);
        return user ? ok(user) : err('User not found', 404);
      }
      return await api.get<User>(`/users/${id}`);
    } catch (e: any) {
      return err(e.message ?? 'Failed to load user');
    }
  },

  // ── getAllUsers (admin) ────────────────────────────────────────────────────
  async getAllUsers(): Promise<ApiResponse<User[]>> {
    try {
      if (API_CONFIG.USE_MOCK) {
        if (_fs()) {
          const users = await DbUsers.getAll();
          if (users.length > 0) return ok(users);
        }
        const users = await UserStore.getAllUsers();
        return ok(users);
      }
      return await api.get<User[]>('/admin/users');
    } catch (e: any) {
      return err(e.message ?? 'Failed to load users');
    }
  },

  // ── approveUser (admin) ───────────────────────────────────────────────────
  async approveUser(id: string): Promise<ApiResponse<void>> {
    try {
      if (API_CONFIG.USE_MOCK) {
        await UserStore.approveUser(id);
        if (_fs()) await DbUsers.approve(id);
        return ok(undefined);
      }
      return await api.patch<void>(`/admin/users/${id}/approve`, {});
    } catch (e: any) {
      return err(e.message ?? 'Failed to approve user');
    }
  },

  // ── blockUser (admin) ─────────────────────────────────────────────────────
  async blockUser(id: string): Promise<ApiResponse<void>> {
    try {
      if (API_CONFIG.USE_MOCK) {
        await UserStore.blockUser(id);
        if (_fs()) await DbUsers.block(id);
        return ok(undefined);
      }
      return await api.patch<void>(`/admin/users/${id}/block`, {});
    } catch (e: any) {
      return err(e.message ?? 'Failed to block user');
    }
  },

  // ── unblockUser (admin) ───────────────────────────────────────────────────
  async unblockUser(id: string): Promise<ApiResponse<void>> {
    try {
      if (API_CONFIG.USE_MOCK) {
        await UserStore.unblockUser(id);
        if (_fs()) await DbUsers.approve(id);
        return ok(undefined);
      }
      return await api.patch<void>(`/admin/users/${id}/unblock`, {});
    } catch (e: any) {
      return err(e.message ?? 'Failed to unblock user');
    }
  },

  // ── setVerification (admin) ───────────────────────────────────────────────
  async setVerification(id: string, level: UserVerificationLevel): Promise<ApiResponse<void>> {
    try {
      if (API_CONFIG.USE_MOCK) {
        await UserStore.setVerification(id, level);
        if (_fs()) await DbUsers.setVerification(id, level);
        return ok(undefined);
      }
      return await api.patch<void>(`/admin/users/${id}/verification`, { level });
    } catch (e: any) {
      return err(e.message ?? 'Failed to update verification');
    }
  },

  // ── logout ─────────────────────────────────────────────────────────────────
  async logout(): Promise<void> {
    await UserStore.clear();
    await clearAuthToken();
    if (!API_CONFIG.USE_MOCK) {
      await api.post('/auth/logout', {}).catch(() => {});
    }
  },
};
