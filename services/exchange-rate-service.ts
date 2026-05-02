import AsyncStorage from '@react-native-async-storage/async-storage';

import { CURRENCIES, formatPrice, getCurrency } from '@/constants/global/countries';
import { TRUSTED_EXCHANGE_DOMAINS, assertTrustedUrl } from '@/constants/security';

type RateMap = Record<string, number>;

export interface ExchangeRateSnapshot {
  base: 'USD';
  rates: RateMap;
  date: string;
  fetchedAt: string;
  source: 'cache' | 'jsdelivr' | 'cloudflare' | 'fallback';
}

const CACHE_KEY = 'exchange_rates_usd_v1';
const CACHE_TTL_MS = 12 * 60 * 60 * 1000;
// Fixed public CDN URLs — not user-controlled input, not an SSRF vector. nosec CWE-918
const PRIMARY_URL  = 'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.min.json';
const FALLBACK_URL = 'https://latest.currency-api.pages.dev/v1/currencies/usd.min.json';

function nowIso() {
  return new Date().toISOString();
}

function fallbackRates(): RateMap {
  return Object.fromEntries(
    Object.values(CURRENCIES).map(currency => [currency.code.toUpperCase(), currency.rateToUSD]),
  );
}

function normalizeRates(payload: unknown): { rates: RateMap; date: string } {
  const data = payload as { date?: string; usd?: Record<string, number> };
  if (!data?.usd || typeof data.usd !== 'object') {
    throw new Error('Unexpected exchange-rate payload');
  }

  const rates: RateMap = { USD: 1 };
  Object.entries(data.usd).forEach(([code, rate]) => {
    if (typeof rate === 'number' && Number.isFinite(rate) && rate > 0) {
      rates[code.toUpperCase()] = rate;
    }
  });

  return { rates, date: data.date ?? nowIso().slice(0, 10) };
}

async function readCachedSnapshot(): Promise<ExchangeRateSnapshot | null> {
  const raw = await AsyncStorage.getItem(CACHE_KEY);
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as ExchangeRateSnapshot;
    if (!parsed.rates || parsed.base !== 'USD') return null;
    return parsed;
  } catch {
    return null;
  }
}

async function writeSnapshot(snapshot: ExchangeRateSnapshot) {
  await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(snapshot));
}

function isFresh(snapshot: ExchangeRateSnapshot) {
  return Date.now() - new Date(snapshot.fetchedAt).getTime() < CACHE_TTL_MS;
}

async function fetchRates(url: string, source: ExchangeRateSnapshot['source']) {
  assertTrustedUrl(url, TRUSTED_EXCHANGE_DOMAINS);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Exchange-rate request failed: ${res.status}`);
  const { rates, date } = normalizeRates(await res.json());

  const snapshot: ExchangeRateSnapshot = {
    base: 'USD',
    rates,
    date,
    fetchedAt: nowIso(),
    source,
  };

  await writeSnapshot(snapshot);
  return snapshot;
}

function withFallbackRates(snapshot: ExchangeRateSnapshot): ExchangeRateSnapshot {
  return {
    ...snapshot,
    rates: {
      ...fallbackRates(),
      ...snapshot.rates,
      USD: 1,
    },
  };
}

export const ExchangeRateService = {
  async getRates(forceRefresh = false): Promise<ExchangeRateSnapshot> {
    const cached = await readCachedSnapshot();
    if (!forceRefresh && cached && isFresh(cached)) {
      return withFallbackRates({ ...cached, source: 'cache' });
    }

    try {
      return withFallbackRates(await fetchRates(PRIMARY_URL, 'jsdelivr'));
    } catch {
      try {
        return withFallbackRates(await fetchRates(FALLBACK_URL, 'cloudflare'));
      } catch {
        if (cached) return withFallbackRates({ ...cached, source: 'cache' });
        return {
          base: 'USD',
          rates: fallbackRates(),
          date: nowIso().slice(0, 10),
          fetchedAt: nowIso(),
          source: 'fallback',
        };
      }
    }
  },

  convertWithRates(amount: number, fromCode: string, toCode: string, rates: RateMap): number {
    const fromRate = rates[fromCode.toUpperCase()] ?? getCurrency(fromCode).rateToUSD;
    const toRate = rates[toCode.toUpperCase()] ?? getCurrency(toCode).rateToUSD;
    const usdAmount = amount / fromRate;
    return Math.round(usdAmount * toRate);
  },

  async convert(amount: number, fromCode: string, toCode: string): Promise<number> {
    const snapshot = await ExchangeRateService.getRates();
    return ExchangeRateService.convertWithRates(amount, fromCode, toCode, snapshot.rates);
  },

  async format(amount: number, fromCode: string, toCode: string, isMonthly = false): Promise<string> {
    const converted = await ExchangeRateService.convert(amount, fromCode, toCode);
    return formatPrice(converted, toCode, isMonthly);
  },
};

