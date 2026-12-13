'use client';

import React from 'react';
import Link from 'next/link';
import { MedOnRentMark } from '@/components/MedOnRentLogo';
import { ShieldCheck, Mail, MapPin, Lock, Building2 } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-[#0B192C] text-slate-400 text-xs border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 pb-10 border-b border-slate-800">
          {/* Col 1: Brand */}
          <div className="space-y-3">
            <div className="flex items-center space-x-2.5">
              <MedOnRentMark size={32} />
              <span className="text-lg font-black tracking-tight text-white">
                Med<span className="text-[#007791]">On</span>
                <span className="text-[#10B981]">Rent</span>
              </span>
            </div>
            <p className="text-slate-400 leading-relaxed text-xs">
              Verified local medical equipment rentals across Delhi NCR, with clear availability, transparent pricing, and dependable doorstep fulfilment or self-pickup.
            </p>
            <div className="flex items-center space-x-2 text-emerald-400 font-semibold text-xs pt-1">
              <Lock className="w-3.5 h-3.5" />
              <span>Escrow Deposit Protection</span>
            </div>
          </div>

          {/* Col 2: Popular Rentals */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200 mb-3">
              Popular Equipment Rentals
            </h4>
            <ul className="space-y-2">
              <li>
                <a href="#catalog-section" className="hover:text-cyan-300 transition-colors">
                  5L &amp; 10L Oxygen Concentrators
                </a>
              </li>
              <li>
                <a href="#catalog-section" className="hover:text-cyan-300 transition-colors">
                  3-Function Motorized Hospital Beds
                </a>
              </li>
              <li>
                <a href="#catalog-section" className="hover:text-cyan-300 transition-colors">
                  AutoSet BiPAP &amp; CPAP Machines
                </a>
              </li>
              <li>
                <a href="#catalog-section" className="hover:text-cyan-300 transition-colors">
                  Electric &amp; Manual Wheelchairs
                </a>
              </li>
              <li>
                <a href="#catalog-section" className="hover:text-cyan-300 transition-colors">
                  Alternating Anti-Bedsore Air Mattresses
                </a>
              </li>
              <li>
                <a href="#catalog-section" className="hover:text-cyan-300 transition-colors">
                  Post-Op Rollators &amp; Walkers
                </a>
              </li>
            </ul>
          </div>

          {/* Col 3: NCR Serviceable Clusters */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200 mb-3">
              Delhi NCR Service Clusters
            </h4>
            <ul className="space-y-2">
              {[
                'Gurugram Pilot (DLF Phases, Sushant Lok, Sec 14–56)',
                'South & Central Delhi (GK, Green Park, Vasant Vihar)',
                'Noida & Greater Noida (Sec 18, Sec 50)',
                'Ghaziabad (Indirapuram)',
                'Faridabad (PIN-verified zones)',
              ].map((city) => (
                <li key={city} className="flex items-start space-x-1.5">
                  <MapPin className="w-3 h-3 text-[#007791] shrink-0 mt-0.5" />
                  <span>{city}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 4: Support & Equipment Owner Partner Link */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200 mb-3">
              Customer Support &amp; Partners
            </h4>
            <div className="space-y-2.5">
              <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/80 text-xs">
                <div className="text-slate-400 text-[11px]">Customer &amp; Family Helpline:</div>
                <a
                  href="tel:8175087004"
                  className="text-emerald-400 font-bold text-sm block mt-0.5 hover:underline"
                >
                  +91 81750 87004 (Call &amp; WhatsApp)
                </a>
                <div className="text-[10px] text-slate-400 mt-1">Available 7:00 AM – 10:00 PM (Mon–Sun)</div>
              </div>
              <div className="flex items-center space-x-2 text-slate-300">
                <Mail className="w-3.5 h-3.5 text-[#007791]" />
                <a href="mailto:care@medonrent.com" className="hover:underline">
                  care@medonrent.com
                </a>
              </div>
              <div className="flex items-center gap-2 text-slate-300 pt-1">
                <Building2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <Link href="/owner" className="hover:text-amber-300 font-semibold transition-colors">
                  Equipment Owner Portal (List &amp; Fulfil) →
                </Link>
              </div>
              <div className="flex items-center gap-2 text-slate-400 text-[11px]">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>Identity &amp; Equipment Inspection Verified</span>
              </div>
            </div>
          </div>
        </div>

        {/* Non-Medical Intermediary Notice (Per Blueprint Page 12) */}
        <div className="pt-8 text-[11px] text-slate-400 leading-relaxed space-y-2.5">
          <p>
            <strong className="text-slate-300">Marketplace Intermediary Notice:</strong> MedOnRent is an intermediary marketplace connecting equipment owners with customers across Delhi NCR. MedOnRent does not own the equipment fleet and is not a hospital or medical-care provider. Customers should select and operate medical equipment strictly in accordance with advice from their treating clinician.
          </p>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-slate-800/60 text-slate-400">
            <div>© 2026 MedOnRent Technologies Private Limited. All rights reserved.</div>
            <div className="flex flex-wrap items-center gap-4 text-[11px]">
              <a href="#faq" className="hover:text-slate-200">
                Deposit Policy
              </a>
              <a href="#faq" className="hover:text-slate-200">
                Cleaning &amp; Inspection
              </a>
              <a href="#contact" className="hover:text-slate-200">
                Grievance Support
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
