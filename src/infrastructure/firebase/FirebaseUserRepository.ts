/**
 * src/infrastructure/firebase/FirebaseUserRepository.ts
 *
 * Production user repository backed by Firestore.
 * AsyncStorage is used ONLY as an offline read-cache — it is never the
 * source of truth.  All writes go to Firestore first.
 */

import {
  doc, getDoc, setDoc, updateDoc,
  collection, getDocs, serverTimestamp,
} from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { IUserRepository, CreateUserInput } from '@/src/domain/repositories/IUserRepository';
import type { Result } from '@/src/domain/result';
import { ok, fail, fromThrown } from '@/src/domain/result';
import type { User, UserRole } from '@/types/user';

const COL         = 'users';
const SESSION_KEY = 'app_user_v2';
const cacheKey    = (id: string) => `fs_user_cache_${id}`;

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

export class FirebaseUserRepository implements IUserRepository {
  constructor(private readonly db: import('firebase/firestore').Firestore) {}

  async save(input: CreateUserInput): Promise<Result<User>> {
    try {
      const existing = await this._readCache(SESSION_KEY);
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
      // Write to Firestore first, then update local cache
      await setDoc(doc(this.db, COL, user.id), { ...user, _updatedAt: serverTimestamp() });
      await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(user));
      await AsyncStorage.setItem(cacheKey(user.id), JSON.stringify(user));
      return ok(user);
    } catch (e) { return fromThrown(e, 'Failed to save user'); }
  }

  async getSession(): Promise<Result<User>> {
    try {
      const cached = await this._readCache(SESSION_KEY);
      if (!cached?.id) return ok(defaultUser());
      // Hydrate from Firestore to pick up cross-device admin changes
      const remote = await this._fetchFromFirestore(cached.id);
      if (remote) {
        await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(remote));
        return ok(remote);
      }
      return ok(cached);
    } catch (e) { return fromThrown(e, 'Failed to read session'); }
  }

  async getById(id: string): Promise<Result<User>> {
    try {
      const remote = await this._fetchFromFirestore(id);
      if (remote) return ok(remote);
      const cached = await this._readCache(cacheKey(id));
      if (cached) return ok(cached);
      return fail('NOT_FOUND', `User ${id} not found`);
    } catch (e) { return fromThrown(e); }
  }

  async getAll(): Promise<Result<User[]>> {
    try {
      const snap  = await getDocs(collection(this.db, COL));
      const users = snap.docs.map(d => d.data() as User);
      return ok(users);
    } catch (e) { return fromThrown(e, 'Failed to fetch users'); }
  }

  async patch(id: string, patch: Partial<User>): Promise<Result<void>> {
    try {
      await updateDoc(doc(this.db, COL, id), { ...patch, _updatedAt: serverTimestamp() });
      // Update local caches
      const cached = await this._readCache(cacheKey(id));
      if (cached) await AsyncStorage.setItem(cacheKey(id), JSON.stringify({ ...cached, ...patch }));
      const session = await this._readCache(SESSION_KEY);
      if (session?.id === id) await AsyncStorage.setItem(SESSION_KEY, JSON.stringify({ ...session, ...patch }));
      return ok(undefined);
    } catch (e) { return fromThrown(e, 'Failed to patch user'); }
  }

  async clearSession(): Promise<Result<void>> {
    try {
      await AsyncStorage.removeItem(SESSION_KEY);
      return ok(undefined);
    } catch (e) { return fromThrown(e); }
  }

  private async _fetchFromFirestore(id: string): Promise<User | null> {
    try {
      const snap = await getDoc(doc(this.db, COL, id));
      if (!snap.exists()) return null;
      const user = snap.data() as User;
      await AsyncStorage.setItem(cacheKey(id), JSON.stringify(user));
      return user;
    } catch { return null; }
  }

  private async _readCache(key: string): Promise<User | null> {
    try {
      const raw = await AsyncStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  }
}
