import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { ensureDatabaseSeeded } from '@/lib/seed';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await ensureDatabaseSeeded();
    const addresses = await prisma.savedAddress.findMany({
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
    const { label, recipient, phone, addressLine, locality, city = 'Delhi NCR', pincode } =
      await request.json();

    if (!recipient || !phone || !addressLine || !pincode) {
      return NextResponse.json({ success: false, error: 'Missing required address fields' }, { status: 400 });
    }

    const user = await prisma.user.findFirst({ where: { role: 'RENTER' } });
    if (!user) {
      return NextResponse.json({ success: false, error: 'Default renter not found' }, { status: 404 });
    }

    const address = await prisma.savedAddress.create({
      data: {
        userId: user.id,
        label: label || 'Care Location',
        recipient,
        phone,
        addressLine,
        locality: locality || addressLine,
        city,
        pincode,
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
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ success: false, error: 'Missing address id' }, { status: 400 });
    }
    await prisma.savedAddress.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to delete address';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
