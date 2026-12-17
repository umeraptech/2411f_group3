import { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { Download } from 'lucide-react';
import toast from 'react-hot-toast';
import { apiRequest, downloadCsvReport } from '../../services/api';

interface AnalyticsPayload {
  kpis: {
    totalRegistrations: number;
    totalExhibitors: number;
    totalAttendees: number;
    totalBooths: number;
    bookedBooths: number;
    reservedBooths: number;
    availableBooths: number;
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
  popularSessions: {
    _id: string;
    title: string;
    speakerName: string;
    isWorkshop: boolean;
    registrations: number;
    bookmarks: number;
    engagement: number;
  }[];
}

export function AdminAnalytics() {
  const [data, setData] = useState<AnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await apiRequest<AnalyticsPayload>('/api/analytics/overview');
        if (active) setData(res);
      } catch (err: any) {
        toast.error(err?.message || 'Unable to load analytics.');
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
      toast.success('Expo analytics CSV report downloaded.');
    } catch (err: any) {
      toast.error(err?.message || 'Export failed.');
    }
  };

  if (loading) {
    return <div className="h-96 animate-pulse rounded-xl border border-slate-200 bg-white" />;
  }
  if (!data) return null;

  const boothPieData = [
    { name: 'Booked', value: data.kpis.bookedBooths, color: '#e11d48' },
    { name: 'Reserved', value: data.kpis.reservedBooths, color: '#d97706' },
    { name: 'Available', value: data.kpis.availableBooths, color: '#16a34a' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0B1933]">Analytics & Reports</h1>
          <p className="mt-1 text-sm text-slate-600">
            Booth occupancy rates, session popularity, exhibitor conversion, and CSV export.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExport}
          className="inline-flex items-center gap-2 rounded-lg bg-[#0B1933] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#162C56] whitespace-nowrap"
        >
          <Download className="h-4 w-4" />
          <span>Export CSV Report</span>
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Confirmed Registrations</div>
          <div className="mt-2 font-mono text-2xl font-semibold text-[#0B1933] tabular-nums">
            {data.kpis.totalRegistrations}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Booth Occupancy Rate</div>
          <div className="mt-2 font-mono text-2xl font-semibold text-violet-700 tabular-nums">
            {data.kpis.boothOccupancyPct}%
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Active Exhibitors</div>
          <div className="mt-2 font-mono text-2xl font-semibold text-[#0B1933] tabular-nums">
            {data.kpis.totalExhibitors}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Available Booth Inventory</div>
          <div className="mt-2 font-mono text-2xl font-semibold text-emerald-700 tabular-nums">
            {data.kpis.availableBooths} / {data.kpis.totalBooths}
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5">
          <h2 className="font-display text-base font-semibold text-slate-900">Booth Inventory Allocation</h2>
          <p className="text-xs text-slate-500">Current distribution across all active expos</p>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={boothPieData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={3}
                >
                  {boothPieData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-7">
          <h2 className="font-display text-base font-semibold text-slate-900">Expo Occupancy & Applications</h2>
          <p className="text-xs text-slate-500">Comparison of occupancy percentage and exhibitor applications</p>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.expoPerformance}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="occupancyPct" name="Occupancy %" fill="#6d28d9" radius={[4, 4, 0, 0]} />
                <Bar dataKey="applications" name="Applications" fill="#0b1933" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Popular Sessions Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="font-display text-base font-semibold text-slate-900">Popular Sessions & Workshops</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
              <tr>
                <th className="px-5 py-3">Session Title</th>
                <th className="px-4 py-3">Speaker</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3 text-right">Bookmarks</th>
                <th className="px-5 py-3 text-right">Registrations</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.popularSessions.map((s) => (
                <tr key={s._id} className="hover:bg-slate-50">
                  <td className="px-5 py-3 font-medium text-slate-900">{s.title}</td>
                  <td className="px-4 py-3 text-xs text-slate-600">{s.speakerName}</td>
                  <td className="px-4 py-3 text-xs text-slate-600">{s.isWorkshop ? 'Workshop' : 'Keynote'}</td>
                  <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">{s.bookmarks}</td>
                  <td className="px-5 py-3 text-right font-mono text-xs tabular-nums">{s.registrations}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
