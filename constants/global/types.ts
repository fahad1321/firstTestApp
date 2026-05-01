// ─────────────────────────────────────────────────────────────────────────────
// GLOBAL TYPES — PropDeal International
// All data structures designed for worldwide scalability
// ─────────────────────────────────────────────────────────────────────────────

import type { User } from '@/types/user';

// ── Location ──────────────────────────────────────────────────────────────────
export interface GlobalLocation {
  countryCode:  string;   // ISO 3166-1 alpha-2  e.g. 'PK', 'AE', 'US', 'GB'
  countryName:  string;   // e.g. 'Pakistan', 'United Arab Emirates'
  flag:         string;   // emoji flag  e.g. '🇵🇰', '🇦🇪'
  city:         string;   // e.g. 'Lahore', 'Dubai', 'London'
  state:        string;   // state / province / emirate
  area:         string;   // neighbourhood / district
  address:      string;   // full street address
  postalCode:   string;
  timezone:     string;   // IANA e.g. 'Asia/Karachi', 'Asia/Dubai'
  coordinates?: { lat: number; lng: number };
}

// ── Currency ──────────────────────────────────────────────────────────────────
export interface Currency {
  code:     string;   // ISO 4217  e.g. 'PKR', 'USD', 'AED', 'EUR', 'GBP'
  symbol:   string;   // e.g. '₨', '$', 'د.إ', '€', '£'
  name:     string;   // e.g. 'Pakistani Rupee'
  locale:   string;   // e.g. 'ur-PK', 'en-US', 'ar-AE'
  rateToUSD: number;  // conversion rate — 1 USD = X of this currency
}

export interface PriceInfo {
  amount:       number;
  currency:     string;   // currency code
  displayPrice: string;   // formatted e.g. 'PKR 3.5 Cr', '$450,000', 'AED 1.2M'
  priceUSD:     number;   // normalized for global search/sort
  priceNote?:   string;   // 'Negotiable', 'Pre-launch', etc.
  isMonthly?:   boolean;  // true for rentals
}

// ── Property Listing ──────────────────────────────────────────────────────────
export type PropertyCategory = 'buy' | 'rent' | 'commercial' | 'plots' | 'new';
export type PropertyBadge    = 'verified' | 'urgent' | 'new' | 'hot' | 'rent' | 'sale' | 'reduced';
export type PropertyStatus   = 'active' | 'pending' | 'rejected' | 'sold' | 'rented';

export interface GlobalProperty {
  id:           string;
  title:        string;
  description?: string;
  category:     PropertyCategory;
  status:       PropertyStatus;
  badge?:       PropertyBadge;
  isFeatured:   boolean;
  isVerified:   boolean;
  isUrgent:     boolean;

  // Location — fully structured
  location:     GlobalLocation;

  // Pricing — multi-currency
  price:        PriceInfo;

  // Property details
  beds:         number;
  baths:        number;
  sqft:         number;
  floors?:      number;
  parking?:     number;
  yearBuilt?:   number;
  furnishing?:  'furnished' | 'semi-furnished' | 'unfurnished';

  // Media
  images:       string[];
  image:        string;   // primary image (backward compat)

  // Ownership
  ownerId:      string;
  agentId?:     string;

  // Meta
  views:        number;
  saves:        number;
  createdAt:    string;
  updatedAt:    string;

  // Trust score (0–100)
  trustScore:   number;
}

// ── User ──────────────────────────────────────────────────────────────────────
export type { User as GlobalUser, UserRole, UserStatus, UserVerificationLevel } from '@/types/user';

// ── Agent ─────────────────────────────────────────────────────────────────────
export interface GlobalAgent extends User {
  role:              'Agent';
  agencyName?:       string;
  licenseNumber?:    string;
  specialities:      PropertyCategory[];
  languages:         string[];   // languages spoken

  // Performance
  rating:            number;     // 0–5
  reviewCount:       number;
  dealsClosedTotal:  number;
  responseTime:      string;     // e.g. '< 1 hr'
  revenueTotal:      PriceInfo;

  // Trust
  trustScore:        number;     // 0–100
  isPremiumAgent:    boolean;
  isTopAgent:        boolean;
  joinedAt:          string;
}

// ── Search / Filter ───────────────────────────────────────────────────────────
export interface GlobalSearchFilter {
  query?:        string;
  countryCode?:  string;
  city?:         string;
  category?:     PropertyCategory;
  minPriceUSD?:  number;
  maxPriceUSD?:  number;
  minBeds?:      number;
  minBaths?:     number;
  minSqft?:      number;
  maxSqft?:      number;
  isVerified?:   boolean;
  isFeatured?:   boolean;
  sortBy?:       'price_asc' | 'price_desc' | 'newest' | 'popular' | 'trust';
  page?:         number;
  limit?:        number;
}
