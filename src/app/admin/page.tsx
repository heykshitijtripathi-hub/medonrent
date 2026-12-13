'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  Wallet,
  ArrowLeft,
  Lock,
  KeyRound,
  ShieldAlert,
  CheckCircle2,
  Truck,
  RotateCcw,
  DollarSign,
  FileText,
  Sliders,
  Download,
  Users,
  MessageSquare,
  RefreshCw,
} from 'lucide-react';
import { EquipmentItem } from '@/data/initialEquipment';
import { ORDER_STATUSES } from '@/data/guideData';
import type { CompletedBooking } from '@/components/CheckoutModal';

interface AdminUser {
  id: string;
  name: string;
  role: string;
  phone: string;
  email?: string;
  city?: string;
  idStatus: string;
  bankStatus: string;
  isBlocked: boolean;
}

interface AdminInquiry {
  id: string;
  type: string;
  name: string;
  phone: string;
  city?: string | null;
  equipment?: string | null;
  message?: string | null;
  prescriptionFileName?: string | null;
  status: string;
  createdAt: string;
}

interface ServiceAreaItem {
  id: string;
  pincode: string;
  areaName: string;
  city: string;
  isActive: boolean;
}

interface AuditLogItem {
  id: string;
  actorId: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  details?: string | null;
  createdAt: string;
}

export default function AdminDashboardPage() {
  const [passcode, setPasscode] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authError, setAuthError] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [activeModule, setActiveModule] = useState<
    | 'approvals'
    | 'commission'
    | 'categories'
    | 'users'
    | 'orders'
    | 'returns'
    | 'payments'
    | 'payouts'
    | 'inquiries'
    | 'audit'
  >('approvals');

  const [listings, setListings] = useState<EquipmentItem[]>([]);
  const [orders, setOrders] = useState<CompletedBooking[]>([]);
  const [usersList, setUsersList] = useState<AdminUser[]>([]);
  const [inquiries, setInquiries] = useState<AdminInquiry[]>([]);
  const [serviceAreas, setServiceAreas] = useState<ServiceAreaItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [newPin, setNewPin] = useState({ pincode: '', areaName: '', city: 'Gurugram' });

  const [rejectionModalId, setRejectionModalId] = useState<string | null>(null);
  const [rejectionReasonText, setRejectionReasonText] = useState('');
  const [inspectionDamageMap, setInspectionDamageMap] = useState<Record<string, number>>({});

  const [globalCommissionPct, setGlobalCommissionPct] = useState<number>(15);
  const [categoryOverrides, setCategoryOverrides] = useState<Record<string, number>>({
    RESPIRATORY: 15,
    HOME_ICU: 15,
    MOBILITY: 15,
    MONITORING: 15,
  });

  const notify = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4000);
  };

  const loadAllAdminData = useCallback(async () => {
    setLoadingData(true);
    try {
      const [lRes, bRes, uRes, sRes, iRes, saRes, alRes] = await Promise.all([
        fetch('/api/listings'),
        fetch('/api/bookings'),
        fetch('/api/admin/users'),
        fetch('/api/admin/settings'),
        fetch('/api/inquiries'),
        fetch('/api/service-areas'),
        fetch('/api/admin/audit-logs'),
      ]);
      const [lData, bData, uData, sData, iData, saData, alData] = await Promise.all([
        lRes.json(),
        bRes.json(),
        uRes.json(),
        sRes.json(),
        iRes.json(),
        saRes.json(),
        alRes.json(),
      ]);

      if (lData.success && Array.isArray(lData.listings)) setListings(lData.listings);
      if (bData.success && Array.isArray(bData.bookings)) setOrders(bData.bookings);
      if (uData.success && Array.isArray(uData.users)) setUsersList(uData.users);
      if (sData.success && sData.config) {
        setGlobalCommissionPct(sData.config.globalCommissionPct);
        setCategoryOverrides(sData.config.categoryOverrides);
      }
      if (iData.success && Array.isArray(iData.inquiries)) setInquiries(iData.inquiries);
      if (saData.success && Array.isArray(saData.areas)) setServiceAreas(saData.areas);
      if (alData.success && Array.isArray(alData.logs)) setAuditLogs(alData.logs);
    } catch {
      notify('Failed to sync latest database records.');
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    fetch('/api/auth/admin')
      .then((r) => r.json())
      .then((d) => {
        if (d.success && d.authenticated) setIsAuthenticated(true);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      void loadAllAdminData();
    }
  }, [isAuthenticated, loadAllAdminData]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(false);
    try {
      const res = await fetch('/api/auth/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setIsAuthenticated(true);
        setAuthError(false);
      } else {
        setAuthError(true);
      }
    } catch {
      setAuthError(true);
    }
  };

  const handleLockAdmin = async () => {
    await fetch('/api/auth/admin', { method: 'DELETE' });
    setIsAuthenticated(false);
  };

  const handleAddServiceArea = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/service-areas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newPin),
    });
    const data = await res.json();
    if (data.success && data.area) {
      setServiceAreas((prev) => [data.area, ...prev.filter((a) => a.pincode !== data.area.pincode)]);
      setNewPin({ pincode: '', areaName: '', city: 'Gurugram' });
      notify(`Serviceable PIN ${data.area.pincode} saved.`);
    }
  };

  const handleToggleServiceArea = async (id: string, isActive: boolean) => {
    const res = await fetch('/api/service-areas', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, isActive: !isActive }),
    });
    const data = await res.json();
    if (data.success && data.area) {
      setServiceAreas((prev) => prev.map((a) => (a.id === id ? data.area : a)));
    }
  };

  const handleApproveListing = async (id: string) => {
    const res = await fetch(`/api/listings/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Live', purchaseInvoiceVerified: true }),
    });
    const data = await res.json();
    if (data.success && data.listing) {
      setListings((prev) => prev.map((item) => (item.id === id ? data.listing : item)));
      notify(`Listing approved and published LIVE (${data.listing.title}).`);
    }
  };

  const handleRejectListing = async (id: string) => {
    if (!rejectionReasonText.trim()) return;
    const res = await fetch(`/api/listings/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Rejected', rejectionReason: rejectionReasonText }),
    });
    const data = await res.json();
    if (data.success && data.listing) {
      setListings((prev) => prev.map((item) => (item.id === id ? data.listing : item)));
      setRejectionModalId(null);
      setRejectionReasonText('');
      notify('Listing marked Rejected with owner feedback.');
    }
  };

  const handleSaveCommissionSettings = async () => {
    const res = await fetch('/api/admin/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ globalCommissionPct, categoryOverrides }),
    });
    const data = await res.json();
    if (data.success) {
      notify('Commission settings saved to database.');
    }
  };

  const handleToggleBlockUser = async (userId: string, currentlyBlocked: boolean) => {
    const res = await fetch('/api/admin/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, isBlocked: !currentlyBlocked }),
    });
    const data = await res.json();
    if (data.success && data.user) {
      setUsersList((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, isBlocked: data.user.isBlocked } : u))
      );
      notify(data.user.isBlocked ? 'User blocked.' : 'User unblocked.');
    }
  };

  const handleVerifyUserKyc = async (userId: string) => {
    const res = await fetch('/api/admin/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, isKycVerified: true }),
    });
    const data = await res.json();
    if (data.success && data.user) {
      setUsersList((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, idStatus: 'Verified' } : u))
      );
      notify('User KYC verified.');
    }
  };

  const handleUpdateOrderStatus = async (orderId: string, newStatus: string) => {
    const res = await fetch(`/api/bookings/${encodeURIComponent(orderId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderStatus: newStatus }),
    });
    const data = await res.json();
    if (data.success && data.booking) {
      setOrders((prev) => prev.map((o) => (o.bookingId === orderId ? data.booking : o)));
      notify(`Order #${orderId} updated to ${newStatus}.`);
    }
  };

  const handleCompleteInspection = async (orderId: string) => {
    const damage = inspectionDamageMap[orderId] || 0;
    const res = await fetch('/api/escrow/release', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        bookingId: orderId,
        conditionConfirmed: true,
        deductionAmount: damage,
      }),
    });
    const data = await res.json();
    if (data.success && data.booking) {
      setOrders((prev) => prev.map((o) => (o.bookingId === orderId ? data.booking : o)));
      void loadAllAdminData();
      notify(`Inspection cleared! ₹${data.settlementDetails.renterRefund.amount} refunded.`);
    }
  };

  const handleDisburseOwnerPayout = async (orderId: string) => {
    const res = await fetch('/api/admin/payouts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bookingId: orderId }),
    });
    const data = await res.json();
    if (data.success && data.booking) {
      setOrders((prev) => prev.map((o) => (o.bookingId === orderId ? data.booking : o)));
      notify(`Owner payout disbursed (UTR: ${data.utr}).`);
    }
  };

  const handleUpdateInquiryStatus = async (id: string, status: string) => {
    const res = await fetch('/api/inquiries', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status }),
    });
    const data = await res.json();
    if (data.success && data.inquiry) {
      setInquiries((prev) => prev.map((inq) => (inq.id === id ? data.inquiry : inq)));
      notify(`Inquiry marked ${status}.`);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#0B192C] flex items-center justify-center p-4">
        <div className="w-full max-w-sm bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-slate-700 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-cyan-50 text-[#007791] flex items-center justify-center mx-auto">
            <Lock className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-lg font-black text-slate-900">Admin Control Center</h1>
            <p className="text-xs text-slate-500 mt-1">
              MedOnRent Operations, Escrow &amp; Marketplace Verification
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-3 pt-2">
            <div className="relative">
              <KeyRound className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="password"
                placeholder="Enter Operations PIN"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                autoFocus
                className="w-full pl-10 pr-4 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#007791] font-mono tracking-widest text-center"
              />
            </div>

            {authError && (
              <div className="text-[11px] text-rose-600 font-semibold flex items-center justify-center gap-1">
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>Incorrect PIN. Please verify your operations passcode.</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#007791] hover:bg-[#005F73] text-white font-bold text-xs shadow-md transition-colors"
            >
              Access Admin Control Center
            </button>
            <div className="text-center pt-2">
              <Link href="/" className="text-xs text-slate-400 hover:text-slate-600">
                ← Return to Marketplace Homepage
              </Link>
            </div>
          </form>
        </div>
      </div>
    );
  }

  const pendingApprovalsCount = listings.filter((i) => i.status === 'Pending approval').length;
  const pendingInspectionsCount = orders.filter(
    (o) => o.orderStatus === 'Inspection' || o.orderStatus === 'Return requested'
  ).length;
  const newInquiriesCount = inquiries.filter((i) => i.status === 'NEW').length;

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col text-xs text-slate-800">
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-3 rounded-2xl bg-[#0B192C] text-white font-bold text-xs shadow-2xl border border-cyan-500/40 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Top Header */}
      <header className="bg-[#0B192C] text-white border-b border-slate-800 sticky top-0 z-30">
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
                <span className="text-[10px] font-bold uppercase tracking-wider bg-cyan-500/20 text-cyan-300 px-2 py-0.5 rounded-full border border-cyan-500/30">
                  Operations Console
                </span>
              </div>
              <h1 className="text-sm sm:text-base font-black text-white mt-0.5">
                MedOnRent Admin
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void loadAllAdminData()}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const csvData =
                  'Order ID,Equipment,Buyer,Total Paid,Deposit,Status\n' +
                  orders
                    .map(
                      (o) =>
                        `${o.bookingId},"${o.equipment.title}","${o.patientName}",${o.financials.totalPaid},${o.financials.refundableDeposit},${o.orderStatus}`
                    )
                    .join('\n');
                const blob = new Blob([csvData], { type: 'text/csv' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `medonrent_orders_${Date.now()}.csv`;
                a.click();
              }}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              onClick={() => void handleLockAdmin()}
              className="px-3 py-1.5 rounded-xl bg-rose-600/20 text-rose-300 hover:bg-rose-600/30 font-bold text-xs"
            >
              Lock Admin
            </button>
          </div>
        </div>
      </header>

      {/* Navigation Tabs */}
      <div className="bg-white border-b border-slate-200 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex items-center gap-2 overflow-x-auto">
          {[
            { id: 'approvals', label: '1. Equipment Approval', badge: pendingApprovalsCount },
            { id: 'commission', label: '2. Commission', icon: Sliders },
            { id: 'categories', label: '3. Categories & PINs', icon: FileText },
            { id: 'users', label: '4. Users & KYC', icon: Users },
            { id: 'orders', label: `5. Orders (${orders.length})`, icon: Truck },
            { id: 'returns', label: '6. Returns & Inspection', badge: pendingInspectionsCount, icon: RotateCcw },
            { id: 'payments', label: '7. Escrow Ledger', icon: DollarSign },
            { id: 'payouts', label: '8. Owner Payouts', icon: Wallet },
            { id: 'inquiries', label: '9. Inquiries & Rx', badge: newInquiriesCount, icon: MessageSquare },
            { id: 'audit', label: `10. Audit Logs (${auditLogs.length})`, icon: ShieldAlert },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                type="button"
                key={tab.id}
                onClick={() => setActiveModule(tab.id as typeof activeModule)}
                className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition-colors flex items-center gap-1.5 ${
                  activeModule === tab.id
                    ? 'bg-[#007791] text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {Icon && <Icon className="w-3.5 h-3.5" />}
                <span>{tab.label}</span>
                {tab.badge && tab.badge > 0 ? (
                  <span className="min-w-[16px] h-4 px-1 rounded-full bg-amber-500 text-white text-[9px] font-black flex items-center justify-center">
                    {tab.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 w-full flex-1">
        {/* MODULE 1: APPROVALS */}
        {activeModule === 'approvals' && (
          <div className="space-y-4">
            <div className="p-4 bg-white border border-slate-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
              <div>
                <h2 className="text-base font-black text-slate-900">Equipment Approval Queue</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Review submitted equipment, verify purchase invoices, and publish units LIVE.
                </p>
              </div>
              <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-900 font-bold text-xs self-start sm:self-auto">
                {pendingApprovalsCount} Pending Review
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4">
              {listings.map((item) => (
                <div
                  key={item.id}
                  className={`p-4 rounded-2xl border bg-white ${
                    item.status === 'Pending approval'
                      ? 'border-amber-300 ring-2 ring-amber-100'
                      : 'border-slate-200'
                  }`}
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-start gap-3.5">
                      <div className="relative w-16 h-16 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                        <Image
                          src={item.image}
                          alt={item.title}
                          fill
                          sizes="64px"
                          className="object-cover"
                        />
                      </div>
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              item.status === 'Live'
                                ? 'bg-emerald-100 text-emerald-800'
                                : item.status === 'Pending approval'
                                ? 'bg-amber-100 text-amber-800'
                                : item.status === 'Rejected'
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {item.status}
                          </span>
                          <span className="text-slate-400 text-[10px]">ID: {item.id}</span>
                          <span className="text-slate-500 text-[10px]">Lister: {item.owner.name}</span>
                        </div>
                        <h3 className="font-bold text-slate-900 text-sm">{item.title}</h3>
                        <p className="text-slate-600 text-xs line-clamp-1">{item.description}</p>

                        <div className="flex flex-wrap items-center gap-2 text-[11px] pt-1">
                          <span>
                            Owner: <strong className="font-mono text-amber-700">₹{item.ownerPricePerDay}/d</strong>
                          </span>
                          <span>•</span>
                          <span>
                            Buyer: <strong className="font-mono text-emerald-700">₹{item.dailyRent}/d</strong>
                          </span>
                          <span>•</span>
                          <span className="text-[#007791] font-semibold flex items-center gap-1">
                            <FileText className="w-3.5 h-3.5" />
                            <span>{item.purchaseInvoiceUrl || 'Invoice.pdf'}</span>
                          </span>
                        </div>

                        {item.rejectionReason && (
                          <div className="text-rose-700 text-[11px] font-semibold bg-rose-50 p-2 rounded-lg border border-rose-200 mt-1">
                            Rejection Feedback: {item.rejectionReason}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {item.status !== 'Live' && (
                        <button
                          type="button"
                          onClick={() => void handleApproveListing(item.id)}
                          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs flex items-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Approve &amp; Go LIVE</span>
                        </button>
                      )}

                      {item.status !== 'Rejected' && (
                        <button
                          type="button"
                          onClick={() => setRejectionModalId(item.id)}
                          className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs"
                        >
                          Reject
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {rejectionModalId && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70">
                <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-3 border border-slate-200 shadow-xl">
                  <h4 className="font-bold text-slate-900 text-sm">Reject Listing</h4>
                  <p className="text-slate-500 text-xs">
                    Explain what needs fixing (e.g., clearer serial number photo or GST invoice).
                  </p>
                  <textarea
                    rows={3}
                    placeholder="Enter reason for rejection..."
                    value={rejectionReasonText}
                    onChange={(e) => setRejectionReasonText(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-rose-500"
                  />
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setRejectionModalId(null)}
                      className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 text-xs font-semibold"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleRejectListing(rejectionModalId)}
                      className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700"
                    >
                      Send Rejection
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* MODULE 2: COMMISSION */}
        {activeModule === 'commission' && (
          <div className="space-y-5">
            <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-xs flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-black text-slate-900">Commission Engine</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Persisted platform commission rates applied automatically to new listings.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleSaveCommissionSettings()}
                className="px-4 py-2 rounded-xl bg-[#007791] hover:bg-[#005F73] text-white font-bold text-xs"
              >
                Save Rates to Database
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-5 bg-white border border-slate-200 rounded-2xl space-y-4">
                <span className="font-bold text-slate-900 text-sm block">Global Default Commission</span>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min="5"
                    max="30"
                    value={globalCommissionPct}
                    onChange={(e) => setGlobalCommissionPct(Number(e.target.value))}
                    className="flex-1 accent-[#007791]"
                  />
                  <span className="font-mono text-lg font-black text-[#007791] w-12 text-right">
                    {globalCommissionPct}%
                  </span>
                </div>
                <p className="text-slate-500 text-[11px]">
                  Example: on a ₹500/day owner listing, platform fee is ₹{Math.round(500 * (globalCommissionPct / 100))}/day.
                </p>
              </div>

              <div className="p-5 bg-white border border-slate-200 rounded-2xl space-y-3">
                <span className="font-bold text-slate-900 text-sm block">Per-Category Commission Overrides</span>
                <div className="space-y-2">
                  {Object.entries(categoryOverrides).map(([cat, pct]) => (
                    <div
                      key={cat}
                      className="flex justify-between items-center p-2.5 bg-slate-50 rounded-xl border border-slate-100"
                    >
                      <span className="font-semibold text-slate-700">{cat}</span>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min="5"
                          max="40"
                          value={pct}
                          onChange={(e) =>
                            setCategoryOverrides({ ...categoryOverrides, [cat]: Number(e.target.value) })
                          }
                          className="w-16 p-1 border rounded text-center font-mono font-bold bg-white"
                        />
                        <span className="text-slate-500">%</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* MODULE 3: CATEGORIES */}
        {activeModule === 'categories' && (
          <div className="space-y-4">
            <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-xs">
              <h2 className="text-base font-black text-slate-900">Categories &amp; Compliance Policies</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Active medical device categories and safety requirements.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-white border border-slate-200 rounded-2xl space-y-2">
                <span className="font-bold text-slate-800 block">Respiratory Care</span>
                <p className="text-slate-500 text-[11px]">Oxygen Concentrators, BiPAP, CPAP, Nebulizers</p>
                <span className="inline-block text-[10px] font-bold px-2 py-0.5 bg-amber-100 text-amber-800 rounded">
                  Prescription Verification Required
                </span>
              </div>
              <div className="p-4 bg-white border border-slate-200 rounded-2xl space-y-2">
                <span className="font-bold text-slate-800 block">Home ICU &amp; Recovery</span>
                <p className="text-slate-500 text-[11px]">Motorized Beds, Anti-Bedsore Mattresses, Suction Units</p>
                <span className="inline-block text-[10px] font-bold px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded">
                  Sanitization Certificate Required
                </span>
              </div>
              <div className="p-4 bg-white border border-slate-200 rounded-2xl space-y-2">
                <span className="font-bold text-slate-800 block">Mobility &amp; Rehabilitation</span>
                <p className="text-slate-500 text-[11px]">Powered Wheelchairs, Rollator Walkers, Commode Chairs</p>
                <span className="inline-block text-[10px] font-bold px-2 py-0.5 bg-blue-100 text-blue-800 rounded">
                  Self-Pickup or Courier
                </span>
              </div>
            </div>

            {/* Serviceable PIN Codes Manager */}
            <div className="p-5 bg-white border border-slate-200 rounded-2xl shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-black text-slate-900">Serviceable NCR PIN Codes</h3>
                  <p className="text-[11px] text-slate-500">
                    Gurugram-first pilot zones and active Delhi NCR expansion PIN codes
                  </p>
                </div>
              </div>

              <form onSubmit={handleAddServiceArea} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                <input
                  required
                  maxLength={6}
                  placeholder="PIN (e.g. 122004)"
                  value={newPin.pincode}
                  onChange={(e) => setNewPin({ ...newPin, pincode: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-200 font-mono text-xs"
                />
                <input
                  required
                  placeholder="Area Name"
                  value={newPin.areaName}
                  onChange={(e) => setNewPin({ ...newPin, areaName: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
                <select
                  value={newPin.city}
                  onChange={(e) => setNewPin({ ...newPin, city: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                >
                  <option>Gurugram</option>
                  <option>Delhi</option>
                  <option>Noida</option>
                  <option>Ghaziabad</option>
                  <option>Faridabad</option>
                </select>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#007791] text-white font-bold text-xs"
                >
                  + Add Service PIN
                </button>
              </form>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {serviceAreas.map((area) => (
                  <div
                    key={area.id}
                    className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-2"
                  >
                    <div>
                      <span className="font-mono font-bold text-slate-900">{area.pincode}</span>
                      <span className="text-[11px] text-slate-600 block">
                        {area.areaName} ({area.city})
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleToggleServiceArea(area.id, area.isActive)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold ${
                        area.isActive
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {area.isActive ? 'Active' : 'Paused'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* MODULE 4: USERS & KYC */}
        {activeModule === 'users' && (
          <div className="space-y-4">
            <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-xs">
              <h2 className="text-base font-black text-slate-900">Users &amp; KYC Verification</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Inspect registered renters and owners, verify KYC, or manage access.
              </p>
            </div>

            <div className="border border-slate-200 rounded-2xl overflow-x-auto bg-white shadow-xs">
              <table className="w-full text-left text-xs min-w-[640px]">
                <thead className="bg-slate-100 font-bold text-slate-700 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">User &amp; Phone</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">KYC Status</th>
                    <th className="px-4 py-3">Bank Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {usersList.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <span className="font-bold text-slate-900 block">{u.name}</span>
                        <span className="text-[11px] text-slate-500">{u.phone}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            u.role === 'Owner'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {u.role}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`text-[11px] font-bold ${
                            u.idStatus === 'Verified' ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          {u.idStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-600 font-mono text-[11px]">{u.bankStatus}</td>
                      <td className="px-4 py-3 text-right space-x-2">
                        {u.idStatus !== 'Verified' && (
                          <button
                            type="button"
                            onClick={() => void handleVerifyUserKyc(u.id)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold"
                          >
                            Verify KYC
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleToggleBlockUser(u.id, u.isBlocked)}
                          className={`px-3 py-1 rounded-lg text-xs font-bold ${
                            u.isBlocked
                              ? 'bg-rose-600 text-white'
                              : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                          }`}
                        >
                          {u.isBlocked ? 'Unblock' : 'Block'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* MODULE 5: ORDERS */}
        {activeModule === 'orders' && (
          <div className="space-y-4">
            <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-xs">
              <h2 className="text-base font-black text-slate-900">Orders Management</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Update order lifecycle statuses persisted directly to SQLite.
              </p>
            </div>

            <div className="space-y-3">
              {orders.map((o) => (
                <div key={o.bookingId} className="p-4 bg-white border border-slate-200 rounded-2xl shadow-xs space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-100">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-[#007791]">Order #{o.bookingId}</span>
                      <h3 className="font-bold text-slate-900 text-sm">{o.equipment.title}</h3>
                      <span className="text-slate-500 text-[11px]">
                        Buyer: {o.patientName} ({o.patientPhone}) • {o.deliveryAddress}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-slate-400 font-medium">Status:</span>
                      <select
                        value={o.orderStatus}
                        onChange={(e) => void handleUpdateOrderStatus(o.bookingId, e.target.value)}
                        className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 font-bold text-slate-800 text-xs"
                      >
                        {ORDER_STATUSES.map((st) => (
                          <option key={st.status} value={st.status}>
                            {st.status}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                    <div className="bg-slate-50 p-2.5 rounded-xl">
                      <span className="text-slate-400 block text-[9px] uppercase font-bold">Total Paid</span>
                      <span className="font-mono font-bold text-slate-900">
                        ₹{o.financials.totalPaid.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="bg-slate-50 p-2.5 rounded-xl">
                      <span className="text-slate-400 block text-[9px] uppercase font-bold">Escrow Deposit</span>
                      <span className="font-mono font-bold text-emerald-700">
                        ₹{o.financials.refundableDeposit.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="bg-slate-50 p-2.5 rounded-xl">
                      <span className="text-slate-400 block text-[9px] uppercase font-bold">Courier</span>
                      <span className="font-semibold text-slate-800">
                        {o.porterTracking.driverName} (OTP: {o.porterTracking.pickupOtp})
                      </span>
                    </div>
                    <div className="bg-slate-50 p-2.5 rounded-xl">
                      <span className="text-slate-400 block text-[9px] uppercase font-bold">Duration</span>
                      <span className="font-semibold text-slate-800">{o.tenureDays} Days</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* MODULE 6: RETURNS & INSPECTION */}
        {activeModule === 'returns' && (
          <div className="space-y-4">
            <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-xs">
              <h2 className="text-base font-black text-slate-900">Returns &amp; Inspection Settlement</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Inspect returned equipment, deduct verified damages if any, and release remaining security deposit.
              </p>
            </div>

            <div className="space-y-3">
              {orders.filter((o) => o.orderStatus !== 'Completed' && o.orderStatus !== 'Cancelled').length === 0 ? (
                <div className="p-8 bg-white rounded-2xl border border-slate-200 text-center text-slate-500">
                  All active rentals have been inspected and settled.
                </div>
              ) : (
                orders
                  .filter((o) => o.orderStatus !== 'Completed' && o.orderStatus !== 'Cancelled')
                  .map((o) => (
                    <div
                      key={o.bookingId}
                      className="p-5 bg-white border-2 border-purple-200 rounded-2xl space-y-4 shadow-xs"
                    >
                      <div className="flex flex-wrap justify-between items-center gap-2 pb-2 border-b border-purple-100">
                        <div>
                          <span className="font-bold text-slate-900 text-sm">{o.equipment.title}</span>
                          <span className="text-[11px] text-slate-500 block">
                            Order #{o.bookingId} • Buyer: {o.patientName}
                          </span>
                        </div>
                        <span className="px-3 py-1 rounded-full bg-purple-100 text-purple-900 font-bold text-xs">
                          Status: {o.orderStatus}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                          <span className="text-slate-400 text-[10px] uppercase font-bold block">
                            Held Escrow Deposit
                          </span>
                          <span className="text-base font-mono font-black text-emerald-700">
                            ₹{o.financials.refundableDeposit}
                          </span>
                        </div>

                        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                          <label className="text-slate-600 text-[10px] uppercase font-bold block mb-1">
                            Damage Deduction (₹):
                          </label>
                          <input
                            type="number"
                            min="0"
                            max={o.financials.refundableDeposit}
                            value={inspectionDamageMap[o.bookingId] || 0}
                            onChange={(e) =>
                              setInspectionDamageMap({
                                ...inspectionDamageMap,
                                [o.bookingId]: Number(e.target.value),
                              })
                            }
                            className="w-full p-1.5 border rounded-lg font-mono font-bold text-xs bg-white"
                          />
                        </div>

                        <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200">
                          <span className="text-emerald-800 text-[10px] uppercase font-bold block">
                            Net Buyer Refund
                          </span>
                          <span className="text-base font-mono font-black text-emerald-800">
                            ₹{o.financials.refundableDeposit - (inspectionDamageMap[o.bookingId] || 0)}
                          </span>
                        </div>
                      </div>

                      <div className="flex justify-end pt-2 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => void handleCompleteInspection(o.bookingId)}
                          className="px-5 py-2.5 rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-bold text-xs shadow-xs"
                        >
                          Clear Inspection &amp; Refund Deposit
                        </button>
                      </div>
                    </div>
                  ))
              )}
            </div>
          </div>
        )}

        {/* MODULE 7: ESCROW LEDGER */}
        {activeModule === 'payments' && (
          <div className="space-y-4">
            <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-xs">
              <h2 className="text-base font-black text-slate-900">Payments &amp; Escrow Ledger</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Audit every transaction, deposit hold, and refund settlement.
              </p>
            </div>

            <div className="border border-slate-200 rounded-2xl overflow-x-auto bg-white shadow-xs">
              <table className="w-full text-left text-xs min-w-[600px]">
                <thead className="bg-slate-100 font-bold text-slate-700 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Order &amp; Buyer</th>
                    <th className="px-4 py-3">Gross Payment</th>
                    <th className="px-4 py-3">Deposit Hold</th>
                    <th className="px-4 py-3 text-right">Refund Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {orders.map((o) => (
                    <tr key={o.bookingId}>
                      <td className="px-4 py-3">
                        <span className="font-bold text-slate-900 block">{o.bookingId}</span>
                        <span className="text-[11px] text-slate-500">{o.patientName}</span>
                      </td>
                      <td className="px-4 py-3 font-mono font-bold text-slate-800">
                        ₹{o.financials.totalPaid.toLocaleString('en-IN')}
                      </td>
                      <td className="px-4 py-3 font-mono font-bold text-emerald-700">
                        ₹{o.financials.refundableDeposit.toLocaleString('en-IN')}
                      </td>
                      <td className="px-4 py-3 text-right text-[11px] font-bold text-[#007791]">
                        {o.orderStatus === 'Completed'
                          ? `REFUNDED ₹${o.financials.depositRefunded ?? o.financials.refundableDeposit}`
                          : 'HELD IN ESCROW'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* MODULE 8: OWNER PAYOUTS */}
        {activeModule === 'payouts' && (
          <div className="space-y-4">
            <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-xs">
              <h2 className="text-base font-black text-slate-900">Owner Bank Payouts (NEFT)</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Disburse net rental earnings to verified equipment owners with UTR tracking.
              </p>
            </div>

            <div className="border border-slate-200 rounded-2xl overflow-x-auto bg-white shadow-xs">
              <table className="w-full text-left text-xs min-w-[640px]">
                <thead className="bg-slate-100 font-bold text-slate-700 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Order &amp; Equipment</th>
                    <th className="px-4 py-3">Calculation</th>
                    <th className="px-4 py-3">Owner Share</th>
                    <th className="px-4 py-3 text-right">Action / UTR</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {orders.map((o) => (
                    <tr key={o.bookingId}>
                      <td className="px-4 py-3">
                        <span className="font-bold text-slate-900 block">{o.equipment.title}</span>
                        <span className="text-[10px] text-slate-400">Order #{o.bookingId}</span>
                      </td>
                      <td className="px-4 py-3 text-slate-600 font-mono text-[11px]">
                        ₹{o.financials.ownerDailyRate}/d × {o.tenureDays}d
                      </td>
                      <td className="px-4 py-3 font-mono font-black text-amber-700 text-sm">
                        ₹{o.financials.ownerShare.toLocaleString('en-IN')}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {o.financials.ownerPayoutStatus === 'PAID' ? (
                          <div>
                            <span className="font-mono font-bold text-emerald-700 block">
                              {o.financials.ownerPayoutUtr}
                            </span>
                            <span className="text-[10px] text-emerald-600">✓ Disbursed</span>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => void handleDisburseOwnerPayout(o.bookingId)}
                            className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs"
                          >
                            Release Payout (NEFT)
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* MODULE 9: INQUIRIES & PRESCRIPTIONS */}
        {activeModule === 'inquiries' && (
          <div className="space-y-4">
            <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-xs">
              <h2 className="text-base font-black text-slate-900">Caregiver Inquiries &amp; Prescriptions</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Live queue of callback requests, clinical questions, and uploaded prescriptions from the website.
              </p>
            </div>

            <div className="space-y-3">
              {inquiries.length === 0 ? (
                <div className="p-8 bg-white rounded-2xl border border-slate-200 text-center text-slate-500">
                  No inquiries submitted yet.
                </div>
              ) : (
                inquiries.map((inq) => (
                  <div
                    key={inq.id}
                    className="p-4 bg-white border border-slate-200 rounded-2xl shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-cyan-50 text-[#007791] border border-cyan-200 font-bold text-[10px]">
                          {inq.type}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                            inq.status === 'NEW'
                              ? 'bg-amber-100 text-amber-800'
                              : inq.status === 'CONTACTED'
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {inq.status}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {new Date(inq.createdAt).toLocaleString('en-IN')}
                        </span>
                      </div>
                      <div className="font-bold text-slate-900 text-sm">
                        {inq.name} • <span className="font-mono text-[#007791]">{inq.phone}</span>
                      </div>
                      {inq.equipment && (
                        <div className="text-xs text-slate-700 font-semibold">
                          Equipment: {inq.equipment} {inq.city ? `(${inq.city})` : ''}
                        </div>
                      )}
                      {inq.message && <p className="text-xs text-slate-600">{inq.message}</p>}
                      {inq.prescriptionFileName && (
                        <div className="text-[11px] font-mono text-emerald-700">
                          Prescription File: {inq.prescriptionFileName}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleUpdateInquiryStatus(inq.id, 'CONTACTED')}
                        className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-100 font-bold text-xs"
                      >
                        Mark Contacted
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleUpdateInquiryStatus(inq.id, 'RESOLVED')}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs"
                      >
                        Resolve
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* MODULE 10: AUDIT LOGS */}
        {activeModule === 'audit' && (
          <div className="space-y-4">
            <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-xs">
              <h2 className="text-base font-black text-slate-900">Immutable Audit Logs</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Time-stamped log of logins, bookings, approvals, commission changes, refunds, and payouts.
              </p>
            </div>

            <div className="border border-slate-200 rounded-2xl overflow-x-auto bg-white shadow-xs">
              <table className="w-full text-left text-xs min-w-[640px]">
                <thead className="bg-slate-100 font-bold text-slate-700 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Timestamp</th>
                    <th className="px-4 py-3">Actor</th>
                    <th className="px-4 py-3">Action</th>
                    <th className="px-4 py-3">Entity</th>
                    <th className="px-4 py-3">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {auditLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="px-4 py-2.5 text-[11px] text-slate-500 whitespace-nowrap">
                        {new Date(log.createdAt).toLocaleString('en-IN')}
                      </td>
                      <td className="px-4 py-2.5 font-semibold">
                        {log.actorRole} ({log.actorId.slice(0, 10)})
                      </td>
                      <td className="px-4 py-2.5 font-mono font-bold text-[#007791]">{log.action}</td>
                      <td className="px-4 py-2.5 text-slate-700">
                        {log.entityType} #{log.entityId}
                      </td>
                      <td className="px-4 py-2.5 text-slate-600">{log.details || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
