import { useEffect, useMemo, useState } from 'react';
import { Footprints, MapPin, Navigation, Route as RouteIcon, Utensils, X } from 'lucide-react';
import { BUILDINGS } from '../../data/buildings';
import type { OsmWorldData } from '../../utils/osmLoader';
import { findNearestNodeId, findShortestRoute } from '../../utils/routing';
import type { RouteResult } from '../../types/map';

interface NiyaazTarget {
  id: string;
  label: string;
  subtitle: string;
  color: string;
  badgeBg: string;
  position: [number, number];
  route: RouteResult | null;
}

interface NiyaazDirectionsModalProps {
  open: boolean;
  osmWorld: OsmWorldData | null;
  masjidId: string;
  onClose: () => void;
  onShowOn3DMap: (destId: string) => void;
}

const NIYAAZ_DEFS = [
  {
    id: 'BADRI_Burj_Burhan',
    label: 'Burj Burhan',
    subtitle: 'Badri Mohalla · Ladies Mawaid / Gents Mawaid',
    color: '#34d399',
    badgeBg: 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300',
  },
  {
    id: 'SAIFEE_Al_Taheri',
    label: 'Taheri Building',
    subtitle: 'Saifee Mohalla · Al Taheri / Saifee Building',
    color: '#38bdf8',
    badgeBg: 'bg-sky-500/15 border-sky-500/40 text-sky-300',
  },
] as const;

export function NiyaazDirectionsModal({
  open,
  osmWorld,
  masjidId,
  onClose,
  onShowOn3DMap,
}: NiyaazDirectionsModalProps) {
  const [selectedDestId, setSelectedDestId] = useState<string>('BADRI_Burj_Burhan');

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const masjidPos = useMemo<[number, number]>(() => {
    const lm = osmWorld?.landmarks.find((l) => l.id === masjidId || /saifee masjid/i.test(l.name));
    return lm ? [lm.position[0], lm.position[2]] : [0, 0];
  }, [osmWorld, masjidId]);

  const targets = useMemo<NiyaazTarget[]>(() => {
    const startNodeId = findNearestNodeId(masjidPos[0], masjidPos[1]);
    return NIYAAZ_DEFS.map((def) => {
      const bld = BUILDINGS.find((b) => b.id === def.id);
      const pos: [number, number] = bld ? [bld.position[0], bld.position[2]] : [0, 0];
      const endNodeId = findNearestNodeId(pos[0], pos[1]);
      const route = findShortestRoute(startNodeId, endNodeId);
      return {
        ...def,
        position: pos,
        route,
      };
    });
  }, [masjidPos]);

  // SVG viewport bounds covering Saifee Masjid -> Burj Burhan & Taheri Building
  const bounds = useMemo(() => {
    const pts: [number, number][] = [masjidPos, ...targets.map((t) => t.position)];
    for (const t of targets) {
      if (t.route) pts.push(...t.route.points);
    }
    const xs = pts.map((p) => p[0]);
    const zs = pts.map((p) => p[1]);
    const minX = Math.min(...xs) - 35;
    const maxX = Math.max(...xs) + 35;
    const minZ = Math.min(...zs) - 35;
    const maxZ = Math.max(...zs) + 35;
    return { minX, maxX, minZ, maxZ, w: maxX - minX, h: maxZ - minZ };
  }, [masjidPos, targets]);

  const mapRoadLines = useMemo(() => {
    if (!osmWorld) return [];
    const nodeMap = new Map(osmWorld.roadNodes.map((n) => [n.id, n.position]));
    const lines: { x1: number; y1: number; x2: number; y2: number }[] = [];
    for (const edge of osmWorld.roadEdges) {
      const a = nodeMap.get(edge.from);
      const b = nodeMap.get(edge.to);
      if (!a || !b) continue;
      if (
        (a[0] < bounds.minX - 40 && b[0] < bounds.minX - 40) ||
        (a[0] > bounds.maxX + 40 && b[0] > bounds.maxX + 40) ||
        (a[1] < bounds.minZ - 40 && b[1] < bounds.minZ - 40) ||
        (a[1] > bounds.maxZ + 40 && b[1] > bounds.maxZ + 40)
      ) {
        continue;
      }
      lines.push({ x1: a[0], y1: a[1], x2: b[0], y2: b[1] });
    }
    return lines;
  }, [osmWorld, bounds]);

  if (!open) return null;

  const activeTarget = targets.find((t) => t.id === selectedDestId) ?? targets[0];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="niyaaz-modal-title"
      data-testid="niyaaz-modal"
    >
      <div className="w-full max-w-3xl bg-slate-900/95 border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92dvh]">
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-300 shrink-0">
              <Utensils className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 id="niyaaz-modal-title" className="text-base sm:text-lg font-bold text-white truncate">
                Directions to Niyaaz Buildings
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-400">
                Walking routes from Saifee Masjid to Burj Burhan &amp; Taheri Building
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Niyaaz Directions"
            data-testid="niyaaz-close"
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-6 overflow-y-auto space-y-4">
          {/* Interactive Map showing Saifee Masjid + Both Destinations */}
          <div className="rounded-2xl border border-slate-700/70 bg-slate-950 overflow-hidden">
            <svg
              viewBox={`${bounds.minX} ${bounds.minZ} ${bounds.w} ${bounds.h}`}
              className="w-full h-56 sm:h-64 block"
              role="img"
              aria-label="Walking route map from Saifee Masjid to Burj Burhan and Taheri Building"
              data-testid="niyaaz-route-map"
            >
              {/* Road Network */}
              {mapRoadLines.map((l, i) => (
                <line
                  key={i}
                  x1={l.x1}
                  y1={l.y1}
                  x2={l.x2}
                  y2={l.y2}
                  stroke="#334155"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
              ))}

              {/* Route Polylines */}
              {targets.map((t) => {
                if (!t.route || t.route.points.length < 2) return null;
                const isSelected = t.id === activeTarget.id;
                return (
                  <polyline
                    key={t.id}
                    points={t.route.points.map((p) => `${p[0]},${p[1]}`).join(' ')}
                    fill="none"
                    stroke={t.color}
                    strokeWidth={isSelected ? '5.5' : '3.5'}
                    strokeOpacity={isSelected ? '0.95' : '0.45'}
                    strokeDasharray={isSelected ? undefined : '6 4'}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                );
              })}

              {/* Saifee Masjid Origin Marker */}
              <g transform={`translate(${masjidPos[0]}, ${masjidPos[1]})`}>
                <circle r="7" fill="#fbbf24" stroke="#0f172a" strokeWidth="2" />
                <text
                  x="0"
                  y="-11"
                  textAnchor="middle"
                  fill="#fde68a"
                  fontSize="10"
                  fontWeight="700"
                >
                  Saifee Masjid
                </text>
              </g>

              {/* Burj Burhan & Taheri Building Markers */}
              {targets.map((t) => (
                <g
                  key={t.id}
                  transform={`translate(${t.position[0]}, ${t.position[1]})`}
                  onClick={() => setSelectedDestId(t.id)}
                  style={{ cursor: 'pointer' }}
                >
                  <circle
                    r={t.id === activeTarget.id ? 7.5 : 6}
                    fill={t.color}
                    stroke="#0f172a"
                    strokeWidth="2"
                  />
                  <text
                    x="0"
                    y="16"
                    textAnchor="middle"
                    fill="#f8fafc"
                    fontSize="10"
                    fontWeight="700"
                  >
                    {t.label}
                  </text>
                </g>
              ))}
            </svg>
          </div>

          {/* Destination Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {targets.map((t) => {
              const isSelected = t.id === activeTarget.id;
              const dist = t.route?.totalDistanceMeters ?? 0;
              const mins = Math.max(1, Math.round(dist / 78));
              return (
                <div
                  key={t.id}
                  onClick={() => setSelectedDestId(t.id)}
                  data-testid={`niyaaz-card-${t.id}`}
                  className={`cursor-pointer rounded-xl border p-3.5 transition-colors space-y-2 ${
                    isSelected
                      ? 'border-sky-500/70 bg-slate-800/80'
                      : 'border-slate-700/70 bg-slate-800/40 hover:bg-slate-800/60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${t.badgeBg}`}>
                        <MapPin className="w-3 h-3" />
                        <span>{t.label}</span>
                      </span>
                      <p className="mt-1 text-xs text-slate-300">{t.subtitle}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-bold text-white">~{Math.round(dist)} m</p>
                      <p className="text-[11px] text-slate-400">~{mins} min walk</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onShowOn3DMap(t.id);
                    }}
                    data-testid={`niyaaz-3d-${t.id}`}
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 px-3 py-2 text-xs font-semibold text-white transition-colors"
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    <span>Show Route on 3D Map</span>
                  </button>
                </div>
              );
            })}
          </div>

          {/* Turn-by-Turn Walking Directions for Selected Destination */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-200 flex items-center gap-1.5">
                <RouteIcon className="w-3.5 h-3.5 text-sky-400" />
                Walking Directions: Saifee Masjid → {activeTarget.label}
              </span>
              {activeTarget.route && (
                <span className="text-sky-300 font-semibold flex items-center gap-1">
                  <Footprints className="w-3.5 h-3.5" />~{Math.round(activeTarget.route.totalDistanceMeters)} m
                </span>
              )}
            </div>
            {!activeTarget.route || activeTarget.route.steps.length === 0 ? (
              <p className="text-xs text-slate-400">Road-network steps will appear once the map finishes loading.</p>
            ) : (
              <div className="max-h-36 overflow-y-auto space-y-1 pr-1">
                {activeTarget.route.steps.map((step, i) => (
                  <div
                    key={i}
                    className="text-xs bg-slate-900/80 rounded-lg px-3 py-1.5 flex items-center justify-between gap-2"
                  >
                    <span className="text-slate-200">{step.instruction}</span>
                    <span className="text-slate-400 shrink-0">{Math.round(step.distanceMeters)} m</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
