import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { apiRequest } from '../../services/api';
import { Booth, Exhibitor, Expo } from '../../types';
import { FloorPlanGrid } from '../../components/FloorPlanGrid';
import { StatusText } from '../../components/StatusText';
import { useAuth } from '../../context/AuthContext';

export function ExhibitorBooths() {
  const { exhibitorProfile, refreshProfile, refreshNotifications } = useAuth();
  const [expos, setExpos] = useState<Expo[]>([]);
  const [selectedExpoId, setSelectedExpoId] = useState('');
  const [booths, setBooths] = useState<Booth[]>([]);
  const [myBooths, setMyBooths] = useState<Booth[]>([]);
  const [selectedBooth, setSelectedBooth] = useState<Booth | null>(null);
  const [booking, setBooking] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadInitial = useCallback(async () => {
    try {
      const [expRes, meRes] = await Promise.all([
        apiRequest<{ expos: Expo[] }>('/api/expos?limit=50'),
        apiRequest<{ profile: Exhibitor; assignedBooths: Booth[] }>('/api/exhibitors/me'),
      ]);
      setExpos(expRes.expos);
      setMyBooths(meRes.assignedBooths);
      if (expRes.expos.length > 0 && !selectedExpoId) {
        setSelectedExpoId(expRes.expos[0]._id);
      }
    } catch (err: any) {
      toast.error(err?.message || 'Unable to load exhibitor booths.');
    }
  }, [selectedExpoId]);

  const loadBooths = useCallback(async () => {
    if (!selectedExpoId) return;
    setLoading(true);
    try {
      const res = await apiRequest<{ booths: Booth[] }>(`/api/booths?expoId=${selectedExpoId}`);
      setBooths(res.booths);
    } catch (err: any) {
      toast.error(err?.message || 'Unable to load floor plan.');
    } finally {
      setLoading(false);
    }
  }, [selectedExpoId]);

  useEffect(() => {
    loadInitial();
  }, [loadInitial]);

  useEffect(() => {
    loadBooths();
  }, [loadBooths]);

  const handleBookBooth = async () => {
    if (!selectedBooth) return;
    setBooking(true);
    try {
      await apiRequest(`/api/booths/${selectedBooth._id}/book`, { method: 'POST' });
      toast.success(`Booth ${selectedBooth.boothNumber} reserved/booked for your company.`);
      setSelectedBooth(null);
      await Promise.all([loadBooths(), loadInitial(), refreshProfile(), refreshNotifications()]);
    } catch (err: any) {
      toast.error(err?.message || 'Unable to book booth.');
    } finally {
      setBooking(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0B1933]">Interactive Booth Selection</h1>
          <p className="mt-1 text-sm text-slate-600">
            Select an available green booth on the floor plan to book or reserve your exhibition space.
          </p>
        </div>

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
      </div>

      {/* Assigned Booths Summary */}
      {myBooths.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="font-display text-sm font-semibold text-slate-900">Your Assigned & Reserved Booths</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {myBooths.map((b) => (
              <div key={b._id} className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
                <div>
                  <div className="font-mono text-sm font-bold text-[#0B1933] tabular-nums">
                    Booth {b.boothNumber}
                  </div>
                  <div className="text-xs text-slate-500">
                    {b.category} · {b.size}
                  </div>
                </div>
                <StatusText status={b.status} />
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          {loading ? (
            <div className="h-96 animate-pulse rounded-xl border border-slate-200 bg-white" />
          ) : (
            <FloorPlanGrid
              booths={booths}
              selectedBoothId={selectedBooth?._id}
              onSelectBooth={setSelectedBooth}
              mode="exhibitor"
              myExhibitorId={exhibitorProfile?._id}
            />
          )}
        </div>

        <div className="lg:col-span-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            {selectedBooth ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <div className="font-mono text-lg font-bold text-[#0B1933] tabular-nums">
                      Booth {selectedBooth.boothNumber}
                    </div>
                    <div className="text-xs text-slate-500">{selectedBooth.size}</div>
                  </div>
                  <StatusText status={selectedBooth.status} />
                </div>

                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Category</span>
                    <span className="font-medium text-slate-900">{selectedBooth.category}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Package Price</span>
                    <span className="font-mono font-semibold text-[#0B1933] tabular-nums">
                      ${selectedBooth.price.toLocaleString()}
                    </span>
                  </div>
                  {selectedBooth.assignedCompanyName && (
                    <div className="flex justify-between">
                      <span className="text-slate-500">Assigned To</span>
                      <span className="font-medium text-slate-900">{selectedBooth.assignedCompanyName}</span>
                    </div>
                  )}
                </div>

                {selectedBooth.status === 'available' ? (
                  <button
                    type="button"
                    disabled={booking}
                    onClick={handleBookBooth}
                    className="w-full rounded-lg bg-violet-700 py-2.5 text-xs font-semibold text-white hover:bg-violet-800 disabled:opacity-50"
                  >
                    {booking ? 'Reserving Booth...' : `Request / Book Booth ${selectedBooth.boothNumber}`}
                  </button>
                ) : (
                  <p className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
                    This booth is currently {selectedBooth.status} and cannot be double-booked.
                  </p>
                )}
              </div>
            ) : (
              <div className="py-10 text-center">
                <p className="text-sm font-medium text-slate-900">Select an available booth</p>
                <p className="mt-1 text-xs text-slate-500">
                  Click any green booth on the floor map to inspect package specifications and reserve your space.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
