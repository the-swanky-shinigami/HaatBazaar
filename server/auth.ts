import { Context, Next } from 'hono';
import { sign, verify } from 'hono/jwt';
import { AppEnv, SellerJwtPayload } from './types';

export const SELLER_JWT_TTL_SECONDS = 30 * 24 * 60 * 60; // 30 days

/**
 * Generate a cryptographically random 16-byte hex salt (Workers-compatible Web Crypto).
 */
export function generateSalt(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Hash a seller PIN with a per-user salt using Web Crypto SHA-256.
 */
export async function hashPin(pin: string, salt: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(`${pin}${salt}`);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Constant-time string comparison to reduce timing leakage on hash/secret checks.
 */
export function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i++) {
    mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return mismatch === 0;
}

/**
 * Normalize Indian 10-digit mobile numbers (strips spaces, +, leading 91 or 0).
 */
export function normalizeIndianPhone(rawPhone: string): string {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  return digits;
}

/**
 * Strip sensitive credentials before sending a shop record to clients.
 */
export function sanitizeShop<T extends Record<string, any>>(
  shop: T | null
): Omit<T, 'pin_hash' | 'pin_salt'> | null {
  if (!shop) return null;
  const { pin_hash: _hash, pin_salt: _salt, ...safeShop } = shop;
  return safeShop;
}

/**
 * Sign a 30-day seller JWT using hono/jwt (Edge runtime compatible).
 */
export async function signSellerToken(
  shopId: string,
  phone: string,
  jwtSecret: string
): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const payload: SellerJwtPayload = {
    sub: shopId,
    phone,
    role: 'seller',
    iat: now,
    exp: now + SELLER_JWT_TTL_SECONDS,
  };
  return sign(payload, jwtSecret, 'HS256');
}

/**
 * Middleware that verifies Seller Bearer JWT and attaches payload to c.get('seller').
 */
export async function sellerAuth(c: Context<AppEnv>, next: Next) {
  const authHeader = c.req.header('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return c.json({ error: 'Authentication required. Please log in.' }, 401);
  }

  const jwtSecret = c.env.JWT_SECRET;
  if (!jwtSecret) {
    return c.json(
      { error: 'Server configuration error: JWT_SECRET environment variable is not set.' },
      500
    );
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return c.json({ error: 'Authentication token is empty.' }, 401);
  }

  try {
    const payload = await verify(token, jwtSecret, 'HS256');
    if (!payload || payload.role !== 'seller' || typeof payload.sub !== 'string') {
      return c.json({ error: 'Invalid seller token.' }, 401);
    }
    c.set('seller', payload as unknown as SellerJwtPayload);
    await next();
  } catch {
    return c.json({ error: 'Session expired or invalid. Please log in again.' }, 401);
  }
}
