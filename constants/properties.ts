/**
 * constants/properties.ts
 *
 * Domain helpers, filter functions, and public API for property data.
 * Seed / fixture data has been moved to fixtures/properties.fixture.ts.
 * All existing imports from this file continue to work unchanged.
 */

import type { GlobalProperty } from './global/types';
import { SEED_PROPERTIES, SEED_IDS as _FIXTURE_SEED_IDS } from '@/fixtures/properties.fixture';

export type Category = 'buy' | 'rent' | 'commercial' | 'plots' | 'new';

// ─────────────────────────────────────────────────────────────────────────────
// Re-exports for backward compatibility
// ─────────────────────────────────────────────────────────────────────────────

/** All seed properties — source of truth is fixtures/properties.fixture.ts */
export const ALL_PROPERTIES: GlobalProperty[] = SEED_PROPERTIES;

/** Immutable set of seed IDs — used by PropertyStore to guard against mutation */
export const SEED_IDS: ReadonlySet<string> = _FIXTURE_SEED_IDS;

// ─────────────────────────────────────────────────────────────────────────────
// PUBLIC API — only active properties visible to users
// ─────────────────────────────────────────────────────────────────────────────

export const APPROVED_PROPERTIES: GlobalProperty[] =
  ALL_PROPERTIES.filter(p => p.status === 'active');

export function getApprovedByCountry(countryCode: string): GlobalProperty[] {
  return APPROVED_PROPERTIES.filter(p => p.location.countryCode === countryCode);
}

export function getCitiesWithListings(countryCode: string): string[] {
  return [...new Set(
    APPROVED_PROPERTIES
      .filter(p => p.location.countryCode === countryCode)
      .map(p => p.location.city)
  )];
}

export function getFeaturedByCountry(countryCode: string): GlobalProperty[] {
  return APPROVED_PROPERTIES.filter(
    p => p.isFeatured && p.location.countryCode === countryCode
  );
}

export function getListingsByCountry(countryCode: string, category?: Category): GlobalProperty[] {
  return APPROVED_PROPERTIES.filter(p =>
    p.location.countryCode === countryCode &&
    (!category || p.category === category)
  );
}

export function getListingCountries(): string[] {
  return [...new Set(APPROVED_PROPERTIES.map(p => p.location.countryCode))];
}

export function searchProperties(filters: {
  query?:       string;
  countryCode?: string;
  city?:        string;
  category?:    Category;
  minPriceUSD?: number;
  maxPriceUSD?: number;
  minBeds?:     number;
  isVerified?:  boolean;
}): GlobalProperty[] {
  return APPROVED_PROPERTIES.filter(p => {
    if (filters.query) {
      const q = filters.query.toLowerCase();
      const hit =
        p.title.toLowerCase().includes(q) ||
        p.location.city.toLowerCase().includes(q) ||
        p.location.countryName.toLowerCase().includes(q) ||
        p.location.area.toLowerCase().includes(q);
      if (!hit) return false;
    }
    if (filters.countryCode && p.location.countryCode !== filters.countryCode) return false;
    if (filters.city && !p.location.city.toLowerCase().includes(filters.city.toLowerCase())) return false;
    if (filters.category && p.category !== filters.category) return false;
    if (filters.minPriceUSD && p.price.priceUSD < filters.minPriceUSD) return false;
    if (filters.maxPriceUSD && p.price.priceUSD > filters.maxPriceUSD) return false;
    if (filters.minBeds && p.beds < filters.minBeds) return false;
    if (filters.isVerified && !p.isVerified) return false;
    return true;
  });
}
