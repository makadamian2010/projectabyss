import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useAbyssStore } from '../store/useAbyssStore';
import { getRegionAt, type OceanRegion } from './regions';

const tempAmbientColor = new THREE.Color();
const tempFogColor = new THREE.Color();

export function RegionAmbience() {
  const submarineRef = useAbyssStore(s => s.submarineRef);
  const currentRegion = useAbyssStore(s => s.currentRegion);
  const setCurrentRegion = useAbyssStore(s => s.setCurrentRegion);
  const { scene } = useThree();
  
  const ambientLightRef = useRef<THREE.AmbientLight>(null);
  const fogRef = useRef<THREE.Fog | null>(null);
  const lastRegionRef = useRef<string | null>(null);
  
  useFrame(() => {
    if (!submarineRef?.current) return;
    
    const subPos = submarineRef.current.position;
    const region = getRegionAt(subPos.x, subPos.z);
    
    // Update region in store if changed
    if (region.id !== lastRegionRef.current) {
      lastRegionRef.current = region.id;
      setCurrentRegion(region.id);
    }
    
    // Smoothly transition ambient light and fog
    if (ambientLightRef.current) {
      tempAmbientColor.set(region.ambientColor);
      ambientLightRef.current.color.lerp(tempAmbientColor, 0.02);
      ambientLightRef.current.intensity = THREE.MathUtils.lerp(
        ambientLightRef.current.intensity,
        region.ambientIntensity,
        0.02
      );
    }
    
    // Update fog color (Fog uses near/far, not density, but we can still lerp the color)
    if (scene.fog && scene.fog instanceof THREE.Fog) {
      tempFogColor.set(region.fogColor);
      scene.fog.color.lerp(tempFogColor, 0.02);
    }
  });
  
  useEffect(() => {
    // Initialize fog
    const fog = new THREE.Fog('#020b18', 10, 250);
    scene.fog = fog;
    fogRef.current = fog;
    
    return () => {
      scene.fog = null;
    };
  }, [scene]);
  
  return (
    <ambientLight ref={ambientLightRef} color="#0a2a3a" intensity={0.4} />
  );
}
