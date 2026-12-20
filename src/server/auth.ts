import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { Request, Response, NextFunction } from 'express';
import firebaseConfig from '../../firebase-applet-config.json' with { type: 'json' };
import type { StaffUser, UserRole } from '../types.ts';

const SECRET_FILE_PATH = path.resolve(process.cwd(), '.demo-db', 'session.secret');
let cachedFallbackSecret: string | null = null;

function loadOrCreateFallbackSecret(): string {
  if (cachedFallbackSecret) return cachedFallbackSecret;
  try {
    if (fs.existsSync(SECRET_FILE_PATH)) {
      const existing = fs.readFileSync(SECRET_FILE_PATH, 'utf8').trim();
      if (existing.length >= 32) {
        cachedFallbackSecret = existing;
        return cachedFallbackSecret;
      }
    }
    const generated = crypto.randomBytes(32).toString('hex');
    fs.mkdirSync(path.dirname(SECRET_FILE_PATH), { recursive: true });
    fs.writeFileSync(SECRET_FILE_PATH, generated, { mode: 0o600 });
    cachedFallbackSecret = generated;
    return generated;
  } catch {
    cachedFallbackSecret = crypto.randomBytes(32).toString('hex');
    return cachedFallbackSecret;
  }
}

function getSessionSecret(): string {
  const configured = process.env.SESSION_SECRET?.trim();
  return configured && configured.length >= 16 ? configured : loadOrCreateFallbackSecret();
}

export function hashPassword(password: string, salt?: string): string {
  const usedSalt = salt ?? crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, usedSalt, 64).toString('hex');
  return `${usedSalt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

interface DemoTokenPayload {
  jti: string;
  uid: string;
  email: string;
  role: UserRole;
  fullName: string;
  iat: number;
  exp: number;
}

const revokedTokens = new Set<string>();
const minValidIatByUid = new Map<string, number>();

export function revokePreviousTokensForUid(uid: string): void {
  minValidIatByUid.set(uid, Date.now());
}

export function signDemoToken(user: StaffUser, ttlMinutes: number): { token: string; expiresAt: string } {
  const now = Date.now();
  const exp = now + ttlMinutes * 60 * 1000;
  const payload: DemoTokenPayload = {
    jti: crypto.randomUUID(),
    uid: user.uid,
    email: user.email,
    role: user.role,
    fullName: user.fullName,
    iat: now,
    exp,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');
  return {
    token: `qk.${encoded}.${sig}`,
    expiresAt: new Date(exp).toISOString(),
  };
}

export function revokeDemoToken(token: string): void {
  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== 'qk') return;
  try {
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')) as DemoTokenPayload;
    if (payload.jti) revokedTokens.add(payload.jti);
  } catch {
    // Ignore malformed token on logout
  }
}

export function verifyDemoToken(token: string): DemoTokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== 'qk') return null;
  const [, encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as DemoTokenPayload;
    if (!payload.uid || !payload.exp || Date.now() > payload.exp) {
      return null;
    }
    if (revokedTokens.has(payload.jti)) {
      return null;
    }
    const minIat = minValidIatByUid.get(payload.uid);
    if (minIat && (!payload.iat || payload.iat < minIat)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

// Cached Google public X.509 certificates for verifying Firebase ID tokens
let cachedCerts: Record<string, string> = {};
let certsExpiresAt = 0;

async function getFirebasePublicCerts(): Promise<Record<string, string>> {
  if (Date.now() < certsExpiresAt && Object.keys(cachedCerts).length > 0) {
    return cachedCerts;
  }
  const resp = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com',
  );
  if (!resp.ok) {
    throw new Error('Failed to load Google public certificates');
  }
  const data = (await resp.json()) as Record<string, string>;
  const cacheControl = resp.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/);
  const maxAgeSec = maxAgeMatch ? Number(maxAgeMatch[1]) : 3600;
  cachedCerts = data;
  certsExpiresAt = Date.now() + maxAgeSec * 1000;
  return data;
}

export interface VerifiedActor {
  uid: string;
  email: string;
  fullName: string;
  role: UserRole;
  authMode: 'DEMO' | 'FIREBASE';
}

async function verifyFirebaseIdToken(token: string): Promise<VerifiedActor | null> {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8')) as {
      alg?: string;
      kid?: string;
    };
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')) as {
      aud?: string;
      iss?: string;
      sub?: string;
      exp?: number;
      iat?: number;
      email?: string;
      email_verified?: boolean;
      name?: string;
    };

    if (header.alg !== 'RS256' || !header.kid) return null;
    if (payload.aud !== firebaseConfig.projectId) return null;
    if (payload.iss !== `https://securetoken.google.com/${firebaseConfig.projectId}`) return null;
    if (!payload.sub || !payload.exp || payload.exp * 1000 <= Date.now()) return null;

    const certs = await getFirebasePublicCerts();
    const cert = certs[header.kid];
    if (!cert) return null;

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${parts[0]}.${parts[1]}`);
    verifier.end();
    const signature = Buffer.from(parts[2], 'base64url');
    if (!verifier.verify(cert, signature)) return null;

    const email = payload.email || '';
    const isBootstrap = email.toLowerCase() === 'muhammadalimansurov123@gmail.com' && payload.email_verified;
    return {
      uid: payload.sub,
      email,
      fullName: payload.name || email || 'Vakolatli xodim',
      role: isBootstrap ? 'SUPER_ADMIN' : 'OFFICER',
      authMode: 'FIREBASE',
    };
  } catch {
    return null;
  }
}

export interface AuthedRequest extends Request {
  actor?: VerifiedActor;
}

export async function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Avtorizatsiya talab qilinadi. Tizimga kiring.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Sessiya tokeni böş.' });
    return;
  }

  const demoPayload = verifyDemoToken(token);
  if (demoPayload) {
    req.actor = {
      uid: demoPayload.uid,
      email: demoPayload.email,
      fullName: demoPayload.fullName,
      role: demoPayload.role,
      authMode: 'DEMO',
    };
    next();
    return;
  }

  const fbActor = await verifyFirebaseIdToken(token);
  if (fbActor) {
    req.actor = fbActor;
    next();
    return;
  }

  res.status(401).json({ error: 'Sessiya muddati tugagan yoki token yaroqsiz.' });
}

export function requireRole(allowed: UserRole[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction): void => {
    if (!req.actor) {
      res.status(401).json({ error: 'Avtorizatsiya talab qilinadi.' });
      return;
    }
    if (!allowed.includes(req.actor.role)) {
      res.status(403).json({ error: 'Uşbu amal uçun sizning rolingizda vakolat mavjud emas.' });
      return;
    }
    next();
  };
}

// Sliding-window in-memory rate limiter
const rateBuckets = new Map<string, number[]>();

export function createRateLimiter(maxRequests: number, windowMs: number, message: string) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `${req.path}:${ip}`;
    const now = Date.now();
    const recent = (rateBuckets.get(key) || []).filter((ts) => now - ts < windowMs);
    if (recent.length >= maxRequests) {
      res.status(429).json({ error: message });
      return;
    }
    recent.push(now);
    rateBuckets.set(key, recent);
    next();
  };
}
