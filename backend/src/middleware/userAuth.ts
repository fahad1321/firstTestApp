/**
 * backend/src/middleware/userAuth.ts
 *
 * Validates Firebase ID tokens for regular user requests.
 * Attaches decoded user info to req.user.
 * Also checks if the user is blocked in Firestore before allowing access.
 */

import type { Request, Response, NextFunction } from 'express';
import { getAuth }      from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import type { FSUser }  from '@/schema/firestore-schema';

export interface AuthUser {
  uid:   string;
  email: string;
  phone: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

function extractBearer(req: Request): string | null {
  const h = req.headers.authorization;
  if (!h?.startsWith('Bearer ')) return null;
  return h.slice(7).trim() || null;
}

export async function requireUser(req: Request, res: Response, next: NextFunction): Promise<void> {
  const token = extractBearer(req);
  if (!token) { res.status(401).json({ error: 'Missing authorization token' }); return; }

  try {
    const decoded = await getAuth().verifyIdToken(token, true);

    // Block check — read from Firestore, not from the token claim
    const db   = getFirestore();
    const snap = await db.collection('users').doc(decoded.uid).get();
    if (snap.exists) {
      const user = snap.data() as FSUser;
      if (user.isBlocked || user.status === 'blocked') {
        res.status(403).json({ error: 'Your account has been blocked. Contact support.' });
        return;
      }
    }

    req.user = {
      uid:   decoded.uid,
      email: decoded.email   ?? '',
      phone: decoded.phone_number ?? '',
    };
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}
