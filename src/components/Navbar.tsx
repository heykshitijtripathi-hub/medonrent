'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { MedOnRentMark } from '@/components/MedOnRentLogo';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import {
  Search,
  ChevronDown,
  Package,
  Menu,
  X,
  ShoppingCart,
  Building2,
  MapPin,
  CheckCircle2,
} from 'lucide-react';

interface NavbarProps {
  selectedCity: string;
  onOpenLocationModal: () => void;
  onOpenEscrowSimulator: () => void;
  onOpenMyRentals: () => void;
  onOpenQuery: () => void;
  onOpenCart: () => void;
  activeBookingsCount: number;
  searchQuery: string;
  onSearchChange: (query: string) => void;
}

function GoogleIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.66v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.15z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.34 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.98 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.34 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
      />
    </svg>
  );
}

export default function Navbar({
  selectedCity,
  onOpenLocationModal,
  onOpenEscrowSimulator,
  onOpenMyRentals,
  onOpenQuery,
  onOpenCart,
  activeBookingsCount,
  searchQuery,
  onSearchChange,
}: NavbarProps) {
  const { user, openAuthModal, logout } = useAuth();
  const { cartCount } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showMobileSearch, setShowMobileSearch] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-white/95 border-b border-slate-200 w-full">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-3 w-full">
        {/* Brand + City */}
        <div className="flex items-center gap-3 min-w-0">
          <Link href="/" className="flex items-center gap-2 shrink-0">
            <MedOnRentMark size={30} />
            <span className="text-base sm:text-lg font-black tracking-tight text-[#0B192C] whitespace-nowrap">
              Med<span className="text-[#007791]">On</span>
              <span className="text-[#10B981]">Rent</span>
            </span>
          </Link>

          <button
            type="button"
            onClick={onOpenLocationModal}
            className="hidden sm:flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-700 transition-colors"
          >
            <MapPin className="w-3.5 h-3.5 text-[#007791] shrink-0" />
            <span className="truncate max-w-[100px]">{selectedCity}</span>
            <ChevronDown className="w-3 h-3 text-slate-400" />
          </button>
        </div>

        {/* Search */}
        <div className="flex-1 max-w-md relative hidden md:block">
          <input
            type="text"
            placeholder="Search oxygen, ICU bed, CPAP, wheelchair..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full pl-3.5 pr-9 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#007791]/25 focus:border-[#007791] transition-colors placeholder:text-slate-400 font-medium"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-8 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600 px-1"
            >
              ✕
            </button>
          )}
          <Search className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
        </div>

        {/* Desktop Nav */}
        <div className="hidden lg:flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenEscrowSimulator}
            className="px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors whitespace-nowrap"
          >
            Deposits
          </button>

          <button
            type="button"
            onClick={onOpenQuery}
            className="px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors whitespace-nowrap"
          >
            Support
          </button>

          {user?.role === 'LENDER' && (
            <Link
              href="/owner"
              className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold flex items-center gap-1.5 hover:bg-amber-100 transition-colors whitespace-nowrap"
            >
              <Building2 className="w-3.5 h-3.5 text-amber-600" />
              <span>Owner Portal</span>
            </Link>
          )}

          <div className="h-5 w-px bg-slate-200 mx-0.5" />

          <button
            type="button"
            onClick={onOpenMyRentals}
            className="relative p-2 rounded-xl text-slate-700 hover:bg-slate-100 transition-colors flex items-center gap-1.5 text-xs font-semibold"
            aria-label="My Rentals"
          >
            <Package className="w-5 h-5" />
            <span className="hidden xl:inline">My Rentals</span>
            {activeBookingsCount > 0 && (
              <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#007791] text-white text-[10px] font-black flex items-center justify-center">
                {activeBookingsCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            className="relative p-2 rounded-xl text-slate-700 hover:bg-slate-100 transition-colors"
            aria-label="Cart"
          >
            <ShoppingCart className="w-5 h-5" />
            {cartCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#E53E3E] text-white text-[10px] font-black flex items-center justify-center">
                {cartCount}
              </span>
            )}
          </button>

          {!user ? (
            <button
              type="button"
              onClick={() => openAuthModal('RENTER')}
              className="ml-1 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 text-xs font-bold shadow-xs transition-colors flex items-center gap-2 whitespace-nowrap"
            >
              <GoogleIcon className="w-4 h-4" />
              <span>Sign in with Gmail</span>
            </button>
          ) : (
            <div className="relative ml-1">
              <button
                type="button"
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 transition-colors text-xs font-bold text-slate-800"
              >
                <div className="w-6 h-6 rounded-full bg-[#007791] text-white flex items-center justify-center font-bold text-[11px]">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <span className="truncate max-w-[90px]">{user.name.split(' ')[0]}</span>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                <ChevronDown className="w-3 h-3 text-slate-400" />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-60 bg-white rounded-2xl shadow-xl border border-slate-200 p-2 z-50">
                  <div className="px-3 py-2 border-b border-slate-100">
                    <div className="text-xs font-bold text-slate-800 truncate">{user.name}</div>
                    <div className="text-[11px] text-slate-500 truncate">{user.email}</div>
                  </div>
                  <div className="py-1 space-y-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        onOpenMyRentals();
                        setUserMenuOpen(false);
                      }}
                      className="w-full text-left px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 rounded-xl flex items-center gap-2"
                    >
                      <Package className="w-3.5 h-3.5 text-[#007791]" />
                      <span>My Rentals ({activeBookingsCount})</span>
                    </button>

                    {user.role === 'LENDER' && (
                      <Link
                        href="/owner"
                        onClick={() => setUserMenuOpen(false)}
                        className="w-full text-left px-3 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-50 rounded-xl flex items-center gap-2"
                      >
                        <Building2 className="w-3.5 h-3.5 text-amber-600" />
                        <span>Owner Portal</span>
                      </Link>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        void logout();
                        setUserMenuOpen(false);
                      }}
                      className="w-full text-left px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-xl"
                    >
                      Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Mobile Controls */}
        <div className="flex lg:hidden items-center gap-1 shrink-0">
          {!user ? (
            <button
              type="button"
              onClick={() => openAuthModal('RENTER')}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white border border-slate-300 text-slate-800 text-[11px] font-bold whitespace-nowrap"
            >
              <GoogleIcon className="w-3.5 h-3.5 shrink-0" />
              <span>Gmail</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="w-7 h-7 rounded-full bg-[#007791] text-white text-[11px] font-bold flex items-center justify-center"
              aria-label="Account"
            >
              {user.name.charAt(0).toUpperCase()}
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowMobileSearch(!showMobileSearch)}
            className="md:hidden p-1.5 sm:p-2 rounded-xl text-slate-700 hover:bg-slate-100"
            aria-label="Search"
          >
            <Search className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={onOpenMyRentals}
            className="relative p-1.5 sm:p-2 rounded-xl text-slate-700 hover:bg-slate-100"
            aria-label="My Rentals"
          >
            <Package className="w-5 h-5" />
            {activeBookingsCount > 0 && (
              <span className="absolute top-0.5 right-0.5 min-w-[15px] h-[15px] px-1 rounded-full bg-[#007791] text-white text-[9px] font-black flex items-center justify-center">
                {activeBookingsCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            className="relative p-1.5 sm:p-2 rounded-xl text-slate-700 hover:bg-slate-100"
            aria-label="Cart"
          >
            <ShoppingCart className="w-5 h-5" />
            {cartCount > 0 && (
              <span className="absolute top-0.5 right-0.5 min-w-[15px] h-[15px] px-1 rounded-full bg-[#E53E3E] text-white text-[9px] font-black flex items-center justify-center">
                {cartCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-1.5 sm:p-2 rounded-xl text-slate-700 hover:bg-slate-100"
            aria-label="Menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile City Strip */}
      <div className="sm:hidden px-3 py-1.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-[11px]">
        <button
          type="button"
          onClick={onOpenLocationModal}
          className="flex items-center gap-1 font-semibold text-slate-700"
        >
          <MapPin className="w-3.5 h-3.5 text-[#007791]" />
          <span>{selectedCity}</span>
          <ChevronDown className="w-3 h-3 text-slate-400" />
        </button>
        <span className="text-emerald-700 font-semibold">Same-day delivery</span>
      </div>

      {showMobileSearch && (
        <div className="md:hidden px-3 pb-3 pt-1 border-t border-slate-100 bg-slate-50 w-full">
          <input
            type="text"
            autoFocus
            placeholder="Search Oxygen, ICU Bed, Wheelchair..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full px-3.5 py-2 text-xs rounded-xl bg-white border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#007791]/30 font-medium"
          />
        </div>
      )}

      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2.5 shadow-xl w-full">
          {!user ? (
            <button
              type="button"
              onClick={() => {
                openAuthModal('RENTER');
                setMobileMenuOpen(false);
              }}
              className="w-full flex items-center justify-between p-3 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs font-bold"
            >
              <span className="flex items-center gap-2">
                <GoogleIcon className="w-4 h-4" />
                <span>Sign in with Gmail</span>
              </span>
              <span>→</span>
            </button>
          ) : (
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-900 truncate">{user.name}</div>
                <div className="text-[11px] text-slate-500 truncate">{user.email}</div>
              </div>
              <button
                type="button"
                onClick={() => {
                  void logout();
                  setMobileMenuOpen(false);
                }}
                className="text-xs font-bold text-rose-600 px-2.5 py-1 rounded-lg hover:bg-rose-50"
              >
                Sign Out
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                onOpenMyRentals();
                setMobileMenuOpen(false);
              }}
              className="w-full text-left p-3 rounded-xl bg-[#007791] text-white text-xs font-bold"
            >
              My Rentals ({activeBookingsCount})
            </button>
            <button
              type="button"
              onClick={() => {
                onOpenEscrowSimulator();
                setMobileMenuOpen(false);
              }}
              className="w-full text-left p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800"
            >
              Refundable Deposits
            </button>
            <button
              type="button"
              onClick={() => {
                onOpenQuery();
                setMobileMenuOpen(false);
              }}
              className="w-full text-left p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800"
            >
              Customer Support
            </button>
            <button
              type="button"
              onClick={() => {
                onOpenLocationModal();
                setMobileMenuOpen(false);
              }}
              className="w-full text-left p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800"
            >
              City: {selectedCity}
            </button>
            {user?.role === 'LENDER' && (
              <Link
                href="/owner"
                onClick={() => setMobileMenuOpen(false)}
                className="sm:col-span-2 w-full text-left p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs font-bold text-amber-900"
              >
                Equipment Owner Portal →
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
