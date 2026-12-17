import { Booth } from '../types';
import { Building2, Check, Layers, Lock, Clock } from 'lucide-react';

interface FloorPlanGridProps {
  booths: Booth[];
  selectedBoothId?: string | null;
  onSelectBooth: (booth: Booth) => void;
  mode: 'admin' | 'exhibitor' | 'viewer';
  myExhibitorId?: string | null;
}

export function FloorPlanGrid({
  booths,
  selectedBoothId,
  onSelectBooth,
  mode,
  myExhibitorId,
}: FloorPlanGridProps) {
  if (booths.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
        <Layers className="mx-auto h-8 w-8 text-slate-400" />
        <p className="mt-3 text-sm font-medium text-slate-900">No booths configured for this expo yet</p>
        <p className="mt-1 text-xs text-slate-500">Add booth spaces to initialize the interactive floor plan.</p>
      </div>
    );
  }

  const maxCol = Math.max(4, ...booths.map((b) => b.col || 1));

  const counts = {
    available: booths.filter((b) => b.status === 'available').length,
    reserved: booths.filter((b) => b.status === 'reserved').length,
    booked: booths.filter((b) => b.status === 'booked').length,
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-slate-700">
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-sm bg-emerald-500" />
            <span className="tabular-nums">Available ({counts.available})</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-sm bg-amber-400" />
            <span className="tabular-nums">Reserved ({counts.reserved})</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-sm bg-rose-500" />
            <span className="tabular-nums">Booked ({counts.booked})</span>
          </div>
        </div>
        <div className="text-xs text-slate-500">
          Main Exhibition Concourse · Select a booth to inspect or act
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-slate-100/80 p-5">
        <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-2 text-xs font-medium text-slate-500">
          <span>North Entrance & Registration Concourse</span>
          <span className="tabular-nums">{booths.length} Total Spaces</span>
        </div>

        <div
          className="grid gap-3"
          style={{
            gridTemplateColumns: `repeat(${Math.min(maxCol, 4)}, minmax(0, 1fr))`,
          }}
        >
          {booths.map((booth) => {
            const isSelected = selectedBoothId === booth._id;
            const isMine = Boolean(myExhibitorId && booth.assignedExhibitorId === myExhibitorId);
            const disabledForExhibitor = mode === 'exhibitor' && booth.status !== 'available' && !isMine;

            let toneClasses =
              'border-emerald-300 bg-emerald-50/90 hover:border-emerald-500 text-emerald-950';
            let statusIcon = <Check className="h-3.5 w-3.5 text-emerald-700" />;

            if (booth.status === 'booked') {
              toneClasses = 'border-rose-300 bg-rose-50/90 hover:border-rose-500 text-rose-950';
              statusIcon = <Lock className="h-3.5 w-3.5 text-rose-700" />;
            } else if (booth.status === 'reserved') {
              toneClasses = 'border-amber-300 bg-amber-50/90 hover:border-amber-500 text-amber-950';
              statusIcon = <Clock className="h-3.5 w-3.5 text-amber-700" />;
            }

            return (
              <button
                key={booth._id}
                type="button"
                onClick={() => onSelectBooth(booth)}
                disabled={disabledForExhibitor}
                className={`group relative flex flex-col justify-between rounded-lg border p-3.5 text-left transition-all ${toneClasses} ${
                  isSelected ? 'ring-2 ring-violet-700 ring-offset-2' : ''
                } ${disabledForExhibitor ? 'cursor-not-allowed opacity-75' : 'cursor-pointer'}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-sm font-semibold tabular-nums">{booth.boothNumber}</span>
                  <div className="flex items-center gap-1">
                    {isMine && (
                      <span className="text-[11px] font-semibold text-violet-700">Yours</span>
                    )}
                    {statusIcon}
                  </div>
                </div>

                <div className="mt-2 space-y-0.5">
                  <div className="text-xs font-medium opacity-90">{booth.category} · {booth.size}</div>
                  <div className="font-mono text-xs font-semibold tabular-nums">
                    ${booth.price.toLocaleString()}
                  </div>
                </div>

                <div className="mt-2.5 border-t border-black/10 pt-2 text-[11px] font-medium truncate">
                  {booth.assignedCompanyName ? (
                    <span className="inline-flex items-center gap-1 truncate">
                      <Building2 className="h-3 w-3 shrink-0" />
                      <span className="truncate">{booth.assignedCompanyName}</span>
                    </span>
                  ) : (
                    <span className="opacity-75">Open for booking</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-2 text-xs text-slate-500">
          <span>Freight & Logistics Bay</span>
          <span>Keynote Stage Corridor</span>
        </div>
      </div>
    </div>
  );
}
