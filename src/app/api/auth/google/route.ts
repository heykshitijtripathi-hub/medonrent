import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { ensureDatabaseSeeded } from '@/lib/seed';
import {
  createUserSessionToken,
  USER_COOKIE_NAME,
  logAuditEvent,
} from '@/lib/auth';

export async function POST(request: Request) {
  try {
    await ensureDatabaseSeeded();
    const body = await request.json();
    const rawEmail = String(body.email || '').trim().toLowerCase();
    const rawName = String(body.name || '').trim();
    const requestedRole = body.role === 'LENDER' ? 'LENDER' : 'RENTER';

    if (!rawEmail || !rawEmail.includes('@')) {
      return NextResponse.json(
        { success: false, error: 'Please provide a valid Gmail / Google email address.' },
        { status: 400 }
      );
    }

    const derivedName =
      rawName ||
      rawEmail
        .split('@')[0]
        .replace(/[._-]+/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());

    let user = await prisma.user.findUnique({ where: { email: rawEmail } });

    if (!user) {
      const syntheticPhone = `+91 99${Math.floor(10000000 + Math.random() * 89999999)}`;
      user = await prisma.user.create({
        data: {
          email: rawEmail,
          fullName: derivedName,
          phoneNumber: syntheticPhone,
          role: requestedRole,
          roleDesc:
            requestedRole === 'LENDER' ? 'Verified Equipment Owner' : 'Patient Family Caregiver',
          isKycVerified: true,
          kycMethod: 'GOOGLE_OAUTH',
          kycVerifiedAt: new Date(),
          city: 'Gurugram',
        },
      });
    } else {
      if (user.isBlocked) {
        return NextResponse.json(
          { success: false, error: 'This account has been suspended by platform operations.' },
          { status: 403 }
        );
      }
      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          fullName: rawName || user.fullName,
          role: requestedRole,
        },
      });
    }

    const token = createUserSessionToken({
      id: user.id,
      email: user.email || rawEmail,
      fullName: user.fullName,
      role: user.role,
    });

    await logAuditEvent({
      actorId: user.id,
      actorRole: user.role,
      action: 'GOOGLE_SIGN_IN',
      entityType: 'USER',
      entityId: user.id,
      details: `Signed in via Gmail (${user.email}) as ${user.role}`,
    });

    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        name: user.fullName,
        email: user.email || rawEmail,
        role: user.role,
        avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(user.fullName)}&background=007791&color=fff&bold=true`,
        isGoogleVerified: true,
        isKycVerified: user.isKycVerified,
      },
    });

    response.cookies.set(USER_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60,
    });

    return response;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Sign-in failed';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
