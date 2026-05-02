/**
 * backend/src/middleware/adminAuth.ts
 *
 * Express middleware that validates every admin request server-side.
 *
 * Flow:
 *   1. Client sends  Authorization: Bearer <Firebase ID token>
 *   2. Middleware calls Firebase Admin SDK verifyIdToken()
 *   3. Checks custom claim  { role: 'admin' | 'superadmin' }
 *   4. Attaches decoded token to req.admin
 *   5. Writes every admin action to the auditLog collection
 *
 * Custom claims are set ONLY by the backend (setAdminClaim route).
 * The mobile client can never grant itself admin access.
 *
 * Usage:
 *   router.patch('/properties/:id/approve',
 *     requireAdmin,          // any admin
 *     handler
 *   );
 *   router.delete('/users/:id',
 *     requireSuperAdmin,     // superadmin only
 *     handler
 *   );
 */

import type { Request, Response, NextFunction } from 'express';
import { getAuth }       from 'firebase-admin/auth';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

export interface AdminClaims {
  uid:   string;
  email: string;
  role:  'admin' | 'superadmin';
}

// Extend Express Request so downstream handlers get typed access
declare global {
  namespace Express {
    interface Request {
      admin?: AdminClaims;
    }
  }
}

// ── Token extraction ──────────────────────────────────────────────────────────

function extractBearer(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return null;
  return header.slice(7).trim() || null;
}

// ── Core verifier ─────────────────────────────────────────────────────────────

async function verifyAdminToken(token: string): Promise<AdminClaims | null> {
  try {
    const decoded = await getAuth().verifyIdToken(token, /* checkRevoked */ true);
    const role    = decoded['role'] as string | undefined;
    if (role !== 'admin' && role !== 'superadmin') return null;
    return {
      uid:   decoded.uid,
      email: decoded.email ?? '',
      role:  role as 'admin' | 'superadmin',
    };
  } catch {
    return null;
  }
}

// ── Middleware factories ───────────────────────────────────────────────────────

export async function requireAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
  const token = extractBearer(req);
  if (!token) { res.status(401).json({ error: 'Missing authorization token' }); return; }

  const claims = await verifyAdminToken(token);
  if (!claims) { res.status(403).json({ error: 'Insufficient permissions' }); return; }

  req.admin = claims;
  next();
}

export async function requireSuperAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
  const token = extractBearer(req);
  if (!token) { res.status(401).json({ error: 'Missing authorization token' }); return; }

  const claims = await verifyAdminToken(token);
  if (!claims || claims.role !== 'superadmin') {
    res.status(403).json({ error: 'Superadmin access required' });
    return;
  }

  req.admin = claims;
  next();
}

// ── Audit logger ──────────────────────────────────────────────────────────────
// Call this inside route handlers after a successful mutation.

export async function auditLog(params: {
  admin:      AdminClaims;
  action:     string;
  targetId:   string;
  targetType: 'user' | 'property' | 'verification' | 'deal' | 'booking';
  metadata?:  Record<string, unknown>;
  ip?:        string;
}): Promise<void> {
  try {
    const db = getFirestore();
    await db.collection('auditLog').add({
      adminId:    params.admin.uid,
      adminEmail: params.admin.email,
      action:     params.action,
      targetId:   params.targetId,
      targetType: params.targetType,
      metadata:   params.metadata ?? {},
      ip:         params.ip ?? null,
      createdAt:  new Date().toISOString(),
      _ts:        FieldValue.serverTimestamp(),
    });
  } catch (e) {
    // Audit log failure must never block the main operation
    console.error('[auditLog] Failed to write:', e);
  }
}

// ── Set admin custom claim (superadmin only route) ────────────────────────────
// POST /admin/set-claim  { targetUid, role: 'admin' | 'superadmin' }

export async function setAdminClaim(req: Request, res: Response): Promise<void> {
  const { targetUid, role } = req.body as { targetUid?: string; role?: string };

  if (!targetUid || !['admin', 'superadmin'].includes(role ?? '')) {
    res.status(400).json({ error: 'targetUid and role (admin|superadmin) are required' });
    return;
  }

  try {
    await getAuth().setCustomUserClaims(targetUid, { role });
    await auditLog({
      admin:      req.admin!,
      action:     'set_admin_claim',
      targetId:   targetUid,
      targetType: 'user',
      metadata:   { role },
      ip:         req.ip,
    });
    res.json({ success: true, message: `Role '${role}' granted to ${targetUid}` });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
}
