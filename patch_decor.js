const fs = require('fs');
let code = fs.readFileSync('artifacts/abyss/src/scene/OceanFloorDecoration.tsx', 'utf8');

// 1. Import getTerrainHeight
code = code.replace(
  "import { getRegionAt } from './regions';",
  "import { getRegionAt } from './regions';\nimport { getTerrainHeight } from './terrain';"
);

// 2. Add new dummy objects
code = code.replace(
  "const dummyCoral = new THREE.Object3D();",
  "const dummyCoral = new THREE.Object3D();\nconst dummyArch = new THREE.Object3D();\nconst dummySpire = new THREE.Object3D();\nconst dummyRuin = new THREE.Object3D();\nconst dummyAnchor = new THREE.Object3D();"
);

// 3. Add new InstancedMesh refs
code = code.replace(
  "const shellInstancesRef = useRef<THREE.InstancedMesh>(null);",
  "const shellInstancesRef = useRef<THREE.InstancedMesh>(null);\n  const archInstancesRef = useRef<THREE.InstancedMesh>(null);\n  const spireInstancesRef = useRef<THREE.InstancedMesh>(null);\n  const ruinInstancesRef = useRef<THREE.InstancedMesh>(null);\n  const anchorInstancesRef = useRef<THREE.InstancedMesh>(null);"
);

// 4. Add new arrays to decorationData
code = code.replace(
  "const shells: Array<{ pos: THREE.Vector3; scale: number; rotation: number }> = [];",
  `const shells: Array<{ pos: THREE.Vector3; scale: number; rotation: number }> = [];
    const arches: Array<{ pos: THREE.Vector3; scale: THREE.Vector3; rotation: THREE.Euler }> = [];
    const spires: Array<{ pos: THREE.Vector3; scale: THREE.Vector3; rotation: THREE.Euler }> = [];
    const ruins: Array<{ pos: THREE.Vector3; scale: THREE.Vector3; rotation: THREE.Euler }> = [];
    const anchors: Array<{ pos: THREE.Vector3; scale: THREE.Vector3; rotation: THREE.Euler }> = [];`
);

// 5. Update the grid loop to use getTerrainHeight and populate new elements
const oldLoopBody = `        const offsetX = x + (localRand() - 0.5) * gridSize * 0.8;
        const offsetZ = z + (localRand() - 0.5) * gridSize * 0.8;
        
        // Coral (coral reef, bioluminescent zones)
        if ((region.terrainType === 'coral' || region.id === 'bioluminescent-zone') && localRand() < 0.4) {
          const isBiolum = region.id === 'bioluminescent-zone';
          corals.push({
            pos: new THREE.Vector3(offsetX, -48 + localRand() * 2, offsetZ),
            scale: new THREE.Vector3(
              0.8 + localRand() * 1.2,
              1.2 + localRand() * 2.5,
              0.8 + localRand() * 1.2
            ),
            rotation: localRand() * Math.PI * 2,
            color: isBiolum 
              ? new THREE.Color().setHSL(0.5 + localRand() * 0.15, 0.8, 0.5)
              : new THREE.Color().setHSL(0.05 + localRand() * 0.1, 0.6, 0.4),
          });
        }
        
        // Kelp (kelp forest)
        if (region.terrainType === 'kelp' && localRand() < 0.5) {
          kelps.push({
            pos: new THREE.Vector3(offsetX, -49, offsetZ),
            scale: 8 + localRand() * 12,
            phase: localRand() * Math.PI * 2,
          });
        }
        
        // Rocks (all regions, varying density)
        if (localRand() < 0.25 * region.decorationDensity) {
          const isVolcanic = region.terrainType === 'volcanic';
          rocks.push({
            pos: new THREE.Vector3(offsetX, -49 + localRand() * 1, offsetZ),
            scale: new THREE.Vector3(
              1 + localRand() * 2.5,
              0.5 + localRand() * 1.5,
              1 + localRand() * 2.5
            ),
            rotation: new THREE.Euler(
              (localRand() - 0.5) * 0.4,
              localRand() * Math.PI * 2,
              (localRand() - 0.5) * 0.4
            ),
          });
        }
        
        // Sea grass / plants (sand, coral areas)
        if ((region.terrainType === 'sand' || region.terrainType === 'coral') && localRand() < 0.3) {
          plants.push({
            pos: new THREE.Vector3(offsetX, -49.5, offsetZ),
            scale: 0.8 + localRand() * 1.5,
            color: new THREE.Color().setHSL(0.3 + localRand() * 0.15, 0.6, 0.3),
          });
        }
        
        // Shells (sand areas)
        if (region.terrainType === 'sand' && localRand() < 0.15) {
          shells.push({
            pos: new THREE.Vector3(offsetX, -49.8, offsetZ),
            scale: 0.3 + localRand() * 0.5,
            rotation: localRand() * Math.PI * 2,
          });
        }`;

const newLoopBody = `        const offsetX = x + (localRand() - 0.5) * gridSize * 0.8;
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
        }`;

code = code.replace(oldLoopBody, newLoopBody);

// 6. Update return object
code = code.replace(
  "return { corals, kelps, rocks, plants, shells };",
  "return { corals, kelps, rocks, plants, shells, arches, spires, ruins, anchors };"
);

// 7. Add static instances initialization for new meshes
const staticInit = `    if (shellInstancesRef.current) {
      const dummy = new THREE.Object3D();
      decorationData.shells.forEach((shell, i) => {
        dummy.position.copy(shell.pos);
        dummy.scale.setScalar(shell.scale);
        dummy.rotation.y = shell.rotation;
        dummy.updateMatrix();
        shellInstancesRef.current!.setMatrixAt(i, dummy.matrix);
      });
      shellInstancesRef.current.instanceMatrix.needsUpdate = true;
    }`;

const staticInitNew = staticInit + `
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
    }`;

code = code.replace(staticInit, staticInitNew);

// 8. Add JSX for new InstancedMeshes
const shellJSX = `{/* Shells */}
      {decorationData.shells.length > 0 && (
        <instancedMesh
          ref={shellInstancesRef}
          args={[undefined, undefined, decorationData.shells.length]}
        >
          <sphereGeometry args={[1, 8, 6, 0, Math.PI]} />
          <meshStandardMaterial color="#d4c4b0" roughness={0.7} metalness={0.2} />
        </instancedMesh>
      )}`;

const additionalJSX = `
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
`;

code = code.replace(shellJSX, shellJSX + additionalJSX);

fs.writeFileSync('artifacts/abyss/src/scene/OceanFloorDecoration.tsx', code);
