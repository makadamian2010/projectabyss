import { useMemo, useRef, useEffect } from 'react';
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

const dummyAnemoneBase = new THREE.Object3D();
const dummyTentacle = new THREE.Object3D();
const dummyCrabBody = new THREE.Object3D();
const dummyCrabEye = new THREE.Object3D();
const dummyCrabClaw = new THREE.Object3D();
const dummyCrabLeg = new THREE.Object3D();

export function SmallSeaLife() {
  const starfishRef = useRef<THREE.InstancedMesh>(null);
  const urchinRef = useRef<THREE.InstancedMesh>(null);
  
  const anemoneBaseRef = useRef<THREE.InstancedMesh>(null);
  const anemoneTentacleRef = useRef<THREE.InstancedMesh>(null);
  
  const crabBodyRef = useRef<THREE.InstancedMesh>(null);
  const crabEyeRef = useRef<THREE.InstancedMesh>(null);
  const crabClawRef = useRef<THREE.InstancedMesh>(null);
  const crabLegRef = useRef<THREE.InstancedMesh>(null);
  
  const lifeData = useMemo(() => {
    const rand = seededRandom(789);
    const starfish: Array<{ pos: THREE.Vector3; rotation: number; scale: number }> = [];
    const urchins: Array<{ pos: THREE.Vector3; scale: number }> = [];
    const anemones: Array<{ pos: THREE.Vector3; scale: number; phase: number; tentacleRotations: number[][] }> = [];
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
        
        if ((region.terrainType === 'sand' || region.terrainType === 'coral') && localRand() < 0.12) {
          starfish.push({
            pos: new THREE.Vector3(offsetX, -49.7, offsetZ),
            rotation: localRand() * Math.PI * 2,
            scale: 0.4 + localRand() * 0.3,
          });
        }
        
        if ((region.terrainType === 'rock' || region.terrainType === 'coral') && localRand() < 0.15) {
          urchins.push({
            pos: new THREE.Vector3(offsetX, -49.5, offsetZ),
            scale: 0.3 + localRand() * 0.4,
          });
        }
        
        if (region.terrainType === 'coral' && localRand() < 0.18) {
          const tentacleRotations = Array.from({ length: 12 }).map(() => [
            (localRand() - 0.5) * 0.3, 0, (localRand() - 0.5) * 0.3
          ]);
          anemones.push({
            pos: new THREE.Vector3(offsetX, -49.8, offsetZ),
            scale: 0.5 + localRand() * 0.5,
            phase: localRand() * Math.PI * 2,
            tentacleRotations
          });
        }
        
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
  
  // Pre-calculate bounding spheres for culling
  useMemo(() => {
    if (starfishRef.current) {
      starfishRef.current.geometry.computeBoundingSphere();
      starfishRef.current.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -49, 0), 350);
    }
    if (urchinRef.current) {
      urchinRef.current.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -49, 0), 350);
    }
    if (anemoneBaseRef.current) anemoneBaseRef.current.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -49, 0), 350);
    if (anemoneTentacleRef.current) anemoneTentacleRef.current.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -49, 0), 350);
    if (crabBodyRef.current) crabBodyRef.current.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -49, 0), 350);
    if (crabEyeRef.current) crabEyeRef.current.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -49, 0), 350);
    if (crabClawRef.current) crabClawRef.current.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -49, 0), 350);
    if (crabLegRef.current) crabLegRef.current.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -49, 0), 350);
  }, [lifeData]);

  // Initial population to prevent instances bunching at origin before camera reaches them
  useEffect(() => {
    if (starfishRef.current) {
      lifeData.starfish.forEach((star, i) => {
        dummyCrabBody.position.copy(star.pos);
        dummyCrabBody.rotation.set(-Math.PI / 2, star.rotation, 0);
        dummyCrabBody.scale.setScalar(star.scale);
        dummyCrabBody.updateMatrix();
        starfishRef.current!.setMatrixAt(i, dummyCrabBody.matrix);
      });
      starfishRef.current.instanceMatrix.needsUpdate = true;
    }
    
    if (urchinRef.current) {
      lifeData.urchins.forEach((urchin, i) => {
        dummyCrabBody.position.copy(urchin.pos);
        dummyCrabBody.scale.setScalar(urchin.scale);
        dummyCrabBody.updateMatrix();
        urchinRef.current!.setMatrixAt(i, dummyCrabBody.matrix);
      });
      urchinRef.current.instanceMatrix.needsUpdate = true;
    }

    if (anemoneBaseRef.current && anemoneTentacleRef.current) {
      let tentacleIdx = 0;
      lifeData.anemones.forEach((anemone, i) => {
        const rotX = Math.sin(anemone.phase) * 0.15;
        const rotZ = Math.cos(anemone.phase) * 0.1;
        const scaleY = 1 + Math.sin(anemone.phase) * 0.1;
        
        dummyAnemoneBase.position.copy(anemone.pos);
        dummyAnemoneBase.rotation.set(rotX, 0, rotZ);
        dummyAnemoneBase.scale.set(anemone.scale, anemone.scale * scaleY, anemone.scale);
        dummyAnemoneBase.updateMatrix();
        anemoneBaseRef.current!.setMatrixAt(i, dummyAnemoneBase.matrix);
        
        for (let j = 0; j < 12; j++) {
          const angle = (j / 12) * Math.PI * 2;
          const radius = 0.25;
          const x = Math.cos(angle) * radius;
          const z = Math.sin(angle) * radius;
          
          dummyTentacle.position.set(x, 0.4, z);
          dummyTentacle.rotation.set(anemone.tentacleRotations[j][0], 0, anemone.tentacleRotations[j][2]);
          dummyTentacle.scale.setScalar(1);
          dummyTentacle.updateMatrix();
          dummyTentacle.matrix.multiplyMatrices(dummyAnemoneBase.matrix, dummyTentacle.matrix);
          anemoneTentacleRef.current!.setMatrixAt(tentacleIdx++, dummyTentacle.matrix);
        }
      });
      anemoneBaseRef.current.instanceMatrix.needsUpdate = true;
      anemoneTentacleRef.current.instanceMatrix.needsUpdate = true;
    }

    if (crabBodyRef.current && crabEyeRef.current && crabClawRef.current && crabLegRef.current) {
      let eyeIdx = 0;
      let clawIdx = 0;
      let legIdx = 0;
      
      lifeData.crabs.forEach((crab, i) => {
        const rotY = crab.rotation + Math.sin(crab.walkPhase) * 0.2;
        
        dummyCrabBody.position.copy(crab.pos);
        dummyCrabBody.rotation.set(0, rotY, 0);
        dummyCrabBody.scale.setScalar(crab.scale);
        dummyCrabBody.updateMatrix();
        crabBodyRef.current!.setMatrixAt(i, dummyCrabBody.matrix);
        
        // Eyes
        dummyCrabEye.position.set(0.5, 0.3, 0.2);
        dummyCrabEye.rotation.set(0, 0, 0);
        dummyCrabEye.scale.setScalar(1);
        dummyCrabEye.updateMatrix();
        dummyCrabEye.matrix.multiplyMatrices(dummyCrabBody.matrix, dummyCrabEye.matrix);
        crabEyeRef.current!.setMatrixAt(eyeIdx++, dummyCrabEye.matrix);
        
        dummyCrabEye.position.set(0.5, 0.3, -0.2);
        dummyCrabEye.updateMatrix();
        dummyCrabEye.matrix.multiplyMatrices(dummyCrabBody.matrix, dummyCrabEye.matrix);
        crabEyeRef.current!.setMatrixAt(eyeIdx++, dummyCrabEye.matrix);
        
        // Claws
        dummyCrabClaw.position.set(0.8, 0, 0.5);
        dummyCrabClaw.rotation.set(0, 0, -0.3);
        dummyCrabClaw.scale.setScalar(1);
        dummyCrabClaw.updateMatrix();
        dummyCrabClaw.matrix.multiplyMatrices(dummyCrabBody.matrix, dummyCrabClaw.matrix);
        crabClawRef.current!.setMatrixAt(clawIdx++, dummyCrabClaw.matrix);
        
        dummyCrabClaw.position.set(0.8, 0, -0.5);
        dummyCrabClaw.rotation.set(0, 0, 0.3);
        dummyCrabClaw.updateMatrix();
        dummyCrabClaw.matrix.multiplyMatrices(dummyCrabBody.matrix, dummyCrabClaw.matrix);
        crabClawRef.current!.setMatrixAt(clawIdx++, dummyCrabClaw.matrix);
        
        // Legs
        [-0.3, 0, 0.3].forEach(z => {
          dummyCrabLeg.position.set(-0.3, -0.25, z + 0.2);
          dummyCrabLeg.rotation.set(0, 0, 0.5);
          dummyCrabLeg.scale.setScalar(1);
          dummyCrabLeg.updateMatrix();
          dummyCrabLeg.matrix.multiplyMatrices(dummyCrabBody.matrix, dummyCrabLeg.matrix);
          crabLegRef.current!.setMatrixAt(legIdx++, dummyCrabLeg.matrix);
          
          dummyCrabLeg.position.set(-0.3, -0.25, z - 0.2);
          dummyCrabLeg.updateMatrix();
          dummyCrabLeg.matrix.multiplyMatrices(dummyCrabBody.matrix, dummyCrabLeg.matrix);
          crabLegRef.current!.setMatrixAt(legIdx++, dummyCrabLeg.matrix);
        });
      });
      
      crabBodyRef.current.instanceMatrix.needsUpdate = true;
      crabEyeRef.current.instanceMatrix.needsUpdate = true;
      crabClawRef.current.instanceMatrix.needsUpdate = true;
      crabLegRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [lifeData]);

  // Update animated instances
  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    const cameraPos = state.camera.position;
    
    // Anemones
    if (anemoneBaseRef.current && anemoneTentacleRef.current) {
      let tentacleIdx = 0;
      let updated = false;
      lifeData.anemones.forEach((anemone, i) => {
        // LOD Check
        if (cameraPos.distanceToSquared(anemone.pos) > 20000) {
          dummyAnemoneBase.scale.set(0, 0, 0);
          dummyAnemoneBase.updateMatrix();
          anemoneBaseRef.current!.setMatrixAt(i, dummyAnemoneBase.matrix);
          
          dummyTentacle.scale.set(0, 0, 0);
          dummyTentacle.updateMatrix();
          for (let j = 0; j < 12; j++) {
            anemoneTentacleRef.current!.setMatrixAt(tentacleIdx++, dummyTentacle.matrix);
          }
          updated = true;
          return;
        }
        
        updated = true;
        const rotX = Math.sin(t * 0.8 + anemone.phase) * 0.15;
        const rotZ = Math.cos(t * 0.6 + anemone.phase) * 0.1;
        const scaleY = 1 + Math.sin(t * 1.2 + anemone.phase) * 0.1;
        
        dummyAnemoneBase.position.copy(anemone.pos);
        dummyAnemoneBase.rotation.set(rotX, 0, rotZ);
        dummyAnemoneBase.scale.set(anemone.scale, anemone.scale * scaleY, anemone.scale);
        dummyAnemoneBase.updateMatrix();
        anemoneBaseRef.current!.setMatrixAt(i, dummyAnemoneBase.matrix);
        
        for (let j = 0; j < 12; j++) {
          const angle = (j / 12) * Math.PI * 2;
          const radius = 0.25;
          const x = Math.cos(angle) * radius;
          const z = Math.sin(angle) * radius;
          
          dummyTentacle.position.set(x, 0.4, z);
          dummyTentacle.rotation.set(anemone.tentacleRotations[j][0], 0, anemone.tentacleRotations[j][2]);
          dummyTentacle.scale.setScalar(1);
          dummyTentacle.updateMatrix();
          dummyTentacle.matrix.multiplyMatrices(dummyAnemoneBase.matrix, dummyTentacle.matrix);
          anemoneTentacleRef.current!.setMatrixAt(tentacleIdx++, dummyTentacle.matrix);
        }
      });
      if (updated) {
        anemoneBaseRef.current.instanceMatrix.needsUpdate = true;
        anemoneTentacleRef.current.instanceMatrix.needsUpdate = true;
      }
    }
    
    // Crabs
    if (crabBodyRef.current && crabEyeRef.current && crabClawRef.current && crabLegRef.current) {
      let eyeIdx = 0;
      let clawIdx = 0;
      let legIdx = 0;
      let updated = false;
      
      lifeData.crabs.forEach((crab, i) => {
        if (cameraPos.distanceToSquared(crab.pos) > 20000) {
          dummyCrabBody.scale.set(0, 0, 0);
          dummyCrabBody.updateMatrix();
          crabBodyRef.current!.setMatrixAt(i, dummyCrabBody.matrix);
          
          dummyCrabEye.scale.set(0, 0, 0);
          dummyCrabEye.updateMatrix();
          crabEyeRef.current!.setMatrixAt(eyeIdx++, dummyCrabEye.matrix);
          crabEyeRef.current!.setMatrixAt(eyeIdx++, dummyCrabEye.matrix);
          
          dummyCrabClaw.scale.set(0, 0, 0);
          dummyCrabClaw.updateMatrix();
          crabClawRef.current!.setMatrixAt(clawIdx++, dummyCrabClaw.matrix);
          crabClawRef.current!.setMatrixAt(clawIdx++, dummyCrabClaw.matrix);
          
          dummyCrabLeg.scale.set(0, 0, 0);
          dummyCrabLeg.updateMatrix();
          for (let k = 0; k < 6; k++) crabLegRef.current!.setMatrixAt(legIdx++, dummyCrabLeg.matrix);
          
          updated = true;
          return;
        }
        
        updated = true;
        const rotY = crab.rotation + Math.sin(t * 0.5 + crab.walkPhase) * 0.2;
        
        dummyCrabBody.position.copy(crab.pos);
        dummyCrabBody.rotation.set(0, rotY, 0);
        dummyCrabBody.scale.setScalar(crab.scale);
        dummyCrabBody.updateMatrix();
        crabBodyRef.current!.setMatrixAt(i, dummyCrabBody.matrix);
        
        // Eyes
        dummyCrabEye.position.set(0.5, 0.3, 0.2);
        dummyCrabEye.rotation.set(0, 0, 0);
        dummyCrabEye.scale.setScalar(1);
        dummyCrabEye.updateMatrix();
        dummyCrabEye.matrix.multiplyMatrices(dummyCrabBody.matrix, dummyCrabEye.matrix);
        crabEyeRef.current!.setMatrixAt(eyeIdx++, dummyCrabEye.matrix);
        
        dummyCrabEye.position.set(0.5, 0.3, -0.2);
        dummyCrabEye.updateMatrix();
        dummyCrabEye.matrix.multiplyMatrices(dummyCrabBody.matrix, dummyCrabEye.matrix);
        crabEyeRef.current!.setMatrixAt(eyeIdx++, dummyCrabEye.matrix);
        
        // Claws
        dummyCrabClaw.position.set(0.8, 0, 0.5);
        dummyCrabClaw.rotation.set(0, 0, -0.3);
        dummyCrabClaw.scale.setScalar(1);
        dummyCrabClaw.updateMatrix();
        dummyCrabClaw.matrix.multiplyMatrices(dummyCrabBody.matrix, dummyCrabClaw.matrix);
        crabClawRef.current!.setMatrixAt(clawIdx++, dummyCrabClaw.matrix);
        
        dummyCrabClaw.position.set(0.8, 0, -0.5);
        dummyCrabClaw.rotation.set(0, 0, 0.3);
        dummyCrabClaw.updateMatrix();
        dummyCrabClaw.matrix.multiplyMatrices(dummyCrabBody.matrix, dummyCrabClaw.matrix);
        crabClawRef.current!.setMatrixAt(clawIdx++, dummyCrabClaw.matrix);
        
        // Legs
        [-0.3, 0, 0.3].forEach(z => {
          dummyCrabLeg.position.set(-0.3, -0.25, z + 0.2);
          dummyCrabLeg.rotation.set(0, 0, 0.5);
          dummyCrabLeg.scale.setScalar(1);
          dummyCrabLeg.updateMatrix();
          dummyCrabLeg.matrix.multiplyMatrices(dummyCrabBody.matrix, dummyCrabLeg.matrix);
          crabLegRef.current!.setMatrixAt(legIdx++, dummyCrabLeg.matrix);
          
          dummyCrabLeg.position.set(-0.3, -0.25, z - 0.2);
          dummyCrabLeg.updateMatrix();
          dummyCrabLeg.matrix.multiplyMatrices(dummyCrabBody.matrix, dummyCrabLeg.matrix);
          crabLegRef.current!.setMatrixAt(legIdx++, dummyCrabLeg.matrix);
        });
      });
      
      if (updated) {
        crabBodyRef.current.instanceMatrix.needsUpdate = true;
        crabEyeRef.current.instanceMatrix.needsUpdate = true;
        crabClawRef.current.instanceMatrix.needsUpdate = true;
        crabLegRef.current.instanceMatrix.needsUpdate = true;
      }
    }
  });

  return (
    <group>
      {/* Starfish */}
      {lifeData.starfish.length > 0 && (
        <instancedMesh ref={starfishRef} args={[undefined, undefined, lifeData.starfish.length]}>
          <cylinderGeometry args={[0.8, 0.6, 0.1, 5]} />
          <meshStandardMaterial color="#d45500" roughness={0.9} />
        </instancedMesh>
      )}
      
      {/* Sea Urchins */}
      {lifeData.urchins.length > 0 && (
        <instancedMesh ref={urchinRef} args={[undefined, undefined, lifeData.urchins.length]}>
          <icosahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color="#2a1a3a" roughness={0.8} />
        </instancedMesh>
      )}
      
      {/* Anemones */}
      {lifeData.anemones.length > 0 && (
        <>
          <instancedMesh ref={anemoneBaseRef} args={[undefined, undefined, lifeData.anemones.length]}>
            <cylinderGeometry args={[0.3, 0.4, 0.3, 12]} />
            <meshStandardMaterial color="#4a2a3a" roughness={0.9} />
          </instancedMesh>
          <instancedMesh ref={anemoneTentacleRef} args={[undefined, undefined, lifeData.anemones.length * 12]}>
            <cylinderGeometry args={[0.02, 0.04, 0.5, 6]} />
            <meshStandardMaterial color="#d44a8a" emissive="#8a2a5a" emissiveIntensity={0.2} roughness={0.8} />
          </instancedMesh>
        </>
      )}
      
      {/* Crabs */}
      {lifeData.crabs.length > 0 && (
        <>
          <instancedMesh ref={crabBodyRef} args={[undefined, undefined, lifeData.crabs.length]}>
            <boxGeometry args={[1.2, 0.4, 0.8]} />
            <meshStandardMaterial color="#8a4a2a" roughness={0.9} />
          </instancedMesh>
          <instancedMesh ref={crabEyeRef} args={[undefined, undefined, lifeData.crabs.length * 2]}>
            <sphereGeometry args={[0.08, 6, 6]} />
            <meshStandardMaterial color="#2a2a2a" />
          </instancedMesh>
          <instancedMesh ref={crabClawRef} args={[undefined, undefined, lifeData.crabs.length * 2]}>
            <boxGeometry args={[0.4, 0.2, 0.15]} />
            <meshStandardMaterial color="#6a3a1a" roughness={0.85} />
          </instancedMesh>
          <instancedMesh ref={crabLegRef} args={[undefined, undefined, lifeData.crabs.length * 6]}>
            <cylinderGeometry args={[0.03, 0.03, 0.3, 4]} />
            <meshStandardMaterial color="#6a3a1a" />
          </instancedMesh>
        </>
      )}
    </group>
  );
}