import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { CalendarDays, Check, MapPin, Search, Users, X } from 'lucide-react';
import { apiRequest } from '../../services/api';
import { Expo, Registration, Session } from '../../types';
import { useDebounce } from '../../hooks/useDebounce';
import { useAuth } from '../../context/AuthContext';

export function AttendeeDiscover() {
  const { refreshNotifications } = useAuth();
  const [searchParams] = useSearchParams();
  const [expos, setExpos] = useState<Expo[]>([]);
  const [myRegs, setMyRegs] = useState<Registration[]>([]);
  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState('all');
  const [locationFilter, setLocationFilter] = useState('');
  const debouncedSearch = useDebounce(search, 250);
  const debouncedLocation = useDebounce(locationFilter, 250);
  const [loading, setLoading] = useState(true);

  const [detailExpo, setDetailExpo] = useState<Expo | null>(null);
  const [detailSessions, setDetailSessions] = useState<Session[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        limit: '30',
        category,
        ...(debouncedSearch ? { q: debouncedSearch } : {}),
        ...(debouncedLocation ? { location: debouncedLocation } : {}),
      });
      const [expRes, regRes] = await Promise.all([
        apiRequest<{ expos: Expo[] }>(`/api/expos?${qs.toString()}`),
        apiRequest<{ registrations: Registration[] }>('/api/registrations/me'),
      ]);
      setExpos(expRes.expos);
      setMyRegs(regRes.registrations);
    } catch (err: any) {
      toast.error(err?.message || 'Unable to load expos.');
    } finally {
      setLoading(false);
    }
  }, [category, debouncedSearch, debouncedLocation]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openDetails = async (expo: Expo) => {
    setDetailExpo(expo);
    try {
      const res = await apiRequest<{ sessions: Session[] }>(`/api/expos/${expo._id}`);
      setDetailSessions(res.sessions);
    } catch {
      setDetailSessions([]);
    }
  };

  const handleRegister = async (expoId: string) => {
    setBusyId(expoId);
    try {
      const res = await apiRequest<{ registration: Registration }>('/api/registrations', {
        method: 'POST',
        body: JSON.stringify({ expoId }),
      });
      toast.success(`Registered! Pass Code: ${res.registration.ticketCode}`);
      await Promise.all([loadData(), refreshNotifications()]);
    } catch (err: any) {
      toast.error(err?.message || 'Unable to register.');
    } finally {
      setBusyId(null);
    }
  };

  const isRegistered = (expoId: string) =>
    myRegs.some((r) => r.expoId === expoId && r.registrationType === 'expo' && r.status === 'confirmed');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#0B1933]">Discover Expos & Trade Shows</h1>
        <p className="mt-1 text-sm text-slate-600">
          Explore upcoming exhibitions by category or city and reserve your attendee pass.
        </p>
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-12">
        <div className="relative sm:col-span-5">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search expo title, theme, or venue..."
            className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm focus:border-violet-600 focus:outline-none"
          />
        </div>
        <div className="sm:col-span-4">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
          >
            <option value="all">All Categories</option>
            <option value="Technology & AI">Technology & AI</option>
            <option value="Clean Energy">Clean Energy</option>
            <option value="MedTech & Biotech">MedTech & Biotech</option>
            <option value="FinTech & Commerce">FinTech & Commerce</option>
          </select>
        </div>
        <div className="sm:col-span-3">
          <input
            type="text"
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            placeholder="Filter by city..."
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
          />
        </div>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid gap-6 md:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-80 animate-pulse rounded-xl border border-slate-200 bg-white" />
          ))}
        </div>
      ) : expos.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          No upcoming expos matched your filters.
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-3">
          {expos.map((expo) => {
            const registered = isRegistered(expo._id);
            return (
              <article key={expo._id} className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white">
                <div className="h-44 bg-[#0B1933]">
                  <img
                    src={expo.bannerUrl || '/src/assets/images/expo_tech_summit_1797241625885.jpg'}
                    alt={expo.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <div className="text-xs font-medium text-violet-700">{expo.category}</div>
                  <h2 className="mt-1.5 font-display text-lg font-semibold text-slate-900">{expo.title}</h2>
                  <p className="mt-2 flex-1 text-xs leading-relaxed text-slate-600 line-clamp-3">
                    {expo.description}
                  </p>

                  <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-500">
                    <div className="flex items-center gap-2 font-mono tabular-nums">
                      <CalendarDays className="h-3.5 w-3.5 shrink-0" />
                      <span>{expo.startDate} — {expo.endDate}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      <span>{expo.venue}, {expo.location}</span>
                    </div>
                    <div className="flex items-center gap-2 font-mono tabular-nums">
                      <Users className="h-3.5 w-3.5 shrink-0" />
                      <span>{expo.stats?.registeredAttendees || 0} / {expo.maxAttendees} registered</span>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => openDetails(expo)}
                      className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Details
                    </button>
                    {registered ? (
                      <span className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-50 py-2 text-xs font-semibold text-emerald-700">
                        <Check className="h-3.5 w-3.5" />
                        <span>Pass Confirmed</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={busyId === expo._id}
                        onClick={() => handleRegister(expo._id)}
                        className="flex-1 rounded-lg bg-violet-700 py-2 text-xs font-semibold text-white hover:bg-violet-800 disabled:opacity-50"
                      >
                        {busyId === expo._id ? 'Registering...' : 'Register for Expo'}
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Expo Detail Modal */}
      {detailExpo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="relative h-52 bg-[#0B1933]">
              <img
                src={detailExpo.bannerUrl}
                alt={detailExpo.title}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                onClick={() => setDetailExpo(null)}
                className="absolute right-4 top-4 rounded-lg bg-white/90 p-1.5 text-slate-900 hover:bg-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <div className="text-xs font-medium text-violet-700">{detailExpo.category} · {detailExpo.theme}</div>
                <h2 className="mt-1 font-display text-xl font-bold text-[#0B1933]">{detailExpo.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{detailExpo.description}</p>
              </div>
              <div className="grid gap-3 rounded-lg bg-slate-50 p-4 text-xs text-slate-600 sm:grid-cols-2">
                <div>Dates: <span className="font-mono font-semibold text-slate-900">{detailExpo.startDate} → {detailExpo.endDate}</span></div>
                <div>Registration Deadline: <span className="font-mono font-semibold text-slate-900">{detailExpo.registrationDeadline}</span></div>
                <div>Venue: <span className="font-semibold text-slate-900">{detailExpo.venue}</span></div>
                <div>City: <span className="font-semibold text-slate-900">{detailExpo.location}</span></div>
              </div>

              <div>
                <h3 className="font-display text-sm font-semibold text-slate-900">
                  Scheduled Sessions ({detailSessions.length})
                </h3>
                <div className="mt-2 divide-y divide-slate-100 rounded-lg border border-slate-200">
                  {detailSessions.length === 0 ? (
                    <div className="p-3 text-xs text-slate-500">Sessions will be announced shortly.</div>
                  ) : (
                    detailSessions.map((s) => (
                      <div key={s._id} className="flex items-center justify-between gap-4 p-3 text-xs">
                        <div>
                          <div className="font-semibold text-slate-900">{s.title}</div>
                          <div className="text-slate-500">{s.speakerName} · {s.location}</div>
                        </div>
                        <div className="font-mono text-slate-600 tabular-nums shrink-0">
                          {s.date} · {s.startTime}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
