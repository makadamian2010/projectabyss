import { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CockpitControlPanel } from './CockpitControlPanel';
import { useAbyssStore } from '../store/useAbyssStore';

/**
 * Interior rooms rendered inside the submarine group (sub-relative coords).
 * The hull capsule is front-side only, so from inside the camera sees the
 * ocean through any gap in the interior walls — those gaps are the
 * "panoramic windows".
 *
 * Layout along X (bow = +X):
 *   Observation Deck:  x ~ 4.2 .. 7.2
 *   Captain's Bridge:  x ~ -0.6 .. 4.2
 *   AI Command Center: x ~ -2.7 .. -0.6
 *   Science Lab:       x ~ -4.5 .. -2.7
 *   Crew Quarters:     x ~ -5.9 .. -4.5
 *   Engine Room:       x ~ -7.1 .. -5.9 (inside the tapering stern cap)
 */

const HOLO = '#00E5FF';

function HoloScreen({ position, rotation = [0, 0, 0] as [number, number, number], size = [1.2, 0.7] as [number, number], color = HOLO, terminalId }: {
  position: [number, number, number];
  rotation?: [number, number, number];
  size?: [number, number];
  color?: string;
  /** When set, the screen becomes a clickable terminal that opens a HUD detail panel */
  terminalId?: string;
}) {
  const matRef = useRef<THREE.MeshBasicMaterial>(null);
  const [hovered, setHovered] = useState(false);
  const setActiveTerminal = useAbyssStore(s => s.setActiveTerminal);
  const interactive = !!terminalId;
  useFrame((state) => {
    if (matRef.current) {
      const base = hovered ? 0.65 : 0.35;
      matRef.current.opacity = base + Math.sin(state.clock.elapsedTime * 4 + position[0] * 7) * 0.1;
    }
  });
  return (
    <group position={position} rotation={rotation}>
      <mesh
        onClick={interactive ? (e) => { e.stopPropagation(); setActiveTerminal(terminalId!); } : undefined}
        onPointerOver={interactive ? (e) => { e.stopPropagation(); setHovered(true); document.body.style.cursor = 'pointer'; } : undefined}
        onPointerOut={interactive ? () => { setHovered(false); document.body.style.cursor = 'auto'; } : undefined}
      >
        <planeGeometry args={size} />
        <meshBasicMaterial ref={matRef} color={color} transparent opacity={0.4} side={THREE.DoubleSide} />
      </mesh>
      {/* frame */}
      <mesh position={[0, 0, -0.01]}>
        <planeGeometry args={[size[0] + 0.08, size[1] + 0.08]} />
        <meshStandardMaterial color="#0a1420" metalness={0.7} roughness={0.3} side={THREE.DoubleSide} />
      </mesh>
      {/* interaction hint: pulsing corner brackets on interactive screens */}
      {interactive && (
        <mesh position={[size[0] / 2 - 0.06, size[1] / 2 - 0.06, 0.005]}>
          <ringGeometry args={[0.025, 0.04, 16]} />
          <meshBasicMaterial color={color} transparent opacity={hovered ? 1 : 0.6} side={THREE.DoubleSide} />
        </mesh>
      )}
    </group>
  );
}

function HoloGlobe({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  const globeRef = useRef<THREE.Group>(null);
  useFrame((state, delta) => {
    if (globeRef.current) {
      globeRef.current.rotation.y += delta * 0.6;
      globeRef.current.position.y = position[1] + Math.sin(state.clock.elapsedTime * 1.5) * 0.05;
    }
  });
  return (
    <group>
      {/* pedestal */}
      <mesh position={[position[0], position[1] - 0.45 * scale, position[2]]}>
        <cylinderGeometry args={[0.25 * scale, 0.35 * scale, 0.3 * scale, 16]} />
        <meshStandardMaterial color="#0a1420" metalness={0.8} roughness={0.3} />
      </mesh>
      <group ref={globeRef} position={position} scale={scale}>
        <mesh>
          <sphereGeometry args={[0.3, 16, 12]} />
          <meshBasicMaterial color={HOLO} wireframe transparent opacity={0.7} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.42, 0.008, 8, 48]} />
          <meshBasicMaterial color={HOLO} transparent opacity={0.5} />
        </mesh>
      </group>
      <pointLight position={position} color={HOLO} intensity={0.8} distance={3} />
    </group>
  );
}

function InstrumentBank({ position, rotation = [0, 0, 0] as [number, number, number], count = 5 }: {
  position: [number, number, number];
  rotation?: [number, number, number];
  count?: number;
}) {
  const barsRef = useRef<THREE.Mesh[]>([]);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    barsRef.current.forEach((bar, i) => {
      if (bar) {
        const h = 0.08 + Math.abs(Math.sin(t * (1.2 + i * 0.37) + i)) * 0.22;
        bar.scale.y = h / 0.15;
      }
    });
  });
  return (
    <group position={position} rotation={rotation}>
      {/* console body */}
      <mesh position={[0, -0.15, 0]} rotation={[-0.4, 0, 0]}>
        <boxGeometry args={[count * 0.22 + 0.2, 0.05, 0.4]} />
        <meshStandardMaterial color="#101826" metalness={0.7} roughness={0.4} />
      </mesh>
      {Array.from({ length: count }).map((_, i) => (
        <mesh
          key={i}
          ref={el => { if (el) barsRef.current[i] = el; }}
          position={[(i - (count - 1) / 2) * 0.22, 0.05, 0]}
        >
          <boxGeometry args={[0.1, 0.15, 0.03]} />
          <meshStandardMaterial color={HOLO} emissive={HOLO} emissiveIntensity={1.5} />
        </mesh>
      ))}
    </group>
  );
}

function WallPanel({ position, size, rotation = [0, 0, 0] as [number, number, number] }: {
  position: [number, number, number];
  size: [number, number, number];
  rotation?: [number, number, number];
}) {
  return (
    <mesh position={position} rotation={rotation}>
      <boxGeometry args={size} />
      <meshStandardMaterial color="#0d1524" metalness={0.6} roughness={0.5} side={THREE.DoubleSide} />
    </mesh>
  );
}

function WindowFrame({ position, rotation, width = 1.4, height = 1.1 }: {
  position: [number, number, number];
  rotation: [number, number, number];
  width?: number;
  height?: number;
}) {
  const t = 0.06;
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, height / 2, 0]}><boxGeometry args={[width + t, t, t]} /><meshStandardMaterial color="#16202f" metalness={0.8} roughness={0.3} /></mesh>
      <mesh position={[0, -height / 2, 0]}><boxGeometry args={[width + t, t, t]} /><meshStandardMaterial color="#16202f" metalness={0.8} roughness={0.3} /></mesh>
      <mesh position={[-width / 2, 0, 0]}><boxGeometry args={[t, height, t]} /><meshStandardMaterial color="#16202f" metalness={0.8} roughness={0.3} /></mesh>
      <mesh position={[width / 2, 0, 0]}><boxGeometry args={[t, height, t]} /><meshStandardMaterial color="#16202f" metalness={0.8} roughness={0.3} /></mesh>
      {/* faint glass */}
      <mesh>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial color="#66d9ff" transparent opacity={0.06} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
    </group>
  );
}

/** Glass specimen tank with a slowly rotating, bobbing bioluminescent specimen inside */
function SpecimenTank({ position, color = '#7CFFB2', height = 0.9 }: {
  position: [number, number, number];
  color?: string;
  height?: number;
}) {
  const specimenRef = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (specimenRef.current) {
      const t = state.clock.elapsedTime;
      specimenRef.current.rotation.y = t * 0.7 + position[0];
      specimenRef.current.position.y = Math.sin(t * 1.3 + position[2] * 3) * 0.06;
    }
  });
  return (
    <group position={position}>
      {/* base */}
      <mesh position={[0, -height / 2 - 0.06, 0]}>
        <cylinderGeometry args={[0.22, 0.26, 0.12, 16]} />
        <meshStandardMaterial color="#0a1420" metalness={0.8} roughness={0.3} />
      </mesh>
      {/* glass cylinder */}
      <mesh>
        <cylinderGeometry args={[0.18, 0.18, height, 16, 1, true]} />
        <meshBasicMaterial color={color} transparent opacity={0.12} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      {/* cap */}
      <mesh position={[0, height / 2 + 0.04, 0]}>
        <cylinderGeometry args={[0.2, 0.2, 0.08, 16]} />
        <meshStandardMaterial color="#0a1420" metalness={0.8} roughness={0.3} />
      </mesh>
      {/* specimen */}
      <group ref={specimenRef}>
        <mesh>
          <sphereGeometry args={[0.09, 10, 8]} />
          <meshBasicMaterial color={color} transparent opacity={0.85} />
        </mesh>
        {[0, 1, 2].map(i => (
          <mesh key={i} position={[Math.sin(i * 2.1) * 0.05, -0.12 - i * 0.03, Math.cos(i * 2.1) * 0.05]}>
            <cylinderGeometry args={[0.008, 0.02, 0.14, 6]} />
            <meshBasicMaterial color={color} transparent opacity={0.5} />
          </mesh>
        ))}
      </group>
      <pointLight color={color} intensity={0.5} distance={1.6} />
    </group>
  );
}

/** Stacked bunk with a flickering personal reading light */
function Bunk({ position, mirrored = false }: { position: [number, number, number]; mirrored?: boolean }) {
  const lampRef = useRef<THREE.MeshStandardMaterial>(null);
  useFrame((state) => {
    if (lampRef.current) {
      const t = state.clock.elapsedTime;
      lampRef.current.emissiveIntensity = 1.1 + Math.sin(t * 2.1 + position[2] * 5) * 0.4 + Math.sin(t * 7.3) * 0.1;
    }
  });
  const zSign = mirrored ? -1 : 1;
  return (
    <group position={position}>
      {[0, 0.65].map((y, i) => (
        <group key={i} position={[0, y, 0]}>
          <mesh>
            <boxGeometry args={[1.5, 0.08, 0.62]} />
            <meshStandardMaterial color="#13202f" metalness={0.4} roughness={0.6} />
          </mesh>
          {/* mattress + blanket */}
          <mesh position={[0, 0.07, 0]}>
            <boxGeometry args={[1.42, 0.07, 0.54]} />
            <meshStandardMaterial color={i === 0 ? '#1d3247' : '#26303f'} roughness={0.9} />
          </mesh>
          {/* pillow */}
          <mesh position={[-0.55, 0.12, 0]}>
            <boxGeometry args={[0.26, 0.06, 0.4]} />
            <meshStandardMaterial color="#3a4a5f" roughness={0.95} />
          </mesh>
        </group>
      ))}
      {/* frame posts */}
      {[-0.72, 0.72].map((x, i) => (
        <mesh key={i} position={[x, 0.32, 0.28 * zSign]}>
          <boxGeometry args={[0.05, 0.85, 0.05]} />
          <meshStandardMaterial color="#16202f" metalness={0.7} roughness={0.4} />
        </mesh>
      ))}
      {/* reading lamp over the lower bunk */}
      <mesh position={[0.5, 0.45, 0.25 * zSign]}>
        <sphereGeometry args={[0.045, 8, 8]} />
        <meshStandardMaterial ref={lampRef} color="#ffd9a0" emissive="#ffbe6b" emissiveIntensity={1.2} />
      </mesh>
      <pointLight position={[0.5, 0.45, 0.25 * zSign]} color="#ffbe6b" intensity={0.4} distance={1.8} />
    </group>
  );
}

/** Reactor core: pulsing energy column with counter-rotating containment rings */
function ReactorCore({ position }: { position: [number, number, number] }) {
  const ringA = useRef<THREE.Mesh>(null);
  const ringB = useRef<THREE.Mesh>(null);
  const coreMat = useRef<THREE.MeshBasicMaterial>(null);
  const lightRef = useRef<THREE.PointLight>(null);
  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (ringA.current) ringA.current.rotation.y += delta * 1.6;
    if (ringB.current) ringB.current.rotation.y -= delta * 1.1;
    const pulse = 0.6 + Math.abs(Math.sin(t * 2.2)) * 0.4;
    if (coreMat.current) coreMat.current.opacity = pulse;
    if (lightRef.current) lightRef.current.intensity = 0.8 + pulse;
  });
  return (
    <group position={position}>
      {/* housing */}
      <mesh position={[0, -0.55, 0]}>
        <cylinderGeometry args={[0.42, 0.5, 0.25, 16]} />
        <meshStandardMaterial color="#141018" metalness={0.85} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.72, 0]}>
        <cylinderGeometry args={[0.42, 0.36, 0.2, 16]} />
        <meshStandardMaterial color="#141018" metalness={0.85} roughness={0.3} />
      </mesh>
      {/* energy column */}
      <mesh position={[0, 0.08, 0]}>
        <cylinderGeometry args={[0.16, 0.16, 1.05, 12]} />
        <meshBasicMaterial ref={coreMat} color="#FF9E45" transparent opacity={0.8} />
      </mesh>
      {/* containment rings */}
      <mesh ref={ringA} position={[0, 0.28, 0]} rotation={[0.25, 0, 0]}>
        <torusGeometry args={[0.32, 0.025, 8, 32]} />
        <meshStandardMaterial color="#FF9E45" emissive="#FF7A1A" emissiveIntensity={1.6} metalness={0.5} roughness={0.3} />
      </mesh>
      <mesh ref={ringB} position={[0, -0.12, 0]} rotation={[-0.25, 0, 0]}>
        <torusGeometry args={[0.32, 0.025, 8, 32]} />
        <meshStandardMaterial color="#FF9E45" emissive="#FF7A1A" emissiveIntensity={1.6} metalness={0.5} roughness={0.3} />
      </mesh>
      <pointLight ref={lightRef} position={[0, 0.2, 0]} color="#FF8C2E" intensity={1.4} distance={4} />
    </group>
  );
}

/** Wall-run of pipes with animated coolant glow pulses */
function PipeRun({ position, length = 1.6, rotation = [0, 0, 0] as [number, number, number] }: {
  position: [number, number, number];
  length?: number;
  rotation?: [number, number, number];
}) {
  const glowRef = useRef<THREE.MeshStandardMaterial>(null);
  useFrame((state) => {
    if (glowRef.current) {
      glowRef.current.emissiveIntensity = 0.8 + Math.abs(Math.sin(state.clock.elapsedTime * 1.8 + position[0] * 3)) * 1.2;
    }
  });
  return (
    <group position={position} rotation={rotation}>
      {[-0.08, 0.08].map((y, i) => (
        <mesh key={i} position={[0, y, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.035, 0.035, length, 8]} />
          <meshStandardMaterial color="#2a2230" metalness={0.9} roughness={0.35} />
        </mesh>
      ))}
      {/* coolant conduit */}
      <mesh position={[0, 0, 0.07]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.02, 0.02, length, 8]} />
        <meshStandardMaterial ref={glowRef} color="#FF9E45" emissive="#FF7A1A" emissiveIntensity={1.2} />
      </mesh>
    </group>
  );
}

export function SubmarineInterior() {
  return (
    <group>
      {/* ===== Shared deck floor running through all rooms ===== */}
      <mesh position={[1, -1.1, 0]}>
        <boxGeometry args={[12.5, 0.1, 3.2]} />
        <meshStandardMaterial color="#0a111e" metalness={0.5} roughness={0.6} side={THREE.DoubleSide} />
      </mesh>
      {/* Floor glow strips */}
      {[-1.4, 1.4].map((z, i) => (
        <mesh key={i} position={[1, -1.04, z]}>
          <boxGeometry args={[12.5, 0.02, 0.06]} />
          <meshStandardMaterial color={HOLO} emissive={HOLO} emissiveIntensity={1.2} />
        </mesh>
      ))}
      {/* Ceiling */}
      <mesh position={[1, 1.5, 0]}>
        <boxGeometry args={[12.5, 0.1, 3.2]} />
        <meshStandardMaterial color="#0a111e" metalness={0.5} roughness={0.6} side={THREE.DoubleSide} />
      </mesh>
      {/* Ceiling light strip */}
      <mesh position={[1, 1.44, 0]}>
        <boxGeometry args={[12, 0.02, 0.3]} />
        <meshStandardMaterial color="#bfeaff" emissive="#bfeaff" emissiveIntensity={0.8} />
      </mesh>

      {/* Aft deck extension (narrower — the hull tapers toward the stern) */}
      <mesh position={[-6.15, -1.1, 0]}>
        <boxGeometry args={[1.9, 0.1, 2.3]} />
        <meshStandardMaterial color="#0a111e" metalness={0.5} roughness={0.6} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[-6.15, 1.28, 0]}>
        <boxGeometry args={[1.9, 0.1, 2.1]} />
        <meshStandardMaterial color="#0a111e" metalness={0.5} roughness={0.6} side={THREE.DoubleSide} />
      </mesh>
      {/* Aft floor glow strips */}
      {[-0.95, 0.95].map((z, i) => (
        <mesh key={i} position={[-6.15, -1.04, z]}>
          <boxGeometry args={[1.9, 0.02, 0.06]} />
          <meshStandardMaterial color="#FF9E45" emissive="#FF7A1A" emissiveIntensity={1.2} />
        </mesh>
      ))}

      {/* Bulkheads separating rooms (with door openings in the middle) */}
      {[4.2, -0.6, -2.7, -4.5, -5.9].map((x, i) => (
        <group key={i}>
          <WallPanel position={[x, 0.2, -1.05]} size={[0.12, 2.6, 1.1]} />
          <WallPanel position={[x, 0.2, 1.05]} size={[0.12, 2.6, 1.1]} />
          <WallPanel position={[x, 1.15, 0]} size={[0.12, 0.7, 1.0]} />
          {/* Door frame glow */}
          <mesh position={[x, 0.15, -0.52]}><boxGeometry args={[0.14, 1.9, 0.03]} /><meshStandardMaterial color={HOLO} emissive={HOLO} emissiveIntensity={1} /></mesh>
          <mesh position={[x, 0.15, 0.52]}><boxGeometry args={[0.14, 1.9, 0.03]} /><meshStandardMaterial color={HOLO} emissive={HOLO} emissiveIntensity={1} /></mesh>
        </group>
      ))}

      {/* ===== Observation Deck (bow, x 4.2 .. 7.2) ===== */}
      <group>
        {/* No forward wall — the transparent dome is the panoramic window */}
        <WindowFrame position={[6.9, 0.3, -0.9]} rotation={[0, Math.PI / 3, 0]} width={1.3} height={1.3} />
        <WindowFrame position={[6.9, 0.3, 0.9]} rotation={[0, -Math.PI / 3, 0]} width={1.3} height={1.3} />
        <WindowFrame position={[7.4, 0.3, 0]} rotation={[0, Math.PI / 2, 0]} width={1.5} height={1.4} />
        {/* Bench seating */}
        {[-0.9, 0.9].map((z, i) => (
          <mesh key={i} position={[5, -0.8, z]}>
            <boxGeometry args={[1.6, 0.4, 0.5]} />
            <meshStandardMaterial color="#13202f" metalness={0.4} roughness={0.6} />
          </mesh>
        ))}
        <HoloGlobe position={[5.2, -0.35, 0]} scale={0.8} />
        {/* Mission log terminal beside the starboard bench */}
        <HoloScreen position={[4.55, 0.35, -1.15]} rotation={[0, 0.35, 0]} size={[0.95, 0.6]} terminalId="observation-log" />
      </group>

      {/* ===== Captain's Bridge (x -0.6 .. 4.2) ===== */}
      <group>
        {/* Side walls with window cutouts */}
        <WallPanel position={[1.8, -0.55, -1.55]} size={[4.6, 1.0, 0.1]} />
        <WallPanel position={[1.8, 1.15, -1.55]} size={[4.6, 0.7, 0.1]} />
        <WallPanel position={[1.8, -0.55, 1.55]} size={[4.6, 1.0, 0.1]} />
        <WallPanel position={[1.8, 1.15, 1.55]} size={[4.6, 0.7, 0.1]} />
        <WindowFrame position={[1.8, 0.25, -1.55]} rotation={[0, 0, 0]} width={3.8} height={0.6} />
        <WindowFrame position={[1.8, 0.25, 1.55]} rotation={[0, 0, 0]} width={3.8} height={0.6} />
        {/* Captain's chair */}
        <group position={[1.2, -0.7, 0]}>
          <mesh position={[0, 0.1, 0]}><boxGeometry args={[0.6, 0.15, 0.6]} /><meshStandardMaterial color="#16202f" /></mesh>
          <mesh position={[-0.3, 0.5, 0]}><boxGeometry args={[0.12, 0.8, 0.6]} /><meshStandardMaterial color="#16202f" /></mesh>
        </group>
        {/* Helm console + screens */}
        <InstrumentBank position={[3.2, -0.35, 0]} count={7} />
        <HoloScreen position={[3.9, 0.5, -0.7]} rotation={[0, -0.5, 0]} size={[1.1, 0.65]} />
        <HoloScreen position={[3.9, 0.5, 0.7]} rotation={[0, 0.5, 0]} size={[1.1, 0.65]} />
        <HoloScreen position={[4.05, 0.55, 0]} rotation={[0, 0, 0]} size={[1.3, 0.75]} terminalId="bridge-helm" />
        <pointLight position={[1.8, 0.8, 0]} color="#7fd4ff" intensity={0.6} distance={5} />
        
        {/* Cockpit Control Panel */}
        <CockpitControlPanel />
      </group>

      {/* ===== AI Command Center (x -2.7 .. -0.6) ===== */}
      <group>
        {/* Side walls with narrow window slits */}
        <WallPanel position={[-1.65, -0.5, -1.55]} size={[2.1, 1.1, 0.1]} />
        <WallPanel position={[-1.65, 1.1, -1.55]} size={[2.1, 0.8, 0.1]} />
        <WallPanel position={[-1.65, -0.5, 1.55]} size={[2.1, 1.1, 0.1]} />
        <WallPanel position={[-1.65, 1.1, 1.55]} size={[2.1, 0.8, 0.1]} />
        <WindowFrame position={[-1.65, 0.25, -1.55]} width={1.5} height={0.4} rotation={[0, 0, 0]} />
        <WindowFrame position={[-1.65, 0.25, 1.55]} width={1.5} height={0.4} rotation={[0, 0, 0]} />
        {/* Central AI core */}
        <HoloGlobe position={[-1.65, 0.05, 0]} scale={1.1} />
        {/* Server racks with blinking instruments */}
        <InstrumentBank position={[-1.1, -0.2, -1.2]} count={4} />
        <InstrumentBank position={[-1.1, -0.2, 1.2]} rotation={[0, Math.PI, 0]} count={4} />
        <HoloScreen position={[-2.6, 0.5, 0]} rotation={[0, Math.PI / 2, 0]} size={[1.6, 0.85]} color="#66ffd9" terminalId="ai-core-status" />
      </group>

      {/* ===== Science Lab (x -4.5 .. -2.7) ===== */}
      <group>
        {/* Side walls with a single porthole-style slit */}
        <WallPanel position={[-3.6, -0.5, -1.55]} size={[1.8, 1.1, 0.1]} />
        <WallPanel position={[-3.6, 1.1, -1.55]} size={[1.8, 0.8, 0.1]} />
        <WallPanel position={[-3.6, -0.5, 1.55]} size={[1.8, 1.1, 0.1]} />
        <WallPanel position={[-3.6, 1.1, 1.55]} size={[1.8, 0.8, 0.1]} />
        <WindowFrame position={[-3.6, 0.25, -1.55]} width={1.2} height={0.4} rotation={[0, 0, 0]} />
        <WindowFrame position={[-3.6, 0.25, 1.55]} width={1.2} height={0.4} rotation={[0, 0, 0]} />
        {/* Lab bench along starboard wall */}
        <mesh position={[-3.6, -0.55, -1.15]}>
          <boxGeometry args={[1.6, 0.08, 0.55]} />
          <meshStandardMaterial color="#13202f" metalness={0.6} roughness={0.4} />
        </mesh>
        {/* Specimen tanks on the bench */}
        <SpecimenTank position={[-4.1, -0.02, -1.15]} color="#7CFFB2" />
        <SpecimenTank position={[-3.6, -0.06, -1.2]} color="#B48CFF" height={0.8} />
        <SpecimenTank position={[-3.1, -0.02, -1.15]} color="#66D9FF" />
        {/* Analysis console on the port side */}
        <InstrumentBank position={[-3.6, -0.25, 1.2]} rotation={[0, Math.PI, 0]} count={5} />
        <HoloScreen position={[-3.6, 0.55, 1.45]} rotation={[0, Math.PI, 0]} size={[1.1, 0.6]} color="#7CFFB2" />
        <pointLight position={[-3.6, 0.9, 0]} color="#9fffce" intensity={0.5} distance={3} />
      </group>

      {/* ===== Crew Quarters (x -5.9 .. -4.5) ===== */}
      <group>
        {/* Solid side walls — private cabin, no windows */}
        <WallPanel position={[-5.2, 0.2, -1.5]} size={[1.4, 2.6, 0.1]} />
        <WallPanel position={[-5.2, 0.2, 1.5]} size={[1.4, 2.6, 0.1]} />
        {/* Bunks on both sides */}
        <Bunk position={[-5.2, -0.7, -0.95]} />
        <Bunk position={[-5.2, -0.7, 0.95]} mirrored />
        {/* Lockers against the aft bulkhead corners */}
        {[-0.5, 0.5].map((z, i) => (
          <mesh key={i} position={[-5.78, -0.35, z]}>
            <boxGeometry args={[0.18, 1.4, 0.45]} />
            <meshStandardMaterial color="#182433" metalness={0.6} roughness={0.5} />
          </mesh>
        ))}
        {/* Small personal message screen between the bunks */}
        <HoloScreen position={[-4.62, 0.45, 0]} rotation={[0, Math.PI / 2, 0]} size={[0.7, 0.45]} color="#FFC46B" />
        <pointLight position={[-5.2, 0.9, 0]} color="#ffd9a8" intensity={0.35} distance={2.8} />
      </group>

      {/* ===== Engine Room (x -7.1 .. -5.9, inside the stern taper) ===== */}
      <group>
        {/* Rear wall sealing the stern */}
        <WallPanel position={[-7.1, 0.1, 0]} size={[0.12, 2.4, 2.2]} />
        {/* Narrow side walls following the taper */}
        <WallPanel position={[-6.5, 0.1, -1.12]} size={[1.2, 2.4, 0.1]} />
        <WallPanel position={[-6.5, 0.1, 1.12]} size={[1.2, 2.4, 0.1]} />
        {/* Reactor core center-stage */}
        <ReactorCore position={[-6.55, -0.4, 0]} />
        {/* Pipe runs along both walls */}
        <PipeRun position={[-6.5, 0.75, -1.02]} length={1.1} />
        <PipeRun position={[-6.5, 0.75, 1.02]} length={1.1} />
        <PipeRun position={[-6.5, -0.35, -1.02]} length={1.1} />
        <PipeRun position={[-6.5, -0.35, 1.02]} length={1.1} />
        {/* Engineering status console by the entry */}
        <InstrumentBank position={[-6.05, 0.05, -0.85]} rotation={[0, 0.4, 0]} count={3} />
        <HoloScreen position={[-7.02, 0.45, 0]} rotation={[0, Math.PI / 2, 0]} size={[1.0, 0.55]} color="#FF9E45" />
      </group>
    </group>
  );
}
