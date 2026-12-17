import React, { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Clock, Edit2, MapPin, Plus, Search, Trash2, User as UserIcon, X } from 'lucide-react';
import { apiRequest } from '../../services/api';
import { Expo, Session } from '../../types';
import { useDebounce } from '../../hooks/useDebounce';
import { ConfirmDialog } from '../../components/ConfirmDialog';

const EMPTY_SESSION = {
  expoId: '',
  title: '',
  description: '',
  speakerName: '',
  speakerRole: '',
  topic: '',
  date: '2027-03-14',
  startTime: '10:00',
  endTime: '11:30',
  location: '',
  isWorkshop: false,
  capacity: 150,
};

export function AdminSchedule() {
  const [expos, setExpos] = useState<Expo[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [expoFilter, setExpoFilter] = useState('');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 250);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingSession, setEditingSession] = useState<Session | null>(null);
  const [form, setForm] = useState(EMPTY_SESSION);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Session | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        ...(expoFilter ? { expoId: expoFilter } : {}),
        ...(debouncedSearch ? { q: debouncedSearch } : {}),
      });
      const [expRes, sesRes] = await Promise.all([
        apiRequest<{ expos: Expo[] }>('/api/expos?limit=50'),
        apiRequest<{ sessions: Session[] }>(`/api/sessions?${qs.toString()}`),
      ]);
      setExpos(expRes.expos);
      setSessions(sesRes.sessions);
    } catch (err: any) {
      toast.error(err?.message || 'Unable to load schedule.');
    } finally {
      setLoading(false);
    }
  }, [expoFilter, debouncedSearch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditingSession(null);
    setForm({ ...EMPTY_SESSION, expoId: expos[0]?._id || '' });
    setModalOpen(true);
  };

  const openEdit = (ses: Session) => {
    setEditingSession(ses);
    setForm({
      expoId: ses.expoId,
      title: ses.title,
      description: ses.description,
      speakerName: ses.speakerName,
      speakerRole: ses.speakerRole || '',
      topic: ses.topic,
      date: ses.date,
      startTime: ses.startTime,
      endTime: ses.endTime,
      location: ses.location,
      isWorkshop: ses.isWorkshop,
      capacity: ses.capacity,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingSession) {
        await apiRequest(`/api/sessions/${editingSession._id}`, {
          method: 'PUT',
          body: JSON.stringify(form),
        });
        toast.success('Session updated and attendees notified.');
      } else {
        await apiRequest('/api/sessions', {
          method: 'POST',
          body: JSON.stringify(form),
        });
        toast.success('Session scheduled.');
      }
      setModalOpen(false);
      await loadData();
    } catch (err: any) {
      toast.error(err?.message || 'Unable to save session.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await apiRequest(`/api/sessions/${deleteTarget._id}`, { method: 'DELETE' });
      toast.success('Session deleted.');
      setDeleteTarget(null);
      await loadData();
    } catch (err: any) {
      toast.error(err?.message || 'Unable to delete session.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0B1933]">Schedule & Workshops</h1>
          <p className="mt-1 text-sm text-slate-600">
            Create keynote sessions, assign speakers, and manage hands-on workshops.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-lg bg-violet-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-violet-800 whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          <span>Add Session</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search session title, speaker, topic, or room..."
            className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm focus:border-violet-600 focus:outline-none"
          />
        </div>
        <select
          value={expoFilter}
          onChange={(e) => setExpoFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
        >
          <option value="">All Expos</option>
          {expos.map((e) => (
            <option key={e._id} value={e._id}>
              {e.title}
            </option>
          ))}
        </select>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Session & Track</th>
                <th className="px-4 py-3.5">Speaker</th>
                <th className="px-4 py-3.5">Date & Time</th>
                <th className="px-4 py-3.5">Room / Stage</th>
                <th className="px-4 py-3.5 text-right">Capacity</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-xs text-slate-500">
                    Loading sessions...
                  </td>
                </tr>
              ) : sessions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-xs text-slate-500">
                    No sessions scheduled.
                  </td>
                </tr>
              ) : (
                sessions.map((ses) => (
                  <tr key={ses._id} className="hover:bg-slate-50">
                    <td className="px-5 py-3.5">
                      <div className="text-[11px] font-medium text-violet-700">
                        {ses.isWorkshop ? 'Workshop' : 'Keynote'} · {ses.topic}
                      </div>
                      <div className="font-semibold text-slate-900">{ses.title}</div>
                      <div className="text-xs text-slate-500">{ses.expoTitle}</div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-700">
                      <div className="inline-flex items-center gap-1.5 font-medium">
                        <UserIcon className="h-3.5 w-3.5 text-slate-400" />
                        <span>{ses.speakerName}</span>
                      </div>
                      {ses.speakerRole && <div className="text-[11px] text-slate-400">{ses.speakerRole}</div>}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-slate-700 tabular-nums">
                      <div>{ses.date}</div>
                      <div className="inline-flex items-center gap-1 text-slate-500">
                        <Clock className="h-3 w-3" />
                        <span>{ses.startTime} — {ses.endTime}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" />
                        <span>{ses.location}</span>
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-700 tabular-nums">
                      {ses.registeredCount || 0} / {ses.capacity}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(ses)}
                          className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(ses)}
                          className="rounded-md border border-slate-200 p-1.5 text-rose-600 hover:bg-rose-50"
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
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="font-display text-lg font-bold text-[#0B1933]">
                {editingSession ? 'Edit Session' : 'Schedule New Session'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700">Expo Event</label>
                <select
                  required
                  value={form.expoId}
                  onChange={(e) => setForm({ ...form, expoId: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  {expos.map((ex) => (
                    <option key={ex._id} value={ex._id}>
                      {ex.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Session Title</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Description</label>
                <textarea
                  rows={2}
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Speaker Name</label>
                  <input
                    type="text"
                    required
                    value={form.speakerName}
                    onChange={(e) => setForm({ ...form, speakerName: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Speaker Role</label>
                  <input
                    type="text"
                    value={form.speakerRole}
                    onChange={(e) => setForm({ ...form, speakerRole: e.target.value })}
                    placeholder="Chief Architect"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Date</label>
                  <input
                    type="date"
                    required
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Start Time</label>
                  <input
                    type="time"
                    required
                    value={form.startTime}
                    onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">End Time</label>
                  <input
                    type="time"
                    required
                    value={form.endTime}
                    onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm"
                  />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Topic</label>
                  <input
                    type="text"
                    required
                    value={form.topic}
                    onChange={(e) => setForm({ ...form, topic: e.target.value })}
                    placeholder="AI Infrastructure"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Location / Room</label>
                  <input
                    type="text"
                    required
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    placeholder="Hall B Stage"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Capacity</label>
                  <input
                    type="number"
                    min={10}
                    required
                    value={form.capacity}
                    onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 pt-1 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={form.isWorkshop}
                  onChange={(e) => setForm({ ...form, isWorkshop: e.target.checked })}
                  className="rounded border-slate-300 text-violet-700"
                />
                <span>Mark as hands-on Workshop (enables attendee seat registration)</span>
              </label>

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-violet-700 px-5 py-2 text-xs font-semibold text-white"
                >
                  {saving ? 'Saving...' : editingSession ? 'Update Session' : 'Create Session'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Session"
        description={`Delete "${deleteTarget?.title}"? Bookmarks and workshop registrations for this session will also be removed.`}
        confirmLabel="Delete Session"
        destructive
        loading={saving}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
