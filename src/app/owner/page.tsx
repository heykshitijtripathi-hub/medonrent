'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Building2,
  ArrowLeft,
  PlusCircle,
  Wallet,
  PackageCheck,
  Clock,
  CheckCircle2,
  XCircle,
  Power,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import GoogleAuthModal from '@/components/GoogleAuthModal';
import ListingWizardModal from '@/components/ListingWizardModal';
import type { EquipmentItem } from '@/data/initialEquipment';
import type { CompletedBooking } from '@/components/CheckoutModal';

function OwnerPortalContent() {
  const { user, openAuthModal, logout } = useAuth();
  const [listings, setListings] = useState<EquipmentItem[]>([]);
  const [bookings, setBookings] = useState<CompletedBooking[]>([]);
  const [activeTab, setActiveTab] = useState<'listings' | 'requests' | 'payouts'>('listings');
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const fetchOwnerData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/owner/dashboard');
      const data = await res.json();
      if (res.ok && data.success) {
        setListings(data.listings || []);
        setBookings(data.bookings || []);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user?.role === 'LENDER') {
      void fetchOwnerData();
    }
  }, [user, fetchOwnerData]);

  const handleBookingDecision = async (bookingId: string, decision: 'ACCEPTED' | 'REJECTED') => {
    const res = await fetch('/api/owner/dashboard', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bookingId, ownerAcceptanceStatus: decision }),
    });
    const data = await res.json();
    if (data.success && data.booking) {
      setBookings((prev) =>
        prev.map((b) => (b.bookingId === bookingId ? data.booking : b))
      );
      notify(`Booking #${bookingId} ${decision.toLowerCase()}.`);
    }
  };

  const handleToggleMaintenance = async (
    listingId: string,
    maintenanceStatus: 'OPERATIONAL' | 'MAINTENANCE'
  ) => {
    const res = await fetch('/api/owner/dashboard', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ listingId, maintenanceStatus }),
    });
    const data = await res.json();
    if (data.success && data.listing) {
      setListings((prev) => prev.map((l) => (l.id === listingId ? data.listing : l)));
      notify(`Unit status updated to ${maintenanceStatus}.`);
    }
  };

  if (!user || user.role !== 'LENDER') {
    return (
      <div className="min-h-screen bg-[#0B192C] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 shadow-2xl text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto border border-amber-200">
            <Building2 className="w-7 h-7" />
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-amber-100 text-amber-800 px-2.5 py-1 rounded-full">
              Partner Account
            </span>
            <h1 className="text-xl font-black text-slate-900 mt-2">
              Equipment Owner Portal
            </h1>
            <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
              Sign in with your Gmail account as an <strong>Equipment Owner</strong> to manage listings, accept bookings, and view payouts.
            </p>
          </div>

          {user && user.role !== 'LENDER' && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
              Currently signed in as Customer (<strong>{user.email}</strong>). Switch to an Equipment Owner Gmail session below.
            </div>
          )}

          <button
            type="button"
            onClick={() => openAuthModal('LENDER')}
            className="w-full py-3.5 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-md transition-colors"
          >
            Sign in with Gmail as Equipment Owner →
          </button>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Customer Storefront</span>
          </Link>
        </div>
        <GoogleAuthModal />
      </div>
    );
  }

  const paidShare = bookings
    .filter((b) => b.financials.ownerPayoutStatus === 'PAID')
    .reduce((sum, b) => sum + b.financials.ownerShare, 0);
  const pendingShare = bookings
    .filter((b) => b.financials.ownerPayoutStatus !== 'PAID' && b.orderStatus !== 'Cancelled')
    .reduce((sum, b) => sum + b.financials.ownerShare, 0);

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col text-xs text-slate-800">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-3 rounded-2xl bg-[#0B192C] text-white font-bold text-xs shadow-2xl border border-amber-500/40 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}

      {/* Header */}
      <header className="bg-gradient-to-r from-amber-950 via-slate-900 to-[#0B192C] text-white border-b border-slate-800 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
              title="Back to Storefront"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded-full border border-amber-500/30">
                  Equipment Owner Portal
                </span>
                <span className="text-[11px] text-slate-300 hidden sm:inline">{user.email}</span>
              </div>
              <h1 className="text-sm sm:text-base font-black text-white mt-0.5">
                {user.name} — Inventory, Fulfilment &amp; Payouts
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void fetchOwnerData()}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200"
              aria-label="Refresh owner data"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => setIsWizardOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs flex items-center gap-1.5"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>List Equipment</span>
            </button>
            <button
              type="button"
              onClick={() => void logout()}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 w-full space-y-6">
        {/* KPI Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between text-slate-500 font-semibold">
              <span>Settled Owner Payouts (85%)</span>
              <Wallet className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-2xl font-black text-slate-900 font-mono mt-1">
              ₹{paidShare.toLocaleString('en-IN')}
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between text-slate-500 font-semibold">
              <span>Active / Pending Settlement</span>
              <Clock className="w-4 h-4 text-amber-600" />
            </div>
            <div className="text-2xl font-black text-amber-700 font-mono mt-1">
              ₹{pendingShare.toLocaleString('en-IN')}
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between text-slate-500 font-semibold">
              <span>My Equipment Units</span>
              <PackageCheck className="w-4 h-4 text-[#007791]" />
            </div>
            <div className="text-2xl font-black text-slate-900 font-mono mt-1">
              {listings.length} Units
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="bg-white p-1.5 rounded-2xl border border-slate-200 inline-flex flex-wrap gap-1.5">
          {[
            { id: 'listings', label: `My Equipment (${listings.length})` },
            { id: 'requests', label: `Booking Requests & Fulfilment (${bookings.length})` },
            { id: 'payouts', label: 'Settlement Statements' },
          ].map((t) => (
            <button
              type="button"
              key={t.id}
              onClick={() => setActiveTab(t.id as typeof activeTab)}
              className={`px-4 py-2 rounded-xl font-bold text-xs transition-colors ${
                activeTab === t.id ? 'bg-amber-600 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab 1: My Equipment */}
        {activeTab === 'listings' && (
          <div className="space-y-3">
            {listings.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
                <p className="text-sm font-bold text-slate-700">
                  No equipment listed under {user.email} yet.
                </p>
                <p className="text-xs text-slate-500">
                  Add your first unit with inspection details and GST invoice to start earning 85% per rental.
                </p>
                <button
                  type="button"
                  onClick={() => setIsWizardOpen(true)}
                  className="px-5 py-2.5 rounded-xl bg-amber-600 text-white font-bold text-xs"
                >
                  + List Your First Equipment
                </button>
              </div>
            ) : (
              listings.map((item) => (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="relative w-16 h-16 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                      <Image
                        src={item.image}
                        alt={item.title}
                        fill
                        sizes="64px"
                        className="object-cover"
                      />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-800 border border-slate-200">
                          {item.status}
                        </span>
                        <span className="text-[10px] text-slate-400">ID: {item.id}</span>
                      </div>
                      <h3 className="font-bold text-slate-900 text-sm mt-0.5">{item.title}</h3>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        Rate: <strong className="text-amber-700">₹{item.ownerPricePerDay}/day</strong> •
                        Deposit: ₹{item.securityDeposit} • {item.locality}
                      </div>
                    </div>
                  </div>

                  {item.status !== 'Pending approval' && item.status !== 'Booked' && (
                    <button
                      type="button"
                      onClick={() =>
                        void handleToggleMaintenance(
                          item.id,
                          item.status === 'Live' ? 'MAINTENANCE' : 'OPERATIONAL'
                        )
                      }
                      className={`px-3.5 py-2 rounded-xl border font-bold text-xs flex items-center gap-1.5 ${
                        item.status === 'Live'
                          ? 'border-slate-200 text-slate-700 hover:bg-slate-100'
                          : 'border-emerald-300 bg-emerald-50 text-emerald-800'
                      }`}
                    >
                      <Power className="w-3.5 h-3.5" />
                      <span>{item.status === 'Live' ? 'Pause / Maintenance' : 'Set Operational'}</span>
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {/* Tab 2: Booking Requests & Fulfilment */}
        {activeTab === 'requests' && (
          <div className="space-y-3">
            {bookings.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500">
                No booking requests for your equipment yet.
              </div>
            ) : (
              bookings.map((b) => (
                <div
                  key={b.bookingId}
                  className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3 shadow-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-[#007791]">
                        Order #{b.bookingId}
                      </span>
                      <h3 className="font-bold text-slate-900 text-sm">{b.equipment.title}</h3>
                      <p className="text-[11px] text-slate-500">
                        Customer: {b.patientName} • {b.startDate} – {b.endDate} ({b.tenureDays}d)
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-800 font-bold text-[10px]">
                      {b.orderStatus}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="text-[11px] text-slate-600">
                      Owner Net Payout: <strong className="text-emerald-700 font-mono">₹{b.financials.ownerShare}</strong>{' '}
                      • Handover OTP: <strong className="font-mono">{b.porterTracking.pickupOtp}</strong>
                    </div>

                    {b.orderStatus === 'Confirmed' && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleBookingDecision(b.bookingId, 'ACCEPTED')}
                          className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Accept &amp; Prepare</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleBookingDecision(b.bookingId, 'REJECTED')}
                          className="px-3.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs flex items-center gap-1"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Reject</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Tab 3: Settlements */}
        {activeTab === 'payouts' && (
          <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto shadow-xs">
            <table className="w-full text-left text-xs min-w-[540px]">
              <thead className="bg-slate-100 border-b border-slate-200 font-bold text-slate-700">
                <tr>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Rental Charge</th>
                  <th className="px-4 py-3">Platform Fee (15%)</th>
                  <th className="px-4 py-3">Your Share (85%)</th>
                  <th className="px-4 py-3 text-right">Settlement UTR</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.map((b) => (
                  <tr key={b.bookingId}>
                    <td className="px-4 py-3 font-bold text-slate-900">#{b.bookingId}</td>
                    <td className="px-4 py-3 font-mono">₹{b.financials.baseRent}</td>
                    <td className="px-4 py-3 font-mono text-slate-500">₹{b.financials.adminCommission}</td>
                    <td className="px-4 py-3 font-mono font-bold text-emerald-700">
                      ₹{b.financials.ownerShare}
                    </td>
                    <td className="px-4 py-3 text-right font-mono">
                      {b.financials.ownerPayoutUtr || b.financials.ownerPayoutStatus}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex items-center gap-2 text-[11px] text-slate-500 pt-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>Verified Partner Portal • Showing only your equipment and bookings.</span>
        </div>
      </main>

      {isWizardOpen && (
        <ListingWizardModal
          isOpen={isWizardOpen}
          onClose={() => setIsWizardOpen(false)}
          onListingCreated={(newListing) => {
            setListings((prev) => [newListing, ...prev]);
            notify(`${newListing.title} submitted for Admin approval!`);
          }}
        />
      )}
      <GoogleAuthModal />
    </div>
  );
}

export default function OwnerPortalPage() {
  return (
    <AuthProvider>
      <OwnerPortalContent />
    </AuthProvider>
  );
}
