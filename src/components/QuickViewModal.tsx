'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import {
  X,
  Star,
  MapPin,
  ShieldCheck,
  Sparkles,
  Lock,
  ShoppingCart,
  Heart,
  Clock,
  Zap,
  CheckCircle2,
  Package,
} from 'lucide-react';
import { EquipmentItem } from '@/data/initialEquipment';
import { useCart } from '@/context/CartContext';

interface QuickViewModalProps {
  item: EquipmentItem | null;
  onClose: () => void;
  onViewFull: (item: EquipmentItem) => void;
}

const TENURE_OPTIONS = [
  { months: 1, label: '1 Month', discount: 0 },
  { months: 3, label: '3 Months', discount: 5 },
  { months: 6, label: '6 Months', discount: 10 },
  { months: 12, label: '12 Months', discount: 15 },
];

const CONDITION_CONFIG: Record<string, { label: string; color: string; bg: string; border: string }> = {
  'Like New': { label: 'Like New', color: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-200' },
  'Gently Used': { label: 'Gently Used', color: 'text-blue-700', bg: 'bg-blue-50', border: 'border-blue-200' },
  'Certified Refurbished': {
    label: 'Refurbished',
    color: 'text-amber-700',
    bg: 'bg-amber-50',
    border: 'border-amber-200',
  },
};

export default function QuickViewModal({ item, onClose, onViewFull }: QuickViewModalProps) {
  const [selectedTenure, setSelectedTenure] = useState(1);
  const [wishlist, setWishlist] = useState(false);
  const [addedToCart, setAddedToCart] = useState(false);
  const { addToCart, cartItems } = useCart();

  useEffect(() => {
    if (item) {
      setSelectedTenure(1);
      setAddedToCart(cartItems.some((c) => c.item.id === item.id));
    }
  }, [item, cartItems]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  if (!item) return null;

  const tenureOption = TENURE_OPTIONS.find((t) => t.months === selectedTenure) || TENURE_OPTIONS[0];
  const discountedRent = Math.round(item.monthlyRent * (1 - tenureOption.discount / 100));
  const totalRent = discountedRent * selectedTenure;
  const savingsPct = Math.round(((item.originalPrice - item.monthlyRent) / item.originalPrice) * 100);
  const cond = CONDITION_CONFIG[item.condition] || CONDITION_CONFIG['Gently Used'];

  const handleAddToCart = () => {
    addToCart(item, selectedTenure);
    setAddedToCart(true);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col md:flex-row">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close quick view"
          className="absolute top-3 right-3 z-10 w-8 h-8 bg-white hover:bg-slate-100 rounded-full flex items-center justify-center shadow-md transition-colors"
        >
          <X className="w-4 h-4 text-slate-700" />
        </button>

        {/* Left Image */}
        <div className="relative w-full md:w-[45%] h-56 md:h-auto bg-slate-100 shrink-0">
          <Image
            src={item.image}
            alt={item.title}
            fill
            sizes="(max-width: 768px) 100vw, 350px"
            className="object-cover"
          />
          <div
            className={`absolute top-3 left-3 px-2.5 py-1 rounded-full text-xs font-bold border ${cond.bg} ${cond.color} ${cond.border}`}
          >
            {cond.label}
          </div>
          <button
            type="button"
            onClick={() => setWishlist(!wishlist)}
            aria-label="Save to wishlist"
            className={`absolute top-3 right-12 w-8 h-8 rounded-full flex items-center justify-center shadow-md transition-colors ${
              wishlist ? 'bg-red-500 text-white' : 'bg-white text-slate-400 hover:text-red-400'
            }`}
          >
            <Heart className={`w-4 h-4 ${wishlist ? 'fill-white' : ''}`} />
          </button>
          {item.isSanitized && (
            <div className="absolute bottom-3 left-3 flex items-center gap-1 bg-emerald-950/90 text-emerald-300 px-2.5 py-1 rounded-lg text-xs font-semibold border border-emerald-500/30">
              <Sparkles className="w-3 h-3" />
              <span>Hospital Sanitized</span>
            </div>
          )}
          {item.instantDispatch && (
            <div className="absolute bottom-3 right-3 flex items-center gap-1 bg-amber-500 text-white px-2.5 py-1 rounded-lg text-xs font-semibold">
              <Zap className="w-3 h-3 fill-white" />
              <span>90-Min</span>
            </div>
          )}
        </div>

        {/* Right Details */}
        <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between pr-8">
            <span className="text-[10px] font-bold tracking-widest uppercase text-[#007791]">
              {item.brand}
            </span>
            <div className="flex items-center gap-1 text-xs text-slate-600">
              <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
              <span className="font-bold">{item.owner.rating}</span>
              <span className="text-slate-400">({item.owner.completedRentals} rentals)</span>
            </div>
          </div>

          <h2 className="text-base sm:text-lg font-black text-slate-900 leading-snug">{item.title}</h2>

          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <MapPin className="w-3.5 h-3.5 text-[#007791]" />
            <span>{item.locality}</span>
            <span className="text-slate-300">•</span>
            <span>{item.distanceKm} km away</span>
          </div>

          <div className="flex items-baseline gap-3 flex-wrap">
            <div>
              <span className="text-2xl font-black text-slate-900">
                ₹{discountedRent.toLocaleString('en-IN')}
              </span>
              <span className="text-sm text-slate-500 font-medium">/month</span>
            </div>
            {tenureOption.discount > 0 && (
              <span className="text-xs text-slate-400 line-through">
                ₹{item.monthlyRent.toLocaleString('en-IN')}/mo
              </span>
            )}
            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
              Save {savingsPct}% vs buying
            </span>
          </div>

          <div>
            <p className="text-xs font-bold text-slate-700 mb-2 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#007791]" />
              <span>Select Monthly Plan:</span>
            </p>
            <div className="grid grid-cols-4 gap-1.5">
              {TENURE_OPTIONS.map((t) => (
                <button
                  type="button"
                  key={t.months}
                  onClick={() => setSelectedTenure(t.months)}
                  className={`py-2 px-1 rounded-xl border text-center transition-colors ${
                    selectedTenure === t.months
                      ? 'bg-[#E53E3E] text-white border-[#E53E3E] shadow-xs'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-[#007791]'
                  }`}
                >
                  <div className="text-xs font-black">{t.label}</div>
                  {t.discount > 0 && (
                    <div
                      className={`text-[10px] font-bold ${
                        selectedTenure === t.months ? 'text-red-100' : 'text-emerald-600'
                      }`}
                    >
                      -{t.discount}%
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1.5 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Total Rent ({selectedTenure} mo)</span>
              <span className="font-bold text-slate-900">₹{totalRent.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span className="flex items-center gap-1">
                <Lock className="w-3 h-3 text-[#007791]" />
                <span>Refundable Deposit</span>
              </span>
              <span className="font-bold text-slate-900">
                ₹{item.securityDeposit.toLocaleString('en-IN')}
              </span>
            </div>
            <div className="flex justify-between font-black text-slate-900 border-t border-slate-200 pt-1.5 mt-1.5">
              <span>Total Payable Now</span>
              <span className="text-[#007791]">
                ₹{(totalRent + item.securityDeposit).toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs py-2 px-3 rounded-xl bg-slate-50 border border-slate-100">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-[#0B192C] text-cyan-300 flex items-center justify-center text-[10px] font-bold">
                {item.owner.name.charAt(0)}
              </div>
              <span className="font-semibold text-slate-800">{item.owner.name}</span>
            </div>
            {item.owner.isAadhaarVerified && (
              <span className="flex items-center text-[#059669] font-bold text-[11px]">
                <ShieldCheck className="w-3.5 h-3.5 mr-1" />
                Aadhaar Verified
              </span>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 pt-1 mt-auto">
            <button
              type="button"
              onClick={handleAddToCart}
              className={`flex-1 py-3 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-colors ${
                addedToCart
                  ? 'bg-emerald-600 text-white'
                  : 'bg-[#E53E3E] hover:bg-[#C53030] text-white shadow-md'
              }`}
            >
              {addedToCart ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Added to Cart!</span>
                </>
              ) : (
                <>
                  <ShoppingCart className="w-4 h-4" />
                  <span>Add to Cart</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => onViewFull(item)}
              className="py-3 px-4 rounded-xl border border-slate-200 hover:border-[#007791] text-slate-700 hover:text-[#007791] font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
            >
              <Package className="w-3.5 h-3.5" />
              <span>Book Daily / Full Details</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
