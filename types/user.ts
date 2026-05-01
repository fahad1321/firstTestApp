import type { GlobalLocation } from '@/constants/global/types';

export type UserRole              = 'Buyer' | 'Owner' | 'Agent';
export type UserStatus            = 'pending' | 'active' | 'blocked';
export type UserVerificationLevel = 'basic' | 'advanced' | 'premium';

export interface User {
  id:                string;
  name:              string;
  phone:             string;        // E.164 format e.g. '+923001234567'
  email:             string;
  role:              UserRole;
  status:            UserStatus;
  verificationLevel: UserVerificationLevel;
  isBlocked:         boolean;
  isPremium:         boolean;

  // Location / global fields
  countryCode:       string;        // ISO 3166-1 alpha-2 e.g. 'PK', 'AE', 'US'
  countryName:       string;
  countryFlag:       string;
  city:              string;
  timezone:          string;        // IANA e.g. 'Asia/Karachi'
  preferredCurrency: string;        // ISO 4217 e.g. 'PKR', 'USD', 'AED'
  preferredLanguage: string;        // BCP 47 e.g. 'en', 'ar', 'ur'
  location?:         GlobalLocation;

  // Profile (optional — populated for agents/public profiles)
  avatar?:           string;
  bio?:              string;

  // Stats (optional — populated for agents)
  listingsCount?:    number;
  savedCount?:       number;
  dealsCount?:       number;

  createdAt:         string;
}
