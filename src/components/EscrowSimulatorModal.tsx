'use client';

import React, { useState } from 'react';
import { X, ShieldCheck, RefreshCcw, CheckCircle2, ArrowRight, Lock } from 'lucide-react';

interface EscrowSimulatorModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const STAGES = [
  {
    step: 1,
    title: '1. Booking & Deposit Lock',
    customerStatus: '₹16,150 paid at checkout',
    depositStatus: '₹10,000 Held Safely',
    ownerStatus: 'Booking notification received',
    logisticsStatus: 'Pickup or delivery scheduled',
    description:
      'Your security deposit is held separately from rental fees so neither party handles cash deposits during recovery.',
  },
  {
    step: 2,
    title: '2. Verified Handover',
    customerStatus: 'Handover OTP verified',
    depositStatus: 'Protected in Escrow',
    ownerStatus: 'Equipment sanitized & handed over',
    logisticsStatus: 'Doorstep courier or self-pickup',
    description:
      'Every machine is cleaned and tested prior to dispatch. Both courier delivery and direct owner pickup use OTP confirmation.',
  },
  {
    step: 3,
    title: '3. Active Home Rental',
    customerStatus: 'Equipment in use at home',
    depositStatus: 'Protected in Escrow',
    ownerStatus: 'Rental balance confirmed',
    logisticsStatus: 'Extend anytime via My Rentals',
    description:
      'Use the unit at home for your selected dates. If recovery takes longer, extend your rental directly from My Rentals.',
  },
  {
    step: 4,
    title: '4. Return & Inspection',
    customerStatus: 'Return scheduled',
    depositStatus: 'Inspection in progress',
    ownerStatus: 'Checking returned condition',
    logisticsStatus: 'Reverse pickup / drop-off',
    description:
      'Once recovery is complete, schedule return pickup. The owner confirms physical condition within the inspection window.',
  },
  {
    step: 5,
    title: '5. Refund & Owner Payout',
    customerStatus: '₹10,000 Refunded to UPI/Bank',
    depositStatus: '100% Refunded',
    ownerStatus: '₹5,100 Paid to Owner (85%)',
    logisticsStatus: 'Rental closed cleanly',
    description:
      'On clean return, 100% of your security deposit returns to your payment method, and the owner receives 85% of the rental amount.',
  },
];

export default function EscrowSimulatorModal({ isOpen, onClose }: EscrowSimulatorModalProps) {
  const [currentStep, setCurrentStep] = useState<number>(1);

  if (!isOpen) return null;

  const activeStage = STAGES[currentStep - 1];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto bg-slate-900/75">
      <div className="relative w-full max-w-3xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-8 flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 bg-[#0B192C] text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Lock className="w-4 h-4 text-emerald-400 shrink-0" />
            <div>
              <h2 className="text-sm font-bold text-white">How Refundable Deposits Work</h2>
              <p className="text-[11px] text-slate-300">
                Clear separation between rental charges and 100% refundable deposits
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close deposit guide"
            className="w-8 h-8 rounded-full bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Stepper */}
        <div className="p-4 bg-slate-50 border-b border-slate-200 overflow-x-auto">
          <div className="flex items-center justify-between min-w-[480px] gap-2">
            {STAGES.map((st) => (
              <button
                type="button"
                key={st.step}
                onClick={() => setCurrentStep(st.step)}
                className={`flex-1 text-left p-2.5 rounded-xl border transition-colors ${
                  currentStep === st.step
                    ? 'bg-white border-[#007791] shadow-sm ring-1 ring-[#007791]/25'
                    : currentStep > st.step
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-white border-slate-200 text-slate-500'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-bold">
                  {currentStep > st.step ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  ) : (
                    <span
                      className={`w-4 h-4 rounded-full text-[10px] flex items-center justify-center font-bold shrink-0 ${
                        currentStep === st.step
                          ? 'bg-[#007791] text-white'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {st.step}
                    </span>
                  )}
                  <span className="truncate">{st.title.split('. ')[1]}</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Details */}
        <div className="p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base sm:text-lg font-black text-slate-900">{activeStage.title}</h3>
              <p className="text-xs text-slate-600 mt-1 max-w-lg leading-relaxed">
                {activeStage.description}
              </p>
            </div>
            <div className="px-3.5 py-2 rounded-xl bg-cyan-50 border border-cyan-200 text-right shrink-0">
              <span className="text-[10px] uppercase font-bold text-slate-500 block">Deposit Status</span>
              <span className="text-xs font-black text-[#007791]">{activeStage.depositStatus}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 text-xs">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                Customer
              </span>
              <div className="font-bold text-slate-900 text-sm mb-1">{activeStage.customerStatus}</div>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                {currentStep === 5
                  ? 'Full deposit returned upon clean return check.'
                  : 'Deposit stays separate from rental rent.'}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                Equipment Owner
              </span>
              <div className="font-bold text-slate-900 text-sm mb-1">{activeStage.ownerStatus}</div>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                {currentStep === 5
                  ? '85% of rental fee transferred directly to bank.'
                  : 'Protected against premature cancellations.'}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                Logistics &amp; Support
              </span>
              <div className="font-bold text-slate-900 text-sm mb-1">{activeStage.logisticsStatus}</div>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                15% platform fee covers verification, sanitization &amp; support.
              </p>
            </div>
          </div>

          {/* Transparent Sample Example (85% / 15%) */}
          <div className="p-4 rounded-2xl bg-slate-900 text-slate-200 text-xs space-y-2">
            <div className="flex justify-between border-b border-slate-800 pb-2 text-slate-400 font-bold text-[11px]">
              <span>Example Breakdown (₹6,000 Monthly Rental + Delivery)</span>
              <span className="inline-flex items-center gap-1 text-emerald-400">
                <ShieldCheck className="w-3.5 h-3.5" /> Zero fee on deposit
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Total Paid at Checkout</span>
              <span className="text-white font-bold font-mono">₹16,150</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Refundable Security Deposit</span>
              <span className="text-emerald-400 font-mono">₹10,000 (100% refunded on return)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Owner Rental Payout (85% of rent)</span>
              <span className="text-cyan-300 font-mono">₹5,100</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">MedOnRent Service Fee (15% of rent)</span>
              <span className="text-slate-300 font-mono">₹900</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Doorstep Delivery (Fixed across NCR)</span>
              <span className="text-slate-300 font-mono">₹150 (₹0 on self-pickup)</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setCurrentStep(1)}
            className="text-xs font-semibold text-slate-500 hover:text-slate-800 flex items-center gap-1"
          >
            <RefreshCcw className="w-3.5 h-3.5" />
            <span>Start Over</span>
          </button>

          {currentStep < 5 ? (
            <button
              type="button"
              onClick={() => setCurrentStep((s) => s + 1)}
              className="px-5 py-2 rounded-xl bg-[#007791] hover:bg-[#005F73] text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition-colors"
            >
              <span>Next Step ({currentStep + 1}/5)</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-colors"
            >
              Got It
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
