import React, { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { CalendarDays, MapPin, Search, Send, X } from 'lucide-react';
import { apiRequest } from '../../services/api';
import { Application, Booth, Expo } from '../../types';
import { useDebounce } from '../../hooks/useDebounce';
import { StatusText } from '../../components/StatusText';

export function ExhibitorExpos() {
  const [searchParams] = useSearchParams();
  const [expos, setExpos] = useState<Expo[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [search, setSearch] = useState(searchParams.get('q') || '');
  const debouncedSearch = useDebounce(search, 250);
  const [loading, setLoading] = useState(true);

  const [applyExpo, setApplyExpo] = useState<Expo | null>(null);
  const [expoBooths, setExpoBooths] = useState<Booth[]>([]);
  const [preferredBoothId, setPreferredBoothId] = useState('');
  const [productsShowcase, setProductsShowcase] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        limit: '30',
        ...(debouncedSearch ? { q: debouncedSearch } : {}),
      });
      const [expRes, appRes] = await Promise.all([
        apiRequest<{ expos: Expo[] }>(`/api/expos?${qs.toString()}`),
        apiRequest<{ applications: Application[] }>('/api/applications'),
      ]);
      setExpos(expRes.expos);
      setApplications(appRes.applications);
    } catch (err: any) {
      toast.error(err?.message || 'Unable to load expos.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openApply = async (expo: Expo) => {
    setApplyExpo(expo);
    setPreferredBoothId('');
    setProductsShowcase('');
    setNotes('');
    try {
      const res = await apiRequest<{ booths: Booth[] }>(`/api/booths?expoId=${expo._id}&status=available`);
      setExpoBooths(res.booths);
    } catch {
      setExpoBooths([]);
    }
  };

  const handleApplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyExpo) return;
    setSubmitting(true);
    try {
      await apiRequest('/api/applications', {
        method: 'POST',
        body: JSON.stringify({
          expoId: applyExpo._id,
          preferredBoothId: preferredBoothId || null,
          productsShowcase,
          notes,
        }),
      });
      toast.success('Application submitted to event organizers.');
      setApplyExpo(null);
      await loadData();
    } catch (err: any) {
      toast.error(err?.message || 'Unable to submit application.');
    } finally {
      setSubmitting(false);
    }
  };

  const getAppForExpo = (expoId: string) => applications.find((a) => a.expoId === expoId);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0B1933]">Exhibitor Expo Portal</h1>
          <p className="mt-1 text-sm text-slate-600">
            Apply to showcase at upcoming trade shows and track your approval and booth assignments.
          </p>
        </div>
        <Link
          to="/exhibitor/booths"
          className="rounded-lg bg-[#0B1933] px-4 py-2 text-xs font-semibold text-white hover:bg-[#162C56]"
        >
          Open Booth Floor Plan
        </Link>
      </div>

      {/* My Applications Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="font-display text-base font-semibold text-slate-900">
            My Expo Applications ({applications.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
              <tr>
                <th className="px-5 py-3">Expo Event</th>
                <th className="px-4 py-3">Products Showcase</th>
                <th className="px-4 py-3">Booth</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3">Organizer Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {applications.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-xs text-slate-500">
                    You have not applied to any expos yet. Browse available expos below.
                  </td>
                </tr>
              ) : (
                applications.map((app) => (
                  <tr key={app._id} className="hover:bg-slate-50">
                    <td className="px-5 py-3">
                      <div className="font-semibold text-slate-900">{app.expoTitle}</div>
                      <div className="text-xs text-slate-500 font-mono tabular-nums">
                        {app.expoDate} · {app.expoLocation}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700 max-w-xs truncate">
                      {app.productsShowcase}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-800 tabular-nums">
                      {app.assignedBoothNumber || app.preferredBoothNumber || 'Pending'}
                    </td>
                    <td className="px-4 py-3">
                      <StatusText status={app.status} />
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-500">
                      {app.reviewNotes || '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Browse Available Expos */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-display text-lg font-bold text-[#0B1933]">Available Expos</h2>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search expos..."
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm focus:border-violet-600 focus:outline-none"
            />
          </div>
        </div>

        {loading ? (
          <div className="grid gap-6 md:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-72 animate-pulse rounded-xl border border-slate-200 bg-white" />
            ))}
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-3">
            {expos.map((expo) => {
              const existingApp = getAppForExpo(expo._id);
              return (
                <div key={expo._id} className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white">
                  <div className="h-40 bg-[#0B1933]">
                    <img
                      src={expo.bannerUrl || '/src/assets/images/expo_tech_summit_1797241625885.jpg'}
                      alt={expo.title}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <div className="text-xs text-slate-500">{expo.category} · {expo.stats?.availableBooths || 0} booths open</div>
                    <h3 className="mt-1.5 font-display text-base font-semibold text-slate-900">{expo.title}</h3>
                    <p className="mt-2 flex-1 text-xs text-slate-600 line-clamp-2">{expo.description}</p>
                    <div className="mt-3 space-y-1 text-xs text-slate-500">
                      <div className="flex items-center gap-1.5 font-mono tabular-nums">
                        <CalendarDays className="h-3.5 w-3.5" />
                        <span>{expo.startDate} — {expo.endDate}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5" />
                        <span>{expo.location}</span>
                      </div>
                    </div>

                    <div className="mt-4 border-t border-slate-100 pt-3">
                      {existingApp ? (
                        <div className="flex items-center justify-between">
                          <StatusText status={existingApp.status} />
                          <Link
                            to="/exhibitor/booths"
                            className="text-xs font-semibold text-violet-700 hover:text-violet-800"
                          >
                            Floor Plan →
                          </Link>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openApply(expo)}
                          className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-violet-700 py-2 text-xs font-semibold text-white hover:bg-violet-800"
                        >
                          <Send className="h-3.5 w-3.5" />
                          <span>Apply as Exhibitor</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Application Modal */}
      {applyExpo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="font-display text-lg font-bold text-[#0B1933]">
                Apply — {applyExpo.title}
              </h2>
              <button type="button" onClick={() => setApplyExpo(null)} className="p-1 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleApplySubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Products / Services Showcase Summary
                </label>
                <textarea
                  required
                  rows={3}
                  value={productsShowcase}
                  onChange={(e) => setProductsShowcase(e.target.value)}
                  placeholder="Describe what your company will demonstrate at the pavilion..."
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Preferred Available Booth (Optional)
                </label>
                <select
                  value={preferredBoothId}
                  onChange={(e) => setPreferredBoothId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  <option value="">Assign later upon approval</option>
                  {expoBooths.map((b) => (
                    <option key={b._id} value={b._id}>
                      {b.boothNumber} · {b.category} ({b.size}) — ${b.price.toLocaleString()}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Logistics or Power Requirements
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g., 20A power drop, freight access"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setApplyExpo(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-violet-700 px-5 py-2 text-xs font-semibold text-white hover:bg-violet-800 disabled:opacity-50"
                >
                  {submitting ? 'Submitting...' : 'Submit Application'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
