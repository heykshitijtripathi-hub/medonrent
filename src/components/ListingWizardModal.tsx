'use client';

import React, { useState } from 'react';
import { X, ArrowRight, ArrowLeft, CheckCircle2, AlertCircle } from 'lucide-react';
import { EquipmentItem } from '@/data/initialEquipment';

interface ListingWizardModalProps {
  isOpen: boolean;
  onClose: () => void;
  onListingCreated: (newListing: EquipmentItem) => void;
}

export default function ListingWizardModal({
  isOpen,
  onClose,
  onListingCreated,
}: ListingWizardModalProps) {
  const [step, setStep] = useState<number>(1);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    ownerName: 'Dr. Rajiv Malhotra',
    ownerPhone: '+91 98112 34567',
    idType: 'Aadhaar Card',
    idNumber: '•••• •••• 9102',
    bankAccount: '1092837465',
    bankIfsc: 'HDFC0001042',
    bankName: 'HDFC Bank, Gurugram Branch',
    category: 'RESPIRATORY' as 'RESPIRATORY' | 'HOME_ICU' | 'MOBILITY' | 'MONITORING',
    title: 'Philips EverFlo 5L Concentrator',
    brand: 'Philips Respironics',
    modelNumber: 'EverFlo-2024',
    condition: 'Like New' as 'Like New' | 'Gently Used' | 'Certified Refurbished',
    description:
      'Pristine medical condition, single patient use during recovery. All filters replaced with new OEM filter. Hospital-grade sanitized.',
    purchaseInvoiceName: 'Original_GST_Invoice_Philips_Everflo.pdf',
    ownerPricePerDay: 500,
    securityDeposit: 2000,
    city: 'Delhi NCR',
    locality: 'Sector 54, Gurugram',
    commissionPercent: 15,
  });

  if (!isOpen) return null;

  const commissionDaily = Math.round(formData.ownerPricePerDay * (formData.commissionPercent / 100));
  const buyerDailyPrice = formData.ownerPricePerDay + commissionDaily;

  const handleNext = () => setStep((s) => Math.min(s + 1, 4));
  const handleBack = () => setStep((s) => Math.max(s - 1, 1));

  const handleSubmit = async () => {
    setSubmitting(true);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/listings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: formData.title,
          brand: formData.brand,
          modelNumber: formData.modelNumber,
          category: formData.category,
          condition: formData.condition,
          description: formData.description,
          ownerName: formData.ownerName,
          ownerPhone: formData.ownerPhone,
          idNumber: formData.idNumber,
          bankAccount: formData.bankAccount,
          bankIfsc: formData.bankIfsc,
          bankName: formData.bankName,
          ownerPricePerDay: formData.ownerPricePerDay,
          commissionPercent: formData.commissionPercent,
          dailyRent: buyerDailyPrice,
          monthlyRent: Math.round(buyerDailyPrice * 30 * 0.75),
          securityDeposit: formData.securityDeposit,
          city: formData.city,
          locality: formData.locality,
          purchaseInvoiceName: formData.purchaseInvoiceName,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to publish listing');
      }
      onListingCreated(data.listing);
      setStep(1);
      onClose();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to submit listing');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto bg-slate-900/75">
      <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-auto flex flex-col max-h-[94vh]">
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#007791]">
                Lister Onboarding
              </span>
              <span className="text-xs text-slate-400">•</span>
              <span className="text-xs font-semibold text-slate-600">Step {step} of 4</span>
            </div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900 mt-0.5">
              {step === 1 && '1. Owner Profile, KYC & Payout Bank Details'}
              {step === 2 && '2. Equipment Details & Purchase Invoice'}
              {step === 3 && '3. Daily Rental Rate & Refundable Deposit'}
              {step === 4 && '4. Review & Submit for Verification'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close listing wizard"
            className="w-8 h-8 rounded-full bg-white border border-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="h-1 bg-slate-100 w-full">
          <div
            className="h-full bg-[#007791] transition-all duration-300"
            style={{ width: `${(step / 4) * 100}%` }}
          />
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 text-xs space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Owner Full Name *</label>
                  <input
                    type="text"
                    value={formData.ownerName}
                    onChange={(e) => setFormData({ ...formData, ownerName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Mobile Number *</label>
                  <input
                    type="tel"
                    value={formData.ownerPhone}
                    onChange={(e) => setFormData({ ...formData, ownerPhone: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">KYC Document</label>
                  <select
                    value={formData.idType}
                    onChange={(e) => setFormData({ ...formData, idType: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  >
                    <option>Aadhaar Card</option>
                    <option>DigiLocker Verified ID</option>
                    <option>PAN / Passport</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Masked ID Reference</label>
                  <input
                    type="text"
                    value={formData.idNumber}
                    onChange={(e) => setFormData({ ...formData, idNumber: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
                  />
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="font-bold text-slate-800">Payout Bank Account (NEFT / IMPS)</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-500 mb-1">Account Number</label>
                    <input
                      type="text"
                      value={formData.bankAccount}
                      onChange={(e) => setFormData({ ...formData, bankAccount: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-500 mb-1">IFSC Code</label>
                    <input
                      type="text"
                      value={formData.bankIfsc}
                      onChange={(e) => setFormData({ ...formData, bankIfsc: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-mono"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Category *</label>
                  <select
                    value={formData.category}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        category: e.target.value as 'RESPIRATORY' | 'HOME_ICU' | 'MOBILITY' | 'MONITORING',
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="RESPIRATORY">Respiratory Care (Oxygen / BiPAP)</option>
                    <option value="HOME_ICU">Home ICU &amp; Beds</option>
                    <option value="MOBILITY">Mobility &amp; Wheelchairs</option>
                    <option value="MONITORING">Patient Monitoring</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Condition *</label>
                  <select
                    value={formData.condition}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        condition: e.target.value as 'Like New' | 'Gently Used' | 'Certified Refurbished',
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="Like New">Like New</option>
                    <option value="Gently Used">Gently Used</option>
                    <option value="Certified Refurbished">Certified Refurbished</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Equipment Title *</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Brand</label>
                  <input
                    type="text"
                    value={formData.brand}
                    onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Purchase Invoice Filename</label>
                  <input
                    type="text"
                    value={formData.purchaseInvoiceName}
                    onChange={(e) => setFormData({ ...formData, purchaseInvoiceName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Description &amp; Hygiene Notes</label>
                <textarea
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Your Daily Payout Rate (₹) *</label>
                  <input
                    type="number"
                    min={50}
                    value={formData.ownerPricePerDay}
                    onChange={(e) =>
                      setFormData({ ...formData, ownerPricePerDay: Number(e.target.value) || 0 })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Refundable Security Deposit (₹) *</label>
                  <input
                    type="number"
                    min={500}
                    value={formData.securityDeposit}
                    onChange={(e) =>
                      setFormData({ ...formData, securityDeposit: Number(e.target.value) || 0 })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">City</label>
                  <select
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  >
                    <option>Delhi NCR</option>
                    <option>Mumbai</option>
                    <option>Bengaluru</option>
                    <option>Hyderabad</option>
                    <option>Pune</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Pickup Locality *</label>
                  <input
                    type="text"
                    value={formData.locality}
                    onChange={(e) => setFormData({ ...formData, locality: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-cyan-50/70 border border-cyan-200 space-y-1.5">
                <div className="font-bold text-slate-900">Marketplace Pricing Preview</div>
                <div className="flex justify-between text-slate-600">
                  <span>Your Daily Earnings:</span>
                  <span className="font-mono font-bold text-emerald-700">₹{formData.ownerPricePerDay}/day</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Platform Escrow &amp; Logistics Fee ({formData.commissionPercent}%):</span>
                  <span className="font-mono font-bold">₹{commissionDaily}/day</span>
                </div>
                <div className="flex justify-between text-slate-900 font-bold pt-1.5 border-t border-cyan-200">
                  <span>Listed Renter Daily Price:</span>
                  <span className="font-mono text-[#007791]">₹{buyerDailyPrice}/day</span>
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-emerald-950 text-sm">Ready to Submit for Admin Approval</h4>
                  <p className="text-emerald-800 text-[11px] mt-0.5">
                    Your equipment will be saved in our database with status <strong>Pending approval</strong>. Once our team verifies your GST purchase invoice, it goes LIVE immediately.
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-500">Equipment:</span>
                  <span className="font-bold text-slate-900">{formData.title}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Owner &amp; Location:</span>
                  <span className="font-semibold text-slate-800">
                    {formData.ownerName} • {formData.locality}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Your Daily Earning:</span>
                  <span className="font-mono font-bold text-emerald-700">₹{formData.ownerPricePerDay}/day</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Escrow Deposit:</span>
                  <span className="font-mono font-bold text-slate-900">₹{formData.securityDeposit}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-5 sm:px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          {step > 1 ? (
            <button
              type="button"
              onClick={handleBack}
              className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 font-bold text-xs flex items-center gap-1 hover:bg-slate-100"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
          ) : (
            <span className="text-[11px] text-slate-400">KYC &amp; Invoice Protected</span>
          )}

          {step < 4 ? (
            <button
              type="button"
              onClick={handleNext}
              className="px-5 py-2.5 rounded-xl bg-[#007791] hover:bg-[#005F73] text-white font-bold text-xs flex items-center gap-1.5"
            >
              <span>Continue</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting}
              className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 disabled:opacity-60"
            >
              <span>{submitting ? 'Saving to Database...' : 'Submit Equipment Listing'}</span>
              <CheckCircle2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
