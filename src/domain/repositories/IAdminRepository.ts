/**
 * src/domain/repositories/IAdminRepository.ts
 *
 * Admin operations.  Every method that mutates privileged state (approve,
 * block, verify) MUST be backed by a server-side implementation that
 * validates the caller's admin token before writing.
 *
 * The Mock implementation is for local development only and must never be
 * shipped to production without a real backend behind it.
 */

import type { Result } from '@/src/domain/result';
import type { User, UserVerificationLevel } from '@/types/user';

export interface AdminCredentials {
  emailOrUsername: string;
  password:        string;
}

export interface AdminSession {
  token: string;
  user: {
    id:       string;
    name:     string;
    email:    string;
    username: string;
    role:     'superadmin' | 'admin';
  };
}

export interface IAdminRepository {
  /**
   * Authenticate an admin.
   * Production: POST /admin/login → validates on server, returns signed JWT.
   * Mock: local prototype only — never ships to production.
   */
  login(credentials: AdminCredentials): Promise<Result<AdminSession>>;

  /** Invalidate the current admin session. */
  logout(): Promise<Result<void>>;

  /** Read the stored admin session (null if not authenticated or expired). */
  getSession(): Promise<Result<AdminSession | null>>;

  // ── User moderation — all must be server-authorised in production ──────────
  approveUser(userId: string):                                    Promise<Result<void>>;
  blockUser(userId: string):                                      Promise<Result<void>>;
  unblockUser(userId: string):                                    Promise<Result<void>>;
  setUserVerification(userId: string, level: UserVerificationLevel): Promise<Result<void>>;

  // ── Property moderation ────────────────────────────────────────────────────
  approveProperty(propertyId: string):                            Promise<Result<void>>;
  rejectProperty(propertyId: string):                             Promise<Result<void>>;
  toggleFeatured(propertyId: string, featured: boolean):          Promise<Result<void>>;
  removeProperty(propertyId: string):                             Promise<Result<void>>;
}
