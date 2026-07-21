import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const dummyFish = new THREE.Object3D();
const tempCenterVec = new THREE.Vector3(200, -38, -150);
const tempCenterForce = new THREE.Vector3();
const forwardVec = new THREE.Vector3(0, 0, 1);
const tempVel = new THREE.Vector3();

export function CrashedPlane() {
  const fishSchoolRef = useRef<THREE.InstancedMesh>(null);
  
  // Fish swimming through the fuselage
  const fishData = useMemo(() => {
    return Array.from({ length: 30 }).map(() => ({
      pos: new THREE.Vector3(
        200 + (Math.random() - 0.5) * 25,
        -42 + Math.random() * 12,
        -150 + (Math.random() - 0.5) * 25
      ),
      vel: new THREE.Vector3(
        (Math.random() - 0.5) * 0.1,
        (Math.random() - 0.5) * 0.05,
        (Math.random() - 0.5) * 0.1
      ),
    }));
  }, []);
  
  useFrame(() => {
    if (fishSchoolRef.current) {
      fishData.forEach((fish, i) => {
        // Circle around the plane
        tempCenterForce.copy(tempCenterVec).sub(fish.pos).normalize().multiplyScalar(0.01);
        fish.vel.add(tempCenterForce);
        fish.vel.clampLength(0.06, 0.18);
        fish.pos.add(fish.vel);
        
        dummyFish.position.copy(fish.pos);
        tempVel.copy(fish.vel).normalize();
        dummyFish.quaternion.setFromUnitVectors(forwardVec, tempVel);
        dummyFish.scale.setScalar(0.7);
        dummyFish.updateMatrix();
        fishSchoolRef.current!.setMatrixAt(i, dummyFish.matrix);
      });
      fishSchoolRef.current.instanceMatrix.needsUpdate = true;
    }
  });
  
  return (
    <group position={[200, -38, -150]} rotation={[0, -0.5, 0.2]}>
      {/* Fuselage - broken into sections */}
      <mesh position={[0, 0, 0]}>
        <cylinderGeometry args={[2, 2, 20, 16]} />
        <meshStandardMaterial color="#4a4a5a" roughness={0.9} metalness={0.4} />
      </mesh>
      
      {/* Nose cone - detached */}
      <mesh position={[3, 1, 12]} rotation={[0.3, 0, 0]}>
        <coneGeometry args={[2, 4, 16]} />
        <meshStandardMaterial color="#3a3a4a" roughness={0.85} metalness={0.5} />
      </mesh>
      
      {/* Tail section */}
      <mesh position={[0, 0, -12]}>
        <cylinderGeometry args={[1.8, 1.5, 8, 16]} />
        <meshStandardMaterial color="#4a4a5a" roughness={0.9} metalness={0.4} />
      </mesh>
      
      {/* Vertical stabilizer */}
      <mesh position={[0, 3, -14]} rotation={[0, 0, 0]}>
        <boxGeometry args={[0.3, 5, 3]} />
        <meshStandardMaterial color="#5a5a6a" roughness={0.85} metalness={0.5} />
      </mesh>
      
      {/* Wing - left (mostly buried) */}
      <mesh position={[-8, -2, 0]} rotation={[0, 0, 0.8]}>
        <boxGeometry args={[15, 0.4, 4]} />
        <meshStandardMaterial color="#5a5a6a" roughness={0.9} metalness={0.4} />
      </mesh>
      
      {/* Wing - right (broken off) */}
      <mesh position={[6, -1, 2]} rotation={[0.3, -0.6, -0.4]}>
        <boxGeometry args={[12, 0.4, 4]} />
        <meshStandardMaterial color="#5a5a6a" roughness={0.9} metalness={0.4} />
      </mesh>
      
      {/* Engine nacelles */}
      {[-1, 1].map((side, i) => (
        <group key={`engine-${i}`} position={[side * 8, -1.5, 1]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[1.2, 1.5, 4, 12]} />
            <meshStandardMaterial color="#2a2a3a" roughness={0.85} metalness={0.6} />
          </mesh>
        </group>
      ))}
      
      {/* Windows (covered with algae) */}
      {Array.from({ length: 12 }).map((_, i) => {
        const z = 8 - i * 1.8;
        return (
          <mesh key={`window-${i}`} position={[2.1, 0.5 + Math.sin(i) * 0.1, z]}>
            <circleGeometry args={[0.4, 8]} />
            <meshStandardMaterial
              color="#1a3a3a"
              roughness={0.6}
              metalness={0.3}
              transparent
              opacity={0.7}
            />
          </mesh>
        );
      })}
      
      {/* Coral growth on plane */}
      {Array.from({ length: 20 }).map((_, i) => {
        const angle = (i / 20) * Math.PI * 2;
        const radius = 2.2 + Math.random() * 1;
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius;
        const z = -8 + Math.random() * 16;
        
        return (
          <mesh
            key={`plane-coral-${i}`}
            position={[x, y, z]}
            rotation={[Math.random() * Math.PI, Math.random() * Math.PI * 2, Math.random() * Math.PI]}
            scale={[0.4 + Math.random() * 0.6, 0.8 + Math.random() * 1.5, 0.4 + Math.random() * 0.6]}
          >
            <coneGeometry args={[1, 2, 6]} />
            <meshStandardMaterial
              color={new THREE.Color().setHSL(0.55 + Math.random() * 0.1, 0.5, 0.4)}
              roughness={0.85}
            />
          </mesh>
        );
      })}
      
      {/* Sand mounds burying parts of the plane */}
      <mesh position={[-5, -3, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <coneGeometry args={[8, 3, 8]} />
        <meshStandardMaterial color="#4a4a3a" roughness={0.95} />
      </mesh>
      <mesh position={[3, -2.5, -5]} rotation={[-Math.PI / 2, 0, 0.5]}>
        <coneGeometry args={[6, 2.5, 8]} />
        <meshStandardMaterial color="#4a4a3a" roughness={0.95} />
      </mesh>
      
      {/* Fish school */}
      <instancedMesh
        ref={fishSchoolRef}
        args={[undefined, undefined, fishData.length]}
      >
        <coneGeometry args={[0.2, 0.6, 4]} />
        <meshStandardMaterial color="#d0d0d0" metalness={0.8} roughness={0.2} />
      </instancedMesh>
      
      {/* Pilot's seat (visible through broken section) */}
      <mesh position={[0, 0.5, 6]}>
        <boxGeometry args={[1.2, 1.5, 1]} />
        <meshStandardMaterial color="#2a2a2a" roughness={0.8} />
      </mesh>
    </group>
  );
}
