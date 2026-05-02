/**
 * src/domain/repositories/IUserRepository.ts
 *
 * The application layer depends ONLY on this interface.
 * Concrete implementations (Firebase, Mock, REST) live in src/infrastructure/.
 */

import type { Result } from '@/src/domain/result';
import type { User, UserRole, UserVerificationLevel } from '@/types/user';

export interface CreateUserInput {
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
}

export interface IUserRepository {
  save(input: CreateUserInput):              Promise<Result<User>>;
  getSession():                              Promise<Result<User>>;
  getById(id: string):                       Promise<Result<User>>;
  getAll():                                  Promise<Result<User[]>>;
  patch(id: string, patch: Partial<User>):   Promise<Result<void>>;
  clearSession():                            Promise<Result<void>>;
}
