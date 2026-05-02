/**
 * backend/src/webhooks/stripeWebhook.ts
 *
 * Stripe webhook endpoint — the ONLY place that sets isPremium on a user.
 *
 * Security model:
 *   - Every event is verified with Stripe's webhook signature (STRIPE_WEBHOOK_SECRET).
 *   - The mobile client NEVER writes isPremium directly — it only initiates a
 *     Stripe Checkout session and waits for this webhook to confirm payment.
 *   - If the webhook is not called (network failure), isPremium stays false.
 *     The client polls GET /subscriptions/me to check status.
 *
 * Events handled:
 *   checkout.session.completed       → activate subscription
 *   invoice.payment_succeeded        → renew subscription
 *   invoice.payment_failed           → mark past_due
 *   customer.subscription.deleted    → cancel, set isPremium = false
 *   customer.subscription.updated    → sync plan changes
 *
 * Express route registration (in server.ts):
 *   app.post('/webhooks/stripe',
 *     express.raw({ type: 'application/json' }),  // raw body required for sig verification
 *     stripeWebhookHandler
 *   );
 */

import type { Request, Response } from 'express';
import Stripe                     from 'stripe';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import type { FSSubscription, FSPayment, FSInvoice } from '@/schema/firestore-schema';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: '2024-06-20' });

// ── Invoice number generator ──────────────────────────────────────────────────

async function nextInvoiceNumber(): Promise<string> {
  const db      = getFirestore();
  const counter = db.collection('_counters').doc('invoices');
  const result  = await db.runTransaction(async tx => {
    const snap = await tx.get(counter);
    const next = (snap.data()?.value ?? 0) + 1;
    tx.set(counter, { value: next });
    return next;
  });
  return `INV-${new Date().getFullYear()}-${String(result).padStart(5, '0')}`;
}

// ── Main handler ──────────────────────────────────────────────────────────────

export async function stripeWebhookHandler(req: Request, res: Response): Promise<void> {
  const sig    = req.headers['stripe-signature'] as string;
  const secret = process.env.STRIPE_WEBHOOK_SECRET!;

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(req.body, sig, secret);
  } catch (e: any) {
    console.error('[Stripe] Signature verification failed:', e.message);
    res.status(400).json({ error: `Webhook signature invalid: ${e.message}` });
    return;
  }

  const db = getFirestore();

  try {
    switch (event.type) {

      // ── New subscription created via Checkout ─────────────────────────────
      case 'checkout.session.completed': {
        const session  = event.data.object as Stripe.Checkout.Session;
        const userId   = session.metadata?.userId;
        const plan     = session.metadata?.plan as 'monthly' | 'annual';
        if (!userId || !session.subscription) break;

        const sub = await stripe.subscriptions.retrieve(session.subscription as string);

        const subDoc: FSSubscription = {
          userId,
          stripeCustomerId:   session.customer as string,
          stripeSubId:        sub.id,
          stripePriceId:      sub.items.data[0].price.id,
          plan,
          status:             'active',
          currentPeriodStart: new Date(sub.current_period_start * 1000).toISOString(),
          currentPeriodEnd:   new Date(sub.current_period_end   * 1000).toISOString(),
          cancelAtPeriodEnd:  sub.cancel_at_period_end,
          createdAt:          new Date().toISOString(),
          updatedAt:          new Date().toISOString(),
        };

        const batch = db.batch();

        // Write subscription document
        batch.set(db.collection('subscriptions').doc(userId), subDoc);

        // Set isPremium = true on user — the ONLY place this is written
        batch.update(db.collection('users').doc(userId), {
          isPremium:         true,
          stripeCustomerId:  session.customer,
          verificationLevel: 'premium',
          updatedAt:         new Date().toISOString(),
          _updatedAt:        FieldValue.serverTimestamp(),
        });

        await batch.commit();

        // Push in-app notification
        await db.collection('notifications').doc(userId).collection('items').add({
          type:      'system',
          title:     '🎉 Premium Activated!',
          body:      `Your ${plan} plan is now active. Enjoy priority placement and 3× more leads.`,
          read:      false,
          timestamp: new Date().toISOString(),
          _ts:       FieldValue.serverTimestamp(),
        });

        break;
      }

      // ── Subscription renewed ──────────────────────────────────────────────
      case 'invoice.payment_succeeded': {
        const invoice  = event.data.object as Stripe.Invoice;
        const subId    = invoice.subscription as string;
        if (!subId) break;

        const sub    = await stripe.subscriptions.retrieve(subId);
        const userId = sub.metadata?.userId;
        if (!userId) break;

        const invoiceNumber = await nextInvoiceNumber();
        const plan          = sub.metadata?.plan as 'monthly' | 'annual' ?? 'monthly';

        const batch = db.batch();

        // Update subscription period
        batch.update(db.collection('subscriptions').doc(userId), {
          status:             'active',
          currentPeriodStart: new Date(sub.current_period_start * 1000).toISOString(),
          currentPeriodEnd:   new Date(sub.current_period_end   * 1000).toISOString(),
          updatedAt:          new Date().toISOString(),
        });

        // Keep isPremium true
        batch.update(db.collection('users').doc(userId), {
          isPremium:  true,
          updatedAt:  new Date().toISOString(),
          _updatedAt: FieldValue.serverTimestamp(),
        });

        // Write payment record
        const paymentDoc: FSPayment = {
          id:                    invoice.id,
          userId,
          stripePaymentIntentId: invoice.payment_intent as string ?? '',
          stripeCustomerId:      invoice.customer as string,
          amount:                invoice.amount_paid,
          currency:              invoice.currency.toUpperCase(),
          status:                'succeeded',
          plan,
          receiptUrl:            invoice.hosted_invoice_url ?? undefined,
          invoiceId:             invoiceNumber,
          createdAt:             new Date().toISOString(),
        };
        batch.set(db.collection('payments').doc(invoice.id), paymentDoc);

        // Write invoice record
        const invoiceDoc: FSInvoice = {
          id:             invoice.id,
          invoiceNumber,
          userId,
          userName:       '',   // populated by a separate user lookup if needed
          userEmail:      invoice.customer_email ?? '',
          plan,
          amount:         invoice.amount_paid,
          currency:       invoice.currency.toUpperCase(),
          status:         'paid',
          stripeInvoiceId: invoice.id,
          lineItems:      invoice.lines.data.map(l => ({
            description: l.description ?? 'PropDeal Premium',
            amount:      l.amount,
            quantity:    l.quantity ?? 1,
          })),
          issuedAt:       new Date(invoice.created * 1000).toISOString(),
          dueAt:          new Date((invoice.due_date ?? invoice.created) * 1000).toISOString(),
          paidAt:         new Date().toISOString(),
          pdfUrl:         invoice.invoice_pdf ?? undefined,
        };
        batch.set(db.collection('invoices').doc(invoiceNumber), invoiceDoc);

        await batch.commit();
        break;
      }

      // ── Payment failed ────────────────────────────────────────────────────
      case 'invoice.payment_failed': {
        const invoice = event.data.object as Stripe.Invoice;
        const subId   = invoice.subscription as string;
        if (!subId) break;

        const sub    = await stripe.subscriptions.retrieve(subId);
        const userId = sub.metadata?.userId;
        if (!userId) break;

        await db.collection('subscriptions').doc(userId).update({
          status:    'past_due',
          updatedAt: new Date().toISOString(),
        });

        await db.collection('notifications').doc(userId).collection('items').add({
          type:      'system',
          title:     '⚠️ Payment Failed',
          body:      'Your premium payment failed. Please update your payment method to keep your benefits.',
          read:      false,
          timestamp: new Date().toISOString(),
          _ts:       FieldValue.serverTimestamp(),
        });
        break;
      }

      // ── Subscription cancelled ────────────────────────────────────────────
      case 'customer.subscription.deleted': {
        const sub    = event.data.object as Stripe.Subscription;
        const userId = sub.metadata?.userId;
        if (!userId) break;

        const batch = db.batch();

        batch.update(db.collection('subscriptions').doc(userId), {
          status:    'canceled',
          updatedAt: new Date().toISOString(),
        });

        // isPremium = false — only set here, never by the client
        batch.update(db.collection('users').doc(userId), {
          isPremium:         false,
          verificationLevel: 'advanced',
          updatedAt:         new Date().toISOString(),
          _updatedAt:        FieldValue.serverTimestamp(),
        });

        await batch.commit();

        await db.collection('notifications').doc(userId).collection('items').add({
          type:      'system',
          title:     'Premium Cancelled',
          body:      'Your premium subscription has ended. Upgrade again anytime.',
          read:      false,
          timestamp: new Date().toISOString(),
          _ts:       FieldValue.serverTimestamp(),
        });
        break;
      }

      // ── Subscription updated (plan change, cancel_at_period_end toggle) ───
      case 'customer.subscription.updated': {
        const sub    = event.data.object as Stripe.Subscription;
        const userId = sub.metadata?.userId;
        if (!userId) break;

        await db.collection('subscriptions').doc(userId).update({
          status:             sub.status,
          cancelAtPeriodEnd:  sub.cancel_at_period_end,
          currentPeriodEnd:   new Date(sub.current_period_end * 1000).toISOString(),
          updatedAt:          new Date().toISOString(),
        });
        break;
      }

      default:
        // Unhandled event — log and ignore
        console.log(`[Stripe] Unhandled event: ${event.type}`);
    }

    res.json({ received: true });
  } catch (e: any) {
    console.error('[Stripe] Webhook handler error:', e);
    res.status(500).json({ error: 'Internal webhook error' });
  }
}
