import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { ensureDatabaseSeeded, mapListingToEquipmentItem } from '@/lib/seed';
import { getSessionUser, logAuditEvent } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const CATEGORY_LABELS: Record<string, string> = {
  RESPIRATORY: 'Respiratory Care',
  HOME_ICU: 'Home ICU & Recovery',
  MOBILITY: 'Mobility & Rehabilitation',
  MONITORING: 'Patient Monitoring',
};

const CATEGORY_IMAGES: Record<string, string> = {
  RESPIRATORY: '/equipment/oxygen-concentrator.jpg',
  HOME_ICU: '/equipment/icu-bed.jpg',
  MOBILITY: '/equipment/electric-wheelchair.jpg',
  MONITORING: '/equipment/cpap-machine.jpg',
};

export async function GET(request: Request) {
  try {
    await ensureDatabaseSeeded();
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');
    const city = searchParams.get('city');
    const query = searchParams.get('query')?.trim().toLowerCase();
    const maxPrice = searchParams.get('maxPrice');
    const onlySanitized = searchParams.get('onlySanitized');
    const status = searchParams.get('status');

    const dbListings = await prisma.listing.findMany({
      include: {
        owner: true,
        bookings: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    let results = dbListings.map(mapListingToEquipmentItem);

    if (status && status !== 'ALL') {
      results = results.filter((item) => item.status === status);
    }

    if (category && category !== 'ALL') {
      results = results.filter((item) => item.category === category);
    }

    if (city && city !== 'All Cities') {
      results = results.filter((item) => item.city.toLowerCase().includes(city.toLowerCase()));
    }

    if (query) {
      results = results.filter(
        (item) =>
          item.title.toLowerCase().includes(query) ||
          item.brand.toLowerCase().includes(query) ||
          item.description.toLowerCase().includes(query) ||
          item.locality.toLowerCase().includes(query)
      );
    }

    if (maxPrice) {
      const priceNum = Number(maxPrice);
      if (!isNaN(priceNum) && priceNum > 0) {
        results = results.filter((item) => item.monthlyRent <= priceNum);
      }
    }

    if (onlySanitized === 'true') {
      results = results.filter((item) => item.isSanitized);
    }

    return NextResponse.json({
      success: true,
      total: results.length,
      listings: results,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Database read failed';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    await ensureDatabaseSeeded();
    const body = await request.json();

    if (!body.title || (!body.monthlyRent && !body.ownerPricePerDay) || !body.category) {
      return NextResponse.json(
        { success: false, error: 'Missing required equipment fields (title, pricing, category)' },
        { status: 400 }
      );
    }

    // Read commission settings from PlatformConfig
    const config = await prisma.platformConfig.findUnique({ where: { id: 'singleton' } });
    let commissionPct = Number(body.commissionPercent || config?.globalCommissionPct || 15);
    if (config?.categoryOverridesJson) {
      try {
        const overrides = JSON.parse(config.categoryOverridesJson);
        if (typeof overrides[body.category] === 'number' && !body.commissionPercent) {
          commissionPct = overrides[body.category];
        }
      } catch {
        // ignore
      }
    }

    const ownerPricePerDay = Number(
      body.ownerPricePerDay || Math.round((Number(body.monthlyRent) / 30) * 0.85)
    );
    const commissionDaily = Math.round(ownerPricePerDay * (commissionPct / 100));
    const dailyRent = Number(body.dailyRent || ownerPricePerDay + commissionDaily);
    const monthlyRent = Number(body.monthlyRent || Math.round(dailyRent * 30 * 0.75));
    const securityDeposit = Number(body.securityDeposit || Math.max(1500, Math.round(monthlyRent * 0.5)));

    const sessionUser = getSessionUser();

    // Use authenticated Owner if signed in as LENDER, otherwise upsert by ownerPhone
    const ownerPhone = body.ownerPhone || `+91 98${Math.floor(10000000 + Math.random() * 89999999)}`;
    const owner =
      sessionUser && sessionUser.role === 'LENDER'
        ? await prisma.user.update({
            where: { id: sessionUser.userId },
            data: {
              fullName: body.ownerName || undefined,
              bankAccountNumber: body.bankAccount || undefined,
              bankIfsc: body.bankIfsc || undefined,
              bankName: body.bankName || undefined,
            },
          })
        : await prisma.user.upsert({
            where: { phoneNumber: ownerPhone },
            update: {
              fullName: body.ownerName || undefined,
              bankAccountNumber: body.bankAccount || undefined,
              bankIfsc: body.bankIfsc || undefined,
              bankName: body.bankName || undefined,
            },
            create: {
              phoneNumber: ownerPhone,
              fullName: body.ownerName || 'Verified Family Lender',
              role: 'LENDER',
              roleDesc: 'Resident & Equipment Owner',
              isKycVerified: true,
              kycMethod: 'AADHAAR_OTP',
              kycVerifiedAt: new Date(),
              aadhaarMasked: body.idNumber || 'XXXX-XXXX-9102',
              city: body.city || 'Delhi NCR',
              bankAccountNumber: body.bankAccount || '•••• •••• 1092',
              bankIfsc: body.bankIfsc || 'HDFC0001042',
              bankBeneficiary: body.ownerName || 'Verified Family Lender',
              bankName: body.bankName || 'HDFC Bank',
              averageRating: 5.0,
              completedRentals: 0,
            },
          });

    const created = await prisma.listing.create({
      data: {
        ownerId: owner.id,
        title: body.title,
        brand: body.brand || 'Verified Medical',
        modelNumber: body.modelNumber || null,
        category: body.category,
        categoryLabel: CATEGORY_LABELS[body.category] || 'Medical Equipment',
        description:
          body.description ||
          'Verified idle medical equipment listed by a family caregiver with hospital-grade sanitization.',
        condition: body.condition || 'Like New',
        ownerPricePerDay,
        commissionPercent: commissionPct,
        dailyRent,
        monthlyRent,
        securityDeposit,
        originalPrice: Number(body.originalPrice || ownerPricePerDay * 100),
        image: body.image || CATEGORY_IMAGES[body.category] || '/equipment/oxygen-concentrator.jpg',
        videoDurationSec: 5,
        hasWorkingProofVideo: true,
        isSanitized: true,
        sanitizationDate: 'Today (Hospital Grade)',
        specsJson: JSON.stringify(
          body.specs || {
            Condition: body.condition || 'Like New',
            Brand: body.brand || 'Verified Medical',
            Model: body.modelNumber || 'Standard',
            Sanitization: 'Hospital Grade Isopropyl Certified',
          }
        ),
        featuresJson: JSON.stringify(
          body.features || [
            'Original GST invoice attached',
            'Sanitized with hospital-grade disinfectant',
            '100% refundable escrow security deposit',
          ]
        ),
        pickupAddress: body.locality || 'Sector 54, Gurugram',
        city: body.city || 'Delhi NCR',
        locality: body.locality || 'Sector 54, Gurugram',
        pincode: body.pincode || '122002',
        distanceKm: 3.1,
        instantDispatch: Boolean(body.instantDispatch),
        isAvailable: false,
        status: body.status || 'Pending approval',
        purchaseInvoiceVerified: false,
        purchaseInvoiceUrl: body.purchaseInvoiceName || 'Invoice_Attached.pdf',
        requiresPrescription: body.category === 'RESPIRATORY',
      },
      include: {
        owner: true,
        bookings: true,
      },
    });

    await logAuditEvent({
      actorId: owner.id,
      actorRole: owner.role,
      action: 'CREATE_LISTING',
      entityType: 'LISTING',
      entityId: created.id,
      details: `${created.title} (${created.city})`,
    });

    return NextResponse.json(
      {
        success: true,
        message: 'Listing saved and queued for admin verification.',
        listing: mapListingToEquipmentItem(created),
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
