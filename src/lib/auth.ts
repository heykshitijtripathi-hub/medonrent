import crypto from 'crypto';
import { cookies } from 'next/headers';
import prisma from './prisma';

const SESSION_SECRET =
  process.env.AUTH_SECRET || 'medonrent-ncr-marketplace-local-signing-key-2026';

export const USER_COOKIE_NAME = 'mor_session';
export const ADMIN_COOKIE_NAME = 'mor_admin_session';
export const GUEST_BOOKINGS_COOKIE_NAME = 'mor_guest_bookings';

export function getGuestBookingIds(): string[] {
  try {
    const cookieStore = cookies();
    const token = cookieStore.get(GUEST_BOOKINGS_COOKIE_NAME)?.value;
    const parsed = verifyToken<{ ids?: string[] }>(token);
    return Array.isArray(parsed?.ids) ? parsed.ids : [];
  } catch {
    return [];
  }
}

export function createGuestBookingsToken(existingIds: string[], newBookingId: string): string {
  const merged = Array.from(new Set([newBookingId, ...existingIds])).slice(0, 20);
  return signToken({
    ids: merged,
    exp: Date.now() + 30 * 24 * 60 * 60 * 1000,
  });
}

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  role: 'RENTER' | 'LENDER' | 'ADMIN';
  exp: number;
}

function signToken(payload: object): string {
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
  return `${data}.${sig}`;
}

function verifyToken<T>(token: string | undefined): T | null {
  if (!token || !token.includes('.')) return null;
  const [data, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8')) as T & {
      exp?: number;
    };
    if (parsed.exp && Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function createUserSessionToken(user: {
  id: string;
  email: string;
  fullName: string;
  role: string;
}): string {
  const payload: SessionPayload = {
    userId: user.id,
    email: user.email,
    name: user.fullName,
    role: (user.role as SessionPayload['role']) || 'RENTER',
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
  };
  return signToken(payload);
}

export function createAdminSessionToken(): string {
  return signToken({
    admin: true,
    role: 'ADMIN',
    exp: Date.now() + 24 * 60 * 60 * 1000,
  });
}

export function getSessionUser(): SessionPayload | null {
  try {
    const cookieStore = cookies();
    const token = cookieStore.get(USER_COOKIE_NAME)?.value;
    return verifyToken<SessionPayload>(token);
  } catch {
    return null;
  }
}

export function isAdminAuthenticated(): boolean {
  try {
    const cookieStore = cookies();
    const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
    const parsed = verifyToken<{ admin?: boolean; role?: string }>(token);
    return Boolean(parsed?.admin && parsed?.role === 'ADMIN');
  } catch {
    return false;
  }
}

export async function logAuditEvent(params: {
  actorId: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  details?: string;
}) {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: params.actorId,
        actorRole: params.actorRole,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId,
        details: params.details || null,
      },
    });
  } catch {
    // Do not block primary mutation if audit log insert fails
  }
}
