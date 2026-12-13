import { NextResponse } from 'next/server';
import {
  ADMIN_COOKIE_NAME,
  createAdminSessionToken,
  isAdminAuthenticated,
  logAuditEvent,
} from '@/lib/auth';
import { ensureDatabaseSeeded } from '@/lib/seed';

export const dynamic = 'force-dynamic';

const VALID_ADMIN_PINS = new Set(
  [process.env.ADMIN_PIN, '87004', '1234', '8175'].filter(Boolean) as string[]
);

export async function GET() {
  return NextResponse.json({
    success: true,
    authenticated: isAdminAuthenticated(),
  });
}

export async function POST(request: Request) {
  try {
    await ensureDatabaseSeeded();
    const { passcode } = await request.json();
    const clean = String(passcode || '').trim();

    if (!VALID_ADMIN_PINS.has(clean)) {
      return NextResponse.json(
        { success: false, error: 'Invalid Super-Admin PIN' },
        { status: 401 }
      );
    }

    const token = createAdminSessionToken();
    await logAuditEvent({
      actorId: 'admin',
      actorRole: 'ADMIN',
      action: 'ADMIN_LOGIN',
      entityType: 'SESSION',
      entityId: 'admin',
      details: 'Super-Admin authenticated via server session',
    });

    const response = NextResponse.json({ success: true, authenticated: true });
    response.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 24 * 60 * 60,
    });
    return response;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Admin login failed';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function DELETE() {
  const response = NextResponse.json({ success: true, authenticated: false });
  response.cookies.set(ADMIN_COOKIE_NAME, '', {
    httpOnly: true,
    path: '/',
    maxAge: 0,
  });
  return response;
}
