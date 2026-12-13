import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { ensureDatabaseSeeded, mapBookingToClientRecord } from '@/lib/seed';
import { getSessionUser, logAuditEvent } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await ensureDatabaseSeeded();
    const bookings = await prisma.booking.findMany({
      include: {
        listing: {
          include: { owner: true, bookings: true },
        },
        escrowTransactions: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({
      success: true,
      totalBookings: bookings.length,
      bookings: bookings.map(mapBookingToClientRecord),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to load bookings';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    await ensureDatabaseSeeded();
    const body = await request.json();
    const sessionUser = getSessionUser();

    const {
      listingId,
      startDate,
      durationDays = 5,
      includeConsumables = false,
      fulfilmentMode = 'DELIVERY',
      patientName,
      patientPhone,
      deliveryAddress,
      pincode = '122002',
      city = 'Gurugram',
      paymentMethod = 'UPI',
      prescriptionUploaded = false,
      prescriptionFileName,
    } = body as {
      listingId: string;
      startDate: string;
      durationDays?: number;
      includeConsumables?: boolean;
      fulfilmentMode?: 'DELIVERY' | 'SELF_PICKUP';
      patientName: string;
      patientPhone: string;
      deliveryAddress: string;
      pincode?: string;
      city?: string;
      paymentMethod?: string;
      prescriptionUploaded?: boolean;
      prescriptionFileName?: string;
    };

    if (!listingId || !patientName || !patientPhone || (!deliveryAddress && fulfilmentMode === 'DELIVERY')) {
      return NextResponse.json(
        { success: false, error: 'Missing required booking or delivery details' },
        { status: 400 }
      );
    }

    // Check PIN-code serviceability when delivery is chosen
    if (fulfilmentMode === 'DELIVERY' && pincode) {
      const area = await prisma.serviceArea.findUnique({ where: { pincode: pincode.trim() } });
      if (area && !area.isActive) {
        return NextResponse.json(
          { success: false, error: `PIN code ${pincode} is currently outside active delivery zones.` },
          { status: 400 }
        );
      }
    }

    const listing = await prisma.listing.findUnique({
      where: { id: listingId },
      include: { owner: true, bookings: true },
    });
    if (!listing) {
      return NextResponse.json({ success: false, error: 'Listing not found' }, { status: 404 });
    }

    const reqStart = new Date(startDate || Date.now());
    const reqEnd = new Date(reqStart.getTime() + durationDays * 24 * 60 * 60 * 1000);

    // Prevent overlapping confirmed bookings at individual unit level
    const overlap = listing.bookings.some((b) => {
      if (b.orderStatus === 'Cancelled' || b.orderStatus === 'Completed') return false;
      return reqStart <= b.endDate && reqEnd >= b.startDate;
    });
    if (overlap) {
      return NextResponse.json(
        { success: false, error: 'Selected dates overlap with an existing active booking for this unit.' },
        { status: 400 }
      );
    }

    const config = await prisma.platformConfig.findUnique({ where: { id: 'singleton' } });
    const deliveryFee = fulfilmentMode === 'SELF_PICKUP' ? 0 : config?.standardDeliveryFee ?? 150;

    // Blueprint Financial Rules:
    // Commission (default 15%) applies ONLY to eligible rental charges; excludes deposit & delivery fee.
    const commissionPct = listing.commissionPercent || config?.globalCommissionPct || 15;
    const buyerDaily = listing.dailyRent || Math.round(listing.ownerPricePerDay * (1 + commissionPct / 100));
    const baseRent = buyerDaily * durationDays;
    const platformCommission = Math.round(baseRent * (commissionPct / 100));
    const ownerShareTotal = baseRent - platformCommission;
    const ownerDaily = Math.round(ownerShareTotal / durationDays);
    const commissionDaily = Math.round(platformCommission / durationDays);

    const securityDeposit = listing.securityDeposit;
    const consumablesAddon = includeConsumables ? 199 : 0;
    const totalAmountCharged = baseRent + securityDeposit + consumablesAddon + deliveryFee;

    const bookingNumber = `MOR-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const pickupOtp = Math.floor(1000 + Math.random() * 9000).toString();
    const returnOtp = Math.floor(1000 + Math.random() * 9000).toString();
    const txId = `TXN_RAZORPAY_${Math.floor(1000000 + Math.random() * 9000000)}`;

    const renter = sessionUser
      ? await prisma.user.findUnique({ where: { id: sessionUser.userId } })
      : null;

    const finalRenter =
      renter ||
      (await prisma.user.upsert({
        where: { phoneNumber: patientPhone },
        update: {
          fullName: patientName,
          addressLine: deliveryAddress || 'Self-Pickup',
          pincode,
          city,
        },
        create: {
          phoneNumber: patientPhone,
          fullName: patientName,
          role: 'RENTER',
          roleDesc: 'Patient Family Caregiver',
          isKycVerified: true,
          city,
          pincode,
          addressLine: deliveryAddress || 'Self-Pickup',
        },
      }));

    const created = await prisma.$transaction(async (tx) => {
      const booking = await tx.booking.create({
        data: {
          bookingNumber,
          listingId: listing.id,
          renterId: finalRenter.id,
          patientName,
          patientPhone,
          deliveryAddress:
            fulfilmentMode === 'SELF_PICKUP'
              ? `Self-Pickup from Owner (${listing.locality})`
              : deliveryAddress,
          pincode,
          city,
          fulfilmentMode,
          startDate: reqStart,
          endDate: reqEnd,
          durationDays,
          ownerDailyRate: ownerDaily,
          commissionDaily,
          commissionPercent: commissionPct,
          buyerDailyRate: buyerDaily,
          baseRent,
          securityDeposit,
          consumablesAddon,
          porterDeliveryFee: deliveryFee,
          platformCommission,
          lenderPayoutRent: ownerShareTotal,
          totalAmountCharged,
          ownerAcceptanceStatus: 'PENDING_OWNER',
          orderStatus: 'Confirmed',
          escrowStatus: 'HELD_IN_ESCROW',
          ownerPayoutStatus: 'PENDING_RETURN',
          paymentMethod,
          transactionId: txId,
          porterStatus: fulfilmentMode === 'SELF_PICKUP' ? 'SELF_PICKUP' : 'SCHEDULED',
          pickupOtp,
          returnOtp,
          prescriptionUploaded: Boolean(prescriptionUploaded),
          prescriptionFileName: prescriptionFileName || null,
        },
        include: {
          listing: { include: { owner: true, bookings: true } },
          escrowTransactions: true,
        },
      });

      await tx.escrowTransaction.create({
        data: {
          bookingId: booking.id,
          amount: securityDeposit,
          transactionType: 'SECURITY_DEPOSIT_HOLD',
          beneficiaryType: 'RENTER',
          status: 'HELD',
          gatewayRef: txId,
          notes: `Refundable deposit (₹${securityDeposit}) tracked separately from rental revenue`,
        },
      });

      await tx.listing.update({
        where: { id: listing.id },
        data: { status: 'Booked', isAvailable: false },
      });

      return tx.booking.findUniqueOrThrow({
        where: { id: booking.id },
        include: {
          listing: { include: { owner: true, bookings: true } },
          escrowTransactions: true,
        },
      });
    });

    await logAuditEvent({
      actorId: finalRenter.id,
      actorRole: finalRenter.role,
      action: 'CREATE_BOOKING',
      entityType: 'BOOKING',
      entityId: bookingNumber,
      details: `${fulfilmentMode} • Rent ₹${baseRent} • Commission ${commissionPct}% (₹${platformCommission}) • Deposit ₹${securityDeposit}`,
    });

    return NextResponse.json(
      {
        success: true,
        message: 'Booking confirmed and deposit locked in escrow.',
        booking: mapBookingToClientRecord(created),
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
