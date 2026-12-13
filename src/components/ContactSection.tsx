'use client';

import React, { useState } from 'react';
import { Phone, Mail, MessageCircle, Send, CheckCircle2, AlertCircle } from 'lucide-react';

export default function ContactSection() {
  const [form, setForm] = useState({
    name: '',
    phone: '',
    city: '',
    equipment: '',
    message: '',
  });
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'CALLBACK',
          ...form,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Could not submit inquiry');
      }
      setSubmitted(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section id="contact" className="py-12 px-4 sm:px-6 lg:px-8 bg-[#0B192C]">
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Info */}
        <div className="lg:col-span-5 space-y-5 text-white">
          <div>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
              Need help with a rental?
            </h2>
            <p className="text-slate-300 text-sm mt-2 leading-relaxed">
              Reach our Delhi NCR support desk by phone, WhatsApp, or request a callback.
            </p>
          </div>

          <div className="space-y-3">
            <a
              href="tel:+918175087004"
              className="flex items-center gap-3 p-3.5 rounded-2xl bg-slate-800/70 border border-slate-700 hover:border-emerald-500/50 transition-colors"
            >
              <Phone className="w-4 h-4 text-emerald-400 shrink-0" />
              <div>
                <div className="text-xs font-bold">+91 81750 87004</div>
                <div className="text-[11px] text-slate-400">7 AM – 10 PM daily</div>
              </div>
            </a>

            <a
              href="https://wa.me/918175087004"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-3 p-3.5 rounded-2xl bg-slate-800/70 border border-slate-700 hover:border-green-500/50 transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-green-400 shrink-0" />
              <div>
                <div className="text-xs font-bold">WhatsApp Support</div>
                <div className="text-[11px] text-slate-400">Quick availability &amp; delivery updates</div>
              </div>
            </a>

            <a
              href="mailto:care@medonrent.com"
              className="flex items-center gap-3 p-3.5 rounded-2xl bg-slate-800/70 border border-slate-700 hover:border-cyan-500/50 transition-colors"
            >
              <Mail className="w-4 h-4 text-cyan-400 shrink-0" />
              <div>
                <div className="text-xs font-bold">care@medonrent.com</div>
                <div className="text-[11px] text-slate-400">Support &amp; billing</div>
              </div>
            </a>
          </div>
        </div>

        {/* Right Form */}
        <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 shadow-xl">
          {submitted ? (
            <div className="flex flex-col items-center justify-center text-center py-8 space-y-3">
              <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6 text-emerald-600" />
              </div>
              <h3 className="text-lg font-black text-slate-900">Callback Request Received</h3>
              <p className="text-slate-500 text-xs max-w-xs">
                We will call <span className="font-bold text-slate-800">{form.phone}</span> shortly.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setForm({ name: '', phone: '', city: '', equipment: '', message: '' });
                }}
                className="text-xs text-[#007791] font-bold hover:underline"
              >
                Send another request
              </button>
            </div>
          ) : (
            <>
              <h3 className="text-lg font-black text-slate-900 mb-1">Request a Callback</h3>
              <p className="text-slate-500 text-xs mb-5">
                Leave your contact details and what you are looking to rent.
              </p>

              {error && (
                <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Rajesh Sharma"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#007791]/25"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Mobile Number *
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="+91 98XXXXXXXX"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#007791]/25"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
                    <select
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-900 focus:outline-none"
                    >
                      <option value="">Select city</option>
                      {['Gurugram', 'Delhi', 'Noida', 'Ghaziabad', 'Faridabad'].map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Equipment
                    </label>
                    <select
                      value={form.equipment}
                      onChange={(e) => setForm({ ...form, equipment: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-900 focus:outline-none"
                    >
                      <option value="">Select equipment</option>
                      {[
                        'Oxygen Concentrator',
                        'Motorized ICU Bed',
                        'CPAP / BiPAP',
                        'Electric Wheelchair',
                        'Anti-Bedsore Mattress',
                        'Rollator / Walker',
                      ].map((eq) => (
                        <option key={eq} value={eq}>
                          {eq}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Notes</label>
                  <textarea
                    rows={2}
                    placeholder="Rental duration or PIN code..."
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-900 focus:outline-none resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-xl bg-[#007791] hover:bg-[#005F73] text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors disabled:opacity-70"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{loading ? 'Sending...' : 'Request Callback'}</span>
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
