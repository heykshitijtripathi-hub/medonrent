'use client';

import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQS = [
  {
    q: 'How is equipment cleaned before delivery?',
    a: 'Every unit undergoes documented surface disinfection and a functional pre-dispatch check before handover. Single-use accessories such as masks and tubing are never reused.',
  },
  {
    q: 'How do refundable security deposits work?',
    a: 'Your security deposit is tracked separately from rental charges and refunded to your original payment method once the equipment passes return inspection.',
  },
  {
    q: 'Can I choose self-pickup instead of delivery?',
    a: 'Yes. During checkout you can choose doorstep delivery (₹150) or free self-pickup directly from the owner’s verified locality.',
  },
  {
    q: 'Can I extend my rental duration later?',
    a: 'Yes. Open My Rentals in your account and request an extension anytime, subject to unit availability.',
  },
  {
    q: 'Does MedOnRent recommend medical settings or devices?',
    a: 'No. MedOnRent is a rental marketplace. Please select equipment and operating settings strictly based on advice from your treating doctor.',
  },
];

export default function FaqSection() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section id="faq" className="scroll-mt-20 py-10 mb-12 bg-white rounded-3xl border border-slate-200 shadow-xs p-6 sm:p-8">
      <div className="max-w-3xl mx-auto">
        <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mb-6">
          Frequently Asked Questions
        </h2>

        <div className="divide-y divide-slate-100">
          {FAQS.map((faq, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div key={idx} className="py-3.5">
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  className="w-full text-left flex items-center justify-between gap-4 py-1 font-bold text-slate-900 text-sm hover:text-[#007791] transition-colors"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                      isOpen ? 'rotate-180 text-[#007791]' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed pr-6">
                    {faq.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
