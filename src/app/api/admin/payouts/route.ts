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
    const { bookingId } = await request.json();

    if (!bookingId) {
      return NextResponse.json({ success: false, error: 'Missing bookingId' }, { status: 400 });
    }

    const booking = await prisma.booking.findFirst({
      where: { OR: [{ bookingNumber: bookingId }, { id: bookingId }] },
    });
    if (!booking) {
      return NextResponse.json({ success: false, error: 'Booking not found' }, { status: 404 });
    }

    const utr = `NEFT-HDFC-${Math.floor(10000000 + Math.random() * 90000000)}`;
    const now = new Date();

    const updated = await prisma.$transaction(async (tx) => {
      const b = await tx.booking.update({
        where: { id: booking.id },
        data: {
          ownerPayoutStatus: 'PAID',
          ownerPayoutUtr: utr,
          escrowStatus: 'RELEASED_TO_LENDER',
        },
        include: {
          listing: { include: { owner: true, bookings: true } },
          escrowTransactions: true,
        },
      });

      await tx.escrowTransaction.create({
        data: {
          bookingId: booking.id,
          amount: booking.lenderPayoutRent,
          transactionType: 'RENT_SPLIT_PAYOUT',
          beneficiaryType: 'LENDER',
          status: 'SETTLED',
          gatewayRef: utr,
          settledAt: now,
          notes: `Owner payout disbursed via NEFT (${utr})`,
        },
      });

      await tx.escrowTransaction.create({
        data: {
          bookingId: booking.id,
          amount: booking.platformCommission,
          transactionType: 'PLATFORM_FEE_COLLECTION',
          beneficiaryType: 'PLATFORM',
          status: 'SETTLED',
          gatewayRef: `FEE-${booking.bookingNumber}`,
          settledAt: now,
          notes: `Platform commission (${booking.commissionPercent}%)`,
        },
      });

      return b;
    });

    await logAuditEvent({
      actorId: 'admin',
      actorRole: 'ADMIN',
      action: 'DISBURSE_OWNER_PAYOUT',
      entityType: 'BOOKING',
      entityId: updated.bookingNumber,
      details: `Amount ₹${updated.lenderPayoutRent} • UTR ${utr}`,
    });

    return NextResponse.json({
      success: true,
      utr,
      booking: mapBookingToClientRecord(updated),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Payout release failed';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
