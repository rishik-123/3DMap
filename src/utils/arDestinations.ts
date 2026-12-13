import { BUILDINGS, NAVIGABLE_BUILDING_IDS } from '../data/buildings';
import type { BuildingFootprint, Landmark } from '../types/map';
import { findNearestNodeId } from './routing';

function toBuildingLandmark(building: BuildingFootprint): Landmark {
  const [x, , z] = building.position;
  return {
    id: building.id,
    name: building.name,
    category: building.category,
    zone: building.zone,
    position: building.position,
    focusTarget: [x, building.size[1] * 0.4, z],
    cameraOffset: [28, 22, 32],
    interactionRadius: 8,
    model: 'residential-building',
    accuracy: building.accuracy,
    description: building.description,
    sourceNote: 'Approximate 3D footprint derived from ColonyMAP.pdf.',
    nearestNodeId: findNearestNodeId(x, z),
    routing: 'routable',
  };
}

export function getCameraNavigationDestinations(landmarks: Landmark[]) {
  return {
    muhallas: landmarks.filter((landmark) => landmark.category === 'mohalla'),
    buildings: [
      ...landmarks.filter((landmark) => /saifee masjid/i.test(landmark.name)),
      ...BUILDINGS.filter((building) => NAVIGABLE_BUILDING_IDS.some((id) => id === building.id))
        .map((building) => {
          const landmark = toBuildingLandmark(building);
          if (building.id === 'BADRI_Burj_Burhan') {
            return { ...landmark, name: 'Ladies Mawaid - Burj Burhan' };
          }
          if (building.id === 'SAIFEE_Al_Taheri') {
            return { ...landmark, name: 'Gents Mawaid - Taheri Building' };
          }
          return landmark;
        }),
    ],
  };
}
