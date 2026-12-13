import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { ensureDatabaseSeeded, mapBookingToClientRecord } from '@/lib/seed';
import { isAdminAuthenticated, logAuditEvent } from '@/lib/auth';

export async function POST(request: Request) {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ success: false, error: 'Admin authentication required' }, { status: 401 });
  }
  try {
    await ensureDatabaseSeeded();
    const body = await request.json();
    const { bookingId, conditionConfirmed = true, deductionAmount = 0 } = body;

    if (!bookingId) {
      return NextResponse.json(
        { success: false, error: 'Missing bookingId parameter' },
        { status: 400 }
      );
    }

    const booking = await prisma.booking.findFirst({
      where: { OR: [{ bookingNumber: bookingId }, { id: bookingId }] },
      include: { listing: { include: { owner: true } } },
    });

    if (!booking) {
      return NextResponse.json({ success: false, error: 'Booking not found' }, { status: 404 });
    }

    const safeDeduction = Math.max(0, Math.min(Number(deductionAmount) || 0, booking.securityDeposit));
    const refundAmount = conditionConfirmed ? booking.securityDeposit - safeDeduction : 0;
    const refundRef = `UPI-REF-${Math.floor(100000 + Math.random() * 900000)}`;
    const now = new Date();

    const updated = await prisma.$transaction(async (tx) => {
      const b = await tx.booking.update({
        where: { id: booking.id },
        data: {
          orderStatus: 'Completed',
          escrowStatus: safeDeduction > 0 ? 'PARTIALLY_RELEASED' : 'REFUNDED_TO_RENTER',
          damageDeduction: safeDeduction,
          depositRefunded: refundAmount,
          ownerPayoutStatus: 'READY_FOR_RELEASE',
        },
        include: {
          listing: { include: { owner: true, bookings: true } },
          escrowTransactions: true,
        },
      });

      await tx.escrowTransaction.create({
        data: {
          bookingId: booking.id,
          amount: refundAmount,
          transactionType: 'DEPOSIT_REFUND',
          beneficiaryType: 'RENTER',
          status: 'SETTLED',
          gatewayRef: refundRef,
          settledAt: now,
          notes:
            safeDeduction > 0
              ? `Refunded ₹${refundAmount} after ₹${safeDeduction} inspection deduction`
              : `100% security deposit (₹${refundAmount}) refunded upon clean inspection`,
        },
      });

      await tx.listing.update({
        where: { id: booking.listingId },
        data: { status: 'Live', isAvailable: true },
      });

      await tx.user.update({
        where: { id: booking.listing.ownerId },
        data: { completedRentals: { increment: 1 } },
      });

      return b;
    });

    await logAuditEvent({
      actorId: 'admin',
      actorRole: 'ADMIN',
      action: 'ESCROW_INSPECTION_SETTLED',
      entityType: 'BOOKING',
      entityId: updated.bookingNumber,
      details: `Refunded ₹${refundAmount} • Deduction ₹${safeDeduction} • Ref ${refundRef}`,
    });

    return NextResponse.json({
      success: true,
      bookingId: updated.bookingNumber,
      booking: mapBookingToClientRecord(updated),
      status: 'ESCROW_RELEASED_AND_SETTLED',
      settlementDetails: {
        timestamp: now.toISOString(),
        conditionConfirmed,
        deductionAmount: safeDeduction,
        renterRefund: {
          status: 'REFUND_PROCESSED_INSTANT',
          amount: refundAmount,
          utrReference: refundRef,
          destination: updated.paymentMethod,
        },
        lenderPayout: {
          status: 'READY_FOR_RELEASE',
          amount: updated.lenderPayoutRent,
        },
        platformFeeRetained: updated.platformCommission,
      },
      message: 'Inspection complete. Security deposit refund processed and unit restored to LIVE.',
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
