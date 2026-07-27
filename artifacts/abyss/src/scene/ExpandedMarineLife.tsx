import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useAbyssStore } from '../store/useAbyssStore';
import { getRegionAt } from './regions';

const SPECIES_DATA = {
  greatWhite: { name: 'GREAT WHITE SHARK', scientific: 'Carcharodon carcharias', desc: 'Apex predator with incredible olfactory senses.', size: '4 - 6 m', diet: 'Fish, Marine Mammals', status: 'Vulnerable' },
  hammerhead: { name: 'HAMMERHEAD SHARK', scientific: 'Sphyrna mokarran', desc: 'Distinctive head shape provides enhanced sensory perception.', size: '3 - 6 m', diet: 'Fish, Rays, Squid', status: 'Endangered' },
  tigerShark: { name: 'TIGER SHARK', scientific: 'Galeocerdo cuvier', desc: 'Solitary hunter with distinctive dark stripes.', size: '3 - 5 m', diet: 'Fish, Seals, Birds', status: 'Near Threatened' },
  whaleShark: { name: 'WHALE SHARK', scientific: 'Rhincodon typus', desc: 'Largest fish in the ocean. Gentle filter feeder.', size: '12 - 18 m', diet: 'Plankton, Krill', status: 'Endangered' },
  blueWhale: { name: 'BLUE WHALE', scientific: 'Balaenoptera musculus', desc: 'The largest animal to have ever lived.', size: '24 - 30 m', diet: 'Krill', status: 'Endangered' },
  humpback: { name: 'HUMPBACK WHALE', scientific: 'Megaptera novaeangliae', desc: 'Known for complex songs and acrobatic breaches.', size: '12 - 16 m', diet: 'Krill, Small Fish', status: 'Least Concern' },
  orca: { name: 'ORCA', scientific: 'Orcinus orca', desc: 'Intelligent apex predator. Lives in tight-knit family pods.', size: '6 - 8 m', diet: 'Fish, Seals, Whales', status: 'Data Deficient' },
  dolphin: { name: 'BOTTLENOSE DOLPHIN', scientific: 'Tursiops truncatus', desc: 'Highly intelligent and social marine mammal.', size: '2 - 4 m', diet: 'Fish, Squid', status: 'Least Concern' },
  seaTurtle: { name: 'GREEN SEA TURTLE', scientific: 'Chelonia mydas', desc: 'Ancient reptile that migrates thousands of miles.', size: '1 - 1.5 m', diet: 'Seagrass, Algae', status: 'Endangered' },
  seal: { name: 'HARBOR SEAL', scientific: 'Phoca vitulina', desc: 'Agile swimmer that rests on rocky shores.', size: '1.5 - 2 m', diet: 'Fish, Squid', status: 'Least Concern' },
  mantaRay: { name: 'GIANT MANTA RAY', scientific: 'Mobula birostris', desc: 'Graceful filter feeder with enormous wingspan.', size: '7 m wingspan', diet: 'Plankton', status: 'Endangered' },
  stingray: { name: 'SOUTHERN STINGRAY', scientific: 'Hypanus americanus', desc: 'Bottom-dwelling ray with venomous tail spine.', size: '1.5 m wingspan', diet: 'Crustaceans, Mollusks', status: 'Least Concern' },
  octopus: { name: 'GIANT PACIFIC OCTOPUS', scientific: 'Enteroctopus dofleini', desc: 'Highly intelligent invertebrate with color-changing skin.', size: '4 - 5 m', diet: 'Crabs, Shrimp, Fish', status: 'Least Concern' },
  giantSquid: { name: 'GIANT SQUID', scientific: 'Architeuthis dux', desc: 'Mysterious deep-sea dweller with enormous eyes.', size: '12 - 13 m', diet: 'Deep sea fish', status: 'Least Concern' },
  tuna: { name: 'BLUEFIN TUNA', scientific: 'Thunnus thynnus', desc: 'Fastest swimmer in the ocean.', size: '2 - 3 m', diet: 'Small Fish, Squid', status: 'Endangered' },
  swordfish: { name: 'SWORDFISH', scientific: 'Xiphias gladius', desc: 'Predator with a long, flat bill.', size: '3 - 4.5 m', diet: 'Fish, Squid', status: 'Least Concern' },
  barracuda: { name: 'GREAT BARRACUDA', scientific: 'Sphyraena barracuda', desc: 'Fierce, opportunistic predator.', size: '1.5 - 2 m', diet: 'Fish', status: 'Least Concern' },
  grouper: { name: 'GOLIATH GROUPER', scientific: 'Epinephelus itajara', desc: 'Massive, territorial reef dweller.', size: '2 - 2.5 m', diet: 'Crustaceans, Fish', status: 'Vulnerable' },
};

interface Animal {
  id: number;
  species: keyof typeof SPECIES_DATA;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  noiseOffset: THREE.Vector3;
  scale: number;
}

// Preallocated temp vectors (module-level)
const tempVec1 = new THREE.Vector3();
const tempVec2 = new THREE.Vector3();
const tempVec3 = new THREE.Vector3();
const tempVec4 = new THREE.Vector3();

export function ExpandedMarineLife() {
  const submarineRef = useAbyssStore(s => s.submarineRef);
  const visionMode = useAbyssStore(s => s.visionMode);
  const setSelectedAnimal = useAbyssStore(s => s.setSelectedAnimal);

  const isAI = visionMode === 'ai';

  // Generate animals per region (memoized once)
  const animals = useMemo(() => {
    const result: Animal[] = [];
    let id = 0;
    
    // Central Area / Tour Path - Patrolling Great White
    result.push({
      id: id++,
      species: 'greatWhite',
      pos: new THREE.Vector3(15, 5, 15),
      vel: new THREE.Vector3(0.08, 0, 0.08),
      noiseOffset: new THREE.Vector3(Math.random() * 100, Math.random() * 100, Math.random() * 100),
      scale: 1.5,
    });
    
    // Central Area - Tuna and Swordfish
    for (let i = 0; i < 4; i++) {
      result.push({
        id: id++,
        species: 'tuna',
        pos: new THREE.Vector3(Math.random() * 30, -5 + Math.random() * 10, Math.random() * 30),
        vel: new THREE.Vector3((Math.random() - 0.5) * 0.2, 0, (Math.random() - 0.5) * 0.2),
        noiseOffset: new THREE.Vector3(Math.random() * 100, Math.random() * 100, Math.random() * 100),
        scale: 1.0,
      });
    }
    
    for (let i = 0; i < 2; i++) {
      result.push({
        id: id++,
        species: 'swordfish',
        pos: new THREE.Vector3(-20 + Math.random() * 40, -10 + Math.random() * 15, -20 + Math.random() * 40),
        vel: new THREE.Vector3((Math.random() - 0.5) * 0.25, 0, (Math.random() - 0.5) * 0.25),
        noiseOffset: new THREE.Vector3(Math.random() * 100, Math.random() * 100, Math.random() * 100),
        scale: 1.2,
      });
    }

    // Barracuda pack near Ship Graveyard / Corals
    for (let i = 0; i < 5; i++) {
      result.push({
        id: id++,
        species: 'barracuda',
        pos: new THREE.Vector3(30 + Math.random() * 20, -15 + Math.random() * 10, -40 + Math.random() * 20),
        vel: new THREE.Vector3((Math.random() - 0.5) * 0.15, 0, (Math.random() - 0.5) * 0.15),
        noiseOffset: new THREE.Vector3(Math.random() * 100, Math.random() * 100, Math.random() * 100),
        scale: 1.1,
      });
    }

    // Grouper near Coral Reef
    result.push({
      id: id++,
      species: 'grouper',
      pos: new THREE.Vector3(40, -20, 40),
      vel: new THREE.Vector3(0.02, 0, 0.02),
      noiseOffset: new THREE.Vector3(Math.random() * 100, Math.random() * 100, Math.random() * 100),
      scale: 1.4,
    });
    
    // Coral Reef - tropical species
    for (let i = 0; i < 2; i++) {
      result.push({
        id: id++,
        species: 'seaTurtle',
        pos: new THREE.Vector3((Math.random() - 0.5) * 60, -15 + Math.random() * 10, (Math.random() - 0.5) * 60),
        vel: new THREE.Vector3((Math.random() - 0.5) * 0.1, 0, (Math.random() - 0.5) * 0.1),
        noiseOffset: new THREE.Vector3(Math.random() * 100, Math.random() * 100, Math.random() * 100),
        scale: 1.2,
      });
    }
    
    result.push({
      id: id++,
      species: 'mantaRay',
      pos: new THREE.Vector3(30, -5, 30),
      vel: new THREE.Vector3(0.1, 0, 0.05),
      noiseOffset: new THREE.Vector3(Math.random() * 100, Math.random() * 100, Math.random() * 100),
      scale: 1.5,
    });
    
    for (let i = 0; i < 3; i++) {
      result.push({
        id: id++,
        species: 'stingray',
        pos: new THREE.Vector3((Math.random() - 0.5) * 50, -25, (Math.random() - 0.5) * 50),
        vel: new THREE.Vector3((Math.random() - 0.5) * 0.08, 0, (Math.random() - 0.5) * 0.08),
        noiseOffset: new THREE.Vector3(Math.random() * 100, Math.random() * 100, Math.random() * 100),
        scale: 0.8,
      });
    }
    
    // Kelp Forest - seals, dolphins
    for (let i = 0; i < 2; i++) {
      result.push({
        id: id++,
        species: 'seal',
        pos: new THREE.Vector3(-150 + (Math.random() - 0.5) * 60, -10 + Math.random() * 10, 180 + (Math.random() - 0.5) * 60),
        vel: new THREE.Vector3((Math.random() - 0.5) * 0.15, 0, (Math.random() - 0.5) * 0.15),
        noiseOffset: new THREE.Vector3(Math.random() * 100, Math.random() * 100, Math.random() * 100),
        scale: 1,
      });
    }
    
    for (let i = 0; i < 4; i++) {
      result.push({
        id: id++,
        species: 'dolphin',
        pos: new THREE.Vector3(-150 + (Math.random() - 0.5) * 80, 0 + Math.random() * 15, 180 + (Math.random() - 0.5) * 80),
        vel: new THREE.Vector3((Math.random() - 0.5) * 0.2, 0, (Math.random() - 0.5) * 0.2),
        noiseOffset: new THREE.Vector3(Math.random() * 100, Math.random() * 100, Math.random() * 100),
        scale: 1.2,
      });
    }
    
    // Deep Trench - giant squid, deep sharks
    result.push({
      id: id++,
      species: 'giantSquid',
      pos: new THREE.Vector3(200, -45, -150),
      vel: new THREE.Vector3(0, 0, 0),
      noiseOffset: new THREE.Vector3(Math.random() * 100, Math.random() * 100, Math.random() * 100),
      scale: 2,
    });
    
    // Ship Graveyard - sharks, octopus
    for (let i = 0; i < 2; i++) {
      result.push({
        id: id++,
        species: 'greatWhite',
        pos: new THREE.Vector3(-180 + (Math.random() - 0.5) * 60, -5, -120 + (Math.random() - 0.5) * 60),
        vel: new THREE.Vector3((Math.random() - 0.5) * 0.15, 0, (Math.random() - 0.5) * 0.15),
        noiseOffset: new THREE.Vector3(Math.random() * 100, Math.random() * 100, Math.random() * 100),
        scale: 1.5,
      });
    }
    
    result.push({
      id: id++,
      species: 'tigerShark',
      pos: new THREE.Vector3(-180, -10, -120),
      vel: new THREE.Vector3(0.1, 0, 0.1),
      noiseOffset: new THREE.Vector3(Math.random() * 100, Math.random() * 100, Math.random() * 100),
      scale: 1.3,
    });
    
    result.push({
      id: id++,
      species: 'octopus',
      pos: new THREE.Vector3(-200, -30, -100),
      vel: new THREE.Vector3(0, 0, 0),
      noiseOffset: new THREE.Vector3(Math.random() * 100, Math.random() * 100, Math.random() * 100),
      scale: 1.2,
    });
    
    // Volcanic Area - hammerhead
    result.push({
      id: id++,
      species: 'hammerhead',
      pos: new THREE.Vector3(180, -8, 180),
      vel: new THREE.Vector3(0.12, 0, 0.08),
      noiseOffset: new THREE.Vector3(Math.random() * 100, Math.random() * 100, Math.random() * 100),
      scale: 1.4,
    });
    
    // Open Ocean - whales, whale shark, orcas
    result.push({
      id: id++,
      species: 'blueWhale',
      pos: new THREE.Vector3(100, 30, -100),
      vel: new THREE.Vector3(0.05, 0, 0.05),
      noiseOffset: new THREE.Vector3(Math.random() * 100, Math.random() * 100, Math.random() * 100),
      scale: 3,
    });
    
    result.push({
      id: id++,
      species: 'humpback',
      pos: new THREE.Vector3(-120, 25, 80),
      vel: new THREE.Vector3(0.06, 0, -0.05),
      noiseOffset: new THREE.Vector3(Math.random() * 100, Math.random() * 100, Math.random() * 100),
      scale: 2.5,
    });
    
    for (let i = 0; i < 3; i++) {
      result.push({
        id: id++,
        species: 'orca',
        pos: new THREE.Vector3(150 + i * 15, 10, 50 + i * 10),
        vel: new THREE.Vector3(0.15, 0, 0.1),
        noiseOffset: new THREE.Vector3(Math.random() * 100, Math.random() * 100, Math.random() * 100),
        scale: 1.8,
      });
    }
    
    result.push({
      id: id++,
      species: 'whaleShark',
      pos: new THREE.Vector3(0, 15, -200),
      vel: new THREE.Vector3(0.04, 0, 0.06),
      noiseOffset: new THREE.Vector3(Math.random() * 100, Math.random() * 100, Math.random() * 100),
      scale: 2.8,
    });
    
    // Bioluminescent Zone - more turtles
    result.push({
      id: id++,
      species: 'seaTurtle',
      pos: new THREE.Vector3(20, -20, -220),
      vel: new THREE.Vector3(0.05, 0, 0.05),
      noiseOffset: new THREE.Vector3(Math.random() * 100, Math.random() * 100, Math.random() * 100),
      scale: 1.1,
    });
    
    return result;
  }, []);

  // Preallocate submarine position cache
  const subPosCache = useMemo(() => new THREE.Vector3(), []);

  // Update animal positions with steering behavior
  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    const subPosRef = submarineRef?.current?.position;
    
    if (subPosRef) {
      subPosCache.copy(subPosRef);
    } else {
      subPosCache.set(0, 0, 0);
    }
    
    for (let i = 0; i < animals.length; i++) {
      const animal = animals[i];
      
      // Noise-based wandering
      const noiseX = Math.sin((t + animal.noiseOffset.x) * 0.3) * 0.02;
      const noiseZ = Math.cos((t + animal.noiseOffset.z) * 0.3) * 0.02;
      
      animal.vel.x += noiseX;
      animal.vel.z += noiseZ;
      
      // Flee from submarine if too close
      const distToSubSq = animal.pos.distanceToSquared(subPosCache);
      if (distToSubSq < 400) { // dist < 20
        const distToSub = Math.sqrt(distToSubSq);
        tempVec1.subVectors(animal.pos, subPosCache).normalize();
        const fleeMagnitude = 0.05 * (20 - distToSub) / 20;
        tempVec1.multiplyScalar(fleeMagnitude);
        animal.vel.add(tempVec1);
      }
      
      // Keep animals in their region bounds (soft boundary)
      const region = getRegionAt(animal.pos.x, animal.pos.z);
      tempVec2.set(region.center[0], animal.pos.y, region.center[1]); // regionCenter
      const distToCenterSq = animal.pos.distanceToSquared(tempVec2);
      const boundaryRadiusSq = (region.radius * 0.8) * (region.radius * 0.8);
      
      if (distToCenterSq > boundaryRadiusSq) {
        tempVec3.subVectors(tempVec2, animal.pos).normalize().multiplyScalar(0.01);
        animal.vel.add(tempVec3);
      }
      
      // Speed limits per species
      const maxSpeed = (animal.species === 'octopus' || animal.species === 'giantSquid') ? 0.05 : 0.2;
      animal.vel.clampLength(0, maxSpeed);
      
      // Apply velocity
      animal.pos.add(animal.vel);
      
      // Damping
      animal.vel.multiplyScalar(0.99);
    }
  });

  return (
    <group>
      {animals.map(animal => {
        const data = SPECIES_DATA[animal.species];
        
        return (
          <AnimalGroup 
            key={animal.id} 
            animal={animal} 
            data={data} 
            isAI={isAI} 
            setSelectedAnimal={setSelectedAnimal} 
          />
        );
      })}
    </group>
  );
}

function AnimalGroup({ animal, data, isAI, setSelectedAnimal }: { animal: Animal; data: any; isAI: boolean; setSelectedAnimal: any }) {
  const groupRef = useRef<THREE.Group>(null);
  
  useFrame((state) => {
    if (groupRef.current) {
      groupRef.current.position.copy(animal.pos);
      // Distance culling
      const distSq = state.camera.position.distanceToSquared(animal.pos);
      groupRef.current.visible = distSq < 40000; // ~200 units
    }
  });

  return (
    <group
      ref={groupRef}
      scale={animal.scale}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        document.body.style.cursor = "";
      }}
      onClick={(e) => {
        e.stopPropagation();
        setSelectedAnimal(data);
      }}
    >
      <AnimalMesh species={animal.species} velocity={animal.vel} isAI={isAI} />
    </group>
  );
}

function AnimalMesh({ species, velocity, isAI }: { species: keyof typeof SPECIES_DATA; velocity: THREE.Vector3; isAI: boolean }) {
  const meshRef = useRef<THREE.Group>(null);
  
  // Preallocate direction vector and unit vectors
  const directionRef = useRef(new THREE.Vector3());
  const unitXRef = useRef(new THREE.Vector3(1, 0, 0));
  
  useFrame(() => {
    if (meshRef.current && velocity.lengthSq() > 0.001) {
      directionRef.current.copy(velocity).normalize();
      meshRef.current.quaternion.setFromUnitVectors(unitXRef.current, directionRef.current);
    }
  });
  
  switch (species) {
    case 'greatWhite':
    case 'tigerShark':
      return (
        <group ref={meshRef}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.3, 0.8, 4, 16]} />
            <meshStandardMaterial color={species === 'greatWhite' ? '#666666' : '#554433'} />
            {isAI && <meshBasicMaterial color="#00E5FF" wireframe />}
          </mesh>
          <mesh position={[0, 0.9, 0]} rotation={[-0.3, 0, 0]}>
            <coneGeometry args={[0.4, 1.2, 4]} />
            <meshStandardMaterial color={species === 'greatWhite' ? '#555555' : '#443322'} />
          </mesh>
          <mesh position={[-1, 0, 0]}>
            <coneGeometry args={[0.4, 0.8, 4]} />
            <meshStandardMaterial color={species === 'greatWhite' ? '#555555' : '#443322'} />
          </mesh>
        </group>
      );
    
    case 'hammerhead':
      return (
        <group ref={meshRef}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.3, 0.7, 3.5, 16]} />
            <meshStandardMaterial color="#777777" />
            {isAI && <meshBasicMaterial color="#00E5FF" wireframe />}
          </mesh>
          <mesh position={[1.5, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
            <boxGeometry args={[1.8, 0.2, 0.3]} />
            <meshStandardMaterial color="#666666" />
          </mesh>
          <mesh position={[0, 0.8, 0]} rotation={[-0.3, 0, 0]}>
            <coneGeometry args={[0.35, 1, 4]} />
            <meshStandardMaterial color="#666666" />
          </mesh>
        </group>
      );
    
    case 'whaleShark':
      return (
        <group ref={meshRef}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <capsuleGeometry args={[1.5, 8, 16, 32]} />
            <meshStandardMaterial color="#334455">
              <meshStandardMaterial attach="material" color="#334455" />
            </meshStandardMaterial>
            {isAI && <meshBasicMaterial color="#00E5FF" wireframe />}
          </mesh>
          <mesh position={[-3, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[2, 3, 4]} />
            <meshStandardMaterial color="#334455" />
          </mesh>
        </group>
      );
    
    case 'blueWhale':
      return (
        <group ref={meshRef}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <capsuleGeometry args={[2, 10, 16, 32]} />
            <meshStandardMaterial color="#1c3a5c" />
            {isAI && <meshBasicMaterial color="#00E5FF" wireframe />}
          </mesh>
          <mesh position={[-5, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[3, 4, 4]} />
            <meshStandardMaterial color="#1c3a5c" />
          </mesh>
        </group>
      );
    
    case 'humpback':
      return (
        <group ref={meshRef}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <capsuleGeometry args={[1.8, 8, 16, 32]} />
            <meshStandardMaterial color="#2c4a6c" />
            {isAI && <meshBasicMaterial color="#00E5FF" wireframe />}
          </mesh>
          <mesh position={[-4, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[2.5, 3.5, 4]} />
            <meshStandardMaterial color="#2c4a6c" />
          </mesh>
          <mesh position={[0, 0, -2]} rotation={[0, 0.3, 0]}>
            <boxGeometry args={[3, 0.5, 1.5]} />
            <meshStandardMaterial color="#2c4a6c" />
          </mesh>
          <mesh position={[0, 0, 2]} rotation={[0, -0.3, 0]}>
            <boxGeometry args={[3, 0.5, 1.5]} />
            <meshStandardMaterial color="#2c4a6c" />
          </mesh>
        </group>
      );
    
    case 'orca':
      return (
        <group ref={meshRef}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <capsuleGeometry args={[1.2, 5, 16, 32]} />
            <meshStandardMaterial color="#111111" />
            {isAI && <meshBasicMaterial color="#00E5FF" wireframe />}
          </mesh>
          <mesh position={[1, -0.5, 0]}>
            <sphereGeometry args={[0.8, 16, 16]} />
            <meshStandardMaterial color="#ffffff" />
          </mesh>
          <mesh position={[0, 1.3, 0]} rotation={[-0.2, 0, 0]}>
            <coneGeometry args={[0.5, 1.5, 4]} />
            <meshStandardMaterial color="#111111" />
          </mesh>
        </group>
      );
    
    case 'dolphin':
      return (
        <group ref={meshRef}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <capsuleGeometry args={[0.6, 2, 16, 32]} />
            <meshStandardMaterial color="#4a5a6a" />
            {isAI && <meshBasicMaterial color="#00E5FF" wireframe />}
          </mesh>
          <mesh position={[0, 0.7, 0]} rotation={[-0.2, 0, 0]}>
            <coneGeometry args={[0.25, 0.8, 4]} />
            <meshStandardMaterial color="#4a5a6a" />
          </mesh>
          <mesh position={[-0.8, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <coneGeometry args={[0.4, 0.6, 4]} />
            <meshStandardMaterial color="#4a5a6a" />
          </mesh>
        </group>
      );
    
    case 'seaTurtle':
      return (
        <group ref={meshRef}>
          <mesh scale={[1.2, 0.5, 1.5]}>
            <sphereGeometry args={[1, 16, 16]} />
            <meshStandardMaterial color="#2c4c2c" roughness={0.9} />
            {isAI && <meshBasicMaterial color="#00E5FF" wireframe />}
          </mesh>
          <mesh position={[1, 0, 0.8]} rotation={[0, 0.3, 0]}>
            <boxGeometry args={[1.2, 0.1, 0.4]} />
            <meshStandardMaterial color="#1a3a1a" />
          </mesh>
          <mesh position={[1, 0, -0.8]} rotation={[0, -0.3, 0]}>
            <boxGeometry args={[1.2, 0.1, 0.4]} />
            <meshStandardMaterial color="#1a3a1a" />
          </mesh>
          <mesh position={[0.5, 0, 0]}>
            <sphereGeometry args={[0.4, 12, 12]} />
            <meshStandardMaterial color="#2a3a2a" />
          </mesh>
        </group>
      );
    
    case 'seal':
      return (
        <group ref={meshRef}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <capsuleGeometry args={[0.5, 1.5, 16, 32]} />
            <meshStandardMaterial color="#3a3a3a" />
            {isAI && <meshBasicMaterial color="#00E5FF" wireframe />}
          </mesh>
          <mesh position={[-0.8, 0, 0.3]} rotation={[0, 0.5, 0]}>
            <boxGeometry args={[0.6, 0.1, 0.4]} />
            <meshStandardMaterial color="#2a2a2a" />
          </mesh>
          <mesh position={[-0.8, 0, -0.3]} rotation={[0, -0.5, 0]}>
            <boxGeometry args={[0.6, 0.1, 0.4]} />
            <meshStandardMaterial color="#2a2a2a" />
          </mesh>
        </group>
      );
    
    case 'mantaRay':
      return (
        <group ref={meshRef}>
          <mesh position={[-1.5, 0, 0]} rotation={[0, 0, 0.2]}>
            <boxGeometry args={[3, 0.1, 2]} />
            <meshStandardMaterial color="#111111" />
            {isAI && <meshBasicMaterial color="#00E5FF" wireframe />}
          </mesh>
          <mesh position={[1.5, 0, 0]} rotation={[0, 0, -0.2]}>
            <boxGeometry args={[3, 0.1, 2]} />
            <meshStandardMaterial color="#111111" />
          </mesh>
          <mesh position={[0, 0, 0.8]}>
            <boxGeometry args={[1, 0.1, 1]} />
            <meshStandardMaterial color="#111111" />
          </mesh>
        </group>
      );
    
    case 'stingray':
      return (
        <group ref={meshRef}>
          <mesh rotation={[0, 0, 0]}>
            <circleGeometry args={[1, 16]} />
            <meshStandardMaterial color="#5a4a3a" side={THREE.DoubleSide} />
            {isAI && <meshBasicMaterial color="#00E5FF" wireframe />}
          </mesh>
          <mesh position={[-0.8, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.05, 0.05, 1.5, 8]} />
            <meshStandardMaterial color="#4a3a2a" />
          </mesh>
        </group>
      );
    
    case 'octopus':
      return (
        <group ref={meshRef}>
          <mesh>
            <sphereGeometry args={[1, 16, 16]} />
            <meshStandardMaterial color="#aa5555" />
            {isAI && <meshBasicMaterial color="#00E5FF" wireframe />}
          </mesh>
          {Array.from({ length: 8 }).map((_, i) => (
            <mesh
              key={i}
              position={[
                Math.sin((i / 8) * Math.PI * 2) * 0.8,
                -1.2,
                Math.cos((i / 8) * Math.PI * 2) * 0.8
              ]}
              rotation={[0.4, 0, 0]}
            >
              <cylinderGeometry args={[0.15, 0.05, 2, 8]} />
              <meshStandardMaterial color="#994444" />
            </mesh>
          ))}
        </group>
      );
    
    case 'giantSquid':
      return (
        <group ref={meshRef}>
          <mesh>
            <coneGeometry args={[1.5, 6, 16]} />
            <meshStandardMaterial color="#882222" emissive="#aa2222" emissiveIntensity={0.2} />
            {isAI && <meshBasicMaterial color="#00E5FF" wireframe />}
          </mesh>
          {Array.from({ length: 10 }).map((_, i) => (
            <mesh
              key={i}
              position={[
                Math.sin((i / 10) * Math.PI * 2) * 1.2,
                -3.5,
                Math.cos((i / 10) * Math.PI * 2) * 1.2
              ]}
              rotation={[0.3, 0, 0]}
            >
              <cylinderGeometry args={[0.25, 0.08, 5, 8]} />
              <meshStandardMaterial color="#771111" />
            </mesh>
          ))}
          <mesh position={[0.5, 1, 0]}>
            <sphereGeometry args={[0.4, 16, 16]} />
            <meshStandardMaterial color="#ffaa00" emissive="#ffaa00" emissiveIntensity={0.5} />
          </mesh>
          <mesh position={[-0.5, 1, 0]}>
            <sphereGeometry args={[0.4, 16, 16]} />
            <meshStandardMaterial color="#ffaa00" emissive="#ffaa00" emissiveIntensity={0.5} />
          </mesh>
        </group>
      );
    
    case 'tuna':
      return (
        <group ref={meshRef}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <capsuleGeometry args={[0.4, 2, 8, 16]} />
            <meshStandardMaterial color="#224488" />
            {isAI && <meshBasicMaterial color="#00E5FF" wireframe />}
          </mesh>
          <mesh position={[0, 0.5, 0]} rotation={[-0.3, 0, 0]}>
            <coneGeometry args={[0.1, 0.8, 4]} />
            <meshStandardMaterial color="#224488" />
          </mesh>
        </group>
      );
    case 'swordfish':
      return (
        <group ref={meshRef}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <capsuleGeometry args={[0.3, 2.5, 8, 16]} />
            <meshStandardMaterial color="#445566" />
            {isAI && <meshBasicMaterial color="#00E5FF" wireframe />}
          </mesh>
          <mesh position={[2, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
            <cylinderGeometry args={[0.02, 0.05, 2, 8]} />
            <meshStandardMaterial color="#223344" />
          </mesh>
          <mesh position={[0, 0.4, 0]} rotation={[-0.3, 0, 0]}>
            <coneGeometry args={[0.15, 1, 4]} />
            <meshStandardMaterial color="#445566" />
          </mesh>
        </group>
      );
    case 'barracuda':
      return (
        <group ref={meshRef}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.2, 0.15, 2, 8]} />
            <meshStandardMaterial color="#778899" />
            {isAI && <meshBasicMaterial color="#00E5FF" wireframe />}
          </mesh>
          <mesh position={[1, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
            <coneGeometry args={[0.2, 0.8, 8]} />
            <meshStandardMaterial color="#778899" />
          </mesh>
        </group>
      );
    case 'grouper':
      return (
        <group ref={meshRef}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <capsuleGeometry args={[0.8, 1.5, 16, 16]} />
            <meshStandardMaterial color="#665544" />
            {isAI && <meshBasicMaterial color="#00E5FF" wireframe />}
          </mesh>
          <mesh position={[-1, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <coneGeometry args={[0.6, 1, 8]} />
            <meshStandardMaterial color="#665544" />
          </mesh>
        </group>
      );
    default:
      return <mesh />;
  }
}
