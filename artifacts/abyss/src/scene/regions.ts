import * as THREE from 'three';

export interface OceanRegion {
  id: string;
  name: string;
  center: [number, number]; // x, z
  radius: number;
  ambientColor: string;
  ambientIntensity: number;
  fogColor: string;
  fogDensity: number;
  decorationDensity: number;
  terrainType: 'sand' | 'rock' | 'volcanic' | 'kelp' | 'coral' | 'wreck';
  bioluminescence: number; // 0-1
}

export const OCEAN_REGIONS: OceanRegion[] = [
  {
    id: 'coral-reef',
    name: 'Coral Reef',
    center: [0, 0],
    radius: 80,
    ambientColor: '#1a4a6a',
    ambientIntensity: 0.5,
    fogColor: '#0a2a4a',
    fogDensity: 0.008,
    decorationDensity: 1.0,
    terrainType: 'coral',
    bioluminescence: 0.3,
  },
  {
    id: 'kelp-forest',
    name: 'Kelp Forest',
    center: [-250, 100],
    radius: 90,
    ambientColor: '#2a4a2a',
    ambientIntensity: 0.4,
    fogColor: '#0a2a1a',
    fogDensity: 0.012,
    decorationDensity: 1.2,
    terrainType: 'kelp',
    bioluminescence: 0.2,
  },
  {
    id: 'sunken-city',
    name: 'Sunken City',
    center: [-120, 200],
    radius: 70,
    ambientColor: '#1a1f24',
    ambientIntensity: 0.4,
    fogColor: '#0c1218',
    fogDensity: 0.012,
    decorationDensity: 1.5,
    terrainType: 'rock',
    bioluminescence: 0.1,
  },
  {
    id: 'deep-trench',
    name: 'The Abyss',
    center: [200, -150],
    radius: 70,
    ambientColor: '#0a0a2a',
    ambientIntensity: 0.2,
    fogColor: '#020208',
    fogDensity: 0.018,
    decorationDensity: 0.3,
    terrainType: 'rock',
    bioluminescence: 0.8,
  },
  {
    id: 'ship-graveyard',
    name: 'Ship Graveyard',
    center: [-180, -120],
    radius: 85,
    ambientColor: '#2a2a3a',
    ambientIntensity: 0.35,
    fogColor: '#0a0a1a',
    fogDensity: 0.011,
    decorationDensity: 0.6,
    terrainType: 'wreck',
    bioluminescence: 0.1,
  },
  {
    id: 'volcanic-area',
    name: 'Volcanic Vents',
    center: [180, 180],
    radius: 75,
    ambientColor: '#4a2a1a',
    ambientIntensity: 0.45,
    fogColor: '#2a1a0a',
    fogDensity: 0.014,
    decorationDensity: 0.5,
    terrainType: 'volcanic',
    bioluminescence: 0.4,
  },
  {
    id: 'bioluminescent-zone',
    name: 'Bioluminescent Gardens',
    center: [0, -220],
    radius: 80,
    ambientColor: '#1a2a4a',
    ambientIntensity: 0.3,
    fogColor: '#0a1a3a',
    fogDensity: 0.015,
    decorationDensity: 0.9,
    terrainType: 'sand',
    bioluminescence: 1.0,
  },
  {
    id: 'open-ocean',
    name: 'Open Ocean',
    center: [0, 0],
    radius: 400,
    ambientColor: '#0a2a3a',
    ambientIntensity: 0.4,
    fogColor: '#020b18',
    fogDensity: 0.006,
    decorationDensity: 0.2,
    terrainType: 'sand',
    bioluminescence: 0.15,
  },
];

export function getRegionAt(x: number, z: number): OceanRegion {
  // Check specific regions first (smallest to largest radius, excluding open-ocean)
  const specificRegions = OCEAN_REGIONS.filter(r => r.id !== 'open-ocean').sort(
    (a, b) => a.radius - b.radius
  );

  for (const region of specificRegions) {
    const dx = x - region.center[0];
    const dz = z - region.center[1];
    const dist = Math.sqrt(dx * dx + dz * dz);
    if (dist < region.radius) {
      return region;
    }
  }

  // Default to open ocean
  return OCEAN_REGIONS.find(r => r.id === 'open-ocean')!;
}

export function getDistanceFromWorldCenter(x: number, z: number): number {
  return Math.sqrt(x * x + z * z);
}

export function getDistanceToNearestBoundary(x: number, z: number): number {
  const WORLD_RADIUS = 380;
  const distFromCenter = getDistanceFromWorldCenter(x, z);
  return WORLD_RADIUS - distFromCenter;
}

export function isNearBoundary(x: number, z: number, threshold = 50): boolean {
  return getDistanceToNearestBoundary(x, z) < threshold;
}
