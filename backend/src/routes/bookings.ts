/**
 * backend/src/routes/bookings.ts
 *
 * POST /bookings              → create a viewing appointment
 * GET  /bookings/me           → buyer's own bookings
 * GET  /bookings/property/:id → all bookings for a property (owner/agent)
 * PATCH /bookings/:id/status  → confirm / cancel / complete
 * GET  /invoices/me           → user's invoices
 * GET  /invoices/:id/pdf      → download invoice PDF
 */

import { Router }                   from 'express';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { requireUser }              from '@/middleware/userAuth';
import type { FSBooking, FSInvoice, BookingStatus } from '@/schema/firestore-schema';

const router = Router();

function uuid(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

// ── POST /bookings ────────────────────────────────────────────────────────────

router.post('/bookings', requireUser, async (req, res) => {
  const { propertyId, propertyTitle, ownerId, agentId, scheduledAt, durationMins, notes } =
    req.body as Partial<FSBooking>;

  if (!propertyId || !ownerId || !scheduledAt) {
    res.status(400).json({ error: 'propertyId, ownerId, and scheduledAt are required' });
    return;
  }

  // Validate scheduledAt is in the future
  if (new Date(scheduledAt) <= new Date()) {
    res.status(400).json({ error: 'scheduledAt must be a future date' });
    return;
  }

  try {
    const db = getFirestore();

    // Prevent double-booking: same buyer, same property, same day
    const dayStart = new Date(scheduledAt);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(dayStart);
    dayEnd.setDate(dayEnd.getDate() + 1);

    const existing = await db.collection('bookings')
      .where('buyerId',    '==', req.user!.uid)
      .where('propertyId', '==', propertyId)
      .where('status',     'in', ['pending', 'confirmed'])
      .get();

    if (!existing.empty) {
      res.status(409).json({ error: 'You already have a pending booking for this property' });
      return;
    }

    const id      = uuid();
    const booking: FSBooking = {
      id,
      propertyId,
      propertyTitle:  propertyTitle ?? '',
      buyerId:        req.user!.uid,
      buyerName:      '',              // populated from user doc if needed
      buyerPhone:     req.user!.phone,
      agentId:        agentId ?? undefined,
      ownerId,
      scheduledAt,
      durationMins:   durationMins ?? 60,
      status:         'pending',
      notes:          notes ?? undefined,
      createdAt:      new Date().toISOString(),
      updatedAt:      new Date().toISOString(),
    };

    const batch = db.batch();
    batch.set(db.collection('bookings').doc(id), { ...booking, _ts: FieldValue.serverTimestamp() });

    // Notify property owner
    batch.set(db.collection('notifications').doc(ownerId).collection('items').doc(), {
      type:      'system',
      title:     '📅 New Viewing Request',
      body:      `A buyer has requested a viewing for "${propertyTitle}" on ${new Date(scheduledAt).toLocaleDateString()}.`,
      read:      false,
      timestamp: new Date().toISOString(),
      _ts:       FieldValue.serverTimestamp(),
    });

    await batch.commit();
    res.status(201).json(booking);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// ── GET /bookings/me ──────────────────────────────────────────────────────────

router.get('/bookings/me', requireUser, async (req, res) => {
  try {
    const db   = getFirestore();
    const snap = await db.collection('bookings')
      .where('buyerId', '==', req.user!.uid)
      .orderBy('scheduledAt', 'desc')
      .get();
    res.json(snap.docs.map(d => d.data() as FSBooking));
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// ── GET /bookings/property/:id ────────────────────────────────────────────────

router.get('/bookings/property/:id', requireUser, async (req, res) => {
  try {
    const db   = getFirestore();
    const snap = await db.collection('bookings')
      .where('propertyId', '==', req.params.id)
      .orderBy('scheduledAt', 'asc')
      .get();
    res.json(snap.docs.map(d => d.data() as FSBooking));
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// ── PATCH /bookings/:id/status ────────────────────────────────────────────────

router.patch('/bookings/:id/status', requireUser, async (req, res) => {
  const { status, cancelReason } = req.body as { status?: BookingStatus; cancelReason?: string };
  const validStatuses: BookingStatus[] = ['confirmed', 'cancelled', 'completed', 'no_show'];

  if (!status || !validStatuses.includes(status)) {
    res.status(400).json({ error: `status must be one of: ${validStatuses.join(', ')}` });
    return;
  }

  try {
    const db   = getFirestore();
    const ref  = db.collection('bookings').doc(req.params.id);
    const snap = await ref.get();

    if (!snap.exists) { res.status(404).json({ error: 'Booking not found' }); return; }

    const booking = snap.data() as FSBooking;

    // Only owner/agent can confirm; only buyer or owner can cancel
    const isOwner = booking.ownerId === req.user!.uid || booking.agentId === req.user!.uid;
    const isBuyer = booking.buyerId === req.user!.uid;

    if (status === 'confirmed' && !isOwner) {
      res.status(403).json({ error: 'Only the property owner or agent can confirm bookings' });
      return;
    }
    if (status === 'cancelled' && !isOwner && !isBuyer) {
      res.status(403).json({ error: 'Only the buyer or owner can cancel bookings' });
      return;
    }

    await ref.update({
      status,
      cancelReason:  cancelReason ?? null,
      updatedAt:     new Date().toISOString(),
      _updatedAt:    FieldValue.serverTimestamp(),
    });

    // Notify the other party
    const notifyId = isOwner ? booking.buyerId : booking.ownerId;
    const messages: Record<BookingStatus, string> = {
      confirmed:  `Your viewing for "${booking.propertyTitle}" has been confirmed.`,
      cancelled:  `Your viewing for "${booking.propertyTitle}" was cancelled.`,
      completed:  `Viewing for "${booking.propertyTitle}" marked as completed.`,
      no_show:    `Viewing for "${booking.propertyTitle}" was marked as no-show.`,
      pending:    '',
    };

    if (messages[status]) {
      await db.collection('notifications').doc(notifyId).collection('items').add({
        type:      'system',
        title:     '📅 Booking Update',
        body:      messages[status],
        read:      false,
        timestamp: new Date().toISOString(),
        _ts:       FieldValue.serverTimestamp(),
      });
    }

    res.json({ success: true, status });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// ── GET /invoices/me ──────────────────────────────────────────────────────────

router.get('/invoices/me', requireUser, async (req, res) => {
  try {
    const db   = getFirestore();
    const snap = await db.collection('invoices')
      .where('userId', '==', req.user!.uid)
      .orderBy('issuedAt', 'desc')
      .get();
    res.json(snap.docs.map(d => d.data() as FSInvoice));
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// ── GET /invoices/:id/pdf ─────────────────────────────────────────────────────

router.get('/invoices/:id/pdf', requireUser, async (req, res) => {
  try {
    const db   = getFirestore();
    const snap = await db.collection('invoices').doc(req.params.id).get();

    if (!snap.exists) { res.status(404).json({ error: 'Invoice not found' }); return; }

    const invoice = snap.data() as FSInvoice;
    if (invoice.userId !== req.user!.uid) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    if (invoice.pdfUrl) {
      res.redirect(invoice.pdfUrl);
      return;
    }

    // Generate a simple text receipt if no PDF URL exists
    const receipt = [
      `PROPDEAL INVOICE`,
      `Invoice #: ${invoice.invoiceNumber}`,
      `Date:      ${new Date(invoice.issuedAt).toLocaleDateString()}`,
      `Customer:  ${invoice.userEmail}`,
      `Plan:      ${invoice.plan} (${invoice.currency} ${(invoice.amount / 100).toFixed(2)})`,
      `Status:    ${invoice.status.toUpperCase()}`,
      invoice.paidAt ? `Paid:      ${new Date(invoice.paidAt).toLocaleDateString()}` : '',
    ].filter(Boolean).join('\n');

    res.setHeader('Content-Type', 'text/plain');
    res.setHeader('Content-Disposition', `attachment; filename="${invoice.invoiceNumber}.txt"`);
    res.send(receipt);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

export default router;
