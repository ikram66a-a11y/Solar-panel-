import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { eq } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { users } from '../db/schema.ts';

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  dbUser?: {
    id: number;
    uid: string;
    email: string;
    role: string;
  };
}

const DEFAULT_ADMIN_EMAILS = new Set<string>([
  'ikram66a@gmail.com',
  ...(process.env['ADMIN_EMAILS'] ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean),
]);

export function isConfiguredAdminEmail(email: string | undefined): boolean {
  if (!email) return false;
  return DEFAULT_ADMIN_EMAILS.has(email.toLowerCase());
}

export async function syncUserRecord(decoded: DecodedIdToken) {
  const email = (decoded.email ?? '').toLowerCase();
  const displayName = typeof decoded.name === 'string' ? decoded.name : null;
  const shouldBeAdmin = isConfiguredAdminEmail(email);

  const existing = await db
    .select({ id: users.id, role: users.role })
    .from(users)
    .where(eq(users.uid, decoded.uid))
    .limit(1);

  const nextRole = shouldBeAdmin ? 'admin' : existing[0]?.role ?? 'user';

  const result = await db
    .insert(users)
    .values({
      uid: decoded.uid,
      email,
      displayName,
      role: nextRole,
    })
    .onConflictDoUpdate({
      target: users.uid,
      set: {
        email,
        displayName,
        ...(shouldBeAdmin ? { role: 'admin' } : {}),
      },
    })
    .returning({
      id: users.id,
      uid: users.uid,
      email: users.email,
      role: users.role,
    });

  return result[0];
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: Missing token' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Unauthorized: Empty token' });
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.user = decoded;
    req.dbUser = await syncUserRecord(decoded);
    next();
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    res.status(401).json({ error: 'Unauthorized: Invalid token' });
  }
};

export const requireAdmin = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  await requireAuth(req, res, () => {
    if (req.dbUser?.role !== 'admin') {
      res.status(403).json({ error: 'Forbidden: Admin access required' });
      return;
    }
    next();
  });
};
