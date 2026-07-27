import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useAbyssStore } from '../store/useAbyssStore';

interface Boid {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  center: THREE.Vector3;
  radius: number;
}

function createSchool(centerX: number, centerY: number, centerZ: number, count: number, radius: number): Boid[] {
  const boids: Boid[] = [];
  for (let i = 0; i < count; i++) {
    const center = new THREE.Vector3(centerX, centerY, centerZ);
    boids.push({
      pos: new THREE.Vector3(
        centerX + (Math.random() - 0.5) * radius,
        centerY + (Math.random() - 0.5) * radius * 0.5,
        centerZ + (Math.random() - 0.5) * radius
      ),
      vel: new THREE.Vector3(
        (Math.random() - 0.5) * 0.1,
        (Math.random() - 0.5) * 0.05,
        (Math.random() - 0.5) * 0.1
      ),
      center,
      radius,
    });
  }
  return boids;
}

// Preallocated temp vectors (module-level, reused across all frames)
const tempVec1 = new THREE.Vector3();
const tempVec2 = new THREE.Vector3();
const tempVec3 = new THREE.Vector3();
const tempVec4 = new THREE.Vector3();

export function FishSchools() {
  const submarineRef = useAbyssStore(s => s.submarineRef);
  const quality = useAbyssStore(s => s.quality);
  
  const schools = useMemo(() => [
    { boids: createSchool(0, -10, 0, 80, 40), color: '#c0c0c0', size: 0.3 }, // Coral reef
    { boids: createSchool(-150, -5, 180, 60, 50), color: '#8ab8a0', size: 0.25 }, // Kelp forest
    { boids: createSchool(-180, -15, -120, 50, 45), color: '#7a8090', size: 0.35 }, // Ship graveyard
    { boids: createSchool(180, -12, 180, 40, 40), color: '#d0a080', size: 0.28 }, // Volcanic
    { boids: createSchool(0, -25, -220, 70, 60), color: '#6080d0', size: 0.22 }, // Bioluminescent
    
    // Spread across the map
    { boids: createSchool(120, -10, -50, 40, 50), color: '#b0d0c0', size: 0.2 }, 
    { boids: createSchool(-80, -15, 120, 45, 45), color: '#90a0b0', size: 0.25 }, 
    { boids: createSchool(250, -20, 50, 35, 40), color: '#e0c0a0', size: 0.3 }, 
    { boids: createSchool(-200, -8, -250, 50, 55), color: '#5070a0', size: 0.22 }, 
    { boids: createSchool(100, -5, 250, 40, 45), color: '#80b090', size: 0.28 }, 
    { boids: createSchool(-50, -12, -150, 45, 50), color: '#c0b0c0', size: 0.24 }, 
    { boids: createSchool(220, -18, -200, 30, 35), color: '#605070', size: 0.32 }, 
    { boids: createSchool(-280, -10, 50, 35, 40), color: '#a0d0a0', size: 0.26 }, 
  ], []);
  
  const instancedRefs = useRef<(THREE.InstancedMesh | null)[]>([]);
  
  // Preallocate dummy object and quaternion helpers (once per component)
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const upVector = useMemo(() => new THREE.Vector3(0, 0, 1), []);
  const subPosCache = useMemo(() => new THREE.Vector3(), []);
  
  // Pre-calculate bounding spheres
  useMemo(() => {
    schools.forEach((school, i) => {
      const mesh = instancedRefs.current[i];
      if (mesh) {
        mesh.boundingSphere = new THREE.Sphere(school.boids[0].center, school.boids[0].radius + 10);
      }
    });
  }, [schools]);

  useFrame((state) => {
    const subPosRef = submarineRef?.current?.position;
    if (subPosRef) {
      subPosCache.copy(subPosRef);
    } else {
      subPosCache.set(0, 0, 0);
    }
    const cameraPos = state.camera.position;
    
    schools.forEach((school, schoolIdx) => {
      const mesh = instancedRefs.current[schoolIdx];
      if (!mesh) return;
      
      const center = school.boids[0].center;
      // Distance culling
      if (cameraPos.distanceToSquared(center) > 25000 + school.boids[0].radius * school.boids[0].radius) {
        return; // Too far, skip updates
      }
      
      const boids = school.boids;
      // Reduce boid count on lower quality
      const boidCount = quality === 'low' ? Math.floor(boids.length / 3) : quality === 'medium' ? Math.floor(boids.length / 1.5) : boids.length;
      
      // Cap neighbor checks to avoid O(n²) - sample max 8 neighbors
      const maxNeighborChecks = Math.min(8, boidCount - 1);
      
      for (let i = 0; i < boidCount; i++) {
        const boid = boids[i];
        
        // Flock toward school center
        // toCenter = (boid.center - boid.pos).normalize() * 0.008
        tempVec1.subVectors(boid.center, boid.pos).normalize().multiplyScalar(0.008);
        
        // Separation from neighbors (sampled subset to avoid O(n²))
        tempVec2.set(0, 0, 0); // separation accumulator
        let neighborCount = 0;
        
        // Sample neighbors with stride to reduce checks
        const stride = Math.max(1, Math.floor(boidCount / maxNeighborChecks));
        for (let j = (i + 1) % boidCount; neighborCount < maxNeighborChecks; j = (j + stride) % boidCount) {
          if (j === i) {
            j = (j + stride) % boidCount;
            if (j === i) break;
            continue;
          }
          
          const other = boids[j];
          const distSq = boid.pos.distanceToSquared(other.pos);
          
          if (distSq < 4) { // dist < 2
            tempVec3.subVectors(boid.pos, other.pos).normalize().multiplyScalar(0.02);
            tempVec2.add(tempVec3);
            neighborCount++;
          }
          
          neighborCount++; // count check even if not close
          if (neighborCount >= maxNeighborChecks) break;
        }
        
        if (neighborCount > 0) {
          tempVec2.divideScalar(neighborCount);
        }
        
        // Flee submarine
        const distToSubSq = boid.pos.distanceToSquared(subPosCache);
        tempVec3.set(0, 0, 0); // fleeForce
        
        if (distToSubSq < 400) { // dist < 20
          const distToSub = Math.sqrt(distToSubSq);
          tempVec3.subVectors(boid.pos, subPosCache).normalize().multiplyScalar(0.08 * (20 - distToSub) / 20);
        }
        
        // Apply forces
        boid.vel.add(tempVec1).add(tempVec2).add(tempVec3);
        
        // Keep within school bounds
        const distFromCenterSq = boid.pos.distanceToSquared(boid.center);
        const radiusSq = boid.radius * boid.radius;
        
        if (distFromCenterSq > radiusSq) {
          tempVec4.subVectors(boid.center, boid.pos).normalize().multiplyScalar(0.02);
          boid.vel.add(tempVec4);
        }
        
        // Speed limits
        boid.vel.clampLength(0.05, 0.25);
        
        // Update position
        boid.pos.add(boid.vel);
        
        // Set instance matrix (reuse dummy object)
        dummy.position.copy(boid.pos);
        dummy.quaternion.setFromUnitVectors(upVector, tempVec1.copy(boid.vel).normalize());
        dummy.scale.set(school.size, school.size, school.size);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      
      // Hide the rest if quality is lower
      for (let i = boidCount; i < boids.length; i++) {
        dummy.scale.set(0, 0, 0);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      
      mesh.instanceMatrix.needsUpdate = true;
    });
  });
  
  return (
    <group>
      {schools.map((school, idx) => (
        <instancedMesh
          key={idx}
          ref={el => { instancedRefs.current[idx] = el; }}
          args={[new THREE.ConeGeometry(1, 2, 4), undefined, school.boids.length]}
        >
          <meshStandardMaterial color={school.color} metalness={0.6} roughness={0.3} />
        </instancedMesh>
      ))}
    </group>
  );
}
