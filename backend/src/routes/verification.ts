/**
 * backend/src/routes/verification.ts
 *
 * POST /verifications/submit        → user submits a document URL for review
 * GET  /verifications/me            → user reads their own verification state
 * GET  /verifications               → admin lists all pending verifications
 * POST /verifications/:userId/approve/:stepId  → admin approves a step
 * POST /verifications/:userId/reject/:stepId   → admin rejects a step
 *
 * Document URLs must be Cloudinary/Storage URLs — never local device URIs.
 * The mobile app uploads the image first, then sends the URL here.
 */

import { Router }                   from 'express';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { requireUser }              from '@/middleware/userAuth';
import { requireAdmin, auditLog }   from '@/middleware/adminAuth';
import type { FSVerification, FSVerificationStep, VerificationStepId } from '@/schema/firestore-schema';

const router = Router();

const STEP_ORDER: VerificationStepId[] = ['phone', 'email', 'cnic', 'premium'];

function computeTrustLevel(steps: FSVerificationStep[]): FSVerification['trustLevel'] {
  const done = new Set(steps.filter(s => s.status === 'completed').map(s => s.id));
  if (done.has('premium')) return 'trusted';
  if (done.has('cnic'))    return 'advanced';
  if (done.has('email'))   return 'basic';
  return 'basic';
}

function unlockNext(steps: FSVerificationStep[]): FSVerificationStep[] {
  const result = steps.map(s => ({ ...s }));
  for (let i = 0; i < result.length - 1; i++) {
    if (result[i].status === 'completed' && result[i + 1].status === 'locked') {
      result[i + 1] = { ...result[i + 1], status: 'pending' };
    }
  }
  return result;
}

// ── GET /verifications/me ─────────────────────────────────────────────────────

router.get('/verifications/me', requireUser, async (req, res) => {
  try {
    const db   = getFirestore();
    const snap = await db.collection('verifications').doc(req.user!.uid).get();

    if (!snap.exists) {
      // Return default state for new users
      const defaultSteps: FSVerificationStep[] = [
        { id: 'phone',   status: 'pending' },
        { id: 'email',   status: 'pending' },
        { id: 'cnic',    status: 'locked'  },
        { id: 'premium', status: 'locked'  },
      ];
      res.json({ steps: defaultSteps, trustLevel: 'basic' });
      return;
    }

    res.json(snap.data());
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// ── POST /verifications/submit ────────────────────────────────────────────────

router.post('/verifications/submit', requireUser, async (req, res) => {
  const { stepId, documentUrl } = req.body as { stepId?: VerificationStepId; documentUrl?: string };
  const userId = req.user!.uid;

  if (!stepId || !STEP_ORDER.includes(stepId)) {
    res.status(400).json({ error: 'Invalid stepId' });
    return;
  }
  if (!documentUrl?.startsWith('https://')) {
    res.status(400).json({ error: 'documentUrl must be a valid HTTPS URL' });
    return;
  }

  try {
    const db   = getFirestore();
    const ref  = db.collection('verifications').doc(userId);
    const snap = await ref.get();

    let steps: FSVerificationStep[] = snap.exists
      ? (snap.data() as FSVerification).steps
      : STEP_ORDER.map((id, i) => ({ id, status: i < 2 ? 'pending' : 'locked' } as FSVerificationStep));

    steps = steps.map(s =>
      s.id === stepId && s.status !== 'completed'
        ? { ...s, status: 'reviewing', submittedAt: new Date().toISOString(), documentUrl }
        : s,
    );

    const trustLevel = computeTrustLevel(steps);
    await ref.set({ userId, steps, trustLevel, updatedAt: new Date().toISOString(), _ts: FieldValue.serverTimestamp() }, { merge: true });

    // Notify admins (write to a shared admin notifications collection)
    await db.collection('adminNotifications').add({
      type:      'verification_submitted',
      userId,
      stepId,
      message:   `User ${userId} submitted ${stepId} for review`,
      read:      false,
      createdAt: new Date().toISOString(),
      _ts:       FieldValue.serverTimestamp(),
    });

    res.json({ success: true, steps, trustLevel });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// ── GET /verifications (admin) ────────────────────────────────────────────────

router.get('/verifications', requireAdmin, async (req, res) => {
  try {
    const db   = getFirestore();
    const snap = await db.collection('verifications').get();
    const all  = snap.docs.map(d => d.data() as FSVerification);
    // Return only those with at least one step in 'reviewing'
    const pending = all.filter(v => v.steps.some(s => s.status === 'reviewing'));
    res.json(pending);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// ── POST /verifications/:userId/approve/:stepId (admin) ───────────────────────

router.post('/verifications/:userId/approve/:stepId', requireAdmin, async (req, res) => {
  const { userId, stepId } = req.params as { userId: string; stepId: VerificationStepId };

  try {
    const db   = getFirestore();
    const ref  = db.collection('verifications').doc(userId);
    const snap = await ref.get();
    if (!snap.exists) { res.status(404).json({ error: 'Verification not found' }); return; }

    let steps = (snap.data() as FSVerification).steps;
    steps = steps.map(s =>
      s.id === stepId
        ? { ...s, status: 'completed', reviewedAt: new Date().toISOString(), reviewedBy: req.admin!.uid }
        : s,
    );
    steps = unlockNext(steps);
    const trustLevel = computeTrustLevel(steps);

    const batch = db.batch();
    batch.update(ref, { steps, trustLevel, updatedAt: new Date().toISOString(), _ts: FieldValue.serverTimestamp() });

    // Sync verificationLevel on the user document
    const levelMap: Record<FSVerification['trustLevel'], string> = {
      basic: 'basic', advanced: 'advanced', premium: 'premium', trusted: 'premium',
    };
    batch.update(db.collection('users').doc(userId), {
      verificationLevel: levelMap[trustLevel],
      updatedAt:         new Date().toISOString(),
      _updatedAt:        FieldValue.serverTimestamp(),
    });

    // Push notification to user
    batch.set(db.collection('notifications').doc(userId).collection('items').doc(), {
      type:      'verification',
      title:     '✅ Verification Approved',
      body:      `Your ${stepId} verification has been approved.`,
      read:      false,
      timestamp: new Date().toISOString(),
      _ts:       FieldValue.serverTimestamp(),
    });

    await batch.commit();

    await auditLog({ admin: req.admin!, action: 'approve_verification', targetId: userId, targetType: 'verification', metadata: { stepId }, ip: req.ip });

    res.json({ success: true, steps, trustLevel });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// ── POST /verifications/:userId/reject/:stepId (admin) ────────────────────────

router.post('/verifications/:userId/reject/:stepId', requireAdmin, async (req, res) => {
  const { userId, stepId } = req.params as { userId: string; stepId: VerificationStepId };
  const { reason }         = req.body as { reason?: string };

  try {
    const db   = getFirestore();
    const ref  = db.collection('verifications').doc(userId);
    const snap = await ref.get();
    if (!snap.exists) { res.status(404).json({ error: 'Verification not found' }); return; }

    let steps = (snap.data() as FSVerification).steps;
    steps = steps.map(s =>
      s.id === stepId
        ? { ...s, status: 'rejected', reviewedAt: new Date().toISOString(), reviewedBy: req.admin!.uid, rejectedReason: reason ?? 'Document rejected' }
        : s,
    );

    const batch = db.batch();
    batch.update(ref, { steps, updatedAt: new Date().toISOString(), _ts: FieldValue.serverTimestamp() });

    batch.set(db.collection('notifications').doc(userId).collection('items').doc(), {
      type:      'verification',
      title:     '❌ Verification Rejected',
      body:      `Your ${stepId} verification was rejected. Reason: ${reason ?? 'Please re-upload your document.'}`,
      read:      false,
      timestamp: new Date().toISOString(),
      _ts:       FieldValue.serverTimestamp(),
    });

    await batch.commit();

    await auditLog({ admin: req.admin!, action: 'reject_verification', targetId: userId, targetType: 'verification', metadata: { stepId, reason }, ip: req.ip });

    res.json({ success: true, steps });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

export default router;
