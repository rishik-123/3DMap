import { useEffect } from 'react';
import { Bus, Clock, ExternalLink, MapPin, Navigation, Train, X } from 'lucide-react';

interface ShuttleRoute {
  id: string;
  line: string;
  station: string;
  exit: string;
  timings: string;
  pickupUrl: string;
  accentClass: string;
}

const SHUTTLE_ROUTES: readonly ShuttleRoute[] = [
  {
    id: 'aqua-line',
    line: 'Metro Line 3 – Aqua Line',
    station: 'Marol Naka',
    exit: 'Gate No. B2',
    timings: '7:30 AM–10:00 AM and 1:00 PM–4:00 PM (after Namaaz).',
    pickupUrl: 'https://maps.app.goo.gl/jcmkFSXHAwiFjy3J9?g_st=aw',
    accentClass: 'border-sky-500/40 bg-sky-500/10 text-sky-300',
  },
  {
    id: 'line-1',
    line: 'Metro Line 1 – Andheri to Ghatkopar',
    station: 'Airport Road',
    exit: 'Airport Road Station.',
    timings: '7:30 AM–10:00 AM and 1:00 PM–4:00 PM (after Namaaz).',
    pickupUrl: 'https://maps.app.goo.gl/7hQGHktqro81Upky5',
    accentClass: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
  },
];

interface ShuttleServiceModalProps {
  open: boolean;
  onClose: () => void;
}

export function ShuttleServiceModal({ open, onClose }: ShuttleServiceModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shuttle-modal-title"
      data-testid="shuttle-modal"
    >
      <div className="w-full max-w-2xl bg-slate-900/95 border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90dvh]">
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-300 shrink-0">
              <Bus className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 id="shuttle-modal-title" className="text-base sm:text-lg font-bold text-white truncate">
                Shuttle Service
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-400">
                Metro station pickup points, gate exits, and shuttle timings
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Shuttle Service"
            data-testid="shuttle-close"
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Routes */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4">
          {SHUTTLE_ROUTES.map((route) => (
            <section
              key={route.id}
              data-testid={`shuttle-card-${route.id}`}
              className="rounded-2xl border border-slate-700/70 bg-slate-800/50 p-4 sm:p-5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${route.accentClass}`}>
                  <Train className="w-3.5 h-3.5" />
                  <span>{route.line}</span>
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs sm:text-sm">
                <div className="rounded-xl bg-slate-900/70 border border-slate-800 px-3 py-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Station</p>
                  <p className="mt-0.5 font-semibold text-white">{route.station}</p>
                </div>
                <div className="rounded-xl bg-slate-900/70 border border-slate-800 px-3 py-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Exit</p>
                  <p className="mt-0.5 font-semibold text-white">{route.exit}</p>
                </div>
              </div>

              <div className="rounded-xl bg-slate-900/70 border border-slate-800 px-3 py-2.5 flex items-start gap-2.5 text-xs sm:text-sm">
                <Clock className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Timings</p>
                  <p className="mt-0.5 text-slate-100">{route.timings}</p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1">
                <a
                  href={route.pickupUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid={`shuttle-link-${route.id}`}
                  className="inline-flex items-center gap-1.5 text-xs text-sky-300 hover:text-sky-200 underline underline-offset-2 break-all"
                >
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  <span>{route.pickupUrl}</span>
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>

                <a
                  href={route.pickupUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid={`shuttle-directions-${route.id}`}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 px-4 py-2 text-xs font-semibold text-white shadow transition-colors shrink-0"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>Get Directions</span>
                </a>
              </div>
            </section>
          ))}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-6 py-3 border-t border-slate-800 bg-slate-900/90 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 transition-colors"
          >
            Back to Map
          </button>
        </div>
      </div>
    </div>
  );
}
