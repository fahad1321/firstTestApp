/**
 * src/application/services/AdminApplicationService.ts
 *
 * Admin business logic.  Depends ONLY on IAdminRepository.
 *
 * The concrete repository injected here determines whether operations are
 * local (MockAdminRepository — dev only) or server-authorised
 * (FirebaseAdminRepository / RestAdminRepository — production).
 *
 * UI screens must NEVER call AsyncStorage, Firestore, or fetch() directly
 * for admin operations — they must go through this service.
 */

import type { IAdminRepository, AdminCredentials, AdminSession } from '@/src/domain/repositories/IAdminRepository';
import type { Result } from '@/src/domain/result';
import { fail } from '@/src/domain/result';
import type { UserVerificationLevel } from '@/types/user';

export class AdminApplicationService {
  constructor(private readonly admin: IAdminRepository) {}

  async login(credentials: AdminCredentials): Promise<Result<AdminSession>> {
    if (!credentials.emailOrUsername.trim()) return fail('VALIDATION', 'Email or username is required');
    if (!credentials.password.trim())        return fail('VALIDATION', 'Password is required');
    return this.admin.login(credentials);
  }

  async logout(): Promise<Result<void>> {
    return this.admin.logout();
  }

  async getSession(): Promise<Result<AdminSession | null>> {
    return this.admin.getSession();
  }

  async isAuthenticated(): Promise<boolean> {
    const result = await this.admin.getSession();
    return result.ok && result.value !== null;
  }

  // ── User moderation ────────────────────────────────────────────────────────

  async approveUser(userId: string): Promise<Result<void>> {
    if (!userId) return fail('VALIDATION', 'User ID is required');
    return this.admin.approveUser(userId);
  }

  async blockUser(userId: string): Promise<Result<void>> {
    if (!userId) return fail('VALIDATION', 'User ID is required');
    return this.admin.blockUser(userId);
  }

  async unblockUser(userId: string): Promise<Result<void>> {
    if (!userId) return fail('VALIDATION', 'User ID is required');
    return this.admin.unblockUser(userId);
  }

  async setUserVerification(userId: string, level: UserVerificationLevel): Promise<Result<void>> {
    if (!userId) return fail('VALIDATION', 'User ID is required');
    return this.admin.setUserVerification(userId, level);
  }

  // ── Property moderation ────────────────────────────────────────────────────

  async approveProperty(propertyId: string): Promise<Result<void>> {
    if (!propertyId) return fail('VALIDATION', 'Property ID is required');
    return this.admin.approveProperty(propertyId);
  }

  async rejectProperty(propertyId: string): Promise<Result<void>> {
    if (!propertyId) return fail('VALIDATION', 'Property ID is required');
    return this.admin.rejectProperty(propertyId);
  }

  async toggleFeatured(propertyId: string, featured: boolean): Promise<Result<void>> {
    if (!propertyId) return fail('VALIDATION', 'Property ID is required');
    return this.admin.toggleFeatured(propertyId, featured);
  }

  async removeProperty(propertyId: string): Promise<Result<void>> {
    if (!propertyId) return fail('VALIDATION', 'Property ID is required');
    return this.admin.removeProperty(propertyId);
  }
}
