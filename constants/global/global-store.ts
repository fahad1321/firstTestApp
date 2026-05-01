import AsyncStorage from '@react-native-async-storage/async-storage';
import type { GlobalLocation } from './types';
import { COUNTRIES, CURRENCIES, LANGUAGES, getCountry } from './countries';

// ─────────────────────────────────────────────────────────────────────────────
// GLOBAL PREFERENCES STORE
// Persists user's country, currency, language, timezone
// ─────────────────────────────────────────────────────────────────────────────

const KEYS = {
  COUNTRY:  'global_country_code',
  CURRENCY: 'global_currency_code',
  LANGUAGE: 'global_language_code',
  LOCATION: 'global_location',
};

export interface GlobalPrefs {
  countryCode:  string;
  currencyCode: string;
  languageCode: string;
  location:     GlobalLocation | null;
}

const DEFAULTS: GlobalPrefs = {
  countryCode:  'US',
  currencyCode: 'USD',
  languageCode: 'en',
  location:     null,
};

export const GlobalStore = {

  // ── Save all preferences ──────────────────────────────────────────────────
  async save(prefs: Partial<GlobalPrefs>): Promise<void> {
    const entries: [string, string][] = [];
    if (prefs.countryCode)  entries.push([KEYS.COUNTRY,  prefs.countryCode]);
    if (prefs.currencyCode) entries.push([KEYS.CURRENCY, prefs.currencyCode]);
    if (prefs.languageCode) entries.push([KEYS.LANGUAGE, prefs.languageCode]);
    if (prefs.location)     entries.push([KEYS.LOCATION, JSON.stringify(prefs.location)]);
    if (entries.length) await AsyncStorage.multiSet(entries);
  },

  // ── Get all preferences ───────────────────────────────────────────────────
  async get(): Promise<GlobalPrefs> {
    const results = await AsyncStorage.multiGet([
      KEYS.COUNTRY, KEYS.CURRENCY, KEYS.LANGUAGE, KEYS.LOCATION,
    ]);
    const map = Object.fromEntries(results.map(([k, v]) => [k, v ?? '']));
    return {
      countryCode:  map[KEYS.COUNTRY]  || DEFAULTS.countryCode,
      currencyCode: map[KEYS.CURRENCY] || DEFAULTS.currencyCode,
      languageCode: map[KEYS.LANGUAGE] || DEFAULTS.languageCode,
      location:     map[KEYS.LOCATION] ? JSON.parse(map[KEYS.LOCATION]) : null,
    };
  },

  // ── Set country (auto-sets currency) ─────────────────────────────────────
  async setCountry(countryCode: string): Promise<void> {
    const country = getCountry(countryCode);
    await GlobalStore.save({
      countryCode,
      currencyCode: country?.currency ?? 'USD',
    });
  },

  // ── Set currency manually ─────────────────────────────────────────────────
  async setCurrency(currencyCode: string): Promise<void> {
    await GlobalStore.save({ currencyCode });
  },

  // ── Set language ──────────────────────────────────────────────────────────
  async setLanguage(languageCode: string): Promise<void> {
    await GlobalStore.save({ languageCode });
  },

  // ── Set full location ─────────────────────────────────────────────────────
  async setLocation(location: GlobalLocation): Promise<void> {
    await GlobalStore.save({
      location,
      countryCode:  location.countryCode,
      currencyCode: getCountry(location.countryCode)?.currency ?? 'USD',
    });
  },

  // ── Get current currency code ─────────────────────────────────────────────
  async getCurrencyCode(): Promise<string> {
    const raw = await AsyncStorage.getItem(KEYS.CURRENCY);
    return raw || DEFAULTS.currencyCode;
  },

  // ── Get current country code ──────────────────────────────────────────────
  async getCountryCode(): Promise<string> {
    const raw = await AsyncStorage.getItem(KEYS.COUNTRY);
    return raw || DEFAULTS.countryCode;
  },

  // ── Get current language code ─────────────────────────────────────────────
  async getLanguageCode(): Promise<string> {
    const raw = await AsyncStorage.getItem(KEYS.LANGUAGE);
    return raw || DEFAULTS.languageCode;
  },

  // ── Clear all preferences ─────────────────────────────────────────────────
  async clear(): Promise<void> {
    await AsyncStorage.multiRemove([KEYS.COUNTRY, KEYS.CURRENCY, KEYS.LANGUAGE, KEYS.LOCATION]);
  },
};
