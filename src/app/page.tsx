'use client';

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import dynamic from 'next/dynamic';
import Navbar from '@/components/Navbar';
import Hero from '@/components/Hero';
import ExploreCategories from '@/components/ExploreCategories';
import CategoryFilter from '@/components/CategoryFilter';
import EquipmentGrid from '@/components/EquipmentGrid';
import HowItWorksSection from '@/components/HowItWorksSection';
import DoctorEndorsements from '@/components/DoctorEndorsements';
import FaqSection from '@/components/FaqSection';
import ContactSection from '@/components/ContactSection';
import WhatsAppFloatingButton from '@/components/WhatsAppFloatingButton';
import Footer from '@/components/Footer';
import type { CompletedBooking } from '@/components/CheckoutModal';
import { AuthProvider } from '@/context/AuthContext';
import { CartProvider, useCart } from '@/context/CartContext';
import { INITIAL_EQUIPMENT, EquipmentItem } from '@/data/initialEquipment';
import { CheckCircle2, ShoppingCart } from 'lucide-react';

// Lazy-load all modals and drawers for instant first paint and zero UI lag
const LocationModal = dynamic(() => import('@/components/LocationModal'), { ssr: false });
const ProductDetailModal = dynamic(() => import('@/components/ProductDetailModal'), { ssr: false });
const QuickViewModal = dynamic(() => import('@/components/QuickViewModal'), { ssr: false });
const CartDrawer = dynamic(() => import('@/components/CartDrawer'), { ssr: false });
const CheckoutModal = dynamic(() => import('@/components/CheckoutModal'), { ssr: false });
const MyRentalsModal = dynamic(() => import('@/components/MyRentalsModal'), { ssr: false });
const EscrowSimulatorModal = dynamic(() => import('@/components/EscrowSimulatorModal'), { ssr: false });
const PrescriptionUploadModal = dynamic(() => import('@/components/PrescriptionUploadModal'), { ssr: false });
const QueryModal = dynamic(() => import('@/components/QueryModal'), { ssr: false });
const GoogleAuthModal = dynamic(() => import('@/components/GoogleAuthModal'), { ssr: false });

interface ToastState {
  title: string;
  message: string;
}

function calculateDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) *
      Math.cos(lat2 * (Math.PI / 180)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

export default function HomePage() {
  const [selectedCity, setSelectedCity] = useState<string>('Delhi NCR');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sanitizedOnly, setSanitizedOnly] = useState<boolean>(false);
  const [instantOnly, setInstantOnly] = useState<boolean>(false);
  const [maxPrice, setMaxPrice] = useState<number>(15000);

  // Near Me & Location
  const [isNearMeActive, setIsNearMeActive] = useState<boolean>(false);
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [detectedLocalityName, setDetectedLocalityName] = useState<string>('Gurugram');
  const [selectedRadiusKm, setSelectedRadiusKm] = useState<number>(25);
  const [sortBy, setSortBy] = useState<'distance' | 'price_asc' | 'price_desc' | 'rating'>('distance');

  // Database-backed state (seeded immediately with INITIAL_EQUIPMENT for zero-flash SSR/first paint)
  const [equipmentList, setEquipmentList] = useState<EquipmentItem[]>(INITIAL_EQUIPMENT);
  const [userBookings, setUserBookings] = useState<CompletedBooking[]>([]);

  // Modal & Drawer state
  const [selectedProduct, setSelectedProduct] = useState<EquipmentItem | null>(null);
  const [quickViewProduct, setQuickViewProduct] = useState<EquipmentItem | null>(null);
  const [checkoutProduct, setCheckoutProduct] = useState<EquipmentItem | null>(null);
  const [checkoutTenureDays, setCheckoutTenureDays] = useState<number>(5);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState<boolean>(false);
  const [isCartOpen, setIsCartOpen] = useState<boolean>(false);
  const [isMyRentalsOpen, setIsMyRentalsOpen] = useState<boolean>(false);
  const [isEscrowSimulatorOpen, setIsEscrowSimulatorOpen] = useState<boolean>(false);
  const [isPrescriptionModalOpen, setIsPrescriptionModalOpen] = useState<boolean>(false);
  const [isQueryModalOpen, setIsQueryModalOpen] = useState<boolean>(false);
  const [isLocationModalOpen, setIsLocationModalOpen] = useState<boolean>(false);

  const [recentBookingToast, setRecentBookingToast] = useState<ToastState | null>(null);

  const showToast = useCallback((title: string, message: string, duration = 5000) => {
    setRecentBookingToast({ title, message });
    setTimeout(() => setRecentBookingToast(null), duration);
  }, []);

  const refreshMarketplaceData = useCallback(async () => {
    try {
      const [listingsRes, bookingsRes] = await Promise.all([
        fetch('/api/listings'),
        fetch('/api/bookings'),
      ]);
      const [listingsData, bookingsData] = await Promise.all([
        listingsRes.json(),
        bookingsRes.json(),
      ]);
      if (listingsData.success && Array.isArray(listingsData.listings)) {
        setEquipmentList(listingsData.listings);
      }
      if (bookingsData.success && Array.isArray(bookingsData.bookings)) {
        setUserBookings(bookingsData.bookings);
      }
    } catch {
      // Retain initial equipment fallback if offline
    }
  }, []);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('mor_selected_city');
      if (saved) setSelectedCity(saved);
    } catch {
      // ignore
    }
    void refreshMarketplaceData();
  }, [refreshMarketplaceData]);

  const handleToggleNearMe = () => {
    if (!isNearMeActive) {
      if ('geolocation' in navigator) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
            setIsNearMeActive(true);
            setDetectedLocalityName('Current GPS');
            showToast('Location Detected', 'Showing equipment sorted by nearest distance.', 4000);
          },
          () => {
            setUserCoords({ lat: 28.4595, lng: 77.0266 });
            setIsNearMeActive(true);
            setDetectedLocalityName('Gurugram Center');
            showToast('Near Me Enabled', 'Showing equipment within 25km of Gurugram.', 4000);
          }
        );
      }
    } else {
      setIsNearMeActive(false);
      setUserCoords(null);
    }
  };

  const liveCityEquipmentCount = useMemo(
    () =>
      equipmentList.filter(
        (item) =>
          item.status === 'Live' &&
          (!selectedCity || selectedCity === 'All Cities' || item.city === selectedCity)
      ).length,
    [equipmentList, selectedCity]
  );

  const filteredEquipment = useMemo(() => {
    return equipmentList
      .filter((item) => {
        if (item.status !== 'Live') return false;
        if (selectedCity && selectedCity !== 'All Cities' && item.city !== selectedCity) return false;
        if (selectedCategory !== 'ALL' && item.category !== selectedCategory) return false;

        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matches =
            item.title.toLowerCase().includes(q) ||
            item.brand.toLowerCase().includes(q) ||
            item.description.toLowerCase().includes(q) ||
            item.locality.toLowerCase().includes(q);
          if (!matches) return false;
        }

        if (sanitizedOnly && !item.isSanitized) return false;
        if (instantOnly && !item.instantDispatch) return false;
        if (item.monthlyRent > maxPrice) return false;

        if (isNearMeActive && userCoords && item.lat && item.lng) {
          const distance = calculateDistanceKm(userCoords.lat, userCoords.lng, item.lat, item.lng);
          if (distance > selectedRadiusKm) return false;
        }
        return true;
      })
      .map((item) => {
        if (isNearMeActive && userCoords && item.lat && item.lng) {
          const distance = calculateDistanceKm(userCoords.lat, userCoords.lng, item.lat, item.lng);
          return { ...item, distanceKm: distance };
        }
        return item;
      })
      .sort((a, b) => {
        if (sortBy === 'distance') return (a.distanceKm || 99) - (b.distanceKm || 99);
        if (sortBy === 'price_asc') return a.dailyRent - b.dailyRent;
        if (sortBy === 'price_desc') return b.dailyRent - a.dailyRent;
        if (sortBy === 'rating') return b.owner.rating - a.owner.rating;
        return 0;
      });
  }, [
    equipmentList,
    selectedCity,
    selectedCategory,
    searchQuery,
    sanitizedOnly,
    instantOnly,
    maxPrice,
    isNearMeActive,
    userCoords,
    selectedRadiusKm,
    sortBy,
  ]);

  const handleResetFilters = () => {
    setSelectedCategory('ALL');
    setSearchQuery('');
    setSanitizedOnly(false);
    setInstantOnly(false);
    setMaxPrice(15000);
    setIsNearMeActive(false);
    setSortBy('distance');
  };

  const handleBookingComplete = (booking: CompletedBooking) => {
    setUserBookings((prev) => [booking, ...prev]);
    void refreshMarketplaceData();
    showToast(
      `Booking Confirmed: ${booking.bookingId}`,
      `Deposit of ₹${booking.financials.refundableDeposit} held in Escrow. Courier assigned.`,
      7000
    );
  };

  const handleExtendBooking = async (bookingId: string, additionalDays: number) => {
    try {
      const res = await fetch(`/api/bookings/${encodeURIComponent(bookingId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ additionalDays }),
      });
      const data = await res.json();
      if (data.success && data.booking) {
        setUserBookings((prev) =>
          prev.map((b) => (b.bookingId === bookingId ? data.booking : b))
        );
        showToast(
          'Rental Extended',
          `Added +${additionalDays} days to booking ${bookingId}.`,
          5000
        );
      }
    } catch {
      // ignore
    }
  };

  const handleReturnBooking = async (bookingId: string) => {
    try {
      const res = await fetch(`/api/bookings/${encodeURIComponent(bookingId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'REQUEST_RETURN' }),
      });
      const data = await res.json();
      if (data.success && data.booking) {
        setUserBookings((prev) =>
          prev.map((b) => (b.bookingId === bookingId ? data.booking : b))
        );
        showToast(
          'Return Pickup Scheduled',
          'Courier assigned for reverse pickup. Security deposit will be refunded after inspection.',
          6000
        );
      }
    } catch {
      // ignore
    }
  };

  const scrollToCatalog = () => {
    const el = document.getElementById('catalog-section');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <AuthProvider>
      <CartProvider>
        <div className="min-h-screen flex flex-col bg-[#F8FAFC] overflow-x-hidden w-full">
          {recentBookingToast && (
            <div className="fixed bottom-20 left-4 sm:bottom-6 sm:left-6 z-50 max-w-sm p-4 bg-[#0B192C] text-white rounded-2xl shadow-2xl border border-cyan-500/40">
              <div className="flex items-start gap-3">
                <div className="p-1.5 bg-emerald-500/20 text-emerald-400 rounded-lg shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div className="flex-1 text-xs">
                  <h4 className="font-bold text-sm text-white">{recentBookingToast.title}</h4>
                  <p className="text-slate-300 mt-0.5 leading-relaxed">{recentBookingToast.message}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setRecentBookingToast(null)}
                  aria-label="Dismiss notification"
                  className="text-slate-400 hover:text-white text-xs"
                >
                  ✕
                </button>
              </div>
            </div>
          )}

          <Navbar
            selectedCity={selectedCity}
            onOpenLocationModal={() => setIsLocationModalOpen(true)}
            onOpenEscrowSimulator={() => setIsEscrowSimulatorOpen(true)}
            onOpenMyRentals={() => setIsMyRentalsOpen(true)}
            onOpenQuery={() => setIsQueryModalOpen(true)}
            activeBookingsCount={
              userBookings.filter(
                (b) => b.orderStatus !== 'Completed' && b.orderStatus !== 'Cancelled'
              ).length
            }
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onOpenCart={() => setIsCartOpen(true)}
          />

          <Hero
            onOpenEscrowSimulator={() => setIsEscrowSimulatorOpen(true)}
            selectedCity={selectedCity}
            liveCount={liveCityEquipmentCount}
          />

          <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
            <ExploreCategories
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
            />

            <div id="catalog-section" className="scroll-mt-20">
              <CategoryFilter
                selectedCategory={selectedCategory}
                onSelectCategory={setSelectedCategory}
                sanitizedOnly={sanitizedOnly}
                onToggleSanitized={() => setSanitizedOnly(!sanitizedOnly)}
                instantOnly={instantOnly}
                onToggleInstant={() => setInstantOnly(!instantOnly)}
                maxPrice={maxPrice}
                onMaxPriceChange={setMaxPrice}
                isNearMeActive={isNearMeActive}
                onToggleNearMe={handleToggleNearMe}
                selectedRadiusKm={selectedRadiusKm}
                onSelectRadiusKm={setSelectedRadiusKm}
                sortBy={sortBy}
                onSortChange={setSortBy}
                detectedLocalityName={detectedLocalityName}
                totalLiveCount={liveCityEquipmentCount}
              />
            </div>

            <EquipmentGrid
              items={filteredEquipment}
              onSelectItem={(item) => setSelectedProduct(item)}
              onQuickView={(item) => setQuickViewProduct(item)}
              onResetFilters={handleResetFilters}
              selectedCity={selectedCity}
            />

            <HowItWorksSection />

            <DoctorEndorsements />

            <FaqSection />
          </main>

          <ContactSection />

          <Footer />

          {/* Lazily mounted modals/drawers */}
          {quickViewProduct && (
            <QuickViewModal
              item={quickViewProduct}
              onClose={() => setQuickViewProduct(null)}
              onViewFull={(item) => {
                setQuickViewProduct(null);
                setSelectedProduct(item);
              }}
            />
          )}

          {isCartOpen && (
            <CartDrawer
              isOpen={isCartOpen}
              onClose={() => setIsCartOpen(false)}
              onCheckout={(item, days) => {
                setIsCartOpen(false);
                setCheckoutProduct(item);
                setCheckoutTenureDays(days);
                setIsCheckoutOpen(true);
              }}
            />
          )}

          {selectedProduct && (
            <ProductDetailModal
              item={selectedProduct}
              onClose={() => setSelectedProduct(null)}
              onProceedToCheckout={(item, days) => {
                setSelectedProduct(null);
                setCheckoutProduct(item);
                setCheckoutTenureDays(days);
                setIsCheckoutOpen(true);
              }}
            />
          )}

          {isCheckoutOpen && checkoutProduct && (
            <CheckoutModal
              item={checkoutProduct}
              initialTenureDays={checkoutTenureDays}
              isOpen={isCheckoutOpen}
              onClose={() => {
                setIsCheckoutOpen(false);
                setCheckoutProduct(null);
              }}
              onBookingComplete={handleBookingComplete}
            />
          )}

          {isMyRentalsOpen && (
            <MyRentalsModal
              isOpen={isMyRentalsOpen}
              onClose={() => setIsMyRentalsOpen(false)}
              bookings={userBookings}
              onExtendBooking={handleExtendBooking}
              onReturnBooking={handleReturnBooking}
            />
          )}

          {isEscrowSimulatorOpen && (
            <EscrowSimulatorModal
              isOpen={isEscrowSimulatorOpen}
              onClose={() => setIsEscrowSimulatorOpen(false)}
            />
          )}

          {isPrescriptionModalOpen && (
            <PrescriptionUploadModal
              isOpen={isPrescriptionModalOpen}
              onClose={() => setIsPrescriptionModalOpen(false)}
              onMatchFound={(cat) => {
                setSelectedCategory(cat);
                scrollToCatalog();
              }}
            />
          )}

          {isQueryModalOpen && (
            <QueryModal isOpen={isQueryModalOpen} onClose={() => setIsQueryModalOpen(false)} />
          )}

          <GoogleAuthModal />

          {isLocationModalOpen && (
            <LocationModal
              isOpen={isLocationModalOpen}
              onClose={() => setIsLocationModalOpen(false)}
              selectedCity={selectedCity}
              onSelectCity={setSelectedCity}
              onFetchGPS={handleToggleNearMe}
            />
          )}

          <WhatsAppFloatingButton
            onOpenPrescription={() => setIsPrescriptionModalOpen(true)}
          />

          <CartFloatingButton onOpenCart={() => setIsCartOpen(true)} />
        </div>
      </CartProvider>
    </AuthProvider>
  );
}

function CartFloatingButton({ onOpenCart }: { onOpenCart: () => void }) {
  const { cartCount } = useCart();
  if (cartCount === 0) return null;
  return (
    <button
      type="button"
      onClick={onOpenCart}
      className="fixed bottom-16 right-4 sm:bottom-20 sm:right-6 z-40 bg-[#E53E3E] text-white rounded-full shadow-2xl flex items-center gap-2 px-4 py-2.5 font-bold text-xs hover:bg-[#C53030] transition-transform active:scale-95"
    >
      <ShoppingCart className="w-4 h-4" />
      <span>
        {cartCount} item{cartCount > 1 ? 's' : ''} in cart
      </span>
      <span className="bg-white text-[#E53E3E] text-[10px] font-black px-1.5 py-0.5 rounded-full">→</span>
    </button>
  );
}
