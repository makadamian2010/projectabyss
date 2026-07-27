const fs = require('fs');
let code = fs.readFileSync('artifacts/abyss/src/scene/ExpandedMarineLife.tsx', 'utf8');

const newData = `  tuna: { name: 'BLUEFIN TUNA', scientific: 'Thunnus thynnus', desc: 'Fastest swimmer in the ocean.', size: '2 - 3 m', diet: 'Small Fish, Squid', status: 'Endangered' },
  swordfish: { name: 'SWORDFISH', scientific: 'Xiphias gladius', desc: 'Predator with a long, flat bill.', size: '3 - 4.5 m', diet: 'Fish, Squid', status: 'Least Concern' },
  barracuda: { name: 'GREAT BARRACUDA', scientific: 'Sphyraena barracuda', desc: 'Fierce, opportunistic predator.', size: '1.5 - 2 m', diet: 'Fish', status: 'Least Concern' },
  grouper: { name: 'GOLIATH GROUPER', scientific: 'Epinephelus itajara', desc: 'Massive, territorial reef dweller.', size: '2 - 2.5 m', diet: 'Crustaceans, Fish', status: 'Vulnerable' },
};`;
code = code.replace('};', newData);

const animalsReplacement = `    // Central Area / Tour Path - Patrolling Great White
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
    
    // Coral Reef - tropical species`;
code = code.replace('    // Coral Reef - tropical species', animalsReplacement);

const meshReplacement = `    case 'tuna':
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
    default:`;
code = code.replace('    default:', meshReplacement);

fs.writeFileSync('artifacts/abyss/src/scene/ExpandedMarineLife.tsx', code);
