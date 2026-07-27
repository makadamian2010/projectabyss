import React, { useRef, useLayoutEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useAbyssStore } from '../store/useAbyssStore';
import { getTerrainHeight } from './terrain';

export function SunkenCity() {
  const center = new THREE.Vector2(-120, 200);
  const radius = 60; // 120 across
  
  // Create refs for InstancedMeshes
  const buildingsRef = useRef<THREE.InstancedMesh>(null);
  const carsRef = useRef<THREE.InstancedMesh>(null);
  const polesRef = useRef<THREE.InstancedMesh>(null);
  const debrisRef = useRef<THREE.InstancedMesh>(null);
  const streetPlaneRef = useRef<THREE.Mesh>(null);
  
  const dummy = useMemo(() => new THREE.Object3D(), []);
  
  // Setup data
  const data = useMemo(() => {
    // deterministic random generator
    let seed = 12345;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    
    const buildings: any[] = [];
    const cars: any[] = [];
    const poles: any[] = [];
    const debris: any[] = [];
    
    // Grid of streets
    const blockSize = 30;
    
    for (let x = center.x - radius; x <= center.x + radius; x += 15) {
      for (let z = center.y - radius; z <= center.y + radius; z += 15) {
        const dist = Math.sqrt((x - center.x)**2 + (z - center.y)**2);
        if (dist > radius) continue;
        
        const isStreetX = Math.abs(x % blockSize) < 6;
        const isStreetZ = Math.abs(z % blockSize) < 6;
        const isIntersection = isStreetX && isStreetZ;
        const isStreet = isStreetX || isStreetZ;
        
        const y = getTerrainHeight(x, z);
        
        if (!isStreet) {
          // Building logic
          // Only place buildings on the edges of the blocks (facing the streets)
          if (rand() < 0.7) {
            const height = 15 + rand() * 25; // Some tall, some short
            const width = 8 + rand() * 6;
            const depth = 8 + rand() * 6;
            // Face the closest street
            let rot = 0;
            if (Math.abs(x % blockSize) < 15) {
              rot = (x % blockSize > 0) ? -Math.PI / 2 : Math.PI / 2;
            } else {
              rot = (z % blockSize > 0) ? Math.PI : 0;
            }
            rot += (rand() - 0.5) * 0.2;
            
            buildings.push({
              pos: new THREE.Vector3(x + (rand()-0.5)*4, y + height/2 - 1, z + (rand()-0.5)*4),
              scale: new THREE.Vector3(width, height, depth),
              rot: new THREE.Euler((rand() - 0.5) * 0.1, rot, (rand() - 0.5) * 0.1),
              hasSigns: rand() < 0.4
            });
          } else if (rand() < 0.5) {
             // debris
             debris.push({
               pos: new THREE.Vector3(x + (rand()-0.5)*8, y, z + (rand()-0.5)*8),
               scale: 1 + rand() * 4,
               rot: new THREE.Euler(rand()*Math.PI, rand()*Math.PI, rand()*Math.PI)
             });
          }
        } else {
          // Street logic
          if (rand() < 0.25) {
             cars.push({
               pos: new THREE.Vector3(x + (rand()-0.5)*4, y + 0.6, z + (rand()-0.5)*4),
               rot: new THREE.Euler(
                 (rand() - 0.5) * 0.3,
                 isStreetX ? Math.PI/2 : 0 + (rand() - 0.5) * 0.4,
                 (rand() - 0.5) * 0.3
               ),
               scale: 1 + rand() * 0.2,
               isFlipped: rand() < 0.2
             });
          }
          if (rand() < 0.15) {
             poles.push({
               pos: new THREE.Vector3(x + (rand()-0.5)*5, y + 6, z + (rand()-0.5)*5),
               rot: new THREE.Euler(
                 (rand() - 0.5) * 0.5,
                 rand() * Math.PI,
                 (rand() - 0.5) * 0.5
               ),
               scale: 1
             });
          }
        }
      }
    }
    
    return { buildings, cars, poles, debris };
  }, [center.x, center.y, radius]);

  useLayoutEffect(() => {
    // buildings
    if (buildingsRef.current && data.buildings.length > 0) {
      data.buildings.forEach((b, i) => {
        dummy.position.copy(b.pos);
        dummy.rotation.copy(b.rot);
        dummy.scale.copy(b.scale);
        dummy.updateMatrix();
        buildingsRef.current!.setMatrixAt(i, dummy.matrix);
        const col = new THREE.Color().setHSL(0, 0, 0.1 + Math.random() * 0.1);
        buildingsRef.current!.setColorAt(i, col);
      });
      buildingsRef.current.instanceMatrix.needsUpdate = true;
      if (buildingsRef.current.instanceColor) buildingsRef.current.instanceColor.needsUpdate = true;
    }
    
    // cars
    if (carsRef.current && data.cars.length > 0) {
      data.cars.forEach((c, i) => {
        dummy.position.copy(c.pos);
        dummy.rotation.copy(c.rot);
        if (c.isFlipped) dummy.rotation.z += Math.PI;
        dummy.scale.set(2.0 * c.scale, 1.2 * c.scale, 4.5 * c.scale); 
        dummy.updateMatrix();
        carsRef.current!.setMatrixAt(i, dummy.matrix);
        carsRef.current!.setColorAt(i, new THREE.Color().setHSL(Math.random(), 0.4, 0.2));
      });
      carsRef.current.instanceMatrix.needsUpdate = true;
      if (carsRef.current.instanceColor) carsRef.current.instanceColor.needsUpdate = true;
    }
    
    // poles
    if (polesRef.current && data.poles.length > 0) {
      data.poles.forEach((p, i) => {
        dummy.position.copy(p.pos);
        dummy.rotation.copy(p.rot);
        dummy.scale.set(0.3, 12, 0.3); 
        dummy.updateMatrix();
        polesRef.current!.setMatrixAt(i, dummy.matrix);
      });
      polesRef.current.instanceMatrix.needsUpdate = true;
    }
    
    // debris
    if (debrisRef.current && data.debris.length > 0) {
      data.debris.forEach((d, i) => {
        dummy.position.copy(d.pos);
        dummy.rotation.copy(d.rot);
        dummy.scale.set(d.scale, d.scale * 0.6, d.scale); 
        dummy.updateMatrix();
        debrisRef.current!.setMatrixAt(i, dummy.matrix);
      });
      debrisRef.current.instanceMatrix.needsUpdate = true;
    }
    
    // Adjust street plane vertices to match terrain
    if (streetPlaneRef.current) {
      const geo = streetPlaneRef.current.geometry;
      const pos = geo.attributes.position;
      const v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        // Transform local to world
        const worldX = v.x + center.x;
        // Plane rotated -PI/2 about X maps local +Y to world -Z,
        // so world Z = -localY + centerZ (center.y holds the Z coordinate here).
        const worldZ = -v.y + center.y;
        const ty = getTerrainHeight(worldX, worldZ);
        pos.setZ(i, ty + 0.2); // slightly above terrain
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
    }
    
  }, [data, dummy, center.x, center.y]);

  const submarineRef = useAbyssStore((s) => s.submarineRef);
  const freeCamActive = useAbyssStore((s) => s.freeCamActive);
  const { camera } = useThree();
  
  // Culling
  useFrame(() => {
    // Determine active viewing position (camera or submarine based on mode)
    const viewX = freeCamActive ? camera.position.x : (submarineRef?.current?.position.x || camera.position.x);
    const viewZ = freeCamActive ? camera.position.z : (submarineRef?.current?.position.z || camera.position.z);
    
    const distSq = (viewX - center.x)**2 + (viewZ - center.y)**2;
    // Large landmark: keep visible from far away (fog handles the fade).
    // 320 units — previous 158 cutoff made the city pop out while still in view.
    const visible = distSq < 320 * 320;
    
    if (buildingsRef.current) buildingsRef.current.visible = visible;
    if (carsRef.current) carsRef.current.visible = visible;
    if (polesRef.current) polesRef.current.visible = visible;
    if (debrisRef.current) debrisRef.current.visible = visible;
    if (streetPlaneRef.current) streetPlaneRef.current.visible = visible;
  });

  // Street texture placeholder (using colors/alpha to make it look like a street network)
  const streetMaterial = useMemo(() => {
    return new THREE.MeshStandardMaterial({
      color: '#1a1f24',
      roughness: 0.9,
      metalness: 0.1,
      transparent: true,
      opacity: 0.8,
      depthWrite: false
    });
  }, []);

  return (
    <group>
      {/* City ground / streets */}
      <mesh 
        ref={streetPlaneRef} 
        position={[center.x, 0, center.y]} 
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <planeGeometry args={[radius * 2.2, radius * 2.2, 64, 64]} />
        <primitive object={streetMaterial} attach="material" />
      </mesh>

      {/* Buildings */}
      {data.buildings.length > 0 && (
        <instancedMesh ref={buildingsRef} args={[undefined, undefined, data.buildings.length]}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial 
            color="#2a3035" 
            roughness={0.9} 
            metalness={0.2} 
            emissive="#1a202a"
            emissiveIntensity={0.1}
          />
        </instancedMesh>
      )}
      
      {/* Cars */}
      {data.cars.length > 0 && (
        <instancedMesh ref={carsRef} args={[undefined, undefined, data.cars.length]}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial 
            color="#3a2020" 
            roughness={0.8} 
            metalness={0.6}
          />
        </instancedMesh>
      )}
      
      {/* Poles */}
      {data.poles.length > 0 && (
        <instancedMesh ref={polesRef} args={[undefined, undefined, data.poles.length]}>
          <cylinderGeometry args={[1, 1, 1, 6]} />
          <meshStandardMaterial 
            color="#111" 
            roughness={0.9} 
            metalness={0.3} 
          />
        </instancedMesh>
      )}
      
      {/* Debris */}
      {data.debris.length > 0 && (
        <instancedMesh ref={debrisRef} args={[undefined, undefined, data.debris.length]}>
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial 
            color="#22252a" 
            roughness={1.0} 
            metalness={0.0} 
          />
        </instancedMesh>
      )}
    </group>
  );
}
