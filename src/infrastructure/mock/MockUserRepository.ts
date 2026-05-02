/**
 * src/infrastructure/mock/MockUserRepository.ts
 *
 * AsyncStorage-backed user repository for local development / prototype.
 * This is the ONLY place in the new architecture that touches AsyncStorage
 * for user data.  All business logic lives in the application service layer.
 *
 * DO NOT use in production — replace with FirebaseUserRepository or
 * RestUserRepository via the DI container.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { IUserRepository, CreateUserInput } from '@/src/domain/repositories/IUserRepository';
import type { Result } from '@/src/domain/result';
import { ok, fail, fromThrown } from '@/src/domain/result';
import type { User, UserRole } from '@/types/user';

const SESSION_KEY = 'app_user_v2';

function uuid4(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

function defaultUser(): User {
  return {
    id: '', name: 'User', phone: '', email: '',
    role: 'Buyer' as UserRole, status: 'active',
    verificationLevel: 'basic', isBlocked: false, isPremium: false,
    countryCode: 'US', countryName: 'United States', countryFlag: '🇺🇸',
    city: '', timezone: 'UTC', preferredCurrency: 'USD',
    preferredLanguage: 'en', createdAt: '',
  };
}

export class MockUserRepository implements IUserRepository {

  async save(input: CreateUserInput): Promise<Result<User>> {
    try {
      const existing = await this._readSession();
      const user: User = {
        id:                existing?.id || uuid4(),
        name:              input.name.trim(),
        phone:             input.phone.trim(),
        email:             input.email.trim(),
        role:              input.role,
        status:            existing?.status ?? 'pending',
        verificationLevel: existing?.verificationLevel ?? 'basic',
        isBlocked:         existing?.isBlocked ?? false,
        isPremium:         existing?.isPremium  ?? false,
        countryCode:       input.countryCode       ?? 'US',
        countryName:       input.countryName       ?? 'United States',
        countryFlag:       input.countryFlag       ?? '🇺🇸',
        city:              input.city              ?? '',
        timezone:          input.timezone          ?? 'UTC',
        preferredCurrency: input.preferredCurrency ?? 'USD',
        preferredLanguage: input.preferredLanguage ?? 'en',
        createdAt:         existing?.createdAt || new Date().toISOString(),
      };
      await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(user));
      return ok(user);
    } catch (e) {
      return fromThrown(e, 'Failed to save user');
    }
  }

  async getSession(): Promise<Result<User>> {
    try {
      const user = await this._readSession();
      return ok(user ?? defaultUser());
    } catch (e) {
      return fromThrown(e, 'Failed to read session');
    }
  }

  async getById(id: string): Promise<Result<User>> {
    try {
      const session = await this._readSession();
      if (session?.id === id) return ok(session);
      return fail('NOT_FOUND', `User ${id} not found in local session`);
    } catch (e) {
      return fromThrown(e);
    }
  }

  async getAll(): Promise<Result<User[]>> {
    try {
      const session = await this._readSession();
      return ok(session?.id ? [session] : []);
    } catch (e) {
      return fromThrown(e);
    }
  }

  async patch(id: string, patch: Partial<User>): Promise<Result<void>> {
    try {
      const session = await this._readSession();
      if (!session || session.id !== id) {
        return fail('NOT_FOUND', 'Cannot patch: user not in local session');
      }
      await AsyncStorage.setItem(SESSION_KEY, JSON.stringify({ ...session, ...patch }));
      return ok(undefined);
    } catch (e) {
      return fromThrown(e, 'Failed to patch user');
    }
  }

  async clearSession(): Promise<Result<void>> {
    try {
      await AsyncStorage.removeItem(SESSION_KEY);
      return ok(undefined);
    } catch (e) {
      return fromThrown(e, 'Failed to clear session');
    }
  }

  private async _readSession(): Promise<User | null> {
    const raw = await AsyncStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    try { return JSON.parse(raw) as User; } catch { return null; }
  }
}
