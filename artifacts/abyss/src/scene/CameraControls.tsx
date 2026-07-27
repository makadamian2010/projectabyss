import { useRef, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { useAbyssStore } from '../store/useAbyssStore';
import { getRoom } from './interiorRooms';
import { TOUR_STOPS } from './tourStops';
import { useQuality } from '../hooks/useQuality';
import { getTerrainHeight } from './terrain';

const tempToCenter = new THREE.Vector3();
const tempClampVec = new THREE.Vector3();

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
  const freeCamActive = useAbyssStore(s => s.freeCamActive);
  const submarineMovement = useAbyssStore(s => s.submarineMovement);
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
  
  // Free cam state
  const heading = useRef(0);
  const velocity = useRef(new THREE.Vector3(0, 0, 0));
  const freeCamPos = useRef(new THREE.Vector3(0, 0, 0));
  const freeCamInitialized = useRef(false);

  // Initialize free cam position from current camera position when toggled on
  useEffect(() => {
    if (freeCamActive) {
      freeCamPos.current.copy(camera.position);
      freeCamInitialized.current = true;
      // Extract heading from camera rotation
      const euler = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ');
      heading.current = euler.y;
      velocity.current.set(0, 0, 0);
    } else {
      freeCamInitialized.current = false;
    }
  }, [freeCamActive, camera]);

  useFrame((state, delta) => {
    if (!submarineRef?.current || !controlsRef.current) return;

    // Free Cam mode
    if (freeRoamActive && freeCamActive && freeCamInitialized.current) {
      const movement = submarineMovement;
      
      // Turn
      heading.current -= movement.turn * delta * 1.5;
      
      // Forward/backward
      const speed = movement.forward * 12 * delta;
      
      // Calculate forward direction based on heading
      // In Three.js, -Z is forward. When heading is 0, we move along -Z.
      const dirX = Math.sin(heading.current);
      const dirZ = -Math.cos(heading.current);
      
      velocity.current.x += dirX * speed;
      velocity.current.z += dirZ * speed;
      
      // Depth
      velocity.current.y += movement.depth * 8 * delta;
      
      // Apply damping
      velocity.current.multiplyScalar(0.95);
      
      // Update theoretical position
      freeCamPos.current.add(velocity.current);
      
      // Clamp to world boundaries
      const WORLD_RADIUS = 380;
      const distFromCenter = Math.sqrt(
        freeCamPos.current.x * freeCamPos.current.x + 
        freeCamPos.current.z * freeCamPos.current.z
      );
      
      if (distFromCenter > WORLD_RADIUS) {
        tempClampVec.set(
          freeCamPos.current.x,
          0,
          freeCamPos.current.z
        ).normalize().multiplyScalar(WORLD_RADIUS);
        
        freeCamPos.current.x = tempClampVec.x;
        freeCamPos.current.z = tempClampVec.z;
        velocity.current.x *= 0.5;
        velocity.current.z *= 0.5;
      }
      
      // Clamp depth
      const minHeight = getTerrainHeight(freeCamPos.current.x, freeCamPos.current.z) + 2;
      
      if (freeCamPos.current.y < minHeight) {
        freeCamPos.current.y = minHeight;
        if (velocity.current.y < 0) velocity.current.y = 0;
      }
      
      if (freeCamPos.current.y > 50) {
        freeCamPos.current.y = 50;
        if (velocity.current.y > 0) velocity.current.y = 0;
      }
      
      // Update camera
      camera.position.copy(freeCamPos.current);
      
      // Look forward
      targetLook.set(
        freeCamPos.current.x + Math.sin(heading.current) * 10,
        freeCamPos.current.y, // Keep view level — no pitch when moving forward/back
        freeCamPos.current.z - Math.cos(heading.current) * 10
      );
      
      controlsRef.current.target.copy(targetLook);
      controlsRef.current.update();
      
      // We manually update camera rotation to avoid gimbal lock issues with OrbitControls
      // while preserving its target behavior
      camera.lookAt(targetLook);
      return;
    }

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
      enabled={(!tourActive || freeRoamActive) && !freeCamActive}
      // Natural touch gestures: one-finger orbit, pinch to zoom,
      // two-finger drag to rotate/pan
      touches={{
        ONE: THREE.TOUCH.ROTATE,
        TWO: THREE.TOUCH.DOLLY_PAN,
      }}
    />
  );
}
