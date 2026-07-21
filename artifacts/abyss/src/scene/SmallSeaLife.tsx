import { useMemo, useRef } from 'react';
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

export function SmallSeaLife() {
  const starfishRef = useRef<THREE.InstancedMesh>(null);
  const urchinRef = useRef<THREE.InstancedMesh>(null);
  const anemoneRefs = useRef<THREE.Group[]>([]);
  const crabRefs = useRef<THREE.Group[]>([]);
  
  const lifeData = useMemo(() => {
    const rand = seededRandom(789);
    const starfish: Array<{ pos: THREE.Vector3; rotation: number; scale: number }> = [];
    const urchins: Array<{ pos: THREE.Vector3; scale: number }> = [];
    const anemones: Array<{ pos: THREE.Vector3; scale: number; phase: number }> = [];
    const crabs: Array<{ pos: THREE.Vector3; rotation: number; scale: number; walkPhase: number }> = [];
    
    const gridSize = 20;
    const worldRadius = 350;
    
    for (let x = -worldRadius; x < worldRadius; x += gridSize) {
      for (let z = -worldRadius; z < worldRadius; z += gridSize) {
        const distFromCenter = Math.sqrt(x * x + z * z);
        if (distFromCenter > 340) continue;
        
        const region = getRegionAt(x, z);
        const localRand = () => rand();
        
        const offsetX = x + (localRand() - 0.5) * gridSize * 0.7;
        const offsetZ = z + (localRand() - 0.5) * gridSize * 0.7;
        
        // Starfish (sand, coral areas)
        if ((region.terrainType === 'sand' || region.terrainType === 'coral') && localRand() < 0.12) {
          starfish.push({
            pos: new THREE.Vector3(offsetX, -49.7, offsetZ),
            rotation: localRand() * Math.PI * 2,
            scale: 0.4 + localRand() * 0.3,
          });
        }
        
        // Sea urchins (rocky, coral areas)
        if ((region.terrainType === 'rock' || region.terrainType === 'coral') && localRand() < 0.15) {
          urchins.push({
            pos: new THREE.Vector3(offsetX, -49.5, offsetZ),
            scale: 0.3 + localRand() * 0.4,
          });
        }
        
        // Anemones (coral reefs)
        if (region.terrainType === 'coral' && localRand() < 0.18) {
          anemones.push({
            pos: new THREE.Vector3(offsetX, -49.8, offsetZ),
            scale: 0.5 + localRand() * 0.5,
            phase: localRand() * Math.PI * 2,
          });
        }
        
        // Crabs (sand, rocky areas)
        if ((region.terrainType === 'sand' || region.terrainType === 'rock') && localRand() < 0.08) {
          crabs.push({
            pos: new THREE.Vector3(offsetX, -49.6, offsetZ),
            rotation: localRand() * Math.PI * 2,
            scale: 0.3 + localRand() * 0.2,
            walkPhase: localRand() * Math.PI * 2,
          });
        }
      }
    }
    
    return { starfish, urchins, anemones, crabs };
  }, []);
  
  // Animate anemones swaying
  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    
    anemoneRefs.current.forEach((anemone, i) => {
      if (anemone) {
        const data = lifeData.anemones[i];
        anemone.rotation.x = Math.sin(t * 0.8 + data.phase) * 0.15;
        anemone.rotation.z = Math.cos(t * 0.6 + data.phase) * 0.1;
        anemone.scale.y = 1 + Math.sin(t * 1.2 + data.phase) * 0.1;
      }
    });
    
    // Animate crabs walking slightly
    crabRefs.current.forEach((crab, i) => {
      if (crab) {
        const data = lifeData.crabs[i];
        crab.rotation.y = data.rotation + Math.sin(t * 0.5 + data.walkPhase) * 0.2;
      }
    });
  });
  
  // Initialize static instances
  useMemo(() => {
    if (starfishRef.current) {
      const dummy = new THREE.Object3D();
      lifeData.starfish.forEach((star, i) => {
        dummy.position.copy(star.pos);
        dummy.rotation.set(-Math.PI / 2, star.rotation, 0);
        dummy.scale.setScalar(star.scale);
        dummy.updateMatrix();
        starfishRef.current!.setMatrixAt(i, dummy.matrix);
      });
      starfishRef.current.instanceMatrix.needsUpdate = true;
    }
    
    if (urchinRef.current) {
      const dummy = new THREE.Object3D();
      lifeData.urchins.forEach((urchin, i) => {
        dummy.position.copy(urchin.pos);
        dummy.scale.setScalar(urchin.scale);
        dummy.updateMatrix();
        urchinRef.current!.setMatrixAt(i, dummy.matrix);
      });
      urchinRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [lifeData]);
  
  return (
    <group>
      {/* Starfish */}
      {lifeData.starfish.length > 0 && (
        <instancedMesh
          ref={starfishRef}
          args={[undefined, undefined, lifeData.starfish.length]}
        >
          <cylinderGeometry args={[0.8, 0.6, 0.1, 5]} />
          <meshStandardMaterial color="#d45500" roughness={0.9} />
        </instancedMesh>
      )}
      
      {/* Sea Urchins */}
      {lifeData.urchins.length > 0 && (
        <instancedMesh
          ref={urchinRef}
          args={[undefined, undefined, lifeData.urchins.length]}
        >
          <icosahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color="#2a1a3a" roughness={0.8} />
        </instancedMesh>
      )}
      
      {/* Anemones */}
      {lifeData.anemones.map((anemone, i) => (
        <group
          key={`anemone-${i}`}
          ref={el => { if (el) anemoneRefs.current[i] = el; }}
          position={anemone.pos.toArray()}
          scale={anemone.scale}
        >
          {/* Base */}
          <mesh position={[0, 0.15, 0]}>
            <cylinderGeometry args={[0.3, 0.4, 0.3, 12]} />
            <meshStandardMaterial color="#4a2a3a" roughness={0.9} />
          </mesh>
          {/* Tentacles */}
          {Array.from({ length: 12 }).map((_, j) => {
            const angle = (j / 12) * Math.PI * 2;
            const radius = 0.25;
            const x = Math.cos(angle) * radius;
            const z = Math.sin(angle) * radius;
            return (
              <mesh
                key={`tentacle-${j}`}
                position={[x, 0.4, z]}
                rotation={[(Math.random() - 0.5) * 0.3, 0, (Math.random() - 0.5) * 0.3]}
              >
                <cylinderGeometry args={[0.02, 0.04, 0.5, 6]} />
                <meshStandardMaterial
                  color="#d44a8a"
                  emissive="#8a2a5a"
                  emissiveIntensity={0.2}
                  roughness={0.8}
                />
              </mesh>
            );
          })}
        </group>
      ))}
      
      {/* Crabs */}
      {lifeData.crabs.map((crab, i) => (
        <group
          key={`crab-${i}`}
          ref={el => { if (el) crabRefs.current[i] = el; }}
          position={crab.pos.toArray()}
          rotation={[0, crab.rotation, 0]}
          scale={crab.scale}
        >
          {/* Body */}
          <mesh>
            <boxGeometry args={[1.2, 0.4, 0.8]} />
            <meshStandardMaterial color="#8a4a2a" roughness={0.9} />
          </mesh>
          {/* Eyes */}
          <mesh position={[0.5, 0.3, 0.2]}>
            <sphereGeometry args={[0.08, 6, 6]} />
            <meshStandardMaterial color="#2a2a2a" />
          </mesh>
          <mesh position={[0.5, 0.3, -0.2]}>
            <sphereGeometry args={[0.08, 6, 6]} />
            <meshStandardMaterial color="#2a2a2a" />
          </mesh>
          {/* Claws */}
          <mesh position={[0.8, 0, 0.5]} rotation={[0, 0, -0.3]}>
            <boxGeometry args={[0.4, 0.2, 0.15]} />
            <meshStandardMaterial color="#6a3a1a" roughness={0.85} />
          </mesh>
          <mesh position={[0.8, 0, -0.5]} rotation={[0, 0, 0.3]}>
            <boxGeometry args={[0.4, 0.2, 0.15]} />
            <meshStandardMaterial color="#6a3a1a" roughness={0.85} />
          </mesh>
          {/* Legs */}
          {[-0.3, 0, 0.3].map((z, j) => (
            <group key={`leg-${j}`}>
              <mesh position={[-0.3, -0.25, z + 0.2]} rotation={[0, 0, 0.5]}>
                <cylinderGeometry args={[0.03, 0.03, 0.3, 4]} />
                <meshStandardMaterial color="#6a3a1a" />
              </mesh>
              <mesh position={[-0.3, -0.25, z - 0.2]} rotation={[0, 0, 0.5]}>
                <cylinderGeometry args={[0.03, 0.03, 0.3, 4]} />
                <meshStandardMaterial color="#6a3a1a" />
              </mesh>
            </group>
          ))}
        </group>
      ))}
    </group>
  );
}
