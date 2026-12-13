'use client';

import React from 'react';
import EquipmentCard from './EquipmentCard';
import { EquipmentItem } from '@/data/initialEquipment';
import { Search, RefreshCcw } from 'lucide-react';

interface EquipmentGridProps {
  items: EquipmentItem[];
  onSelectItem: (item: EquipmentItem) => void;
  onQuickView: (item: EquipmentItem) => void;
  onResetFilters: () => void;
  selectedCity: string;
}

export default function EquipmentGrid({
  items,
  onSelectItem,
  onQuickView,
  onResetFilters,
  selectedCity,
}: EquipmentGridProps) {
  return (
    <section id="catalog-section" className="scroll-mt-24 mb-14">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Available Equipment in {selectedCity}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {items.length} unit{items.length === 1 ? '' : 's'} ready for delivery or self-pickup
          </p>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center max-w-lg mx-auto shadow-xs">
          <div className="w-11 h-11 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
            <Search className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-slate-800 mb-1">No equipment matches your filters</h3>
          <p className="text-xs text-slate-500 mb-5">
            Try clearing your search or widening your price range.
          </p>
          <button
            type="button"
            onClick={onResetFilters}
            className="px-4 py-2 rounded-xl bg-[#007791] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#005F73] transition-colors"
          >
            <RefreshCcw className="w-3.5 h-3.5" />
            <span>Reset Filters</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {items.map((item) => (
            <EquipmentCard
              key={item.id}
              item={item}
              onSelect={onSelectItem}
              onQuickView={onQuickView}
            />
          ))}
        </div>
      )}
    </section>
  );
}
