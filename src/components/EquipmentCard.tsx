'use client';

import React from 'react';
import Image from 'next/image';
import { ShieldCheck, MapPin, Star, ShoppingCart, Eye, CheckCircle2 } from 'lucide-react';
import { EquipmentItem } from '@/data/initialEquipment';
import { useCart } from '@/context/CartContext';

interface EquipmentCardProps {
  item: EquipmentItem;
  onSelect: (item: EquipmentItem) => void;
  onQuickView: (item: EquipmentItem) => void;
}

export default function EquipmentCard({ item, onSelect, onQuickView }: EquipmentCardProps) {
  const { addToCart, cartItems } = useCart();
  const inCart = cartItems.some((c) => c.item.id === item.id);
  const dailyPrice = item.dailyRent || Math.round(item.monthlyRent / 30);

  const handleAddToCart = (e: React.MouseEvent) => {
    e.stopPropagation();
    addToCart(item, 1);
  };

  return (
    <div
      onClick={() => onSelect(item)}
      className="group cursor-pointer bg-white rounded-2xl border border-slate-200 shadow-xs hover:shadow-clinical hover:border-[#007791]/50 transition-colors flex flex-col overflow-hidden"
    >
      {/* Clean Image */}
      <div className="relative h-48 w-full bg-slate-100 overflow-hidden">
        <Image
          src={item.image}
          alt={item.title}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover group-hover:scale-105 transition-transform duration-300"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 via-transparent to-transparent pointer-events-none" />

        {/* Top Row: Category + Quick View */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
          <span className="px-2.5 py-1 rounded-lg bg-white/95 text-[11px] font-bold text-slate-800 shadow-xs">
            {item.categoryLabel}
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onQuickView(item);
            }}
            aria-label={`Quick view ${item.title}`}
            className="p-1.5 rounded-lg bg-white/95 hover:bg-white text-slate-700 hover:text-[#007791] shadow-xs transition-colors"
          >
            <Eye className="w-4 h-4" />
          </button>
        </div>

        {/* Bottom Location */}
        <div className="absolute bottom-2.5 left-3 flex items-center gap-1 bg-slate-900/75 text-white text-[11px] font-medium px-2 py-0.5 rounded-md">
          <MapPin className="w-3 h-3 text-cyan-300 shrink-0" />
          <span className="truncate max-w-[180px]">{item.locality}</span>
        </div>
      </div>

      {/* Content */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span className="font-semibold text-[#007791] text-[11px]">{item.brand}</span>
            <div className="flex items-center gap-1 text-slate-700 font-semibold text-xs">
              <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
              <span>{item.owner.rating}</span>
            </div>
          </div>

          <h3 className="text-sm sm:text-base font-bold text-slate-900 leading-snug line-clamp-2 mb-2 group-hover:text-[#007791] transition-colors">
            {item.title}
          </h3>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 mb-3">
            <span>{item.condition}</span>
            <span>•</span>
            {item.owner.isAadhaarVerified && (
              <span className="inline-flex items-center text-emerald-700 font-semibold">
                <ShieldCheck className="w-3.5 h-3.5 mr-1" />
                Verified Owner
              </span>
            )}
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 space-y-3">
          <div className="flex items-baseline justify-between">
            <div>
              <span className="text-lg font-black text-slate-900">₹{dailyPrice}</span>
              <span className="text-xs text-slate-500"> /day</span>
              <span className="text-xs text-slate-400 ml-1.5">
                (₹{item.monthlyRent.toLocaleString('en-IN')}/mo)
              </span>
            </div>
            <span className="text-[11px] text-slate-500">
              Deposit ₹{item.securityDeposit.toLocaleString('en-IN')}
            </span>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelect(item);
              }}
              className="flex-1 py-2.5 px-3 rounded-xl bg-[#0B192C] hover:bg-[#007791] text-white font-semibold text-xs transition-colors"
            >
              Rent Now
            </button>
            <button
              type="button"
              onClick={handleAddToCart}
              aria-label={inCart ? 'In cart' : 'Add to cart'}
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors border ${
                inCart
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-600'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {inCart ? <CheckCircle2 className="w-4 h-4" /> : <ShoppingCart className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
