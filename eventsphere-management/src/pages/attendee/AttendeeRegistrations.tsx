import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Ticket, CalendarDays, MapPin } from 'lucide-react';
import { apiRequest } from '../../services/api';
import { Registration } from '../../types';
import { StatusText } from '../../components/StatusText';
import { ConfirmDialog } from '../../components/ConfirmDialog';

export function AttendeeRegistrations() {
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancelTarget, setCancelTarget] = useState<Registration | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const loadRegistrations = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ registrations: Registration[] }>('/api/registrations/me');
      setRegistrations(res.registrations);
    } catch (err: any) {
      toast.error(err?.message || 'Unable to load your registrations.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRegistrations();
  }, [loadRegistrations]);

  const handleCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await apiRequest(`/api/registrations/${cancelTarget._id}/cancel`, { method: 'PATCH' });
      toast.success('Registration cancelled.');
      setCancelTarget(null);
      await loadRegistrations();
    } catch (err: any) {
      toast.error(err?.message || 'Unable to cancel registration.');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0B1933]">My Registrations & Passes</h1>
          <p className="mt-1 text-sm text-slate-600">
            Digital confirmation passes for upcoming expos and hands-on workshops.
          </p>
        </div>
        <Link
          to="/attendee/discover"
          className="rounded-lg bg-violet-700 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-800"
        >
          Browse More Expos
        </Link>
      </div>

      {loading ? (
        <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white" />
      ) : registrations.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
          <Ticket className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-3 text-sm font-semibold text-slate-900">No registrations yet</p>
          <p className="mt-1 text-xs text-slate-500">
            Explore upcoming expos or workshops to receive your confirmation pass.
          </p>
          <Link
            to="/attendee/discover"
            className="mt-4 inline-block rounded-lg bg-violet-700 px-4 py-2 text-xs font-semibold text-white"
          >
            Discover Expos
          </Link>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Event / Workshop</th>
                  <th className="px-4 py-3.5">Pass Type</th>
                  <th className="px-4 py-3.5">Ticket Code</th>
                  <th className="px-4 py-3.5">Date & Venue</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {registrations.map((reg) => (
                  <tr key={reg._id} className="hover:bg-slate-50">
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-slate-900">
                        {reg.session ? reg.session.title : reg.expo?.title || 'Expo Event'}
                      </div>
                      {reg.session && (
                        <div className="text-xs text-slate-500">{reg.expo?.title}</div>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium text-slate-700 capitalize">
                      {reg.registrationType}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs font-semibold text-violet-700 tabular-nums">
                      {reg.ticketCode}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      <div className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                        <CalendarDays className="h-3.5 w-3.5 text-slate-400" />
                        <span>{reg.session ? `${reg.session.date} · ${reg.session.startTime}` : reg.expo?.startDate}</span>
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-400">
                        <MapPin className="h-3 w-3" />
                        <span>{reg.session ? reg.session.location : reg.expo?.location}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusText status={reg.status} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {reg.status === 'confirmed' ? (
                        <button
                          type="button"
                          onClick={() => setCancelTarget(reg)}
                          className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50"
                        >
                          Cancel Pass
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">Cancelled</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel Registration"
        description={`Are you sure you want to cancel ticket ${cancelTarget?.ticketCode}? Your seat will be released back to event capacity.`}
        confirmLabel="Cancel Registration"
        destructive
        loading={cancelling}
        onConfirm={handleCancel}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}
