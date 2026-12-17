import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { ArrowRight, CalendarDays, Download } from 'lucide-react';
import toast from 'react-hot-toast';
import { apiRequest, downloadCsvReport } from '../../services/api';
import { Expo } from '../../types';
import { StatusText } from '../../components/StatusText';

interface OverviewData {
  kpis: {
    totalExpos: number;
    totalExhibitors: number;
    totalAttendees: number;
    totalBooths: number;
    bookedBooths: number;
    reservedBooths: number;
    availableBooths: number;
    pendingApplications: number;
    upcomingEvents: number;
    totalRegistrations: number;
    boothOccupancyPct: number;
  };
  expoPerformance: {
    expoId: string;
    name: string;
    fullName: string;
    registrations: number;
    bookedBooths: number;
    totalBooths: number;
    applications: number;
    occupancyPct: number;
  }[];
  registrationTrends: {
    label: string;
    attendees: number;
    exhibitors: number;
  }[];
  recentRegistrations: {
    _id: string;
    ticketCode: string;
    registrationType: string;
    status: string;
    userName: string;
    userEmail: string;
    expoTitle: string;
    createdAt: string;
  }[];
  upcomingExpos: Expo[];
  recentActivities: {
    id: string;
    summary: string;
    category: string;
    timestamp: string;
  }[];
}

export function AdminOverview() {
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await apiRequest<OverviewData>('/api/analytics/overview');
        if (active) setData(res);
      } catch (err: any) {
        toast.error(err?.message || 'Unable to load overview analytics.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleExport = async () => {
    try {
      await downloadCsvReport();
      toast.success('CSV report downloaded.');
    } catch (err: any) {
      toast.error(err?.message || 'Export failed.');
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-xl border border-slate-200 bg-white" />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="h-80 animate-pulse rounded-xl border border-slate-200 bg-white" />
          <div className="h-80 animate-pulse rounded-xl border border-slate-200 bg-white" />
        </div>
      </div>
    );
  }

  if (!data) return null;

  const kpiCards = [
    { label: 'Total Expos', value: data.kpis.totalExpos, sub: `${data.kpis.upcomingEvents} upcoming` },
    { label: 'Total Exhibitors', value: data.kpis.totalExhibitors, sub: 'Registered companies' },
    { label: 'Total Attendees', value: data.kpis.totalAttendees, sub: `${data.kpis.totalRegistrations} active passes` },
    { label: 'Total Booths', value: data.kpis.totalBooths, sub: `${data.kpis.boothOccupancyPct}% allocated` },
    { label: 'Pending Applications', value: data.kpis.pendingApplications, sub: 'Awaiting review' },
    { label: 'Upcoming Events', value: data.kpis.upcomingEvents, sub: 'Published / Ongoing' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0B1933]">Operations Overview</h1>
          <p className="mt-1 text-sm text-slate-600">
            Real-time metrics across expos, exhibitor applications, booth occupancy, and attendee passes.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </button>
          <Link
            to="/admin/expos"
            className="inline-flex items-center gap-2 rounded-lg bg-violet-700 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-800 whitespace-nowrap"
          >
            <span>Manage Expos</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* 6 KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {kpiCards.map((card) => (
          <div key={card.label} className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="text-xs font-medium text-slate-500">{card.label}</div>
            <div className="mt-2 font-mono text-2xl font-semibold text-[#0B1933] tabular-nums">
              {card.value}
            </div>
            <div className="mt-1 text-[11px] text-slate-500">{card.sub}</div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Registration & Application Activity
              </h2>
              <p className="text-xs text-slate-500">Attendee passes vs. exhibitor applications by date</p>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.registrationTrends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="attendees"
                  name="Attendee Passes"
                  stroke="#6d28d9"
                  fill="#ede9fe"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="exhibitors"
                  name="Exhibitor Apps"
                  stroke="#0b1933"
                  fill="#e2e8f0"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Expo Performance Breakdown
              </h2>
              <p className="text-xs text-slate-500">Confirmed attendee registrations and booked booths</p>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.expoPerformance}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip />
                <Bar dataKey="registrations" name="Registrations" fill="#6d28d9" radius={[4, 4, 0, 0]} />
                <Bar dataKey="bookedBooths" name="Booked Booths" fill="#0b1933" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Tables & Feeds */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Recent Registrations */}
        <div className="rounded-xl border border-slate-200 bg-white lg:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <h2 className="font-display text-base font-semibold text-slate-900">Recent Registrations</h2>
            <span className="font-mono text-xs text-slate-500 tabular-nums">
              {data.recentRegistrations.length} shown
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-5 py-3">Delegate</th>
                  <th className="px-4 py-3">Expo</th>
                  <th className="px-4 py-3">Ticket Code</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.recentRegistrations.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-5 py-8 text-center text-xs text-slate-500">
                      No registrations recorded yet.
                    </td>
                  </tr>
                ) : (
                  data.recentRegistrations.map((r) => (
                    <tr key={r._id} className="hover:bg-slate-50">
                      <td className="px-5 py-3">
                        <div className="font-medium text-slate-900">{r.userName}</div>
                        <div className="text-xs text-slate-500 capitalize">{r.registrationType}</div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700">{r.expoTitle}</td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-600 tabular-nums">
                        {r.ticketCode}
                      </td>
                      <td className="px-4 py-3">
                        <StatusText status={r.status} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Upcoming Events + Activity */}
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-xl border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 className="font-display text-base font-semibold text-slate-900">Upcoming Events</h2>
              <Link to="/admin/expos" className="text-xs font-medium text-violet-700 hover:text-violet-800">
                View all
              </Link>
            </div>
            <div className="divide-y divide-slate-100">
              {data.upcomingExpos.map((e) => (
                <div key={e._id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-slate-900">{e.title}</div>
                    <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                      <CalendarDays className="h-3.5 w-3.5 shrink-0" />
                      <span className="font-mono tabular-nums">{e.startDate}</span>
                      <span>·</span>
                      <span className="truncate">{e.location}</span>
                    </div>
                  </div>
                  <StatusText status={e.status} />
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white">
            <div className="border-b border-slate-200 px-5 py-4">
              <h2 className="font-display text-base font-semibold text-slate-900">Recent Activities</h2>
            </div>
            <div className="divide-y divide-slate-100">
              {data.recentActivities.map((act) => (
                <div key={act.id} className="px-5 py-3">
                  <div className="text-xs font-medium text-slate-900">{act.summary}</div>
                  <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-500">
                    <span>{act.category}</span>
                    <span>·</span>
                    <span className="font-mono tabular-nums">{act.timestamp.slice(0, 10)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
