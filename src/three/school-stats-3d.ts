import * as THREE from "three";
import { TextGeometry } from "three/examples/jsm/geometries/TextGeometry.js";
import { getAccreditationThreeFont } from "./accreditation-medal-3d";

export const STAT_CARD_IDS = [
  "akreditasi",
  "siswa",
  "personel",
  "kelulusan",
  "gratis"
] as const;

export type StatCardId = (typeof STAT_CARD_IDS)[number];

export interface Stat3DModelEntry {
  id: StatCardId;
  rootGroup: THREE.Group;
  turntableGroup: THREE.Group;
  floatPhase: number;
  baseScale: number;
  emissiveMaterials: THREE.MeshStandardMaterial[];
}

export interface StatCardHoverState {
  hoverProgress: number; // 0..1 smoothed
  pointerNormX: number;  // -1..1 within card
  pointerNormY: number;  // -1..1 within card
  revealProgress: number; // 0..1 viewport entry stagger
}

export interface StatCardKinematicResult {
  positionY: number;
  rotationX: number;
  rotationY: number;
  rotationZ: number;
  scale: number;
  cardElevatePx: number;
  cardTiltXDeg: number;
  cardTiltYDeg: number;
  lightXPercent: number;
  lightYPercent: number;
}

const parsedFont = getAccreditationThreeFont();

function createStarShape(outerRadius: number, innerRadius: number, points = 5): THREE.Shape {
  const shape = new THREE.Shape();
  const step = Math.PI / points;
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerRadius : innerRadius;
    const angle = i * step - Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

function createSharedDaisBase(
  goldMat: THREE.MeshPhysicalMaterial,
  sageMat: THREE.MeshPhysicalMaterial,
  emeraldMat: THREE.MeshPhysicalMaterial,
  radialSegments = 28
): THREE.Group {
  const dais = new THREE.Group();
  dais.name = "StatDaisBase";

  const bottomPlinth = new THREE.Mesh(
    new THREE.CylinderGeometry(0.92, 1.0, 0.12, radialSegments),
    sageMat
  );
  bottomPlinth.position.y = -0.78;
  dais.add(bottomPlinth);

  const goldRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.93, 0.035, 10, radialSegments),
    goldMat
  );
  goldRing.rotation.x = Math.PI / 2;
  goldRing.position.y = -0.72;
  dais.add(goldRing);

  const topPad = new THREE.Mesh(
    new THREE.CylinderGeometry(0.82, 0.88, 0.08, radialSegments),
    emeraldMat
  );
  topPad.position.y = -0.68;
  dais.add(topPad);

  return dais;
}

/**
 * 1. AKREDITASI A: 3D Gold Medal with Embossed Letter "A", Laurel Wreath, 5 Stars & Emerald Ribbon
 */
export function createStatAccreditationMedal3D(detailMultiplier = 1): {
  rootGroup: THREE.Group;
  turntableGroup: THREE.Group;
  emissiveMaterials: THREE.MeshStandardMaterial[];
} {
  const rootGroup = new THREE.Group();
  rootGroup.name = "Stat3D_Akreditasi";
  const turntableGroup = new THREE.Group();
  rootGroup.add(turntableGroup);

  const radialSegs = Math.max(16, Math.round(32 * detailMultiplier));
  const emissiveMaterials: THREE.MeshStandardMaterial[] = [];

  const royalGoldMat = new THREE.MeshPhysicalMaterial({
    color: 0xfacc15,
    metalness: 0.88,
    roughness: 0.18,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
    emissive: new THREE.Color(0xd97706),
    emissiveIntensity: 0.16
  });

  const warmGoldMat = new THREE.MeshPhysicalMaterial({
    color: 0xeab308,
    metalness: 0.82,
    roughness: 0.34,
    clearcoat: 0.65,
    emissive: new THREE.Color(0xb45309),
    emissiveIntensity: 0.12
  });

  const emeraldCoreMat = new THREE.MeshPhysicalMaterial({
    color: 0x15803d,
    metalness: 0.18,
    roughness: 0.25,
    clearcoat: 0.9,
    emissive: new THREE.Color(0x065f46),
    emissiveIntensity: 0.18
  });

  emissiveMaterials.push(royalGoldMat, warmGoldMat, emeraldCoreMat);

  // Outer scalloped gold rim
  const outerDisk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.82, 0.82, 0.14, radialSegs),
    warmGoldMat
  );
  outerDisk.rotation.x = Math.PI / 2;
  turntableGroup.add(outerDisk);

  const bezelTorus = new THREE.Mesh(
    new THREE.TorusGeometry(0.76, 0.065, 12, radialSegs),
    royalGoldMat
  );
  bezelTorus.position.z = 0.05;
  turntableGroup.add(bezelTorus);

  // Scallop nodes around edge
  const notchCount = 16;
  const notchGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.15, 10);
  for (let i = 0; i < notchCount; i++) {
    const angle = (i / notchCount) * Math.PI * 2;
    const notch = new THREE.Mesh(notchGeo, royalGoldMat);
    notch.rotation.x = Math.PI / 2;
    notch.position.set(Math.cos(angle) * 0.81, Math.sin(angle) * 0.81, 0);
    turntableGroup.add(notch);
  }

  // Emerald inner core face (front & back)
  const coreDisk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.68, 0.16, radialSegs),
    emeraldCoreMat
  );
  coreDisk.rotation.x = Math.PI / 2;
  turntableGroup.add(coreDisk);

  // Embossed 3D Letter "A"
  const letterGeo = new TextGeometry("A", {
    font: parsedFont,
    size: 0.62,
    depth: 0.14,
    curveSegments: 8,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.022,
    bevelSegments: 3
  });
  letterGeo.computeBoundingBox();
  if (letterGeo.boundingBox) {
    const cx = -0.5 * (letterGeo.boundingBox.max.x - letterGeo.boundingBox.min.x);
    const cy = -0.5 * (letterGeo.boundingBox.max.y - letterGeo.boundingBox.min.y);
    letterGeo.translate(cx, cy - 0.03, 0);
  }
  const letterFront = new THREE.Mesh(letterGeo, royalGoldMat);
  letterFront.position.z = 0.04;
  turntableGroup.add(letterFront);

  const letterBack = new THREE.Mesh(letterGeo, royalGoldMat);
  letterBack.rotation.y = Math.PI;
  letterBack.position.z = -0.04;
  turntableGroup.add(letterBack);

  // 5 Crown Gold Stars arc above Letter A
  const starGeo = new THREE.ExtrudeGeometry(createStarShape(0.075, 0.034, 5), {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.008,
    bevelSegments: 2
  });
  for (let i = 0; i < 5; i++) {
    const angle = THREE.MathUtils.degToRad(138 - i * 24);
    const star = new THREE.Mesh(starGeo, royalGoldMat);
    star.position.set(Math.cos(angle) * 0.5, Math.sin(angle) * 0.5, 0.08);
    turntableGroup.add(star);
  }

  // Laurel leaf pairs on left & right arc
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.quadraticCurveTo(0.045, 0.05, 0.02, 0.13);
  leafShape.quadraticCurveTo(0, 0.16, -0.02, 0.13);
  leafShape.quadraticCurveTo(-0.045, 0.05, 0, 0);
  const leafGeo = new THREE.ExtrudeGeometry(leafShape, {
    depth: 0.025,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.005,
    bevelSegments: 1
  });

  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const t = i / 4;
      const angle = THREE.MathUtils.degToRad(-65 + t * 115);
      const lx = side * Math.cos(angle) * 0.56;
      const ly = Math.sin(angle) * 0.56 - 0.04;
      const leaf = new THREE.Mesh(leafGeo, royalGoldMat);
      leaf.position.set(lx, ly, 0.08);
      leaf.rotation.z = side * (-0.45 + t * 0.65);
      turntableGroup.add(leaf);
    }
  }

  // Emerald V-ribbon tails below medal
  const tailGeo = new THREE.BoxGeometry(0.24, 0.52, 0.05);
  const leftTail = new THREE.Mesh(tailGeo, emeraldCoreMat);
  leftTail.position.set(-0.2, -0.78, -0.04);
  leftTail.rotation.z = 0.22;
  turntableGroup.add(leftTail);

  const rightTail = new THREE.Mesh(tailGeo, emeraldCoreMat);
  rightTail.position.set(0.2, -0.78, -0.04);
  rightTail.rotation.z = -0.22;
  turntableGroup.add(rightTail);

  turntableGroup.position.y = 0.12;

  return { rootGroup, turntableGroup, emissiveMaterials };
}

/**
 * Helper to build a stylized 3D human figure (student or educator) with distinct head, hair, torso, collar, arms, and attire
 */
function buildStylizedPersonFigure3D(config: {
  skinMat: THREE.MeshPhysicalMaterial;
  hairMat: THREE.MeshStandardMaterial;
  topMat: THREE.MeshPhysicalMaterial;
  bottomMat: THREE.MeshPhysicalMaterial;
  accentMat: THREE.MeshPhysicalMaterial;
  heightScale?: number;
  withGlasses?: boolean;
  withBook?: boolean;
  bookMat?: THREE.MeshPhysicalMaterial;
}): THREE.Group {
  const fig = new THREE.Group();
  const s = config.heightScale ?? 1.0;

  // Lower attire (skirt/trousers base)
  const lowerBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16 * s, 0.2 * s, 0.34 * s, 18),
    config.bottomMat
  );
  lowerBody.position.y = -0.42 * s;
  fig.add(lowerBody);

  // Upper torso (shirt/blazer)
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.19 * s, 0.17 * s, 0.42 * s, 18),
    config.topMat
  );
  torso.position.y = -0.06 * s;
  fig.add(torso);

  // Rounded shoulders cap
  const shoulders = new THREE.Mesh(
    new THREE.SphereGeometry(0.195 * s, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
    config.topMat
  );
  shoulders.position.y = 0.11 * s;
  fig.add(shoulders);

  // Tie / badge / scarf accent on chest
  const tieGeo = new THREE.BoxGeometry(0.065 * s, 0.24 * s, 0.05 * s);
  const tie = new THREE.Mesh(tieGeo, config.accentMat);
  tie.position.set(0, 0.01 * s, 0.175 * s);
  fig.add(tie);

  // Left & Right Arms
  const armGeo = new THREE.CapsuleGeometry(0.052 * s, 0.24 * s, 6, 12);
  const leftArm = new THREE.Mesh(armGeo, config.topMat);
  leftArm.position.set(-0.22 * s, -0.04 * s, 0.04 * s);
  leftArm.rotation.z = 0.18;
  leftArm.rotation.x = -0.22;
  fig.add(leftArm);

  const rightArm = new THREE.Mesh(armGeo, config.topMat);
  rightArm.position.set(0.22 * s, -0.04 * s, 0.04 * s);
  rightArm.rotation.z = -0.18;
  rightArm.rotation.x = -0.22;
  fig.add(rightArm);

  // Neck
  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065 * s, 0.075 * s, 0.1 * s, 12),
    config.skinMat
  );
  neck.position.y = 0.22 * s;
  fig.add(neck);

  // Sculpted Head
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.185 * s, 22, 20),
    config.skinMat
  );
  head.position.y = 0.41 * s;
  fig.add(head);

  // Hair cap
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.196 * s, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.58),
    config.hairMat
  );
  hair.position.y = 0.43 * s;
  hair.rotation.x = -0.18;
  fig.add(hair);

  // Optional Educator Glasses
  if (config.withGlasses) {
    const rimGeo = new THREE.TorusGeometry(0.048 * s, 0.01 * s, 8, 16);
    const leftLens = new THREE.Mesh(rimGeo, config.accentMat);
    leftLens.position.set(-0.062 * s, 0.42 * s, 0.175 * s);
    fig.add(leftLens);

    const rightLens = new THREE.Mesh(rimGeo, config.accentMat);
    rightLens.position.set(0.062 * s, 0.42 * s, 0.175 * s);
    fig.add(rightLens);
  }

  // Optional 3D Book held in front
  if (config.withBook && config.bookMat) {
    const bookGroup = new THREE.Group();
    const coverLeft = new THREE.Mesh(
      new THREE.BoxGeometry(0.18 * s, 0.22 * s, 0.03 * s),
      config.bookMat
    );
    coverLeft.position.x = -0.08 * s;
    coverLeft.rotation.y = 0.28;
    bookGroup.add(coverLeft);

    const coverRight = new THREE.Mesh(
      new THREE.BoxGeometry(0.18 * s, 0.22 * s, 0.03 * s),
      config.bookMat
    );
    coverRight.position.x = 0.08 * s;
    coverRight.rotation.y = -0.28;
    bookGroup.add(coverRight);

    bookGroup.position.set(0, -0.05 * s, 0.24 * s);
    bookGroup.rotation.x = -0.35;
    fig.add(bookGroup);
  }

  return fig;
}

/**
 * 2. 287 SISWA: 3D Group of 3 Elementary Student Figures in Indonesian SD Uniform
 */
export function createStatStudentsGroup3D(detailMultiplier = 1): {
  rootGroup: THREE.Group;
  turntableGroup: THREE.Group;
  emissiveMaterials: THREE.MeshStandardMaterial[];
} {
  const rootGroup = new THREE.Group();
  rootGroup.name = "Stat3D_Siswa";
  const turntableGroup = new THREE.Group();
  rootGroup.add(turntableGroup);

  const emissiveMaterials: THREE.MeshStandardMaterial[] = [];

  const skinMat = new THREE.MeshPhysicalMaterial({
    color: 0xfde68a,
    roughness: 0.52,
    metalness: 0.04,
    clearcoat: 0.25,
    emissive: new THREE.Color(0xd97706),
    emissiveIntensity: 0.08
  });

  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.78,
    metalness: 0.05
  });

  const whiteShirtMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.35,
    metalness: 0.04,
    clearcoat: 0.4,
    emissive: new THREE.Color(0xe2e8f0),
    emissiveIntensity: 0.12
  });

  const sdRedMat = new THREE.MeshPhysicalMaterial({
    color: 0xbe123c, // Authentic SD Merah Putih uniform crimson
    roughness: 0.45,
    metalness: 0.08,
    clearcoat: 0.5,
    emissive: new THREE.Color(0x881337),
    emissiveIntensity: 0.14
  });

  const emeraldBookMat = new THREE.MeshPhysicalMaterial({
    color: 0x15803d,
    roughness: 0.28,
    metalness: 0.15,
    clearcoat: 0.75,
    emissive: new THREE.Color(0x065f46),
    emissiveIntensity: 0.15
  });

  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xfacc15,
    roughness: 0.2,
    metalness: 0.85,
    clearcoat: 0.8,
    emissive: new THREE.Color(0xb45309),
    emissiveIntensity: 0.16
  });

  const sageMat = new THREE.MeshPhysicalMaterial({
    color: 0xd1fae5,
    roughness: 0.48,
    metalness: 0.06
  });

  emissiveMaterials.push(skinMat, whiteShirtMat, sdRedMat, emeraldBookMat, goldMat);

  // Shared circular dais
  const dais = createSharedDaisBase(
    goldMat,
    sageMat,
    emeraldBookMat,
    Math.max(16, Math.round(28 * detailMultiplier))
  );
  turntableGroup.add(dais);

  // Center lead student (holding emerald study book)
  const centerStudent = buildStylizedPersonFigure3D({
    skinMat,
    hairMat,
    topMat: whiteShirtMat,
    bottomMat: sdRedMat,
    accentMat: sdRedMat,
    heightScale: 1.08,
    withBook: true,
    bookMat: emeraldBookMat
  });
  centerStudent.position.set(0, -0.02, 0.22);
  turntableGroup.add(centerStudent);

  // Left companion student
  const leftStudent = buildStylizedPersonFigure3D({
    skinMat,
    hairMat,
    topMat: whiteShirtMat,
    bottomMat: sdRedMat,
    accentMat: goldMat,
    heightScale: 0.94
  });
  leftStudent.position.set(-0.46, -0.1, -0.12);
  leftStudent.rotation.y = 0.28;
  turntableGroup.add(leftStudent);

  // Right companion student
  const rightStudent = buildStylizedPersonFigure3D({
    skinMat,
    hairMat,
    topMat: whiteShirtMat,
    bottomMat: sdRedMat,
    accentMat: goldMat,
    heightScale: 0.94
  });
  rightStudent.position.set(0.46, -0.1, -0.12);
  rightStudent.rotation.y = -0.28;
  turntableGroup.add(rightStudent);

  // Floating gold academic star above trio
  const starGeo = new THREE.ExtrudeGeometry(createStarShape(0.13, 0.06, 5), {
    depth: 0.05,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 2
  });
  const topStar = new THREE.Mesh(starGeo, goldMat);
  topStar.position.set(0, 0.84, 0.05);
  turntableGroup.add(topStar);

  return { rootGroup, turntableGroup, emissiveMaterials };
}

/**
 * 3. 19 PERSONEL: 3D Group of 3 Educator & Staff Figures (Pendidik & Tendik)
 */
export function createStatPersonnelGroup3D(detailMultiplier = 1): {
  rootGroup: THREE.Group;
  turntableGroup: THREE.Group;
  emissiveMaterials: THREE.MeshStandardMaterial[];
} {
  const rootGroup = new THREE.Group();
  rootGroup.name = "Stat3D_Personel";
  const turntableGroup = new THREE.Group();
  rootGroup.add(turntableGroup);

  const emissiveMaterials: THREE.MeshStandardMaterial[] = [];

  const skinMat = new THREE.MeshPhysicalMaterial({
    color: 0xfde68a,
    roughness: 0.5,
    metalness: 0.04,
    clearcoat: 0.25,
    emissive: new THREE.Color(0xd97706),
    emissiveIntensity: 0.08
  });

  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.75,
    metalness: 0.06
  });

  const emeraldBlazerMat = new THREE.MeshPhysicalMaterial({
    color: 0x14532d,
    roughness: 0.36,
    metalness: 0.12,
    clearcoat: 0.65,
    emissive: new THREE.Color(0x064e3b),
    emissiveIntensity: 0.16
  });

  const sageSuitMat = new THREE.MeshPhysicalMaterial({
    color: 0x15803d,
    roughness: 0.42,
    metalness: 0.1,
    clearcoat: 0.55,
    emissive: new THREE.Color(0x065f46),
    emissiveIntensity: 0.14
  });

  const darkSlacksMat = new THREE.MeshPhysicalMaterial({
    color: 0x1e293b,
    roughness: 0.68,
    metalness: 0.05
  });

  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xfacc15,
    roughness: 0.18,
    metalness: 0.88,
    clearcoat: 0.85,
    emissive: new THREE.Color(0xb45309),
    emissiveIntensity: 0.18
  });

  const ivoryMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    roughness: 0.4,
    metalness: 0.05
  });

  emissiveMaterials.push(skinMat, emeraldBlazerMat, sageSuitMat, goldMat);

  // Shared circular dais
  const dais = createSharedDaisBase(
    goldMat,
    ivoryMat,
    emeraldBlazerMat,
    Math.max(16, Math.round(28 * detailMultiplier))
  );
  turntableGroup.add(dais);

  // Center Senior Educator (with glasses & gold tie/lanyard + portfolio book)
  const leadTeacher = buildStylizedPersonFigure3D({
    skinMat,
    hairMat,
    topMat: emeraldBlazerMat,
    bottomMat: darkSlacksMat,
    accentMat: goldMat,
    heightScale: 1.14,
    withGlasses: true,
    withBook: true,
    bookMat: goldMat
  });
  leadTeacher.position.set(0, 0.02, 0.22);
  turntableGroup.add(leadTeacher);

  // Left Educator figure
  const leftEducator = buildStylizedPersonFigure3D({
    skinMat,
    hairMat,
    topMat: sageSuitMat,
    bottomMat: darkSlacksMat,
    accentMat: ivoryMat,
    heightScale: 0.98
  });
  leftEducator.position.set(-0.48, -0.06, -0.12);
  leftEducator.rotation.y = 0.26;
  turntableGroup.add(leftEducator);

  // Right Tendik / Administrative Specialist figure
  const rightStaff = buildStylizedPersonFigure3D({
    skinMat,
    hairMat,
    topMat: sageSuitMat,
    bottomMat: darkSlacksMat,
    accentMat: goldMat,
    heightScale: 0.98
  });
  rightStaff.position.set(0.48, -0.06, -0.12);
  rightStaff.rotation.y = -0.26;
  turntableGroup.add(rightStaff);

  // Gold institutional arch / halo ring behind educators
  const haloArch = new THREE.Mesh(
    new THREE.TorusGeometry(0.68, 0.028, 10, 32, Math.PI),
    goldMat
  );
  haloArch.position.set(0, -0.1, -0.28);
  turntableGroup.add(haloArch);

  return { rootGroup, turntableGroup, emissiveMaterials };
}

/**
 * 4. 100% LULUS: 3D Graduation Cap (Mortarboard + Flowing Gold Tassel) & Diploma Scroll + Star
 */
export function createStatGraduation3D(detailMultiplier = 1): {
  rootGroup: THREE.Group;
  turntableGroup: THREE.Group;
  emissiveMaterials: THREE.MeshStandardMaterial[];
} {
  const rootGroup = new THREE.Group();
  rootGroup.name = "Stat3D_Kelulusan";
  const turntableGroup = new THREE.Group();
  rootGroup.add(turntableGroup);

  const emissiveMaterials: THREE.MeshStandardMaterial[] = [];

  const capEmeraldMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f5132,
    roughness: 0.34,
    metalness: 0.14,
    clearcoat: 0.72,
    emissive: new THREE.Color(0x064e3b),
    emissiveIntensity: 0.16
  });

  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xfacc15,
    roughness: 0.18,
    metalness: 0.88,
    clearcoat: 0.88,
    emissive: new THREE.Color(0xd97706),
    emissiveIntensity: 0.18
  });

  const parchmentMat = new THREE.MeshPhysicalMaterial({
    color: 0xfefce8,
    roughness: 0.62,
    metalness: 0.04,
    clearcoat: 0.3,
    emissive: new THREE.Color(0xfef08a),
    emissiveIntensity: 0.1
  });

  const ribbonGreenMat = new THREE.MeshPhysicalMaterial({
    color: 0x16a34a,
    roughness: 0.28,
    metalness: 0.12,
    clearcoat: 0.75
  });

  emissiveMaterials.push(capEmeraldMat, goldMat, parchmentMat);

  // 1. Graduation Cap Assembly (tilted dynamically)
  const capGroup = new THREE.Group();
  capGroup.position.set(0, 0.22, 0);
  capGroup.rotation.set(0.26, -0.38, -0.12);

  // Fitted skullcap crown underneath
  const skullCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.52, 0.32, Math.max(16, Math.round(28 * detailMultiplier))),
    capEmeraldMat
  );
  skullCap.position.y = -0.18;
  capGroup.add(skullCap);

  // Gold headband rim around skullcap
  const capBand = new THREE.Mesh(
    new THREE.TorusGeometry(0.51, 0.028, 10, 28),
    goldMat
  );
  capBand.rotation.x = Math.PI / 2;
  capBand.position.y = -0.32;
  capGroup.add(capBand);

  // Beveled square mortarboard top
  const boardShape = new THREE.Shape();
  const hs = 0.68;
  boardShape.moveTo(-hs, -hs);
  boardShape.lineTo(hs, -hs);
  boardShape.lineTo(hs, hs);
  boardShape.lineTo(-hs, hs);
  boardShape.closePath();

  const boardGeo = new THREE.ExtrudeGeometry(boardShape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.018,
    bevelSegments: 2
  });
  const mortarBoard = new THREE.Mesh(boardGeo, capEmeraldMat);
  mortarBoard.rotation.x = Math.PI / 2;
  mortarBoard.position.y = 0.04;
  capGroup.add(mortarBoard);

  // Gold center button on top of mortarboard
  const centerButton = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.09, 0.05, 16),
    goldMat
  );
  centerButton.position.y = 0.07;
  capGroup.add(centerButton);

  // 3D Curved Gold Tassel cord + hanging fringe
  const tasselCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.08, 0),
    new THREE.Vector3(0.28, 0.07, 0.24),
    new THREE.Vector3(0.58, 0.02, 0.42),
    new THREE.Vector3(0.64, -0.22, 0.45),
    new THREE.Vector3(0.64, -0.46, 0.45)
  ]);
  const tasselCord = new THREE.Mesh(
    new THREE.TubeGeometry(tasselCurve, 20, 0.024, 8, false),
    goldMat
  );
  capGroup.add(tasselCord);

  const tasselFringe = new THREE.Mesh(
    new THREE.ConeGeometry(0.065, 0.22, 14),
    goldMat
  );
  tasselFringe.position.set(0.64, -0.52, 0.45);
  capGroup.add(tasselFringe);

  turntableGroup.add(capGroup);

  // 2. Rolled 3D Diploma Scroll below the cap
  const scrollGroup = new THREE.Group();
  scrollGroup.position.set(-0.08, -0.54, 0.26);
  scrollGroup.rotation.set(0.15, 0.25, 1.38);

  const scrollCylinder = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.13, 0.96, 20),
    parchmentMat
  );
  scrollGroup.add(scrollCylinder);

  const scrollRibbon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.142, 0.142, 0.18, 20),
    ribbonGreenMat
  );
  scrollGroup.add(scrollRibbon);

  const scrollGoldTrim = new THREE.Mesh(
    new THREE.TorusGeometry(0.142, 0.018, 8, 20),
    goldMat
  );
  scrollGoldTrim.rotation.x = Math.PI / 2;
  scrollGroup.add(scrollGoldTrim);

  turntableGroup.add(scrollGroup);

  // 3. Success Gold Star emblem
  const starGeo = new THREE.ExtrudeGeometry(createStarShape(0.18, 0.08, 5), {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.012,
    bevelSegments: 2
  });
  const starMesh = new THREE.Mesh(starGeo, goldMat);
  starMesh.position.set(0.52, -0.46, 0.36);
  starMesh.rotation.y = -0.35;
  turntableGroup.add(starMesh);

  return { rootGroup, turntableGroup, emissiveMaterials };
}

/**
 * 5. GRATIS (BEBAS BIAYA): 3D Emerald & Gold Heraldic Protection Shield with Embossed Checkmark
 */
export function createStatFreeShield3D(detailMultiplier = 1): {
  rootGroup: THREE.Group;
  turntableGroup: THREE.Group;
  emissiveMaterials: THREE.MeshStandardMaterial[];
} {
  const rootGroup = new THREE.Group();
  rootGroup.name = "Stat3D_Gratis";
  const turntableGroup = new THREE.Group();
  rootGroup.add(turntableGroup);

  const emissiveMaterials: THREE.MeshStandardMaterial[] = [];
  const curveSegs = Math.max(10, Math.round(18 * detailMultiplier));

  const royalGoldMat = new THREE.MeshPhysicalMaterial({
    color: 0xfacc15,
    metalness: 0.88,
    roughness: 0.18,
    clearcoat: 0.88,
    emissive: new THREE.Color(0xd97706),
    emissiveIntensity: 0.16
  });

  const emeraldShieldMat = new THREE.MeshPhysicalMaterial({
    color: 0x15803d,
    metalness: 0.18,
    roughness: 0.22,
    clearcoat: 0.92,
    clearcoatRoughness: 0.1,
    emissive: new THREE.Color(0x065f46),
    emissiveIntensity: 0.18
  });

  const pearlWhiteMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    metalness: 0.08,
    roughness: 0.18,
    clearcoat: 0.95,
    emissive: new THREE.Color(0xd1fae5),
    emissiveIntensity: 0.2
  });

  emissiveMaterials.push(royalGoldMat, emeraldShieldMat, pearlWhiteMat);

  // Helper to create heraldic shield contour at given scale
  const createShieldShape = (s: number) => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0.86 * s);
    shape.quadraticCurveTo(0.38 * s, 0.84 * s, 0.72 * s, 0.66 * s);
    shape.quadraticCurveTo(0.76 * s, 0.08 * s, 0.52 * s, -0.38 * s);
    shape.quadraticCurveTo(0.28 * s, -0.74 * s, 0, -0.92 * s);
    shape.quadraticCurveTo(-0.28 * s, -0.74 * s, -0.52 * s, -0.38 * s);
    shape.quadraticCurveTo(-0.76 * s, 0.08 * s, -0.72 * s, 0.66 * s);
    shape.quadraticCurveTo(-0.38 * s, 0.84 * s, 0, 0.86 * s);
    shape.closePath();
    return shape;
  };

  // 1. Outer Beveled Royal Gold Shield Frame
  const outerShieldGeo = new THREE.ExtrudeGeometry(createShieldShape(1.0), {
    depth: 0.14,
    curveSegments: curveSegs,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.04,
    bevelSegments: 3
  });
  outerShieldGeo.center();
  const outerShieldMesh = new THREE.Mesh(outerShieldGeo, royalGoldMat);
  turntableGroup.add(outerShieldMesh);

  // 2. Inner Emerald Enamel Shield Plate (front & back embossed)
  const innerShieldGeo = new THREE.ExtrudeGeometry(createShieldShape(0.84), {
    depth: 0.19,
    curveSegments: curveSegs,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 2
  });
  innerShieldGeo.center();
  const innerShieldMesh = new THREE.Mesh(innerShieldGeo, emeraldShieldMat);
  turntableGroup.add(innerShieldMesh);

  // 3. Raised 3D Protection Checkmark Emblem (Front & Back)
  const checkShape = new THREE.Shape();
  checkShape.moveTo(-0.32, -0.02);
  checkShape.lineTo(-0.1, -0.26);
  checkShape.lineTo(0.36, 0.24);
  checkShape.lineTo(0.23, 0.36);
  checkShape.lineTo(-0.1, 0.0);
  checkShape.lineTo(-0.21, 0.11);
  checkShape.closePath();

  const checkGeo = new THREE.ExtrudeGeometry(checkShape, {
    depth: 0.09,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.018,
    bevelSegments: 3
  });
  const checkFront = new THREE.Mesh(checkGeo, pearlWhiteMat);
  checkFront.position.set(0, -0.04, 0.09);
  turntableGroup.add(checkFront);

  const checkBack = new THREE.Mesh(checkGeo, pearlWhiteMat);
  checkBack.rotation.y = Math.PI;
  checkBack.position.set(0, -0.04, -0.09);
  turntableGroup.add(checkBack);

  // 4. Crown Gold Star at top crest of shield
  const crestStarGeo = new THREE.ExtrudeGeometry(createStarShape(0.12, 0.052, 5), {
    depth: 0.07,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.01,
    bevelSegments: 2
  });
  const crestStar = new THREE.Mesh(crestStarGeo, royalGoldMat);
  crestStar.position.set(0, 0.46, 0.1);
  turntableGroup.add(crestStar);

  // 5. Gold floating ring halo around base
  const baseHalo = new THREE.Mesh(
    new THREE.TorusGeometry(0.68, 0.024, 10, 28),
    royalGoldMat
  );
  baseHalo.rotation.x = Math.PI / 2;
  baseHalo.position.y = -0.82;
  turntableGroup.add(baseHalo);

  return { rootGroup, turntableGroup, emissiveMaterials };
}

/**
 * Builds all 5 3D school statistics models in one call for the single-renderer showcase.
 */
export function createAllSchoolStat3DModels(options?: {
  detailMultiplier?: number;
}): Record<StatCardId, Stat3DModelEntry> {
  const detail = options?.detailMultiplier ?? 1;

  const akreditasi = createStatAccreditationMedal3D(detail);
  const siswa = createStatStudentsGroup3D(detail);
  const personel = createStatPersonnelGroup3D(detail);
  const kelulusan = createStatGraduation3D(detail);
  const gratis = createStatFreeShield3D(detail);

  return {
    akreditasi: {
      id: "akreditasi",
      rootGroup: akreditasi.rootGroup,
      turntableGroup: akreditasi.turntableGroup,
      floatPhase: 0.0,
      baseScale: 1.0,
      emissiveMaterials: akreditasi.emissiveMaterials
    },
    siswa: {
      id: "siswa",
      rootGroup: siswa.rootGroup,
      turntableGroup: siswa.turntableGroup,
      floatPhase: 1.25,
      baseScale: 0.96,
      emissiveMaterials: siswa.emissiveMaterials
    },
    personel: {
      id: "personel",
      rootGroup: personel.rootGroup,
      turntableGroup: personel.turntableGroup,
      floatPhase: 2.5,
      baseScale: 0.96,
      emissiveMaterials: personel.emissiveMaterials
    },
    kelulusan: {
      id: "kelulusan",
      rootGroup: kelulusan.rootGroup,
      turntableGroup: kelulusan.turntableGroup,
      floatPhase: 3.75,
      baseScale: 0.98,
      emissiveMaterials: kelulusan.emissiveMaterials
    },
    gratis: {
      id: "gratis",
      rootGroup: gratis.rootGroup,
      turntableGroup: gratis.turntableGroup,
      floatPhase: 5.0,
      baseScale: 0.95,
      emissiveMaterials: gratis.emissiveMaterials
    }
  };
}

/**
 * Pure kinematic solver for a 3D statistics card & its 3D sculpture.
 * Combines:
 * - Viewport entry stagger reveal (revealProgress 0..1)
 * - Gentle continuous floating sine wave
 * - Slow continuous 3D rotation + hover spin boost
 * - Mouse parallax & hover card elevation + surface light highlight coordinates
 */
export function computeStatCardKinematics(params: {
  elapsedSec: number;
  floatPhase: number;
  baseScale: number;
  state: StatCardHoverState;
  globalParallaxX: number; // -1..1
  globalParallaxY: number; // -1..1
  reducedMotion?: boolean;
}): StatCardKinematicResult {
  const {
    elapsedSec,
    floatPhase,
    baseScale,
    state,
    globalParallaxX,
    globalParallaxY,
    reducedMotion = false
  } = params;

  const hover = THREE.MathUtils.clamp(state.hoverProgress, 0, 1);
  const reveal = THREE.MathUtils.clamp(state.revealProgress, 0, 1);
  const px = THREE.MathUtils.clamp(state.pointerNormX, -1, 1);
  const py = THREE.MathUtils.clamp(state.pointerNormY, -1, 1);
  const gx = THREE.MathUtils.clamp(globalParallaxX, -1, 1);
  const gy = THREE.MathUtils.clamp(globalParallaxY, -1, 1);

  // Smooth cubic-out reveal curve
  const revealEase = 1 - Math.pow(1 - reveal, 3);

  if (reducedMotion) {
    return {
      positionY: 0,
      rotationX: 0,
      rotationY: 0,
      rotationZ: 0,
      scale: Number((baseScale * (0.85 + 0.15 * revealEase) * (1 + hover * 0.06)).toFixed(4)),
      cardElevatePx: Number((-hover * 6).toFixed(2)),
      cardTiltXDeg: 0,
      cardTiltYDeg: 0,
      lightXPercent: 50,
      lightYPercent: 50
    };
  }

  // Gentle floating vertical wave + hover lift + reveal rise
  const floatWave = Math.sin(elapsedSec * 1.65 + floatPhase) * 0.085;
  const hoverLift = hover * 0.11;
  const revealOffset = (1 - revealEase) * -0.45;
  const positionY = Number((floatWave + hoverLift + revealOffset).toFixed(4));

  // Smooth continuous 3D rotation (oscillating +-22 deg so front details always face viewer) + hover tilt
  const baseSpinY = Math.sin(elapsedSec * 1.15 + floatPhase) * 0.36;
  const hoverSpinBoost = hover * (0.28 + px * 0.48);
  const globalYaw = gx * 0.16;

  const rotationY = Number((baseSpinY + hoverSpinBoost + globalYaw).toFixed(4));
  const rotationX = Number(
    (Math.cos(elapsedSec * 1.1 + floatPhase) * 0.06 + hover * (-py * 0.28) + gy * -0.1).toFixed(4)
  );
  const rotationZ = Number((Math.sin(elapsedSec * 0.9 + floatPhase) * 0.035 + hover * (-px * 0.08)).toFixed(4));

  const scale = Number(
    (baseScale * (0.72 + 0.28 * revealEase) * (1 + hover * 0.12)).toFixed(4)
  );

  // Floating 3D Glass Card DOM transform & moving specular light highlight
  const cardElevatePx = Number((-hover * 8.5 - (1 - revealEase) * -18).toFixed(2));
  const cardTiltXDeg = Number((hover * (-py * 5.5) + (1 - hover) * (-gy * 1.4)).toFixed(3));
  const cardTiltYDeg = Number((hover * (px * 6.5) + (1 - hover) * (gx * 1.8)).toFixed(3));

  const activeX = hover > 0.05 ? px : gx * 0.5;
  const activeY = hover > 0.05 ? py : gy * 0.5;
  const lightXPercent = Math.round(THREE.MathUtils.clamp(((activeX + 1) / 2) * 100, 6, 94));
  const lightYPercent = Math.round(THREE.MathUtils.clamp(((activeY + 1) / 2) * 100, 6, 94));

  return {
    positionY,
    rotationX,
    rotationY,
    rotationZ,
    scale,
    cardElevatePx,
    cardTiltXDeg,
    cardTiltYDeg,
    lightXPercent,
    lightYPercent
  };
}
