import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useAbyssStore } from '../store/useAbyssStore';

export function SubmarineArm() {
  const submarineRef = useAbyssStore(s => s.submarineRef);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const hatchRef = useRef<THREE.Mesh>(null);
  const lastCollected = useRef(0);
  const armAnimProgress = useRef(0);
  const hatchProgress = useRef(0);
  
  // Listen for collection events via cleanup stats changes
  const debrisCollected = useAbyssStore(s => s.cleanupStats.debrisCollected);
  
  useFrame((state, delta) => {
    // Trigger animation when debris count increases
    if (debrisCollected > lastCollected.current) {
      lastCollected.current = debrisCollected;
      armAnimProgress.current = 0;
      hatchProgress.current = 0;
    }
    
    // Arm extension animation (extends forward, then retracts)
    if (armAnimProgress.current < 2) {
      armAnimProgress.current += delta * 2;
      
      const extend = armAnimProgress.current < 1 
        ? armAnimProgress.current 
        : 2 - armAnimProgress.current;
      
      if (leftArmRef.current) {
        leftArmRef.current.position.x = 4 + extend * 2;
        leftArmRef.current.rotation.z = -0.3 - extend * 0.4;
      }
      
      if (rightArmRef.current) {
        rightArmRef.current.position.x = 4 + extend * 2;
        rightArmRef.current.rotation.z = -0.3 - extend * 0.4;
      }
    }
    
    // Hatch animation (opens, then closes)
    if (hatchProgress.current < 2) {
      hatchProgress.current += delta * 1.5;
      
      const open = hatchProgress.current < 1 
        ? hatchProgress.current 
        : 2 - hatchProgress.current;
      
      if (hatchRef.current) {
        hatchRef.current.position.y = -1.9 - open * 0.5;
      }
    }
  });
  
  return (
    <group>
      {/* Left Arm */}
      <group ref={leftArmRef} position={[4, -1.5, -1.5]} rotation={[0, 0.2, -0.3]}>
        <mesh position={[1, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.1, 0.1, 2, 8]} />
          <meshStandardMaterial color="#555555" metalness={0.7} roughness={0.3} />
        </mesh>
        <mesh position={[2, 0, 0]}>
          <sphereGeometry args={[0.15, 8, 8]} />
          <meshStandardMaterial color="#333333" />
        </mesh>
        <mesh position={[2.5, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.08, 0.08, 1, 8]} />
          <meshStandardMaterial color="#555555" metalness={0.7} roughness={0.3} />
        </mesh>
        {/* Claw */}
        <mesh position={[3, 0, 0.1]} rotation={[0, 0, 0.3]}>
          <boxGeometry args={[0.4, 0.05, 0.05]} />
          <meshStandardMaterial color="#444444" />
        </mesh>
        <mesh position={[3, 0, -0.1]} rotation={[0, 0, -0.3]}>
          <boxGeometry args={[0.4, 0.05, 0.05]} />
          <meshStandardMaterial color="#444444" />
        </mesh>
      </group>
      
      {/* Right Arm */}
      <group ref={rightArmRef} position={[4, -1.5, 1.5]} rotation={[0, -0.2, -0.3]}>
        <mesh position={[1, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.1, 0.1, 2, 8]} />
          <meshStandardMaterial color="#555555" metalness={0.7} roughness={0.3} />
        </mesh>
        <mesh position={[2, 0, 0]}>
          <sphereGeometry args={[0.15, 8, 8]} />
          <meshStandardMaterial color="#333333" />
        </mesh>
        <mesh position={[2.5, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.08, 0.08, 1, 8]} />
          <meshStandardMaterial color="#555555" metalness={0.7} roughness={0.3} />
        </mesh>
        {/* Claw */}
        <mesh position={[3, 0, 0.1]} rotation={[0, 0, 0.3]}>
          <boxGeometry args={[0.4, 0.05, 0.05]} />
          <meshStandardMaterial color="#444444" />
        </mesh>
        <mesh position={[3, 0, -0.1]} rotation={[0, 0, -0.3]}>
          <boxGeometry args={[0.4, 0.05, 0.05]} />
          <meshStandardMaterial color="#444444" />
        </mesh>
      </group>
      
      {/* Storage Hatch */}
      <mesh ref={hatchRef} position={[0, -1.9, 0]}>
        <boxGeometry args={[4, 0.2, 2.5]} />
        <meshStandardMaterial color="#111111" metalness={0.9} roughness={0.6} />
      </mesh>
    </group>
  );
}
