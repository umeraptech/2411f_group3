import { CheckCircle2, Clock, XCircle, CircleDashed } from 'lucide-react';

interface StatusTextProps {
  status: string;
}

export function StatusText({ status }: StatusTextProps) {
  const normalized = status.toLowerCase();

  if (['approved', 'published', 'confirmed', 'resolved', 'available', 'ongoing'].includes(normalized)) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 capitalize whitespace-nowrap">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
        <span>{status.replace('_', ' ')}</span>
      </span>
    );
  }

  if (['pending', 'reserved', 'in_progress', 'draft'].includes(normalized)) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 capitalize whitespace-nowrap">
        <Clock className="h-3.5 w-3.5 shrink-0" />
        <span>{status.replace('_', ' ')}</span>
      </span>
    );
  }

  if (['rejected', 'cancelled', 'booked'].includes(normalized)) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-700 capitalize whitespace-nowrap">
        <XCircle className="h-3.5 w-3.5 shrink-0" />
        <span>{status.replace('_', ' ')}</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 capitalize whitespace-nowrap">
      <CircleDashed className="h-3.5 w-3.5 shrink-0" />
      <span>{status.replace('_', ' ')}</span>
    </span>
  );
}
