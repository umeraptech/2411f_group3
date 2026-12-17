import React, { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Building2, Calendar, Mail, MapPin, Search, X } from 'lucide-react';
import { apiRequest } from '../../services/api';
import { Exhibitor } from '../../types';
import { useDebounce } from '../../hooks/useDebounce';

export function AttendeeExhibitors() {
  const [exhibitors, setExhibitors] = useState<Exhibitor[]>([]);
  const [search, setSearch] = useState('');
  const [industry, setIndustry] = useState('all');
  const debouncedSearch = useDebounce(search, 250);
  const [loading, setLoading] = useState(true);

  const [contactTarget, setContactTarget] = useState<Exhibitor | null>(null);
  const [msgType, setMsgType] = useState<'inquiry' | 'appointment'>('appointment');
  const [subject, setSubject] = useState('');
  const [requestedDate, setRequestedDate] = useState('');
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);

  const loadExhibitors = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        industry,
        ...(debouncedSearch ? { q: debouncedSearch } : {}),
      });
      const res = await apiRequest<{ exhibitors: Exhibitor[] }>(`/api/exhibitors?${qs.toString()}`);
      setExhibitors(res.exhibitors);
    } catch (err: any) {
      toast.error(err?.message || 'Unable to load exhibitors.');
    } finally {
      setLoading(false);
    }
  }, [industry, debouncedSearch]);

  useEffect(() => {
    loadExhibitors();
  }, [loadExhibitors]);

  const openContact = (exh: Exhibitor) => {
    setContactTarget(exh);
    setMsgType('appointment');
    setSubject(`Meeting Request — ${exh.companyName}`);
    setRequestedDate('2027-03-14 14:00');
    setBody('');
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactTarget) return;
    setSending(true);
    try {
      await apiRequest('/api/messages', {
        method: 'POST',
        body: JSON.stringify({
          recipientId: contactTarget.userId,
          subject,
          body,
          type: msgType,
          requestedDate: msgType === 'appointment' ? requestedDate : null,
          expoId: contactTarget.assignedBooths?.[0]?.expoId || null,
        }),
      });
      toast.success(`Message sent to ${contactTarget.companyName}.`);
      setContactTarget(null);
    } catch (err: any) {
      toast.error(err?.message || 'Unable to send message.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#0B1933]">Exhibitor Directory</h1>
        <p className="mt-1 text-sm text-slate-600">
          Search companies, explore products and services, locate booth numbers, and request appointments.
        </p>
      </div>

      <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-12">
        <div className="relative sm:col-span-8">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by company name, product, or service..."
            className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm focus:border-violet-600 focus:outline-none"
          />
        </div>
        <div className="sm:col-span-4">
          <select
            value={industry}
            onChange={(e) => setIndustry(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
          >
            <option value="all">All Industries</option>
            <option value="Robotics & AI">Robotics & AI</option>
            <option value="Technology & AI">Technology & AI</option>
            <option value="Clean Energy">Clean Energy</option>
            <option value="MedTech & Biotech">MedTech & Biotech</option>
            <option value="FinTech & Commerce">FinTech & Commerce</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="grid gap-6 md:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-52 animate-pulse rounded-xl border border-slate-200 bg-white" />
          ))}
        </div>
      ) : exhibitors.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          No exhibitors matched your search.
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {exhibitors.map((exh) => (
            <div key={exh._id} className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6">
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    {exh.logoUrl ? (
                      <img
                        src={exh.logoUrl}
                        alt={exh.companyName}
                        referrerPolicy="no-referrer"
                        className="h-11 w-11 rounded-lg border border-slate-200 object-cover"
                      />
                    ) : (
                      <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#0B1933] text-white">
                        <Building2 className="h-5 w-5" />
                      </div>
                    )}
                    <div>
                      <h2 className="font-display text-base font-bold text-slate-900">{exh.companyName}</h2>
                      <div className="text-xs text-slate-500">{exh.industryCategory}</div>
                    </div>
                  </div>
                  {exh.assignedBooths && exh.assignedBooths.length > 0 && (
                    <div className="text-right font-mono text-xs font-semibold text-violet-700 tabular-nums">
                      Booth {exh.assignedBooths.map((b) => b.boothNumber).join(', ')}
                    </div>
                  )}
                </div>

                <p className="mt-3 text-sm text-slate-600">{exh.description}</p>

                <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-600">
                  <div>
                    <span className="font-semibold text-slate-800">Products & Services: </span>
                    {exh.productsServices.join(' · ') || 'General Showcase'}
                  </div>
                  {exh.assignedBooths && exh.assignedBooths.length > 0 && (
                    <div className="flex items-center gap-1.5 text-slate-500">
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        {exh.assignedBooths[0].expoTitle} ({exh.assignedBooths[0].expoLocation})
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                <span className="text-xs text-slate-500">{exh.companyEmail}</span>
                <button
                  type="button"
                  onClick={() => openContact(exh)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1933] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#162C56]"
                >
                  <Mail className="h-3.5 w-3.5" />
                  <span>Contact / Appointment</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Contact / Appointment Modal */}
      {contactTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="font-display text-lg font-bold text-[#0B1933]">
                Contact {contactTarget.companyName}
              </h2>
              <button type="button" onClick={() => setContactTarget(null)} className="p-1 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSend} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700">Message Type</label>
                <div className="mt-1 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setMsgType('appointment')}
                    className={`flex-1 rounded-lg border py-2 text-xs font-semibold ${
                      msgType === 'appointment'
                        ? 'border-violet-700 bg-violet-50 text-violet-800'
                        : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    Request Appointment
                  </button>
                  <button
                    type="button"
                    onClick={() => setMsgType('inquiry')}
                    className={`flex-1 rounded-lg border py-2 text-xs font-semibold ${
                      msgType === 'inquiry'
                        ? 'border-violet-700 bg-violet-50 text-violet-800'
                        : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    Product Inquiry
                  </button>
                </div>
              </div>

              {msgType === 'appointment' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700">Preferred Date & Time</label>
                  <div className="relative mt-1">
                    <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={requestedDate}
                      onChange={(e) => setRequestedDate(e.target.value)}
                      placeholder="2027-03-14 14:00"
                      className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 font-mono text-sm"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700">Subject</label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">Message</label>
                <textarea
                  rows={3}
                  required
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Share your questions or agenda for the booth meeting..."
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setContactTarget(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={sending}
                  className="rounded-lg bg-violet-700 px-5 py-2 text-xs font-semibold text-white hover:bg-violet-800 disabled:opacity-50"
                >
                  {sending ? 'Sending...' : 'Send Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
