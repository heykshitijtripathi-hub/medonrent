import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getSessionUser, USER_COOKIE_NAME } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = getSessionUser();
  if (!session) {
    return NextResponse.json({ success: true, user: null });
  }

  const user = await prisma.user.findUnique({ where: { id: session.userId } });
  if (!user || user.isBlocked) {
    return NextResponse.json({ success: true, user: null });
  }

  return NextResponse.json({
    success: true,
    user: {
      id: user.id,
      name: user.fullName,
      email: user.email || session.email,
      role: user.role,
      avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(user.fullName)}&background=007791&color=fff&bold=true`,
      isGoogleVerified: true,
      isKycVerified: user.isKycVerified,
    },
  });
}

export async function DELETE() {
  const response = NextResponse.json({ success: true });
  response.cookies.set(USER_COOKIE_NAME, '', {
    httpOnly: true,
    path: '/',
    maxAge: 0,
  });
  return response;
}
