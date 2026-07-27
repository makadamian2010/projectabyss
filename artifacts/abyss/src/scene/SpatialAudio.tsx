import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { audioEngine } from '../audio/AudioEngine';
import { useAbyssStore } from '../store/useAbyssStore';
import { useQuality } from '../hooks/useQuality';

// Vent positions (kept in sync with HydrothermalVents.tsx cluster)
const VENT_POSITIONS: [number, number, number][] = [
  [180, -48, 180],
  [175, -48, 210],
];

const prevCamPos = new THREE.Vector3();

/**
 * Runs inside the R3F Canvas. Syncs the Web Audio listener to the camera,
 * moves the whale panner with the whale, drives the Doppler-style engine
 * pitch from camera speed, schedules whale calls every 30-60s, and fires
 * the sonar ping when cleanup mode activates.
 */
export function SpatialAudio() {
  const cleanupActive = useAbyssStore(s => s.cleanupActive);
  const currentRegion = useAbyssStore(s => s.currentRegion);
  const quality = useQuality();
  const nextWhaleCall = useRef(8); // first call a few seconds in
  const initialized = useRef(false);

  // Sonar ping on cleanup mode activation
  useEffect(() => {
    if (cleanupActive) audioEngine.playSonarPing();
  }, [cleanupActive]);

  // Crossfade region ambience layers as the sub travels between regions.
  // Also applied on the init frame below in case audio starts after the
  // region was already set.
  useEffect(() => {
    if (currentRegion && audioEngine.initialized) {
      audioEngine.setRegion(currentRegion, quality.isLowPower);
    }
  }, [currentRegion, quality.isLowPower]);

  useFrame((state, delta) => {
    if (!audioEngine.initialized) return;

    // Lazily create positional sources once the engine exists
    if (!initialized.current) {
      initialized.current = true;
      for (const [x, y, z] of VENT_POSITIONS) {
        audioEngine.addVentSource(x, y, z);
      }
      audioEngine.ensureWhaleSource();
      // Apply the current region mix now that the engine exists
      if (currentRegion) audioEngine.setRegion(currentRegion, quality.isLowPower);
    }

    const t = state.clock.getElapsedTime();
    const cam = state.camera;

    // Listener follows camera
    audioEngine.updateListener(cam);

    // Doppler-ish engine pitch from camera speed
    if (delta > 0) {
      const speed = prevCamPos.distanceTo(cam.position) / delta;
      if (prevCamPos.lengthSq() > 0 || cam.position.lengthSq() === 0) {
        audioEngine.setEngineSpeed(speed);
      }
    }
    prevCamPos.copy(cam.position);

    // Whale panner tracks the whale's path (same formula as MarineLife.tsx)
    const whale = audioEngine.whaleSource;
    if (whale) {
      whale.setPosition(
        Math.sin(t * 0.05) * 150,
        40 + Math.sin(t * 0.2) * 5,
        Math.cos(t * 0.05) * 150
      );
    }

    // Whale call every 30-60s
    if (t >= nextWhaleCall.current) {
      audioEngine.playWhaleCall();
      nextWhaleCall.current = t + 30 + Math.random() * 30;
    }
  });

  return null;
}
