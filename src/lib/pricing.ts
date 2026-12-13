export interface BookingFinancialCalculation {
  buyerDailyRate: number;
  baseRent: number;
  commissionPercent: number;
  platformCommission: number;
  lenderPayoutRent: number;
  ownerDailyRate: number;
  commissionDaily: number;
  securityDeposit: number;
  consumablesAddon: number;
  porterDeliveryFee: number;
  totalAmountCharged: number;
}

/**
 * Canonical MedOnRent rental economics calculator.
 * - Platform commission applies strictly to eligible rental charges (`baseRent`),
 *   never to the 100% refundable security deposit or logistics delivery fee.
 * - `lenderPayoutRent + platformCommission` always equals `baseRent` to the exact rupee.
 */
export function calculateBookingFinancials(params: {
  buyerDailyRate: number;
  commissionPercent: number;
  durationDays: number;
  securityDeposit: number;
  deliveryFee: number;
  consumablesAddon?: number;
}): BookingFinancialCalculation {
  const safeDays = Math.max(1, Math.round(params.durationDays));
  const safeBuyerDaily = Math.max(1, Math.round(params.buyerDailyRate));
  const safeCommissionPct = Math.max(0, Math.min(50, Number(params.commissionPercent) || 15));
  const safeDeposit = Math.max(0, Math.round(params.securityDeposit));
  const safeDelivery = Math.max(0, Math.round(params.deliveryFee));
  const safeConsumables = Math.max(0, Math.round(params.consumablesAddon || 0));

  const baseRent = safeBuyerDaily * safeDays;
  const platformCommission = Math.round(baseRent * (safeCommissionPct / 100));
  const lenderPayoutRent = baseRent - platformCommission;
  const ownerDailyRate = Math.round(lenderPayoutRent / safeDays);
  const commissionDaily = safeBuyerDaily - ownerDailyRate;
  const totalAmountCharged = baseRent + safeDeposit + safeConsumables + safeDelivery;

  return {
    buyerDailyRate: safeBuyerDaily,
    baseRent,
    commissionPercent: safeCommissionPct,
    platformCommission,
    lenderPayoutRent,
    ownerDailyRate,
    commissionDaily,
    securityDeposit: safeDeposit,
    consumablesAddon: safeConsumables,
    porterDeliveryFee: safeDelivery,
    totalAmountCharged,
  };
}
