import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { ensureDatabaseSeeded, mapListingToEquipmentItem } from '@/lib/seed';
import { getSessionUser, isAdminAuthenticated, logAuditEvent } from '@/lib/auth';

export async function PATCH(
  request: Request,
  context: { params: { id: string } }
) {
  try {
    await ensureDatabaseSeeded();
    const { id } = context.params;
    const body = await request.json();
    const isAdmin = isAdminAuthenticated();
    const sessionUser = getSessionUser();

    const existing = await prisma.listing.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ success: false, error: 'Listing not found' }, { status: 404 });
    }

    // Role enforcement: approving/rejecting listings requires Admin; pausing/unpausing own listing allowed for owner
    const isAdminAction =
      body.status === 'Live' && existing.status === 'Pending approval' ||
      body.status === 'Rejected' ||
      typeof body.purchaseInvoiceVerified === 'boolean';

    if (isAdminAction && !isAdmin) {
      return NextResponse.json({ success: false, error: 'Admin authentication required' }, { status: 401 });
    }

    if (!isAdmin && (!sessionUser || (sessionUser.role !== 'LENDER' && existing.ownerId !== sessionUser.userId))) {
      return NextResponse.json({ success: false, error: 'Unauthorized listing update' }, { status: 403 });
    }

    const updateData: Record<string, unknown> = {};

    if (typeof body.status === 'string') {
      updateData.status = body.status;
      updateData.isAvailable = body.status === 'Live';
      if (body.status === 'Live') {
        updateData.purchaseInvoiceVerified = true;
        updateData.rejectionReason = null;
      }
    }
    if (typeof body.rejectionReason === 'string') {
      updateData.rejectionReason = body.rejectionReason;
    }
    if (typeof body.purchaseInvoiceVerified === 'boolean') {
      updateData.purchaseInvoiceVerified = body.purchaseInvoiceVerified;
    }
    if (typeof body.ownerPricePerDay === 'number' && body.ownerPricePerDay > 0) {
      const pct = typeof body.commissionPercent === 'number' ? body.commissionPercent : existing.commissionPercent;
      const dailyRent = Math.round(body.ownerPricePerDay * (1 + pct / 100));
      updateData.ownerPricePerDay = body.ownerPricePerDay;
      updateData.commissionPercent = pct;
      updateData.dailyRent = dailyRent;
      updateData.monthlyRent = Math.round(dailyRent * 30 * 0.75);
    }

    const updated = await prisma.listing.update({
      where: { id },
      data: updateData,
      include: { owner: true, bookings: true },
    });

    await logAuditEvent({
      actorId: isAdmin ? 'admin' : sessionUser?.userId || 'owner',
      actorRole: isAdmin ? 'ADMIN' : 'LENDER',
      action: `LISTING_STATUS_${String(updated.status).toUpperCase()}`,
      entityType: 'LISTING',
      entityId: updated.id,
      details: updated.rejectionReason || updated.title,
    });

    return NextResponse.json({
      success: true,
      listing: mapListingToEquipmentItem(updated),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Update failed';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: { id: string } }
) {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ success: false, error: 'Admin authentication required' }, { status: 401 });
  }
  try {
    await ensureDatabaseSeeded();
    const { id } = context.params;
    await prisma.listing.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Delete failed';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
