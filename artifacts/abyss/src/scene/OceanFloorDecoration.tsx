import { useMemo, useRef, useLayoutEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getRegionAt } from './regions';
import { getTerrainHeight } from './terrain';

// Seeded random number generator
function seededRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 9301 + 49297) % 233280;
    return state / 233280;
  };
}

const dummyKelp = new THREE.Object3D();
const dummyCoral = new THREE.Object3D();
const dummyArch = new THREE.Object3D();
const dummySpire = new THREE.Object3D();
const dummyRuin = new THREE.Object3D();
const dummyAnchor = new THREE.Object3D();
const tempColor = new THREE.Color();

export function OceanFloorDecoration() {
  const coralInstancesRef = useRef<THREE.InstancedMesh>(null);
  const kelpInstancesRef = useRef<THREE.InstancedMesh>(null);
  const rockInstancesRef = useRef<THREE.InstancedMesh>(null);
  const plantInstancesRef = useRef<THREE.InstancedMesh>(null);
  const shellInstancesRef = useRef<THREE.InstancedMesh>(null);
  const archInstancesRef = useRef<THREE.InstancedMesh>(null);
  const spireInstancesRef = useRef<THREE.InstancedMesh>(null);
  const ruinInstancesRef = useRef<THREE.InstancedMesh>(null);
  const anchorInstancesRef = useRef<THREE.InstancedMesh>(null);
  
  // Generate decoration positions based on regions
  const decorationData = useMemo(() => {
    const rand = seededRandom(42);
    const corals: Array<{ pos: THREE.Vector3; scale: THREE.Vector3; rotation: number; color: THREE.Color }> = [];
    const kelps: Array<{ pos: THREE.Vector3; scale: number; phase: number }> = [];
    const rocks: Array<{ pos: THREE.Vector3; scale: THREE.Vector3; rotation: THREE.Euler }> = [];
    const plants: Array<{ pos: THREE.Vector3; scale: number; color: THREE.Color }> = [];
    const shells: Array<{ pos: THREE.Vector3; scale: number; rotation: number }> = [];
    const arches: Array<{ pos: THREE.Vector3; scale: THREE.Vector3; rotation: THREE.Euler }> = [];
    const spires: Array<{ pos: THREE.Vector3; scale: THREE.Vector3; rotation: THREE.Euler }> = [];
    const ruins: Array<{ pos: THREE.Vector3; scale: THREE.Vector3; rotation: THREE.Euler }> = [];
    const anchors: Array<{ pos: THREE.Vector3; scale: THREE.Vector3; rotation: THREE.Euler }> = [];
    
    // Sample the world in a grid and place decorations based on region
    const gridSize = 15;
    const worldRadius = 360;
    
    for (let x = -worldRadius; x < worldRadius; x += gridSize) {
      for (let z = -worldRadius; z < worldRadius; z += gridSize) {
        // Check if within world bounds
        const distFromCenter = Math.sqrt(x * x + z * z);
        if (distFromCenter > 350) continue;
        
        const region = getRegionAt(x, z);
        const localRand = () => rand();
        
        // Skip some cells randomly for variation
        if (localRand() > region.decorationDensity * 0.6) continue;
        
        const offsetX = x + (localRand() - 0.5) * gridSize * 0.8;
        const offsetZ = z + (localRand() - 0.5) * gridSize * 0.8;
        const terrainY = getTerrainHeight(offsetX, offsetZ);
        
        // Coral
        if ((region.terrainType === 'coral' || region.id === 'bioluminescent-zone') && localRand() < 0.4) {
          const isBiolum = region.id === 'bioluminescent-zone';
          corals.push({
            pos: new THREE.Vector3(offsetX, terrainY, offsetZ),
            scale: new THREE.Vector3(0.8 + localRand() * 1.2, 1.2 + localRand() * 2.5, 0.8 + localRand() * 1.2),
            rotation: localRand() * Math.PI * 2,
            color: isBiolum ? new THREE.Color().setHSL(0.5 + localRand() * 0.15, 0.8, 0.5) : new THREE.Color().setHSL(0.05 + localRand() * 0.1, 0.6, 0.4),
          });
        }
        
        // Kelp clusters
        if (region.terrainType === 'kelp' && localRand() < 0.6) {
          kelps.push({ pos: new THREE.Vector3(offsetX, terrainY, offsetZ), scale: 8 + localRand() * 16, phase: localRand() * Math.PI * 2 });
          // Add some cluster kelps around it
          if (localRand() < 0.7) {
            kelps.push({ pos: new THREE.Vector3(offsetX + 2, terrainY, offsetZ + 1), scale: 6 + localRand() * 10, phase: localRand() * Math.PI * 2 });
          }
        }
        
        // Rocks
        if (localRand() < 0.3 * region.decorationDensity) {
          rocks.push({
            pos: new THREE.Vector3(offsetX, terrainY - 0.5, offsetZ),
            scale: new THREE.Vector3(1 + localRand() * 3, 0.5 + localRand() * 2, 1 + localRand() * 3),
            rotation: new THREE.Euler((localRand() - 0.5) * 0.4, localRand() * Math.PI * 2, (localRand() - 0.5) * 0.4),
          });
        }
        
        // Sea grass
        if ((region.terrainType === 'sand' || region.terrainType === 'coral') && localRand() < 0.4) {
          plants.push({
            pos: new THREE.Vector3(offsetX, terrainY, offsetZ),
            scale: 0.8 + localRand() * 2,
            color: new THREE.Color().setHSL(0.3 + localRand() * 0.15, 0.6, 0.3),
          });
        }
        
        // Shells
        if (region.terrainType === 'sand' && localRand() < 0.2) {
          shells.push({ pos: new THREE.Vector3(offsetX, terrainY, offsetZ), scale: 0.3 + localRand() * 0.5, rotation: localRand() * Math.PI * 2 });
        }
        
        // Arches (rare, all regions)
        if (localRand() < 0.02) {
          arches.push({
            pos: new THREE.Vector3(offsetX, terrainY - 1, offsetZ),
            scale: new THREE.Vector3(4 + localRand() * 4, 3 + localRand() * 3, 2 + localRand() * 2),
            rotation: new THREE.Euler(0, localRand() * Math.PI * 2, 0),
          });
        }
        
        // Spires (volcanic/deep regions)
        if ((region.terrainType === 'volcanic' || region.id === 'deep-trench') && localRand() < 0.08) {
          spires.push({
            pos: new THREE.Vector3(offsetX, terrainY - 2, offsetZ),
            scale: new THREE.Vector3(2 + localRand() * 2, 10 + localRand() * 15, 2 + localRand() * 2),
            rotation: new THREE.Euler((localRand() - 0.5) * 0.2, localRand() * Math.PI * 2, (localRand() - 0.5) * 0.2),
          });
        }
        
        // Ruins / Statues (scattered everywhere)
        if (localRand() < 0.015) {
          ruins.push({
            pos: new THREE.Vector3(offsetX, terrainY - 0.5, offsetZ),
            scale: new THREE.Vector3(2 + localRand(), 4 + localRand() * 2, 2 + localRand()),
            rotation: new THREE.Euler((localRand() - 0.5) * 0.4, localRand() * Math.PI * 2, (localRand() - 0.5) * 0.4),
          });
        }
        
        // Anchors (shipwreck / sand)
        if ((region.id === 'ship-graveyard' || region.terrainType === 'sand') && localRand() < 0.03) {
          anchors.push({
            pos: new THREE.Vector3(offsetX, terrainY + 0.5, offsetZ),
            scale: new THREE.Vector3(3 + localRand(), 3 + localRand(), 1 + localRand() * 0.5),
            rotation: new THREE.Euler(Math.PI / 2 + (localRand() - 0.5) * 0.5, localRand() * Math.PI * 2, 0),
          });
        }
      }
    }
    
    return { corals, kelps, rocks, plants, shells, arches, spires, ruins, anchors };
  }, []);
  
  // Animate kelp swaying
  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    const cameraPos = state.camera.position;
    
    if (kelpInstancesRef.current) {
      let updated = false;
      decorationData.kelps.forEach((kelp, i) => {
        if (cameraPos.distanceToSquared(kelp.pos) > 25000) return; // ~158 units
        updated = true;
        dummyKelp.position.copy(kelp.pos);
        dummyKelp.scale.set(0.5, kelp.scale, 0.5);
        dummyKelp.rotation.set(
          Math.sin(t * 0.5 + kelp.phase) * 0.15,
          t * 0.1 + kelp.phase,
          Math.cos(t * 0.4 + kelp.phase) * 0.12
        );
        dummyKelp.updateMatrix();
        kelpInstancesRef.current!.setMatrixAt(i, dummyKelp.matrix);
      });
      if (updated) kelpInstancesRef.current.instanceMatrix.needsUpdate = true;
    }
    
    // Animate bioluminescent coral glow
    if (coralInstancesRef.current) {
      let updated = false;
      let colorUpdated = false;
      decorationData.corals.forEach((coral, i) => {
        if (cameraPos.distanceToSquared(coral.pos) > 25000) return;
        updated = true;
        
        dummyCoral.position.copy(coral.pos);
        dummyCoral.scale.copy(coral.scale);
        dummyCoral.rotation.y = coral.rotation;
        dummyCoral.updateMatrix();
        coralInstancesRef.current!.setMatrixAt(i, dummyCoral.matrix);
        
        // Set color with pulsing for bioluminescent
        if (coral.color.g > 0.4) { // Bioluminescent corals
          const pulse = 0.8 + Math.sin(t * 2 + i * 0.5) * 0.2;
          tempColor.copy(coral.color).multiplyScalar(pulse);
          coralInstancesRef.current!.setColorAt(i, tempColor);
          colorUpdated = true;
        } else {
          coralInstancesRef.current!.setColorAt(i, coral.color);
        }
      });
      if (updated) coralInstancesRef.current.instanceMatrix.needsUpdate = true;
      if (colorUpdated && coralInstancesRef.current.instanceColor) {
        coralInstancesRef.current.instanceColor.needsUpdate = true;
      }
    }
  });
  
  // Initialize static instances after refs mount (useMemo runs before refs attach)
  useLayoutEffect(() => {
    if (rockInstancesRef.current) {
      const dummy = new THREE.Object3D();
      decorationData.rocks.forEach((rock, i) => {
        dummy.position.copy(rock.pos);
        dummy.scale.copy(rock.scale);
        dummy.rotation.copy(rock.rotation);
        dummy.updateMatrix();
        rockInstancesRef.current!.setMatrixAt(i, dummy.matrix);
      });
      rockInstancesRef.current.instanceMatrix.needsUpdate = true;
    }
    
    if (plantInstancesRef.current) {
      const dummy = new THREE.Object3D();
      decorationData.plants.forEach((plant, i) => {
        dummy.position.copy(plant.pos);
        dummy.scale.set(plant.scale, plant.scale * 1.5, plant.scale);
        dummy.updateMatrix();
        plantInstancesRef.current!.setMatrixAt(i, dummy.matrix);
        plantInstancesRef.current!.setColorAt(i, plant.color);
      });
      plantInstancesRef.current.instanceMatrix.needsUpdate = true;
      if (plantInstancesRef.current.instanceColor) {
        plantInstancesRef.current.instanceColor.needsUpdate = true;
      }
    }
    
    if (shellInstancesRef.current) {
      const dummy = new THREE.Object3D();
      decorationData.shells.forEach((shell, i) => {
        dummy.position.copy(shell.pos);
        dummy.scale.setScalar(shell.scale);
        dummy.rotation.y = shell.rotation;
        dummy.updateMatrix();
        shellInstancesRef.current!.setMatrixAt(i, dummy.matrix);
      });
      shellInstancesRef.current.instanceMatrix.needsUpdate = true;
    }
    if (archInstancesRef.current) {
      const dummy = new THREE.Object3D();
      decorationData.arches.forEach((item, i) => {
        dummy.position.copy(item.pos);
        dummy.scale.copy(item.scale);
        dummy.rotation.copy(item.rotation);
        dummy.updateMatrix();
        archInstancesRef.current!.setMatrixAt(i, dummy.matrix);
      });
      archInstancesRef.current.instanceMatrix.needsUpdate = true;
    }
    if (spireInstancesRef.current) {
      const dummy = new THREE.Object3D();
      decorationData.spires.forEach((item, i) => {
        dummy.position.copy(item.pos);
        dummy.scale.copy(item.scale);
        dummy.rotation.copy(item.rotation);
        dummy.updateMatrix();
        spireInstancesRef.current!.setMatrixAt(i, dummy.matrix);
      });
      spireInstancesRef.current.instanceMatrix.needsUpdate = true;
    }
    if (ruinInstancesRef.current) {
      const dummy = new THREE.Object3D();
      decorationData.ruins.forEach((item, i) => {
        dummy.position.copy(item.pos);
        dummy.scale.copy(item.scale);
        dummy.rotation.copy(item.rotation);
        dummy.updateMatrix();
        ruinInstancesRef.current!.setMatrixAt(i, dummy.matrix);
      });
      ruinInstancesRef.current.instanceMatrix.needsUpdate = true;
    }
    if (anchorInstancesRef.current) {
      const dummy = new THREE.Object3D();
      decorationData.anchors.forEach((item, i) => {
        dummy.position.copy(item.pos);
        dummy.scale.copy(item.scale);
        dummy.rotation.copy(item.rotation);
        dummy.updateMatrix();
        anchorInstancesRef.current!.setMatrixAt(i, dummy.matrix);
      });
      anchorInstancesRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [decorationData]);
  
  return (
    <group>
      {/* Coral */}
      {decorationData.corals.length > 0 && (
        <instancedMesh
          ref={coralInstancesRef}
          args={[undefined, undefined, decorationData.corals.length]}
        >
          <coneGeometry args={[1, 2, 6]} />
          <meshStandardMaterial
            vertexColors
            roughness={0.8}
            metalness={0.1}
            emissive="#ffffff"
            emissiveIntensity={0.15}
          />
        </instancedMesh>
      )}
      
      {/* Kelp */}
      {decorationData.kelps.length > 0 && (
        <instancedMesh
          ref={kelpInstancesRef}
          args={[undefined, undefined, decorationData.kelps.length]}
        >
          <cylinderGeometry args={[0.1, 0.3, 1, 8]} />
          <meshStandardMaterial color="#2a4a2a" roughness={0.9} />
        </instancedMesh>
      )}
      
      {/* Rocks */}
      {decorationData.rocks.length > 0 && (
        <instancedMesh
          ref={rockInstancesRef}
          args={[undefined, undefined, decorationData.rocks.length]}
        >
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color="#3a3a4a" roughness={0.95} metalness={0.05} />
        </instancedMesh>
      )}
      
      {/* Plants */}
      {decorationData.plants.length > 0 && (
        <instancedMesh
          ref={plantInstancesRef}
          args={[undefined, undefined, decorationData.plants.length]}
        >
          <coneGeometry args={[0.3, 1.5, 4]} />
          <meshStandardMaterial vertexColors roughness={0.9} />
        </instancedMesh>
      )}
      
      {/* Shells */}
      {decorationData.shells.length > 0 && (
        <instancedMesh
          ref={shellInstancesRef}
          args={[undefined, undefined, decorationData.shells.length]}
        >
          <sphereGeometry args={[1, 8, 6, 0, Math.PI]} />
          <meshStandardMaterial color="#d4c4b0" roughness={0.7} metalness={0.2} />
        </instancedMesh>
      )}
      {/* Arches */}
      {decorationData.arches.length > 0 && (
        <instancedMesh ref={archInstancesRef} args={[undefined, undefined, decorationData.arches.length]}>
          <torusGeometry args={[1, 0.3, 8, 16, Math.PI]} />
          <meshStandardMaterial color="#4a4a5a" roughness={0.9} metalness={0.1} />
        </instancedMesh>
      )}

      {/* Spires */}
      {decorationData.spires.length > 0 && (
        <instancedMesh ref={spireInstancesRef} args={[undefined, undefined, decorationData.spires.length]}>
          <coneGeometry args={[1, 2, 5]} />
          <meshStandardMaterial color="#2a2a3a" roughness={0.95} metalness={0.2} />
        </instancedMesh>
      )}

      {/* Ruins */}
      {decorationData.ruins.length > 0 && (
        <instancedMesh ref={ruinInstancesRef} args={[undefined, undefined, decorationData.ruins.length]}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color="#7a8a8a" roughness={0.8} />
        </instancedMesh>
      )}

      {/* Anchors */}
      {decorationData.anchors.length > 0 && (
        <instancedMesh ref={anchorInstancesRef} args={[undefined, undefined, decorationData.anchors.length]}>
          <cylinderGeometry args={[0.2, 0.2, 2, 8]} />
          <meshStandardMaterial color="#3a2a2a" roughness={1} metalness={0.5} />
        </instancedMesh>
      )}

    </group>
  );
}
