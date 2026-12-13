import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { ensureDatabaseSeeded } from '@/lib/seed';
import { getSessionUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await ensureDatabaseSeeded();
    const sessionUser = getSessionUser();
    if (!sessionUser) {
      return NextResponse.json({ success: true, addresses: [] });
    }

    const addresses = await prisma.savedAddress.findMany({
      where: { userId: sessionUser.userId },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });
    return NextResponse.json({ success: true, addresses });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to load addresses';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    await ensureDatabaseSeeded();
    const sessionUser = getSessionUser();
    if (!sessionUser) {
      return NextResponse.json(
        { success: false, error: 'Please sign in with Gmail to save delivery addresses.' },
        { status: 401 }
      );
    }

    const { label, recipient, phone, addressLine, locality, city = 'Delhi NCR', pincode } =
      await request.json();

    if (!recipient || !phone || !addressLine || !pincode) {
      return NextResponse.json({ success: false, error: 'Missing required address fields' }, { status: 400 });
    }

    const address = await prisma.savedAddress.create({
      data: {
        userId: sessionUser.userId,
        label: label || 'Home',
        recipient,
        phone,
        addressLine,
        locality: locality || addressLine,
        city,
        pincode: String(pincode).trim(),
        isDefault: false,
      },
    });

    return NextResponse.json({ success: true, address }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to save address';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    await ensureDatabaseSeeded();
    const sessionUser = getSessionUser();
    if (!sessionUser) {
      return NextResponse.json({ success: false, error: 'Sign-in required' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ success: false, error: 'Missing address id' }, { status: 400 });
    }

    const deleted = await prisma.savedAddress.deleteMany({
      where: { id, userId: sessionUser.userId },
    });
    if (deleted.count === 0) {
      return NextResponse.json({ success: false, error: 'Address not found' }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to delete address';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
