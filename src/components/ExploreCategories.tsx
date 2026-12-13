'use client';

import React from 'react';
import Image from 'next/image';

interface ExploreCategoriesProps {
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
}

const TOP_CATEGORIES = [
  {
    id: 'RESPIRATORY',
    title: 'Oxygen Concentrators',
    subtitle: '5L & 10L Units',
    image: '/equipment/oxygen-concentrator.jpg',
  },
  {
    id: 'HOME_ICU',
    title: 'Motorized ICU Beds',
    subtitle: '3-Function Cardiac',
    image: '/equipment/icu-bed.jpg',
  },
  {
    id: 'RESPIRATORY',
    title: 'CPAP & BiPAP',
    subtitle: 'Auto-Titrating',
    image: '/equipment/cpap-machine.jpg',
  },
  {
    id: 'MOBILITY',
    title: 'Electric Wheelchairs',
    subtitle: 'Foldable Powered',
    image: '/equipment/electric-wheelchair.jpg',
  },
  {
    id: 'HOME_ICU',
    title: 'Air Mattresses',
    subtitle: 'Anti-Bedsore Ripple',
    image: '/equipment/air-mattress.jpg',
  },
  {
    id: 'MOBILITY',
    title: 'Rollators & Walkers',
    subtitle: 'Post-Surgery Aid',
    image: '/equipment/rollator-walker.jpg',
  },
];

export default function ExploreCategories({
  selectedCategory,
  onSelectCategory,
}: ExploreCategoriesProps) {
  const handleCategoryClick = (catId: string) => {
    onSelectCategory(catId);
    const catalogEl = document.getElementById('catalog-section');
    if (catalogEl) {
      catalogEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section className="mb-10 w-full">
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
          Browse by Category
        </h2>
        <button
          type="button"
          onClick={() => handleCategoryClick('ALL')}
          className="text-xs font-bold text-[#007791] hover:underline"
        >
          View all →
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        {TOP_CATEGORIES.map((cat, idx) => {
          const isSelected = selectedCategory === cat.id;
          return (
            <button
              type="button"
              key={`${cat.title}-${idx}`}
              onClick={() => handleCategoryClick(cat.id)}
              className={`group bg-white rounded-2xl p-3 sm:p-4 border transition-colors text-center flex flex-col items-center shadow-xs hover:border-[#007791]/50 ${
                isSelected ? 'border-[#007791] bg-cyan-50/20' : 'border-slate-200'
              }`}
            >
              <div className="relative w-20 h-20 sm:w-24 sm:h-24 mb-2 rounded-xl overflow-hidden bg-slate-50">
                <Image
                  src={cat.image}
                  alt={cat.title}
                  fill
                  sizes="112px"
                  className="object-contain p-1 group-hover:scale-105 transition-transform duration-300"
                />
              </div>

              <h3 className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-[#007791] transition-colors truncate w-full">
                {cat.title}
              </h3>
              <p className="text-[11px] text-slate-500 truncate w-full mt-0.5">{cat.subtitle}</p>
            </button>
          );
        })}
      </div>
    </section>
  );
}
