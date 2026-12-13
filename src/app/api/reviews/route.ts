import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { ensureDatabaseSeeded } from '@/lib/seed';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await ensureDatabaseSeeded();
    const reviews = await prisma.review.findMany({
      include: {
        author: { select: { fullName: true } },
        booking: { select: { bookingNumber: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({ success: true, reviews });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to fetch reviews';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    await ensureDatabaseSeeded();
    const { bookingId, rating, comment } = await request.json();

    if (!bookingId || !rating || rating < 1 || rating > 5) {
      return NextResponse.json({ success: false, error: 'Invalid bookingId or rating' }, { status: 400 });
    }

    const booking = await prisma.booking.findFirst({
      where: { OR: [{ bookingNumber: bookingId }, { id: bookingId }] },
      include: { listing: { include: { owner: true } } },
    });
    if (!booking) {
      return NextResponse.json({ success: false, error: 'Booking not found' }, { status: 404 });
    }

    const review = await prisma.review.create({
      data: {
        bookingId: booking.id,
        authorId: booking.renterId,
        targetUserId: booking.listing.ownerId,
        rating: Number(rating),
        comment: comment || 'Verified rental experience on MedOnRent.',
      },
    });

    // Recalculate owner's average rating
    const agg = await prisma.review.aggregate({
      where: { targetUserId: booking.listing.ownerId },
      _avg: { rating: true },
      _count: { rating: true },
    });

    if (agg._avg.rating !== null) {
      await prisma.user.update({
        where: { id: booking.listing.ownerId },
        data: {
          averageRating: Math.round(agg._avg.rating * 100) / 100,
          totalReviews: agg._count.rating,
        },
      });
    }

    return NextResponse.json({ success: true, review }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to submit review';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
