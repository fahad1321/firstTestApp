/**
 * backend/src/routes/payments.ts
 *
 * POST /payments/create-checkout   → creates Stripe Checkout session
 * GET  /subscriptions/me           → returns current subscription status
 * POST /subscriptions/cancel       → schedules cancellation at period end
 *
 * All routes require a valid Firebase ID token (requireUser middleware).
 * The mobile app opens the returned checkout URL in a WebBrowser.
 * On success, Stripe calls the webhook which sets isPremium in Firestore.
 */

import { Router }       from 'express';
import Stripe           from 'stripe';
import { getFirestore } from 'firebase-admin/firestore';
import { requireUser }  from '@/middleware/userAuth';
import type { FSSubscription, FSUser } from '@/schema/firestore-schema';

const router = Router();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: '2024-06-20' });

const PRICE_IDS: Record<'monthly' | 'annual', string> = {
  monthly: process.env.STRIPE_PRICE_MONTHLY!,
  annual:  process.env.STRIPE_PRICE_ANNUAL!,
};

// ── POST /payments/create-checkout ────────────────────────────────────────────

router.post('/payments/create-checkout', requireUser, async (req, res) => {
  const { plan } = req.body as { plan?: 'monthly' | 'annual' };
  const userId   = req.user!.uid;

  if (!plan || !PRICE_IDS[plan]) {
    res.status(400).json({ error: 'plan must be "monthly" or "annual"' });
    return;
  }

  try {
    const db       = getFirestore();
    const userSnap = await db.collection('users').doc(userId).get();
    const user     = userSnap.data() as FSUser | undefined;

    // Reuse existing Stripe customer or create a new one
    let customerId = user?.stripeCustomerId;
    if (!customerId) {
      const customer = await stripe.customers.create({
        email:    user?.email ?? req.user!.email,
        name:     user?.name,
        metadata: { userId },
      });
      customerId = customer.id;
      await db.collection('users').doc(userId).update({ stripeCustomerId: customerId });
    }

    const session = await stripe.checkout.sessions.create({
      customer:             customerId,
      payment_method_types: ['card'],
      mode:                 'subscription',
      line_items: [{
        price:    PRICE_IDS[plan],
        quantity: 1,
      }],
      // Deep-link back into the app after payment
      success_url: `${process.env.APP_SCHEME}://payment-success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url:  `${process.env.APP_SCHEME}://payment-cancel`,
      metadata: {
        userId,
        plan,
      },
      subscription_data: {
        metadata: { userId, plan },
      },
    });

    res.json({ url: session.url, sessionId: session.id });
  } catch (e: any) {
    console.error('[Payments] create-checkout error:', e);
    res.status(500).json({ error: e.message });
  }
});

// ── GET /subscriptions/me ─────────────────────────────────────────────────────

router.get('/subscriptions/me', requireUser, async (req, res) => {
  try {
    const db   = getFirestore();
    const snap = await db.collection('subscriptions').doc(req.user!.uid).get();

    if (!snap.exists) {
      res.json({ subscription: null, isPremium: false });
      return;
    }

    const sub = snap.data() as FSSubscription;
    res.json({
      subscription: sub,
      isPremium:    sub.status === 'active' || sub.status === 'trialing',
    });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// ── POST /subscriptions/cancel ────────────────────────────────────────────────

router.post('/subscriptions/cancel', requireUser, async (req, res) => {
  try {
    const db   = getFirestore();
    const snap = await db.collection('subscriptions').doc(req.user!.uid).get();

    if (!snap.exists) {
      res.status(404).json({ error: 'No active subscription found' });
      return;
    }

    const sub = snap.data() as FSSubscription;
    await stripe.subscriptions.update(sub.stripeSubId, { cancel_at_period_end: true });

    await db.collection('subscriptions').doc(req.user!.uid).update({
      cancelAtPeriodEnd: true,
      updatedAt:         new Date().toISOString(),
    });

    res.json({ success: true, message: 'Subscription will cancel at period end' });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

export default router;
