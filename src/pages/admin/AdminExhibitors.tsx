import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Building2, Check, Eye, Search, Trash2, X } from 'lucide-react';
import { apiRequest } from '../../services/api';
import { Application, Booth, Exhibitor } from '../../types';
import { useDebounce } from '../../hooks/useDebounce';
import { StatusText } from '../../components/StatusText';
import { ConfirmDialog } from '../../components/ConfirmDialog';

export function AdminExhibitors() {
  const [tab, setTab] = useState<'applications' | 'directory'>('applications');
  const [applications, setApplications] = useState<Application[]>([]);
  const [exhibitors, setExhibitors] = useState<Exhibitor[]>([]);
  const [availableBooths, setAvailableBooths] = useState<Booth[]>([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 250);
  const [loading, setLoading] = useState(true);

  // Review Modal
  const [reviewTarget, setReviewTarget] = useState<Application | null>(null);
  const [selectedBoothId, setSelectedBoothId] = useState('');
  const [reviewNotes, setReviewNotes] = useState('');
  const [busy, setBusy] = useState(false);

  // Profile View & Delete
  const [viewExhibitor, setViewExhibitor] = useState<Exhibitor | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Exhibitor | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const qsApp = new URLSearchParams({
        status: statusFilter,
        ...(debouncedSearch ? { q: debouncedSearch } : {}),
      });
      const qsExh = new URLSearchParams({
        ...(debouncedSearch ? { q: debouncedSearch } : {}),
      });
      const [appRes, exhRes, boothRes] = await Promise.all([
        apiRequest<{ applications: Application[] }>(`/api/applications?${qsApp.toString()}`),
        apiRequest<{ exhibitors: Exhibitor[] }>(`/api/exhibitors?${qsExh.toString()}`),
        apiRequest<{ booths: Booth[] }>('/api/booths'),
      ]);
      setApplications(appRes.applications);
      setExhibitors(exhRes.exhibitors);
      setAvailableBooths(boothRes.booths);
    } catch (err: any) {
      toast.error(err?.message || 'Unable to load exhibitor data.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, debouncedSearch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openReview = (app: Application) => {
    setReviewTarget(app);
    setSelectedBoothId(app.preferredBoothId || '');
    setReviewNotes(app.reviewNotes || '');
  };

  const handleReviewDecision = async (decision: 'approved' | 'rejected') => {
    if (!reviewTarget) return;
    setBusy(true);
    try {
      await apiRequest(`/api/applications/${reviewTarget._id}/review`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: decision,
          boothId: decision === 'approved' ? selectedBoothId || undefined : undefined,
          reviewNotes,
        }),
      });
      toast.success(`Application ${decision}.`);
      setReviewTarget(null);
      await loadData();
    } catch (err: any) {
      toast.error(err?.message || 'Unable to process review.');
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveExhibitor = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await apiRequest(`/api/exhibitors/${deleteTarget._id}`, { method: 'DELETE' });
      toast.success('Exhibitor removed and booths released.');
      setDeleteTarget(null);
      await loadData();
    } catch (err: any) {
      toast.error(err?.message || 'Unable to remove exhibitor.');
    } finally {
      setBusy(false);
    }
  };

  const expoBoothOptions = reviewTarget
    ? availableBooths.filter(
        (b) =>
          b.expoId === reviewTarget.expoId &&
          (b.status === 'available' || b._id === reviewTarget.preferredBoothId)
      )
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0B1933]">Exhibitor Management</h1>
          <p className="mt-1 text-sm text-slate-600">
            Review exhibitor expo applications, assign pavilion booths, and manage verified company profiles.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setTab('applications')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              tab === 'applications' ? 'bg-[#0B1933] text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Applications ({applications.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('directory')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              tab === 'directory' ? 'bg-[#0B1933] text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Exhibitor Directory ({exhibitors.length})
          </button>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by company, product, or industry..."
            className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm focus:border-violet-600 focus:outline-none"
          />
        </div>
        {tab === 'applications' && (
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            {['all', 'pending', 'approved', 'rejected'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                  statusFilter === st ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        )}
      </div>

      {tab === 'applications' ? (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Company</th>
                  <th className="px-4 py-3.5">Expo Event</th>
                  <th className="px-4 py-3.5">Showcase Focus</th>
                  <th className="px-4 py-3.5">Booth</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-xs text-slate-500">
                      Loading applications...
                    </td>
                  </tr>
                ) : applications.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-xs text-slate-500">
                      No applications match your filters.
                    </td>
                  </tr>
                ) : (
                  applications.map((app) => (
                    <tr key={app._id} className="hover:bg-slate-50">
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-slate-900">{app.companyName}</div>
                        <div className="text-xs text-slate-500">{app.exhibitorIndustry || 'Exhibitor'}</div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-700">
                        <div className="font-medium">{app.expoTitle}</div>
                        <div className="text-slate-400 font-mono tabular-nums">{app.expoDate}</div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600 max-w-xs truncate">
                        {app.productsShowcase}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-slate-700 tabular-nums">
                        {app.assignedBoothNumber || app.preferredBoothNumber || 'Unassigned'}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusText status={app.status} />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => openReview(app)}
                          className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap"
                        >
                          Review & Assign
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Company</th>
                  <th className="px-4 py-3.5">Industry</th>
                  <th className="px-4 py-3.5">Contact</th>
                  <th className="px-4 py-3.5">Assigned Booths</th>
                  <th className="px-4 py-3.5">Verification</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {exhibitors.map((exh) => (
                  <tr key={exh._id} className="hover:bg-slate-50">
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-slate-900">{exh.companyName}</div>
                      <div className="text-xs text-slate-500">{exh.companyAddress}</div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-700">{exh.industryCategory}</td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      <div>{exh.companyEmail}</div>
                      <div className="font-mono text-slate-400">{exh.contactNumber}</div>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-slate-700 tabular-nums">
                      {exh.assignedBooths && exh.assignedBooths.length > 0
                        ? exh.assignedBooths.map((b) => b.boothNumber).join(', ')
                        : 'None'}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusText status={exh.verified ? 'approved' : 'pending'} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setViewExhibitor(exh)}
                          className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                          title="View profile"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(exh)}
                          className="rounded-md border border-slate-200 p-1.5 text-rose-600 hover:bg-rose-50"
                          title="Remove exhibitor"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Review Modal */}
      {reviewTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h2 className="font-display text-lg font-bold text-[#0B1933]">
                Review Application — {reviewTarget.companyName}
              </h2>
              <button
                type="button"
                onClick={() => setReviewTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-sm">
              <div>
                <div className="text-xs font-medium text-slate-500">Target Expo</div>
                <div className="mt-0.5 font-semibold text-slate-900">{reviewTarget.expoTitle}</div>
              </div>
              <div>
                <div className="text-xs font-medium text-slate-500">Products & Showcase</div>
                <div className="mt-0.5 text-slate-700">{reviewTarget.productsShowcase}</div>
                {reviewTarget.notes && (
                  <p className="mt-1 text-xs text-slate-500">Exhibitor note: {reviewTarget.notes}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Assign Booth Space (Optional on Approval)
                </label>
                <select
                  value={selectedBoothId}
                  onChange={(e) => setSelectedBoothId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
                >
                  <option value="">No booth assigned yet</option>
                  {expoBoothOptions.map((b) => (
                    <option key={b._id} value={b._id}>
                      {b.boothNumber} · {b.category} ({b.size}) — ${b.price.toLocaleString()} [{b.status}]
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">Review Notes</label>
                <textarea
                  rows={2}
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  placeholder="Instructions or approval feedback..."
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                disabled={busy}
                onClick={() => handleReviewDecision('rejected')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
              >
                <X className="h-3.5 w-3.5" />
                <span>Reject</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleReviewDecision('approved')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <Check className="h-3.5 w-3.5" />
                <span>Approve & Assign</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Profile Drawer */}
      {viewExhibitor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <Building2 className="h-5 w-5 text-[#0B1933]" />
                <h2 className="font-display text-lg font-bold text-[#0B1933]">
                  {viewExhibitor.companyName}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setViewExhibitor(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-sm">
              <div className="text-xs text-slate-500">
                {viewExhibitor.industryCategory} · {viewExhibitor.companyEmail} · {viewExhibitor.contactNumber}
              </div>
              <p className="text-slate-700">{viewExhibitor.description}</p>
              <div>
                <div className="text-xs font-medium text-slate-500">Products & Services</div>
                <div className="mt-1 text-slate-800">{viewExhibitor.productsServices.join(' · ') || 'None listed'}</div>
              </div>
              <div>
                <div className="text-xs font-medium text-slate-500">Address</div>
                <div className="mt-1 text-slate-800">{viewExhibitor.companyAddress}</div>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remove Exhibitor"
        description={`Removing "${deleteTarget?.companyName}" will release all assigned booths back to available inventory.`}
        confirmLabel="Remove Exhibitor"
        destructive
        loading={busy}
        onConfirm={handleRemoveExhibitor}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
