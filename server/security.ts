import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

// Ephemeral fallback avoids hardcoded secrets while remaining stable within the server process
const EPHEMERAL_SECRET = crypto.randomBytes(32).toString('hex');

export function getSigningSecret(): string {
  const configured = process.env.SESSION_SECRET?.trim();
  return configured && configured.length >= 16 ? configured : EPHEMERAL_SECRET;
}

export function securityHeaders(_req: Request, res: Response, next: NextFunction): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-site');
  // Intentionally omit X-Frame-Options so the application renders cleanly inside AI Studio preview frames.
  next();
}

export function originAwareCors(req: Request, res: Response, next: NextFunction): void {
  const origin = req.headers.origin;
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const appUrl = process.env.APP_URL;

  let allowed = false;
  if (!origin) {
    allowed = true;
  } else {
    try {
      const originUrl = new URL(origin);
      const originHost = originUrl.host;
      if (host && (Array.isArray(host) ? host.includes(originHost) : host.split(',')[0].trim() === originHost)) {
        allowed = true;
      } else if (appUrl) {
        allowed = originUrl.origin === new URL(appUrl).origin;
      } else if (originUrl.hostname === 'localhost' || originUrl.hostname === '127.0.0.1') {
        allowed = true;
      }
    } catch {
      allowed = false;
    }
  }

  if (allowed && origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization,X-Requested-With');
  }

  if (req.method === 'OPTIONS') {
    res.status(allowed ? 204 : 403).end();
    return;
  }
  next();
}

interface RateBucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, RateBucket>();

export function createRateLimiter(windowMs: number, maxRequests: number) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const key = `${req.ip || 'unknown'}:${req.path}`;
    const now = Date.now();
    const existing = buckets.get(key);
    if (!existing || existing.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }
    if (existing.count >= maxRequests) {
      res.status(429).json({ error: 'Too many requests. Please pause and try again shortly.' });
      return;
    }
    existing.count += 1;
    next();
  };
}

export function signPayload(data: string): string {
  return crypto.createHmac('sha256', getSigningSecret()).update(data).digest('hex');
}

export function verifySignature(data: string, providedHex: string): boolean {
  const expected = crypto.createHmac('sha256', getSigningSecret()).update(data).digest();
  let provided: Buffer;
  try {
    provided = Buffer.from(providedHex, 'hex');
  } catch {
    return false;
  }
  if (expected.length !== provided.length) return false;
  return crypto.timingSafeEqual(expected, provided);
}

export function createExamSessionToken(payload: {
  examId: string;
  userId: string;
  startedAt: number;
  expiresAt: number;
  nonce: string;
}): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = signPayload(encoded);
  return `${encoded}.${sig}`;
}

export function parseExamSessionToken(token: string): {
  examId: string;
  userId: string;
  startedAt: number;
  expiresAt: number;
  nonce: string;
} | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig || !verifySignature(encoded, sig)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (
      typeof parsed?.examId !== 'string' ||
      typeof parsed?.userId !== 'string' ||
      typeof parsed?.startedAt !== 'number' ||
      typeof parsed?.expiresAt !== 'number' ||
      typeof parsed?.nonce !== 'string'
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function buildCertificateVerificationHash(params: {
  certificateCode: string;
  userId: string;
  examId: string;
  percentage: number;
  submittedAt: string;
}): string {
  const canonical = `${params.certificateCode}|${params.userId}|${params.examId}|${params.percentage}|${params.submittedAt}`;
  return signPayload(canonical);
}

export function generateCertificateCode(examId: string): string {
  const prefix = examId.replace(/^exam-/, '').replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase() || 'OBSD';
  const suffix = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `OBS-${prefix}-${suffix}`;
}
