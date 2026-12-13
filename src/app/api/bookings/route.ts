import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { calculateBookingFinancials } from '@/lib/pricing';
import { ensureDatabaseSeeded, mapBookingToClientRecord } from '@/lib/seed';
import {
  getSessionUser,
  isAdminAuthenticated,
  getGuestBookingIds,
  createGuestBookingsToken,
  GUEST_BOOKINGS_COOKIE_NAME,
  logAuditEvent,
} from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await ensureDatabaseSeeded();
    const isAdmin = isAdminAuthenticated();
    const sessionUser = getSessionUser();
    const guestBookingIds = getGuestBookingIds();

    let whereClause: Record<string, unknown> | undefined;
    if (isAdmin) {
      whereClause = undefined; // Super-admin sees all orders
    } else if (sessionUser?.role === 'LENDER') {
      whereClause = {
        OR: [
          { listing: { ownerId: sessionUser.userId } },
          { renterId: sessionUser.userId },
          ...(guestBookingIds.length > 0 ? [{ bookingNumber: { in: guestBookingIds } }] : []),
        ],
      };
    } else if (sessionUser) {
      whereClause = {
        OR: [
          { renterId: sessionUser.userId },
          ...(guestBookingIds.length > 0 ? [{ bookingNumber: { in: guestBookingIds } }] : []),
        ],
      };
    } else if (guestBookingIds.length > 0) {
      whereClause = { bookingNumber: { in: guestBookingIds } };
    } else {
      return NextResponse.json({
        success: true,
        totalBookings: 0,
        bookings: [],
      });
    }

    const bookings = await prisma.booking.findMany({
      where: whereClause,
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
    const existingGuestIds = getGuestBookingIds();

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

    if (!listingId || !patientName?.trim() || !patientPhone?.trim() || (!deliveryAddress?.trim() && fulfilmentMode === 'DELIVERY')) {
      return NextResponse.json(
        { success: false, error: 'Missing required booking or delivery details' },
        { status: 400 }
      );
    }

    const cleanPin = String(pincode || '').trim();
    if (fulfilmentMode === 'DELIVERY') {
      if (!/^\d{6}$/.test(cleanPin)) {
        return NextResponse.json(
          { success: false, error: 'Please enter a valid 6-digit Delhi NCR PIN code for doorstep delivery.' },
          { status: 400 }
        );
      }
      const area = await prisma.serviceArea.findUnique({ where: { pincode: cleanPin } });
      if (!area || !area.isActive) {
        return NextResponse.json(
          {
            success: false,
            error: `PIN code ${cleanPin} is outside active courier zones. You can select Free Self-Pickup or enter a supported Delhi NCR PIN.`,
          },
          { status: 400 }
        );
      }
    }

    const listing = await prisma.listing.findUnique({
      where: { id: listingId },
      include: { owner: true },
    });
    if (!listing) {
      return NextResponse.json({ success: false, error: 'Listing not found' }, { status: 404 });
    }
    if (listing.status !== 'Live') {
      return NextResponse.json(
        { success: false, error: 'This equipment unit is currently unavailable for new bookings.' },
        { status: 409 }
      );
    }

    const safeDays = Math.max(1, Math.min(365, Math.round(Number(durationDays) || 5)));
    const reqStart = new Date(startDate || Date.now());
    const reqEnd = new Date(reqStart.getTime() + safeDays * 24 * 60 * 60 * 1000);

    const config = await prisma.platformConfig.findUnique({ where: { id: 'singleton' } });
    const deliveryFee = fulfilmentMode === 'SELF_PICKUP' ? 0 : config?.standardDeliveryFee ?? 150;
    const commissionPct = listing.commissionPercent || config?.globalCommissionPct || 15;
    const buyerDaily =
      listing.dailyRent || Math.round(listing.ownerPricePerDay * (1 + commissionPct / 100));

    const fin = calculateBookingFinancials({
      buyerDailyRate: buyerDaily,
      commissionPercent: commissionPct,
      durationDays: safeDays,
      securityDeposit: listing.securityDeposit,
      deliveryFee,
      consumablesAddon: includeConsumables ? 199 : 0,
    });

    const bookingNumber = `MOR-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const pickupOtp = Math.floor(1000 + Math.random() * 9000).toString();
    const returnOtp = Math.floor(1000 + Math.random() * 9000).toString();
    const txId = `TXN_MOR_${Date.now().toString().slice(-6)}${Math.floor(100 + Math.random() * 900)}`;

    const renter = sessionUser
      ? await prisma.user.findUnique({ where: { id: sessionUser.userId } })
      : null;

    const finalRenter =
      renter ||
      (await prisma.user.upsert({
        where: { phoneNumber: patientPhone.trim() },
        update: {
          fullName: patientName.trim(),
          addressLine: deliveryAddress?.trim() || 'Self-Pickup',
          pincode: cleanPin || '122002',
          city,
        },
        create: {
          phoneNumber: patientPhone.trim(),
          fullName: patientName.trim(),
          role: 'RENTER',
          roleDesc: 'Patient Family Caregiver',
          isKycVerified: true,
          city,
          pincode: cleanPin || '122002',
          addressLine: deliveryAddress?.trim() || 'Self-Pickup',
        },
      }));

    const created = await prisma.$transaction(async (tx) => {
      // Atomic overlap + unit status guard inside transaction
      const activeConflicts = await tx.booking.findMany({
        where: {
          listingId: listing.id,
          orderStatus: { notIn: ['Cancelled', 'Completed'] },
          startDate: { lte: reqEnd },
          endDate: { gte: reqStart },
        },
        select: { id: true },
      });
      if (activeConflicts.length > 0) {
        throw new Error('DATE_CONFLICT');
      }

      const claimed = await tx.listing.updateMany({
        where: { id: listing.id, status: 'Live' },
        data: { status: 'Booked', isAvailable: false },
      });
      if (claimed.count === 0) {
        throw new Error('UNIT_UNAVAILABLE');
      }

      const booking = await tx.booking.create({
        data: {
          bookingNumber,
          listingId: listing.id,
          renterId: finalRenter.id,
          patientName: patientName.trim(),
          patientPhone: patientPhone.trim(),
          deliveryAddress:
            fulfilmentMode === 'SELF_PICKUP'
              ? `Self-Pickup from Owner (${listing.locality})`
              : deliveryAddress.trim(),
          pincode: cleanPin || listing.pincode,
          city,
          fulfilmentMode,
          startDate: reqStart,
          endDate: reqEnd,
          durationDays: safeDays,
          ownerDailyRate: fin.ownerDailyRate,
          commissionDaily: fin.commissionDaily,
          commissionPercent: fin.commissionPercent,
          buyerDailyRate: fin.buyerDailyRate,
          baseRent: fin.baseRent,
          securityDeposit: fin.securityDeposit,
          consumablesAddon: fin.consumablesAddon,
          porterDeliveryFee: fin.porterDeliveryFee,
          platformCommission: fin.platformCommission,
          lenderPayoutRent: fin.lenderPayoutRent,
          totalAmountCharged: fin.totalAmountCharged,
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
      });

      await tx.escrowTransaction.create({
        data: {
          bookingId: booking.id,
          amount: fin.securityDeposit,
          transactionType: 'SECURITY_DEPOSIT_HOLD',
          beneficiaryType: 'RENTER',
          status: 'HELD',
          gatewayRef: txId,
          notes: `Refundable deposit (₹${fin.securityDeposit}) held separately from rental revenue`,
        },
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
      details: `${fulfilmentMode} • Rent ₹${fin.baseRent} • Commission ${fin.commissionPercent}% (₹${fin.platformCommission}) • Deposit ₹${fin.securityDeposit}`,
    });

    const response = NextResponse.json(
      {
        success: true,
        message: 'Booking confirmed and deposit locked in escrow.',
        booking: mapBookingToClientRecord(created),
      },
      { status: 201 }
    );

    const guestCookieToken = createGuestBookingsToken(existingGuestIds, bookingNumber);
    response.cookies.set(GUEST_BOOKINGS_COOKIE_NAME, guestCookieToken, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 30 * 24 * 60 * 60,
    });

    return response;
  } catch (error: unknown) {
    if (error instanceof Error && error.message === 'DATE_CONFLICT') {
      return NextResponse.json(
        { success: false, error: 'Selected dates overlap with an existing active booking for this unit.' },
        { status: 409 }
      );
    }
    if (error instanceof Error && error.message === 'UNIT_UNAVAILABLE') {
      return NextResponse.json(
        { success: false, error: 'This equipment was just booked by another customer.' },
        { status: 409 }
      );
    }
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
