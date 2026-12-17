import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { CalendarDays, Edit2, MapPin, Plus, Search, Trash2, Upload, X } from 'lucide-react';
import { apiRequest, uploadFile } from '../../services/api';
import { Expo, ExpoStatus } from '../../types';
import { useDebounce } from '../../hooks/useDebounce';
import { StatusText } from '../../components/StatusText';
import { ConfirmDialog } from '../../components/ConfirmDialog';

const EMPTY_FORM = {
  title: '',
  description: '',
  theme: '',
  category: 'Technology & AI',
  startDate: '2027-08-10',
  endDate: '2027-08-12',
  location: '',
  venue: '',
  bannerUrl: '/src/assets/images/expo_tech_summit_1797241625885.jpg',
  registrationDeadline: '2027-08-01',
  maxAttendees: 2000,
  status: 'draft' as ExpoStatus,
};

export function AdminExpos() {
  const [searchParams] = useSearchParams();
  const [expos, setExpos] = useState<Expo[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const debouncedSearch = useDebounce(search, 250);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingExpo, setEditingExpo] = useState<Expo | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Expo | null>(null);

  const loadExpos = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        page: String(page),
        limit: '10',
        status: statusFilter,
        ...(debouncedSearch ? { q: debouncedSearch } : {}),
      });
      const res = await apiRequest<{ expos: Expo[]; total: number }>(`/api/expos?${qs.toString()}`);
      setExpos(res.expos);
      setTotal(res.total);
    } catch (err: any) {
      toast.error(err?.message || 'Unable to load expos.');
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, debouncedSearch]);

  useEffect(() => {
    loadExpos();
  }, [loadExpos]);

  const openCreateModal = () => {
    setEditingExpo(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEditModal = (expo: Expo) => {
    setEditingExpo(expo);
    setForm({
      title: expo.title,
      description: expo.description,
      theme: expo.theme,
      category: expo.category,
      startDate: expo.startDate,
      endDate: expo.endDate,
      location: expo.location,
      venue: expo.venue,
      bannerUrl: expo.bannerUrl,
      registrationDeadline: expo.registrationDeadline,
      maxAttendees: expo.maxAttendees,
      status: expo.status,
    });
    setModalOpen(true);
  };

  const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const uploaded = await uploadFile(file);
      setForm((prev) => ({ ...prev, bannerUrl: uploaded.url }));
      toast.success('Banner image uploaded.');
    } catch (err: any) {
      toast.error(err?.message || 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingExpo) {
        await apiRequest(`/api/expos/${editingExpo._id}`, {
          method: 'PUT',
          body: JSON.stringify(form),
        });
        toast.success('Expo updated successfully.');
      } else {
        await apiRequest('/api/expos', {
          method: 'POST',
          body: JSON.stringify(form),
        });
        toast.success('Expo created with floor plan booths.');
      }
      setModalOpen(false);
      await loadExpos();
    } catch (err: any) {
      toast.error(err?.message || 'Unable to save expo.');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (expo: Expo) => {
    const nextStatus: ExpoStatus = expo.status === 'published' ? 'draft' : 'published';
    try {
      await apiRequest(`/api/expos/${expo._id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      toast.success(`Expo ${nextStatus === 'published' ? 'published' : 'moved to draft'}.`);
      await loadExpos();
    } catch (err: any) {
      toast.error(err?.message || 'Unable to update status.');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await apiRequest(`/api/expos/${deleteTarget._id}`, { method: 'DELETE' });
      toast.success('Expo deleted.');
      setDeleteTarget(null);
      await loadExpos();
    } catch (err: any) {
      toast.error(err?.message || 'Unable to delete expo.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0B1933]">Expo Management</h1>
          <p className="mt-1 text-sm text-slate-600">
            Create, edit, publish, and manage trade show events across venues.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-lg bg-violet-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-violet-800 whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          <span>Create Expo Event</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by title, city, venue, or theme..."
            className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm focus:border-violet-600 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
          {['all', 'published', 'draft', 'ongoing', 'completed'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => {
                setStatusFilter(st);
                setPage(1);
              }}
              className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors whitespace-nowrap ${
                statusFilter === st ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Expo Event</th>
                <th className="px-4 py-3.5">Schedule</th>
                <th className="px-4 py-3.5">Location & Venue</th>
                <th className="px-4 py-3.5 text-right">Capacity</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-xs text-slate-500">
                    Loading expos...
                  </td>
                </tr>
              ) : expos.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center">
                    <p className="text-sm font-medium text-slate-900">No expos match your filters</p>
                    <button
                      type="button"
                      onClick={openCreateModal}
                      className="mt-3 rounded-lg bg-violet-700 px-4 py-2 text-xs font-semibold text-white"
                    >
                      Create First Expo
                    </button>
                  </td>
                </tr>
              ) : (
                expos.map((expo) => (
                  <tr key={expo._id} className="hover:bg-slate-50">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <img
                          src={expo.bannerUrl || '/src/assets/images/expo_tech_summit_1797241625885.jpg'}
                          alt={expo.title}
                          referrerPolicy="no-referrer"
                          className="h-11 w-16 shrink-0 rounded-md border border-slate-200 object-cover"
                        />
                        <div>
                          <div className="font-semibold text-slate-900">{expo.title}</div>
                          <div className="text-xs text-slate-500">{expo.category} · {expo.theme}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      <div className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                        <CalendarDays className="h-3.5 w-3.5 text-slate-400" />
                        <span>{expo.startDate} → {expo.endDate}</span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-400 font-mono tabular-nums">
                        Reg deadline: {expo.registrationDeadline}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      <div className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" />
                        <span>{expo.location}</span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-400">{expo.venue}</div>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-700 tabular-nums">
                      <div>{expo.stats?.registeredAttendees || 0} / {expo.maxAttendees}</div>
                      <div className="text-[11px] text-slate-400">
                        {expo.stats?.bookedBooths || 0}/{expo.stats?.totalBooths || 0} booths
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusText status={expo.status} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleTogglePublish(expo)}
                          className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap"
                        >
                          {expo.status === 'published' ? 'Unpublish' : 'Publish'}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(expo)}
                          className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                          title="Edit expo"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(expo)}
                          className="rounded-md border border-slate-200 p-1.5 text-rose-600 hover:bg-rose-50"
                          title="Delete expo"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {total > 10 && (
          <div className="flex items-center justify-between border-t border-slate-200 px-5 py-3 text-xs text-slate-600">
            <span className="tabular-nums">Showing page {page} of {Math.ceil(total / 10)}</span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="rounded-md border border-slate-200 px-3 py-1 disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page * 10 >= total}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-md border border-slate-200 px-3 py-1 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h2 className="font-display text-lg font-bold text-[#0B1933]">
                {editingExpo ? 'Edit Expo Event' : 'Create New Expo Event'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700">Expo Title</label>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">Event Theme</label>
                  <input
                    type="text"
                    required
                    value={form.theme}
                    onChange={(e) => setForm({ ...form, theme: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">Category</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
                  >
                    <option>Technology & AI</option>
                    <option>Clean Energy</option>
                    <option>MedTech & Biotech</option>
                    <option>FinTech & Commerce</option>
                    <option>Industrial Manufacturing</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700">Expo Description</label>
                  <textarea
                    required
                    rows={3}
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">Start Date</label>
                  <input
                    type="date"
                    required
                    value={form.startDate}
                    onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono focus:border-violet-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">End Date</label>
                  <input
                    type="date"
                    required
                    value={form.endDate}
                    onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono focus:border-violet-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">City / Location</label>
                  <input
                    type="text"
                    required
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    placeholder="Chicago, IL"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Venue</label>
                  <input
                    type="text"
                    required
                    value={form.venue}
                    onChange={(e) => setForm({ ...form, venue: e.target.value })}
                    placeholder="McCormick Place South"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">Registration Deadline</label>
                  <input
                    type="date"
                    required
                    value={form.registrationDeadline}
                    onChange={(e) => setForm({ ...form, registrationDeadline: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono focus:border-violet-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Maximum Attendees</label>
                  <input
                    type="number"
                    min={10}
                    required
                    value={form.maxAttendees}
                    onChange={(e) => setForm({ ...form, maxAttendees: Number(e.target.value) })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono focus:border-violet-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">Event Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as ExpoStatus })}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
                  >
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                    <option value="ongoing">Ongoing</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">Event Banner</label>
                  <div className="mt-1 flex items-center gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">
                      <Upload className="h-3.5 w-3.5" />
                      <span>{uploading ? 'Uploading...' : 'Upload Image'}</span>
                      <input type="file" accept="image/*" onChange={handleBannerUpload} className="hidden" />
                    </label>
                    <select
                      value={form.bannerUrl}
                      onChange={(e) => setForm({ ...form, bannerUrl: e.target.value })}
                      className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs"
                    >
                      <option value="/src/assets/images/expo_tech_summit_1797241625885.jpg">Tech Summit Banner</option>
                      <option value="/src/assets/images/expo_green_energy_1797241626940.jpg">Clean Energy Banner</option>
                      <option value="/src/assets/images/expo_healthcare_medtech_1797241627789.jpg">MedTech Banner</option>
                      <option value="/src/assets/images/expo_fintech_global_1797241625855.jpg">FinTech Banner</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-violet-700 px-5 py-2 text-sm font-semibold text-white hover:bg-violet-800 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editingExpo ? 'Save Changes' : 'Create Expo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Expo Event"
        description={`Are you sure you want to delete "${deleteTarget?.title}"? All linked booths, sessions, and registrations for this expo will be removed.`}
        confirmLabel="Delete Expo"
        destructive
        loading={saving}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
