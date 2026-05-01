import { useCallback, useEffect, useMemo, useState } from 'react';

import { GlobalStore } from '@/constants/global/global-store';
import { CURRENCIES, formatPrice, getCurrency } from '@/constants/global/countries';
import type { Currency } from '@/constants/global/types';
import { ExchangeRateService, type ExchangeRateSnapshot } from '@/services/exchange-rate-service';

const DEFAULT_PREFS = {
  countryCode: 'US',
  currencyCode: 'USD',
  languageCode: 'en',
};

export function useCurrency() {
  const [currencyCode, setCurrencyCode] = useState('USD');
  const [currency, setCurrency] = useState<Currency>(CURRENCIES.USD);
  const [rateSnapshot, setRateSnapshot] = useState<ExchangeRateSnapshot | null>(null);
  const [ratesLoading, setRatesLoading] = useState(true);
  const [ratesError, setRatesError] = useState<string | null>(null);

  const loadRates = useCallback(async (forceRefresh = false) => {
    setRatesLoading(true);
    setRatesError(null);
    try {
      const snapshot = await ExchangeRateService.getRates(forceRefresh);
      setRateSnapshot(snapshot);
    } catch (error) {
      setRatesError(error instanceof Error ? error.message : 'Unable to load exchange rates');
    } finally {
      setRatesLoading(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    async function bootstrap() {
      const code = await GlobalStore.getCurrencyCode();
      if (!mounted) return;
      setCurrencyCode(code);
      setCurrency(getCurrency(code));
      await loadRates();
    }

    bootstrap();
    return () => {
      mounted = false;
    };
  }, [loadRates]);

  const rates = useMemo(() => rateSnapshot?.rates ?? null, [rateSnapshot]);

  const convertBetween = useCallback((amount: number, fromCode: string, toCode: string): number => {
    if (rates) return ExchangeRateService.convertWithRates(amount, fromCode, toCode, rates);

    const from = getCurrency(fromCode);
    const to = getCurrency(toCode);
    const usd = amount / from.rateToUSD;
    return Math.round(usd * to.rateToUSD);
  }, [rates]);

  const format = useCallback((priceUSD: number, isMonthly = false): string => {
    const converted = convertBetween(priceUSD, 'USD', currencyCode);
    return formatPrice(converted, currencyCode, isMonthly);
  }, [convertBetween, currencyCode]);

  const convert = useCallback((amount: number, fromCode: string): number => {
    return convertBetween(amount, fromCode, currencyCode);
  }, [convertBetween, currencyCode]);

  const formatDirect = useCallback((amount: number, fromCode: string, isMonthly = false): string => {
    const converted = convertBetween(amount, fromCode, currencyCode);
    return formatPrice(converted, currencyCode, isMonthly);
  }, [convertBetween, currencyCode]);

  const refreshRates = useCallback(() => loadRates(true), [loadRates]);

  return {
    currencyCode,
    currency,
    format,
    convert,
    formatDirect,
    ratesLoading,
    ratesError,
    ratesUpdatedAt: rateSnapshot?.fetchedAt ?? null,
    ratesDate: rateSnapshot?.date ?? null,
    ratesSource: rateSnapshot?.source ?? null,
    refreshRates,
  };
}

export function useGlobalPrefs() {
  const [prefs, setPrefs] = useState(DEFAULT_PREFS);

  useEffect(() => {
    GlobalStore.get().then(p => setPrefs({
      countryCode: p.countryCode,
      currencyCode: p.currencyCode,
      languageCode: p.languageCode,
    }));
  }, []);

  const setCountry = async (code: string) => {
    await GlobalStore.setCountry(code);
    const next = await GlobalStore.get();
    setPrefs({
      countryCode: next.countryCode,
      currencyCode: next.currencyCode,
      languageCode: next.languageCode,
    });
  };

  const setCurrency = async (code: string) => {
    await GlobalStore.setCurrency(code);
    setPrefs(p => ({ ...p, currencyCode: code }));
  };

  const setLanguage = async (code: string) => {
    await GlobalStore.setLanguage(code);
    setPrefs(p => ({ ...p, languageCode: code }));
  };

  return { ...prefs, setCountry, setCurrency, setLanguage };
}
