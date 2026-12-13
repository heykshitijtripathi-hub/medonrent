import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { calculateBookingFinancials } from '@/lib/pricing';
import { ensureDatabaseSeeded, mapBookingToClientRecord } from '@/lib/seed';
import {
  getSessionUser,
  isAdminAuthenticated,
  getGuestBookingIds,
  logAuditEvent,
} from '@/lib/auth';

export async function PATCH(
  request: Request,
  context: { params: { bookingId: string } }
) {
  try {
    await ensureDatabaseSeeded();
    const { bookingId } = context.params;
    const body = await request.json();

    const booking = await prisma.booking.findFirst({
      where: {
        OR: [{ bookingNumber: bookingId }, { id: bookingId }],
      },
      include: { listing: true },
    });

    if (!booking) {
      return NextResponse.json({ success: false, error: 'Booking not found' }, { status: 404 });
    }

    const isAdmin = isAdminAuthenticated();
    const sessionUser = getSessionUser();
    const guestIds = getGuestBookingIds();
    const isOwner = Boolean(sessionUser && booking.listing.ownerId === sessionUser.userId);
    const isRenter = Boolean(sessionUser && booking.renterId === sessionUser.userId);
    const isGuestOwner = guestIds.includes(booking.bookingNumber);

    if (!isAdmin && !isOwner && !isRenter && !isGuestOwner) {
      return NextResponse.json({ success: false, error: 'Not authorized to modify this booking' }, { status: 403 });
    }

    const updateData: Record<string, unknown> = {};

    if (typeof body.additionalDays === 'number' && body.additionalDays > 0) {
      const addDays = Math.min(90, Math.round(body.additionalDays));
      const newDuration = booking.durationDays + addDays;
      const fin = calculateBookingFinancials({
        buyerDailyRate: booking.buyerDailyRate,
        commissionPercent: booking.commissionPercent,
        durationDays: newDuration,
        securityDeposit: booking.securityDeposit,
        deliveryFee: booking.porterDeliveryFee,
        consumablesAddon: booking.consumablesAddon,
      });
      const newEndDate = new Date(booking.startDate.getTime() + newDuration * 24 * 60 * 60 * 1000);

      updateData.durationDays = newDuration;
      updateData.endDate = newEndDate;
      updateData.baseRent = fin.baseRent;
      updateData.ownerDailyRate = fin.ownerDailyRate;
      updateData.commissionDaily = fin.commissionDaily;
      updateData.lenderPayoutRent = fin.lenderPayoutRent;
      updateData.platformCommission = fin.platformCommission;
      updateData.totalAmountCharged = fin.totalAmountCharged;
    }

    if (typeof body.orderStatus === 'string') {
      if (!isAdmin && !isOwner) {
        return NextResponse.json(
          { success: false, error: 'Only admin or equipment owner can change order stage.' },
          { status: 403 }
        );
      }
      updateData.orderStatus = body.orderStatus;
      if (body.orderStatus === 'Shipped') updateData.porterStatus = 'IN_TRANSIT';
      if (body.orderStatus === 'Delivered' || body.orderStatus === 'Rental active') {
        updateData.porterStatus = 'DELIVERED';
      }
      if (body.orderStatus === 'Cancelled' || body.orderStatus === 'Completed') {
        await prisma.listing.update({
          where: { id: booking.listingId },
          data: { status: 'Live', isAvailable: true },
        });
      }
    }

    if (body.action === 'REQUEST_RETURN') {
      updateData.orderStatus = 'Return requested';
      updateData.ownerPayoutStatus = 'INSPECTION_PENDING';
    }

    const updated = await prisma.booking.update({
      where: { id: booking.id },
      data: updateData,
      include: {
        listing: { include: { owner: true, bookings: true } },
        escrowTransactions: true,
      },
    });

    await logAuditEvent({
      actorId: isAdmin ? 'admin' : sessionUser?.userId || 'guest',
      actorRole: isAdmin ? 'ADMIN' : sessionUser?.role || 'RENTER',
      action: body.action === 'REQUEST_RETURN' ? 'REQUEST_RETURN' : 'UPDATE_BOOKING',
      entityType: 'BOOKING',
      entityId: booking.bookingNumber,
    });

    return NextResponse.json({
      success: true,
      booking: mapBookingToClientRecord(updated),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Update failed';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
