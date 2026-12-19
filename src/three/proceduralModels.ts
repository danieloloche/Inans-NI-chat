import * as THREE from 'three';
import { PBRMaterialLibrary, FinishConfig } from './materials';
import { createDialMarkingsTexture } from './proceduralTextures';

export interface ExplodablePart {
  mesh: THREE.Object3D;
  initialPos: THREE.Vector3;
  explodeDirection: THREE.Vector3;
  explodeDistance: number;
}

export interface ProceduralModelResult {
  root: THREE.Group;
  parts: ExplodablePart[];
  name: string;
  category: string;
  partCount: number;
  updateAnimation: (time: number, delta: number) => void;
  updateExplode: (factor: number) => void;
  updateFinish: (finish: FinishConfig, library: PBRMaterialLibrary) => void;
}

export type ModelPresetId = 'quantum_core' | 'tourbillon' | 'drone' | 'pavilion' | 'helios' | 'dna_helix';

/**
 * Model 1: Inans Neural Quantum Core
 * Sacred geometry core with orbital gimbals, optical glass shell, and levitation ring.
 */
export function buildQuantumCore(
  finish: FinishConfig,
  lib: PBRMaterialLibrary
): ProceduralModelResult {
  const root = new THREE.Group();
  root.name = 'InansQuantumCore';
  const parts: ExplodablePart[] = [];

  const chassisMat = lib.createChassisMaterial(finish);
  const mechMat = lib.createMechanicalMaterial(finish);
  const accentMat = lib.createAccentMaterial(finish, true);
  const glassMat = lib.createGlassMaterial();

  // Part 1: Heavy Magnetic Levitation Pedestal (Base)
  const baseGeo = new THREE.CylinderGeometry(1.6, 1.8, 0.35, 48);
  const baseMesh = new THREE.Mesh(baseGeo, mechMat);
  baseMesh.position.set(0, 0.175, 0);
  baseMesh.castShadow = true;
  baseMesh.receiveShadow = true;
  root.add(baseMesh);
  parts.push({
    mesh: baseMesh,
    initialPos: baseMesh.position.clone(),
    explodeDirection: new THREE.Vector3(0, -1, 0),
    explodeDistance: 1.2
  });

  // Part 2: Inner Levitation Emitter Ring with Radiating Slots
  const emitterGeo = new THREE.TorusGeometry(1.2, 0.12, 24, 64);
  emitterGeo.rotateX(Math.PI / 2);
  const emitterMesh = new THREE.Mesh(emitterGeo, accentMat);
  emitterMesh.position.set(0, 0.45, 0);
  root.add(emitterMesh);
  parts.push({
    mesh: emitterMesh,
    initialPos: emitterMesh.position.clone(),
    explodeDirection: new THREE.Vector3(0, -1, 0),
    explodeDistance: 0.8
  });

  // Part 3: Quad Stabilizer Pylons
  const pylonsGroup = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2;
    const pylonGeo = new THREE.BoxGeometry(0.18, 1.4, 0.28);
    const pylon = new THREE.Mesh(pylonGeo, chassisMat);
    pylon.position.set(Math.cos(angle) * 1.45, 0.9, Math.sin(angle) * 1.45);
    pylon.rotation.y = -angle;
    pylon.castShadow = true;
    pylonsGroup.add(pylon);
  }
  root.add(pylonsGroup);
  parts.push({
    mesh: pylonsGroup,
    initialPos: pylonsGroup.position.clone(),
    explodeDirection: new THREE.Vector3(0, 0, 0),
    explodeDistance: 0
  });

  // Part 4: Outer Gimbal Ring (Rotates on Y)
  const outerRingGeo = new THREE.TorusGeometry(1.15, 0.08, 20, 64);
  const outerRing = new THREE.Mesh(outerRingGeo, chassisMat);
  outerRing.position.set(0, 1.5, 0);
  outerRing.castShadow = true;
  root.add(outerRing);
  parts.push({
    mesh: outerRing,
    initialPos: outerRing.position.clone(),
    explodeDirection: new THREE.Vector3(0, 0.5, 0),
    explodeDistance: 1.4
  });

  // Part 5: Middle Gimbal Ring (Rotates on X)
  const midRingGeo = new THREE.TorusGeometry(0.92, 0.07, 20, 64);
  const midRing = new THREE.Mesh(midRingGeo, mechMat);
  midRing.position.set(0, 1.5, 0);
  midRing.castShadow = true;
  root.add(midRing);
  parts.push({
    mesh: midRing,
    initialPos: midRing.position.clone(),
    explodeDirection: new THREE.Vector3(0, 0.3, 0),
    explodeDistance: 0.9
  });

  // Part 6: Inner Gimbal Ring (Rotates on Z)
  const innerRingGeo = new THREE.TorusGeometry(0.72, 0.06, 16, 48);
  const innerRing = new THREE.Mesh(innerRingGeo, chassisMat);
  innerRing.position.set(0, 1.5, 0);
  root.add(innerRing);
  parts.push({
    mesh: innerRing,
    initialPos: innerRing.position.clone(),
    explodeDirection: new THREE.Vector3(0, 0.1, 0),
    explodeDistance: 0.5
  });

  // Part 7: Sacred Icosahedron Neural Core (Holographic energy emitter)
  const coreGeo = new THREE.IcosahedronGeometry(0.42, 1);
  const coreMesh = new THREE.Mesh(coreGeo, accentMat);
  coreMesh.position.set(0, 1.5, 0);
  root.add(coreMesh);
  parts.push({
    mesh: coreMesh,
    initialPos: coreMesh.position.clone(),
    explodeDirection: new THREE.Vector3(0, 0, 0),
    explodeDistance: 0
  });

  // Part 8: Optical Crystal Containment Sphere (Surrounding the core)
  const crystalGeo = new THREE.SphereGeometry(0.55, 32, 32);
  const crystalMesh = new THREE.Mesh(crystalGeo, glassMat);
  crystalMesh.position.set(0, 1.5, 0);
  root.add(crystalMesh);
  parts.push({
    mesh: crystalMesh,
    initialPos: crystalMesh.position.clone(),
    explodeDirection: new THREE.Vector3(0, 0.8, 0),
    explodeDistance: 1.8
  });

  // Part 9: Floating Upper Crown Torus
  const crownGeo = new THREE.TorusGeometry(1.3, 0.06, 16, 48);
  crownGeo.rotateX(Math.PI / 2);
  const crownMesh = new THREE.Mesh(crownGeo, mechMat);
  crownMesh.position.set(0, 2.3, 0);
  root.add(crownMesh);
  parts.push({
    mesh: crownMesh,
    initialPos: crownMesh.position.clone(),
    explodeDirection: new THREE.Vector3(0, 1, 0),
    explodeDistance: 1.5
  });

  const updateAnimation = (time: number) => {
    outerRing.rotation.y = time * 0.45;
    midRing.rotation.x = time * 0.65;
    innerRing.rotation.z = time * 0.85;
    coreMesh.rotation.y = -time * 0.9;
    coreMesh.rotation.x = time * 0.4;
    // Gentle levitation float
    const floatY = Math.sin(time * 2.0) * 0.05;
    coreMesh.position.y = 1.5 + floatY;
    crystalMesh.position.y = 1.5 + floatY;
  };

  const updateExplode = (factor: number) => {
    parts.forEach(part => {
      part.mesh.position.copy(part.initialPos).addScaledVector(part.explodeDirection, factor * part.explodeDistance);
    });
  };

  const updateFinish = (newFinish: FinishConfig, library: PBRMaterialLibrary) => {
    const newChassis = library.createChassisMaterial(newFinish);
    const newMech = library.createMechanicalMaterial(newFinish);
    const newAccent = library.createAccentMaterial(newFinish, true);

    baseMesh.material = newMech;
    emitterMesh.material = newAccent;
    pylonsGroup.children.forEach(c => (c as THREE.Mesh).material = newChassis);
    outerRing.material = newChassis;
    midRing.material = newMech;
    innerRing.material = newChassis;
    coreMesh.material = newAccent;
    crownMesh.material = newMech;
  };

  return {
    root,
    parts,
    name: 'Neural Quantum Core',
    category: 'Quantum Computing & Synthetic Life',
    partCount: 9,
    updateAnimation,
    updateExplode,
    updateFinish
  };
}

/**
 * Model 2: Precision Horology Tourbillon Chronometer
 * Open-worked mechanical luxury movement with oscillating balance wheel, gear train, and ruby jewels.
 */
export function buildTourbillonChronometer(
  finish: FinishConfig,
  lib: PBRMaterialLibrary
): ProceduralModelResult {
  const root = new THREE.Group();
  root.name = 'TourbillonChronometer';
  const parts: ExplodablePart[] = [];

  const chassisMat = lib.createChassisMaterial(finish);
  const mechMat = lib.createMechanicalMaterial(finish);
  const rubyMat = lib.createRubyJewelMaterial();
  const glassMat = lib.createGlassMaterial();

  // Part 1: Mainplate / Watch Case Basin
  const caseGeo = new THREE.CylinderGeometry(1.7, 1.75, 0.35, 64);
  const caseMesh = new THREE.Mesh(caseGeo, chassisMat);
  caseMesh.position.set(0, 0.175, 0);
  caseMesh.castShadow = true;
  caseMesh.receiveShadow = true;
  root.add(caseMesh);
  parts.push({
    mesh: caseMesh,
    initialPos: caseMesh.position.clone(),
    explodeDirection: new THREE.Vector3(0, -1, 0),
    explodeDistance: 1.0
  });

  // Part 2: Procedural Dial Chapter Ring
  const dialTex = createDialMarkingsTexture();
  const dialMat = new THREE.MeshStandardMaterial({
    map: dialTex,
    transparent: true,
    metalness: 0.8,
    roughness: 0.2,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1
  });
  const dialGeo = new THREE.RingGeometry(0.85, 1.6, 64);
  dialGeo.rotateX(-Math.PI / 2);
  const dialMesh = new THREE.Mesh(dialGeo, dialMat);
  dialMesh.position.set(0, 0.36, 0);
  root.add(dialMesh);
  parts.push({
    mesh: dialMesh,
    initialPos: dialMesh.position.clone(),
    explodeDirection: new THREE.Vector3(0, 0.2, 0),
    explodeDistance: 0.6
  });

  // Part 3: Skeletonized Tourbillon Bridge Plate
  const bridgeGeo = new THREE.BoxGeometry(2.4, 0.08, 0.35);
  const bridgeMesh = new THREE.Mesh(bridgeGeo, mechMat);
  bridgeMesh.position.set(0, 0.75, 0);
  bridgeMesh.castShadow = true;
  root.add(bridgeMesh);
  parts.push({
    mesh: bridgeMesh,
    initialPos: bridgeMesh.position.clone(),
    explodeDirection: new THREE.Vector3(0, 0.5, 0),
    explodeDistance: 1.2
  });

  // Part 4 & 5: Intermeshing Planetary Gear Wheels
  const gear1Geo = new THREE.CylinderGeometry(0.55, 0.55, 0.06, 24);
  const gear1 = new THREE.Mesh(gear1Geo, mechMat);
  gear1.position.set(-0.55, 0.55, -0.3);
  gear1.castShadow = true;
  root.add(gear1);
  parts.push({
    mesh: gear1,
    initialPos: gear1.position.clone(),
    explodeDirection: new THREE.Vector3(-0.6, 0.3, -0.3),
    explodeDistance: 1.0
  });

  const gear2Geo = new THREE.CylinderGeometry(0.38, 0.38, 0.06, 18);
  const gear2 = new THREE.Mesh(gear2Geo, chassisMat);
  gear2.position.set(0.35, 0.55, -0.4);
  gear2.castShadow = true;
  root.add(gear2);
  parts.push({
    mesh: gear2,
    initialPos: gear2.position.clone(),
    explodeDirection: new THREE.Vector3(0.5, 0.3, -0.4),
    explodeDistance: 1.0
  });

  // Part 6: Tourbillon Rotating Cage
  const cageGroup = new THREE.Group();
  cageGroup.position.set(0, 0.55, 0.35);
  const cageRingGeo = new THREE.TorusGeometry(0.48, 0.035, 16, 32);
  cageRingGeo.rotateX(Math.PI / 2);
  const cageRing = new THREE.Mesh(cageRingGeo, chassisMat);
  cageGroup.add(cageRing);

  // Oscillating Balance Wheel with Inertia Weights
  const balanceWheelGeo = new THREE.TorusGeometry(0.38, 0.025, 12, 32);
  balanceWheelGeo.rotateX(Math.PI / 2);
  const balanceWheel = new THREE.Mesh(balanceWheelGeo, mechMat);
  cageGroup.add(balanceWheel);

  root.add(cageGroup);
  parts.push({
    mesh: cageGroup,
    initialPos: cageGroup.position.clone(),
    explodeDirection: new THREE.Vector3(0, 0.4, 0.5),
    explodeDistance: 1.4
  });

  // Part 7: Synthetic Ruby Jewel Bearing Caps (Top & Center)
  const jewelGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.05, 16);
  const jewel1 = new THREE.Mesh(jewelGeo, rubyMat);
  jewel1.position.set(0, 0.82, 0);
  root.add(jewel1);
  parts.push({
    mesh: jewel1,
    initialPos: jewel1.position.clone(),
    explodeDirection: new THREE.Vector3(0, 0.8, 0),
    explodeDistance: 1.6
  });

  // Part 8: Blue Hands (Hour & Minute)
  const handMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, metalness: 0.9, roughness: 0.2 });
  const handHourGeo = new THREE.BoxGeometry(0.06, 0.02, 0.65);
  handHourGeo.translate(0, 0, 0.25);
  const handHour = new THREE.Mesh(handHourGeo, handMat);
  handHour.position.set(0, 0.85, 0);
  root.add(handHour);

  const handMinGeo = new THREE.BoxGeometry(0.04, 0.02, 0.95);
  handMinGeo.translate(0, 0, 0.4);
  const handMin = new THREE.Mesh(handMinGeo, handMat);
  handMin.position.set(0, 0.88, 0);
  root.add(handMin);
  parts.push({
    mesh: handHour,
    initialPos: handHour.position.clone(),
    explodeDirection: new THREE.Vector3(0, 0.9, 0),
    explodeDistance: 1.5
  });
  parts.push({
    mesh: handMin,
    initialPos: handMin.position.clone(),
    explodeDirection: new THREE.Vector3(0, 1.0, 0),
    explodeDistance: 1.7
  });

  // Part 9: Domed Optical Sapphire Crystal Glass Top
  const domeGeo = new THREE.SphereGeometry(1.72, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.32);
  const domeMesh = new THREE.Mesh(domeGeo, glassMat);
  domeMesh.position.set(0, 0.4, 0);
  root.add(domeMesh);
  parts.push({
    mesh: domeMesh,
    initialPos: domeMesh.position.clone(),
    explodeDirection: new THREE.Vector3(0, 1.2, 0),
    explodeDistance: 2.2
  });

  const updateAnimation = (time: number) => {
    gear1.rotation.y = time * 0.8;
    gear2.rotation.y = -time * 1.15;
    cageGroup.rotation.y = time * 1.5; // 60-second tourbillon cage revolution
    balanceWheel.rotation.y = Math.sin(time * 16) * 1.8; // 28,800 vph rapid harmonic oscillation
    handHour.rotation.y = -time * 0.1;
    handMin.rotation.y = -time * 0.6;
  };

  const updateExplode = (factor: number) => {
    parts.forEach(part => {
      part.mesh.position.copy(part.initialPos).addScaledVector(part.explodeDirection, factor * part.explodeDistance);
    });
  };

  const updateFinish = (newFinish: FinishConfig, library: PBRMaterialLibrary) => {
    const newChassis = library.createChassisMaterial(newFinish);
    const newMech = library.createMechanicalMaterial(newFinish);

    caseMesh.material = newChassis;
    bridgeMesh.material = newMech;
    gear1.material = newMech;
    gear2.material = newChassis;
    cageRing.material = newChassis;
    balanceWheel.material = newMech;
  };

  return {
    root,
    parts,
    name: 'Precision Tourbillon Horology',
    category: 'Haute Horlogerie & Micro-Engineering',
    partCount: 9,
    updateAnimation,
    updateExplode,
    updateFinish
  };
}

/**
 * Model 3: Cybernetic Biomechanic Drone
 * Aerodynamic composite chassis, dual tilt-rotors, sensor turret, and articulated landing dampers.
 */
export function buildCyberneticDrone(
  finish: FinishConfig,
  lib: PBRMaterialLibrary
): ProceduralModelResult {
  const root = new THREE.Group();
  root.name = 'CyberneticDrone';
  const parts: ExplodablePart[] = [];

  const chassisMat = lib.createChassisMaterial(finish);
  const mechMat = lib.createMechanicalMaterial(finish);
  const accentMat = lib.createAccentMaterial(finish, true);
  const glassMat = lib.createGlassMaterial();

  // Part 1: Main Aerodynamic Fuselage
  const hullGeo = new THREE.CylinderGeometry(0.45, 0.75, 1.8, 8);
  hullGeo.rotateX(Math.PI / 2);
  hullGeo.scale(1.2, 0.6, 1.0);
  const hullMesh = new THREE.Mesh(hullGeo, chassisMat);
  hullMesh.position.set(0, 1.1, 0);
  hullMesh.castShadow = true;
  root.add(hullMesh);
  parts.push({
    mesh: hullMesh,
    initialPos: hullMesh.position.clone(),
    explodeDirection: new THREE.Vector3(0, 0.3, 0),
    explodeDistance: 0.5
  });

  // Part 2: Dual Wing Spars (Port & Starboard)
  const wingGeo = new THREE.BoxGeometry(2.8, 0.08, 0.45);
  const wingMesh = new THREE.Mesh(wingGeo, mechMat);
  wingMesh.position.set(0, 1.15, 0.1);
  wingMesh.castShadow = true;
  root.add(wingMesh);
  parts.push({
    mesh: wingMesh,
    initialPos: wingMesh.position.clone(),
    explodeDirection: new THREE.Vector3(0, 0.6, 0),
    explodeDistance: 1.0
  });

  // Part 3 & 4: Tilt-Rotor Nacelles and Twin Counter-Rotating Blades
  const nacelleGeo = new THREE.CylinderGeometry(0.2, 0.22, 0.5, 16);
  
  // Left Rotor Assembly
  const leftRotorGroup = new THREE.Group();
  leftRotorGroup.position.set(-1.45, 1.25, 0.1);
  const leftNacelle = new THREE.Mesh(nacelleGeo, chassisMat);
  leftRotorGroup.add(leftNacelle);

  const bladeGroupL = new THREE.Group();
  bladeGroupL.position.set(0, 0.28, 0);
  const bladeGeo = new THREE.BoxGeometry(1.2, 0.02, 0.12);
  const bladeL1 = new THREE.Mesh(bladeGeo, mechMat);
  const bladeL2 = bladeL1.clone();
  bladeL2.rotation.y = Math.PI / 2;
  bladeGroupL.add(bladeL1, bladeL2);
  leftRotorGroup.add(bladeGroupL);
  root.add(leftRotorGroup);
  parts.push({
    mesh: leftRotorGroup,
    initialPos: leftRotorGroup.position.clone(),
    explodeDirection: new THREE.Vector3(-1.2, 0.5, 0),
    explodeDistance: 1.5
  });

  // Right Rotor Assembly
  const rightRotorGroup = new THREE.Group();
  rightRotorGroup.position.set(1.45, 1.25, 0.1);
  const rightNacelle = new THREE.Mesh(nacelleGeo, chassisMat);
  rightRotorGroup.add(rightNacelle);

  const bladeGroupR = new THREE.Group();
  bladeGroupR.position.set(0, 0.28, 0);
  const bladeR1 = new THREE.Mesh(bladeGeo, mechMat);
  const bladeR2 = bladeR1.clone();
  bladeR2.rotation.y = Math.PI / 2;
  bladeGroupR.add(bladeR1, bladeR2);
  rightRotorGroup.add(bladeGroupR);
  root.add(rightRotorGroup);
  parts.push({
    mesh: rightRotorGroup,
    initialPos: rightRotorGroup.position.clone(),
    explodeDirection: new THREE.Vector3(1.2, 0.5, 0),
    explodeDistance: 1.5
  });

  // Part 5: Optical Sensor Turret (Under nose)
  const turretGroup = new THREE.Group();
  turretGroup.position.set(0, 0.85, 0.75);
  const turretSphere = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 24), chassisMat);
  const lensGeo = new THREE.CylinderGeometry(0.1, 0.12, 0.1, 16);
  lensGeo.rotateX(Math.PI / 2);
  const lensMesh = new THREE.Mesh(lensGeo, accentMat);
  lensMesh.position.set(0, 0, 0.2);
  turretGroup.add(turretSphere, lensMesh);
  root.add(turretGroup);
  parts.push({
    mesh: turretGroup,
    initialPos: turretGroup.position.clone(),
    explodeDirection: new THREE.Vector3(0, -0.6, 0.8),
    explodeDistance: 1.2
  });

  // Part 6: Carbon Landing Skids & Hydraulic Dampers
  const skidsGroup = new THREE.Group();
  skidsGroup.position.set(0, 0.35, 0);
  const skidRailGeo = new THREE.BoxGeometry(0.08, 0.06, 1.6);
  const skidL = new THREE.Mesh(skidRailGeo, mechMat);
  skidL.position.set(-0.7, 0, 0);
  const skidR = new THREE.Mesh(skidRailGeo, mechMat);
  skidR.position.set(0.7, 0, 0);
  skidsGroup.add(skidL, skidR);

  // 4 Struts connecting to hull
  for (const x of [-0.65, 0.65]) {
    for (const z of [-0.45, 0.45]) {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.7), mechMat);
      strut.position.set(x * 0.7, 0.35, z);
      strut.rotation.z = x > 0 ? -0.25 : 0.25;
      skidsGroup.add(strut);
    }
  }
  root.add(skidsGroup);
  parts.push({
    mesh: skidsGroup,
    initialPos: skidsGroup.position.clone(),
    explodeDirection: new THREE.Vector3(0, -1.0, 0),
    explodeDistance: 1.1
  });

  // Part 7: Cockpit Telemetry Canopy
  const canopyGeo = new THREE.SphereGeometry(0.38, 24, 24, 0, Math.PI * 2, 0, Math.PI * 0.5);
  canopyGeo.scale(1.1, 0.6, 1.6);
  const canopyMesh = new THREE.Mesh(canopyGeo, glassMat);
  canopyMesh.position.set(0, 1.25, 0.2);
  root.add(canopyMesh);
  parts.push({
    mesh: canopyMesh,
    initialPos: canopyMesh.position.clone(),
    explodeDirection: new THREE.Vector3(0, 1.2, 0.2),
    explodeDistance: 1.6
  });

  const updateAnimation = (time: number) => {
    bladeGroupL.rotation.y = time * 28;
    bladeGroupR.rotation.y = -time * 28;
    turretGroup.rotation.y = Math.sin(time * 1.2) * 0.5;
    turretGroup.rotation.x = Math.sin(time * 0.8) * 0.2;
    // Aerodynamic drone hover sway
    root.position.y = Math.sin(time * 2.5) * 0.04;
    root.rotation.z = Math.sin(time * 1.5) * 0.02;
  };

  const updateExplode = (factor: number) => {
    parts.forEach(part => {
      part.mesh.position.copy(part.initialPos).addScaledVector(part.explodeDirection, factor * part.explodeDistance);
    });
  };

  const updateFinish = (newFinish: FinishConfig, library: PBRMaterialLibrary) => {
    const newChassis = library.createChassisMaterial(newFinish);
    const newMech = library.createMechanicalMaterial(newFinish);
    const newAccent = library.createAccentMaterial(newFinish, true);

    hullMesh.material = newChassis;
    wingMesh.material = newMech;
    leftNacelle.material = newChassis;
    rightNacelle.material = newChassis;
    bladeL1.material = newMech;
    bladeL2.material = newMech;
    bladeR1.material = newMech;
    bladeR2.material = newMech;
    turretSphere.material = newChassis;
    lensMesh.material = newAccent;
  };

  return {
    root,
    parts,
    name: 'Cybernetic Autonomous Drone',
    category: 'Autonomous Avionics & Robotics',
    partCount: 7,
    updateAnimation,
    updateExplode,
    updateFinish
  };
}

/**
 * Model 4: Minimalist Architectural Pavilion
 * Cantilevered concrete & obsidian slabs, reflecting water pool, and golden spiral sculpture.
 */
export function buildArchitecturalPavilion(
  finish: FinishConfig,
  lib: PBRMaterialLibrary
): ProceduralModelResult {
  const root = new THREE.Group();
  root.name = 'ArchitecturalPavilion';
  const parts: ExplodablePart[] = [];

  const chassisMat = lib.createChassisMaterial(finish);
  const mechMat = lib.createMechanicalMaterial(finish);
  const accentMat = lib.createAccentMaterial(finish, true);
  const glassMat = lib.createGlassMaterial();

  // Part 1: Floating Foundation Podium
  const podiumGeo = new THREE.BoxGeometry(3.6, 0.25, 3.2);
  const podium = new THREE.Mesh(podiumGeo, mechMat);
  podium.position.set(0, 0.125, 0);
  podium.receiveShadow = true;
  root.add(podium);
  parts.push({
    mesh: podium,
    initialPos: podium.position.clone(),
    explodeDirection: new THREE.Vector3(0, -0.8, 0),
    explodeDistance: 0.9
  });

  // Part 2: Reflective Water Pool Basin
  const poolWaterGeo = new THREE.PlaneGeometry(1.6, 2.6);
  poolWaterGeo.rotateX(-Math.PI / 2);
  const poolWaterMat = new THREE.MeshPhysicalMaterial({
    color: 0x1e3a5f,
    roughness: 0.03,
    metalness: 0.1,
    transmission: 0.85,
    ior: 1.333,
    reflectivity: 0.9
  });
  const poolWater = new THREE.Mesh(poolWaterGeo, poolWaterMat);
  poolWater.position.set(-0.85, 0.26, 0);
  root.add(poolWater);
  parts.push({
    mesh: poolWater,
    initialPos: poolWater.position.clone(),
    explodeDirection: new THREE.Vector3(-0.6, 0, 0),
    explodeDistance: 0.8
  });

  // Part 3: Floor-to-Ceiling Architectural Glass Volume
  const glassRoomGeo = new THREE.BoxGeometry(1.5, 1.4, 2.2);
  const glassRoom = new THREE.Mesh(glassRoomGeo, glassMat);
  glassRoom.position.set(0.85, 0.95, 0);
  root.add(glassRoom);
  parts.push({
    mesh: glassRoom,
    initialPos: glassRoom.position.clone(),
    explodeDirection: new THREE.Vector3(0.8, 0.4, 0),
    explodeDistance: 1.3
  });

  // Part 4: Cantilevered Overhanging Roof Slab
  const roofGeo = new THREE.BoxGeometry(4.0, 0.18, 3.6);
  const roofMesh = new THREE.Mesh(roofGeo, chassisMat);
  roofMesh.position.set(0, 1.74, 0);
  roofMesh.castShadow = true;
  root.add(roofMesh);
  parts.push({
    mesh: roofMesh,
    initialPos: roofMesh.position.clone(),
    explodeDirection: new THREE.Vector3(0, 1.2, 0),
    explodeDistance: 1.6
  });

  // Part 5: Bronze Golden Spiral Sculpture in the atrium
  const spiralGeo = new THREE.TorusKnotGeometry(0.28, 0.08, 64, 16, 2, 3);
  const spiralMesh = new THREE.Mesh(spiralGeo, accentMat);
  spiralMesh.position.set(0.85, 0.85, 0);
  spiralMesh.castShadow = true;
  root.add(spiralMesh);
  parts.push({
    mesh: spiralMesh,
    initialPos: spiralMesh.position.clone(),
    explodeDirection: new THREE.Vector3(0.5, 0.8, 0),
    explodeDistance: 1.5
  });

  // Part 6: Linear Studio Luminaires
  const lightBarGeo = new THREE.BoxGeometry(0.08, 0.04, 2.0);
  const lightBar = new THREE.Mesh(lightBarGeo, accentMat);
  lightBar.position.set(0.85, 1.62, 0);
  root.add(lightBar);
  parts.push({
    mesh: lightBar,
    initialPos: lightBar.position.clone(),
    explodeDirection: new THREE.Vector3(0, 1.0, 0),
    explodeDistance: 1.4
  });

  const updateAnimation = (time: number) => {
    spiralMesh.rotation.y = time * 0.5;
    spiralMesh.rotation.x = Math.sin(time * 0.3) * 0.2;
  };

  const updateExplode = (factor: number) => {
    parts.forEach(part => {
      part.mesh.position.copy(part.initialPos).addScaledVector(part.explodeDirection, factor * part.explodeDistance);
    });
  };

  const updateFinish = (newFinish: FinishConfig, library: PBRMaterialLibrary) => {
    const newChassis = library.createChassisMaterial(newFinish);
    const newMech = library.createMechanicalMaterial(newFinish);
    const newAccent = library.createAccentMaterial(newFinish, true);

    podium.material = newMech;
    roofMesh.material = newChassis;
    spiralMesh.material = newAccent;
    lightBar.material = newAccent;
  };

  return {
    root,
    parts,
    name: 'Minimalist Architectural Pavilion',
    category: 'Spatial Architecture & Zen Design',
    partCount: 6,
    updateAnimation,
    updateExplode,
    updateFinish
  };
}

/**
 * Model 5: Solar Chrono Helios (Celestial Armillary & Star Clock)
 * 9 composite procedural parts: Solar Core, Astrolabe Rings, Orbiting Planets, and Bronze Base.
 */
export function buildSolarHelios(
  finish: FinishConfig,
  lib: PBRMaterialLibrary
): ProceduralModelResult {
  const root = new THREE.Group();
  root.name = 'SolarChronoHelios';
  const parts: ExplodablePart[] = [];

  const chassisMat = lib.createChassisMaterial(finish);
  const mechMat = lib.createMechanicalMaterial(finish);
  const accentMat = lib.createAccentMaterial(finish, true);

  // Part 1: Fluted Heavy Pedestal Base
  const baseGeo = new THREE.CylinderGeometry(1.2, 1.5, 0.4, 36);
  const baseMesh = new THREE.Mesh(baseGeo, mechMat);
  baseMesh.position.set(0, 0.2, 0);
  baseMesh.castShadow = true;
  baseMesh.receiveShadow = true;
  root.add(baseMesh);
  parts.push({
    mesh: baseMesh,
    initialPos: baseMesh.position.clone(),
    explodeDirection: new THREE.Vector3(0, -1, 0),
    explodeDistance: 1.0
  });

  // Part 2: Upright Dual Gyroscopic Support Stanchions
  const stanchionGroup = new THREE.Group();
  const armGeo = new THREE.BoxGeometry(0.12, 1.8, 0.18);
  const leftArm = new THREE.Mesh(armGeo, chassisMat);
  leftArm.position.set(-1.1, 1.2, 0);
  const rightArm = new THREE.Mesh(armGeo, chassisMat);
  rightArm.position.set(1.1, 1.2, 0);
  stanchionGroup.add(leftArm, rightArm);
  root.add(stanchionGroup);
  parts.push({
    mesh: stanchionGroup,
    initialPos: stanchionGroup.position.clone(),
    explodeDirection: new THREE.Vector3(0, -0.4, 0),
    explodeDistance: 0.8
  });

  // Part 3: Outer Zodiac Calibrator Meridian Arch
  const meridianGeo = new THREE.TorusGeometry(1.4, 0.08, 16, 64);
  const meridianMesh = new THREE.Mesh(meridianGeo, chassisMat);
  meridianMesh.position.set(0, 1.3, 0);
  root.add(meridianMesh);
  parts.push({
    mesh: meridianMesh,
    initialPos: meridianMesh.position.clone(),
    explodeDirection: new THREE.Vector3(0, 0, 1.2),
    explodeDistance: 1.2
  });

  // Part 4: Primary Equatorial Chrono Ring
  const equatorGeo = new THREE.TorusGeometry(1.1, 0.07, 16, 64);
  equatorGeo.rotateX(Math.PI / 2);
  const equatorMesh = new THREE.Mesh(equatorGeo, mechMat);
  equatorMesh.position.set(0, 1.3, 0);
  root.add(equatorMesh);
  parts.push({
    mesh: equatorMesh,
    initialPos: equatorMesh.position.clone(),
    explodeDirection: new THREE.Vector3(0, 0, -1.2),
    explodeDistance: 1.2
  });

  // Part 5: Inner Astrolabe Armillary Ring
  const astrolabeGeo = new THREE.TorusGeometry(0.85, 0.05, 16, 48);
  const astrolabeMesh = new THREE.Mesh(astrolabeGeo, accentMat);
  astrolabeMesh.position.set(0, 1.3, 0);
  root.add(astrolabeMesh);
  parts.push({
    mesh: astrolabeMesh,
    initialPos: astrolabeMesh.position.clone(),
    explodeDirection: new THREE.Vector3(-1.0, 0.8, 0),
    explodeDistance: 1.1
  });

  // Part 6: Radiant Emissive Solar Core
  const sunGeo = new THREE.SphereGeometry(0.38, 32, 32);
  const sunMat = new THREE.MeshStandardMaterial({
    color: 0xffaa22,
    emissive: 0xff7700,
    emissiveIntensity: 1.6,
    roughness: 0.2,
    metalness: 0.8
  });
  const sunMesh = new THREE.Mesh(sunGeo, sunMat);
  sunMesh.position.set(0, 1.3, 0);
  root.add(sunMesh);
  parts.push({
    mesh: sunMesh,
    initialPos: sunMesh.position.clone(),
    explodeDirection: new THREE.Vector3(0, 0, 0),
    explodeDistance: 0
  });

  // Part 7: Inner Orbiting Planet 1 (Swift Orb)
  const planet1Group = new THREE.Group();
  planet1Group.position.set(0, 1.3, 0);
  const planet1Geo = new THREE.SphereGeometry(0.12, 20, 20);
  const planet1Mesh = new THREE.Mesh(planet1Geo, accentMat);
  planet1Mesh.position.set(0.6, 0, 0);
  planet1Group.add(planet1Mesh);
  root.add(planet1Group);
  parts.push({
    mesh: planet1Mesh,
    initialPos: planet1Mesh.position.clone(),
    explodeDirection: new THREE.Vector3(1.0, 0.4, 0),
    explodeDistance: 1.2
  });

  // Part 8: Ringed Outer Planet 2
  const planet2Group = new THREE.Group();
  planet2Group.position.set(0, 1.3, 0);
  const planet2Geo = new THREE.SphereGeometry(0.16, 20, 20);
  const planet2Mesh = new THREE.Mesh(planet2Geo, mechMat);
  planet2Mesh.position.set(-0.8, 0, 0);
  const planetRingGeo = new THREE.RingGeometry(0.22, 0.32, 24);
  planetRingGeo.rotateX(Math.PI / 2);
  const planetRingMesh = new THREE.Mesh(planetRingGeo, accentMat);
  planet2Mesh.add(planetRingMesh);
  planet2Group.add(planet2Mesh);
  root.add(planet2Group);
  parts.push({
    mesh: planet2Mesh,
    initialPos: planet2Mesh.position.clone(),
    explodeDirection: new THREE.Vector3(-1.0, 0.4, 0),
    explodeDistance: 1.3
  });

  // Part 9: Top Apex Astrolabe Finial
  const finialGeo = new THREE.ConeGeometry(0.14, 0.5, 16);
  const finialMesh = new THREE.Mesh(finialGeo, accentMat);
  finialMesh.position.set(0, 2.75, 0);
  root.add(finialMesh);
  parts.push({
    mesh: finialMesh,
    initialPos: finialMesh.position.clone(),
    explodeDirection: new THREE.Vector3(0, 1.0, 0),
    explodeDistance: 1.4
  });

  const updateAnimation = (time: number) => {
    astrolabeMesh.rotation.x = time * 0.4;
    astrolabeMesh.rotation.y = time * 0.6;
    planet1Group.rotation.y = time * 1.2;
    planet2Group.rotation.y = -time * 0.7;
    planet2Group.rotation.z = Math.sin(time * 0.5) * 0.2;
    sunMesh.rotation.y = time * 0.3;
  };

  const updateExplode = (factor: number) => {
    parts.forEach(part => {
      part.mesh.position.copy(part.initialPos).addScaledVector(part.explodeDirection, factor * part.explodeDistance);
    });
  };

  const updateFinish = (newFinish: FinishConfig, library: PBRMaterialLibrary) => {
    const newChassis = library.createChassisMaterial(newFinish);
    const newMech = library.createMechanicalMaterial(newFinish);
    const newAccent = library.createAccentMaterial(newFinish, true);

    baseMesh.material = newMech;
    leftArm.material = newChassis;
    rightArm.material = newChassis;
    meridianMesh.material = newChassis;
    equatorMesh.material = newMech;
    astrolabeMesh.material = newAccent;
    planet1Mesh.material = newAccent;
    planet2Mesh.material = newMech;
    finialMesh.material = newAccent;
  };

  return {
    root,
    parts,
    name: 'Solar Chrono Helios',
    category: 'Celestial Horology & Astrolabe Clock',
    partCount: 9,
    updateAnimation,
    updateExplode,
    updateFinish
  };
}

/**
 * Model 6: DNA Bio-Nanobot Helix
 * 8 composite parts: Double Helix strands, Base-pair rungs, Injector cone, and Anchor claws.
 */
export function buildDnaNanobot(
  finish: FinishConfig,
  lib: PBRMaterialLibrary
): ProceduralModelResult {
  const root = new THREE.Group();
  root.name = 'DnaBioNanobot';
  const parts: ExplodablePart[] = [];

  const chassisMat = lib.createChassisMaterial(finish);
  const mechMat = lib.createMechanicalMaterial(finish);
  const accentMat = lib.createAccentMaterial(finish, true);

  // Helper to generate helical strand points
  const strandGroup1 = new THREE.Group();
  const strandGroup2 = new THREE.Group();
  const rungsGroup = new THREE.Group();

  const numNodes = 18;
  const heightTotal = 2.4;
  const radius = 0.55;

  const nodeGeo = new THREE.SphereGeometry(0.065, 12, 12);
  const rungGeo = new THREE.CylinderGeometry(0.025, 0.025, radius * 2, 8);
  rungGeo.rotateZ(Math.PI / 2);

  for (let i = 0; i < numNodes; i++) {
    const t = i / (numNodes - 1);
    const angle = t * Math.PI * 3.5;
    const y = (t - 0.5) * heightTotal + 1.3;

    // Strand 1 node
    const n1 = new THREE.Mesh(nodeGeo, chassisMat);
    n1.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
    strandGroup1.add(n1);

    // Strand 2 node (opposite phase)
    const n2 = new THREE.Mesh(nodeGeo, mechMat);
    n2.position.set(Math.cos(angle + Math.PI) * radius, y, Math.sin(angle + Math.PI) * radius);
    strandGroup2.add(n2);

    // Base pair bridge rung (alternate every 2 nodes)
    if (i % 2 === 0) {
      const rung = new THREE.Mesh(rungGeo, accentMat);
      rung.position.set(0, y, 0);
      rung.rotation.y = -angle;
      rungsGroup.add(rung);
    }
  }

  // Part 1: Primary Helix Strand Alpha
  root.add(strandGroup1);
  parts.push({
    mesh: strandGroup1,
    initialPos: strandGroup1.position.clone(),
    explodeDirection: new THREE.Vector3(1.2, 0, 0),
    explodeDistance: 1.1
  });

  // Part 2: Complementary Helix Strand Beta
  root.add(strandGroup2);
  parts.push({
    mesh: strandGroup2,
    initialPos: strandGroup2.position.clone(),
    explodeDirection: new THREE.Vector3(-1.2, 0, 0),
    explodeDistance: 1.1
  });

  // Part 3: Interlocked Base-Pair Bridge Array
  root.add(rungsGroup);
  parts.push({
    mesh: rungsGroup,
    initialPos: rungsGroup.position.clone(),
    explodeDirection: new THREE.Vector3(0, 0, 1.2),
    explodeDistance: 1.0
  });

  // Part 4: Upper Micro-Injector Nanocone
  const injectorGeo = new THREE.ConeGeometry(0.3, 0.7, 18);
  const injectorMesh = new THREE.Mesh(injectorGeo, accentMat);
  injectorMesh.position.set(0, 2.75, 0);
  root.add(injectorMesh);
  parts.push({
    mesh: injectorMesh,
    initialPos: injectorMesh.position.clone(),
    explodeDirection: new THREE.Vector3(0, 1.0, 0),
    explodeDistance: 1.4
  });

  // Part 5: Lower Biomechanical Cell-Anchor Clamps (tri-claw)
  const anchorGroup = new THREE.Group();
  anchorGroup.position.set(0, 0.3, 0);
  for (let c = 0; c < 3; c++) {
    const clawAngle = (c * Math.PI * 2) / 3;
    const clawGeo = new THREE.BoxGeometry(0.08, 0.5, 0.25);
    const claw = new THREE.Mesh(clawGeo, chassisMat);
    claw.position.set(Math.cos(clawAngle) * 0.45, 0, Math.sin(clawAngle) * 0.45);
    claw.rotation.y = -clawAngle;
    claw.rotation.z = 0.35;
    anchorGroup.add(claw);
  }
  root.add(anchorGroup);
  parts.push({
    mesh: anchorGroup,
    initialPos: anchorGroup.position.clone(),
    explodeDirection: new THREE.Vector3(0, -1.0, 0),
    explodeDistance: 1.2
  });

  // Part 6: Central Laser Biosensor Core
  const laserCoreGeo = new THREE.CylinderGeometry(0.08, 0.08, heightTotal, 16);
  const laserMat = new THREE.MeshStandardMaterial({
    color: 0x06b6d4,
    emissive: 0x0891b2,
    emissiveIntensity: 1.4,
    roughness: 0.1
  });
  const laserCore = new THREE.Mesh(laserCoreGeo, laserMat);
  laserCore.position.set(0, 1.3, 0);
  root.add(laserCore);
  parts.push({
    mesh: laserCore,
    initialPos: laserCore.position.clone(),
    explodeDirection: new THREE.Vector3(0, 0, 0),
    explodeDistance: 0
  });

  // Part 7: Micro-Sensor Quantum Node Cluster
  const clusterGroup = new THREE.Group();
  clusterGroup.position.set(0, 1.3, 0);
  for (let s = 0; s < 4; s++) {
    const sAngle = (s * Math.PI * 2) / 4;
    const sMesh = new THREE.Mesh(nodeGeo, accentMat);
    sMesh.position.set(Math.cos(sAngle) * 0.85, 0, Math.sin(sAngle) * 0.85);
    clusterGroup.add(sMesh);
  }
  root.add(clusterGroup);
  parts.push({
    mesh: clusterGroup,
    initialPos: clusterGroup.position.clone(),
    explodeDirection: new THREE.Vector3(0, 0, -1.2),
    explodeDistance: 1.3
  });

  // Part 8: Stabilizing Base Ground Flange
  const flangeGeo = new THREE.CylinderGeometry(0.7, 0.9, 0.15, 24);
  const flangeMesh = new THREE.Mesh(flangeGeo, mechMat);
  flangeMesh.position.set(0, 0.1, 0);
  root.add(flangeMesh);
  parts.push({
    mesh: flangeMesh,
    initialPos: flangeMesh.position.clone(),
    explodeDirection: new THREE.Vector3(0, -1.2, 0),
    explodeDistance: 1.0
  });

  const updateAnimation = (time: number) => {
    root.rotation.y = time * 0.5;
    laserCore.scale.set(
      1 + Math.sin(time * 3) * 0.08,
      1,
      1 + Math.sin(time * 3) * 0.08
    );
  };

  const updateExplode = (factor: number) => {
    parts.forEach(part => {
      part.mesh.position.copy(part.initialPos).addScaledVector(part.explodeDirection, factor * part.explodeDistance);
    });
  };

  const updateFinish = (newFinish: FinishConfig, library: PBRMaterialLibrary) => {
    const newChassis = library.createChassisMaterial(newFinish);
    const newMech = library.createMechanicalMaterial(newFinish);
    const newAccent = library.createAccentMaterial(newFinish, true);

    strandGroup1.traverse(o => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).material = newChassis; });
    strandGroup2.traverse(o => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).material = newMech; });
    rungsGroup.traverse(o => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).material = newAccent; });
    injectorMesh.material = newAccent;
    anchorGroup.traverse(o => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).material = newChassis; });
    clusterGroup.traverse(o => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).material = newAccent; });
    flangeMesh.material = newMech;
  };

  return {
    root,
    parts,
    name: 'DNA Bio-Nanobot Helix',
    category: 'Nanomedicine & Synthetic Biology',
    partCount: 8,
    updateAnimation,
    updateExplode,
    updateFinish
  };
}
