'use client';

import React from 'react';
import Image from 'next/image';
import { ArrowRight, ShieldCheck, Truck, Lock } from 'lucide-react';

interface HeroProps {
  onOpenEscrowSimulator: () => void;
  selectedCity: string;
  liveCount?: number;
}

export default function Hero({
  onOpenEscrowSimulator,
  selectedCity,
  liveCount = 6,
}: HeroProps) {
  return (
    <section className="bg-gradient-to-br from-[#07111F] via-[#0B192C] to-[#0E243C] text-white py-10 sm:py-14 px-4 sm:px-6 lg:px-8 border-b border-slate-800 w-full">
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Left: Clean Headline & Action */}
        <div className="lg:col-span-7 space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-800/80 border border-slate-700 text-xs text-slate-300">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span>{selectedCity} • Delivery or Self-Pickup</span>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-[1.12]">
            Medical equipment on rent,{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 to-emerald-400">
              delivered home.
            </span>
          </h1>

          <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
            Hospital beds, oxygen concentrators, and wheelchairs from verified local owners — sanitized, inspected, and backed by 100% refundable deposits.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a
              href="#catalog-section"
              className="px-6 py-3.5 rounded-xl bg-[#007791] hover:bg-[#005F73] text-white font-bold text-sm shadow-lg inline-flex items-center gap-2 transition-colors"
            >
              <span>Browse {liveCount} Units</span>
              <ArrowRight className="w-4 h-4" />
            </a>

            <button
              type="button"
              onClick={onOpenEscrowSimulator}
              className="px-5 py-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-sm border border-slate-700 transition-colors"
            >
              How Deposits Work
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs text-slate-300">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Inspected &amp; Sanitized</span>
            </span>
            <span className="flex items-center gap-1.5">
              <Lock className="w-4 h-4 text-cyan-400" />
              <span>100% Refundable Deposit</span>
            </span>
            <span className="flex items-center gap-1.5">
              <Truck className="w-4 h-4 text-amber-400" />
              <span>90-Min Express Dispatch</span>
            </span>
          </div>
        </div>

        {/* Right: Clean Featured Equipment Showcase */}
        <div className="lg:col-span-5">
          <div className="bg-slate-900/70 border border-slate-700/80 rounded-3xl p-4 sm:p-5 shadow-2xl">
            <div className="grid grid-cols-2 gap-3">
              {[
                {
                  title: 'Oxygen Concentrators',
                  price: 'From ₹575/day',
                  img: '/equipment/oxygen-concentrator.jpg',
                },
                {
                  title: 'Motorized ICU Beds',
                  price: 'From ₹518/day',
                  img: '/equipment/icu-bed.jpg',
                },
                {
                  title: 'CPAP & BiPAP',
                  price: 'From ₹449/day',
                  img: '/equipment/cpap-machine.jpg',
                },
                {
                  title: 'Electric Wheelchairs',
                  price: 'From ₹483/day',
                  img: '/equipment/electric-wheelchair.jpg',
                },
              ].map((card) => (
                <a
                  key={card.title}
                  href="#catalog-section"
                  className="group bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 rounded-2xl p-2.5 transition-colors block"
                >
                  <div className="relative h-24 w-full rounded-xl overflow-hidden bg-slate-900 mb-2">
                    <Image
                      src={card.img}
                      alt={card.title}
                      fill
                      sizes="(max-width: 1024px) 45vw, 220px"
                      className="object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <div className="text-xs font-bold text-white truncate">{card.title}</div>
                  <div className="text-[11px] text-emerald-400 font-semibold">{card.price}</div>
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
