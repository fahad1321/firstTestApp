/**
 * backend/src/services/scheduledFunctions.ts
 *
 * Firebase Cloud Functions — scheduled tasks.
 *
 * expireListings      → runs daily, marks expired properties
 * refreshExchangeRates → runs every 6 hours, fetches live rates
 *
 * Deploy:
 *   firebase deploy --only functions
 *
 * These replace the static fallback rates and the AsyncStorage expiry logic.
 */

import * as functions   from 'firebase-functions/v2/scheduler';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { assertTrustedUrl, TRUSTED_EXCHANGE_DOMAINS } from '@/constants/security';

// ── Listing expiry ────────────────────────────────────────────────────────────

export const expireListings = functions.onSchedule(
  { schedule: 'every 24 hours', timeZone: 'UTC' },
  async () => {
    const db  = getFirestore();
    const now = new Date().toISOString();

    // Find all active properties whose expiresAt is in the past
    const snap = await db.collection('properties')
      .where('status',    '==', 'active')
      .where('expiresAt', '<=', now)
      .get();

    if (snap.empty) {
      console.log('[expireListings] No expired listings found');
      return;
    }

    const batch = db.batch();
    const autoRenewIds: string[] = [];

    snap.docs.forEach(d => {
      const prop = d.data();
      if (prop.autoRenew) {
        // Extend by 30 days from today
        const newExpiry = new Date();
        newExpiry.setDate(newExpiry.getDate() + 30);
        batch.update(d.ref, {
          expiresAt: newExpiry.toISOString(),
          renewedAt: now,
          updatedAt: now,
          _updatedAt: FieldValue.serverTimestamp(),
        });
        autoRenewIds.push(d.id);
      } else {
        batch.update(d.ref, {
          status:    'expired',
          updatedAt: now,
          _updatedAt: FieldValue.serverTimestamp(),
        });
        // Notify owner
        batch.set(
          db.collection('notifications').doc(prop.ownerId).collection('items').doc(),
          {
            type:      'system',
            title:     '⏰ Listing Expired',
            body:      `Your listing "${prop.title}" has expired. Renew it to keep it visible.`,
            read:      false,
            timestamp: now,
            _ts:       FieldValue.serverTimestamp(),
          },
        );
      }
    });

    await batch.commit();
    console.log(`[expireListings] Expired: ${snap.size - autoRenewIds.length}, Auto-renewed: ${autoRenewIds.length}`);
  },
);

// ── Exchange rate refresh ─────────────────────────────────────────────────────

export const refreshExchangeRates = functions.onSchedule(
  { schedule: 'every 6 hours', timeZone: 'UTC' },
  async () => {
    const PRIMARY  = 'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.min.json';
    const FALLBACK = 'https://latest.currency-api.pages.dev/v1/currencies/usd.min.json';

    async function fetchRates(url: string): Promise<Record<string, number>> {
      assertTrustedUrl(url, TRUSTED_EXCHANGE_DOMAINS);
      const res  = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json() as { date?: string; usd?: Record<string, number> };
      if (!data?.usd) throw new Error('Unexpected payload');
      const rates: Record<string, number> = { USD: 1 };
      Object.entries(data.usd).forEach(([code, rate]) => {
        if (typeof rate === 'number' && Number.isFinite(rate) && rate > 0) {
          rates[code.toUpperCase()] = rate;
        }
      });
      return rates;
    }

    let rates: Record<string, number>;
    let source: string;

    try {
      rates  = await fetchRates(PRIMARY);
      source = 'jsdelivr';
    } catch {
      try {
        rates  = await fetchRates(FALLBACK);
        source = 'cloudflare';
      } catch (e) {
        console.error('[refreshExchangeRates] Both sources failed:', e);
        return;
      }
    }

    const db = getFirestore();
    await db.collection('exchangeRates').doc('latest').set({
      base:      'USD',
      rates,
      date:      new Date().toISOString().slice(0, 10),
      updatedAt: new Date().toISOString(),
      source,
      _ts:       FieldValue.serverTimestamp(),
    });

    console.log(`[refreshExchangeRates] Updated ${Object.keys(rates).length} rates from ${source}`);
  },
);
