import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { ensureDatabaseSeeded } from '@/lib/seed';
import { isAdminAuthenticated, logAuditEvent } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    await ensureDatabaseSeeded();
    const { searchParams } = new URL(request.url);
    const pincode = searchParams.get('pincode')?.trim();

    if (pincode) {
      const match = await prisma.serviceArea.findUnique({ where: { pincode } });
      return NextResponse.json({
        success: true,
        serviceable: Boolean(match && match.isActive),
        area: match,
      });
    }

    const areas = await prisma.serviceArea.findMany({
      orderBy: [{ city: 'asc' }, { pincode: 'asc' }],
    });

    return NextResponse.json({ success: true, areas });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to load service areas';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }
  try {
    await ensureDatabaseSeeded();
    const { pincode, areaName, city = 'Gurugram' } = await request.json();
    if (!pincode || !areaName) {
      return NextResponse.json({ success: false, error: 'Missing pincode or areaName' }, { status: 400 });
    }

    const area = await prisma.serviceArea.upsert({
      where: { pincode: String(pincode).trim() },
      update: { areaName, city, isActive: true },
      create: { pincode: String(pincode).trim(), areaName, city, isActive: true },
    });

    await logAuditEvent({
      actorId: 'admin',
      actorRole: 'ADMIN',
      action: 'UPSERT_SERVICE_AREA',
      entityType: 'SERVICE_AREA',
      entityId: area.pincode,
      details: `${area.areaName} (${area.city})`,
    });

    return NextResponse.json({ success: true, area }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to add service area';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const { id, isActive } = await request.json();
    const area = await prisma.serviceArea.update({
      where: { id },
      data: { isActive: Boolean(isActive) },
    });
    return NextResponse.json({ success: true, area });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to update service area';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
