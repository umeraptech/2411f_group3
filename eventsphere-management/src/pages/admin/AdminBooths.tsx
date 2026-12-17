import React, { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Plus, X } from 'lucide-react';
import { apiRequest } from '../../services/api';
import { Booth, BoothStatus, Exhibitor, Expo } from '../../types';
import { FloorPlanGrid } from '../../components/FloorPlanGrid';
import { StatusText } from '../../components/StatusText';

export function AdminBooths() {
  const [expos, setExpos] = useState<Expo[]>([]);
  const [selectedExpoId, setSelectedExpoId] = useState('');
  const [booths, setBooths] = useState<Booth[]>([]);
  const [exhibitors, setExhibitors] = useState<Exhibitor[]>([]);
  const [selectedBooth, setSelectedBooth] = useState<Booth | null>(null);
  const [loading, setLoading] = useState(true);

  // Assignment form state
  const [assignStatus, setAssignStatus] = useState<BoothStatus>('available');
  const [assignExhibitorId, setAssignExhibitorId] = useState('');
  const [assignPrice, setAssignPrice] = useState(1800);
  const [saving, setSaving] = useState(false);

  // Add Booth modal
  const [addOpen, setAddOpen] = useState(false);
  const [newBooth, setNewBooth] = useState({
    boothNumber: '',
    size: '3x3m Standard',
    category: 'Standard',
    price: 1950,
    row: 4,
    col: 1,
  });

  const loadExposAndExhibitors = useCallback(async () => {
    try {
      const [expRes, exhRes] = await Promise.all([
        apiRequest<{ expos: Expo[] }>('/api/expos?limit=50'),
        apiRequest<{ exhibitors: Exhibitor[] }>('/api/exhibitors'),
      ]);
      setExpos(expRes.expos);
      setExhibitors(exhRes.exhibitors);
      if (expRes.expos.length > 0 && !selectedExpoId) {
        setSelectedExpoId(expRes.expos[0]._id);
      }
    } catch (err: any) {
      toast.error(err?.message || 'Unable to load expos.');
    }
  }, [selectedExpoId]);

  const loadBooths = useCallback(async () => {
    if (!selectedExpoId) return;
    setLoading(true);
    try {
      const res = await apiRequest<{ booths: Booth[] }>(`/api/booths?expoId=${selectedExpoId}`);
      setBooths(res.booths);
    } catch (err: any) {
      toast.error(err?.message || 'Unable to load booths.');
    } finally {
      setLoading(false);
    }
  }, [selectedExpoId]);

  useEffect(() => {
    loadExposAndExhibitors();
  }, [loadExposAndExhibitors]);

  useEffect(() => {
    loadBooths();
  }, [loadBooths]);

  const handleSelectBooth = (booth: Booth) => {
    setSelectedBooth(booth);
    setAssignStatus(booth.status);
    setAssignExhibitorId(booth.assignedExhibitorId || '');
    setAssignPrice(booth.price);
  };

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBooth) return;
    setSaving(true);
    try {
      await apiRequest(`/api/booths/${selectedBooth._id}/assign`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: assignStatus,
          exhibitorId: assignStatus === 'available' ? null : assignExhibitorId || null,
          price: assignPrice,
        }),
      });
      toast.success(`Booth ${selectedBooth.boothNumber} updated.`);
      setSelectedBooth(null);
      await loadBooths();
    } catch (err: any) {
      toast.error(err?.message || 'Unable to update booth.');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateBooth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExpoId) return;
    setSaving(true);
    try {
      await apiRequest('/api/booths', {
        method: 'POST',
        body: JSON.stringify({
          expoId: selectedExpoId,
          ...newBooth,
        }),
      });
      toast.success(`Booth ${newBooth.boothNumber.toUpperCase()} added.`);
      setAddOpen(false);
      setNewBooth({ boothNumber: '', size: '3x3m Standard', category: 'Standard', price: 1950, row: 4, col: 1 });
      await loadBooths();
    } catch (err: any) {
      toast.error(err?.message || 'Unable to add booth.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0B1933]">Booth Floor Plan Management</h1>
          <p className="mt-1 text-sm text-slate-600">
            Inspect floor availability, assign exhibitor spaces, and prevent duplicate bookings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedExpoId}
            onChange={(e) => {
              setSelectedExpoId(e.target.value);
              setSelectedBooth(null);
            }}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-800 focus:border-violet-600 focus:outline-none"
          >
            {expos.map((ex) => (
              <option key={ex._id} value={ex._id}>
                {ex.title}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-violet-700 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-800 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>Add Booth</span>
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          {loading ? (
            <div className="h-96 animate-pulse rounded-xl border border-slate-200 bg-white" />
          ) : (
            <FloorPlanGrid
              booths={booths}
              selectedBoothId={selectedBooth?._id}
              onSelectBooth={handleSelectBooth}
              mode="admin"
            />
          )}
        </div>

        <div className="lg:col-span-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            {selectedBooth ? (
              <form onSubmit={handleAssignSubmit} className="space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <div className="font-mono text-lg font-bold text-[#0B1933] tabular-nums">
                      Booth {selectedBooth.boothNumber}
                    </div>
                    <div className="text-xs text-slate-500">
                      {selectedBooth.category} · {selectedBooth.size}
                    </div>
                  </div>
                  <StatusText status={selectedBooth.status} />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">Booth Status</label>
                  <select
                    value={assignStatus}
                    onChange={(e) => setAssignStatus(e.target.value as BoothStatus)}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
                  >
                    <option value="available">Available (Green)</option>
                    <option value="reserved">Reserved (Yellow)</option>
                    <option value="booked">Booked (Red)</option>
                  </select>
                </div>

                {assignStatus !== 'available' && (
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Assigned Exhibitor</label>
                    <select
                      required
                      value={assignExhibitorId}
                      onChange={(e) => setAssignExhibitorId(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
                    >
                      <option value="">Select exhibitor company...</option>
                      {exhibitors.map((exh) => (
                        <option key={exh._id} value={exh._id}>
                          {exh.companyName} ({exh.industryCategory})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-slate-700">Booth Rate ($ USD)</label>
                  <input
                    type="number"
                    min={0}
                    value={assignPrice}
                    onChange={(e) => setAssignPrice(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm focus:border-violet-600 focus:outline-none"
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setSelectedBooth(null)}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700"
                  >
                    Clear
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex-1 rounded-lg bg-[#0B1933] py-2 text-xs font-semibold text-white hover:bg-[#162C56] disabled:opacity-50"
                  >
                    {saving ? 'Updating...' : 'Save Booth Assignment'}
                  </button>
                </div>
              </form>
            ) : (
              <div className="py-10 text-center">
                <p className="text-sm font-medium text-slate-900">Select any booth on the floor plan</p>
                <p className="mt-1 text-xs text-slate-500">
                  Assign exhibitors, adjust pricing, or release reserved spaces back to available inventory.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Add Booth Modal */}
      {addOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="font-display text-lg font-bold text-[#0B1933]">Add Floor Plan Booth</h2>
              <button type="button" onClick={() => setAddOpen(false)} className="p-1 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreateBooth} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700">Booth Number</label>
                <input
                  type="text"
                  required
                  value={newBooth.boothNumber}
                  onChange={(e) => setNewBooth({ ...newBooth, boothNumber: e.target.value })}
                  placeholder="A-501"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Size</label>
                  <select
                    value={newBooth.size}
                    onChange={(e) => setNewBooth({ ...newBooth, size: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    <option>3x3m Standard</option>
                    <option>6x3m Corner</option>
                    <option>6x6m Island</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Category</label>
                  <select
                    value={newBooth.category}
                    onChange={(e) => setNewBooth({ ...newBooth, category: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    <option>Standard</option>
                    <option>Premium</option>
                    <option>Enterprise</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Price ($ USD)</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={newBooth.price}
                  onChange={(e) => setNewBooth({ ...newBooth, price: Number(e.target.value) })}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setAddOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-violet-700 px-4 py-2 text-xs font-semibold text-white"
                >
                  {saving ? 'Adding...' : 'Create Booth'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
