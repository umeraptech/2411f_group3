import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CalendarDays, MapPin, Building2, Clock, Layers } from 'lucide-react';
import { apiRequest } from '../services/api';
import { Expo, Exhibitor, Session } from '../types';
import { useAuth } from '../context/AuthContext';

function getWorkspaceHome(role?: string) {
  if (role === 'admin' || role === 'organizer') return '/admin/overview';
  if (role === 'exhibitor') return '/exhibitor/expos';
  return '/attendee/discover';
}

export function LandingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [expos, setExpos] = useState<Expo[]>([]);
  const [exhibitors, setExhibitors] = useState<Exhibitor[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [expoRes, exhRes, sesRes] = await Promise.all([
          apiRequest<{ expos: Expo[] }>('/api/expos?limit=6'),
          apiRequest<{ exhibitors: Exhibitor[] }>('/api/exhibitors'),
          apiRequest<{ sessions: Session[] }>('/api/sessions'),
        ]);
        if (!active) return;
        setExpos(expoRes.expos);
        setExhibitors(exhRes.exhibitors.slice(0, 4));
        setSessions(sesRes.sessions.slice(0, 4));
      } catch {
        // fail quietly on initial public view
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-4">
          <Link to="/" className="font-display text-lg font-bold tracking-tight text-[#0B1933] whitespace-nowrap shrink-0">
            EventSphere Management
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#expos" className="hover:text-[#0B1933] hover:underline underline-offset-4 whitespace-nowrap shrink-0">
              Expos
            </a>
            <a href="#exhibitors" className="hover:text-[#0B1933] hover:underline underline-offset-4 whitespace-nowrap shrink-0">
              Exhibitors
            </a>
            <a href="#schedule" className="hover:text-[#0B1933] hover:underline underline-offset-4 whitespace-nowrap shrink-0">
              Schedule
            </a>
            <a href="#capabilities" className="hover:text-[#0B1933] hover:underline underline-offset-4 whitespace-nowrap shrink-0">
              Platform
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => navigate(user ? getWorkspaceHome(user.role) : '/auth')}
              className="rounded-lg bg-[#0B1933] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#162C56] whitespace-nowrap shrink-0"
            >
              {user ? 'Open Workspace' : 'Sign In'}
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-7xl items-stretch gap-10 px-6 py-14 lg:grid-cols-12 lg:py-20">
          <div className="flex flex-col justify-center lg:col-span-6">
            <p className="text-xs font-semibold text-violet-700">
              International Expo & Trade Show Operations
            </p>
            <h1 className="mt-3 font-display text-4xl font-bold tracking-tight text-[#0B1933] sm:text-5xl">
              Orchestrate global expos, floor plans, and exhibitor workflows in one workspace.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600">
              EventSphere Management connects event organizers, pavilion exhibitors, and conference delegates with live booth reservations, schedule tracking, and operational analytics.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => navigate(user ? getWorkspaceHome(user.role) : '/auth?mode=register')}
                className="inline-flex items-center gap-2 rounded-lg bg-violet-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-violet-800 whitespace-nowrap"
              >
                <span>{user ? 'Go to Dashboard' : 'Create Account'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <a
                href="#expos"
                className="rounded-lg border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
              >
                Browse Upcoming Expos
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-72 overflow-hidden rounded-xl border border-slate-200 bg-[#0B1933] lg:h-full lg:min-h-[360px]">
              <img
                src="/src/assets/images/expo_tech_summit_1797241625885.jpg"
                alt="International Trade Show Exhibition Hall"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B1933]/80 via-[#0B1933]/20 to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 text-white">
                <div className="text-xs font-medium text-slate-200">
                  Moscone West · San Francisco
                </div>
                <div className="mt-1 font-display text-lg font-semibold">
                  Global Tech & AI Innovation Expo 2027
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column KPI Strip */}
        <div className="border-t border-slate-200 bg-slate-50">
          <div className="mx-auto grid max-w-7xl grid-cols-2 divide-y divide-slate-200 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            <div className="px-6 py-5">
              <div className="font-mono text-2xl font-semibold text-[#0B1933] tabular-nums">
                {expos.length}
              </div>
              <div className="mt-1 text-xs text-slate-600">Published International Expos</div>
            </div>
            <div className="px-6 py-5">
              <div className="font-mono text-2xl font-semibold text-[#0B1933] tabular-nums">
                {expos.reduce((acc, e) => acc + (e.stats?.totalBooths || 0), 0)}
              </div>
              <div className="mt-1 text-xs text-slate-600">Interactive Floor Plan Booths</div>
            </div>
            <div className="px-6 py-5">
              <div className="font-mono text-2xl font-semibold text-[#0B1933] tabular-nums">
                {exhibitors.length}
              </div>
              <div className="mt-1 text-xs text-slate-600">Featured Trade Exhibitors</div>
            </div>
            <div className="px-6 py-5">
              <div className="font-mono text-2xl font-semibold text-[#0B1933] tabular-nums">4 Roles</div>
              <div className="mt-1 text-xs text-slate-600">Admin, Organizer, Exhibitor, Attendee</div>
            </div>
          </div>
        </div>
      </section>

      {/* Upcoming Expos */}
      <section id="expos" className="mx-auto max-w-7xl px-6 py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#0B1933]">Upcoming Trade Shows & Expos</h2>
            <p className="mt-1 text-sm text-slate-600">
              Live published exhibitions sourced from the EventSphere database.
            </p>
          </div>
          <Link
            to="/auth"
            className="text-sm font-semibold text-violet-700 hover:text-violet-800 whitespace-nowrap"
          >
            Sign in to register →
          </Link>
        </div>

        {loading ? (
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-80 animate-pulse rounded-xl border border-slate-200 bg-white" />
            ))}
          </div>
        ) : (
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {expos.map((expo) => (
              <article
                key={expo._id}
                className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white"
              >
                <div className="relative h-44 bg-[#0B1933]">
                  <img
                    src={expo.bannerUrl || '/src/assets/images/expo_tech_summit_1797241625885.jpg'}
                    alt={expo.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span>{expo.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize text-emerald-700 font-medium">{expo.status}</span>
                  </div>
                  <h3 className="mt-2 font-display text-lg font-semibold text-slate-900">
                    {expo.title}
                  </h3>
                  <p className="mt-2 flex-1 text-sm text-slate-600 line-clamp-2">{expo.description}</p>

                  <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-600">
                    <div className="flex items-center gap-2">
                      <CalendarDays className="h-3.5 w-3.5 text-slate-400" />
                      <span className="font-mono tabular-nums">{expo.startDate} — {expo.endDate}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" />
                      <span>{expo.venue}, {expo.location}</span>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Exhibitors & Schedule Split */}
      <section id="exhibitors" className="border-t border-slate-200 bg-white py-16">
        <div className="mx-auto grid max-w-7xl gap-12 px-6 lg:grid-cols-2">
          <div>
            <h2 className="font-display text-xl font-bold text-[#0B1933]">Featured Exhibitors</h2>
            <p className="mt-1 text-sm text-slate-600">Verified organizations showcasing on the floor.</p>
            <div className="mt-6 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-slate-50/40">
              {exhibitors.map((exh) => (
                <div key={exh._id} className="flex items-start justify-between gap-4 p-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <Building2 className="h-4 w-4 text-[#0B1933]" />
                      <span className="font-display text-sm font-semibold text-slate-900">
                        {exh.companyName}
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-slate-500">
                      {exh.industryCategory} · {exh.productsServices.slice(0, 2).join(', ')}
                    </div>
                  </div>
                  <div className="font-mono text-xs font-medium text-violet-700 tabular-nums shrink-0">
                    {exh.assignedBooths?.[0]?.boothNumber
                      ? `Booth ${exh.assignedBooths[0].boothNumber}`
                      : 'Directory'}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div id="schedule">
            <h2 className="font-display text-xl font-bold text-[#0B1933]">Keynotes & Workshops</h2>
            <p className="mt-1 text-sm text-slate-600">Curated conference tracks across upcoming events.</p>
            <div className="mt-6 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-slate-50/40">
              {sessions.map((ses) => (
                <div key={ses._id} className="p-4">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span>{ses.isWorkshop ? 'Workshop' : 'Keynote Session'} · {ses.topic}</span>
                    <span className="font-mono tabular-nums">{ses.date} · {ses.startTime}</span>
                  </div>
                  <div className="mt-1 font-display text-sm font-semibold text-slate-900">
                    {ses.title}
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-xs text-slate-600">
                    <Clock className="h-3.5 w-3.5 text-slate-400" />
                    <span>{ses.speakerName} · {ses.location}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities */}
      <section id="capabilities" className="mx-auto max-w-7xl px-6 py-16">
        <h2 className="font-display text-2xl font-bold text-[#0B1933]">Built for Every Expo Stakeholder</h2>
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <Layers className="h-5 w-5 text-violet-700" />
            <h3 className="mt-4 font-display text-base font-semibold text-slate-900">
              Admin & Organizer Console
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Full expo lifecycle CRUD, application approvals, interactive booth assignment, session scheduling, live charts, and CSV reporting.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <Building2 className="h-5 w-5 text-violet-700" />
            <h3 className="mt-4 font-display text-base font-semibold text-slate-900">
              Exhibitor Booth Portal
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Manage company profiles, upload branding assets, apply to expos, select available booths on the floor map, and message organizers.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <CalendarDays className="h-5 w-5 text-violet-700" />
            <h3 className="mt-4 font-display text-base font-semibold text-slate-900">
              Attendee Discovery & Agenda
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Register for expos and workshops with digital ticket codes, bookmark sessions, search exhibitors by products, and request booth meetings.
            </p>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-white py-8">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 text-xs text-slate-500">
          <span>EventSphere Management — Expo & Trade Show Operations System</span>
          <span>Aptech Academic eProject Submission</span>
        </div>
      </footer>
    </div>
  );
}
