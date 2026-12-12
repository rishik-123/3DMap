import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { DomLabel } from './DomLabel';
import type { CameraMode, Landmark, LayerVisibility, RouteResult } from '../../types/map';
import type { OsmWorldData } from '../../utils/osmLoader';
import { BUILDINGS, NAVIGABLE_BUILDING_IDS } from '../../data/buildings';
import { BUILDING_CHUNK_SIZE, classifyWorldBuildings } from '../../utils/buildingPlan';
import type { QualitySettings } from '../../utils/deviceProfile';
import { UrbanGround } from './UrbanGround';
import { ArchetypeBuildings } from './ArchetypeBuildings';
import { SatelliteSurround } from './SatelliteSurround';
import { RealisticResidentialBuilding } from './RealisticBuildings';

function computeActiveChunks(
  chunks: Map<string, { centerX: number; centerZ: number }>,
  vx: number,
  vz: number,
  loadRadius: number,
  prevActive: Set<string>,
): string[] {
  const halfDiag = BUILDING_CHUNK_SIZE * 0.72;
  const enterSq = (loadRadius + halfDiag) * (loadRadius + halfDiag);
  const exitSq = (loadRadius + 75 + halfDiag) * (loadRadius + 75 + halfDiag);
  const next: string[] = [];
  for (const [key, chunk] of chunks) {
    const dx = chunk.centerX - vx;
    const dz = chunk.centerZ - vz;
    const dSq = dx * dx + dz * dz;
    const thresholdSq = prevActive.has(key) ? exitSq : enterSq;
    if (dSq <= thresholdSq) next.push(key);
  }
  next.sort();
  return next;
}

interface OsmNeighborhood3DProps {
  world: OsmWorldData;
  layers: LayerVisibility;
  hideLabels?: boolean;
  selectedId: string | null;
  cameraMode: CameraMode;
  activeRoute: RouteResult | null;
  quality: QualitySettings;
  onSelectPlace: (id: string) => void;
  onFocusPlace: (id: string) => void;
}

export function OsmNeighborhood3D({
  world,
  layers,
  hideLabels = false,
  selectedId,
  cameraMode,
  activeRoute,
  quality,
  onSelectPlace,
  onFocusPlace,
}: OsmNeighborhood3DProps) {
  const classified = useMemo(() => classifyWorldBuildings(world), [world]);
  const [viewState, setViewState] = useState<{
    center: [number, number];
    radius: number;
    chunkKeys: string[];
  }>(() => ({
    center: [0, 0],
    radius: quality.initialChunkRadius,
    chunkKeys: computeActiveChunks(classified.chunks, 0, 0, quality.initialChunkRadius, new Set()),
  }));

  const trackerRef = useRef({
    x: 0,
    z: 0,
    radius: quality.initialChunkRadius,
    tier: quality.tier,
    mode: cameraMode,
    lastCheck: -1,
    activeSet: new Set(viewState.chunkKeys),
  });

  useFrame(({ camera, controls, clock }) => {
    const now = clock.elapsedTime;
    const tr = trackerRef.current;
    const tierOrModeChanged = tr.tier !== quality.tier || tr.mode !== cameraMode;
    if (!tierOrModeChanged && tr.lastCheck >= 0 && now - tr.lastCheck < 0.2) return;
    tr.lastCheck = now;

    const ctrl = controls as unknown as { target?: THREE.Vector3 } | null;
    const vx = cameraMode === 'aerial' && ctrl?.target ? ctrl.target.x : camera.position.x;
    const vz = cameraMode === 'aerial' && ctrl?.target ? ctrl.target.z : camera.position.z;
    const dist =
      cameraMode === 'aerial' && ctrl?.target
        ? camera.position.distanceTo(ctrl.target)
        : 0;
    const radius =
      cameraMode === 'first-person'
        ? quality.walkRadius
        : THREE.MathUtils.clamp(dist * 1.15, quality.minAerialRadius, quality.maxAerialRadius);

    const moved = Math.hypot(vx - tr.x, vz - tr.z);
    if (!tierOrModeChanged && moved < 18 && Math.abs(radius - tr.radius) < 25) return;

    tr.x = vx;
    tr.z = vz;
    tr.radius = radius;
    tr.tier = quality.tier;
    tr.mode = cameraMode;

    const nextKeys = computeActiveChunks(classified.chunks, vx, vz, radius, tr.activeSet);
    const sameChunks =
      nextKeys.length === tr.activeSet.size && nextKeys.every((k) => tr.activeSet.has(k));

    if (tierOrModeChanged || !sameChunks || moved >= 35 || Math.abs(radius - viewState.radius) >= 40) {
      tr.activeSet = new Set(nextKeys);
      setViewState({ center: [vx, vz], radius, chunkKeys: nextKeys });
    }
  });

  const routeSegments = useMemo(() => {
    if (!activeRoute || activeRoute.points.length < 2) return [];
    const segs: { midX: number; midZ: number; length: number; angle: number; key: string }[] = [];
    for (let i = 0; i < activeRoute.points.length - 1; i++) {
      const a = activeRoute.points[i];
      const b = activeRoute.points[i + 1];
      const dx = b[0] - a[0];
      const dz = b[1] - a[1];
      segs.push({
        key: `route-seg-${i}`,
        midX: (a[0] + b[0]) / 2,
        midZ: (a[1] + b[1]) / 2,
        length: Math.hypot(dx, dz),
        angle: Math.atan2(dx, dz),
      });
    }
    return segs;
  }, [activeRoute]);

  const routeRes = useMemo(
    () => ({
      geom: new THREE.BoxGeometry(1.8, 0.08, 1),
      mat: new THREE.MeshStandardMaterial({
        color: '#0ea5e9',
        emissive: '#0284c7',
        emissiveIntensity: 0.6,
        roughness: 0.35,
      }),
    }),
    [],
  );

  useEffect(
    () => () => {
      routeRes.geom.dispose();
      routeRes.mat.dispose();
    },
    [routeRes],
  );

  const namedLandmarks: Landmark[] = useMemo(
    () =>
      world.landmarks.filter(
        (lm) =>
          !/saifee masjid/i.test(lm.name) &&
          (['mohalla', 'gate', 'medical', 'education', 'commercial', 'area'].includes(lm.category) ||
            /mubarak manzil|al duvairat/i.test(lm.name)),
      ),
    [world.landmarks],
  );
  const navigableBuildings = useMemo(
    () => BUILDINGS.filter((building) => NAVIGABLE_BUILDING_IDS.some((id) => id === building.id)),
    [],
  );

  return (
    <group name="osm-real-world">
      {/* Satellite imagery of Marol & Andheri that fades in as the user zooms out */}
      <SatelliteSurround
        visible={layers.satellite}
        cameraMode={cameraMode}
        qualityTier={quality.tier}
      />

      {/* Procedural urban ground: terrain, asphalt, kerbs, footpaths, compounds, walls, trees (from OSM) */}
      <UrbanGround
        world={world}
        showGround={layers.ground}
        showRoads={layers.roads}
        showTrees={layers.trees}
        showStreetFurniture={layers.streetFurniture}
        viewCenter={viewState.center}
        viewRadius={viewState.radius}
        propDensity={quality.propDensity}
      />

      {/* OSM footprints rebuilt as archetype buildings, streamed progressively by camera proximity */}
      {layers.buildings && (
        <ArchetypeBuildings
          world={world}
          activeChunkKeys={viewState.chunkKeys}
          selectedId={selectedId}
          showHover={cameraMode === 'aerial'}
          onSelectPlace={onSelectPlace}
          onFocusPlace={onFocusPlace}
        />
      )}

      {layers.buildings &&
        navigableBuildings.map((building) => (
          <group
            key={building.id}
            onClick={(event) => {
              event.stopPropagation();
              onSelectPlace(building.id);
            }}
            onDoubleClick={(event) => {
              event.stopPropagation();
              onFocusPlace(building.id);
            }}
          >
            <RealisticResidentialBuilding
              building={building}
              isSelected={selectedId === building.id}
              detailed
            />
          </group>
        ))}

      {/* Named OSM Landmarks Labels in Aerial Mode */}
      {cameraMode === 'aerial' &&
        !hideLabels &&
        namedLandmarks
          .filter((lm) => (lm.category === 'mohalla' ? layers.areaLabels : layers.landmarks))
          .map((lm) => (
          <DomLabel
            key={`lbl-${lm.id}`}
            position={[lm.position[0], (lm.focusTarget[1] || 8) + 10, lm.position[2]]}
            distanceFactor={160}
            text={lm.name}
            className={`px-2 py-0.5 rounded text-[10px] font-semibold whitespace-nowrap shadow ${
              selectedId === lm.id
                ? 'bg-sky-600 text-white ring-2 ring-white'
                : 'bg-slate-900/80 text-slate-100 border border-slate-700/70'
            }`}
          />
        ))}

      {cameraMode === 'aerial' &&
        !hideLabels &&
        layers.landmarks &&
        navigableBuildings.map((building) => (
          <DomLabel
            key={`lbl-${building.id}`}
            position={[
              building.position[0],
              building.size[1] + 13,
              building.position[2],
            ]}
            distanceFactor={160}
            text={building.name}
            className={`px-2 py-0.5 rounded text-[10px] font-semibold whitespace-nowrap shadow ${
              selectedId === building.id
                ? 'bg-sky-600 text-white ring-2 ring-white'
                : 'bg-slate-900/80 text-slate-100 border border-slate-700/70'
            }`}
          />
        ))}

      {/* Active Navigation Route Ribbon */}
      {layers.routes && activeRoute && (
        <group name="active-route-ribbon">
          {routeSegments.map((seg) => (
            <mesh
              key={seg.key}
              position={[seg.midX, 0.15, seg.midZ]}
              rotation={[0, seg.angle, 0]}
              scale={[1, 1, seg.length + 0.6]}
              geometry={routeRes.geom}
              material={routeRes.mat}
            />
          ))}
          {activeRoute.points.length > 0 && (
            <mesh position={[
              activeRoute.points[activeRoute.points.length - 1][0],
              0.3,
              activeRoute.points[activeRoute.points.length - 1][1],
            ]}>
              <cylinderGeometry args={[0.9, 0.9, 0.14, 16]} />
              <meshBasicMaterial color="#ef4444" />
            </mesh>
          )}
        </group>
      )}

    </group>
  );
}
