import * as THREE from "three";
import { FontLoader, Font } from "three/examples/jsm/loaders/FontLoader.js";
import { TextGeometry } from "three/examples/jsm/geometries/TextGeometry.js";

export interface AccreditationMedalBuildOptions {
  includePedestal?: boolean;
  particleCount?: number;
  scale?: number;
}

export interface AccreditationMedal3DBundle {
  rootGroup: THREE.Group;
  medalAssembly: THREE.Group;
  pedestalGroup: THREE.Group;
  letterAMesh: THREE.Group;
  stars: THREE.Mesh[];
  starMaterials: THREE.MeshPhysicalMaterial[];
  laurelGroup: THREE.Group;
  ribbonGroup: THREE.Group;
  goldMaterials: THREE.MeshPhysicalMaterial[];
  emeraldMaterials: THREE.MeshPhysicalMaterial[];
  emissiveMaterials: THREE.MeshStandardMaterial[];
  particles: THREE.Points;
  particlePositions: Float32Array;
  particleBaseY: Float32Array;
  particlePhases: Float32Array;
}

/**
 * Self-contained Three.js vector typeface definition for letters needed by
 * "A" and "TERAKREDITASI A" so TextGeometry works synchronously with 0 network requests.
 */
const EMBEDDED_ACCREDITATION_FONT_JSON = {
  glyphs: {
    A: {
      ha: 760,
      x_min: 20,
      x_max: 740,
      o: "m 380 720 l 720 0 l 565 0 l 492 165 l 268 165 l 195 0 l 40 0 l 380 720 z m 380 505 l 312 295 l 448 295 l 380 505 z"
    },
    T: {
      ha: 660,
      x_min: 20,
      x_max: 640,
      o: "m 30 700 l 630 700 l 630 570 l 405 570 l 405 0 l 255 0 l 255 570 l 30 570 l 30 700 z"
    },
    E: {
      ha: 640,
      x_min: 40,
      x_max: 600,
      o: "m 60 700 l 580 700 l 580 575 l 205 575 l 205 415 l 530 415 l 530 295 l 205 295 l 205 125 l 590 125 l 590 0 l 60 0 l 60 700 z"
    },
    R: {
      ha: 680,
      x_min: 40,
      x_max: 640,
      o: "m 60 700 l 410 700 l 545 660 l 610 550 l 610 445 l 540 345 l 445 305 l 625 0 l 460 0 l 300 285 l 205 285 l 205 0 l 60 0 l 60 700 z m 205 575 l 205 405 l 385 405 l 455 445 l 455 535 l 385 575 l 205 575 z"
    },
    K: {
      ha: 680,
      x_min: 40,
      x_max: 650,
      o: "m 60 700 l 205 700 l 205 410 l 465 700 l 635 700 l 355 390 l 645 0 l 470 0 l 255 295 l 205 240 l 205 0 l 60 0 l 60 700 z"
    },
    D: {
      ha: 700,
      x_min: 40,
      x_max: 660,
      o: "m 60 700 l 375 700 l 545 640 l 640 495 l 640 205 l 545 60 l 375 0 l 60 0 l 60 700 z m 205 570 l 205 130 l 355 130 l 465 190 l 495 350 l 465 510 l 355 570 l 205 570 z"
    },
    I: {
      ha: 340,
      x_min: 40,
      x_max: 300,
      o: "m 95 700 l 245 700 l 245 0 l 95 0 l 95 700 z"
    },
    S: {
      ha: 640,
      x_min: 30,
      x_max: 610,
      o: "m 60 165 l 195 165 l 245 105 l 395 105 l 455 165 l 455 235 l 365 280 l 165 335 l 65 430 l 65 565 l 165 670 l 325 705 l 495 670 l 585 555 l 445 555 l 395 600 l 255 600 l 200 545 l 200 485 l 295 440 l 485 385 l 595 285 l 595 135 l 490 25 l 325 -10 l 145 25 l 60 165 z"
    },
    " ": {
      ha: 320,
      x_min: 0,
      x_max: 320,
      o: ""
    }
  },
  familyName: "ArgonAccreditationGold",
  ascender: 750,
  descender: -150,
  underlinePosition: -100,
  underlineThickness: 50,
  boundingBox: {
    yMin: -150,
    xMin: 0,
    yMax: 750,
    xMax: 760
  },
  resolution: 1000,
  original_font_information: {
    format: 0,
    copyright: "SDN Sumberejo 04 Custom 3D Vector Font",
    fontFamily: "ArgonAccreditationGold",
    fontSubfamily: "Bold",
    uniqueID: "ArgonAccreditationGold-Bold",
    fullName: "ArgonAccreditationGold Bold",
    version: "1.0",
    postScriptName: "ArgonAccreditationGold-Bold"
  }
};

let cachedAccreditationFont: Font | null = null;

export function getAccreditationThreeFont(): Font {
  if (!cachedAccreditationFont) {
    const loader = new FontLoader();
    cachedAccreditationFont = loader.parse(EMBEDDED_ACCREDITATION_FONT_JSON as any);
  }
  return cachedAccreditationFont;
}

/**
 * Creates a 5-pointed star THREE.Shape with customizable outer and inner radii.
 */
function createFivePointStarShape(outerRadius: number, innerRadius: number): THREE.Shape {
  const shape = new THREE.Shape();
  const points = 5;
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerRadius : innerRadius;
    const angle = (i * Math.PI) / points + Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) {
      shape.moveTo(x, y);
    } else {
      shape.lineTo(x, y);
    }
  }
  shape.closePath();
  return shape;
}

/**
 * Creates a scalloped 32-lobe royal gold sunburst medal outer silhouette.
 */
function createScallopedMedalRimShape(baseRadius: number, lobeHeight: number, lobes = 32): THREE.Shape {
  const shape = new THREE.Shape();
  const totalSteps = lobes * 6;
  for (let i = 0; i <= totalSteps; i++) {
    const t = (i / totalSteps) * Math.PI * 2;
    const wave = Math.cos(t * lobes) * 0.5 + 0.5;
    const r = baseRadius + wave * lobeHeight;
    const x = Math.cos(t) * r;
    const y = Math.sin(t) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

/**
 * Creates a sculpted 2D leaf silhouette for both ExtrudeGeometry and ShapeGeometry accents.
 */
function createLaurelLeafShape(width = 0.085, length = 0.24): THREE.Shape {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(width, length * 0.35, width * 0.65, length * 0.72);
  shape.quadraticCurveTo(width * 0.2, length * 0.94, 0, length);
  shape.quadraticCurveTo(-width * 0.2, length * 0.94, -width * 0.65, length * 0.72);
  shape.quadraticCurveTo(-width, length * 0.35, 0, 0);
  shape.closePath();
  return shape;
}

/**
 * Creates a curved ribbon banner cross-section shape for ExtrudeGeometry.
 */
function createCurvedRibbonArcShape(innerR: number, outerR: number, startAngle: number, endAngle: number, segments = 36): THREE.Shape {
  const shape = new THREE.Shape();
  for (let i = 0; i <= segments; i++) {
    const a = startAngle + ((endAngle - startAngle) * i) / segments;
    const x = Math.cos(a) * outerR;
    const y = Math.sin(a) * outerR;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  for (let i = segments; i >= 0; i--) {
    const a = startAngle + ((endAngle - startAngle) * i) / segments;
    const x = Math.cos(a) * innerR;
    const y = Math.sin(a) * innerR;
    shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

/**
 * Computes sequential star illumination intensity (0..1) for each of the 5 gold stars.
 * Ensures stars light up one by one in a regal wave and then pulse in unison.
 */
export function computeSequentialStarGlow(elapsedSeconds: number, starIndex: number): number {
  const cycleDuration = 4.5;
  const localTime = ((elapsedSeconds % cycleDuration) + cycleDuration) % cycleDuration;
  const starTrigger = starIndex * 0.42;

  if (localTime < starTrigger) {
    return 0.18;
  }
  const delta = localTime - starTrigger;
  if (delta < 0.75) {
    // Smooth rise to peak brilliance
    const p = delta / 0.75;
    return 0.18 + Math.sin(p * Math.PI * 0.5) * 0.82;
  }
  if (localTime < 3.4) {
    // Hold warm golden glow while remaining stars ignite
    return 0.78 + Math.sin((elapsedSeconds * 3.2) + starIndex) * 0.22;
  }
  // Gentle settle before next sequential wave
  const fadeProgress = Math.min(1, (localTime - 3.4) / 1.1);
  return 0.78 - fadeProgress * 0.58;
}

/**
 * Generates a soft golden particle glow sprite texture.
 */
function createGoldSparkleTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
    grad.addColorStop(0, "rgba(255, 255, 255, 1)");
    grad.addColorStop(0.28, "rgba(255, 224, 102, 0.95)");
    grad.addColorStop(0.65, "rgba(245, 158, 11, 0.4)");
    grad.addColorStop(1, "rgba(255, 215, 0, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds the complete, real 3D Interactive "AKREDITASI A" Medal & Multi-Tiered Pedestal.
 * Uses ExtrudeGeometry, CylinderGeometry, ShapeGeometry, BufferGeometry, TextGeometry, and MeshPhysicalMaterial.
 */
export function createAccreditationAMedalModel(
  options: AccreditationMedalBuildOptions = {}
): AccreditationMedal3DBundle {
  const includePedestal = options.includePedestal ?? true;
  const particleCount = options.particleCount ?? 48;
  const scale = options.scale ?? 1.0;

  const rootGroup = new THREE.Group();
  rootGroup.name = "AccreditationAMedalRoot";
  rootGroup.scale.setScalar(scale);

  const medalAssembly = new THREE.Group();
  medalAssembly.name = "MedalAssembly3D";

  const pedestalGroup = new THREE.Group();
  pedestalGroup.name = "PedestalBertingkat3D";

  const letterAMesh = new THREE.Group();
  letterAMesh.name = "HurufATimbul3D";

  const laurelGroup = new THREE.Group();
  laurelGroup.name = "OrnamenLaurel3D";

  const ribbonGroup = new THREE.Group();
  ribbonGroup.name = "PitaTerakreditasiA3D";

  const stars: THREE.Mesh[] = [];
  const starMaterials: THREE.MeshPhysicalMaterial[] = [];
  const goldMaterials: THREE.MeshPhysicalMaterial[] = [];
  const emeraldMaterials: THREE.MeshPhysicalMaterial[] = [];
  const emissiveMaterials: THREE.MeshStandardMaterial[] = [];

  // ============================================================================
  // 1. PREMIUM PBR MATERIALS (MeshPhysicalMaterial)
  // ============================================================================
  const royalGoldMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xffd54f),
    metalness: 0.92,
    roughness: 0.16,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    reflectivity: 1.0,
    envMapIntensity: 1.45,
    emissive: new THREE.Color(0xb45309),
    emissiveIntensity: 0.14
  });

  const brushedGoldMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xeab308),
    metalness: 0.86,
    roughness: 0.28,
    clearcoat: 0.72,
    clearcoatRoughness: 0.18,
    reflectivity: 0.92,
    envMapIntensity: 1.25,
    emissive: new THREE.Color(0x92400e),
    emissiveIntensity: 0.12
  });

  const deepAntiqueGoldMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xc88a1b),
    metalness: 0.88,
    roughness: 0.34,
    clearcoat: 0.55,
    reflectivity: 0.85,
    emissive: new THREE.Color(0x78350f),
    emissiveIntensity: 0.1
  });

  const emeraldEnamelMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0x176b32),
    metalness: 0.22,
    roughness: 0.22,
    clearcoat: 1.0,
    clearcoatRoughness: 0.09,
    reflectivity: 0.9,
    emissive: new THREE.Color(0x064e3b),
    emissiveIntensity: 0.18
  });

  const darkForestMarbleMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0x0d351c),
    metalness: 0.18,
    roughness: 0.26,
    clearcoat: 0.88,
    clearcoatRoughness: 0.14,
    emissive: new THREE.Color(0x052e16),
    emissiveIntensity: 0.12
  });

  goldMaterials.push(royalGoldMat, brushedGoldMat, deepAntiqueGoldMat);
  emeraldMaterials.push(emeraldEnamelMat, darkForestMarbleMat);
  emissiveMaterials.push(
    royalGoldMat,
    brushedGoldMat,
    deepAntiqueGoldMat,
    emeraldEnamelMat,
    darkForestMarbleMat
  );

  // ============================================================================
  // 2. LARGE GOLD MEDAL BODY (ExtrudeGeometry + CylinderGeometry + ShapeGeometry)
  // ============================================================================
  // 2A. Scalloped 32-lobe outer sunburst rim (ExtrudeGeometry)
  const scallopedRimShape = createScallopedMedalRimShape(1.06, 0.085, 32);
  const innerCutout = new THREE.Path();
  innerCutout.absarc(0, 0, 0.88, 0, Math.PI * 2, false);
  scallopedRimShape.holes.push(innerCutout);

  const scallopedRimGeo = new THREE.ExtrudeGeometry(scallopedRimShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.028,
    bevelSegments: 3,
    curveSegments: 48
  });
  scallopedRimGeo.center();
  const scallopedRimMesh = new THREE.Mesh(scallopedRimGeo, brushedGoldMat);
  scallopedRimMesh.name = "MedaliScallopedRim";
  medalAssembly.add(scallopedRimMesh);

  // 2B. Solid Gold Medallion Core Disc (CylinderGeometry)
  const coreGoldCylinderGeo = new THREE.CylinderGeometry(0.95, 0.95, 0.14, 64);
  const coreGoldCylinderMesh = new THREE.Mesh(coreGoldCylinderGeo, royalGoldMat);
  coreGoldCylinderMesh.rotation.x = Math.PI / 2;
  coreGoldCylinderMesh.name = "MedaliGoldCoreDisc";
  medalAssembly.add(coreGoldCylinderMesh);

  // 2C. Raised Beveled Outer Gold Bezel Ring
  const outerBezelShape = new THREE.Shape();
  outerBezelShape.absarc(0, 0, 0.94, 0, Math.PI * 2, false);
  const bezelHole = new THREE.Path();
  bezelHole.absarc(0, 0, 0.79, 0, Math.PI * 2, false);
  outerBezelShape.holes.push(bezelHole);

  const outerBezelGeo = new THREE.ExtrudeGeometry(outerBezelShape, {
    depth: 0.18,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 4,
    curveSegments: 64
  });
  outerBezelGeo.center();
  const outerBezelMesh = new THREE.Mesh(outerBezelGeo, royalGoldMat);
  outerBezelMesh.position.z = 0.02;
  outerBezelMesh.name = "MedaliOuterGoldBezel";
  medalAssembly.add(outerBezelMesh);

  // 2D. Inner Recessed Emerald & Gold Medallion Face (CylinderGeometry)
  const innerFaceGeo = new THREE.CylinderGeometry(0.79, 0.79, 0.16, 64);
  const innerFaceMesh = new THREE.Mesh(innerFaceGeo, deepAntiqueGoldMat);
  innerFaceMesh.rotation.x = Math.PI / 2;
  innerFaceMesh.name = "MedaliInnerGoldFace";
  medalAssembly.add(innerFaceMesh);

  // 2E. Inner Decorative Filigree Ring (ShapeGeometry)
  const filigreeShape = new THREE.Shape();
  filigreeShape.absarc(0, 0, 0.74, 0, Math.PI * 2, false);
  const filigreeHole = new THREE.Path();
  filigreeHole.absarc(0, 0, 0.705, 0, Math.PI * 2, false);
  filigreeShape.holes.push(filigreeHole);

  const filigreeGeo = new THREE.ShapeGeometry(filigreeShape, 48);
  const filigreeFront = new THREE.Mesh(filigreeGeo, royalGoldMat);
  filigreeFront.position.z = 0.092;
  filigreeFront.name = "MedaliFiligreeShape";
  medalAssembly.add(filigreeFront);

  const filigreeBack = new THREE.Mesh(filigreeGeo, royalGoldMat);
  filigreeBack.position.z = -0.092;
  filigreeBack.rotation.y = Math.PI;
  medalAssembly.add(filigreeBack);

  // Back-face embossed star crest so 360° turntable rotation looks rich from the rear too
  const backStarGeo = new THREE.ExtrudeGeometry(createFivePointStarShape(0.36, 0.16), {
    depth: 0.05,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.012,
    bevelSegments: 2
  });
  backStarGeo.center();
  const backStarMesh = new THREE.Mesh(backStarGeo, royalGoldMat);
  backStarMesh.position.set(0, 0, -0.11);
  backStarMesh.rotation.y = Math.PI;
  medalAssembly.add(backStarMesh);

  // 2F. 24 Beaded Gold Studs around the Inner Bezel (CylinderGeometry)
  const studGeo = new THREE.CylinderGeometry(0.018, 0.022, 0.035, 12);
  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * Math.PI * 2;
    const stud = new THREE.Mesh(studGeo, royalGoldMat);
    stud.rotation.x = Math.PI / 2;
    stud.position.set(Math.cos(angle) * 0.865, Math.sin(angle) * 0.865, 0.115);
    medalAssembly.add(stud);
  }

  // ============================================================================
  // 3. EMBOSSED 3D GOLD LETTER "A" (TextGeometry + ExtrudeGeometry Serif Relief)
  // ============================================================================
  const font = getAccreditationThreeFont();
  const letterATextGeo = new TextGeometry("A", {
    font,
    size: 0.68,
    depth: 0.16,
    curveSegments: 16,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.022,
    bevelOffset: 0,
    bevelSegments: 4
  });
  letterATextGeo.computeBoundingBox();
  letterATextGeo.center();

  const letterATextMesh = new THREE.Mesh(letterATextGeo, royalGoldMat);
  letterATextMesh.position.set(0, -0.02, 0.14);
  letterAMesh.add(letterATextMesh);

  // Companion sculpted serif pedestal bars under the two legs of "A" (ExtrudeGeometry)
  const serifBarShape = new THREE.Shape();
  serifBarShape.moveTo(-0.11, -0.028);
  serifBarShape.lineTo(0.11, -0.028);
  serifBarShape.lineTo(0.095, 0.028);
  serifBarShape.lineTo(-0.095, 0.028);
  serifBarShape.closePath();

  const serifBarGeo = new THREE.ExtrudeGeometry(serifBarShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 2
  });
  serifBarGeo.center();

  const leftSerifMesh = new THREE.Mesh(serifBarGeo, royalGoldMat);
  leftSerifMesh.position.set(-0.22, -0.25, 0.135);
  const rightSerifMesh = new THREE.Mesh(serifBarGeo, royalGoldMat);
  rightSerifMesh.position.set(0.22, -0.25, 0.135);
  letterAMesh.add(leftSerifMesh, rightSerifMesh);

  medalAssembly.add(letterAMesh);

  // ============================================================================
  // 4. FIVE 3D GOLD STARS (ExtrudeGeometry + Individual Sequential Glow Materials)
  // ============================================================================
  const starPositions = [
    { x: -0.44, y: 0.36, scale: 0.72, rotZ: 0.18 },
    { x: -0.24, y: 0.50, scale: 0.84, rotZ: 0.09 },
    { x: 0.0, y: 0.56, scale: 1.0, rotZ: 0.0 },
    { x: 0.24, y: 0.50, scale: 0.84, rotZ: -0.09 },
    { x: 0.44, y: 0.36, scale: 0.72, rotZ: -0.18 }
  ];

  const baseStarShape = createFivePointStarShape(0.105, 0.046);
  const baseStarGeo = new THREE.ExtrudeGeometry(baseStarShape, {
    depth: 0.065,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.014,
    bevelSegments: 3
  });
  baseStarGeo.center();

  starPositions.forEach((cfg, idx) => {
    const starMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(0xffe066),
      metalness: 0.94,
      roughness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      reflectivity: 1.0,
      emissive: new THREE.Color(0xffb300),
      emissiveIntensity: 0.35
    });
    starMaterials.push(starMat);
    goldMaterials.push(starMat);
    emissiveMaterials.push(starMat);

    const starMesh = new THREE.Mesh(baseStarGeo, starMat);
    starMesh.name = `BintangEmas_${idx + 1}`;
    starMesh.position.set(cfg.x, cfg.y, 0.138);
    starMesh.rotation.z = cfg.rotZ;
    starMesh.scale.setScalar(cfg.scale);
    stars.push(starMesh);
    medalAssembly.add(starMesh);
  });

  // ============================================================================
  // 5. LAUREL LEAF WREATH ORNAMENT (ExtrudeGeometry + ShapeGeometry + Cylinder Stems)
  // ============================================================================
  const leafShape = createLaurelLeafShape(0.062, 0.19);
  const leafExtrudeGeo = new THREE.ExtrudeGeometry(leafShape, {
    depth: 0.026,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2
  });
  const leafVeinPlaneGeo = new THREE.ShapeGeometry(createLaurelLeafShape(0.018, 0.15));

  const buildLaurelSide = (side: -1 | 1) => {
    const branchGroup = new THREE.Group();
    const leafCountPerSide = 8;
    for (let i = 0; i < leafCountPerSide; i++) {
      const t = i / (leafCountPerSide - 1);
      // Angle sweeps from bottom-center (-Math.PI*0.38) up the side to top (+Math.PI*0.24)
      const arcAngle = -Math.PI * 0.36 + t * (Math.PI * 0.58);
      const radius = 0.61;
      const x = side * Math.cos(arcAngle) * radius;
      const y = Math.sin(arcAngle) * radius - 0.02;

      const pairGroup = new THREE.Group();
      pairGroup.position.set(x, y, 0.118);

      // Outer leaf (ExtrudeGeometry)
      const outerLeaf = new THREE.Mesh(leafExtrudeGeo, royalGoldMat);
      const tangentAngle = arcAngle + Math.PI * 0.5;
      outerLeaf.rotation.z = side === 1 ? tangentAngle - 0.55 : -tangentAngle + 0.55;
      outerLeaf.rotation.y = side * 0.22;
      outerLeaf.scale.setScalar(0.92 - t * 0.18);
      pairGroup.add(outerLeaf);

      // Inner leaf vein highlight (ShapeGeometry)
      const innerVein = new THREE.Mesh(leafVeinPlaneGeo, brushedGoldMat);
      innerVein.position.z = 0.022;
      innerVein.rotation.z = outerLeaf.rotation.z;
      innerVein.scale.setScalar(0.85 - t * 0.15);
      pairGroup.add(innerVein);

      branchGroup.add(pairGroup);
    }
    return branchGroup;
  };

  laurelGroup.add(buildLaurelSide(-1), buildLaurelSide(1));

  // Crossed laurel stem ribbon knot at lower center
  const stemKnotGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.24, 12);
  const stemLeft = new THREE.Mesh(stemKnotGeo, royalGoldMat);
  stemLeft.position.set(-0.06, -0.58, 0.12);
  stemLeft.rotation.z = -0.52;
  const stemRight = new THREE.Mesh(stemKnotGeo, royalGoldMat);
  stemRight.position.set(0.06, -0.58, 0.12);
  stemRight.rotation.z = 0.52;
  laurelGroup.add(stemLeft, stemRight);

  medalAssembly.add(laurelGroup);

  // ============================================================================
  // 6. GREEN RIBBON BANNER WITH 3D "TERAKREDITASI A" TEXT (ExtrudeGeometry + TextGeometry)
  // ============================================================================
  // 6A. Curved Green Enamel Ribbon Body
  const ribbonArcShape = createCurvedRibbonArcShape(0.76, 1.03, -Math.PI * 0.78, -Math.PI * 0.22, 44);
  const ribbonBodyGeo = new THREE.ExtrudeGeometry(ribbonArcShape, {
    depth: 0.11,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.015,
    bevelSegments: 3
  });
  const ribbonBodyMesh = new THREE.Mesh(ribbonBodyGeo, emeraldEnamelMat);
  ribbonBodyMesh.position.set(0, 0.16, 0.14);
  ribbonGroup.add(ribbonBodyMesh);

  // 6B. Gold Metallic Trim Borders along Top & Bottom of the Green Ribbon
  const topTrimShape = createCurvedRibbonArcShape(0.745, 0.772, -Math.PI * 0.785, -Math.PI * 0.215, 44);
  const bottomTrimShape = createCurvedRibbonArcShape(1.018, 1.045, -Math.PI * 0.785, -Math.PI * 0.215, 44);
  const trimExtrudeSettings = {
    depth: 0.125,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.008,
    bevelSegments: 2
  };
  const topTrimMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(topTrimShape, trimExtrudeSettings), royalGoldMat);
  topTrimMesh.position.set(0, 0.16, 0.142);
  const bottomTrimMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(bottomTrimShape, trimExtrudeSettings), royalGoldMat);
  bottomTrimMesh.position.set(0, 0.16, 0.142);
  ribbonGroup.add(topTrimMesh, bottomTrimMesh);

  // 6C. Flowing Left & Right Pleated Ribbon Tails (ExtrudeGeometry)
  const createRibbonTail = (side: -1 | 1) => {
    const tailShape = new THREE.Shape();
    tailShape.moveTo(0, 0);
    tailShape.lineTo(side * 0.34, -0.08);
    tailShape.lineTo(side * 0.26, -0.21);
    tailShape.lineTo(side * 0.36, -0.34);
    tailShape.lineTo(side * 0.04, -0.25);
    tailShape.closePath();

    const tailGeo = new THREE.ExtrudeGeometry(tailShape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.01,
      bevelSegments: 2
    });
    const tailMesh = new THREE.Mesh(tailGeo, emeraldEnamelMat);
    tailMesh.position.set(side * 0.68, -0.36, 0.08);
    tailMesh.rotation.y = side * -0.24;
    return tailMesh;
  };
  ribbonGroup.add(createRibbonTail(-1), createRibbonTail(1));

  // 6D. 3D Extruded "TERAKREDITASI A" Gold Letters along the Curved Ribbon (TextGeometry)
  const bannerLabel = "TERAKREDITASI A";
  const chars = bannerLabel.split("");
  const startCharAngle = -Math.PI * 0.725;
  const endCharAngle = -Math.PI * 0.275;
  const textArcRadius = 0.895;

  chars.forEach((ch, idx) => {
    if (ch === " ") return;
    const progress = idx / (chars.length - 1);
    const angle = startCharAngle + progress * (endCharAngle - startCharAngle);

    const charGeo = new TextGeometry(ch, {
      font,
      size: 0.088,
      depth: 0.032,
      curveSegments: 8,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.004,
      bevelSegments: 2
    });
    charGeo.computeBoundingBox();
    charGeo.center();

    const charMesh = new THREE.Mesh(charGeo, royalGoldMat);
    const cx = Math.cos(angle) * textArcRadius;
    const cy = Math.sin(angle) * textArcRadius + 0.16;
    charMesh.position.set(cx, cy, 0.268);
    // Align character tangent to the bottom arc so it reads naturally left-to-right
    charMesh.rotation.z = angle + Math.PI * 0.5;
    ribbonGroup.add(charMesh);
  });

  medalAssembly.add(ribbonGroup);

  // Position medal assembly slightly elevated when mounted above pedestal
  medalAssembly.position.y = includePedestal ? 0.36 : 0;
  rootGroup.add(medalAssembly);

  // ============================================================================
  // 7. MULTI-TIERED GOLD & EMERALD PEDESTAL (CylinderGeometry + ExtrudeGeometry)
  // ============================================================================
  if (includePedestal) {
    // Cradle Pillar supporting the medallion
    const cradleNeckGeo = new THREE.CylinderGeometry(0.28, 0.38, 0.26, 32);
    const cradleNeckMesh = new THREE.Mesh(cradleNeckGeo, royalGoldMat);
    cradleNeckMesh.position.y = -0.68;
    pedestalGroup.add(cradleNeckMesh);

    // Tier 1: Upper Gold Laurel Collar (CylinderGeometry)
    const tier1Geo = new THREE.CylinderGeometry(0.68, 0.76, 0.15, 48);
    const tier1Mesh = new THREE.Mesh(tier1Geo, royalGoldMat);
    tier1Mesh.position.y = -0.86;
    pedestalGroup.add(tier1Mesh);

    // Tier 2: Deep School Emerald Marble Riser (CylinderGeometry)
    const tier2Geo = new THREE.CylinderGeometry(0.78, 0.84, 0.24, 48);
    const tier2Mesh = new THREE.Mesh(tier2Geo, darkForestMarbleMat);
    tier2Mesh.position.y = -1.04;
    pedestalGroup.add(tier2Mesh);

    // Gold Accent Ring around Tier 2
    const accentRingShape = new THREE.Shape();
    accentRingShape.absarc(0, 0, 0.85, 0, Math.PI * 2, false);
    const accentHole = new THREE.Path();
    accentHole.absarc(0, 0, 0.78, 0, Math.PI * 2, false);
    accentRingShape.holes.push(accentHole);

    const accentRingGeo = new THREE.ExtrudeGeometry(accentRingShape, {
      depth: 0.06,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 3,
      curveSegments: 48
    });
    accentRingGeo.center();
    const accentRingMesh = new THREE.Mesh(accentRingGeo, royalGoldMat);
    accentRingMesh.rotation.x = Math.PI / 2;
    accentRingMesh.position.y = -1.16;
    pedestalGroup.add(accentRingMesh);

    // Tier 3: Wide Brushed Gold Architectural Plinth Base (CylinderGeometry)
    const tier3Geo = new THREE.CylinderGeometry(0.96, 1.06, 0.2, 64);
    const tier3Mesh = new THREE.Mesh(tier3Geo, brushedGoldMat);
    tier3Mesh.position.y = -1.28;
    pedestalGroup.add(tier3Mesh);

    // Tier 4: Bottom Royal Gold Foundation Plate
    const tier4Geo = new THREE.CylinderGeometry(1.12, 1.18, 0.1, 64);
    const tier4Mesh = new THREE.Mesh(tier4Geo, deepAntiqueGoldMat);
    tier4Mesh.position.y = -1.42;
    pedestalGroup.add(tier4Mesh);

    // Front Gold Nameplate Plaque on Pedestal ("SDN SUMBEREJO 04")
    const plaqueShape = createCurvedRibbonArcShape(0.80, 0.86, -Math.PI * 0.68, -Math.PI * 0.32, 24);
    const plaqueGeo = new THREE.ExtrudeGeometry(plaqueShape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.01,
      bevelSegments: 2
    });
    plaqueGeo.center();
    const plaqueMesh = new THREE.Mesh(plaqueGeo, royalGoldMat);
    plaqueMesh.rotation.x = Math.PI / 2;
    plaqueMesh.position.set(0, -1.04, 0.82);
    pedestalGroup.add(plaqueMesh);

    rootGroup.add(pedestalGroup);
  }

  // ============================================================================
  // 8. FLOATING GOLD PARTICLES (BufferGeometry + Points)
  // ============================================================================
  const count = Math.max(12, particleCount);
  const particlePositions = new Float32Array(count * 3);
  const particleBaseY = new Float32Array(count);
  const particlePhases = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + (i % 3) * 0.45;
    const radius = 1.25 + ((i * 0.6180339) % 1) * 0.85;
    const x = Math.cos(angle) * radius;
    const y = (((i * 0.381966) % 1) - 0.5) * 2.8;
    const z = Math.sin(angle) * (radius * 0.65);

    particlePositions[i * 3] = x;
    particlePositions[i * 3 + 1] = y;
    particlePositions[i * 3 + 2] = z;
    particleBaseY[i] = y;
    particlePhases[i] = i * 0.65;
  }

  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute("position", new THREE.BufferAttribute(particlePositions, 3));

  const particleMat = new THREE.PointsMaterial({
    color: 0xffe066,
    map: createGoldSparkleTexture(),
    size: 0.13,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });

  const particles = new THREE.Points(particleGeo, particleMat);
  particles.name = "PartikelEmasAkreditasi";
  rootGroup.add(particles);

  return {
    rootGroup,
    medalAssembly,
    pedestalGroup,
    letterAMesh,
    stars,
    starMaterials,
    laurelGroup,
    ribbonGroup,
    goldMaterials,
    emeraldMaterials,
    emissiveMaterials,
    particles,
    particlePositions,
    particleBaseY,
    particlePhases
  };
}
