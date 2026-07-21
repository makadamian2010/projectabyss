import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getRegionAt } from './regions';

// Seeded random
function seededRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 9301 + 49297) % 233280;
    return state / 233280;
  };
}

const dummyFish = new THREE.Object3D();
const forwardVec = new THREE.Vector3(0, 0, 1);
const tempVel = new THREE.Vector3();

export function BioluminescentLife() {
  const plantRefs = useRef<THREE.Mesh[]>([]);
  const reefFishRef = useRef<THREE.InstancedMesh>(null);
  
  const bioData = useMemo(() => {
    const rand = seededRandom(999);
    const plants: Array<{ pos: THREE.Vector3; scale: number; color: THREE.Color; phase: number }> = [];
    const reefFish: Array<{ pos: THREE.Vector3; vel: THREE.Vector3; color: THREE.Color }> = [];
    
    const gridSize = 18;
    const worldRadius = 350;
    
    for (let x = -worldRadius; x < worldRadius; x += gridSize) {
      for (let z = -worldRadius; z < worldRadius; z += gridSize) {
        const distFromCenter = Math.sqrt(x * x + z * z);
        if (distFromCenter > 340) continue;
        
        const region = getRegionAt(x, z);
        const localRand = () => rand();
        
        const offsetX = x + (localRand() - 0.5) * gridSize * 0.7;
        const offsetZ = z + (localRand() - 0.5) * gridSize * 0.7;
        
        // Bioluminescent plants (bioluminescent zone + deep areas)
        if ((region.id === 'bioluminescent-zone' || region.bioluminescence > 0.5) && localRand() < 0.25) {
          plants.push({
            pos: new THREE.Vector3(offsetX, -49.5, offsetZ),
            scale: 0.8 + localRand() * 1.5,
            color: new THREE.Color().setHSL(0.5 + localRand() * 0.2, 0.9, 0.5),
            phase: localRand() * Math.PI * 2,
          });
        }
        
        // Small reef fish near coral
        if (region.terrainType === 'coral' && localRand() < 0.15) {
          reefFish.push({
            pos: new THREE.Vector3(
              offsetX + (localRand() - 0.5) * 5,
              -45 + localRand() * 5,
              offsetZ + (localRand() - 0.5) * 5
            ),
            vel: new THREE.Vector3(
              (localRand() - 0.5) * 0.05,
              (localRand() - 0.5) * 0.02,
              (localRand() - 0.5) * 0.05
            ),
            color: new THREE.Color().setHSL(localRand(), 0.8, 0.6),
          });
        }
      }
    }
    
    return { plants, reefFish };
  }, []);
  
  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    
    // Animate bioluminescent plants pulsing
    plantRefs.current.forEach((plant, i) => {
      if (plant) {
        const data = bioData.plants[i];
        const pulse = 0.6 + Math.sin(t * 1.5 + data.phase) * 0.4;
        (plant.material as THREE.MeshStandardMaterial).emissiveIntensity = pulse;
        plant.rotation.x = Math.sin(t * 0.5 + data.phase) * 0.1;
        plant.rotation.z = Math.cos(t * 0.4 + data.phase) * 0.08;
      }
    });
    
    // Animate reef fish
    if (reefFishRef.current) {
      bioData.reefFish.forEach((fish, i) => {
        // Simple bobbing and drifting
        fish.pos.x += fish.vel.x;
        fish.pos.y += Math.sin(t * 2 + i) * 0.005;
        fish.pos.z += fish.vel.z;
        
        // Keep within bounds of spawn area
        if (Math.abs(fish.pos.x) > 350) fish.vel.x *= -1;
        if (Math.abs(fish.pos.z) > 350) fish.vel.z *= -1;
        
        dummyFish.position.copy(fish.pos);
        tempVel.set(fish.vel.x, 0, fish.vel.z).normalize();
        dummyFish.quaternion.setFromUnitVectors(forwardVec, tempVel);
        dummyFish.scale.setScalar(0.4);
        dummyFish.updateMatrix();
        reefFishRef.current!.setMatrixAt(i, dummyFish.matrix);
        reefFishRef.current!.setColorAt(i, fish.color);
      });
      reefFishRef.current.instanceMatrix.needsUpdate = true;
      if (reefFishRef.current.instanceColor) {
        reefFishRef.current.instanceColor.needsUpdate = true;
      }
    }
  });
  
  return (
    <group>
      {/* Bioluminescent plants */}
      {bioData.plants.map((plant, i) => (
        <mesh
          key={`bio-plant-${i}`}
          ref={el => { if (el) plantRefs.current[i] = el; }}
          position={plant.pos.toArray()}
          scale={[plant.scale * 0.4, plant.scale, plant.scale * 0.4]}
        >
          <coneGeometry args={[1, 2, 8]} />
          <meshStandardMaterial
            color={plant.color}
            emissive={plant.color}
            emissiveIntensity={0.8}
            transparent
            opacity={0.85}
          />
        </mesh>
      ))}
      
      {/* Small reef fish */}
      {bioData.reefFish.length > 0 && (
        <instancedMesh
          ref={reefFishRef}
          args={[undefined, undefined, bioData.reefFish.length]}
        >
          <coneGeometry args={[0.15, 0.5, 4]} />
          <meshStandardMaterial vertexColors metalness={0.8} roughness={0.2} />
        </instancedMesh>
      )}
    </group>
  );
}
