import type { NextFunction, Request, Response } from 'express';
import { getAdminAuthInstance } from '../config/firebaseAdmin.ts';

export type AppRole = 'student' | 'instructor' | 'administrator' | 'super_administrator';

export interface VerifiedCaller {
  uid: string;
  email: string;
  emailVerified: boolean;
  role: AppRole;
}

export interface AuthenticatedRequest extends Request {
  authUser?: VerifiedCaller;
}

const BOOTSTRAP_ADMIN_EMAIL = 'dheerajchukka006@gmail.com';

const ROLE_WEIGHT: Record<AppRole, number> = {
  student: 1,
  instructor: 2,
  administrator: 3,
  super_administrator: 4,
};

function resolveTrustedRole(decoded: { email?: string; email_verified?: boolean; role?: unknown }): AppRole {
  const email = (decoded.email || '').toLowerCase();
  const verified = Boolean(decoded.email_verified);
  if (verified && email === BOOTSTRAP_ADMIN_EMAIL) {
    return 'super_administrator';
  }
  const claimRole = decoded.role;
  if (
    claimRole === 'instructor' ||
    claimRole === 'administrator' ||
    claimRole === 'super_administrator'
  ) {
    return verified ? claimRole : 'student';
  }
  return 'student';
}

export async function verifyFirebaseToken(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const authAdmin = getAdminAuthInstance();
  if (!authAdmin) {
    res.status(503).json({ error: 'Authentication verification service is unavailable.' });
    return;
  }

  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Sign in required to access this endpoint.' });
    return;
  }

  const idToken = header.slice('Bearer '.length).trim();
  if (!idToken) {
    res.status(401).json({ error: 'Missing authentication token.' });
    return;
  }

  try {
    const decoded = await authAdmin.verifyIdToken(idToken);
    req.authUser = {
      uid: decoded.uid,
      email: decoded.email || '',
      emailVerified: Boolean(decoded.email_verified),
      role: resolveTrustedRole(decoded),
    };
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired authentication session.' });
  }
}

export function requireAuthenticatedUser(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): void {
  if (!req.authUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  next();
}

function requireMinRole(minRole: AppRole) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.authUser) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!req.authUser.emailVerified || ROLE_WEIGHT[req.authUser.role] < ROLE_WEIGHT[minRole]) {
      res.status(403).json({ error: 'Insufficient privileges for this operation.' });
      return;
    }
    next();
  };
}

export const requireInstructor = requireMinRole('instructor');
export const requireAdmin = requireMinRole('administrator');
export const requireSuperAdmin = requireMinRole('super_administrator');
