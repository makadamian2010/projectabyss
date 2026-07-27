import { useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useAbyssStore } from '../store/useAbyssStore';
import { SubmarineInterior } from './SubmarineInterior';
import { SubmarineArm } from './SubmarineArm';
import { getTerrainHeight } from './terrain';

const tempToCenter = new THREE.Vector3();
const tempClampVec = new THREE.Vector3();

export function Submarine() {
  const groupRef = useRef<THREE.Group>(null);
  const setSubmarineRef = useAbyssStore(s => s.setSubmarineRef);
  const currentRoom = useAbyssStore(s => s.currentRoom);
  const setCurrentRoom = useAbyssStore(s => s.setCurrentRoom);
  const freeRoamActive = useAbyssStore(s => s.freeRoamActive);
  const freeCamActive = useAbyssStore(s => s.freeCamActive);
  const submarineMovement = useAbyssStore(s => s.submarineMovement);
  const lightsRef = useRef<THREE.Mesh[]>([]);
  
  // Store heading and velocity for WASD movement
  const heading = useRef(0);
  const velocity = useRef(new THREE.Vector3(0, 0, 0));

  useEffect(() => {
    if (groupRef.current) {
      setSubmarineRef(groupRef);
    }
  }, [setSubmarineRef]);

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    if (!groupRef.current) return;
    
    if (freeRoamActive && !freeCamActive) {
      // WASD-driven movement
      const movement = submarineMovement;
      
      // Turn
      heading.current += movement.turn * delta * 1.2;
      
      // Forward/backward along heading. The submarine model's nose points +X,
      // and rotation.y = heading rotates +X to (cos h, 0, -sin h).
      const speed = movement.forward * 8 * delta;
      velocity.current.x += Math.cos(heading.current) * speed;
      velocity.current.z += -Math.sin(heading.current) * speed;
      
      // Depth
      velocity.current.y += movement.depth * 6 * delta;
      
      // Apply damping
      velocity.current.multiplyScalar(0.98);
      
      // World boundary dampening
      const WORLD_RADIUS = 380;
      const distFromCenter = Math.sqrt(
        groupRef.current.position.x * groupRef.current.position.x + 
        groupRef.current.position.z * groupRef.current.position.z
      );
      
      if (distFromCenter > WORLD_RADIUS - 50) {
        // Approaching boundary - apply soft redirect force toward center
        const distanceOverBoundary = distFromCenter - (WORLD_RADIUS - 50);
        const dampFactor = Math.min(distanceOverBoundary / 50, 1); // 0 to 1
        
        // Direction from sub to world center
        tempToCenter.set(
          -groupRef.current.position.x,
          0,
          -groupRef.current.position.z
        ).normalize();
        
        // Apply damping to velocity
        velocity.current.multiplyScalar(1 - dampFactor * 0.15);
        
        // Add gentle force toward center
        velocity.current.add(tempToCenter.multiplyScalar(dampFactor * 0.3 * delta));
      }
      
      // Update position
      groupRef.current.position.add(velocity.current);
      
      // Hard clamp as final safety (should rarely trigger with smooth dampening)
      const finalDist = Math.sqrt(
        groupRef.current.position.x * groupRef.current.position.x + 
        groupRef.current.position.z * groupRef.current.position.z
      );
      if (finalDist > WORLD_RADIUS) {
        tempClampVec.set(
          groupRef.current.position.x,
          0,
          groupRef.current.position.z
        ).normalize().multiplyScalar(WORLD_RADIUS);
        
        groupRef.current.position.x = tempClampVec.x;
        groupRef.current.position.z = tempClampVec.z;
        velocity.current.multiplyScalar(0.5); // Slow down
      }
      
      // Banking/pitching based on movement
      groupRef.current.rotation.y = heading.current;
      groupRef.current.rotation.z = -movement.turn * 0.15;
      groupRef.current.rotation.x = -movement.forward * 0.08 + Math.sin(t * 0.4) * 0.01;
      
      // Subtle float on top of movement (applied BEFORE the terrain clamp
      // so the bob can never push the hull below the sea floor)
      groupRef.current.position.y += Math.sin(t * 0.5) * 0.1;
      
      // Clamp depth — final authority on Y each frame
      const minHeight = getTerrainHeight(groupRef.current.position.x, groupRef.current.position.z) + 3;
      groupRef.current.position.y = Math.max(minHeight, Math.min(50, groupRef.current.position.y));
      
      // Stop downward velocity if we hit the sea floor
      if (groupRef.current.position.y <= minHeight + 0.1 && velocity.current.y < 0) {
        velocity.current.y = 0;
      }
    } else if (!freeRoamActive) {
      // Gentle idle float animation at origin before free roam
      groupRef.current.position.y = Math.sin(t * 0.5) * 0.3 + 5;
      groupRef.current.rotation.z = Math.sin(t * 0.3) * 0.01;
      groupRef.current.rotation.x = Math.sin(t * 0.4) * 0.02;
    } else if (freeCamActive) {
      // Free roam is active but free cam is on, float gently in place
      // Store a base Y if we haven't already, but to avoid allocations we just add a tiny sine delta
      // Actually, since we only need a relative float, we can just apply a small rotation
      groupRef.current.rotation.z = -submarineMovement.turn * 0.15 + Math.sin(t * 0.3) * 0.01;
      groupRef.current.rotation.x = -submarineMovement.forward * 0.08 + Math.sin(t * 0.4) * 0.02;
    }
    
    // Blink nav lights
    lightsRef.current.forEach((light, i) => {
      if (light && light.material) {
        (light.material as THREE.MeshStandardMaterial).emissiveIntensity = Math.abs(Math.sin(t * 3 + i * Math.PI)) * 2;
      }
    });
  });

  return (
    <group
      ref={groupRef}
      position={[0, 5, 0]}
      onClick={(e) => {
        // Clicking the sub from outside flies the camera into the hull
        if (!currentRoom) {
          e.stopPropagation();
          setCurrentRoom('bridge');
        }
      }}
      onPointerOver={() => { if (!currentRoom) document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { document.body.style.cursor = 'default'; }}
    >
      {/* Interior rooms (visible once the camera clips inside the hull) */}
      <SubmarineInterior />
      
      {/* Robotic Arms and Hatch */}
      <SubmarineArm />
      
      {/* Main Hull */}
      <mesh rotation={[Math.PI / 2, 0, Math.PI / 2]}>
        <capsuleGeometry args={[2, 12, 16, 32]} />
        <meshStandardMaterial color="#1a1a2e" metalness={0.8} roughness={0.4} />
      </mesh>

      {/* Observation Dome (Front) */}
      <mesh position={[7.5, 0, 0]}>
        <sphereGeometry args={[1.8, 32, 32, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshPhysicalMaterial 
          color="#aaffff" 
          transmission={0.9} 
          roughness={0.1} 
          metalness={0.1} 
          thickness={0.5} 
          transparent={true} 
          opacity={0.6}
        />
      </mesh>
      
      {/* Cockpit interior simple representation */}
      <mesh position={[6.5, -0.5, 0]}>
        <boxGeometry args={[1.5, 0.5, 1.5]} />
        <meshStandardMaterial color="#333333" />
      </mesh>

      {/* Thrusters (Rear) */}
      {[-1, 1].map((z, i) => (
        <group key={`thruster-group-${i}`} position={[-6, 0, z * 2.5]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.8, 1, 3, 16]} />
            <meshStandardMaterial color="#111111" metalness={0.9} roughness={0.2} />
          </mesh>
          <mesh position={[-1.5, 0, 0]}>
            <sphereGeometry args={[0.6, 16, 16]} />
            <meshBasicMaterial color="#00E5FF" transparent opacity={0.8} />
          </mesh>
          <pointLight position={[-1.5, 0, 0]} color="#00E5FF" intensity={2} distance={10} />
        </group>
      ))}

      {/* Top Fin / Antenna */}
      <mesh position={[-3, 2.5, 0]}>
        <boxGeometry args={[3, 1.5, 0.2]} />
        <meshStandardMaterial color="#1a1a2e" metalness={0.8} roughness={0.4} />
      </mesh>

      {/* Sonar Array (Sides) */}
      {[-1, 1].map((z, i) => (
        <group key={`sonar-${i}`} position={[2, -0.5, z * 2]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.3, 0.3, 0.5, 16]} />
            <meshStandardMaterial color="#333333" metalness={0.6} roughness={0.7} />
          </mesh>
        </group>
      ))}

      {/* Navigation Lights */}
      <mesh ref={el => { if (el) lightsRef.current[0] = el; }} position={[6, 2, 0]}>
        <sphereGeometry args={[0.1, 8, 8]} />
        <meshStandardMaterial color="#ff0000" emissive="#ff0000" emissiveIntensity={2} />
      </mesh>
      <mesh ref={el => { if (el) lightsRef.current[1] = el; }} position={[-5, -1.8, 0]}>
        <sphereGeometry args={[0.1, 8, 8]} />
        <meshStandardMaterial color="#00ff00" emissive="#00ff00" emissiveIntensity={2} />
      </mesh>

    </group>
  );
}
