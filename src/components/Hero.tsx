'use client';

import React from 'react';
import Image from 'next/image';
import { ArrowRight, ShieldCheck, Truck, Lock, PhoneCall } from 'lucide-react';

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
    <section className="bg-[#F4F8FA] text-[#0B192C] py-10 sm:py-14 px-4 sm:px-6 lg:px-8 border-b border-slate-200/80 w-full">
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Left: Editorial Headline & Direct Actions */}
        <div className="lg:col-span-7 space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-slate-200 text-xs font-medium text-slate-600 shadow-xs">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>{selectedCity} • Same-Day Delivery &amp; Self-Pickup</span>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-[46px] font-black tracking-tight leading-[1.12] text-[#0B192C]">
            Hospital-grade medical equipment,{' '}
            <span className="text-[#007791]">rented by the day or month.</span>
          </h1>

          <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">
            Clean, inspected oxygen concentrators, motorized ICU beds, CPAP machines, and wheelchairs from verified local owners in Delhi NCR — with transparent pricing and 100% refundable security deposits.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a
              href="#catalog-section"
              className="px-6 py-3.5 rounded-xl bg-[#007791] hover:bg-[#005F73] text-white font-bold text-sm shadow-sm inline-flex items-center gap-2 transition-colors"
            >
              <span>Browse {liveCount} Available Units</span>
              <ArrowRight className="w-4 h-4" />
            </a>

            <button
              type="button"
              onClick={onOpenEscrowSimulator}
              className="px-5 py-3.5 rounded-xl bg-white hover:bg-slate-50 text-slate-800 font-semibold text-sm border border-slate-300 transition-colors"
            >
              How Deposits Work
            </button>

            <a
              href="tel:+918175087004"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-700 hover:text-[#007791] transition-colors"
            >
              <PhoneCall className="w-3.5 h-3.5 text-[#007791]" />
              <span>+91 81750 87004</span>
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs font-medium text-slate-600">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Disinfected Before Handover</span>
            </span>
            <span className="flex items-center gap-1.5">
              <Lock className="w-4 h-4 text-[#007791]" />
              <span>100% Refundable Deposit</span>
            </span>
            <span className="flex items-center gap-1.5">
              <Truck className="w-4 h-4 text-amber-600" />
              <span>Fixed ₹150 Delivery or Free Pickup</span>
            </span>
          </div>
        </div>

        {/* Right: Clean Photo Cards Showcase */}
        <div className="lg:col-span-5">
          <div className="bg-white border border-slate-200 rounded-3xl p-4 sm:p-5 shadow-md">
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
                  className="group bg-slate-50 hover:bg-white border border-slate-200/80 hover:border-[#007791]/40 rounded-2xl p-2.5 transition-colors block"
                >
                  <div className="relative h-24 w-full rounded-xl overflow-hidden bg-white border border-slate-100 mb-2">
                    <Image
                      src={card.img}
                      alt={card.title}
                      fill
                      sizes="(max-width: 1024px) 45vw, 220px"
                      className="object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <div className="text-xs font-bold text-slate-900 truncate">{card.title}</div>
                  <div className="text-[11px] text-[#007791] font-semibold">{card.price}</div>
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
