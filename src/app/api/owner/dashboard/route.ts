import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { ensureDatabaseSeeded, mapBookingToClientRecord, mapListingToEquipmentItem } from '@/lib/seed';
import { getSessionUser, logAuditEvent } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await ensureDatabaseSeeded();
    const session = getSessionUser();
    if (!session || session.role !== 'LENDER') {
      return NextResponse.json(
        { success: false, error: 'Equipment Owner sign-in required' },
        { status: 401 }
      );
    }

    const dbUser = await prisma.user.findUnique({ where: { id: session.userId } });
    // Fetch listings owned by this user (plus if they signed in via partner email, show their listings; for newly created owner accounts show their created listings)
    const listings = await prisma.listing.findMany({
      where: { ownerId: session.userId },
      include: { owner: true, bookings: true },
      orderBy: { createdAt: 'desc' },
    });

    const bookings = await prisma.booking.findMany({
      where: { listing: { ownerId: session.userId } },
      include: {
        listing: { include: { owner: true, bookings: true } },
        escrowTransactions: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({
      success: true,
      owner: dbUser
        ? {
            id: dbUser.id,
            name: dbUser.fullName,
            email: dbUser.email,
            isKycVerified: dbUser.isKycVerified,
            bankAccount: dbUser.bankAccountNumber,
            bankIfsc: dbUser.bankIfsc,
          }
        : null,
      listings: listings.map(mapListingToEquipmentItem),
      bookings: bookings.map(mapBookingToClientRecord),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to load owner dashboard';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    await ensureDatabaseSeeded();
    const session = getSessionUser();
    if (!session || session.role !== 'LENDER') {
      return NextResponse.json(
        { success: false, error: 'Equipment Owner sign-in required' },
        { status: 401 }
      );
    }

    const body = await request.json();

    // Owner booking acceptance / rejection
    if (body.bookingId && body.ownerAcceptanceStatus) {
      const booking = await prisma.booking.findFirst({
        where: { OR: [{ bookingNumber: body.bookingId }, { id: body.bookingId }] },
        include: { listing: true },
      });
      if (!booking || booking.listing.ownerId !== session.userId) {
        return NextResponse.json({ success: false, error: 'Booking not found for this owner' }, { status: 403 });
      }

      const nextAcceptance = body.ownerAcceptanceStatus === 'REJECTED' ? 'REJECTED' : 'ACCEPTED';
      const updated = await prisma.booking.update({
        where: { id: booking.id },
        data: {
          ownerAcceptanceStatus: nextAcceptance,
          orderStatus: nextAcceptance === 'REJECTED' ? 'Cancelled' : 'Processing',
        },
        include: {
          listing: { include: { owner: true, bookings: true } },
          escrowTransactions: true,
        },
      });

      if (nextAcceptance === 'REJECTED') {
        await prisma.listing.update({
          where: { id: booking.listingId },
          data: { status: 'Live', isAvailable: true },
        });
      }

      await logAuditEvent({
        actorId: session.userId,
        actorRole: 'LENDER',
        action: `OWNER_${nextAcceptance}_BOOKING`,
        entityType: 'BOOKING',
        entityId: booking.bookingNumber,
      });

      return NextResponse.json({
        success: true,
        booking: mapBookingToClientRecord(updated),
      });
    }

    // Owner maintenance / sanitization log update
    if (body.listingId && body.maintenanceStatus) {
      const listing = await prisma.listing.findUnique({ where: { id: body.listingId } });
      if (!listing || listing.ownerId !== session.userId) {
        return NextResponse.json({ success: false, error: 'Listing not found for this owner' }, { status: 403 });
      }
      const updatedListing = await prisma.listing.update({
        where: { id: listing.id },
        data: {
          maintenanceStatus: body.maintenanceStatus,
          status: body.maintenanceStatus === 'OPERATIONAL' ? 'Live' : 'Paused',
          isAvailable: body.maintenanceStatus === 'OPERATIONAL',
        },
        include: { owner: true, bookings: true },
      });
      return NextResponse.json({
        success: true,
        listing: mapListingToEquipmentItem(updatedListing),
      });
    }

    return NextResponse.json({ success: false, error: 'Invalid owner action' }, { status: 400 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Owner update failed';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
