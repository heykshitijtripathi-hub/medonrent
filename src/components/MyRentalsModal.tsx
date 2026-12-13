'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import {
  X,
  Package,
  Truck,
  RefreshCw,
  Clock,
  ShieldCheck,
  Star,
  MapPin,
  Plus,
  Trash2,
} from 'lucide-react';
import { CompletedBooking } from './CheckoutModal';

interface SavedAddress {
  id: string;
  label: string;
  recipient: string;
  phone: string;
  addressLine: string;
  locality: string;
  city: string;
  pincode: string;
  isDefault: boolean;
}

interface MyRentalsModalProps {
  isOpen: boolean;
  onClose: () => void;
  bookings: CompletedBooking[];
  onExtendBooking: (bookingId: string, additionalDays: number) => Promise<void> | void;
  onReturnBooking: (bookingId: string) => Promise<void> | void;
}

export default function MyRentalsModal({
  isOpen,
  onClose,
  bookings,
  onExtendBooking,
  onReturnBooking,
}: MyRentalsModalProps) {
  const [activeTab, setActiveTab] = useState<'active' | 'history' | 'refunds' | 'addresses'>('active');
  const [extendingBookingId, setExtendingBookingId] = useState<string | null>(null);
  const [returnProcessingId, setReturnProcessingId] = useState<string | null>(null);
  const [reviewedBookings, setReviewedBookings] = useState<Record<string, number>>({});
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [showAddAddress, setShowAddAddress] = useState(false);
  const [newAddr, setNewAddr] = useState({
    label: '',
    recipient: '',
    phone: '',
    addressLine: '',
    city: 'Delhi NCR',
    pincode: '',
  });

  useEffect(() => {
    if (isOpen) {
      fetch('/api/addresses')
        .then((r) => r.json())
        .then((d) => {
          if (d.success && Array.isArray(d.addresses)) setAddresses(d.addresses);
        })
        .catch(() => {});
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleReturnClick = async (bookingId: string) => {
    setReturnProcessingId(bookingId);
    try {
      await onReturnBooking(bookingId);
    } finally {
      setReturnProcessingId(null);
    }
  };

  const handleRateBooking = async (bookingId: string, stars: number) => {
    setReviewedBookings((prev) => ({ ...prev, [bookingId]: stars }));
    try {
      await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingId, rating: stars }),
      });
    } catch {
      // ignore
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/addresses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newAddr),
    });
    const data = await res.json();
    if (data.success && data.address) {
      setAddresses((prev) => [data.address, ...prev]);
      setNewAddr({ label: '', recipient: '', phone: '', addressLine: '', city: 'Delhi NCR', pincode: '' });
      setShowAddAddress(false);
    }
  };

  const handleDeleteAddress = async (id: string) => {
    await fetch(`/api/addresses?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    setAddresses((prev) => prev.filter((a) => a.id !== id));
  };

  const activeBookings = bookings.filter(
    (b) => b.orderStatus !== 'Completed' && b.orderStatus !== 'COMPLETED_REFUNDED' && b.orderStatus !== 'Cancelled'
  );
  const pastBookings = bookings.filter(
    (b) => b.orderStatus === 'Completed' || b.orderStatus === 'COMPLETED_REFUNDED'
  );

  const pipelineSteps = [
    'Confirmed',
    'Processing',
    'Shipped',
    'Delivered',
    'Rental active',
    'Return requested',
    'Completed',
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-6 overflow-y-auto bg-slate-900/75">
      <div className="relative w-full max-w-4xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-auto flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 bg-[#0B192C] text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-cyan-500/20 text-cyan-300 flex items-center justify-center shrink-0">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider bg-cyan-400/20 text-cyan-200 px-2 py-0.5 rounded-full">
                Renter Care Dashboard
              </span>
              <h3 className="text-sm sm:text-base font-bold text-white mt-0.5">
                Active Rentals, Delivery Tracking &amp; Deposit Refunds
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close my rentals"
            className="w-8 h-8 rounded-full bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-4 sm:px-6 bg-slate-50 border-b border-slate-200 flex items-center gap-2 py-2.5 overflow-x-auto text-xs">
          {[
            { id: 'active', label: `Active Rentals (${activeBookings.length})`, icon: Truck },
            { id: 'history', label: `History (${pastBookings.length})`, icon: Clock },
            { id: 'refunds', label: 'Escrow & Refunds', icon: ShieldCheck },
            { id: 'addresses', label: `Addresses (${addresses.length})`, icon: MapPin },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                type="button"
                key={tab.id}
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`px-3.5 py-1.5 rounded-xl font-bold transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-[#007791] text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-200/60'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 text-xs space-y-5">
          {activeTab === 'active' && (
            <div className="space-y-4">
              {activeBookings.length === 0 ? (
                <div className="text-center py-12 bg-slate-50 rounded-2xl border border-slate-200">
                  <Package className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                  <h4 className="font-bold text-slate-700 text-sm">No Active Rentals Right Now</h4>
                  <p className="text-slate-500 text-xs mt-1 max-w-xs mx-auto">
                    Browse verified medical equipment with transparent daily pricing and 100% refundable escrow protection.
                  </p>
                  <button
                    type="button"
                    onClick={onClose}
                    className="mt-4 px-5 py-2 rounded-xl bg-[#007791] text-white font-bold text-xs"
                  >
                    Browse Equipment Catalog
                  </button>
                </div>
              ) : (
                activeBookings.map((booking) => {
                  const stepIdx = Math.max(
                    0,
                    pipelineSteps.findIndex((s) => s.toLowerCase() === booking.orderStatus.toLowerCase())
                  );
                  return (
                    <div
                      key={booking.bookingId}
                      className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4 shadow-xs"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                        <div className="flex items-center gap-3">
                          <div className="relative w-14 h-14 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                            <Image
                              src={booking.equipment.image}
                              alt={booking.equipment.title}
                              fill
                              sizes="56px"
                              className="object-cover"
                            />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-[#007791]">
                                Order #{booking.bookingId}
                              </span>
                              <span className="text-slate-300">•</span>
                              <span className="text-[10px] text-slate-500">{booking.paymentMethod}</span>
                            </div>
                            <h4 className="font-bold text-slate-900 text-sm">{booking.equipment.title}</h4>
                            <span className="text-[11px] text-slate-500">
                              {booking.patientName} • {booking.deliveryAddress}
                            </span>
                          </div>
                        </div>

                        <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 self-start sm:self-auto">
                          {booking.orderStatus} ({booking.tenureDays} Days)
                        </span>
                      </div>

                      {/* Order Pipeline */}
                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                        <div className="text-[11px] font-bold text-slate-700 mb-2 flex flex-wrap items-center justify-between gap-1">
                          <span>Live Order Status</span>
                          <span className="text-[10px] text-[#007791]">
                            Courier: {booking.porterTracking.driverName}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-7 gap-1.5 text-center text-[10px]">
                          {pipelineSteps.map((label, i) => (
                            <div
                              key={label}
                              className={`p-1.5 rounded-lg border font-bold ${
                                i === stepIdx
                                  ? 'bg-[#007791] text-white border-[#007791]'
                                  : i < stepIdx
                                  ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                                  : 'bg-white text-slate-400 border-slate-200'
                              }`}
                            >
                              {i + 1}. {label}
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Detail Cards */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                          <span className="text-[10px] text-slate-400 uppercase font-bold block">Rental Period</span>
                          <div className="font-bold text-slate-800 mt-0.5">
                            {booking.startDate} – {booking.endDate}
                          </div>
                          <span className="text-[10px] text-slate-500">{booking.tenureDays} days total</span>
                        </div>

                        <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                          <span className="text-[10px] text-slate-400 uppercase font-bold block">
                            Refundable Security Deposit
                          </span>
                          <div className="font-bold text-emerald-700 font-mono text-sm mt-0.5">
                            ₹{booking.financials.refundableDeposit.toLocaleString('en-IN')}
                          </div>
                          <span className="text-[10px] text-emerald-600 font-medium">
                            Held safely in Escrow • 100% refundable
                          </span>
                        </div>

                        <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                          <span className="text-[10px] text-slate-400 uppercase font-bold block">
                            Handover Verification OTPs
                          </span>
                          <div className="font-bold text-slate-800 mt-0.5">
                            Delivery: <strong className="font-mono">{booking.porterTracking.pickupOtp}</strong> • Return:{' '}
                            <strong className="font-mono">{booking.porterTracking.returnOtp}</strong>
                          </div>
                          <span className="text-[10px] text-slate-500">Share with courier at doorstep</span>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
                        {extendingBookingId === booking.bookingId ? (
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-slate-700">Extend by:</span>
                            <button
                              type="button"
                              onClick={async () => {
                                await onExtendBooking(booking.bookingId, 5);
                                setExtendingBookingId(null);
                              }}
                              className="px-3 py-1.5 rounded-lg bg-[#007791] text-white font-bold"
                            >
                              +5 Days (₹{booking.financials.buyerDailyRate * 5})
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await onExtendBooking(booking.bookingId, 15);
                                setExtendingBookingId(null);
                              }}
                              className="px-3 py-1.5 rounded-lg bg-[#007791] text-white font-bold"
                            >
                              +15 Days (₹{booking.financials.buyerDailyRate * 15})
                            </button>
                            <button
                              type="button"
                              onClick={() => setExtendingBookingId(null)}
                              className="text-slate-500 hover:text-slate-700 px-2"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setExtendingBookingId(booking.bookingId)}
                            className="px-3.5 py-2 rounded-xl border border-slate-200 font-bold text-slate-700 hover:bg-slate-50 flex items-center gap-1.5"
                          >
                            <RefreshCw className="w-3.5 h-3.5 text-[#007791]" />
                            <span>Extend Rental</span>
                          </button>
                        )}

                        {booking.orderStatus === 'Return requested' ? (
                          <span className="px-4 py-2 rounded-xl bg-amber-100 text-amber-800 font-bold border border-amber-200">
                            Return Pickup Scheduled • Pending Inspection
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => void handleReturnClick(booking.bookingId)}
                            disabled={returnProcessingId === booking.bookingId}
                            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-2 shadow-xs transition-colors disabled:opacity-50"
                          >
                            <Truck className="w-4 h-4" />
                            <span>
                              {returnProcessingId === booking.bookingId
                                ? 'Scheduling Pickup...'
                                : `Request Return & Refund ₹${booking.financials.refundableDeposit}`}
                            </span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {activeTab === 'history' && (
            <div className="space-y-4">
              {pastBookings.length === 0 ? (
                <div className="text-center py-12 bg-slate-50 rounded-2xl border border-slate-200">
                  <Clock className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                  <h4 className="font-bold text-slate-700 text-xs">No Completed Rentals Yet</h4>
                  <p className="text-slate-500 text-[11px] mt-0.5">
                    Completed rentals and deposit refund receipts appear here.
                  </p>
                </div>
              ) : (
                pastBookings.map((b) => (
                  <div key={b.bookingId} className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
                    <div className="flex justify-between items-center pb-2 border-b border-slate-200">
                      <div>
                        <span className="font-bold text-slate-900">{b.equipment.title}</span>
                        <span className="text-[11px] text-slate-500 block">
                          Order #{b.bookingId} • {b.startDate} to {b.endDate}
                        </span>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                        Returned &amp; Settled
                      </span>
                    </div>

                    <div className="bg-white p-3 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <span className="font-bold text-slate-800 block text-xs">
                          Rate your experience with this equipment:
                        </span>
                        <span className="text-[11px] text-slate-500">
                          Your rating updates the verified owner score.
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            type="button"
                            key={star}
                            onClick={() => void handleRateBooking(b.bookingId, star)}
                            className="p-1 text-amber-400 hover:scale-110 transition-transform"
                          >
                            <Star
                              className={`w-5 h-5 ${
                                (reviewedBookings[b.bookingId] || 5) >= star
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'text-slate-300'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'refunds' && (
            <div className="space-y-4">
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl space-y-1">
                <div className="flex items-center gap-2 text-emerald-900 font-bold text-xs">
                  <ShieldCheck className="w-4 h-4 text-emerald-700" />
                  <span>Escrow Security Deposit Protection</span>
                </div>
                <p className="text-[11px] text-emerald-800">
                  Every deposit is held in a segregated escrow account. Upon return pickup and inspection clearance, 100% of your deposit is refunded back to your original payment method.
                </p>
              </div>

              <div className="border border-slate-200 rounded-2xl overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[520px]">
                  <thead className="bg-slate-100 border-b border-slate-200 text-slate-700 font-bold">
                    <tr>
                      <th className="px-4 py-2.5">Equipment</th>
                      <th className="px-4 py-2.5">Deposit</th>
                      <th className="px-4 py-2.5">Escrow Status</th>
                      <th className="px-4 py-2.5 text-right">Settlement</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {bookings.map((b) => (
                      <tr key={b.bookingId}>
                        <td className="px-4 py-3 font-semibold text-slate-800">{b.equipment.title}</td>
                        <td className="px-4 py-3 font-mono font-bold text-slate-900">
                          ₹{b.financials.refundableDeposit.toLocaleString('en-IN')}
                        </td>
                        <td className="px-4 py-3">
                          {b.orderStatus === 'Completed' ? (
                            <span className="text-emerald-700 font-bold">✓ Cleared &amp; Refunded</span>
                          ) : (
                            <span className="text-blue-700 font-medium">Held in Escrow</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right text-[11px] text-slate-500">
                          {b.orderStatus === 'Completed'
                            ? `₹${b.financials.depositRefunded ?? b.financials.refundableDeposit} Refunded`
                            : 'Pending Return'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'addresses' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-slate-800 text-xs">Saved Delivery Locations</h4>
                <button
                  type="button"
                  onClick={() => setShowAddAddress(!showAddAddress)}
                  className="px-3 py-1.5 rounded-xl bg-[#007791] text-white font-bold text-xs flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Address</span>
                </button>
              </div>

              {showAddAddress && (
                <form
                  onSubmit={handleAddAddress}
                  className="p-4 rounded-2xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3"
                >
                  <input
                    required
                    placeholder="Label (e.g. Home, Parents)"
                    value={newAddr.label}
                    onChange={(e) => setNewAddr({ ...newAddr, label: e.target.value })}
                    className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                  />
                  <input
                    required
                    placeholder="Recipient Name"
                    value={newAddr.recipient}
                    onChange={(e) => setNewAddr({ ...newAddr, recipient: e.target.value })}
                    className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                  />
                  <input
                    required
                    placeholder="Phone (+91 ...)"
                    value={newAddr.phone}
                    onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value })}
                    className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                  />
                  <input
                    required
                    placeholder="Pincode (e.g. 122002)"
                    value={newAddr.pincode}
                    onChange={(e) => setNewAddr({ ...newAddr, pincode: e.target.value })}
                    className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                  />
                  <input
                    required
                    placeholder="Full Street / Flat Address"
                    value={newAddr.addressLine}
                    onChange={(e) => setNewAddr({ ...newAddr, addressLine: e.target.value })}
                    className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                  />
                  <button
                    type="submit"
                    className="sm:col-span-2 py-2 rounded-xl bg-emerald-600 text-white font-bold text-xs"
                  >
                    Save Delivery Address
                  </button>
                </form>
              )}

              {addresses.map((addr) => (
                <div
                  key={addr.id}
                  className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex items-start justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    <MapPin className="w-4 h-4 text-[#007791] mt-0.5 shrink-0" />
                    <div>
                      <span className="font-bold text-slate-900 block text-xs">
                        {addr.label} {addr.isDefault ? '(Default)' : ''}
                      </span>
                      <p className="text-[11px] text-slate-600 mt-0.5">
                        {addr.addressLine}, {addr.city} - {addr.pincode}
                      </p>
                      <span className="text-[10px] text-slate-400 mt-1 block">
                        Contact: {addr.recipient} ({addr.phone})
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDeleteAddress(addr.id)}
                    aria-label="Delete address"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
