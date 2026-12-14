import { useEffect, useMemo, useRef, useState } from 'react';
import {
  MapPin,
  Navigation,
  RotateCcw,
  Search,
  X,
  ArrowRight,
  Route as RouteIcon,
  Sparkles,
} from 'lucide-react';
import { BUILDINGS, NAVIGABLE_BUILDING_IDS } from '../../data/buildings';
import { LANDMARKS } from '../../data/landmarks';
import { POPULAR_SEARCHES } from '../../data/popularSearches';
import type { Landmark, RouteResult } from '../../types/map';

const CATEGORY_FILTERS: { id: string; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'mohalla', label: 'Muhallas' },
];

export interface SearchablePlace {
  id: string;
  name: string;
  category: 'mohalla';
  zone: string;
  isLandmark: boolean;
}

interface SearchAndDirectionsProps {
  landmarks?: Landmark[];
  selectedId: string | null;
  routeOriginId: string;
  routeDestId: string;
  activeRoute: RouteResult | null;
  showDirections: boolean;
  onToggleDirections: () => void;
  onSelectPlace: (id: string) => void;
  onSetRouteOrigin: (id: string) => void;
  onSetRouteDest: (id: string) => void;
  onResetRoute: () => void;
  onOpenNiyaazDirections?: () => void;
}

export function SearchAndDirections({
  landmarks = LANDMARKS,
  selectedId,
  routeOriginId,
  routeDestId,
  activeRoute,
  showDirections,
  onToggleDirections,
  onSelectPlace,
  onSetRouteOrigin,
  onSetRouteDest,
  onResetRoute,
  onOpenNiyaazDirections,
}: SearchAndDirectionsProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [isFocused, setIsFocused] = useState(false);

  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsFocused(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, []);

  // Only include the seven PDF rectangular-boxed Muhallas (no individual buildings).
  const muhallaPlaces = useMemo<SearchablePlace[]>(() => {
    return landmarks
      .filter((lm) => lm.category === 'mohalla')
      .map((lm) => ({
        id: lm.id,
        name: lm.name,
        category: 'mohalla' as const,
        zone: lm.zone,
        isLandmark: true,
      }));
  }, [landmarks]);

  const activePopularSearches = useMemo(
    () => POPULAR_SEARCHES.filter((item) => item.enabled && item.label.trim().length > 0),
    [],
  );

  const filteredPopular = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (categoryFilter !== 'all') return [];
    if (!q) return activePopularSearches;
    return activePopularSearches.filter(
      (item) => item.label.toLowerCase().includes(q) || item.subtitle.toLowerCase().includes(q),
    );
  }, [query, categoryFilter, activePopularSearches]);

  const filteredMuhallas = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return muhallaPlaces;
    return muhallaPlaces.filter(
      (p) => p.name.toLowerCase().includes(q) || p.zone.toLowerCase().includes(q) || 'muhalla'.includes(q),
    );
  }, [query, muhallaPlaces]);

  // Classified at load time from road-graph connectivity (see osmLoader).
  const routable = useMemo(() => landmarks.filter((l) => !l.routing || l.routing === 'routable'), [landmarks]);
  const noRoad = useMemo(() => landmarks.filter((l) => l.routing === 'no-road-link'), [landmarks]);
  const muhallas = useMemo(() => landmarks.filter((l) => l.category === 'mohalla'), [landmarks]);
  const featuredBuildings = useMemo(
    () => BUILDINGS.filter((building) => NAVIGABLE_BUILDING_IDS.some((id) => id === building.id)),
    [],
  );
  const areaLabels = useMemo(() => landmarks.filter((l) => l.routing === 'area-label' && l.category !== 'mohalla'), [landmarks]);
  const selectedDestLandmark = useMemo(
    () => landmarks.find((l) => l.id === routeDestId) ?? null,
    [landmarks, routeDestId],
  );
  const clearSearchAndFilters = () => {
    setQuery('');
    setCategoryFilter('all');
  };

  const hasAnyResults =
    filteredPopular.length > 0 || filteredMuhallas.length > 0;

  return (
    <div
      ref={containerRef}
      className={`fixed top-2.5 left-2.5 right-2.5 md:right-auto md:top-4 md:left-4 ${
        isFocused ? 'z-50' : 'z-30'
      } md:w-80 flex flex-col gap-2`}
    >
      {/* Brand + Search Card */}
      <div className="bg-slate-900/90 backdrop-blur-md border border-slate-700/70 rounded-2xl shadow-2xl overflow-hidden">
        <div className="px-3.5 pt-2.5 pb-1.5 flex items-center justify-between border-b border-slate-800/80">
          <div>
            <h1 className="text-xs font-extrabold tracking-widest text-white">SAIFEE PARK MAROL</h1>
            <p className="text-[10px] text-slate-400">Powered by Intelli Genesis Global</p>
          </div>
          <button
            onClick={() => {
              setIsFocused(false);
              onToggleDirections();
            }}
            title="Directions & Route Planner"
            className={`p-1.5 rounded-lg transition-colors flex items-center gap-1 text-xs font-medium ${
              showDirections || activeRoute
                ? 'bg-sky-600 text-white'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <Navigation className="w-3.5 h-3.5" />
            <span>Route</span>
          </button>
        </div>

        {/* Search Input */}
        <div className="relative flex items-center px-3 py-2">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            type="text"
            value={query}
            onFocus={() => setIsFocused(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setIsFocused(true);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                setIsFocused(false);
              } else if (e.key === 'Enter' && filteredMuhallas.length > 0) {
                const first = filteredMuhallas[0];
                onSelectPlace(first.id);
                setQuery(first.name);
                setIsFocused(false);
              }
            }}
            placeholder="Search Muhallas..."
            aria-label="Search Muhallas"
            className="w-full bg-transparent px-2.5 text-sm text-slate-100 placeholder-slate-400 focus:outline-none"
          />
          {(query || categoryFilter !== 'all') && (
            <button
              type="button"
              onClick={clearSearchAndFilters}
              className="text-slate-400 hover:text-slate-200 p-1"
              aria-label="Clear search and filters"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Category Filter Pills & Autocomplete Dropdown */}
        {isFocused && (
          <div className="border-t border-slate-800 bg-slate-900/95">
            <div className="flex items-center gap-1 px-2.5 py-1.5 overflow-x-auto border-b border-slate-800/80">
              {CATEGORY_FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    setCategoryFilter(f.id);
                  }}
                  className={`px-2 py-0.5 rounded-full text-[10px] font-medium whitespace-nowrap transition-colors ${
                    categoryFilter === f.id
                      ? 'bg-sky-600 text-white'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="max-h-72 overflow-y-auto">
              {/* Popular Searches */}
              {filteredPopular.length > 0 && (
                <div className="border-b border-slate-800/80">
                  <div className="px-3.5 pt-2 pb-1 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-amber-300">
                    <Sparkles className="w-3 h-3" />
                    <span>Popular Searches</span>
                  </div>
                  {filteredPopular.map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      data-testid={`popular-search-${idx + 1}`}
                      onClick={() => {
                        onSelectPlace(item.targetPlaceId);
                        setQuery(item.label);
                        setIsFocused(false);
                      }}
                      className="w-full px-3.5 py-2 text-left flex items-center justify-between hover:bg-slate-800/90 transition-colors"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-4 h-4 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-bold flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <div className="truncate">
                          <div className="text-xs font-medium text-slate-100 truncate">{item.label}</div>
                          <div className="text-[10px] text-slate-400 truncate">{item.subtitle}</div>
                        </div>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    </button>
                  ))}
                </div>
              )}

              <p className="mx-3.5 my-2.5 rounded-lg border border-slate-800 bg-slate-800/50 px-3 py-2 text-[11px] text-slate-300" data-testid="medical-support-contact-note">
                Check Contacts page for medical support.
              </p>

              {/* Muhallas (rectangular-boxed sectors on ColonyMAP.pdf) */}
              {filteredMuhallas.length > 0 && (
                <div>
                  <div className="px-3.5 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Muhallas (Colony Map)
                  </div>
                  {filteredMuhallas.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      data-testid={`search-muhalla-${item.id}`}
                      onClick={() => {
                        onSelectPlace(item.id);
                        setQuery(item.name);
                        setIsFocused(false);
                      }}
                      className={`w-full px-3.5 py-2 text-left flex items-center justify-between hover:bg-slate-800/90 transition-colors ${
                        selectedId === item.id ? 'bg-sky-950/60' : ''
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <MapPin className="w-4 h-4 shrink-0 text-amber-400" />
                        <div className="truncate">
                          <div className="text-xs font-medium text-slate-100 truncate">{item.name}</div>
                          <div className="text-[10px] text-slate-400 uppercase tracking-wider">
                            {item.zone} · muhalla
                          </div>
                        </div>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    </button>
                  ))}
                </div>
              )}

              {!hasAnyResults && (
                <div className="px-3.5 py-4 text-center space-y-2">
                  <p className="text-xs text-slate-400">
                    No Muhallas match{query.trim() ? ` “${query.trim()}”` : ''}.
                  </p>
                  <button
                    type="button"
                    onClick={clearSearchAndFilters}
                    className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 text-[11px] font-medium"
                  >
                    Clear search &amp; filters
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Directions / Route Planner */}
      {showDirections && (
        <div className="bg-slate-900/92 backdrop-blur-md border border-slate-700/70 rounded-2xl p-3.5 shadow-2xl space-y-2.5 max-h-[55vh] overflow-y-auto">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
              <RouteIcon className="w-3.5 h-3.5 text-sky-400" />
              Road-Network Navigation
            </span>
            {activeRoute && (
              <button
                onClick={onResetRoute}
                className="text-[11px] text-rose-400 hover:text-rose-300 flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" />
                Reset
              </button>
            )}
          </div>

          {onOpenNiyaazDirections && (
            <button
              type="button"
              onClick={onOpenNiyaazDirections}
              data-testid="open-niyaaz-directions"
              className="w-full flex items-center justify-between gap-2 rounded-xl border border-emerald-500/40 bg-emerald-950/50 hover:bg-emerald-900/50 px-3 py-2 text-xs font-semibold text-emerald-200 transition-colors"
            >
              <span className="flex items-center gap-2">
                <RouteIcon className="w-3.5 h-3.5 text-emerald-400" />
                Directions to Niyaaz Buildings
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-emerald-400" />
            </button>
          )}

          <div className="space-y-1.5">
            <label className="block text-[10px] uppercase tracking-wider text-slate-400">
              Start Location
            </label>
            <select
              value={routeOriginId}
              onChange={(e) => onSetRouteOrigin(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-sky-500"
            >
              <option value="current-position">Current Camera / Player Position</option>
              {routable.map((lm) => (
                <option key={lm.id} value={lm.id}>
                  {lm.name}
                </option>
              ))}
            </select>
          </div>

          {onOpenNiyaazDirections && (
            <button
              type="button"
              onClick={onOpenNiyaazDirections}
              data-testid="open-niyaaz-directions"
              className="w-full flex items-center justify-between gap-2 rounded-xl border border-emerald-500/40 bg-emerald-950/50 hover:bg-emerald-900/50 px-3 py-2 text-xs font-semibold text-emerald-200 transition-colors"
            >
              <span className="flex items-center gap-2">
                <RouteIcon className="w-3.5 h-3.5 text-emerald-400" />
                Directions to Niyaaz Buildings
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-emerald-400" />
            </button>
          )}

          <div className="space-y-1.5">
            <label className="block text-[10px] uppercase tracking-wider text-slate-400">
              Destination
            </label>
            <select
              value={routeDestId}
              onChange={(e) => {
                if (
                  muhallas.some((landmark) => landmark.id === e.target.value) ||
                  featuredBuildings.some((building) => building.id === e.target.value)
                ) {
                  onSetRouteOrigin('current-position');
                }
                onSetRouteDest(e.target.value);
              }}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-sky-500"
            >
              <option value="">Select destination...</option>
              <optgroup label="Muhallas">
                {muhallas.map((lm) => (
                  <option key={lm.id} value={lm.id}>
                    {lm.name}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Buildings">
                {featuredBuildings.map((building) => (
                  <option key={building.id} value={building.id}>
                    {building.name}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Places you can route to">
                {routable.map((lm) => (
                  <option key={lm.id} value={lm.id}>
                    {lm.name}
                  </option>
                ))}
              </optgroup>
              {noRoad.length > 0 && (
                <optgroup label="No connected road in the map data">
                  {noRoad.map((lm) => (
                    <option key={lm.id} value={lm.id} disabled>
                      {lm.name} (unreachable)
                    </option>
                  ))}
                </optgroup>
              )}
              {areaLabels.length > 0 && (
                <optgroup label="Districts and open areas (labels, not destinations)">
                  {areaLabels.map((lm) => (
                    <option key={lm.id} value={lm.id} disabled>
                      {lm.name}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
            {routeDestId && !activeRoute && (
              <p className="text-[11px] text-amber-300 pt-1" role="status">
                {selectedDestLandmark?.routing === 'no-road-link'
                  ? `“${selectedDestLandmark.name}” has no connected road link in the map data and cannot be reached by road.`
                  : selectedDestLandmark?.routing === 'area-label' && selectedDestLandmark.category !== 'mohalla'
                    ? `“${selectedDestLandmark.name}” is a district/area label, not a specific road destination.`
                    : 'No walking route found between these two places on the mapped road network.'}
              </p>
            )}
          </div>

          {activeRoute && (
            <div className="pt-2 border-t border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Reconstructed Path Distance</span>
                <span className="font-bold text-sky-400">
                  ~{activeRoute.totalDistanceMeters} m
                </span>
              </div>
              {activeRoute.steps.length === 0 ? (
                <p className="text-[11px] text-emerald-300">
                  Start and destination share the same nearest road node (0 m).
                </p>
              ) : (
                <div className="max-h-36 overflow-y-auto space-y-1 pr-1">
                  {activeRoute.steps.map((step, i) => (
                    <div
                      key={i}
                      className="text-[11px] bg-slate-800/70 rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-2"
                    >
                      <span className="text-slate-200">{step.instruction}</span>
                      <span className="text-slate-400 shrink-0">{Math.round(step.distanceMeters)}m</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
