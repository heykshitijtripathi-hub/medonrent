'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';

interface ExploreCategoriesProps {
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
}

const TOP_CATEGORIES = [
  {
    key: 'oxygen',
    id: 'RESPIRATORY',
    title: 'Oxygen Concentrators',
    subtitle: '5L & 10L Continuous',
    image: '/equipment/oxygen-concentrator.jpg',
  },
  {
    key: 'icu-bed',
    id: 'HOME_ICU',
    title: 'Motorized ICU Beds',
    subtitle: '3-Function Cardiac',
    image: '/equipment/icu-bed.jpg',
  },
  {
    key: 'cpap',
    id: 'RESPIRATORY',
    title: 'CPAP & BiPAP',
    subtitle: 'Sleep & Respiratory',
    image: '/equipment/cpap-machine.jpg',
  },
  {
    key: 'wheelchair',
    id: 'MOBILITY',
    title: 'Electric Wheelchairs',
    subtitle: 'Foldable Powered',
    image: '/equipment/electric-wheelchair.jpg',
  },
  {
    key: 'mattress',
    id: 'HOME_ICU',
    title: 'Air Mattresses',
    subtitle: 'Anti-Bedsore Ripple',
    image: '/equipment/air-mattress.jpg',
  },
  {
    key: 'walker',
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
  const [selectedTile, setSelectedTile] = useState<string | null>(null);

  useEffect(() => {
    if (selectedCategory === 'ALL') {
      setSelectedTile(null);
    }
  }, [selectedCategory]);

  const handleCategoryClick = (catId: string, tileKey: string | null) => {
    setSelectedTile(tileKey);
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
          onClick={() => handleCategoryClick('ALL', null)}
          className="text-xs font-bold text-[#007791] hover:underline"
        >
          View all →
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        {TOP_CATEGORIES.map((cat) => {
          const isSelected = selectedTile === cat.key;
          return (
            <button
              type="button"
              key={cat.key}
              onClick={() => handleCategoryClick(cat.id, cat.key)}
              className={`group bg-white rounded-2xl p-3 sm:p-4 border transition-colors text-center flex flex-col items-center shadow-xs hover:border-[#007791]/50 ${
                isSelected ? 'border-[#007791] ring-1 ring-[#007791]/30 bg-cyan-50/20' : 'border-slate-200'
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
