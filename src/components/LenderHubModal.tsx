'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { X, Building2, PlusCircle, Power, Wallet, PackageCheck, Clock } from 'lucide-react';
import { EquipmentItem } from '@/data/initialEquipment';
import { EQUIPMENT_STATUSES } from '@/data/guideData';
import { CompletedBooking } from './CheckoutModal';

interface LenderHubModalProps {
  isOpen: boolean;
  onClose: () => void;
  myListings: EquipmentItem[];
  bookings?: CompletedBooking[];
  onToggleListingStatus: (id: string) => Promise<void> | void;
  onOpenNewListing: () => void;
}

export default function LenderHubModal({
  isOpen,
  onClose,
  myListings,
  bookings = [],
  onToggleListingStatus,
  onOpenNewListing,
}: LenderHubModalProps) {
  const [activeTab, setActiveTab] = useState<'listings' | 'orders' | 'payouts'>('listings');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('ALL');

  if (!isOpen) return null;

  const paidBookings = bookings.filter((b) => b.financials.ownerPayoutStatus === 'PAID');
  const pendingBookings = bookings.filter((b) => b.financials.ownerPayoutStatus !== 'PAID');

  const totalEarningsReceived = paidBookings.reduce(
    (sum, b) => sum + (b.financials.ownerShare || 0),
    0
  );
  const pendingPayouts = pendingBookings.reduce(
    (sum, b) => sum + (b.financials.ownerShare || 0),
    0
  );

  const filteredListings =
    selectedStatusFilter === 'ALL'
      ? myListings
      : myListings.filter((item) => item.status === selectedStatusFilter);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-6 overflow-y-auto bg-slate-900/75">
      <div className="relative w-full max-w-5xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-auto flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 bg-gradient-to-r from-amber-950 via-slate-900 to-[#0B192C] text-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/30 shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider bg-amber-400/20 text-amber-200 px-2 py-0.5 rounded-full border border-amber-400/30">
                Equipment Owner Portal
              </span>
              <h3 className="text-sm sm:text-base font-bold text-white mt-0.5">
                My Equipment, Verification Status &amp; Bank Payouts
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenNewListing();
              }}
              className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-xs flex items-center gap-1.5"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>List New Equipment</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close owner hub"
              className="w-8 h-8 rounded-full bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="p-4 sm:p-6 bg-slate-50 border-b border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
              <span>Disbursed Earnings</span>
              <Wallet className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-2xl font-black text-slate-900 font-mono mt-1">
              ₹{totalEarningsReceived.toLocaleString('en-IN')}
            </div>
            <span className="text-[11px] text-emerald-600 font-medium">
              Credited via NEFT to registered bank account
            </span>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
              <span>Escrow Held (Active &amp; Inspection)</span>
              <Clock className="w-4 h-4 text-amber-600" />
            </div>
            <div className="text-2xl font-black text-amber-700 font-mono mt-1">
              ₹{pendingPayouts.toLocaleString('en-IN')}
            </div>
            <span className="text-[11px] text-slate-500">
              Released upon return &amp; inspection clearance
            </span>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
              <span>Listed Units</span>
              <PackageCheck className="w-4 h-4 text-[#007791]" />
            </div>
            <div className="text-2xl font-black text-slate-900 font-mono mt-1">
              {myListings.length} Units
            </div>
            <span className="text-[11px] text-slate-500">
              {myListings.filter((i) => i.status === 'Live').length} Live on marketplace
            </span>
          </div>
        </div>

        {/* Tabs Bar */}
        <div className="px-4 sm:px-6 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
          <div className="flex items-center gap-2 overflow-x-auto">
            {[
              { id: 'listings', label: `Listings (${myListings.length})` },
              { id: 'orders', label: `Orders (${bookings.length})` },
              { id: 'payouts', label: `Bank Payout Ledger (${paidBookings.length})` },
            ].map((t) => (
              <button
                type="button"
                key={t.id}
                onClick={() => setActiveTab(t.id as typeof activeTab)}
                className={`px-3.5 py-1.5 rounded-xl font-bold transition-colors whitespace-nowrap ${
                  activeTab === t.id
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {activeTab === 'listings' && (
            <div className="flex items-center gap-1.5 text-xs">
              <span className="text-slate-400 font-medium">Status:</span>
              <select
                value={selectedStatusFilter}
                onChange={(e) => setSelectedStatusFilter(e.target.value)}
                className="px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 font-bold text-slate-700"
              >
                <option value="ALL">All Statuses</option>
                <option value="Live">Live</option>
                <option value="Pending approval">Pending Approval</option>
                <option value="Booked">Booked</option>
                <option value="Rejected">Rejected</option>
                <option value="Paused">Paused</option>
              </select>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 text-xs space-y-4">
          {activeTab === 'listings' && (
            <div className="space-y-3">
              {filteredListings.map((item) => {
                const statusMeta = EQUIPMENT_STATUSES.find((s) => s.status === item.status) || {
                  badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-300',
                };

                return (
                  <div
                    key={item.id}
                    className="p-4 bg-white border border-slate-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs"
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="relative w-14 h-14 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                        <Image
                          src={item.image}
                          alt={item.title}
                          fill
                          sizes="56px"
                          className="object-cover"
                        />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusMeta.badgeColor}`}
                          >
                            {item.status}
                          </span>
                          <span className="text-[10px] text-slate-400">ID: {item.id}</span>
                        </div>
                        <h4 className="font-bold text-slate-900 text-sm mt-0.5">{item.title}</h4>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                          <span>
                            Owner Daily:{' '}
                            <strong className="text-amber-700 font-mono">₹{item.ownerPricePerDay}/day</strong>
                          </span>
                          <span>•</span>
                          <span>Deposit: ₹{item.securityDeposit}</span>
                          <span>•</span>
                          <span>
                            Invoice: {item.purchaseInvoiceVerified ? '✓ Verified' : 'Pending Review'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {item.rejectionReason && (
                        <div className="px-3 py-1 bg-rose-50 text-rose-700 border border-rose-200 rounded-xl text-[11px]">
                          Reason: {item.rejectionReason}
                        </div>
                      )}

                      {item.status !== 'Booked' && item.status !== 'Pending approval' && (
                        <button
                          type="button"
                          onClick={() => void onToggleListingStatus(item.id)}
                          className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors flex items-center gap-1.5 ${
                            item.status === 'Live'
                              ? 'border-slate-200 text-slate-700 hover:bg-slate-100'
                              : 'border-emerald-300 bg-emerald-50 text-emerald-800'
                          }`}
                        >
                          <Power className="w-3.5 h-3.5" />
                          <span>{item.status === 'Live' ? 'Pause Listing' : 'Make Live'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === 'orders' && (
            <div className="space-y-3">
              {bookings.length === 0 ? (
                <div className="text-center py-10 bg-slate-50 rounded-2xl border border-slate-200 text-slate-500">
                  No rental orders recorded yet.
                </div>
              ) : (
                bookings.map((b) => (
                  <div key={b.bookingId} className="p-4 bg-white border border-slate-200 rounded-2xl space-y-3">
                    <div className="flex flex-wrap justify-between items-center gap-2 pb-2 border-b border-slate-100">
                      <div>
                        <span className="font-bold text-slate-900">Order #{b.bookingId}</span>
                        <span className="text-[11px] text-slate-500 block">
                          Renter: {b.patientName} • {b.deliveryAddress}
                        </span>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                        {b.orderStatus}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                      <div>
                        <span className="text-slate-400 text-[10px] block">Equipment</span>
                        <span className="font-semibold text-slate-800">{b.equipment.title}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 text-[10px] block">Owner Rate</span>
                        <span className="font-mono font-bold text-amber-700">
                          ₹{b.financials.ownerDailyRate} / day
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 text-[10px] block">Your Share ({b.tenureDays}d)</span>
                        <span className="font-mono font-bold text-emerald-700">
                          ₹{b.financials.ownerShare.toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'payouts' && (
            <div className="border border-slate-200 rounded-2xl overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[540px]">
                <thead className="bg-slate-100 border-b border-slate-200 font-bold text-slate-700">
                  <tr>
                    <th className="px-4 py-2.5">Order &amp; Equipment</th>
                    <th className="px-4 py-2.5">Renter</th>
                    <th className="px-4 py-2.5">Owner Payout</th>
                    <th className="px-4 py-2.5 text-right">NEFT UTR / Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {bookings.map((b) => (
                    <tr key={b.bookingId}>
                      <td className="px-4 py-3">
                        <span className="font-bold text-slate-800 block">{b.equipment.title}</span>
                        <span className="text-[10px] text-slate-400">
                          #{b.bookingId} • {b.startDate} – {b.endDate}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{b.patientName}</td>
                      <td className="px-4 py-3 font-mono font-black text-emerald-700">
                        ₹{b.financials.ownerShare.toLocaleString('en-IN')}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {b.financials.ownerPayoutStatus === 'PAID' ? (
                          <div>
                            <span className="font-mono text-[11px] font-bold text-slate-800 block">
                              {b.financials.ownerPayoutUtr}
                            </span>
                            <span className="text-[10px] text-emerald-600 font-bold">CREDITED</span>
                          </div>
                        ) : (
                          <span className="text-[11px] font-semibold text-amber-700">
                            {b.financials.ownerPayoutStatus}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
