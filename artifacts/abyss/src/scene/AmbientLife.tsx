import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useAbyssStore } from '../store/useAbyssStore';

export function AmbientLife() {
  const submarineRef = useAbyssStore(s => s.submarineRef);
  const whaleRef = useRef<THREE.Group>(null);
  const jellyfishRefs = useRef<THREE.Group[]>([]);
  
  // Distant whale silhouette
  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    
    if (whaleRef.current) {
      // Slow, majestic pass overhead
      whaleRef.current.position.set(
        Math.sin(t * 0.03) * 200,
        60 + Math.sin(t * 0.1) * 10,
        Math.cos(t * 0.03) * 200
      );
      whaleRef.current.rotation.y = t * 0.03 + Math.PI / 2;
    }
    
    // Jellyfish drift
    jellyfishRefs.current.forEach((jelly, i) => {
      if (jelly) {
        jelly.position.y += Math.sin(t * 0.5 + i) * 0.01;
        jelly.rotation.y = t * 0.1 + i;
        
        // Pulse bell
        jelly.scale.y = 1 + Math.sin(t * 2 + i) * 0.1;
      }
    });
  });
  
  const jellyfishPositions = useMemo(() => {
    return Array.from({ length: 30 }).map(() => ({
      pos: [
        (Math.random() - 0.5) * 600,
        -50 + Math.random() * 100,
        (Math.random() - 0.5) * 600,
      ] as [number, number, number],
      scale: 0.5 + Math.random() * 2.0,
      hue: 0.5 + Math.random() * 0.2,
    }));
  }, []);
  
  const fishSchoolPositions = useMemo(() => {
    return Array.from({ length: 15 }).map(() => ({
      centerX: (Math.random() - 0.5) * 700,
      centerY: -50 + Math.random() * 80,
      centerZ: (Math.random() - 0.5) * 700,
      count: 15 + Math.floor(Math.random() * 20),
    }));
  }, []);
  
  return (
    <group>
      {/* Distant whale silhouette */}
      <group ref={whaleRef}>
        <mesh castShadow>
          <capsuleGeometry args={[3, 15, 16, 32]} />
          <meshStandardMaterial
            color="#0a1a2a"
            emissive="#0a1a2a"
            emissiveIntensity={0.1}
            transparent
            opacity={0.6}
          />
        </mesh>
        {/* Tail */}
        <mesh position={[0, -8, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <coneGeometry args={[4, 5, 3]} />
          <meshStandardMaterial
            color="#0a1a2a"
            transparent
            opacity={0.5}
          />
        </mesh>
      </group>
      
      {/* Jellyfish */}
      {jellyfishPositions.map((jelly, i) => (
        <group
          key={`jellyfish-${i}`}
          ref={el => { if (el) jellyfishRefs.current[i] = el; }}
          position={jelly.pos}
          scale={jelly.scale}
        >
          {/* Bell */}
          <mesh>
            <sphereGeometry args={[1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial
              color={new THREE.Color().setHSL(jelly.hue, 0.7, 0.5)}
              transparent
              opacity={0.6}
              emissive={new THREE.Color().setHSL(jelly.hue, 0.8, 0.3)}
              emissiveIntensity={0.4}
            />
          </mesh>
          {/* Tentacles */}
          {Array.from({ length: 8 }).map((_, j) => {
            const angle = (j / 8) * Math.PI * 2;
            const x = Math.cos(angle) * 0.6;
            const z = Math.sin(angle) * 0.6;
            return (
              <mesh key={`tentacle-${j}`} position={[x, -1, z]}>
                <cylinderGeometry args={[0.02, 0.01, 3, 4]} />
                <meshStandardMaterial
                  color={new THREE.Color().setHSL(jelly.hue, 0.6, 0.4)}
                  transparent
                  opacity={0.7}
                />
              </mesh>
            );
          })}
        </group>
      ))}
      
      {/* Small ambient fish schools in distance */}
      {fishSchoolPositions.map((school, i) => (
        <SchoolOfFish
          key={`school-${i}`}
          centerX={school.centerX}
          centerY={school.centerY}
          centerZ={school.centerZ}
          count={school.count}
        />
      ))}
    </group>
  );
}

const dummyFish = new THREE.Object3D();
const tempCenterVec = new THREE.Vector3();
const tempCenterForce = new THREE.Vector3();
const forwardVec = new THREE.Vector3(0, 0, 1);
const tempVel = new THREE.Vector3();

function SchoolOfFish({ centerX, centerY, centerZ, count }: { centerX: number, centerY: number, centerZ: number, count: number }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  
  const fishData = useMemo(() => {
    return Array.from({ length: count }).map(() => ({
      pos: new THREE.Vector3(
        centerX + (Math.random() - 0.5) * 15,
        centerY + (Math.random() - 0.5) * 8,
        centerZ + (Math.random() - 0.5) * 15
      ),
      vel: new THREE.Vector3(
        (Math.random() - 0.5) * 0.05,
        (Math.random() - 0.5) * 0.02,
        (Math.random() - 0.5) * 0.05
      ),
    }));
  }, [centerX, centerY, centerZ, count]);
  
  useFrame(() => {
    if (!meshRef.current) return;
    
    tempCenterVec.set(centerX, centerY, centerZ);
    
    fishData.forEach((fish, i) => {
      tempCenterForce.copy(tempCenterVec).sub(fish.pos).normalize().multiplyScalar(0.005);
      fish.vel.add(tempCenterForce);
      fish.vel.clampLength(0.03, 0.1);
      fish.pos.add(fish.vel);
      
      dummyFish.position.copy(fish.pos);
      tempVel.copy(fish.vel).normalize();
      dummyFish.quaternion.setFromUnitVectors(forwardVec, tempVel);
      dummyFish.scale.setScalar(0.5);
      dummyFish.updateMatrix();
      meshRef.current!.setMatrixAt(i, dummyFish.matrix);
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
  });
  
  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
      <coneGeometry args={[0.15, 0.4, 4]} />
      <meshStandardMaterial color="#a0a0a0" metalness={0.6} roughness={0.4} />
    </instancedMesh>
  );
}
