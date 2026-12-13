'use client';

import React from 'react';
import { Star } from 'lucide-react';

const REVIEWS = [
  {
    name: 'Dr. Arvind Sethi',
    initials: 'AS',
    badgeBg: 'bg-[#0B192C] text-cyan-300',
    role: 'Pulmonologist, Gurugram',
    comment:
      'Families recovering at home often only need equipment for a few weeks. Renting sanitized units locally avoids spending ₹50,000+ upfront.',
  },
  {
    name: 'Sangeeta Narang',
    initials: 'SN',
    badgeBg: 'bg-emerald-700 text-white',
    role: 'Customer • DLF Phase 5',
    comment:
      'Delivered the same afternoon with clean documentation. Our security deposit was refunded to our UPI account right after pickup inspection.',
  },
  {
    name: 'Sunita Deshmukh',
    initials: 'SD',
    badgeBg: 'bg-amber-700 text-white',
    role: 'Equipment Owner • Noida',
    comment:
      'Our CPAP machine sat unused after recovery. Listing it took minutes and now helps another family while generating steady income.',
  },
];

export default function DoctorEndorsements() {
  return (
    <section className="py-10 mb-12 bg-white rounded-3xl border border-slate-200 shadow-xs p-6 sm:p-8">
      <div className="max-w-5xl mx-auto">
        <div className="mb-6">
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Trusted Across Delhi NCR
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Feedback from families, clinicians, and equipment owners.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          {REVIEWS.map((rev, idx) => (
            <div
              key={idx}
              className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center gap-3 mb-3">
                  <div
                    className={`w-10 h-10 rounded-full ${rev.badgeBg} font-bold text-xs flex items-center justify-center shrink-0`}
                  >
                    {rev.initials}
                  </div>
                  <div>
                    <h4 className="font-bold text-xs text-slate-900">{rev.name}</h4>
                    <p className="text-[11px] text-slate-500">{rev.role}</p>
                  </div>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed mb-4">
                  &ldquo;{rev.comment}&rdquo;
                </p>
              </div>

              <div className="flex items-center gap-0.5 text-amber-500">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-3.5 h-3.5 fill-amber-500" />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
