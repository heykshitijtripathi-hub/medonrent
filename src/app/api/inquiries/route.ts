import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { ensureDatabaseSeeded } from '@/lib/seed';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await ensureDatabaseSeeded();
    const inquiries = await prisma.inquiry.findMany({
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({
      success: true,
      inquiries,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to fetch inquiries';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    await ensureDatabaseSeeded();
    const body = await request.json();
    const { type = 'CALLBACK', name, phone, city, equipment, message, prescriptionFileName } = body;

    if (!name || !phone) {
      return NextResponse.json(
        { success: false, error: 'Name and phone number are required' },
        { status: 400 }
      );
    }

    const inquiry = await prisma.inquiry.create({
      data: {
        type,
        name,
        phone,
        city: city || null,
        equipment: equipment || null,
        message: message || null,
        prescriptionFileName: prescriptionFileName || null,
        status: 'NEW',
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: 'Inquiry saved to database. Concierge team notified.',
        inquiry,
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to save inquiry';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    await ensureDatabaseSeeded();
    const { id, status } = await request.json();
    if (!id || !status) {
      return NextResponse.json({ success: false, error: 'Missing id or status' }, { status: 400 });
    }
    const updated = await prisma.inquiry.update({
      where: { id },
      data: { status },
    });
    return NextResponse.json({ success: true, inquiry: updated });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to update inquiry';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
