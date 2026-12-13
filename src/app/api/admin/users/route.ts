import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { ensureDatabaseSeeded } from '@/lib/seed';
import { isAdminAuthenticated, logAuditEvent } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ success: false, error: 'Admin authentication required' }, { status: 401 });
  }
  try {
    await ensureDatabaseSeeded();
    const users = await prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({
      success: true,
      users: users.map((u) => ({
        id: u.id,
        name: u.fullName,
        role: u.role === 'LENDER' ? 'Owner' : u.role === 'ADMIN' ? 'Admin' : 'Customer',
        phone: u.phoneNumber,
        email: u.email,
        city: u.city,
        idStatus: u.isKycVerified ? 'Verified' : 'Pending Review',
        bankStatus: u.bankAccountNumber ? 'Verified' : 'Active',
        isBlocked: u.isBlocked,
        averageRating: u.averageRating,
        completedRentals: u.completedRentals,
      })),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to fetch users';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ success: false, error: 'Admin authentication required' }, { status: 401 });
  }
  try {
    await ensureDatabaseSeeded();
    const { userId, isBlocked, isKycVerified } = await request.json();

    if (!userId) {
      return NextResponse.json({ success: false, error: 'Missing userId' }, { status: 400 });
    }

    const updateData: Record<string, unknown> = {};
    if (typeof isBlocked === 'boolean') updateData.isBlocked = isBlocked;
    if (typeof isKycVerified === 'boolean') {
      updateData.isKycVerified = isKycVerified;
      updateData.kycVerifiedAt = isKycVerified ? new Date() : null;
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: updateData,
    });

    await logAuditEvent({
      actorId: 'admin',
      actorRole: 'ADMIN',
      action: typeof isBlocked === 'boolean' ? (isBlocked ? 'BLOCK_USER' : 'UNBLOCK_USER') : 'VERIFY_USER_KYC',
      entityType: 'USER',
      entityId: updated.id,
      details: updated.fullName,
    });

    return NextResponse.json({
      success: true,
      user: {
        id: updated.id,
        name: updated.fullName,
        role: updated.role === 'LENDER' ? 'Owner' : 'Customer',
        phone: updated.phoneNumber,
        idStatus: updated.isKycVerified ? 'Verified' : 'Pending Review',
        bankStatus: updated.bankAccountNumber ? 'Verified' : 'Active',
        isBlocked: updated.isBlocked,
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to update user';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
