/**
 * src/application/services/UserApplicationService.ts
 *
 * All user business logic lives here.
 * This class depends ONLY on IUserRepository — it has zero knowledge of
 * AsyncStorage, Firestore, or HTTP.  The concrete implementation is injected
 * by the DI container at startup.
 */

import type { IUserRepository, CreateUserInput } from '@/src/domain/repositories/IUserRepository';
import type { Result } from '@/src/domain/result';
import { ok, fail } from '@/src/domain/result';
import type { User, UserVerificationLevel } from '@/types/user';

export class UserApplicationService {
  constructor(private readonly users: IUserRepository) {}

  async register(input: CreateUserInput): Promise<Result<User>> {
    if (!input.name.trim())  return fail('VALIDATION', 'Name is required');
    if (!input.phone.trim()) return fail('VALIDATION', 'Phone is required');
    return this.users.save(input);
  }

  async getCurrentUser(): Promise<Result<User>> {
    return this.users.getSession();
  }

  async getUserById(id: string): Promise<Result<User>> {
    if (!id) return fail('VALIDATION', 'User ID is required');
    return this.users.getById(id);
  }

  async getAllUsers(): Promise<Result<User[]>> {
    return this.users.getAll();
  }

  async updateProfile(id: string, patch: Partial<Pick<User, 'name' | 'city' | 'preferredCurrency' | 'preferredLanguage' | 'avatar' | 'bio'>>): Promise<Result<void>> {
    if (!id) return fail('VALIDATION', 'User ID is required');
    return this.users.patch(id, patch);
  }

  async setVerification(id: string, level: UserVerificationLevel): Promise<Result<void>> {
    return this.users.patch(id, { verificationLevel: level, isPremium: level === 'premium' });
  }

  async setPremium(id: string, isPremium: boolean): Promise<Result<void>> {
    return this.users.patch(id, { isPremium });
  }

  async logout(): Promise<Result<void>> {
    return this.users.clearSession();
  }

  async isBlocked(): Promise<boolean> {
    const result = await this.users.getSession();
    if (!result.ok) return false;
    return result.value.isBlocked || result.value.status === 'blocked';
  }
}
