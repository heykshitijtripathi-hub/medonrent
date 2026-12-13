import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { ensureDatabaseSeeded, mapBookingToClientRecord } from '@/lib/seed';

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
    });

    if (!booking) {
      return NextResponse.json({ success: false, error: 'Booking not found' }, { status: 404 });
    }

    const updateData: Record<string, unknown> = {};

    if (typeof body.additionalDays === 'number' && body.additionalDays > 0) {
      const newDuration = booking.durationDays + body.additionalDays;
      const extraRent = booking.buyerDailyRate * body.additionalDays;
      const extraOwnerShare = booking.ownerDailyRate * body.additionalDays;
      const extraCommission = booking.commissionDaily * body.additionalDays;
      const newEndDate = new Date(booking.startDate.getTime() + newDuration * 24 * 60 * 60 * 1000);

      updateData.durationDays = newDuration;
      updateData.endDate = newEndDate;
      updateData.baseRent = booking.baseRent + extraRent;
      updateData.lenderPayoutRent = booking.lenderPayoutRent + extraOwnerShare;
      updateData.platformCommission = booking.platformCommission + extraCommission;
      updateData.totalAmountCharged = booking.totalAmountCharged + extraRent;
    }

    if (typeof body.orderStatus === 'string') {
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

    return NextResponse.json({
      success: true,
      booking: mapBookingToClientRecord(updated),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Update failed';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
