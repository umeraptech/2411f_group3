import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Bookmark, Clock, MapPin, Search, User as UserIcon } from 'lucide-react';
import { apiRequest } from '../../services/api';
import { Expo, Registration, Session } from '../../types';
import { useDebounce } from '../../hooks/useDebounce';
import { useAuth } from '../../context/AuthContext';

export function AttendeeSchedule() {
  const { refreshNotifications } = useAuth();
  const [expos, setExpos] = useState<Expo[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [myRegs, setMyRegs] = useState<Registration[]>([]);
  const [expoId, setExpoId] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'keynote' | 'workshop'>('all');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 250);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        type: typeFilter,
        ...(expoId ? { expoId } : {}),
        ...(debouncedSearch ? { q: debouncedSearch } : {}),
      });
      const [expRes, sesRes, regRes] = await Promise.all([
        apiRequest<{ expos: Expo[] }>('/api/expos?limit=30'),
        apiRequest<{ sessions: Session[] }>(`/api/sessions?${qs.toString()}`),
        apiRequest<{ registrations: Registration[] }>('/api/registrations/me'),
      ]);
      setExpos(expRes.expos);
      setSessions(sesRes.sessions);
      setMyRegs(regRes.registrations);
    } catch (err: any) {
      toast.error(err?.message || 'Unable to load schedule.');
    } finally {
      setLoading(false);
    }
  }, [expoId, typeFilter, debouncedSearch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleBookmark = async (sessionId: string) => {
    try {
      const res = await apiRequest<{ bookmarked: boolean }>('/api/bookmarks/toggle', {
        method: 'POST',
        body: JSON.stringify({ sessionId }),
      });
      toast.success(res.bookmarked ? 'Session bookmarked & reminder set.' : 'Bookmark removed.');
      await Promise.all([loadData(), refreshNotifications()]);
    } catch (err: any) {
      toast.error(err?.message || 'Unable to update bookmark.');
    }
  };

  const handleWorkshopRegister = async (session: Session) => {
    try {
      const res = await apiRequest<{ registration: Registration }>('/api/registrations', {
        method: 'POST',
        body: JSON.stringify({ expoId: session.expoId, sessionId: session._id }),
      });
      toast.success(`Seat confirmed (${res.registration.ticketCode}).`);
      await Promise.all([loadData(), refreshNotifications()]);
    } catch (err: any) {
      toast.error(err?.message || 'Unable to register for workshop.');
    }
  };

  const bookmarkedSessions = sessions.filter((s) => s.bookmarked);
  const isRegisteredForSession = (sessionId: string) =>
    myRegs.some((r) => r.sessionId === sessionId && r.status === 'confirmed');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#0B1933]">Event Schedule & Workshops</h1>
        <p className="mt-1 text-sm text-slate-600">
          Explore keynote speakers, bookmark sessions for reminders, and reserve seats in workshops.
        </p>
      </div>

      {/* Bookmarked Reminders Banner */}
      {bookmarkedSessions.length > 0 && (
        <div className="rounded-xl border border-violet-200 bg-violet-50/50 p-4">
          <div className="text-xs font-semibold text-violet-900">
            Your Bookmarked Sessions ({bookmarkedSessions.length})
          </div>
          <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {bookmarkedSessions.map((b) => (
              <div key={b._id} className="rounded-lg border border-violet-200/80 bg-white px-3 py-2 text-xs">
                <div className="font-semibold text-slate-900 truncate">{b.title}</div>
                <div className="mt-0.5 font-mono text-slate-500 tabular-nums">
                  {b.date} · {b.startTime} ({b.location})
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search sessions, speakers, or topics..."
            className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm focus:border-violet-600 focus:outline-none"
          />
        </div>
        <select
          value={expoId}
          onChange={(e) => setExpoId(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
        >
          <option value="">All Expos</option>
          {expos.map((e) => (
            <option key={e._id} value={e._id}>
              {e.title}
            </option>
          ))}
        </select>
        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
          {(['all', 'keynote', 'workshop'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize ${
                typeFilter === t ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Sessions List */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-xl border border-slate-200 bg-white" />
          ))}
        </div>
      ) : sessions.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          No sessions match your filters.
        </div>
      ) : (
        <div className="space-y-4">
          {sessions.map((ses) => {
            const registered = isRegisteredForSession(ses._id);
            return (
              <div
                key={ses._id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-semibold text-violet-700">
                      {ses.isWorkshop ? 'Workshop' : 'Keynote Session'}
                    </span>
                    <span>·</span>
                    <span>{ses.topic}</span>
                    <span>·</span>
                    <span>{ses.expoTitle}</span>
                  </div>
                  <h2 className="font-display text-base font-bold text-slate-900">{ses.title}</h2>
                  <p className="text-xs leading-relaxed text-slate-600 max-w-2xl">{ses.description}</p>
                  <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <UserIcon className="h-3.5 w-3.5 text-slate-400" />
                      <span>{ses.speakerName}{ses.speakerRole ? ` (${ses.speakerRole})` : ''}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                      <span>{ses.date} · {ses.startTime}–{ses.endTime}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" />
                      <span>{ses.location}</span>
                    </span>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleBookmark(ses._id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                      ses.bookmarked
                        ? 'border-violet-700 bg-violet-50 text-violet-800'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Bookmark className="h-3.5 w-3.5" />
                    <span>{ses.bookmarked ? 'Bookmarked' : 'Bookmark'}</span>
                  </button>

                  {ses.isWorkshop && (
                    registered ? (
                      <span className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
                        Seat Confirmed
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleWorkshopRegister(ses)}
                        className="rounded-lg bg-[#0B1933] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#162C56] whitespace-nowrap"
                      >
                        Register Seat
                      </button>
                    )
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
