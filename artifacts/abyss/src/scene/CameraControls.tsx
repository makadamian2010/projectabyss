import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { useAbyssStore } from '../store/useAbyssStore';
import { getRoom } from './interiorRooms';
import { TOUR_STOPS } from './tourStops';
import { useQuality } from '../hooks/useQuality';

export function CameraControls() {
  const { camera } = useThree();
  const controlsRef = useRef<any>(null);
  const cameraPreset = useAbyssStore(s => s.cameraPreset);
  const currentRoom = useAbyssStore(s => s.currentRoom);
  const submarineRef = useAbyssStore(s => s.submarineRef);
  const tourActive = useAbyssStore(s => s.tourActive);
  const currentTourStop = useAbyssStore(s => s.currentTourStop);
  const tourProgress = useAbyssStore(s => s.tourProgress);
  const freeRoamActive = useAbyssStore(s => s.freeRoamActive);
  const quality = useQuality();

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
    
    // Tour mode takes precedence
    if (tourActive && !freeRoamActive) {
      const stop = TOUR_STOPS[currentTourStop];
      if (stop) {
        targetPos.set(
          subPos.x + stop.cameraOffset[0],
          subPos.y + stop.cameraOffset[1],
          subPos.z + stop.cameraOffset[2]
        );
        targetLook.set(
          subPos.x + stop.lookAtOffset[0],
          subPos.y + stop.lookAtOffset[1],
          subPos.z + stop.lookAtOffset[2]
        );
        
        // Smooth cinematic lerp
        camera.position.lerp(targetPos, 1.5 * delta);
        controlsRef.current.target.lerp(targetLook, 1.5 * delta);
        controlsRef.current.update();
      }
      return;
    }
    
    // Interior room mode
    const room = getRoom(currentRoom);
    if (room) {
      targetPos.set(subPos.x + room.camPos[0], subPos.y + room.camPos[1], subPos.z + room.camPos[2]);
      targetLook.set(subPos.x + room.lookAt[0], subPos.y + room.lookAt[1], subPos.z + room.lookAt[2]);

      camera.position.lerp(targetPos, 2.5 * delta);
      controlsRef.current.target.lerp(targetLook, 2.5 * delta);
      controlsRef.current.update();
      return;
    }

    // Free roam or preset mode
    const preset = presets[cameraPreset] || presets['Wide'];
    targetPos.set(subPos.x + preset.pos[0], subPos.y + preset.pos[1], subPos.z + preset.pos[2]);
    targetLook.set(subPos.x + preset.targetOffset[0], subPos.y + preset.targetOffset[1], subPos.z + preset.targetOffset[2]);

    camera.position.lerp(targetPos, 2 * delta);
    controlsRef.current.target.lerp(targetLook, 2 * delta);
    controlsRef.current.update();
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enableDamping={true}
      dampingFactor={quality.isTouch ? 0.1 : 0.05}
      rotateSpeed={quality.isTouch ? 0.7 : 1}
      zoomSpeed={quality.isTouch ? 0.8 : 1}
      minDistance={currentRoom ? 0.1 : 3}
      maxDistance={currentRoom ? 5 : 200}
      maxPolarAngle={Math.PI / 1.5}
      enabled={!tourActive || freeRoamActive}
      // Natural touch gestures: one-finger orbit, pinch to zoom,
      // two-finger drag to rotate/pan
      touches={{
        ONE: THREE.TOUCH.ROTATE,
        TWO: THREE.TOUCH.DOLLY_PAN,
      }}
    />
  );
}
