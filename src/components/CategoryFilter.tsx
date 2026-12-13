'use client';

import React, { useState } from 'react';
import {
  Wind,
  BedDouble,
  Accessibility,
  LayoutGrid,
  MapPin,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Zap,
  RotateCcw,
} from 'lucide-react';

interface CategoryFilterProps {
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
  sanitizedOnly: boolean;
  onToggleSanitized: () => void;
  instantOnly: boolean;
  onToggleInstant: () => void;
  maxPrice: number;
  onMaxPriceChange: (price: number) => void;
  isNearMeActive: boolean;
  onToggleNearMe: () => void;
  selectedRadiusKm: number;
  onSelectRadiusKm: (radius: number) => void;
  sortBy: 'distance' | 'price_asc' | 'price_desc' | 'rating';
  onSortChange: (sort: 'distance' | 'price_asc' | 'price_desc' | 'rating') => void;
  detectedLocalityName: string;
  totalLiveCount?: number;
}

const QUICK_PINS = [
  { pin: '122002', label: 'Gurugram 122002' },
  { pin: '110016', label: 'Delhi 110016' },
  { pin: '201301', label: 'Noida 201301' },
];

export default function CategoryFilter({
  selectedCategory,
  onSelectCategory,
  sanitizedOnly,
  onToggleSanitized,
  instantOnly,
  onToggleInstant,
  maxPrice,
  onMaxPriceChange,
  sortBy,
  onSortChange,
}: CategoryFilterProps) {
  const [pinInput, setPinInput] = useState('');
  const [checkingPin, setCheckingPin] = useState(false);
  const [pinStatus, setPinStatus] = useState<{
    serviceable: boolean;
    message: string;
  } | null>(null);

  const checkPinCode = async (rawPin: string) => {
    const clean = rawPin.trim();
    if (!clean) return;
    setPinInput(clean);
    setCheckingPin(true);
    try {
      const res = await fetch(`/api/service-areas?pincode=${encodeURIComponent(clean)}`);
      const data = await res.json();
      if (data.success && data.serviceable && data.area) {
        setPinStatus({
          serviceable: true,
          message: `Delivery available in ${data.area.areaName}, ${data.area.city} (${clean})`,
        });
      } else {
        setPinStatus({
          serviceable: false,
          message: `PIN ${clean} is outside delivery range — free self-pickup is available.`,
        });
      }
    } catch {
      setPinStatus(null);
    } finally {
      setCheckingPin(false);
    }
  };

  const handleCheckPin = (e: React.FormEvent) => {
    e.preventDefault();
    void checkPinCode(pinInput);
  };

  const hasActiveFilters =
    selectedCategory !== 'ALL' || sanitizedOnly || instantOnly || maxPrice < 15000;

  const handleReset = () => {
    onSelectCategory('ALL');
    if (sanitizedOnly) onToggleSanitized();
    if (instantOnly) onToggleInstant();
    onMaxPriceChange(15000);
    onSortChange('distance');
  };

  const categories = [
    { id: 'ALL', label: 'All Equipment', icon: LayoutGrid },
    { id: 'RESPIRATORY', label: 'Oxygen & CPAP', icon: Wind },
    { id: 'HOME_ICU', label: 'Hospital Beds', icon: BedDouble },
    { id: 'MOBILITY', label: 'Mobility', icon: Accessibility },
  ];

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200/90 p-4 sm:p-5 mb-8 space-y-4 w-full">
      {/* Row 1: Categories + PIN Serviceability Check */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3.5">
        <div className="flex flex-wrap items-center gap-2">
          {categories.map((cat) => {
            const Icon = cat.icon;
            const isSelected = selectedCategory === cat.id;
            return (
              <button
                type="button"
                key={cat.id}
                onClick={() => onSelectCategory(cat.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-colors ${
                  isSelected
                    ? 'bg-[#0B192C] text-white border-[#0B192C] shadow-xs'
                    : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>

        {/* PIN Check Box + 1-Tap Quick PINs */}
        <div className="flex flex-wrap items-center gap-2">
          <form onSubmit={handleCheckPin} className="flex items-center gap-1.5">
            <div className="relative">
              <MapPin className="w-3.5 h-3.5 text-[#007791] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="Enter PIN (e.g. 122002)"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                className="pl-8 pr-3 py-2 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white text-xs font-mono font-semibold text-slate-900 placeholder:text-slate-400 placeholder:font-sans w-44 focus:outline-none focus:ring-2 focus:ring-[#007791]/25 focus:border-[#007791]"
              />
            </div>
            <button
              type="submit"
              disabled={checkingPin}
              className="px-3.5 py-2 rounded-xl bg-[#007791] text-white text-xs font-bold hover:bg-[#005F73] transition-colors disabled:opacity-60"
            >
              {checkingPin ? 'Checking...' : 'Check PIN'}
            </button>
          </form>

          <div className="hidden sm:flex items-center gap-1">
            {QUICK_PINS.map((q) => (
              <button
                type="button"
                key={q.pin}
                onClick={() => void checkPinCode(q.pin)}
                className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-cyan-50 hover:text-[#007791] text-[11px] font-medium text-slate-600 transition-colors"
              >
                {q.pin}
              </button>
            ))}
          </div>
        </div>
      </div>

      {pinStatus && (
        <div
          className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-between gap-2 ${
            pinStatus.serviceable
              ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
              : 'bg-amber-50 border border-amber-200 text-amber-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {pinStatus.serviceable ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            )}
            <span>{pinStatus.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setPinStatus(null)}
            className="text-xs opacity-70 hover:opacity-100"
            aria-label="Dismiss PIN message"
          >
            ✕
          </button>
        </div>
      )}

      {/* Row 2: Toggles, Budget & Sort */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-100">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleSanitized}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border flex items-center gap-1.5 transition-colors ${
              sanitizedOnly
                ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Sparkles className={`w-3.5 h-3.5 ${sanitizedOnly ? 'text-emerald-600' : 'text-slate-400'}`} />
            <span>Sanitized</span>
          </button>

          <button
            type="button"
            onClick={onToggleInstant}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border flex items-center gap-1.5 transition-colors ${
              instantOnly
                ? 'bg-amber-50 border-amber-300 text-amber-800'
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Zap className={`w-3.5 h-3.5 ${instantOnly ? 'text-amber-500' : 'text-slate-400'}`} />
            <span>Same-Day Dispatch</span>
          </button>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleReset}
              className="px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-500 hover:text-slate-900 flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3 text-xs">
          <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200">
            <span className="text-[11px] text-slate-600 whitespace-nowrap">
              Budget: <strong className="text-slate-900">₹{maxPrice.toLocaleString('en-IN')}/mo</strong>
            </span>
            <input
              type="range"
              min="1000"
              max="15000"
              step="500"
              value={maxPrice}
              onChange={(e) => onMaxPriceChange(Number(e.target.value))}
              aria-label="Maximum monthly rent"
              className="w-24 accent-[#007791] cursor-pointer"
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) =>
              onSortChange(e.target.value as 'distance' | 'price_asc' | 'price_desc' | 'rating')
            }
            aria-label="Sort equipment"
            className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 font-semibold text-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-[#007791]/25"
          >
            <option value="distance">Sort: Nearest First</option>
            <option value="price_asc">Sort: Price Low to High</option>
            <option value="price_desc">Sort: Price High to Low</option>
            <option value="rating">Sort: Top Rated</option>
          </select>
        </div>
      </div>
    </div>
  );
}
