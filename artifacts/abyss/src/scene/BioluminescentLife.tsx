import { useRef, useMemo, useEffect } from 'react';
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
const dummyPlant = new THREE.Object3D();
const forwardVec = new THREE.Vector3(0, 0, 1);
const tempVel = new THREE.Vector3();
const tempColor = new THREE.Color();

export function BioluminescentLife() {
  const plantRef = useRef<THREE.InstancedMesh>(null);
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
  
  // Pre-calculate bounding spheres for culling
  useMemo(() => {
    if (plantRef.current) plantRef.current.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -49, 0), 350);
    if (reefFishRef.current) reefFishRef.current.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -45, 0), 350);
  }, [bioData]);

  // Initial population to prevent instances bunching at origin before camera reaches them
  useEffect(() => {
    if (plantRef.current) {
      bioData.plants.forEach((plant, i) => {
        dummyPlant.position.copy(plant.pos);
        dummyPlant.scale.set(plant.scale * 0.4, plant.scale, plant.scale * 0.4);
        dummyPlant.rotation.set(0, 0, 0);
        dummyPlant.updateMatrix();
        plantRef.current!.setMatrixAt(i, dummyPlant.matrix);
        plantRef.current!.setColorAt(i, plant.color);
      });
      plantRef.current.instanceMatrix.needsUpdate = true;
      if (plantRef.current.instanceColor) plantRef.current.instanceColor.needsUpdate = true;
    }
    
    if (reefFishRef.current) {
      bioData.reefFish.forEach((fish, i) => {
        dummyFish.position.copy(fish.pos);
        tempVel.set(fish.vel.x, 0, fish.vel.z).normalize();
        dummyFish.quaternion.setFromUnitVectors(forwardVec, tempVel);
        dummyFish.scale.setScalar(0.4);
        dummyFish.updateMatrix();
        reefFishRef.current!.setMatrixAt(i, dummyFish.matrix);
        reefFishRef.current!.setColorAt(i, fish.color);
      });
      reefFishRef.current.instanceMatrix.needsUpdate = true;
      if (reefFishRef.current.instanceColor) reefFishRef.current.instanceColor.needsUpdate = true;
    }
  }, [bioData]);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    const cameraPos = state.camera.position;
    
    // Animate bioluminescent plants pulsing
    if (plantRef.current) {
      let updated = false;
      let colorUpdated = false;
      bioData.plants.forEach((plant, i) => {
        if (cameraPos.distanceToSquared(plant.pos) > 25000) return;
        updated = true;
        
        dummyPlant.position.copy(plant.pos);
        dummyPlant.scale.set(plant.scale * 0.4, plant.scale, plant.scale * 0.4);
        dummyPlant.rotation.set(
          Math.sin(t * 0.5 + plant.phase) * 0.1,
          0,
          Math.cos(t * 0.4 + plant.phase) * 0.08
        );
        dummyPlant.updateMatrix();
        plantRef.current!.setMatrixAt(i, dummyPlant.matrix);
        
        const pulse = 0.6 + Math.sin(t * 1.5 + plant.phase) * 0.4;
        tempColor.copy(plant.color).multiplyScalar(pulse);
        plantRef.current!.setColorAt(i, tempColor);
        colorUpdated = true;
      });
      if (updated) plantRef.current.instanceMatrix.needsUpdate = true;
      if (colorUpdated && plantRef.current.instanceColor) plantRef.current.instanceColor.needsUpdate = true;
    }
    
    // Animate reef fish
    if (reefFishRef.current) {
      let updated = false;
      bioData.reefFish.forEach((fish, i) => {
        if (cameraPos.distanceToSquared(fish.pos) > 25000) return;
        updated = true;
        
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
      if (updated) {
        reefFishRef.current.instanceMatrix.needsUpdate = true;
        if (reefFishRef.current.instanceColor) reefFishRef.current.instanceColor.needsUpdate = true;
      }
    }
  });
  
  return (
    <group>
      {/* Bioluminescent plants */}
      {bioData.plants.length > 0 && (
        <instancedMesh ref={plantRef} args={[undefined, undefined, bioData.plants.length]}>
          <coneGeometry args={[1, 2, 8]} />
          <meshBasicMaterial vertexColors transparent opacity={0.85} />
        </instancedMesh>
      )}
      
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
