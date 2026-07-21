import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const dummyFish = new THREE.Object3D();
const tempCenterVec = new THREE.Vector3(-180, -35, -120);
const tempCenterForce = new THREE.Vector3();
const forwardVec = new THREE.Vector3(0, 0, 1);
const tempVel = new THREE.Vector3();

export function Shipwreck() {
  const fishSchoolRef = useRef<THREE.InstancedMesh>(null);
  const seaweedRefs = useRef<THREE.Group[]>([]);
  
  // Fish school swimming through the wreck
  const fishData = useMemo(() => {
    return Array.from({ length: 40 }).map(() => ({
      pos: new THREE.Vector3(
        -180 + (Math.random() - 0.5) * 30,
        -40 + Math.random() * 20,
        -120 + (Math.random() - 0.5) * 30
      ),
      vel: new THREE.Vector3(
        (Math.random() - 0.5) * 0.1,
        (Math.random() - 0.5) * 0.05,
        (Math.random() - 0.5) * 0.1
      ),
      phase: Math.random() * Math.PI * 2,
    }));
  }, []);
  
  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    
    // Animate fish
    if (fishSchoolRef.current) {
      fishData.forEach((fish, i) => {
        // Orbit the wreck
        tempCenterForce.copy(tempCenterVec).sub(fish.pos).normalize().multiplyScalar(0.008);
        fish.vel.add(tempCenterForce);
        fish.vel.clampLength(0.05, 0.15);
        fish.pos.add(fish.vel);
        
        dummyFish.position.copy(fish.pos);
        tempVel.copy(fish.vel).normalize();
        dummyFish.quaternion.setFromUnitVectors(forwardVec, tempVel);
        dummyFish.scale.setScalar(0.8);
        dummyFish.updateMatrix();
        fishSchoolRef.current!.setMatrixAt(i, dummyFish.matrix);
      });
      fishSchoolRef.current.instanceMatrix.needsUpdate = true;
    }
    
    // Animate seaweed
    seaweedRefs.current.forEach((group, i) => {
      if (group) {
        group.rotation.x = Math.sin(t * 0.5 + i) * 0.15;
        group.rotation.z = Math.cos(t * 0.4 + i * 0.5) * 0.1;
      }
    });
  });
  
  return (
    <group position={[-180, -35, -120]}>
      {/* Hull - broken in half */}
      <group>
        {/* Front section */}
        <mesh position={[10, 0, 0]} rotation={[0, 0, 0.15]}>
          <boxGeometry args={[25, 8, 12]} />
          <meshStandardMaterial color="#3a2a1a" roughness={0.95} metalness={0.3} />
        </mesh>
        
        {/* Rear section - tilted down */}
        <mesh position={[-12, -3, 0]} rotation={[0, 0, -0.2]}>
          <boxGeometry args={[20, 8, 12]} />
          <meshStandardMaterial color="#3a2a1a" roughness={0.95} metalness={0.3} />
        </mesh>
        
        {/* Broken deck */}
        <mesh position={[0, 4.5, 0]} rotation={[0, 0, 0.1]}>
          <boxGeometry args={[40, 0.5, 10]} />
          <meshStandardMaterial color="#2a1a0a" roughness={0.9} />
        </mesh>
        
        {/* Mast - fallen */}
        <mesh position={[5, 2, 8]} rotation={[0, 0, Math.PI / 3]}>
          <cylinderGeometry args={[0.4, 0.6, 20, 12]} />
          <meshStandardMaterial color="#4a3a2a" roughness={0.9} />
        </mesh>
        
        {/* Ship wheel */}
        <mesh position={[-8, 5, 0]} rotation={[0, Math.PI / 4, 0]}>
          <torusGeometry args={[1.2, 0.2, 8, 8]} />
          <meshStandardMaterial color="#5a4a3a" roughness={0.8} metalness={0.4} />
        </mesh>
        
        {/* Anchor */}
        <mesh position={[15, -3, -5]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.5, 0.3, 8, 6]} />
          <meshStandardMaterial color="#2a2a2a" roughness={0.9} metalness={0.5} />
        </mesh>
        <mesh position={[15, -6, -5]}>
          <boxGeometry args={[0.5, 4, 0.5]} />
          <meshStandardMaterial color="#2a2a2a" roughness={0.9} metalness={0.5} />
        </mesh>
      </group>
      
      {/* Coral growth on the wreck */}
      {Array.from({ length: 25 }).map((_, i) => {
        const angle = (i / 25) * Math.PI * 2;
        const radius = 6 + Math.random() * 8;
        const x = Math.cos(angle) * radius;
        const z = Math.sin(angle) * radius;
        
        return (
          <mesh
            key={`wreck-coral-${i}`}
            position={[x, -4 + Math.random() * 8, z]}
            rotation={[Math.random() * Math.PI, Math.random() * Math.PI * 2, Math.random() * Math.PI]}
            scale={[0.5 + Math.random() * 0.8, 1 + Math.random() * 2, 0.5 + Math.random() * 0.8]}
          >
            <coneGeometry args={[1, 2, 6]} />
            <meshStandardMaterial
              color={new THREE.Color().setHSL(0.05 + Math.random() * 0.1, 0.6, 0.35)}
              roughness={0.8}
            />
          </mesh>
        );
      })}
      
      {/* Seaweed on wreck */}
      {Array.from({ length: 15 }).map((_, i) => {
        const angle = (i / 15) * Math.PI * 2;
        const radius = 5 + Math.random() * 6;
        const x = Math.cos(angle) * radius;
        const z = Math.sin(angle) * radius;
        
        return (
          <group
            key={`wreck-seaweed-${i}`}
            ref={el => { if (el) seaweedRefs.current[i] = el; }}
            position={[x, -4, z]}
          >
            <mesh>
              <cylinderGeometry args={[0.1, 0.15, 6 + Math.random() * 4, 8]} />
              <meshStandardMaterial color="#1a3a1a" roughness={0.9} />
            </mesh>
          </group>
        );
      })}
      
      {/* Fish school */}
      <instancedMesh
        ref={fishSchoolRef}
        args={[undefined, undefined, fishData.length]}
      >
        <coneGeometry args={[0.2, 0.6, 4]} />
        <meshStandardMaterial color="#c0c0c0" metalness={0.7} roughness={0.3} />
      </instancedMesh>
      
      {/* Treasure chest (easter egg) */}
      <group position={[-15, -3, 3]} rotation={[0, 0.3, 0]}>
        <mesh>
          <boxGeometry args={[2, 1.5, 1.2]} />
          <meshStandardMaterial color="#4a3a1a" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.8, 0.6]} rotation={[-0.3, 0, 0]}>
          <boxGeometry args={[2, 0.2, 1.2]} />
          <meshStandardMaterial color="#5a4a2a" roughness={0.8} />
        </mesh>
      </group>
    </group>
  );
}
