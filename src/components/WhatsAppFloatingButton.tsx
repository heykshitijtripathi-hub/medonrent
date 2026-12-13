'use client';

import React, { useState } from 'react';
import { X, PhoneCall, MessageCircle } from 'lucide-react';

export default function WhatsAppFloatingButton({
  onOpenPrescription,
}: {
  onOpenPrescription: () => void;
}) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 flex flex-col items-end">
      {isOpen && (
        <div className="mb-3 w-[calc(100vw-2rem)] sm:w-80 max-w-sm bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
          <div className="bg-[#075E54] text-white p-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center font-black text-white text-sm">
                +
              </div>
              <div>
                <h4 className="font-bold text-xs">MedOnRent Clinical Concierge</h4>
                <p className="text-[10px] text-emerald-200">Online • Replies in &lt; 2 mins</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close concierge menu"
              className="text-white/80 hover:text-white p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-3.5 bg-slate-50 space-y-2.5 text-xs">
            <div className="bg-white p-3 rounded-xl border border-slate-200 text-slate-800 space-y-1">
              <p className="font-semibold text-slate-900 text-xs">
                Need medical equipment delivered today?
              </p>
              <p className="text-[11px] text-slate-600">
                Upload your prescription or message our clinical team on WhatsApp:
              </p>
            </div>

            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onOpenPrescription();
                }}
                className="w-full text-left p-2.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 font-semibold text-xs text-[#007791] flex items-center justify-between transition-colors"
              >
                <span>Upload Discharge Prescription</span>
                <span className="text-[10px] text-slate-400">→</span>
              </button>
              <a
                href="https://wa.me/918175087004?text=Hello%20MedOnRent,%20I%20need%20help%20with%20medical%20equipment%20rental"
                target="_blank"
                rel="noreferrer"
                className="w-full text-left p-2.5 rounded-xl bg-[#25D366] hover:bg-[#20bd5a] text-white font-bold text-xs flex items-center justify-between transition-colors shadow-xs"
              >
                <span>Chat on WhatsApp (+91 81750 87004)</span>
                <span>→</span>
              </a>
              <a
                href="tel:8175087004"
                className="w-full text-left p-2.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-[11px] font-semibold flex items-center gap-1.5 transition-colors"
              >
                <PhoneCall className="w-3.5 h-3.5 text-[#007791]" />
                <span>Call Helpline: +91 81750 87004</span>
              </a>
            </div>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Open WhatsApp Clinical Help"
        className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#25D366] hover:bg-[#20ba59] text-white shadow-xl transition-transform hover:scale-105 active:scale-95"
      >
        <MessageCircle className="w-4 h-4 fill-white" />
        <span className="text-xs font-black tracking-wide">WhatsApp Help</span>
      </button>
    </div>
  );
}
