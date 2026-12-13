import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { ensureDatabaseSeeded } from '@/lib/seed';
import { isAdminAuthenticated, logAuditEvent } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ success: false, error: 'Admin authentication required' }, { status: 401 });
  }
  try {
    await ensureDatabaseSeeded();
    const config = await prisma.platformConfig.upsert({
      where: { id: 'singleton' },
      update: {},
      create: {
        id: 'singleton',
        globalCommissionPct: 15,
        categoryOverridesJson: JSON.stringify({
          RESPIRATORY: 15,
          HOME_ICU: 15,
          MOBILITY: 15,
          MONITORING: 15,
        }),
        standardDeliveryFee: 150,
      },
    });

    return NextResponse.json({
      success: true,
      config: {
        globalCommissionPct: config.globalCommissionPct,
        categoryOverrides: JSON.parse(config.categoryOverridesJson),
        standardDeliveryFee: config.standardDeliveryFee,
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to load settings';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ success: false, error: 'Admin authentication required' }, { status: 401 });
  }
  try {
    await ensureDatabaseSeeded();
    const body = await request.json();

    const updateData: Record<string, unknown> = {};
    if (typeof body.globalCommissionPct === 'number') {
      updateData.globalCommissionPct = body.globalCommissionPct;
    }
    if (body.categoryOverrides && typeof body.categoryOverrides === 'object') {
      updateData.categoryOverridesJson = JSON.stringify(body.categoryOverrides);
    }
    if (typeof body.standardDeliveryFee === 'number') {
      updateData.standardDeliveryFee = body.standardDeliveryFee;
    }

    const updated = await prisma.platformConfig.upsert({
      where: { id: 'singleton' },
      update: updateData,
      create: {
        id: 'singleton',
        globalCommissionPct: Number(body.globalCommissionPct ?? 15),
        categoryOverridesJson: JSON.stringify(
          body.categoryOverrides || {
            RESPIRATORY: 15,
            HOME_ICU: 15,
            MOBILITY: 15,
            MONITORING: 15,
          }
        ),
        standardDeliveryFee: Number(body.standardDeliveryFee ?? 150),
      },
    });

    await logAuditEvent({
      actorId: 'admin',
      actorRole: 'ADMIN',
      action: 'UPDATE_COMMISSION_SETTINGS',
      entityType: 'PLATFORM_CONFIG',
      entityId: 'singleton',
      details: `Default commission: ${updated.globalCommissionPct}%`,
    });

    return NextResponse.json({
      success: true,
      config: {
        globalCommissionPct: updated.globalCommissionPct,
        categoryOverrides: JSON.parse(updated.categoryOverridesJson),
        standardDeliveryFee: updated.standardDeliveryFee,
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to save settings';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
