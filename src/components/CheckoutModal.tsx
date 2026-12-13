'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { useAuth } from '@/context/AuthContext';
import {
  X,
  Lock,
  CreditCard,
  Smartphone,
  Building2,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Calendar,
  AlertCircle,
  FileCheck,
  ShieldCheck,
  MapPin,
} from 'lucide-react';
import { EquipmentItem } from '@/data/initialEquipment';

export interface CompletedBooking {
  bookingId: string;
  equipment: EquipmentItem;
  patientName: string;
  patientPhone: string;
  deliveryAddress: string;
  pincode: string;
  tenureDays: number;
  startDate: string;
  endDate: string;
  paymentMethod: string;
  transactionId: string;
  financials: {
    ownerDailyRate: number;
    commissionDaily: number;
    commissionPercent: number;
    buyerDailyRate: number;
    baseRent: number;
    securityDeposit: number;
    consumables: number;
    porterDelivery: number;
    totalPaid: number;
    refundableDeposit: number;
    ownerShare: number;
    adminCommission: number;
    damageDeduction?: number;
    depositRefunded?: number;
    ownerPayoutStatus?: string;
    ownerPayoutUtr?: string;
  };
  porterTracking: {
    status: string;
    driverName: string;
    driverPhone: string;
    vehicleNumber: string;
    pickupOtp: string;
    returnOtp: string;
  };
  orderStatus: string;
  prescriptionUploaded?: boolean;
}

interface SavedAddressItem {
  id: string;
  label: string;
  recipient: string;
  phone: string;
  addressLine: string;
  city: string;
  pincode: string;
}

interface CheckoutModalProps {
  item: EquipmentItem | null;
  initialTenureDays?: number;
  isOpen: boolean;
  onClose: () => void;
  onBookingComplete: (booking: CompletedBooking) => void;
}

export default function CheckoutModal({
  item,
  initialTenureDays = 5,
  isOpen,
  onClose,
  onBookingComplete,
}: CheckoutModalProps) {
  const { user } = useAuth();
  const [step, setStep] = useState<'details' | 'payment' | 'processing' | 'receipt'>('details');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedAddresses, setSavedAddresses] = useState<SavedAddressItem[]>([]);

  const [patientName, setPatientName] = useState(user?.name || '');
  const [patientPhone, setPatientPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [pincode, setPincode] = useState('122002');
  const [city, setCity] = useState('Gurugram');

  const [tenureDays, setTenureDays] = useState<number>(initialTenureDays);
  const [customStartDate, setCustomStartDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  });
  const [prescriptionAttached, setPrescriptionAttached] = useState<boolean>(true);
  const [includeConsumables, setIncludeConsumables] = useState<boolean>(false);
  const [fulfilmentMode, setFulfilmentMode] = useState<'DELIVERY' | 'SELF_PICKUP'>('DELIVERY');

  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'CARD' | 'NETBANKING'>('UPI');
  const [upiId, setUpiId] = useState('');
  const [selectedUpiApp, setSelectedUpiApp] = useState('GPay');
  const [cardNumber, setCardNumber] = useState('•••• •••• •••• 4921');
  const [cardExpiry, setCardExpiry] = useState('08/29');
  const [cardCvv, setCardCvv] = useState('•••');
  const [selectedBank, setSelectedBank] = useState('HDFC Bank');

  const [completedBooking, setCompletedBooking] = useState<CompletedBooking | null>(null);

  useEffect(() => {
    if (isOpen) {
      setStep('details');
      setErrorMsg(null);
      setTenureDays(initialTenureDays);
      if (user?.name) setPatientName((prev) => prev || user.name);
      if (item?.city) setCity(item.city);
      fetch('/api/addresses')
        .then((r) => r.json())
        .then((d) => {
          if (d.success && Array.isArray(d.addresses)) {
            setSavedAddresses(d.addresses);
          }
        })
        .catch(() => {});
    }
  }, [isOpen, initialTenureDays, item, user?.name]);

  if (!isOpen || !item) return null;

  const ownerDaily = item.ownerPricePerDay || Math.round((item.monthlyRent / 30) * 0.85);
  const commissionPct = item.commissionPercent || 15;
  const commissionDaily = Math.round(ownerDaily * (commissionPct / 100));
  const buyerDaily = item.dailyRent || ownerDaily + commissionDaily;

  const baseRent = buyerDaily * tenureDays;
  const refundableDeposit = item.securityDeposit || 2000;
  const deliveryFee = fulfilmentMode === 'SELF_PICKUP' ? 0 : 150;
  const consumablesFee = includeConsumables ? 199 : 0;
  const totalAmount = baseRent + refundableDeposit + deliveryFee + consumablesFee;

  const isDateClash = item.bookedDates?.some((b) => {
    const reqEnd = new Date(new Date(customStartDate).getTime() + tenureDays * 86400000)
      .toISOString()
      .split('T')[0];
    return b.start <= reqEnd && b.end >= customStartDate;
  });

  const handleProceedToPayment = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (
      !patientName.trim() ||
      !patientPhone.trim() ||
      (fulfilmentMode === 'DELIVERY' && !deliveryAddress.trim())
    ) {
      setErrorMsg('Please fill all required contact and delivery details.');
      return;
    }
    if (isDateClash) {
      setErrorMsg('This equipment is already reserved for the selected dates. Please pick another start date.');
      return;
    }
    setStep('payment');
  };

  const handlePayNow = async () => {
    setStep('processing');
    setErrorMsg(null);

    const paymentLabel =
      paymentMethod === 'UPI'
        ? `UPI (${selectedUpiApp} - ${upiId})`
        : paymentMethod === 'CARD'
        ? `Card (${cardNumber})`
        : `NetBanking (${selectedBank})`;

    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          listingId: item.id,
          startDate: customStartDate,
          durationDays: tenureDays,
          includeConsumables,
          fulfilmentMode,
          patientName,
          patientPhone,
          deliveryAddress: `${deliveryAddress}, ${city} - ${pincode}`,
          pincode,
          city,
          paymentMethod: paymentLabel,
          prescriptionUploaded: item.requiresPrescription ? prescriptionAttached : false,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Booking authorization failed');
      }

      setCompletedBooking(data.booking);
      onBookingComplete(data.booking);
      setStep('receipt');
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to complete booking');
      setStep('payment');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-6 overflow-y-auto bg-slate-900/75">
      <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-auto flex flex-col max-h-[96vh]">
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 bg-[#0B192C] text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#10B981] shrink-0" />
            <div>
              <h3 className="text-sm font-bold text-white">
                {step === 'details' && 'Delivery Details & Rental Duration'}
                {step === 'payment' && 'Secure Payment & Escrow Authorization'}
                {step === 'processing' && 'Confirming Booking & Locking Escrow...'}
                {step === 'receipt' && 'Booking Confirmed & Receipt'}
              </h3>
              <p className="text-[11px] text-slate-300">
                {step !== 'receipt'
                  ? '100% Refundable Escrow Deposit • Fixed ₹150 Courier Delivery'
                  : 'Saved to your rentals & dispatched to courier queue'}
              </p>
            </div>
          </div>
          {step !== 'processing' && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close checkout"
              className="w-8 h-8 rounded-full bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 text-xs text-slate-800">
          {errorMsg && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {step === 'details' && (
            <form onSubmit={handleProceedToPayment} className="space-y-4">
              {/* Equipment Summary */}
              <div className="flex items-center gap-3 p-3 bg-slate-50 border border-slate-200 rounded-2xl">
                <div className="relative w-14 h-14 rounded-xl overflow-hidden bg-white border border-slate-200 shrink-0">
                  <Image
                    src={item.image}
                    alt={item.title}
                    fill
                    sizes="56px"
                    className="object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#007791]">
                    {item.categoryLabel}
                  </span>
                  <h4 className="font-bold text-slate-900 truncate text-xs sm:text-sm">{item.title}</h4>
                  <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-500">
                    <span>Owner: {item.owner.name}</span>
                    <span>•</span>
                    <span className="text-emerald-700 font-bold">₹{buyerDaily}/day</span>
                  </div>
                </div>
              </div>

              {/* Saved Address Quick-Pick */}
              {savedAddresses.length > 0 && (
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1.5 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#007791]" />
                    <span>Quick-fill from Saved Addresses:</span>
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {savedAddresses.map((addr) => (
                      <button
                        type="button"
                        key={addr.id}
                        onClick={() => {
                          setPatientName(addr.recipient);
                          setPatientPhone(addr.phone);
                          setDeliveryAddress(addr.addressLine);
                          setCity(addr.city);
                          setPincode(addr.pincode);
                        }}
                        className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:border-[#007791] hover:bg-cyan-50/40 text-[11px] font-semibold text-slate-700 transition-colors"
                      >
                        {addr.label} ({addr.pincode})
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Duration Chips */}
              <div>
                <label className="font-bold text-slate-700 flex items-center gap-1.5 mb-2">
                  <Calendar className="w-4 h-4 text-[#007791]" />
                  <span>Select Rental Duration (Days):</span>
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {[5, 10, 15, 30].map((d) => (
                    <button
                      type="button"
                      key={d}
                      onClick={() => setTenureDays(d)}
                      className={`py-2 px-2 rounded-xl border text-center font-bold transition-colors ${
                        tenureDays === d
                          ? 'bg-[#007791] text-white border-[#007791] shadow-xs'
                          : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
                      }`}
                    >
                      <div className="text-xs sm:text-sm font-mono">{d} Days</div>
                      <div className={`text-[10px] ${tenureDays === d ? 'text-cyan-100' : 'text-slate-400'}`}>
                        ₹{(buyerDaily * d).toLocaleString('en-IN')}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Fulfilment Choice: Doorstep Delivery vs Self-Pickup */}
              <div>
                <label className="font-bold text-slate-700 block mb-2">
                  Fulfilment Option:
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setFulfilmentMode('DELIVERY')}
                    className={`p-3 rounded-xl border text-left transition-colors ${
                      fulfilmentMode === 'DELIVERY'
                        ? 'bg-[#0B192C] text-white border-[#0B192C]'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="font-bold text-xs">Doorstep Delivery</div>
                    <div className={`text-[10px] mt-0.5 ${fulfilmentMode === 'DELIVERY' ? 'text-cyan-200' : 'text-slate-500'}`}>
                      Fixed ₹150 courier fee
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFulfilmentMode('SELF_PICKUP')}
                    className={`p-3 rounded-xl border text-left transition-colors ${
                      fulfilmentMode === 'SELF_PICKUP'
                        ? 'bg-[#0B192C] text-white border-[#0B192C]'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="font-bold text-xs">Self-Pickup from Owner</div>
                    <div className={`text-[10px] mt-0.5 ${fulfilmentMode === 'SELF_PICKUP' ? 'text-emerald-300' : 'text-emerald-600'}`}>
                      ₹0 Delivery • {item.locality}
                    </div>
                  </button>
                </div>
              </div>

              {/* Start Date & Pincode */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 font-bold mb-1">Rental Start Date:</label>
                  <input
                    type="date"
                    value={customStartDate}
                    onChange={(e) => setCustomStartDate(e.target.value)}
                    min={new Date().toISOString().split('T')[0]}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#007791]/30 font-medium text-xs bg-slate-50"
                  />
                  {isDateClash && (
                    <div className="mt-1 text-[11px] text-rose-600 font-bold flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" />
                      <span>Already booked on these dates. Pick another date.</span>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-slate-600 font-bold mb-1">Delivery Pincode:</label>
                  <div className="relative">
                    <input
                      type="text"
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value)}
                      placeholder="e.g. 122002"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#007791]/30 font-mono text-xs bg-slate-50"
                    />
                    <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                      ✓ Express Area
                    </span>
                  </div>
                </div>
              </div>

              {/* Optional Hygiene Consumables */}
              <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                <div className="flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={includeConsumables}
                    onChange={(e) => setIncludeConsumables(e.target.checked)}
                    className="accent-[#007791] rounded"
                  />
                  <div>
                    <div className="font-bold text-slate-800 text-xs">
                      Add Sealed Fresh Consumables Kit (+₹199)
                    </div>
                    <div className="text-[10px] text-slate-500">
                      Brand-new factory-sealed mask/cannula &amp; tubing blister pack
                    </div>
                  </div>
                </div>
                <span className="font-mono font-bold text-[#007791]">₹199</span>
              </label>

              {item.requiresPrescription && (
                <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-xl flex items-start gap-2.5">
                  <FileCheck className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <div className="font-bold text-amber-950 text-xs">
                      Doctor&apos;s Prescription Confirmation
                    </div>
                    <p className="text-[11px] text-amber-800 mt-0.5">
                      For respiratory &amp; life-support devices, please confirm you hold an attending physician&apos;s recommendation.
                    </p>
                    <label className="flex items-center gap-2 mt-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={prescriptionAttached}
                        onChange={(e) => setPrescriptionAttached(e.target.checked)}
                        className="rounded accent-[#007791]"
                      />
                      <span className="text-xs font-semibold text-slate-800">
                        Prescription verified &amp; ready for courier check
                      </span>
                    </label>
                  </div>
                </div>
              )}

              {/* Patient & Delivery Fields */}
              <div className="space-y-3 pt-1">
                <div className="font-bold text-slate-800 text-xs">Patient &amp; Delivery Address:</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-500 font-medium mb-1">Patient / Caregiver Name</label>
                    <input
                      type="text"
                      value={patientName}
                      onChange={(e) => setPatientName(e.target.value)}
                      required
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#007791]/30 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-500 font-medium mb-1">Mobile Number</label>
                    <input
                      type="text"
                      value={patientPhone}
                      onChange={(e) => setPatientPhone(e.target.value)}
                      required
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#007791]/30 text-xs font-mono"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-slate-500 font-medium mb-1">Doorstep Address</label>
                  <input
                    type="text"
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#007791]/30 text-xs"
                  />
                </div>
              </div>

              {/* Price Summary */}
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2">
                <div className="font-bold text-slate-800 text-xs pb-1 border-b border-slate-200 flex items-center justify-between">
                  <span>Transparent Pricing Summary</span>
                  <span className="text-[10px] font-normal text-slate-500">
                    Owner ₹{ownerDaily}/day + {commissionPct}% fee
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Equipment Rent ({tenureDays} days @ ₹{buyerDaily}/day)</span>
                  <span className="font-mono font-semibold text-slate-800">₹{baseRent.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span className="flex items-center gap-1">
                    <span>100% Refundable Security Deposit</span>
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  </span>
                  <span className="font-mono font-semibold text-slate-800">
                    ₹{refundableDeposit.toLocaleString('en-IN')}
                  </span>
                </div>
                {consumablesFee > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <span>Sealed Consumables Kit</span>
                    <span className="font-mono font-semibold text-slate-800">₹{consumablesFee}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600">
                  <span>
                    {fulfilmentMode === 'SELF_PICKUP' ? 'Self-Pickup (Owner Location)' : 'Doorstep Courier Delivery'}
                  </span>
                  <span className="font-mono font-semibold text-slate-800">
                    {deliveryFee === 0 ? '₹0 (Free)' : `₹${deliveryFee}`}
                  </span>
                </div>
                <div className="pt-2 border-t border-slate-200 flex justify-between items-center text-sm font-black text-slate-900">
                  <div>
                    <span>Total Payable Now</span>
                    <span className="block text-[10px] text-emerald-600 font-medium">
                      Includes ₹{refundableDeposit.toLocaleString('en-IN')} deposit refunded on return
                    </span>
                  </div>
                  <span className="text-base font-mono text-[#007791]">
                    ₹{totalAmount.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              <button
                type="submit"
                disabled={Boolean(isDateClash)}
                className="w-full py-3.5 rounded-xl bg-[#007791] hover:bg-[#005f73] text-white font-bold text-xs shadow-md flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
              >
                <span>Proceed to Payment (₹{totalAmount.toLocaleString('en-IN')})</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {step === 'payment' && (
            <div className="space-y-4">
              <button
                type="button"
                onClick={() => setStep('details')}
                className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1 font-semibold"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Delivery Details</span>
              </button>

              <div className="p-4 bg-sky-50 border border-sky-200 rounded-2xl flex items-center justify-between">
                <div>
                  <span className="text-[10px] uppercase font-bold text-sky-800">Escrow Protected Checkout</span>
                  <div className="text-sm font-black text-sky-950">
                    Order Total: ₹{totalAmount.toLocaleString('en-IN')}
                  </div>
                  <div className="text-[11px] text-sky-700">
                    Deposit ₹{refundableDeposit.toLocaleString('en-IN')} held safely in escrow
                  </div>
                </div>
                <div className="w-10 h-10 rounded-xl bg-white border border-sky-200 flex items-center justify-center text-sky-700">
                  <Lock className="w-5 h-5" />
                </div>
              </div>

              <div className="space-y-2">
                <label className="font-bold text-slate-700 block">Select Payment Mode:</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'UPI', label: 'Instant UPI / QR', icon: Smartphone },
                    { id: 'CARD', label: 'Debit / Credit Card', icon: CreditCard },
                    { id: 'NETBANKING', label: 'Net Banking', icon: Building2 },
                  ].map((m) => {
                    const Icon = m.icon;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setPaymentMethod(m.id as 'UPI' | 'CARD' | 'NETBANKING')}
                        className={`p-3 rounded-xl border text-center transition-colors ${
                          paymentMethod === m.id
                            ? 'bg-[#007791] text-white border-[#007791] shadow-xs'
                            : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
                        }`}
                      >
                        <Icon className="w-4 h-4 mx-auto mb-1" />
                        <span className="font-bold text-[11px] block">{m.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {paymentMethod === 'UPI' && (
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {['GPay', 'PhonePe', 'Paytm', 'BHIM'].map((app) => (
                      <button
                        key={app}
                        type="button"
                        onClick={() => setSelectedUpiApp(app)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                          selectedUpiApp === app
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-700 border-slate-200'
                        }`}
                      >
                        {app}
                      </button>
                    ))}
                  </div>
                  <div>
                    <label className="block text-slate-500 font-medium mb-1">Enter UPI ID</label>
                    <input
                      type="text"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono text-xs bg-white"
                    />
                  </div>
                </div>
              )}

              {paymentMethod === 'CARD' && (
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                  <div>
                    <label className="block text-slate-500 font-medium mb-1">Card Number</label>
                    <input
                      type="text"
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono text-xs bg-white"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-500 font-medium mb-1">Expiry</label>
                      <input
                        type="text"
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono text-xs bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-500 font-medium mb-1">CVV</label>
                      <input
                        type="password"
                        value={cardCvv}
                        onChange={(e) => setCardCvv(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono text-xs bg-white"
                      />
                    </div>
                  </div>
                </div>
              )}

              {paymentMethod === 'NETBANKING' && (
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
                  <label className="block text-slate-500 font-medium">Select Bank:</label>
                  <select
                    value={selectedBank}
                    onChange={(e) => setSelectedBank(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold"
                  >
                    <option>HDFC Bank</option>
                    <option>ICICI Bank</option>
                    <option>State Bank of India (SBI)</option>
                    <option>Axis Bank</option>
                    <option>Kotak Mahindra Bank</option>
                  </select>
                </div>
              )}

              <button
                type="button"
                onClick={handlePayNow}
                className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm shadow-md flex items-center justify-center gap-2 transition-colors"
              >
                <Lock className="w-4 h-4" />
                <span>Authorize &amp; Pay ₹{totalAmount.toLocaleString('en-IN')}</span>
              </button>
            </div>
          )}

          {step === 'processing' && (
            <div className="py-16 text-center space-y-4">
              <div className="w-12 h-12 border-4 border-[#007791] border-t-transparent rounded-full animate-spin mx-auto" />
              <h4 className="text-base font-bold text-slate-900">
                Creating Escrow Booking &amp; Locking Calendar...
              </h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Saving your order to database and generating doorstep courier OTPs.
              </p>
            </div>
          )}

          {step === 'receipt' && completedBooking && (
            <div className="space-y-4">
              <div className="bg-emerald-50 border-2 border-emerald-200 rounded-2xl p-5 text-center">
                <div className="w-12 h-12 rounded-full bg-emerald-600 text-white flex items-center justify-center mx-auto mb-2 shadow-xs">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                  Order Confirmed
                </span>
                <h4 className="text-lg font-black text-emerald-950 mt-0.5">Rental Booking Confirmed!</h4>
                <p className="text-xs text-emerald-800 mt-1">
                  Order ID: <span className="font-mono font-bold">{completedBooking.bookingId}</span> • Tx:{' '}
                  <span className="font-mono">{completedBooking.transactionId}</span>
                </p>
              </div>

              <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50 space-y-3">
                <div className="flex justify-between items-center pb-2 border-b border-slate-200">
                  <span className="font-bold text-slate-800">Booking Summary</span>
                  <span className="px-2 py-0.5 bg-blue-100 text-blue-800 font-bold rounded-full text-[10px]">
                    Status: {completedBooking.orderStatus}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <div>
                    <span className="text-slate-400 block text-[10px]">Equipment:</span>
                    <span className="font-semibold text-slate-800 block">{completedBooking.equipment.title}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Rental Period:</span>
                    <span className="font-semibold text-slate-800">
                      {completedBooking.startDate} – {completedBooking.endDate} ({completedBooking.tenureDays}d)
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Delivering To:</span>
                    <span className="font-semibold text-slate-800">{completedBooking.deliveryAddress}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Courier Tracking:</span>
                    <span className="font-semibold text-slate-800">
                      {completedBooking.porterTracking.driverName} (OTP: {completedBooking.porterTracking.pickupOtp})
                    </span>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-[11px]">
                  <div className="bg-white p-2 rounded-xl border border-slate-200">
                    <span className="text-[9px] text-slate-400 uppercase font-bold block">Owner Share</span>
                    <span className="font-bold font-mono text-amber-700">₹{completedBooking.financials.ownerShare}</span>
                  </div>
                  <div className="bg-white p-2 rounded-xl border border-slate-200">
                    <span className="text-[9px] text-slate-400 uppercase font-bold block">Platform Fee</span>
                    <span className="font-bold font-mono text-[#007791]">
                      ₹{completedBooking.financials.adminCommission}
                    </span>
                  </div>
                  <div className="bg-white p-2 rounded-xl border border-slate-200">
                    <span className="text-[9px] text-slate-400 uppercase font-bold block">Deposit Held</span>
                    <span className="font-bold font-mono text-slate-800">
                      ₹{completedBooking.financials.refundableDeposit}
                    </span>
                  </div>
                  <div className="bg-white p-2 rounded-xl border border-slate-200">
                    <span className="text-[9px] text-slate-400 uppercase font-bold block">Total Paid</span>
                    <span className="font-bold font-mono text-emerald-700">
                      ₹{completedBooking.financials.totalPaid}
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-full py-3 rounded-xl bg-[#007791] text-white font-bold text-xs hover:bg-[#005f73] transition-colors"
              >
                Done &amp; Return to Marketplace
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
