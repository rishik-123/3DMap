// Routing classification of landmarks, computed from the real OSM data in public/data (no browser needed).
import { createServer } from 'vite';
import { readFileSync } from 'node:fs';
import { record } from './lib.mjs';

const S = 'routing';
const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
let failed = 0;
const check = (name, ok, detail = '') => { if (!ok) failed++; record(S, name, ok, detail); };

try {
  const raw = readFileSync('public/data/saifee_park_osm.geojson', 'utf8');
  globalThis.fetch = async () => ({ ok: true, status: 200, json: async () => JSON.parse(raw) });
  const { loadOsmWorld } = await server.ssrLoadModule('/src/utils/osmLoader.ts');
  const navigation = await server.ssrLoadModule('/src/utils/navigation.ts');
  const { requestWalkingRoute } = await server.ssrLoadModule('/src/utils/routeProvider.ts');
  const { findNearestNodeId, findShortestRoute, getNodeById, setActiveRoadGraph } = await server.ssrLoadModule('/src/utils/routing.ts');
  const { BUILDINGS, NAVIGABLE_BUILDING_IDS } = await server.ssrLoadModule('/src/data/buildings.ts');
  const { getCameraNavigationDestinations } = await server.ssrLoadModule('/src/utils/arDestinations.ts');
  const fixtureRoute = { nodeIds: [], points: [[0, 0], [10, 0], [10, 10]], totalDistanceMeters: 20, steps: [] };
  const w = await loadOsmWorld();
  setActiveRoadGraph(w.roadNodes, w.roadEdges);
  const by = (re) => w.landmarks.filter((l) => re.test(l.name));

  check('every landmark has a routing status', w.landmarks.every((l) => ['routable', 'area-label', 'no-road-link'].includes(l.routing)), `${w.landmarks.length} landmarks`);
  check('every landmark has a road distance', w.landmarks.every((l) => Number.isFinite(l.roadDistance)));

  const counts = {};
  for (const l of w.landmarks) counts[l.routing] = (counts[l.routing] ?? 0) + 1;
  check('most landmarks are routable', (counts.routable ?? 0) > w.landmarks.length / 2, JSON.stringify(counts));

  for (const [label, re] of [['Emerald', /emerald/i], ['CGI', /\bcgi\b/i]]) {
    const hits = by(re);
    check(`${label} exists as a landmark`, hits.length > 0);
    check(`${label} is flagged as having no road link (not silently routed)`, hits.length > 0 && hits.every((l) => l.routing === 'no-road-link'), hits.map((l) => l.routing).join(','));
  }

  const fatemi = by(/fatemi/i);
  check('Fatemi Mohalla exists', fatemi.length > 0);
  check('Fatemi Mohalla retains its area-label classification', fatemi.length > 0 && fatemi.every((l) => l.routing === 'area-label'), fatemi.map((l) => l.routing).join(','));
  const origin = by(/saifee masjid/i)[0];
  const mohallas = w.landmarks.filter((l) => l.category === 'mohalla');
  const unreachableMohallas = mohallas.filter((l) => !findShortestRoute(origin?.nearestNodeId ?? '', l.nearestNodeId));
  check('all Mohallas have a walking route endpoint', mohallas.length === 7 && unreachableMohallas.length === 0, unreachableMohallas.map((l) => l.name).join(', '));
  check('Mohalla route endpoints use their nearest road node', mohallas.every((l) => {
    const route = findShortestRoute(origin?.nearestNodeId ?? '', l.nearestNodeId);
    const endpoint = getNodeById(l.nearestNodeId);
    const finalPoint = route?.points[route.points.length - 1];
    return Boolean(endpoint && finalPoint && finalPoint[0] === endpoint.position[0] && finalPoint[1] === endpoint.position[1]);
  }));
  const featuredBuildings = BUILDINGS.filter((b) => NAVIGABLE_BUILDING_IDS.includes(b.id));
  const burj = featuredBuildings.find((b) => b.id === 'BADRI_Burj_Burhan');
  const taheri = featuredBuildings.find((b) => b.id === 'SAIFEE_Al_Taheri');
  check('Burj Burhan and Al Taheri are placed beside each other at the selected Badri site',
    Boolean(burj && taheri && Math.abs(Math.hypot(
      burj.position[0] - taheri.position[0],
      burj.position[2] - taheri.position[2],
    ) - 20) < 0.01 && burj.position[0] === -165 && burj.position[2] === 115.5),
  JSON.stringify(featuredBuildings.map((b) => [b.name, b.position])));
  const unreachableBuildings = featuredBuildings.filter((b) =>
    !findShortestRoute(origin?.nearestNodeId ?? '', findNearestNodeId(b.position[0], b.position[2])),
  );
  check('both featured building sites connect to walking routes', featuredBuildings.length === 2 && unreachableBuildings.length === 0, unreachableBuildings.map((b) => b.name).join(', '));
  const arDestinations = getCameraNavigationDestinations(w.landmarks);
  const arBuildingIds = arDestinations.buildings.map((landmark) => landmark.id).sort();
  const expectedArBuildingIds = [
    ...by(/saifee masjid/i).map((landmark) => landmark.id),
    ...NAVIGABLE_BUILDING_IDS,
  ].sort();
  check(
    'AR Navigation lists the requested building names before seven Mohallas',
    arDestinations.muhallas.length === 7 &&
      arDestinations.buildings.length === 3 &&
      JSON.stringify(arBuildingIds) === JSON.stringify(expectedArBuildingIds) &&
      /saifee masjid/i.test(arDestinations.buildings[0].name) &&
      arDestinations.buildings[1].name === 'Gents Mawaid - Taheri Building' &&
      arDestinations.buildings[2].name === 'Ladies Mawaid - Burj Burhan',
    JSON.stringify({
      mohallas: arDestinations.muhallas.map((landmark) => landmark.name),
      buildings: arDestinations.buildings.map((landmark) => landmark.name),
    }),
  );

  const mosque = by(/saifee masjid/i);
  check('Saifee Masjid is routable', mosque.length > 0 && mosque.every((l) => l.routing === 'routable'), mosque.map((l) => l.routing).join(','));

  const onFirstLeg = navigation.matchRouteProgress([4, 1], fixtureRoute);
  check('route matching projects GPS onto a segment', onFirstLeg?.segmentIndex === 0 && Math.abs(onFirstLeg.completedMeters - 4) < 0.01, JSON.stringify(onFirstLeg));
  const later = navigation.matchRouteProgress([9, 0], fixtureRoute, onFirstLeg);
  const noisyBackstep = navigation.matchRouteProgress([5, 0], fixtureRoute, later);
  check('GPS noise cannot move matched progress backwards', Boolean(later && noisyBackstep && noisyBackstep.completedMeters >= later.completedMeters), `${later?.completedMeters} -> ${noisyBackstep?.completedMeters}`);
  const turn = later && navigation.getNextRouteTurn(fixtureRoute, later);
  check('route geometry gives a right-turn instruction', turn?.instruction === 'Turn right', turn?.instruction);
  check('arrival uses remaining route and accuracy', Boolean(later && navigation.hasArrived({ ...later, remainingMeters: 0 }, 8)) && Boolean(later && !navigation.hasArrived({ ...later, remainingMeters: 100 }, 8)));
  check('poor or invalid GPS accuracy cannot trigger arrival', Boolean(later && !navigation.hasArrived({ ...later, remainingMeters: 0 }, Number.NaN)));
  const fetchBeforeRoute = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: true, json: async () => ({ points: [[72.875916, 19.11413], [72.876916, 19.11413]], totalDistanceMeters: 100, steps: [] }) });
  try {
    const externalRoute = await requestWalkingRoute({ latitude: 19.11, longitude: 72.87 }, { latitude: 19.11413, longitude: 72.876916 });
    check('provider lon/lat geometry converts to scene metres in the correct order', Math.abs(externalRoute.points[0][0]) < 0.01 && Math.abs(externalRoute.points[0][1]) < 0.01 && externalRoute.points[1][0] > 100, JSON.stringify(externalRoute.points));
  } finally { globalThis.fetch = fetchBeforeRoute; }

  // Every routable landmark must connect to the same network: a node it reaches must be in the largest component.
  const adj = new Map(w.roadNodes.map((n) => [n.id, []]));
  for (const e of w.roadEdges) { adj.get(e.from)?.push(e.to); adj.get(e.to)?.push(e.from); }
  const seen = new Set();
  let main = new Set();
  for (const n of w.roadNodes) {
    if (seen.has(n.id)) continue;
    const comp = new Set([n.id]);
    const st = [n.id];
    seen.add(n.id);
    while (st.length) for (const y of adj.get(st.pop()) ?? []) if (!seen.has(y)) { seen.add(y); comp.add(y); st.push(y); }
    if (comp.size > main.size) main = comp;
  }
  const bad = w.landmarks.filter((l) => l.routing === 'routable' && !main.has(l.nearestNodeId));
  check('every routable landmark is on the main road network', bad.length === 0, bad.map((l) => l.name).join(', '));
} catch (e) {
  failed++;
  record(S, 'routing test ran without error', false, String(e).slice(0, 160));
} finally {
  await server.close();
  process.exit(failed ? 1 : 0);
}
