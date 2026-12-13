import prisma from './prisma';
import { INITIAL_EQUIPMENT, EquipmentItem, EquipmentStatus, BookedDateRange } from '@/data/initialEquipment';
import type { Listing, User, Booking, EscrowTransaction } from '@prisma/client';

let seedPromise: Promise<void> | null = null;

const INITIAL_SERVICE_AREAS = [
  { pincode: '122001', areaName: 'DLF Phase 1 / Sector 14', city: 'Gurugram' },
  { pincode: '122002', areaName: 'DLF Phase 2 / Cyber City', city: 'Gurugram' },
  { pincode: '122003', areaName: 'Sector 44 / Sushant Lok', city: 'Gurugram' },
  { pincode: '122009', areaName: 'Sushant Lok 1 / Galleria', city: 'Gurugram' },
  { pincode: '122018', areaName: 'Sector 49 / Sohna Road', city: 'Gurugram' },
  { pincode: '110016', areaName: 'Green Park / Hauz Khas', city: 'Delhi' },
  { pincode: '110048', areaName: 'Greater Kailash 1 & 2', city: 'Delhi' },
  { pincode: '110057', areaName: 'Vasant Vihar', city: 'Delhi' },
  { pincode: '201301', areaName: 'Sector 18 / Sector 50', city: 'Noida' },
  { pincode: '201014', areaName: 'Indirapuram', city: 'Ghaziabad' },
];

export async function ensureDatabaseSeeded(): Promise<void> {
  if (seedPromise) {
    return seedPromise;
  }

  seedPromise = (async () => {
    // Always ensure ServiceArea has Gurugram-first NCR PIN codes
    const serviceAreaCount = await prisma.serviceArea.count();
    if (serviceAreaCount === 0) {
      for (const area of INITIAL_SERVICE_AREAS) {
        await prisma.serviceArea.upsert({
          where: { pincode: area.pincode },
          update: {},
          create: area,
        });
      }
    }

    const listingCount = await prisma.listing.count();
    if (listingCount > 0) {
      return;
    }

    await prisma.platformConfig.upsert({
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

    const defaultRenter = await prisma.user.upsert({
      where: { phoneNumber: '+91 98110 49281' },
      update: {},
      create: {
        id: 'usr-renter-103',
        phoneNumber: '+91 98110 49281',
        fullName: 'Smt. Kamla Verma',
        email: 'kamla.verma@gmail.com',
        role: 'RENTER',
        roleDesc: 'Patient Family Caregiver',
        isKycVerified: true,
        kycMethod: 'AADHAAR_OTP',
        kycVerifiedAt: new Date(),
        aadhaarMasked: 'XXXX-XXXX-4921',
        city: 'Gurugram',
        pincode: '122002',
        addressLine: 'Flat 302, DLF Phase 2, Gurugram',
      },
    });

    await prisma.savedAddress.createMany({
      data: [
        {
          userId: defaultRenter.id,
          label: 'Home (Gurugram)',
          recipient: 'Smt. Kamla Verma',
          phone: '+91 98110 49281',
          addressLine: 'Flat 302, DLF Phase 2',
          locality: 'DLF Phase 2, Gurugram',
          city: 'Delhi NCR',
          pincode: '122002',
          isDefault: true,
        },
        {
          userId: defaultRenter.id,
          label: 'South Delhi Residence',
          recipient: 'Rohan Verma',
          phone: '+91 98110 55410',
          addressLine: 'B-14, Green Park Extension',
          locality: 'Green Park, South Delhi',
          city: 'Delhi NCR',
          pincode: '110016',
          isDefault: false,
        },
      ],
    });

    for (const eq of INITIAL_EQUIPMENT) {
      const ownerPhone =
        eq.owner.id === 'own_101'
          ? '+91 98112 34567'
          : eq.owner.id === 'own_102'
          ? '+91 98711 02938'
          : eq.owner.id === 'own_103'
          ? '+91 98104 77812'
          : eq.owner.id === 'own_104'
          ? '+91 98201 33491'
          : eq.owner.id === 'own_105'
          ? '+91 98118 11092'
          : eq.owner.id === 'own_106'
          ? '+91 98109 88412'
          : '+91 99100 81920';

      const ownerEmail = `${eq.owner.id}@medonrent-partners.in`;

      const owner = await prisma.user.upsert({
        where: { id: eq.owner.id },
        update: {},
        create: {
          id: eq.owner.id,
          phoneNumber: ownerPhone,
          email: ownerEmail,
          fullName: eq.owner.name,
          role: 'LENDER',
          roleDesc: eq.owner.roleDesc,
          isKycVerified: eq.owner.isAadhaarVerified,
          kycMethod: 'DIGILOCKER',
          kycVerifiedAt: new Date(),
          aadhaarMasked: 'XXXX-XXXX-9102',
          city: eq.city,
          bankAccountNumber: eq.owner.bankAccount || '•••• •••• 9102',
          bankIfsc: eq.owner.bankIfsc || 'HDFC0000240',
          bankBeneficiary: eq.owner.name,
          bankName: 'HDFC Bank',
          averageRating: eq.owner.rating,
          totalReviews: eq.owner.completedRentals,
          completedRentals: eq.owner.completedRentals,
          responseTime: eq.owner.responseTime,
        },
      });

      const listing = await prisma.listing.create({
        data: {
          id: eq.id,
          ownerId: owner.id,
          unitSerialCode: `UNIT-${eq.id.toUpperCase()}`,
          title: eq.title,
          brand: eq.brand,
          category: eq.category,
          categoryLabel: eq.categoryLabel,
          description: eq.description,
          condition: eq.condition,
          maintenanceStatus: 'OPERATIONAL',
          ownerPricePerDay: eq.ownerPricePerDay,
          commissionPercent: eq.commissionPercent,
          dailyRent: eq.dailyRent,
          monthlyRent: eq.monthlyRent,
          securityDeposit: eq.securityDeposit,
          originalPrice: eq.originalPrice,
          image: eq.image,
          videoDurationSec: eq.videoDurationSec,
          hasWorkingProofVideo: eq.hasWorkingProofVideo,
          isSanitized: eq.isSanitized,
          sanitizationDate: eq.sanitizationDate,
          specsJson: JSON.stringify(eq.specs),
          featuresJson: JSON.stringify(eq.features),
          pickupAddress: eq.locality,
          city: eq.city,
          locality: eq.locality,
          pincode: '122002',
          servicePincodes: '122001,122002,122003,122009,122018,110016,110048,110057,201301',
          distanceKm: eq.distanceKm,
          lat: eq.lat ?? null,
          lng: eq.lng ?? null,
          instantDispatch: eq.instantDispatch,
          isAvailable: eq.isAvailable ?? eq.status === 'Live',
          isFeatured: true,
          status: eq.status,
          purchaseInvoiceVerified: eq.purchaseInvoiceVerified,
          purchaseInvoiceUrl: eq.purchaseInvoiceUrl ?? null,
          requiresPrescription: eq.requiresPrescription,
        },
      });

      await prisma.sanitizationLog.create({
        data: {
          listingId: listing.id,
          sanitizerAgent: 'SterileClean Labs NCR',
          chemicalUsed: '70% Isopropyl Alcohol + Benzalkonium Chloride',
          checklistJson: JSON.stringify({
            chassisDisinfected: true,
            filterReplaced: true,
            leakAndPressureTested: true,
          }),
        },
      });
    }

    const booking1 = await prisma.booking.create({
      data: {
        bookingNumber: 'MOR-2026-8921',
        listingId: 'mor-ox-01',
        renterId: defaultRenter.id,
        patientName: 'Smt. Kamla Verma',
        patientPhone: '+91 98110 49281',
        deliveryAddress: 'Flat 302, DLF Phase 2, Gurugram, Delhi NCR - 122002',
        pincode: '122002',
        city: 'Delhi NCR',
        fulfilmentMode: 'DELIVERY',
        startDate: new Date('2026-10-24T00:00:00Z'),
        endDate: new Date('2026-10-29T00:00:00Z'),
        durationDays: 5,
        ownerDailyRate: 500,
        commissionDaily: 75,
        commissionPercent: 15,
        buyerDailyRate: 575,
        baseRent: 2875,
        securityDeposit: 2000,
        consumablesAddon: 0,
        porterDeliveryFee: 150,
        platformCommission: 431,
        lenderPayoutRent: 2444,
        totalAmountCharged: 5025,
        damageDeduction: 0,
        depositRefunded: 0,
        ownerAcceptanceStatus: 'ACCEPTED',
        orderStatus: 'Delivered',
        escrowStatus: 'HELD_IN_ESCROW',
        ownerPayoutStatus: 'PENDING_RETURN',
        paymentMethod: 'UPI (GPay - kamla.v@okhdfcbank)',
        transactionId: 'TXN_RAZORPAY_9182301',
        porterStatus: 'DELIVERED',
        driverName: 'Mukesh Kumar',
        driverPhone: '+91 98711 50291',
        vehicleNumber: 'HR 26 DQ 8192 (Courier Mini)',
        courierPartner: 'Porter Express',
        pickupOtp: '8492',
        returnOtp: '3910',
        prescriptionUploaded: true,
      },
    });

    await prisma.escrowTransaction.create({
      data: {
        bookingId: booking1.id,
        amount: 2000,
        transactionType: 'SECURITY_DEPOSIT_HOLD',
        beneficiaryType: 'RENTER',
        status: 'HELD',
        gatewayRef: 'TXN_RAZORPAY_9182301',
        notes: 'Refundable security deposit tracked separately from rental revenue',
      },
    });

    const renter2 = await prisma.user.create({
      data: {
        id: 'usr-renter-104',
        phoneNumber: '+91 98102 44102',
        fullName: 'Sunita Sharma',
        email: 'sunita.sharma@gmail.com',
        role: 'RENTER',
        isKycVerified: true,
        aadhaarMasked: 'XXXX-XXXX-8114',
        city: 'Gurugram',
        pincode: '122009',
        addressLine: 'House 14, Sushant Lok 1, Gurugram',
      },
    });

    const booking2 = await prisma.booking.create({
      data: {
        bookingNumber: 'MOR-2026-7104',
        listingId: 'mor-bed-02',
        renterId: renter2.id,
        patientName: 'Sunita Sharma',
        patientPhone: '+91 98102 44102',
        deliveryAddress: 'House 14, Sushant Lok 1, Gurugram, Delhi NCR - 122009',
        pincode: '122009',
        city: 'Delhi NCR',
        fulfilmentMode: 'DELIVERY',
        startDate: new Date('2026-10-10T00:00:00Z'),
        endDate: new Date('2026-10-25T00:00:00Z'),
        durationDays: 15,
        ownerDailyRate: 450,
        commissionDaily: 68,
        commissionPercent: 15,
        buyerDailyRate: 518,
        baseRent: 7770,
        securityDeposit: 8000,
        consumablesAddon: 0,
        porterDeliveryFee: 150,
        platformCommission: 1166,
        lenderPayoutRent: 6604,
        totalAmountCharged: 15920,
        damageDeduction: 0,
        depositRefunded: 0,
        ownerAcceptanceStatus: 'ACCEPTED',
        orderStatus: 'Inspection',
        escrowStatus: 'HELD_IN_ESCROW',
        ownerPayoutStatus: 'READY_FOR_RELEASE',
        paymentMethod: 'HDFC Netbanking',
        transactionId: 'TXN_RAZORPAY_8102941',
        porterStatus: 'DELIVERED',
        driverName: 'Sandeep Yadav',
        driverPhone: '+91 98119 30421',
        vehicleNumber: 'HR 26 BT 4412 (Tata Ace)',
        courierPartner: 'Dunzo Cargo',
        pickupOtp: '4190',
        returnOtp: '7721',
        prescriptionUploaded: false,
      },
    });

    await prisma.escrowTransaction.create({
      data: {
        bookingId: booking2.id,
        amount: 8000,
        transactionType: 'SECURITY_DEPOSIT_HOLD',
        beneficiaryType: 'RENTER',
        status: 'HELD',
        gatewayRef: 'TXN_RAZORPAY_8102941',
        notes: 'Security deposit held pending post-return inspection',
      },
    });

    await prisma.inquiry.create({
      data: {
        type: 'CALLBACK',
        name: 'Vikram Mehta',
        phone: '+91 98114 22019',
        city: 'Gurugram',
        equipment: '5L Oxygen Concentrator',
        message: 'Post-discharge requirement in DLF Phase 3.',
        status: 'NEW',
      },
    });

    await prisma.auditLog.create({
      data: {
        actorId: 'system',
        actorRole: 'SYSTEM',
        action: 'SEED_DATABASE',
        entityType: 'SYSTEM',
        entityId: 'bootstrap',
        details: 'Initialized Gurugram-first NCR marketplace seed data',
      },
    });
  })().finally(() => {
    seedPromise = null;
  });

  return seedPromise;
}

export type ListingWithRelations = Listing & {
  owner: User;
  bookings?: Booking[];
};

export function mapListingToEquipmentItem(listing: ListingWithRelations): EquipmentItem & {
  unitSerialCode?: string;
  maintenanceStatus?: string;
  servicePincodes?: string;
} {
  let specs: Record<string, string> = {};
  let features: string[] = [];
  try {
    specs = JSON.parse(listing.specsJson || '{}');
  } catch {
    specs = {};
  }
  try {
    features = JSON.parse(listing.featuresJson || '[]');
  } catch {
    features = [];
  }

  const bookedDates: BookedDateRange[] = (listing.bookings || [])
    .filter((b) => b.orderStatus !== 'Cancelled' && b.orderStatus !== 'Completed')
    .map((b) => ({
      start: b.startDate.toISOString().split('T')[0],
      end: b.endDate.toISOString().split('T')[0],
      orderId: b.bookingNumber,
      renterName: b.patientName,
    }));

  return {
    id: listing.id,
    unitSerialCode: listing.unitSerialCode || undefined,
    maintenanceStatus: listing.maintenanceStatus,
    servicePincodes: listing.servicePincodes,
    title: listing.title,
    brand: listing.brand,
    category: listing.category as EquipmentItem['category'],
    categoryLabel: listing.categoryLabel,
    ownerPricePerDay: listing.ownerPricePerDay,
    commissionPercent: listing.commissionPercent,
    dailyRent: listing.dailyRent,
    monthlyRent: listing.monthlyRent,
    securityDeposit: listing.securityDeposit,
    originalPrice: listing.originalPrice,
    description: listing.description,
    condition: listing.condition as EquipmentItem['condition'],
    specs,
    image: listing.image,
    videoDurationSec: listing.videoDurationSec,
    hasWorkingProofVideo: listing.hasWorkingProofVideo,
    isSanitized: listing.isSanitized,
    sanitizationDate: listing.sanitizationDate,
    city: listing.city,
    locality: listing.locality,
    distanceKm: listing.distanceKm,
    lat: listing.lat ?? undefined,
    lng: listing.lng ?? undefined,
    owner: {
      id: listing.owner.id,
      name: listing.owner.fullName,
      roleDesc: listing.owner.roleDesc || 'Verified Equipment Owner',
      isAadhaarVerified: listing.owner.isKycVerified,
      rating: listing.owner.averageRating,
      completedRentals: listing.owner.completedRentals,
      responseTime: listing.owner.responseTime,
      bankAccount: listing.owner.bankAccountNumber || undefined,
      bankIfsc: listing.owner.bankIfsc || undefined,
    },
    features,
    instantDispatch: listing.instantDispatch,
    isAvailable: listing.isAvailable,
    status: listing.status as EquipmentStatus,
    purchaseInvoiceVerified: listing.purchaseInvoiceVerified,
    purchaseInvoiceUrl: listing.purchaseInvoiceUrl ?? undefined,
    requiresPrescription: listing.requiresPrescription,
    bookedDates,
    rejectionReason: listing.rejectionReason ?? undefined,
    reviewNotes: listing.reviewNotes ?? undefined,
  };
}

export type BookingWithRelations = Booking & {
  listing: ListingWithRelations;
  escrowTransactions?: EscrowTransaction[];
};

export function mapBookingToClientRecord(booking: BookingWithRelations) {
  return {
    id: booking.id,
    bookingId: booking.bookingNumber,
    equipment: mapListingToEquipmentItem(booking.listing),
    patientName: booking.patientName,
    patientPhone: booking.patientPhone,
    deliveryAddress: booking.deliveryAddress,
    pincode: booking.pincode,
    fulfilmentMode: booking.fulfilmentMode,
    ownerAcceptanceStatus: booking.ownerAcceptanceStatus,
    tenureDays: booking.durationDays,
    startDate: booking.startDate.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }),
    endDate: booking.endDate.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }),
    startDateIso: booking.startDate.toISOString(),
    endDateIso: booking.endDate.toISOString(),
    paymentMethod: booking.paymentMethod,
    transactionId: booking.transactionId || `TXN_${booking.bookingNumber}`,
    financials: {
      ownerDailyRate: booking.ownerDailyRate,
      commissionDaily: booking.commissionDaily,
      commissionPercent: booking.commissionPercent,
      buyerDailyRate: booking.buyerDailyRate,
      baseRent: booking.baseRent,
      securityDeposit: booking.securityDeposit,
      consumables: booking.consumablesAddon,
      porterDelivery: booking.porterDeliveryFee,
      totalPaid: booking.totalAmountCharged,
      refundableDeposit: booking.securityDeposit,
      ownerShare: booking.lenderPayoutRent,
      adminCommission: booking.platformCommission,
      damageDeduction: booking.damageDeduction,
      depositRefunded: booking.depositRefunded,
      ownerPayoutStatus: booking.ownerPayoutStatus,
      ownerPayoutUtr: booking.ownerPayoutUtr || '',
    },
    porterTracking: {
      status: booking.porterStatus,
      driverName: booking.driverName,
      driverPhone: booking.driverPhone,
      vehicleNumber: booking.vehicleNumber,
      pickupOtp: booking.pickupOtp,
      returnOtp: booking.returnOtp,
      courierPartner: booking.courierPartner,
    },
    orderStatus: booking.orderStatus,
    escrowStatus: booking.escrowStatus,
    prescriptionUploaded: booking.prescriptionUploaded,
    createdAt: booking.createdAt.toISOString(),
    escrowTransactions: booking.escrowTransactions || [],
  };
}
