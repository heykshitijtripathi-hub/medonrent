'use client';

import React, { useState } from 'react';
import { ShieldCheck, Truck, Lock, CheckCircle2 } from 'lucide-react';

export default function HowItWorksSection() {
  const [audience, setAudience] = useState<'renter' | 'owner'>('renter');

  const renterSteps = [
    {
      step: '01',
      title: 'Choose equipment & dates',
      desc: 'Check availability by PIN code and compare daily or monthly rental rates.',
      icon: CheckCircle2,
    },
    {
      step: '02',
      title: 'Book with a refundable deposit',
      desc: 'Your security deposit is held separately and refunded after return inspection.',
      icon: Lock,
    },
    {
      step: '03',
      title: 'Doorstep delivery or pickup',
      desc: 'Receive the sanitized unit at home or collect it directly from the owner.',
      icon: Truck,
    },
  ];

  const ownerSteps = [
    {
      step: '01',
      title: 'List your equipment',
      desc: 'Add photos, serial ID, and rental price from your Owner Portal.',
      icon: ShieldCheck,
    },
    {
      step: '02',
      title: 'Accept & hand over',
      desc: 'Confirm booking requests and hand over the cleaned unit with an OTP.',
      icon: Truck,
    },
    {
      step: '03',
      title: 'Receive your payout',
      desc: 'Earn 85% of the rental value directly to your bank account after return.',
      icon: CheckCircle2,
    },
  ];

  const steps = audience === 'renter' ? renterSteps : ownerSteps;

  return (
    <section className="py-10 mb-12 bg-white rounded-3xl border border-slate-200 shadow-xs p-6 sm:p-8">
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            How It Works
          </h2>

          <div className="inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setAudience('renter')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                audience === 'renter' ? 'bg-[#0B192C] text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              For Customers
            </button>
            <button
              type="button"
              onClick={() => setAudience('owner')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                audience === 'owner' ? 'bg-[#0B192C] text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              For Owners
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          {steps.map((s) => {
            const Icon = s.icon;
            return (
              <div
                key={s.step}
                className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-mono font-bold text-[#007791]">{s.step}</span>
                  <Icon className="w-4 h-4 text-[#007791]" />
                </div>
                <h3 className="text-sm font-bold text-slate-900 mb-1.5">{s.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{s.desc}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
