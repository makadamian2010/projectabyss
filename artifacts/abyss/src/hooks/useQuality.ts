import { useMemo } from 'react';

export interface QualityProfile {
  isTouch: boolean;
  isLowPower: boolean;
  dpr: [number, number];
  antialias: boolean;
  particleCount: number;
  bubbleCount: number;
  godRayCount: number;
  fogDensity: number;
  farPlane: number;
  bloomEnabled: boolean;
}

/**
 * Detects device capability once (touch, DPR, cores, memory) and returns
 * a quality profile the scene uses to scale particle counts, shaders,
 * draw distance and canvas resolution.
 */
export function detectQuality(): QualityProfile {
  const isTouch =
    typeof window !== 'undefined' &&
    (window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window);

  const dprRaw = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4;
  const memory = typeof navigator !== 'undefined' ? (navigator as any).deviceMemory : undefined;
  const smallScreen = typeof window !== 'undefined' && Math.min(window.innerWidth, window.innerHeight) <= 820;

  // Mobile GPUs with high DPR pay a huge fill-rate cost; treat touch +
  // (high dpr or few cores or low memory or small screen) as low power.
  const isLowPower =
    isTouch && (dprRaw > 2 || cores <= 6 || (memory !== undefined && memory <= 4) || smallScreen);

  if (isLowPower) {
    return {
      isTouch,
      isLowPower: true,
      dpr: [1, 1.5],
      antialias: false,
      particleCount: 800,
      bubbleCount: 16,
      godRayCount: 3,
      fogDensity: 0.007, // denser fog = shorter effective draw distance
      farPlane: 600,
      bloomEnabled: false,
    };
  }

  if (isTouch) {
    // Capable tablet / high-end phone
    return {
      isTouch,
      isLowPower: false,
      dpr: [1, 2],
      antialias: false,
      particleCount: 1500,
      bubbleCount: 30,
      godRayCount: 5,
      fogDensity: 0.005,
      farPlane: 1000,
      bloomEnabled: true,
    };
  }

  return {
    isTouch: false,
    isLowPower: false,
    dpr: [1, 2],
    antialias: true,
    particleCount: 3000,
    bubbleCount: 50,
    godRayCount: 8,
    fogDensity: 0.004,
    farPlane: 2000,
    bloomEnabled: true,
  };
}

export function useQuality(): QualityProfile {
  return useMemo(() => detectQuality(), []);
}
