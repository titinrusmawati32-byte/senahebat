import * as THREE from "three";
import { createAccreditationAMedalModel } from "./accreditation-medal-3d";

export interface InteractivePropHandle {
  id: string;
  label: string;
  group: THREE.Group;
  basePosition: THREE.Vector3;
  baseRotation: THREE.Euler;
  baseScale: number;
  phaseOffset: number;
  floatAmplitude: number;
  floatSpeed: number;
  hoverAmount: number;
  emissiveMaterials: THREE.MeshStandardMaterial[];
  spinTarget?: THREE.Object3D;
}

export interface LeafInstanceHandle {
  mesh: THREE.Group;
  basePosition: THREE.Vector3;
  baseRotation: THREE.Euler;
  phaseOffset: number;
  swaySpeed: number;
  swayAmount: number;
}

export interface HeroThreeObjectsBundle {
  rootGroup: THREE.Group;
  interactiveProps: InteractivePropHandle[];
  hitMeshes: THREE.Object3D[];
  leaves: LeafInstanceHandle[];
  particles: THREE.Points;
  particleMaterial: THREE.PointsMaterial;
  particlePositions: Float32Array;
  particleBaseY: Float32Array;
  particlePhases: Float32Array;
}

/**
 * Generates a crisp procedural open-book page texture using HTML5 2D Canvas.
 */
function createBookPageCanvasTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    // Warm ivory paper background
    ctx.fillStyle = "#fcfaf2";
    ctx.fillRect(0, 0, 256, 256);

    // Subtle page border & header bar
    ctx.strokeStyle = "#d9c9a3";
    ctx.lineWidth = 3;
    ctx.strokeRect(14, 14, 228, 228);

    // Emerald academic header badge
    ctx.fillStyle = "#176c2d";
    ctx.fillRect(28, 28, 92, 12);
    ctx.fillStyle = "#d99b26";
    ctx.fillRect(128, 28, 42, 12);

    // Simulated typography lines
    ctx.fillStyle = "#475569";
    for (let y = 56; y <= 148; y += 16) {
      const width = y === 136 ? 130 : 196;
      ctx.fillRect(28, y, width, 5);
    }

    // Botanical / geometric diagram box on lower page
    ctx.fillStyle = "#ecfdf5";
    ctx.fillRect(28, 166, 90, 56);
    ctx.strokeStyle = "#10b981";
    ctx.lineWidth = 2;
    ctx.strokeRect(28, 166, 90, 56);

    // Gold star / badge diagram on lower right
    ctx.fillStyle = "#fef3c7";
    ctx.beginPath();
    ctx.arc(176, 194, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#d99b26";
    ctx.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Generates a stylized world globe texture highlighting Nusantara & oceans.
 */
function createGlobeCanvasTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    // Deep cerulean ocean gradient
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, "#0ea5e9");
    grad.addColorStop(0.5, "#0284c7");
    grad.addColorStop(1, "#0369a1");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    // Latitude / longitude subtle grid lines
    ctx.strokeStyle = "rgba(255, 255, 255, 0.18)";
    ctx.lineWidth = 1.5;
    for (let x = 32; x < 512; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 256);
      ctx.stroke();
    }
    for (let y = 32; y < 256; y += 36) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }

    // Stylized emerald continents & archipelago islands
    ctx.fillStyle = "#16a34a";
    const blobs = [
      { x: 95, y: 85, rx: 52, ry: 34 },
      { x: 135, y: 165, rx: 32, ry: 44 },
      { x: 255, y: 78, rx: 64, ry: 36 },
      { x: 260, y: 150, rx: 38, ry: 42 },
      { x: 365, y: 90, rx: 58, ry: 38 },
      // Indonesian Archipelago highlight
      { x: 385, y: 142, rx: 28, ry: 9 },
      { x: 416, y: 148, rx: 18, ry: 12 },
      { x: 442, y: 150, rx: 22, ry: 10 },
      { x: 425, y: 188, rx: 36, ry: 24 }
    ];
    for (const b of blobs) {
      ctx.beginPath();
      ctx.ellipse(b.x, b.y, b.rx, b.ry, 0.15, 0, Math.PI * 2);
      ctx.fill();
    }

    // Golden equator line
    ctx.strokeStyle = "rgba(253, 224, 71, 0.55)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 128);
    ctx.lineTo(512, 128);
    ctx.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Generates a soft circular radial glow sprite for ambient particles.
 */
function createParticleSpriteTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, "rgba(255, 255, 255, 1)");
    grad.addColorStop(0.35, "rgba(254, 243, 199, 0.85)");
    grad.addColorStop(0.7, "rgba(167, 243, 208, 0.3)");
    grad.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/**
 * 1. Composite 8-Part 3D Open Hardcover Book ("Buku Literasi & Karakter")
 *    Varies roughness across leather cover (0.72), ivory pages (0.88), and gold foil (0.28).
 */
export function createEducationalBook3D(): {
  group: THREE.Group;
  emissiveMaterials: THREE.MeshStandardMaterial[];
} {
  const bookGroup = new THREE.Group();
  bookGroup.name = "BukuLiterasi3D";
  const emissiveMaterials: THREE.MeshStandardMaterial[] = [];

  const coverMat = new THREE.MeshStandardMaterial({
    color: 0x14532d, // Deep school emerald leather
    roughness: 0.72,
    metalness: 0.08,
    emissive: new THREE.Color(0x064e3b),
    emissiveIntensity: 0.08
  });

  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    roughness: 0.28,
    metalness: 0.68,
    emissive: new THREE.Color(0xf59e0b),
    emissiveIntensity: 0.15
  });

  const pageBlocksMat = new THREE.MeshStandardMaterial({
    color: 0xfefce8,
    roughness: 0.88,
    metalness: 0.02,
    emissive: new THREE.Color(0xfef08a),
    emissiveIntensity: 0.08
  });

  const pageTopMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: createBookPageCanvasTexture(),
    roughness: 0.82,
    metalness: 0.02,
    emissive: new THREE.Color(0xfef08a),
    emissiveIntensity: 0.06
  });

  emissiveMaterials.push(coverMat, goldTrimMat, pageBlocksMat, pageTopMat);

  // Part 1: Rounded central spine
  const spineGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.96, 16, 1, false, 0, Math.PI);
  const spineMesh = new THREE.Mesh(spineGeo, coverMat);
  spineMesh.rotation.z = Math.PI / 2;
  spineMesh.rotation.y = Math.PI / 2;
  bookGroup.add(spineMesh);

  // Part 2 & 3: Left & Right angled hardcover boards
  const boardGeo = new THREE.BoxGeometry(0.68, 0.045, 0.94);

  const leftWing = new THREE.Group();
  leftWing.rotation.z = 0.22;
  const leftBoard = new THREE.Mesh(boardGeo, coverMat);
  leftBoard.position.set(-0.34, 0, 0);
  leftWing.add(leftBoard);

  // Part 4: Left sculpted page stack
  const pageBlockGeo = new THREE.BoxGeometry(0.62, 0.09, 0.86);
  const leftPages = new THREE.Mesh(pageBlockGeo, [
    pageBlocksMat,
    pageBlocksMat,
    pageTopMat,
    pageBlocksMat,
    pageBlocksMat,
    pageBlocksMat
  ]);
  leftPages.position.set(-0.33, 0.062, 0);
  leftWing.add(leftPages);

  // Part 5: Left gold corner accents
  const cornerGeo = new THREE.BoxGeometry(0.11, 0.052, 0.11);
  const leftCornerTop = new THREE.Mesh(cornerGeo, goldTrimMat);
  leftCornerTop.position.set(-0.635, 0.002, 0.425);
  leftWing.add(leftCornerTop);

  const rightWing = new THREE.Group();
  rightWing.rotation.z = -0.22;
  const rightBoard = new THREE.Mesh(boardGeo, coverMat);
  rightBoard.position.set(0.34, 0, 0);
  rightWing.add(rightBoard);

  // Part 6: Right sculpted page stack
  const rightPages = new THREE.Mesh(pageBlockGeo, [
    pageBlocksMat,
    pageBlocksMat,
    pageTopMat,
    pageBlocksMat,
    pageBlocksMat,
    pageBlocksMat
  ]);
  rightPages.position.set(0.33, 0.062, 0);
  rightWing.add(rightPages);

  // Part 7: Right gold corner accent
  const rightCornerTop = new THREE.Mesh(cornerGeo, goldTrimMat);
  rightCornerTop.position.set(0.635, 0.002, 0.425);
  rightWing.add(rightCornerTop);

  bookGroup.add(leftWing, rightWing);

  // Part 8: Flowing gold silk bookmark ribbon
  const ribbonCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.05, 0.42),
    new THREE.Vector3(0.04, -0.08, 0.56),
    new THREE.Vector3(-0.03, -0.22, 0.65)
  ]);
  const ribbonGeo = new THREE.TubeGeometry(ribbonCurve, 16, 0.022, 8, false);
  const ribbonMesh = new THREE.Mesh(ribbonGeo, goldTrimMat);
  bookGroup.add(ribbonMesh);

  return { group: bookGroup, emissiveMaterials };
}

/**
 * 2. Composite 9-Part 3D Educational Globe ("Globe Wawasan Nusantara & Dunia")
 */
export function createEducationalGlobe3D(): {
  group: THREE.Group;
  sphereMesh: THREE.Mesh;
  emissiveMaterials: THREE.MeshStandardMaterial[];
} {
  const globeGroup = new THREE.Group();
  globeGroup.name = "GlobePendidikan3D";
  const emissiveMaterials: THREE.MeshStandardMaterial[] = [];

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd99b26,
    roughness: 0.28,
    metalness: 0.68,
    emissive: new THREE.Color(0xb45309),
    emissiveIntensity: 0.12
  });

  const darkWoodMat = new THREE.MeshStandardMaterial({
    color: 0x0f3923,
    roughness: 0.66,
    metalness: 0.12,
    emissive: new THREE.Color(0x064e3b),
    emissiveIntensity: 0.08
  });

  const globeSphereMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: createGlobeCanvasTexture(),
    roughness: 0.44,
    metalness: 0.12,
    emissive: new THREE.Color(0x0284c7),
    emissiveIntensity: 0.14
  });

  const orbitMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    roughness: 0.22,
    metalness: 0.45,
    transparent: true,
    opacity: 0.75,
    emissive: new THREE.Color(0x10b981),
    emissiveIntensity: 0.35
  });

  emissiveMaterials.push(brassMat, darkWoodMat, globeSphereMat, orbitMat);

  // Part 1: Stepped pedestal base (Lathe-like stacked cylinders)
  const baseBottom = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.38, 0.07, 24), darkWoodMat);
  baseBottom.position.y = -0.68;
  globeGroup.add(baseBottom);

  const baseCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.06, 20), brassMat);
  baseCollar.position.y = -0.62;
  globeGroup.add(baseCollar);

  // Part 3: Vertical stem post
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.065, 0.26, 16), brassMat);
  stem.position.y = -0.5;
  globeGroup.add(stem);

  // Tilted axial assembly (23.5 deg earth tilt)
  const tiltedAssembly = new THREE.Group();
  tiltedAssembly.rotation.z = 0.38;

  // Part 4: Meridian C-arm arc
  const meridianGeo = new THREE.TorusGeometry(0.49, 0.026, 12, 32, Math.PI * 1.15);
  const meridianMesh = new THREE.Mesh(meridianGeo, brassMat);
  meridianMesh.rotation.z = -Math.PI * 0.57;
  tiltedAssembly.add(meridianMesh);

  // Part 5: Polar axis rod
  const axisRod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.06, 12), brassMat);
  tiltedAssembly.add(axisRod);

  // Part 6: Top finial cap
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 12), brassMat);
  finial.position.y = 0.54;
  tiltedAssembly.add(finial);

  // Part 7: Textured Earth / Nusantara Sphere
  const sphereMesh = new THREE.Mesh(new THREE.SphereGeometry(0.42, 28, 24), globeSphereMat);
  tiltedAssembly.add(sphereMesh);

  // Part 8: Raised equatorial gold ring
  const eqRing = new THREE.Mesh(new THREE.TorusGeometry(0.426, 0.01, 8, 32), brassMat);
  eqRing.rotation.x = Math.PI / 2;
  sphereMesh.add(eqRing);

  // Part 9: Floating knowledge orbit ring with tiny glowing node
  const orbitRing = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.008, 8, 36), orbitMat);
  orbitRing.rotation.x = Math.PI * 0.42;
  orbitRing.rotation.y = 0.25;
  const orbitNode = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 12), brassMat);
  orbitNode.position.set(0.6, 0, 0);
  orbitRing.add(orbitNode);
  tiltedAssembly.add(orbitRing);

  globeGroup.add(tiltedAssembly);

  return { group: globeGroup, sphereMesh, emissiveMaterials };
}

/**
 * 3. Composite 9-Part 3D Pencil & School Ruler Geometry Set ("Pensil & Penggaris Sains")
 */
export function createPencilAndRulerSet3D(): {
  group: THREE.Group;
  emissiveMaterials: THREE.MeshStandardMaterial[];
} {
  const setGroup = new THREE.Group();
  setGroup.name = "PensilSains3D";
  const emissiveMaterials: THREE.MeshStandardMaterial[] = [];

  const bodyPaintMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b, // Classic school golden-yellow lacquer
    roughness: 0.42,
    metalness: 0.12,
    emissive: new THREE.Color(0xd97706),
    emissiveIntensity: 0.1
  });

  const emeraldStripeMat = new THREE.MeshStandardMaterial({
    color: 0x15803d,
    roughness: 0.48,
    metalness: 0.1,
    emissive: new THREE.Color(0x059669),
    emissiveIntensity: 0.1
  });

  const cedarWoodMat = new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    roughness: 0.84,
    metalness: 0.02
  });

  const graphiteMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.32,
    metalness: 0.48
  });

  const ferruleMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.24,
    metalness: 0.78
  });

  const eraserMat = new THREE.MeshStandardMaterial({
    color: 0xfb7185,
    roughness: 0.9,
    metalness: 0.02
  });

  const rulerMat = new THREE.MeshStandardMaterial({
    color: 0xecfdf5,
    roughness: 0.3,
    metalness: 0.15,
    transparent: true,
    opacity: 0.88,
    emissive: new THREE.Color(0x34d399),
    emissiveIntensity: 0.14
  });

  emissiveMaterials.push(bodyPaintMat, emeraldStripeMat, rulerMat);

  const pencil = new THREE.Group();

  // Part 1: Hexagonal lacquer barrel (6 sides)
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.95, 6), bodyPaintMat);
  pencil.add(barrel);

  // Part 2: School emerald collar band
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.077, 0.077, 0.16, 6), emeraldStripeMat);
  collar.position.y = 0.22;
  pencil.add(collar);

  // Part 3: Sharpened cedar wood cone
  const woodCone = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.24, 16), cedarWoodMat);
  woodCone.position.y = -0.595;
  woodCone.rotation.x = Math.PI;
  pencil.add(woodCone);

  // Part 4: Graphite lead point
  const leadPoint = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.095, 16), graphiteMat);
  leadPoint.position.y = -0.685;
  leadPoint.rotation.x = Math.PI;
  pencil.add(leadPoint);

  // Part 5 & 6: Metallic ferrule + crimp rings
  const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.077, 0.077, 0.14, 16), ferruleMat);
  ferrule.position.y = 0.545;
  pencil.add(ferrule);

  const crimpRing = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.008, 8, 20), ferruleMat);
  crimpRing.rotation.x = Math.PI / 2;
  crimpRing.position.y = 0.545;
  pencil.add(crimpRing);

  // Part 7: Rounded eraser cap
  const eraser = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.074, 0.13, 16), eraserMat);
  eraser.position.y = 0.67;
  pencil.add(eraser);

  pencil.rotation.z = -0.46;
  pencil.rotation.x = 0.22;
  setGroup.add(pencil);

  // Part 8 & 9: Companion architectural triangle ruler / set-square with cutout
  const triShape = new THREE.Shape();
  triShape.moveTo(-0.42, -0.35);
  triShape.lineTo(0.45, -0.35);
  triShape.lineTo(-0.42, 0.52);
  triShape.closePath();

  const holePath = new THREE.Path();
  holePath.moveTo(-0.27, -0.2);
  holePath.lineTo(0.12, -0.2);
  holePath.lineTo(-0.27, 0.19);
  holePath.closePath();
  triShape.holes.push(holePath);

  const rulerGeo = new THREE.ExtrudeGeometry(triShape, {
    depth: 0.028,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.008,
    bevelThickness: 0.008
  });
  const rulerMesh = new THREE.Mesh(rulerGeo, rulerMat);
  rulerMesh.position.set(0.12, -0.05, -0.14);
  rulerMesh.rotation.z = 0.18;
  rulerMesh.rotation.y = -0.25;
  setGroup.add(rulerMesh);

  return { group: setGroup, emissiveMaterials };
}

/**
 * 4. Real 3D Accreditation A Medal & Pedestal ("Medali Akreditasi A SD Negeri Sumberejo 04")
 *    Replaces the simple green/yellow star badge in the Hero section with the full 3D Akreditasi A model.
 */
export function createAchievementBadge3D(): {
  group: THREE.Group;
  emissiveMaterials: THREE.MeshStandardMaterial[];
  spinTarget?: THREE.Object3D;
} {
  const built = createAccreditationAMedalModel({
    includePedestal: true,
    particleCount: 18,
    scale: 0.44
  });
  built.rootGroup.name = "MedaliAkreditasiA3D";
  return {
    group: built.rootGroup,
    emissiveMaterials: built.emissiveMaterials,
    spinTarget: built.medalAssembly
  };
}

/**
 * 5. Sculpted 3D Botanical Leaf (Blade + Midrib Vein + Stem) for Natural Courtyard Canopy Sway
 */
function createSingleBotanicalLeaf3D(leafMat: THREE.MeshStandardMaterial, veinMat: THREE.MeshStandardMaterial): THREE.Group {
  const leafGroup = new THREE.Group();

  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, 0);
  bladeShape.quadraticCurveTo(0.16, 0.12, 0.12, 0.34);
  bladeShape.quadraticCurveTo(0.04, 0.48, 0, 0.56);
  bladeShape.quadraticCurveTo(-0.04, 0.48, -0.12, 0.34);
  bladeShape.quadraticCurveTo(-0.16, 0.12, 0, 0);

  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.012,
    bevelEnabled: true,
    bevelSegments: 1,
    steps: 1,
    bevelSize: 0.004,
    bevelThickness: 0.004
  });
  const bladeMesh = new THREE.Mesh(bladeGeo, leafMat);
  leafGroup.add(bladeMesh);

  const veinMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.012, 0.54, 6), veinMat);
  veinMesh.position.set(0, 0.22, 0.008);
  leafGroup.add(veinMesh);

  return leafGroup;
}

/**
 * Builds the complete Hero 3D Scene Object Hierarchy, framed in the left & right
 * peripheral margins so the center headline ("Cerdas di kelas. Santun di masyarakat.")
 * and the bottom SPMB dock remain 100% unobstructed.
 */
export function buildHeroThreeSceneObjects(options: {
  particleCount: number;
  leafCount: number;
  scaleMultiplier: number;
  showSecondaryProps: boolean;
}): HeroThreeObjectsBundle {
  const rootGroup = new THREE.Group();
  const interactiveProps: InteractivePropHandle[] = [];
  const hitMeshes: THREE.Object3D[] = [];
  const leaves: LeafInstanceHandle[] = [];

  const s = options.scaleMultiplier;

  // 1. Globe Pendidikan 3D (Upper-Left Courtyard Frame — 100% visible inside viewport)
  const globeBuilt = createEducationalGlobe3D();
  const globePos = new THREE.Vector3(-2.68, 0.58, 0.55);
  const globeRot = new THREE.Euler(0.14, 0.48, -0.06);
  globeBuilt.group.position.copy(globePos);
  globeBuilt.group.rotation.copy(globeRot);
  globeBuilt.group.scale.setScalar(0.68 * s);
  globeBuilt.group.userData.propId = "globe";
  globeBuilt.group.traverse((c) => {
    c.userData.propId = "globe";
  });
  rootGroup.add(globeBuilt.group);
  hitMeshes.push(globeBuilt.group);
  interactiveProps.push({
    id: "globe",
    label: "Globe Wawasan Nusantara",
    group: globeBuilt.group,
    basePosition: globePos.clone(),
    baseRotation: globeRot.clone(),
    baseScale: 0.68 * s,
    phaseOffset: 0.4,
    floatAmplitude: 0.11,
    floatSpeed: 1.05,
    hoverAmount: 0,
    emissiveMaterials: globeBuilt.emissiveMaterials,
    spinTarget: globeBuilt.sphereMesh
  });

  // 2. Buku 3D Melayang (Lower-Left Courtyard Frame — 100% visible inside viewport)
  const bookBuilt = createEducationalBook3D();
  const bookPos = new THREE.Vector3(-2.52, -0.88, 0.85);
  const bookRot = new THREE.Euler(0.46, 0.42, -0.18);
  bookBuilt.group.position.copy(bookPos);
  bookBuilt.group.rotation.copy(bookRot);
  bookBuilt.group.scale.setScalar(0.72 * s);
  bookBuilt.group.userData.propId = "book";
  bookBuilt.group.traverse((c) => {
    c.userData.propId = "book";
  });
  rootGroup.add(bookBuilt.group);
  hitMeshes.push(bookBuilt.group);
  interactiveProps.push({
    id: "book",
    label: "Buku Literasi & Sains",
    group: bookBuilt.group,
    basePosition: bookPos.clone(),
    baseRotation: bookRot.clone(),
    baseScale: 0.72 * s,
    phaseOffset: 2.1,
    floatAmplitude: 0.12,
    floatSpeed: 1.18,
    hoverAmount: 0,
    emissiveMaterials: bookBuilt.emissiveMaterials
  });

  // 3. Pensil & Perlengkapan Sekolah 3D (Upper-Right Courtyard Frame — 100% visible inside viewport)
  const pencilBuilt = createPencilAndRulerSet3D();
  const pencilPos = new THREE.Vector3(2.68, 0.52, 0.65);
  const pencilRot = new THREE.Euler(0.22, -0.38, 0.16);
  pencilBuilt.group.position.copy(pencilPos);
  pencilBuilt.group.rotation.copy(pencilRot);
  pencilBuilt.group.scale.setScalar(0.7 * s);
  pencilBuilt.group.userData.propId = "pencil";
  pencilBuilt.group.traverse((c) => {
    c.userData.propId = "pencil";
  });
  rootGroup.add(pencilBuilt.group);
  hitMeshes.push(pencilBuilt.group);
  interactiveProps.push({
    id: "pencil",
    label: "Peralatan Sains & Numerasi",
    group: pencilBuilt.group,
    basePosition: pencilPos.clone(),
    baseRotation: pencilRot.clone(),
    baseScale: 0.7 * s,
    phaseOffset: 3.7,
    floatAmplitude: 0.11,
    floatSpeed: 1.12,
    hoverAmount: 0,
    emissiveMaterials: pencilBuilt.emissiveMaterials
  });

  // 4. Medali Akreditasi A 3D (Lower-Right Courtyard Frame on Desktop/Tablet)
  if (options.showSecondaryProps) {
    const badgeBuilt = createAchievementBadge3D();
    const badgePos = new THREE.Vector3(2.58, -0.78, 0.82);
    const badgeRot = new THREE.Euler(0.06, -0.28, 0.03);
    badgeBuilt.group.position.copy(badgePos);
    badgeBuilt.group.rotation.copy(badgeRot);
    badgeBuilt.group.scale.setScalar(0.34 * s);
    badgeBuilt.group.userData.propId = "badge";
    badgeBuilt.group.traverse((c) => {
      c.userData.propId = "badge";
    });
    rootGroup.add(badgeBuilt.group);
    hitMeshes.push(badgeBuilt.group);
    interactiveProps.push({
      id: "badge",
      label: "Medali Akreditasi A",
      group: badgeBuilt.group,
      basePosition: badgePos.clone(),
      baseRotation: badgeRot.clone(),
      baseScale: 0.34 * s,
      phaseOffset: 5.1,
      floatAmplitude: 0.09,
      floatSpeed: 1.22,
      hoverAmount: 0,
      emissiveMaterials: badgeBuilt.emissiveMaterials
    });
  }

  // 5. Natural Swaying Tree Leaves along Left & Right Canopy Edges
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    roughness: 0.58,
    metalness: 0.06,
    side: THREE.DoubleSide
  });
  const veinMat = new THREE.MeshStandardMaterial({
    color: 0x15803d,
    roughness: 0.78,
    metalness: 0.02
  });

  const leafAnchors = [
    { pos: new THREE.Vector3(-3.32, 1.58, 0.35), rot: new THREE.Euler(0.3, 0.4, -0.85), scale: 0.58 },
    { pos: new THREE.Vector3(-3.12, 1.18, 0.55), rot: new THREE.Euler(0.2, 0.2, -1.1), scale: 0.48 },
    { pos: new THREE.Vector3(-3.36, -0.12, 0.45), rot: new THREE.Euler(0.4, 0.3, -0.75), scale: 0.46 },
    { pos: new THREE.Vector3(-3.18, -1.45, 0.65), rot: new THREE.Euler(0.25, 0.5, -0.55), scale: 0.44 },
    { pos: new THREE.Vector3(3.32, 1.56, 0.35), rot: new THREE.Euler(0.3, -0.4, 0.85), scale: 0.58 },
    { pos: new THREE.Vector3(3.12, 1.14, 0.55), rot: new THREE.Euler(0.22, -0.2, 1.08), scale: 0.48 },
    { pos: new THREE.Vector3(3.36, -0.14, 0.45), rot: new THREE.Euler(0.35, -0.3, 0.78), scale: 0.46 },
    { pos: new THREE.Vector3(3.18, -1.42, 0.65), rot: new THREE.Euler(0.25, -0.45, 0.52), scale: 0.44 }
  ];

  const activeLeaves = leafAnchors.slice(0, Math.max(2, options.leafCount));
  activeLeaves.forEach((anchor, idx) => {
    const leafMesh = createSingleBotanicalLeaf3D(leafMat, veinMat);
    leafMesh.position.copy(anchor.pos);
    leafMesh.rotation.copy(anchor.rot);
    leafMesh.scale.setScalar(anchor.scale * s);
    rootGroup.add(leafMesh);
    leaves.push({
      mesh: leafMesh,
      basePosition: anchor.pos.clone(),
      baseRotation: anchor.rot.clone(),
      phaseOffset: idx * 0.95,
      swaySpeed: 1.35 + (idx % 3) * 0.22,
      swayAmount: 0.14 + (idx % 2) * 0.05
    });
  });

  // 6. Ambient Light Motes & Night Atmosphere Particles
  const count = Math.max(12, options.particleCount);
  const particlePositions = new Float32Array(count * 3);
  const particleBaseY = new Float32Array(count);
  const particlePhases = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    // Distribute across the courtyard depth, keeping center headline cleaner
    const side = i % 2 === 0 ? -1 : 1;
    const xSpread = (0.45 + (i * 0.6180339) % 1 * 0.55) * 4.8 * side;
    const ySpread = (((i * 0.381966) % 1) - 0.5) * 4.2;
    const zSpread = (((i * 0.754877) % 1) - 0.5) * 2.2;

    particlePositions[i * 3] = xSpread;
    particlePositions[i * 3 + 1] = ySpread;
    particlePositions[i * 3 + 2] = zSpread;
    particleBaseY[i] = ySpread;
    particlePhases[i] = i * 0.77;
  }

  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute("position", new THREE.BufferAttribute(particlePositions, 3));

  const particleMaterial = new THREE.PointsMaterial({
    color: 0xfff3b0,
    map: createParticleSpriteTexture(),
    size: 0.16,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });

  const particles = new THREE.Points(particleGeo, particleMaterial);
  rootGroup.add(particles);

  return {
    rootGroup,
    interactiveProps,
    hitMeshes,
    leaves,
    particles,
    particleMaterial,
    particlePositions,
    particleBaseY,
    particlePhases
  };
}
