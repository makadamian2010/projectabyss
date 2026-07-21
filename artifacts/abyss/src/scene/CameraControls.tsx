import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { useAbyssStore } from '../store/useAbyssStore';

export function CameraControls() {
  const { camera } = useThree();
  const controlsRef = useRef<any>(null);
  const cameraPreset = useAbyssStore(s => s.cameraPreset);
  const submarineRef = useAbyssStore(s => s.submarineRef);

  const presets: Record<string, { pos: [number, number, number], targetOffset: [number, number, number] }> = {
    'Front': { pos: [30, 2, 0], targetOffset: [0, 0, 0] },
    'Rear': { pos: [-30, 2, 0], targetOffset: [0, 0, 0] },
    'Top': { pos: [0, 50, 0], targetOffset: [0, 0, 0] },
    'Cockpit': { pos: [6, 0.5, 0], targetOffset: [20, -5, 0] },
    'Observation Dome': { pos: [9, 0.5, 0], targetOffset: [100, 0, 0] },
    'Thrusters': { pos: [-12, 2, 5], targetOffset: [-5, 0, 0] },
    'Drone Bay': { pos: [-5, -5, 6], targetOffset: [0, 0, 0] },
    'Wide': { pos: [40, 15, 40], targetOffset: [0, 0, 0] },
  };

  const targetPos = new THREE.Vector3();
  const targetLook = new THREE.Vector3();

  useFrame((state, delta) => {
    if (!submarineRef?.current || !controlsRef.current) return;

    const subPos = submarineRef.current.position;
    const preset = presets[cameraPreset] || presets['Wide'];

    // If cockpit/observation, we attach strictly to submarine
    if (cameraPreset === 'Cockpit' || cameraPreset === 'Observation Dome') {
      targetPos.set(subPos.x + preset.pos[0], subPos.y + preset.pos[1], subPos.z + preset.pos[2]);
      targetLook.set(subPos.x + preset.targetOffset[0], subPos.y + preset.targetOffset[1], subPos.z + preset.targetOffset[2]);
    } else {
      // Relative offset
      targetPos.set(subPos.x + preset.pos[0], subPos.y + preset.pos[1], subPos.z + preset.pos[2]);
      targetLook.set(subPos.x + preset.targetOffset[0], subPos.y + preset.targetOffset[1], subPos.z + preset.targetOffset[2]);
    }

    camera.position.lerp(targetPos, 2 * delta);
    controlsRef.current.target.lerp(targetLook, 2 * delta);
    controlsRef.current.update();
  });

  return (
    <OrbitControls 
      ref={controlsRef}
      enableDamping={true}
      dampingFactor={0.05}
      minDistance={3}
      maxDistance={200}
      maxPolarAngle={Math.PI / 1.5}
    />
  );
}
