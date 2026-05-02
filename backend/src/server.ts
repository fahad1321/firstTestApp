/**
 * backend/src/server.ts
 *
 * Express server entry point.
 *
 * Environment variables required (.env):
 *   FIREBASE_PROJECT_ID
 *   FIREBASE_CLIENT_EMAIL
 *   FIREBASE_PRIVATE_KEY
 *   STRIPE_SECRET_KEY
 *   STRIPE_WEBHOOK_SECRET
 *   STRIPE_PRICE_MONTHLY
 *   STRIPE_PRICE_ANNUAL
 *   APP_SCHEME              (e.g. propreitydeal)
 *   PORT                    (default 3000)
 *   ALLOWED_ORIGINS         (comma-separated, e.g. https://propdeal.app)
 */

import 'dotenv/config';
import express            from 'express';
import cors               from 'cors';
import helmet             from 'helmet';
import * as admin         from 'firebase-admin';

import { stripeWebhookHandler } from '@/webhooks/stripeWebhook';
import paymentsRouter           from '@/routes/payments';
import verificationRouter       from '@/routes/verification';
import bookingsRouter           from '@/routes/bookings';
import { requireSuperAdmin, setAdminClaim } from '@/middleware/adminAuth';

// ── Firebase Admin SDK init ───────────────────────────────────────────────────

admin.initializeApp({
  credential: admin.credential.cert({
    projectId:   process.env.FIREBASE_PROJECT_ID!,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL!,
    privateKey:  process.env.FIREBASE_PRIVATE_KEY!.replace(/\\n/g, '\n'),
  }),
});

// ── Express setup ─────────────────────────────────────────────────────────────

const app = express();

app.use(helmet());
app.use(cors({
  origin: (process.env.ALLOWED_ORIGINS ?? '').split(',').map(s => s.trim()).filter(Boolean),
  credentials: true,
}));

// ── Stripe webhook — MUST use raw body, registered BEFORE express.json() ─────
app.post(
  '/webhooks/stripe',
  express.raw({ type: 'application/json' }),
  stripeWebhookHandler,
);

// ── JSON body parser for all other routes ─────────────────────────────────────
app.use(express.json());

// ── Routes ────────────────────────────────────────────────────────────────────
app.use('/api', paymentsRouter);
app.use('/api', verificationRouter);
app.use('/api', bookingsRouter);

// ── Admin claim management (superadmin only) ──────────────────────────────────
app.post('/api/admin/set-claim', requireSuperAdmin, setAdminClaim);

// ── Health check ──────────────────────────────────────────────────────────────
app.get('/health', (_req, res) => res.json({ status: 'ok', ts: new Date().toISOString() }));

// ── 404 handler ───────────────────────────────────────────────────────────────
app.use((_req, res) => res.status(404).json({ error: 'Not found' }));

// ── Global error handler ──────────────────────────────────────────────────────
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('[Server] Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

const PORT = parseInt(process.env.PORT ?? '3000', 10);
app.listen(PORT, () => console.log(`[Server] Listening on port ${PORT}`));

export default app;
