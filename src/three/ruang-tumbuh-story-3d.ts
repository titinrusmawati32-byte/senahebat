import * as THREE from "three";

export interface ManifestoStorySceneSpec {
  index: number;
  id: string;
  stepNumber: string;
  phaseBadge: string;
  text: string;
  phrases: string[];
  caption: string;
  focusLabel: string;
}

export const MANIFESTO_STORY_SCENES: readonly ManifestoStorySceneSpec[] = [
  {
    index: 0,
    id: "potensi-anak",
    stepNumber: "01",
    phaseBadge: "SCENE 01 — POTENSI ALAMI",
    text: "Anak-anak jarang kekurangan potensi.",
    phrases: ["Anak-anak jarang", "kekurangan potensi."],
    caption: "Lingkungan arsitektur asli SDN Sumberejo 04 beratap datar dan halaman hijau tempat siswa mulai bertumbuh.",
    focusLabel: "Kampus Asli SDN Sumberejo 04"
  },
  {
    index: 1,
    id: "ruang-tumbuh",
    stepNumber: "02",
    phaseBadge: "SCENE 02 — RUANG TUMBUH",
    text: "Mereka membutuhkan ruang tumbuh yang tepat.",
    phrases: ["Mereka membutuhkan", "ruang tumbuh yang tepat."],
    caption: "Bibit pohon di taman halaman sekolah tumbuh subur dikelilingi aktivitas gotong royong siswa.",
    focusLabel: "Gotong Royong & Pohon Tumbuh"
  },
  {
    index: 2,
    id: "literasi-akademik",
    stepNumber: "03",
    phaseBadge: "SCENE 03 — LITERASI AKADEMIK",
    text: "SDN Sumberejo 04 menyelaraskan literasi akademik.",
    phrases: ["SDN Sumberejo 04", "menyelaraskan literasi akademik."],
    caption: "Simbol resmi logo emas sekolah dengan globe dan buku terbuka menyinari budaya literasi akademik.",
    focusLabel: "Literasi & Logo Globe-Buku"
  },
  {
    index: 3,
    id: "adab-pagi",
    stepNumber: "04",
    phaseBadge: "SCENE 04 — ADAB PAGI",
    text: "Pembiasaan adab pagi.",
    phrases: ["Pembiasaan", "adab pagi."],
    caption: "Sinar matahari pagi keemasan menyinari gedung sekolah, tiang bendera Merah Putih, dan bangunan sisi kanan.",
    focusLabel: "Cahaya Pagi & Adab"
  },
  {
    index: 4,
    id: "keteladanan-pendidik",
    stepNumber: "05",
    phaseBadge: "SCENE 05 — EKOSISTEM RAMAH ANAK",
    text: "Keteladanan pendidik dalam satu ekosistem sekolah ramah anak.",
    phrases: [
      "Keteladanan pendidik",
      "dalam satu ekosistem",
      "sekolah ramah anak."
    ],
    caption: "Ibu guru mendampingi siswa-siswi berseragam merah-abu dan berjilbab cokelat dalam pembelajaran luar kelas.",
    focusLabel: "Keteladanan Guru & Siswa"
  },
  {
    index: 5,
    id: "berkembang-optimal",
    stepNumber: "06",
    phaseBadge: "SCENE 06 — TUMBUH OPTIMAL",
    text: "Sehingga setiap murid berkembang optimal sesuai bakatnya.",
    phrases: [
      "Sehingga setiap murid",
      "berkembang optimal",
      "sesuai bakatnya."
    ],
    caption: "Keseluruhan ekosistem arsitektur SDN Sumberejo 04, taman hijau, pendidik, dan murid berpadu harmonis.",
    focusLabel: "Harmoni Ekosistem Sekolah"
  }
] as const;

export interface ManifestoSceneVisualState {
  index: number;
  id: string;
  isActive: boolean;
  opacity: number;
  translateY: number;
  scale: number;
  phraseOpacities: number[];
  phraseTranslateYs: number[];
}

export interface ManifestoStoryComputedState {
  progress: number;
  activeSceneIndex: number;
  sceneLocalProgress: number;
  progressPercent: number;
  scenes: ManifestoSceneVisualState[];
  cameraPosition: [number, number, number];
  cameraTarget: [number, number, number];
  weights: {
    landscapeScale: number;
    studentScale: number;
    treeGrowth: number;
    gardenBloom: number;
    bookReveal: number;
    pageTurnWave: number;
    particleAlpha: number;
    sunElevation: number;
    warmLightBlend: number;
    teacherAndPeersScale: number;
    fullHarmony: number;
  };
}

function clamp01(val: number): number {
  if (!Number.isFinite(val)) return 0;
  return Math.max(0, Math.min(1, val));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge1 <= edge0) return x >= edge1 ? 1 : 0;
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

const SCENE_CAMERA_KEYFRAMES: ReadonlyArray<{
  pos: [number, number, number];
  target: [number, number, number];
}> = [
  // Scene 1: Architectural view of real flat-roofed SDN Sumberejo 04 & courtyard
  { pos: [0.18, 1.38, 4.65], target: [0.12, 0.58, -0.25] },
  // Scene 2: Focus on central garden planter bed & growing sapling tree
  { pos: [-0.42, 1.28, 4.15], target: [-0.08, 0.45, 0.35] },
  // Scene 3: Focus on 3D Open Book & Official Gold Globe-Book Emblem
  { pos: [0.68, 1.32, 4.05], target: [0.35, 0.52, 0.28] },
  // Scene 4: Morning sun rising over the flat-roofed main building & Merah-Putih flagpole
  { pos: [-0.15, 1.24, 4.55], target: [0.15, 0.72, -0.45] },
  // Scene 5: Close-up on Teacher & Students in Red-Grey uniform + Brown Hijab doing Gotong Royong
  { pos: [0.08, 1.26, 3.95], target: [0.02, 0.48, 0.38] },
  // Scene 6: Grand cinematic architectural panorama of SDN Sumberejo 04 & right wing
  { pos: [0.0, 1.48, 4.85], target: [0.08, 0.56, -0.15] }
];

/**
 * Pure scroll-driven storytelling state solver for "MENGAPA SDN SUMBEREJO 04" ("RUANG TUMBUH ANAK").
 * Maps normalized scroll progress [0..1] into sequential text reveals and 3D architectural transformations.
 */
export function computeManifestoStoryState(rawProgress: number): ManifestoStoryComputedState {
  const progress = clamp01(rawProgress);
  const sceneCount = MANIFESTO_STORY_SCENES.length;
  const scaled = progress * sceneCount;
  const activeSceneIndex = Math.min(sceneCount - 1, Math.floor(scaled));
  const sceneLocalProgress = clamp01(scaled - activeSceneIndex);

  const scenes: ManifestoSceneVisualState[] = MANIFESTO_STORY_SCENES.map((spec, idx) => {
    const isActive = idx === activeSceneIndex;
    let opacity = 0;
    let translateY = 26;
    let scale = 0.98;

    if (isActive) {
      const enterT = idx === 0 ? 1 : smoothstep(0.0, 0.2, sceneLocalProgress);
      const exitT = idx === sceneCount - 1 ? 1 : 1 - smoothstep(0.82, 0.98, sceneLocalProgress);
      opacity = clamp01(enterT * exitT);
      const enterOffset = (1 - enterT) * 24;
      const exitOffset = (1 - exitT) * -18;
      translateY = Number((enterOffset + exitOffset).toFixed(2));
      scale = Number(lerp(0.985, 1, opacity).toFixed(4));
    } else if (idx === activeSceneIndex - 1 && sceneLocalProgress < 0.16) {
      const tail = 1 - smoothstep(0.0, 0.16, sceneLocalProgress);
      opacity = Number((tail * 0.25).toFixed(3));
      translateY = Number(lerp(-14, -24, 1 - tail).toFixed(2));
      scale = 0.985;
    } else if (idx > activeSceneIndex) {
      opacity = 0;
      translateY = 26;
      scale = 0.98;
    } else {
      opacity = 0;
      translateY = -22;
      scale = 0.985;
    }

    const phraseCount = spec.phrases.length;
    const phraseOpacities: number[] = [];
    const phraseTranslateYs: number[] = [];

    for (let p = 0; p < phraseCount; p++) {
      if (!isActive) {
        phraseOpacities.push(opacity);
        phraseTranslateYs.push(opacity > 0 ? translateY : 18);
      } else {
        const staggerStart = p * 0.08;
        const staggerEnd = staggerStart + 0.24;
        const phraseEnter = idx === 0 ? 1 : smoothstep(staggerStart, staggerEnd, sceneLocalProgress);
        const exitFactor = idx === sceneCount - 1 ? 1 : 1 - smoothstep(0.82, 0.99, sceneLocalProgress);
        const pOpacity = clamp01(phraseEnter * exitFactor);
        const pY = (1 - phraseEnter) * 18 + (1 - exitFactor) * -14;
        phraseOpacities.push(Number(pOpacity.toFixed(3)));
        phraseTranslateYs.push(Number(pY.toFixed(2)));
      }
    }

    return {
      index: idx,
      id: spec.id,
      isActive,
      opacity: Number(opacity.toFixed(3)),
      translateY,
      scale,
      phraseOpacities,
      phraseTranslateYs
    };
  });

  const floatSegment = progress * (sceneCount - 1);
  const camIdxA = Math.min(sceneCount - 1, Math.floor(floatSegment));
  const camIdxB = Math.min(sceneCount - 1, camIdxA + 1);
  const camBlend = smoothstep(0, 1, floatSegment - camIdxA);

  const keyA = SCENE_CAMERA_KEYFRAMES[camIdxA];
  const keyB = SCENE_CAMERA_KEYFRAMES[camIdxB];

  const scene1ZoomBoost = activeSceneIndex === 0 ? smoothstep(0, 1, sceneLocalProgress) * 0.22 : 0;

  const cameraPosition: [number, number, number] = [
    Number(lerp(keyA.pos[0], keyB.pos[0], camBlend).toFixed(3)),
    Number(lerp(keyA.pos[1], keyB.pos[1], camBlend).toFixed(3)),
    Number((lerp(keyA.pos[2], keyB.pos[2], camBlend) - scene1ZoomBoost).toFixed(3))
  ];

  const cameraTarget: [number, number, number] = [
    Number(lerp(keyA.target[0], keyB.target[0], camBlend).toFixed(3)),
    Number(lerp(keyA.target[1], keyB.target[1], camBlend).toFixed(3)),
    Number(lerp(keyA.target[2], keyB.target[2], camBlend).toFixed(3))
  ];

  // 3D Ecosystem Progressive Weights across the 6 Scenes:
  const landscapeScale = clamp01(0.85 + smoothstep(0.0, 0.14, progress) * 0.15);
  const studentScale = clamp01(0.55 + smoothstep(0.0, 0.15, progress) * 0.45);

  const treeEarlyGrowth = smoothstep(0.12, 0.34, progress) * 0.62;
  const treeFinalBloom = smoothstep(0.78, 0.96, progress) * 0.24;
  const treeGrowth = Number(clamp01(0.22 + treeEarlyGrowth + treeFinalBloom).toFixed(3));
  const gardenBloom = Number(clamp01(0.25 + smoothstep(0.13, 0.35, progress) * 0.55 + smoothstep(0.8, 0.96, progress) * 0.2).toFixed(3));

  const bookReveal = Number(clamp01(smoothstep(0.28, 0.45, progress)).toFixed(3));
  const pageTurnWave = Number(clamp01(smoothstep(0.32, 0.52, progress)).toFixed(3));
  const particleAlpha = Number(clamp01(0.22 + smoothstep(0.28, 0.48, progress) * 0.78).toFixed(3));

  const sunElevation = Number(clamp01(smoothstep(0.46, 0.66, progress)).toFixed(3));
  const warmLightBlend = Number(clamp01(smoothstep(0.46, 0.68, progress)).toFixed(3));

  const teacherAndPeersScale = Number(clamp01(smoothstep(0.62, 0.8, progress)).toFixed(3));
  const fullHarmony = Number(clamp01(smoothstep(0.8, 0.97, progress)).toFixed(3));

  const progressCurve = clamp01(progress / 0.92);
  const progressPercent = Math.round(lerp(18, 100, progressCurve));

  return {
    progress: Number(progress.toFixed(4)),
    activeSceneIndex,
    sceneLocalProgress: Number(sceneLocalProgress.toFixed(4)),
    progressPercent,
    scenes,
    cameraPosition,
    cameraTarget,
    weights: {
      landscapeScale: Number(landscapeScale.toFixed(3)),
      studentScale: Number(studentScale.toFixed(3)),
      treeGrowth,
      gardenBloom,
      bookReveal,
      pageTurnWave,
      particleAlpha,
      sunElevation,
      warmLightBlend,
      teacherAndPeersScale,
      fullHarmony
    }
  };
}

export interface RuangTumbuhDioramaHandles {
  root: THREE.Group;
  islandGroup: THREE.Group;
  schoolBuildingGroup: THREE.Group;
  rightWingBuildingGroup: THREE.Group;
  flagpoleGroup: THREE.Group;
  flagClothMesh: THREE.Mesh;
  primaryStudentGroup: THREE.Group;
  teacherAndPeersGroup: THREE.Group;
  treeGroup: THREE.Group;
  treeCanopyGroup: THREE.Group;
  treeBlossomsGroup: THREE.Group;
  gardenGroup: THREE.Group;
  bookSanctuaryGroup: THREE.Group;
  bookLeftWing: THREE.Group;
  bookRightWing: THREE.Group;
  bookTurningLeaf: THREE.Mesh;
  schoolLogoEmblemGroup: THREE.Group;
  sunGroup: THREE.Group;
  sunHaloRing: THREE.Mesh;
  sunOuterCorona: THREE.Mesh;
  harmonyRing: THREE.Mesh;
  particles: THREE.Points;
  particlesMaterial: THREE.PointsMaterial;
  dispose: () => void;
}

export interface CreateRuangTumbuhDioramaOptions {
  isMobile?: boolean;
  nightMode?: boolean;
}

function createExtrudedBookPageShape(width: number, thickness: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(width * 0.32, 0.045, width * 0.68, 0.035, width, 0);
  shape.lineTo(width, -thickness);
  shape.bezierCurveTo(width * 0.68, -thickness + 0.03, width * 0.32, -thickness + 0.04, 0, -thickness);
  shape.closePath();

  return new THREE.ExtrudeGeometry(shape, {
    depth: 0.42,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.007,
    bevelThickness: 0.007
  });
}

/**
 * Builds natural, non-cartoon 3D human characters based on FOTO 2:
 * - Students in SDN Sumberejo 04 Red torso + Grey sleeves + Grey trousers activity uniform
 * - Female students wearing Brown Hijab (Jilbab cokelat)
 * - Teacher in warm Khaki/Beige ASN uniform & Cream Hijab holding a guidance book/tablet
 * - Natural generic faces (no facial features copying real student identities)
 */
function createRealisticSchoolCharacter(options: {
  role: "teacher-female" | "student-hijab" | "student-boy";
  posture: "standing" | "kneeling-planting" | "walking";
  materialsBucket: THREE.Material[];
  geometriesBucket: THREE.BufferGeometry[];
}): THREE.Group {
  const { role, posture, materialsBucket, geometriesBucket } = options;
  const group = new THREE.Group();

  const isTeacher = role === "teacher-female";
  const hasHijab = role === "teacher-female" || role === "student-hijab";

  // Skin material (natural warm Indonesian skin tone, generic featureless face)
  const skinMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6b88a,
    roughness: 0.52,
    metalness: 0.02,
    clearcoat: 0.08
  });

  // Torso & Sleeve materials matching FOTO 2:
  // Students: Red body (#dc2626) + Grey sleeves (#9ca3af) + Grey pants (#94a3b8)
  // Teacher: Warm Khaki/Beige tunic (#c6a477) + matching skirt/trousers (#b08d5b)
  const torsoMat = new THREE.MeshPhysicalMaterial({
    color: isTeacher ? 0xc8a97e : 0xdc2626,
    roughness: 0.48,
    metalness: 0.03
  });
  const sleeveMat = new THREE.MeshPhysicalMaterial({
    color: isTeacher ? 0xc8a97e : 0x9ca3af,
    roughness: 0.5,
    metalness: 0.03
  });
  const pantsMat = new THREE.MeshPhysicalMaterial({
    color: isTeacher ? 0xad8b5c : 0x94a3b8,
    roughness: 0.52,
    metalness: 0.03
  });

  // Hijab / Hair material:
  // Female student hijab: Brown (#5c3a21) per FOTO 2 ("Jilbab cokelat")
  // Teacher hijab: Warm cream-gold (#e6d5b8)
  // Boy hair: Deep charcoal-black (#1e293b)
  const headCoverMat = new THREE.MeshPhysicalMaterial({
    color: role === "student-hijab" ? 0x5c3a21 : isTeacher ? 0xe6d5b8 : 0x1e293b,
    roughness: 0.46,
    metalness: 0.02
  });

  const shoeMat = new THREE.MeshPhysicalMaterial({
    color: 0x1e293b,
    roughness: 0.4,
    metalness: 0.1
  });

  materialsBucket.push(skinMat, torsoMat, sleeveMat, pantsMat, headCoverMat, shoeMat);

  const scale = isTeacher ? 1.05 : 0.78;
  const bodyRoot = new THREE.Group();

  // Legs
  const legGeom = new THREE.CylinderGeometry(0.038, 0.032, 0.28, 14);
  const shoeGeom = new THREE.BoxGeometry(0.05, 0.03, 0.09);
  const torsoGeom = new THREE.CylinderGeometry(0.078, 0.068, 0.28, 18);
  const headGeom = new THREE.SphereGeometry(0.072, 20, 18);
  const armGeom = new THREE.CylinderGeometry(0.026, 0.022, 0.22, 12);
  const handGeom = new THREE.SphereGeometry(0.022, 10, 10);

  geometriesBucket.push(legGeom, shoeGeom, torsoGeom, headGeom, armGeom, handGeom);

  const leftLeg = new THREE.Mesh(legGeom, pantsMat);
  const rightLeg = new THREE.Mesh(legGeom, pantsMat);

  if (posture === "kneeling-planting") {
    leftLeg.position.set(-0.042, 0.09, 0.04);
    leftLeg.rotation.x = Math.PI * 0.36;
    rightLeg.position.set(0.042, 0.08, -0.04);
    rightLeg.rotation.x = Math.PI * 0.42;
  } else {
    leftLeg.position.set(-0.042, 0.14, 0);
    rightLeg.position.set(0.042, 0.14, 0);
    if (posture === "walking") {
      leftLeg.rotation.x = 0.22;
      rightLeg.rotation.x = -0.22;
    }
  }
  bodyRoot.add(leftLeg, rightLeg);

  const leftShoe = new THREE.Mesh(shoeGeom, shoeMat);
  leftShoe.position.set(-0.042, 0.015, posture === "kneeling-planting" ? -0.06 : 0.015);
  const rightShoe = new THREE.Mesh(shoeGeom, shoeMat);
  rightShoe.position.set(0.042, 0.015, posture === "kneeling-planting" ? -0.1 : 0.015);
  bodyRoot.add(leftShoe, rightShoe);

  // Upper body pivot (allows natural leaning forward during gotong royong planting)
  const upperPivot = new THREE.Group();
  upperPivot.position.y = posture === "kneeling-planting" ? 0.18 : 0.27;
  if (posture === "kneeling-planting") {
    upperPivot.rotation.x = 0.38;
  } else if (isTeacher) {
    upperPivot.rotation.x = 0.08;
  }

  const torsoMesh = new THREE.Mesh(torsoGeom, torsoMat);
  torsoMesh.position.y = 0.14;
  upperPivot.add(torsoMesh);

  // Head
  const headMesh = new THREE.Mesh(headGeom, skinMat);
  headMesh.position.set(0, 0.35, 0.01);
  upperPivot.add(headMesh);

  // Hijab drape or short boy hair
  if (hasHijab) {
    const hijabHoodGeom = new THREE.SphereGeometry(0.078, 20, 18);
    const hijabDrapeGeom = new THREE.ConeGeometry(0.095, 0.19, 18);
    geometriesBucket.push(hijabHoodGeom, hijabDrapeGeom);

    const hijabHood = new THREE.Mesh(hijabHoodGeom, headCoverMat);
    hijabHood.position.set(0, 0.355, -0.008);
    upperPivot.add(hijabHood);

    const hijabDrape = new THREE.Mesh(hijabDrapeGeom, headCoverMat);
    hijabDrape.position.set(0, 0.27, -0.005);
    upperPivot.add(hijabDrape);
  } else {
    const hairCapGeom = new THREE.SphereGeometry(0.075, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.56);
    geometriesBucket.push(hairCapGeom);
    const hairCap = new THREE.Mesh(hairCapGeom, headCoverMat);
    hairCap.position.set(0, 0.358, 0.005);
    hairCap.rotation.x = -0.15;
    upperPivot.add(hairCap);
  }

  // Arms with grey sleeves for students, khaki sleeves for teacher
  const leftArm = new THREE.Mesh(armGeom, sleeveMat);
  const rightArm = new THREE.Mesh(armGeom, sleeveMat);

  if (posture === "kneeling-planting") {
    leftArm.position.set(-0.095, 0.18, 0.075);
    leftArm.rotation.x = -0.78;
    leftArm.rotation.z = -0.18;

    rightArm.position.set(0.095, 0.18, 0.075);
    rightArm.rotation.x = -0.82;
    rightArm.rotation.z = 0.18;
  } else if (isTeacher) {
    leftArm.position.set(-0.098, 0.16, 0.045);
    leftArm.rotation.x = -0.65;
    leftArm.rotation.z = -0.22;

    rightArm.position.set(0.098, 0.16, 0.035);
    rightArm.rotation.x = -0.45;
    rightArm.rotation.z = 0.15;

    // Teacher's green guidance tablet/clipboard from FOTO 2
    const tabletGeom = new THREE.BoxGeometry(0.11, 0.14, 0.014);
    const tabletMat = new THREE.MeshPhysicalMaterial({
      color: 0x0f5338,
      roughness: 0.35,
      metalness: 0.15
    });
    geometriesBucket.push(tabletGeom);
    materialsBucket.push(tabletMat);
    const tabletMesh = new THREE.Mesh(tabletGeom, tabletMat);
    tabletMesh.position.set(-0.06, 0.15, 0.12);
    tabletMesh.rotation.set(0.55, 0.25, -0.15);
    upperPivot.add(tabletMesh);
  } else {
    leftArm.position.set(-0.095, 0.16, 0);
    leftArm.rotation.z = 0.14;
    rightArm.position.set(0.095, 0.16, 0);
    rightArm.rotation.z = -0.14;
  }

  upperPivot.add(leftArm, rightArm);
  bodyRoot.add(upperPivot);

  bodyRoot.scale.setScalar(scale);
  group.add(bodyRoot);
  return group;
}

/**
 * Builds the Realistic 3D Architectural Environment of SD NEGERI SUMBEREJO 04 based on:
 * - FOTO 1: Flat-roofed concrete main building with 5 front columns, raised upper flat-roof attic block & pergola frame,
 *           accurate doors/windows, plus the secondary terracotta-roofed building on the right with red-white bunting.
 * - FOTO 2: Teacher in khaki hijab + students in red-and-grey uniforms & brown hijabs doing gotong royong planting.
 * - FOTO 3: Official Gold School Emblem with Golden Globe and Open Book.
 */
export function createRuangTumbuhDiorama3D(
  options: CreateRuangTumbuhDioramaOptions = {}
): RuangTumbuhDioramaHandles {
  const isMobile = Boolean(options.isMobile);
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const root = new THREE.Group();
  root.name = "SdnSumberejo04RealCampus3D";

  // Realistic Architectural Materials (tuned for rich outdoor daylight contrast)
  const concreteWallMat = new THREE.MeshPhysicalMaterial({
    color: 0xd5ddd6,
    roughness: 0.68,
    metalness: 0.03,
    clearcoat: 0.04
  });
  const concreteColumnMat = new THREE.MeshPhysicalMaterial({
    color: 0x8f9d95,
    roughness: 0.72,
    metalness: 0.08
  });
  const flatRoofSlabMat = new THREE.MeshPhysicalMaterial({
    color: 0x76857d,
    roughness: 0.76,
    metalness: 0.08
  });
  const windowFrameMat = new THREE.MeshPhysicalMaterial({
    color: 0x1e293b,
    roughness: 0.35,
    metalness: 0.32
  });
  const windowGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    emissive: new THREE.Color(0x0ea5e9),
    emissiveIntensity: 0.12,
    roughness: 0.12,
    metalness: 0.25,
    clearcoat: 0.9,
    reflectivity: 0.95
  });
  const lawnGrassMat = new THREE.MeshPhysicalMaterial({
    color: 0x226336,
    roughness: 0.68,
    metalness: 0.02
  });
  const courtyardPavingMat = new THREE.MeshPhysicalMaterial({
    color: 0xbec4be,
    roughness: 0.74,
    metalness: 0.03
  });
  const soilEarthMat = new THREE.MeshPhysicalMaterial({
    color: 0x4e3520,
    roughness: 0.86,
    metalness: 0.01
  });
  const terracottaTileMat = new THREE.MeshPhysicalMaterial({
    color: 0xb94624,
    roughness: 0.52,
    metalness: 0.06
  });
  const emeraldFoliageMat = new THREE.MeshPhysicalMaterial({
    color: 0x15803d,
    roughness: 0.46,
    metalness: 0.03,
    clearcoat: 0.15
  });
  const sunlitFoliageMat = new THREE.MeshPhysicalMaterial({
    color: 0x22c55e,
    roughness: 0.42,
    metalness: 0.02
  });
  const warmGoldMat = new THREE.MeshPhysicalMaterial({
    color: 0xeab308,
    emissive: new THREE.Color(0x854d0e),
    emissiveIntensity: 0.24,
    roughness: 0.22,
    metalness: 0.82,
    clearcoat: 0.65
  });
  const flagRedMat = new THREE.MeshPhysicalMaterial({
    color: 0xdc2626,
    roughness: 0.38,
    metalness: 0.04
  });
  const pureWhiteMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    roughness: 0.3,
    metalness: 0.04
  });

  materials.push(
    concreteWallMat,
    concreteColumnMat,
    flatRoofSlabMat,
    windowFrameMat,
    windowGlassMat,
    lawnGrassMat,
    courtyardPavingMat,
    soilEarthMat,
    terracottaTileMat,
    emeraldFoliageMat,
    sunlitFoliageMat,
    warmGoldMat,
    flagRedMat,
    pureWhiteMat
  );

  // ============================================================================
  // 1. CAMPUS COURTYARD GROUND & PAVED WALKWAYS (islandGroup)
  // ============================================================================
  const islandGroup = new THREE.Group();
  islandGroup.name = "RealSchoolGrounds";

  const groundSlabGeom = new THREE.BoxGeometry(5.6, 0.16, 4.2);
  const pavedYardGeom = new THREE.BoxGeometry(4.4, 0.04, 2.2);
  const curvedCurbGeom = new THREE.CylinderGeometry(1.65, 1.72, 0.08, 48);
  geometries.push(groundSlabGeom, pavedYardGeom, curvedCurbGeom);

  const groundSlab = new THREE.Mesh(groundSlabGeom, lawnGrassMat);
  groundSlab.position.set(0, -0.08, -0.2);
  islandGroup.add(groundSlab);

  const pavedYard = new THREE.Mesh(pavedYardGeom, courtyardPavingMat);
  pavedYard.position.set(0.15, 0.01, -0.15);
  islandGroup.add(pavedYard);

  const foregroundLawn = new THREE.Mesh(curvedCurbGeom, lawnGrassMat);
  foregroundLawn.position.set(0, -0.01, 0.62);
  islandGroup.add(foregroundLawn);

  root.add(islandGroup);

  // ============================================================================
  // 2. FOTO 1 — REAL SDN SUMBEREJO 04 FLAT-ROOFED MAIN BUILDING (schoolBuildingGroup)
  // ============================================================================
  const schoolBuildingGroup = new THREE.Group();
  schoolBuildingGroup.name = "RealSdnSumberejo04MainBuilding";
  schoolBuildingGroup.position.set(-0.05, 0.02, -0.95);

  // Stepped concrete foundation & veranda floor
  const foundationGeom = new THREE.BoxGeometry(3.35, 0.12, 1.25);
  const entryStepsGeom = new THREE.BoxGeometry(0.95, 0.07, 0.28);
  // Main classroom volume (recessed behind front veranda columns)
  const mainWallGeom = new THREE.BoxGeometry(3.15, 0.92, 0.88);
  // Flat concrete porch roof slab overhanging the front veranda
  const flatVerandaRoofGeom = new THREE.BoxGeometry(3.48, 0.09, 1.38);
  const roofFasciaBeamGeom = new THREE.BoxGeometry(3.42, 0.08, 0.08);
  // Raised upper flat-roofed clerestory block in the center-right (exact match to FOTO 1)
  const upperAtticBlockGeom = new THREE.BoxGeometry(1.18, 0.42, 0.78);
  const upperFlatRoofCapGeom = new THREE.BoxGeometry(1.28, 0.06, 0.88);
  const upperLouverVentGeom = new THREE.BoxGeometry(0.42, 0.09, 0.03);
  // Open pergola/trellis roof frame on the left of the upper block (exact match to FOTO 1)
  const pergolaBeamGeom = new THREE.BoxGeometry(0.68, 0.03, 0.56);
  // 5 Front Veranda Square Concrete Columns ("Kolom bagian depan")
  const frontColumnGeom = new THREE.BoxGeometry(0.085, 0.94, 0.085);
  const columnPlinthGeom = new THREE.BoxGeometry(0.13, 0.14, 0.13);

  geometries.push(
    foundationGeom,
    entryStepsGeom,
    mainWallGeom,
    flatVerandaRoofGeom,
    roofFasciaBeamGeom,
    upperAtticBlockGeom,
    upperFlatRoofCapGeom,
    upperLouverVentGeom,
    pergolaBeamGeom,
    frontColumnGeom,
    columnPlinthGeom
  );

  const foundationMesh = new THREE.Mesh(foundationGeom, concreteColumnMat);
  foundationMesh.position.y = 0.06;
  schoolBuildingGroup.add(foundationMesh);

  const entryStepsMesh = new THREE.Mesh(entryStepsGeom, courtyardPavingMat);
  entryStepsMesh.position.set(-0.22, 0.035, 0.68);
  schoolBuildingGroup.add(entryStepsMesh);

  const mainWallMesh = new THREE.Mesh(mainWallGeom, concreteWallMat);
  mainWallMesh.position.set(0, 0.58, -0.08);
  schoolBuildingGroup.add(mainWallMesh);

  // Flat concrete canopy slab + front structural beam
  const flatVerandaRoof = new THREE.Mesh(flatVerandaRoofGeom, flatRoofSlabMat);
  flatVerandaRoof.position.set(0, 1.06, 0.04);
  schoolBuildingGroup.add(flatVerandaRoof);

  const frontBeam = new THREE.Mesh(roofFasciaBeamGeom, concreteColumnMat);
  frontBeam.position.set(0, 0.98, 0.56);
  schoolBuildingGroup.add(frontBeam);

  // Raised Upper Flat-Roofed Block (Center-Right of Main Building per FOTO 1)
  const upperBlock = new THREE.Mesh(upperAtticBlockGeom, concreteWallMat);
  upperBlock.position.set(0.18, 1.28, -0.05);
  schoolBuildingGroup.add(upperBlock);

  const upperRoofCap = new THREE.Mesh(upperFlatRoofCapGeom, flatRoofSlabMat);
  upperRoofCap.position.set(0.18, 1.51, -0.05);
  schoolBuildingGroup.add(upperRoofCap);

  const louverLeft = new THREE.Mesh(upperLouverVentGeom, windowFrameMat);
  louverLeft.position.set(-0.08, 1.38, 0.345);
  const louverRight = new THREE.Mesh(upperLouverVentGeom, windowFrameMat);
  louverRight.position.set(0.44, 1.38, 0.345);
  schoolBuildingGroup.add(louverLeft, louverRight);

  // Open Pergola Frame to the left of the upper block (seen in FOTO 1)
  const pergolaFrame = new THREE.Mesh(pergolaBeamGeom, concreteColumnMat);
  pergolaFrame.position.set(-0.74, 1.26, -0.05);
  pergolaFrame.rotation.z = 0.08;
  schoolBuildingGroup.add(pergolaFrame);

  // 5 Front Structural Concrete Columns along the veranda
  const columnXCoords = [-1.48, -0.74, 0.0, 0.74, 1.48];
  columnXCoords.forEach((cx) => {
    const col = new THREE.Mesh(frontColumnGeom, concreteColumnMat);
    col.position.set(cx, 0.56, 0.56);
    const plinth = new THREE.Mesh(columnPlinthGeom, concreteColumnMat);
    plinth.position.set(cx, 0.14, 0.56);
    schoolBuildingGroup.add(col, plinth);
  });

  // Accurate Windows & Doors across the 4 facade bays (FOTO 1)
  const windowOuterGeom = new THREE.BoxGeometry(0.46, 0.44, 0.04);
  const windowPaneGeom = new THREE.BoxGeometry(0.19, 0.34, 0.05);
  const doorOuterGeom = new THREE.BoxGeometry(0.42, 0.68, 0.04);
  geometries.push(windowOuterGeom, windowPaneGeom, doorOuterGeom);

  const windowBayX = [-1.12, -0.38, 0.38];
  windowBayX.forEach((wx) => {
    const frame = new THREE.Mesh(windowOuterGeom, windowFrameMat);
    frame.position.set(wx, 0.58, 0.36);
    const paneL = new THREE.Mesh(windowPaneGeom, windowGlassMat);
    paneL.position.set(wx - 0.1, 0.58, 0.365);
    const paneR = new THREE.Mesh(windowPaneGeom, windowGlassMat);
    paneR.position.set(wx + 0.1, 0.58, 0.365);
    schoolBuildingGroup.add(frame, paneL, paneR);
  });

  // Right bay double entrance door + transom window
  const mainDoor = new THREE.Mesh(doorOuterGeom, windowFrameMat);
  mainDoor.position.set(1.08, 0.46, 0.36);
  schoolBuildingGroup.add(mainDoor);

  // Tall trimmed green cypress/ficus tree beside the right bay (exact match to FOTO 1)
  const tallCypressGroup = new THREE.Group();
  tallCypressGroup.position.set(1.28, 0.12, 0.68);
  const cypressTrunkGeom = new THREE.CylinderGeometry(0.04, 0.055, 0.45, 10);
  const cypressCrownGeom = new THREE.ConeGeometry(0.24, 0.88, 16);
  geometries.push(cypressTrunkGeom, cypressCrownGeom);
  const cypressTrunk = new THREE.Mesh(cypressTrunkGeom, soilEarthMat);
  cypressTrunk.position.y = 0.22;
  const cypressCrown = new THREE.Mesh(cypressCrownGeom, emeraldFoliageMat);
  cypressCrown.position.y = 0.68;
  tallCypressGroup.add(cypressTrunk, cypressCrown);
  schoolBuildingGroup.add(tallCypressGroup);

  islandGroup.add(schoolBuildingGroup);

  // ============================================================================
  // 3. FOTO 1 — SECONDARY RIGHT-HAND BUILDING WITH RED-WHITE BUNTING (rightWingBuildingGroup)
  // ============================================================================
  const rightWingBuildingGroup = new THREE.Group();
  rightWingBuildingGroup.name = "SecondaryRightWingBuilding";
  rightWingBuildingGroup.position.set(2.05, 0.02, -0.15);
  rightWingBuildingGroup.rotation.y = -0.46;

  const wingWallGeom = new THREE.BoxGeometry(1.55, 0.78, 0.82);
  const wingRoofGeom = new THREE.ConeGeometry(1.12, 0.48, 4);
  const buntingDropGeom = new THREE.CylinderGeometry(0.08, 0.08, 0.03, 12, 1, false, 0, Math.PI);
  geometries.push(wingWallGeom, wingRoofGeom, buntingDropGeom);

  const wingWall = new THREE.Mesh(wingWallGeom, concreteWallMat);
  wingWall.position.y = 0.42;
  rightWingBuildingGroup.add(wingWall);

  const wingRoof = new THREE.Mesh(wingRoofGeom, terracottaTileMat);
  wingRoof.position.y = 1.04;
  wingRoof.rotation.y = Math.PI / 4;
  wingRoof.scale.set(1.45, 1, 0.85);
  rightWingBuildingGroup.add(wingRoof);

  // Red-and-White celebratory scalloped bunting (umbul-umbul) along the eaves (FOTO 1)
  for (let b = -3; b <= 3; b++) {
    const buntRed = new THREE.Mesh(buntingDropGeom, flagRedMat);
    buntRed.position.set(b * 0.2, 0.78, 0.46);
    buntRed.rotation.x = Math.PI / 2;
    const buntWhite = new THREE.Mesh(buntingDropGeom, pureWhiteMat);
    buntWhite.position.set(b * 0.2, 0.74, 0.465);
    buntWhite.rotation.x = Math.PI / 2;
    rightWingBuildingGroup.add(buntRed, buntWhite);
  }

  islandGroup.add(rightWingBuildingGroup);

  // ============================================================================
  // 4. MERAH-PUTIH FLAGPOLE IN COURTYARD (flagpoleGroup)
  // ============================================================================
  const flagpoleGroup = new THREE.Group();
  flagpoleGroup.name = "MerahPutihFlagpoleGroup";
  flagpoleGroup.position.set(0.68, 0.02, -0.22);

  const poleGeom = new THREE.CylinderGeometry(0.018, 0.024, 1.85, 14);
  const flagClothGeom = new THREE.BoxGeometry(0.42, 0.14, 0.015);
  geometries.push(poleGeom, flagClothGeom);

  const poleMesh = new THREE.Mesh(poleGeom, pureWhiteMat);
  poleMesh.position.y = 0.92;
  flagpoleGroup.add(poleMesh);

  const flagClothMesh = new THREE.Mesh(flagClothGeom, flagRedMat);
  flagClothMesh.position.set(0.22, 1.74, 0);
  const flagWhiteHalf = new THREE.Mesh(flagClothGeom, pureWhiteMat);
  flagWhiteHalf.position.set(0, -0.14, 0);
  flagClothMesh.add(flagWhiteHalf);
  flagpoleGroup.add(flagClothMesh);

  islandGroup.add(flagpoleGroup);

  // ============================================================================
  // 5. CENTRAL COURTYARD PLANTER BED & GROWING SAPLING TREE (treeGroup & gardenGroup)
  // ============================================================================
  const treeGroup = new THREE.Group();
  treeGroup.name = "CourtyardGrowingTreeGroup";
  treeGroup.position.set(-0.05, 0.04, 0.42);

  const planterRimGeom = new THREE.TorusGeometry(0.42, 0.055, 14, 36);
  const planterSoilGeom = new THREE.CylinderGeometry(0.4, 0.42, 0.08, 32);
  const saplingStemGeom = new THREE.CylinderGeometry(0.028, 0.048, 0.56, 14);
  const leafClusterGeom = new THREE.DodecahedronGeometry(0.16, 1);
  const blossomGeom = new THREE.OctahedronGeometry(0.045, 1);

  geometries.push(planterRimGeom, planterSoilGeom, saplingStemGeom, leafClusterGeom, blossomGeom);

  const planterRim = new THREE.Mesh(planterRimGeom, concreteColumnMat);
  planterRim.rotation.x = Math.PI / 2;
  planterRim.position.y = 0.04;
  root.add(planterRim);
  planterRim.position.set(-0.05, 0.06, 0.42);

  const planterSoil = new THREE.Mesh(planterSoilGeom, soilEarthMat);
  planterSoil.position.set(-0.05, 0.05, 0.42);
  root.add(planterSoil);

  const saplingStem = new THREE.Mesh(saplingStemGeom, soilEarthMat);
  saplingStem.position.y = 0.28;
  treeGroup.add(saplingStem);

  const treeCanopyGroup = new THREE.Group();
  treeCanopyGroup.position.y = 0.54;
  const leafOffsets: Array<[number, number, number, number, boolean]> = [
    [0, 0.08, 0, 1.15, false],
    [-0.14, -0.02, 0.08, 0.9, true],
    [0.14, 0.0, 0.06, 0.92, false],
    [-0.1, 0.12, -0.1, 0.85, false],
    [0.12, 0.1, -0.08, 0.88, true]
  ];
  leafOffsets.forEach(([lx, ly, lz, ls, sunlit]) => {
    const leaf = new THREE.Mesh(leafClusterGeom, sunlit ? sunlitFoliageMat : emeraldFoliageMat);
    leaf.position.set(lx, ly, lz);
    leaf.scale.setScalar(ls);
    treeCanopyGroup.add(leaf);
  });
  treeGroup.add(treeCanopyGroup);

  const treeBlossomsGroup = new THREE.Group();
  treeBlossomsGroup.position.y = 0.56;
  const blossomPoints: Array<[number, number, number]> = [
    [0, 0.24, 0.08],
    [-0.18, 0.06, 0.14],
    [0.18, 0.08, 0.12],
    [0, 0.16, -0.14]
  ];
  blossomPoints.forEach((bp) => {
    const bMesh = new THREE.Mesh(blossomGeom, warmGoldMat);
    bMesh.position.set(...bp);
    treeBlossomsGroup.add(bMesh);
  });
  treeGroup.add(treeBlossomsGroup);
  root.add(treeGroup);

  // Courtyard botanical shrubs (InstancedMesh)
  const gardenGroup = new THREE.Group();
  gardenGroup.name = "CourtyardBotanicalGarden";
  const shrubCoords: Array<[number, number, number, number]> = [
    [-1.65, 0.12, 0.15, 1.0],
    [-1.35, 0.1, 0.55, 0.85],
    [-0.95, 0.1, -0.25, 0.78],
    [1.15, 0.1, 0.52, 0.88],
    [1.55, 0.12, 0.28, 0.95],
    [-1.85, 0.14, -0.45, 1.1]
  ];
  const shrubGeom = new THREE.SphereGeometry(0.15, 14, 12);
  geometries.push(shrubGeom);
  const shrubInstanced = new THREE.InstancedMesh(shrubGeom, emeraldFoliageMat, shrubCoords.length);
  const dummy = new THREE.Object3D();
  shrubCoords.forEach(([x, y, z, s], idx) => {
    dummy.position.set(x, y, z);
    dummy.scale.set(s * 1.15, s * 0.85, s);
    dummy.updateMatrix();
    shrubInstanced.setMatrixAt(idx, dummy.matrix);
  });
  shrubInstanced.instanceMatrix.needsUpdate = true;
  gardenGroup.add(shrubInstanced);
  root.add(gardenGroup);

  // ============================================================================
  // 6. FOTO 2 — REALISTIC TEACHER & STUDENTS IN RED-GREY UNIFORMS & BROWN HIJABS
  // ============================================================================
  // Primary Student kneeling on the right of the planter bed (Red-Grey Uniform)
  const primaryStudentGroup = createRealisticSchoolCharacter({
    role: "student-boy",
    posture: "kneeling-planting",
    materialsBucket: materials,
    geometriesBucket: geometries
  });
  primaryStudentGroup.name = "StudentBoyGotongRoyong";
  primaryStudentGroup.position.set(0.36, 0.04, 0.48);
  primaryStudentGroup.rotation.y = -1.15;
  root.add(primaryStudentGroup);

  // Teacher in Khaki Hijab + Female Students in Brown Hijab & Red-Grey Uniforms
  const teacherAndPeersGroup = new THREE.Group();
  teacherAndPeersGroup.name = "TeacherAndStudentsGotongRoyong";

  const teacherFigure = createRealisticSchoolCharacter({
    role: "teacher-female",
    posture: "standing",
    materialsBucket: materials,
    geometriesBucket: geometries
  });
  teacherFigure.position.set(0.22, 0.04, 0.05);
  teacherFigure.rotation.y = -0.25;
  teacherAndPeersGroup.add(teacherFigure);

  const studentGirlLeft = createRealisticSchoolCharacter({
    role: "student-hijab",
    posture: "kneeling-planting",
    materialsBucket: materials,
    geometriesBucket: geometries
  });
  studentGirlLeft.position.set(-0.44, 0.04, 0.46);
  studentGirlLeft.rotation.y = 1.18;
  teacherAndPeersGroup.add(studentGirlLeft);

  const studentGirlCenter = createRealisticSchoolCharacter({
    role: "student-hijab",
    posture: "kneeling-planting",
    materialsBucket: materials,
    geometriesBucket: geometries
  });
  studentGirlCenter.position.set(-0.12, 0.04, 0.14);
  studentGirlCenter.rotation.y = 0.12;
  teacherAndPeersGroup.add(studentGirlCenter);

  // Background students walking toward the classroom veranda (matching FOTO 2)
  const walkingBoy = createRealisticSchoolCharacter({
    role: "student-boy",
    posture: "walking",
    materialsBucket: materials,
    geometriesBucket: geometries
  });
  walkingBoy.position.set(0.88, 0.04, -0.05);
  walkingBoy.rotation.y = Math.PI * 0.92;
  teacherAndPeersGroup.add(walkingBoy);

  const walkingGirl = createRealisticSchoolCharacter({
    role: "student-hijab",
    posture: "walking",
    materialsBucket: materials,
    geometriesBucket: geometries
  });
  walkingGirl.position.set(1.22, 0.04, 0.02);
  walkingGirl.rotation.y = Math.PI * 0.88;
  teacherAndPeersGroup.add(walkingGirl);

  root.add(teacherAndPeersGroup);

  // ============================================================================
  // 7. FOTO 3 — OFFICIAL SCHOOL LOGO EMBLEM (GOLD GLOBE + OPEN BOOK) & LITERACY BOOK
  // ============================================================================
  const bookSanctuaryGroup = new THREE.Group();
  bookSanctuaryGroup.name = "LiteracyBookAndOfficialLogo3D";
  bookSanctuaryGroup.position.set(0.88, 0.34, 0.56);
  bookSanctuaryGroup.rotation.set(0.24, -0.38, 0.04);

  const spineGeom = new THREE.CylinderGeometry(0.032, 0.032, 0.44, 16);
  const coverBoardGeom = new THREE.BoxGeometry(0.34, 0.022, 0.44);
  const pageWingGeom = createExtrudedBookPageShape(0.3, 0.038);
  const turningLeafGeom = new THREE.BoxGeometry(0.28, 0.008, 0.4);
  geometries.push(spineGeom, coverBoardGeom, pageWingGeom, turningLeafGeom);

  const bookSpine = new THREE.Mesh(spineGeom, warmGoldMat);
  bookSpine.rotation.x = Math.PI / 2;
  bookSanctuaryGroup.add(bookSpine);

  const bookLeftWing = new THREE.Group();
  const leftCover = new THREE.Mesh(coverBoardGeom, emeraldFoliageMat);
  leftCover.position.set(-0.17, -0.016, 0);
  const leftPageBlock = new THREE.Mesh(pageWingGeom, pureWhiteMat);
  leftPageBlock.scale.x = -1;
  leftPageBlock.position.set(-0.01, 0.02, -0.21);
  bookLeftWing.add(leftCover, leftPageBlock);
  bookSanctuaryGroup.add(bookLeftWing);

  const bookRightWing = new THREE.Group();
  const rightCover = new THREE.Mesh(coverBoardGeom, emeraldFoliageMat);
  rightCover.position.set(0.17, -0.016, 0);
  const rightPageBlock = new THREE.Mesh(pageWingGeom, pureWhiteMat);
  rightPageBlock.position.set(0.01, 0.02, -0.21);
  bookRightWing.add(rightCover, rightPageBlock);
  bookSanctuaryGroup.add(bookRightWing);

  const bookTurningLeaf = new THREE.Mesh(turningLeafGeom, pureWhiteMat);
  bookTurningLeaf.position.set(0.1, 0.045, 0);
  bookTurningLeaf.rotation.z = 0.32;
  bookSanctuaryGroup.add(bookTurningLeaf);

  // Official Gold School Logo Emblem (Golden Globe + Shield Ring floating above Open Book)
  const schoolLogoEmblemGroup = new THREE.Group();
  schoolLogoEmblemGroup.name = "OfficialSchoolLogoGoldGlobe3D";
  schoolLogoEmblemGroup.position.set(0, 0.28, 0);

  const emblemRingGeom = new THREE.TorusGeometry(0.18, 0.016, 14, 42);
  const globeSphereGeom = new THREE.SphereGeometry(0.11, 20, 18);
  const globeMeridianGeom = new THREE.TorusGeometry(0.115, 0.007, 10, 32);
  geometries.push(emblemRingGeom, globeSphereGeom, globeMeridianGeom);

  const emblemRing = new THREE.Mesh(emblemRingGeom, warmGoldMat);
  const globeSphere = new THREE.Mesh(globeSphereGeom, warmGoldMat);
  const meridianA = new THREE.Mesh(globeMeridianGeom, pureWhiteMat);
  const meridianB = new THREE.Mesh(globeMeridianGeom, pureWhiteMat);
  meridianB.rotation.y = Math.PI / 2;
  const equatorRing = new THREE.Mesh(globeMeridianGeom, pureWhiteMat);
  equatorRing.rotation.x = Math.PI / 2;

  schoolLogoEmblemGroup.add(emblemRing, globeSphere, meridianA, meridianB, equatorRing);
  bookSanctuaryGroup.add(schoolLogoEmblemGroup);

  root.add(bookSanctuaryGroup);

  // ============================================================================
  // 8. MORNING SUN & WARM GOLDEN RAYS BEHIND THE SCHOOL (sunGroup)
  // ============================================================================
  const sunGroup = new THREE.Group();
  sunGroup.name = "MorningSunAdab3D";
  sunGroup.position.set(-0.85, 1.45, -1.85);

  const sunCoreMat = new THREE.MeshPhysicalMaterial({
    color: 0xfef08a,
    emissive: new THREE.Color(0xf59e0b),
    emissiveIntensity: 0.95,
    roughness: 0.12,
    metalness: 0.1
  });
  const sunHaloMat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0.42
  });
  const sunOuterMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.24
  });
  materials.push(sunCoreMat, sunHaloMat, sunOuterMat);

  const sunCoreGeom = new THREE.SphereGeometry(0.38, 28, 22);
  const sunHaloGeom = new THREE.TorusGeometry(0.54, 0.018, 14, 56);
  const sunOuterGeom = new THREE.TorusGeometry(0.72, 0.012, 14, 56);
  geometries.push(sunCoreGeom, sunHaloGeom, sunOuterGeom);

  const sunCore = new THREE.Mesh(sunCoreGeom, sunCoreMat);
  const sunHaloRing = new THREE.Mesh(sunHaloGeom, sunHaloMat);
  const sunOuterCorona = new THREE.Mesh(sunOuterGeom, sunOuterMat);
  sunGroup.add(sunCore, sunHaloRing, sunOuterCorona);
  root.add(sunGroup);

  // ============================================================================
  // 9. HARMONY RING & AMBIENT POLLEN / SUNLIGHT PARTICLES
  // ============================================================================
  const harmonyRingGeom = new THREE.TorusGeometry(2.15, 0.012, 12, 64);
  geometries.push(harmonyRingGeom);
  const harmonyRing = new THREE.Mesh(harmonyRingGeom, warmGoldMat);
  harmonyRing.rotation.x = Math.PI / 2.08;
  harmonyRing.position.y = 0.18;
  root.add(harmonyRing);

  const particleCount = isMobile ? 28 : 54;
  const particlePositions = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i++) {
    const angle = (i / particleCount) * Math.PI * 2;
    const radius = 0.6 + ((i * 19) % 100) / 100 * 1.65;
    particlePositions[i * 3] = Math.cos(angle) * radius;
    particlePositions[i * 3 + 1] = 0.18 + ((i * 31) % 100) / 100 * 1.35;
    particlePositions[i * 3 + 2] = Math.sin(angle) * radius;
  }

  const particleGeom = new THREE.BufferGeometry();
  particleGeom.setAttribute("position", new THREE.BufferAttribute(particlePositions, 3));
  geometries.push(particleGeom);

  const particlesMaterial = new THREE.PointsMaterial({
    color: 0xfde047,
    size: isMobile ? 0.048 : 0.058,
    transparent: true,
    opacity: 0.55,
    depthWrite: false
  });
  materials.push(particlesMaterial);

  const particles = new THREE.Points(particleGeom, particlesMaterial);
  root.add(particles);

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    shrubInstanced.dispose();
  };

  return {
    root,
    islandGroup,
    schoolBuildingGroup,
    rightWingBuildingGroup,
    flagpoleGroup,
    flagClothMesh,
    primaryStudentGroup,
    teacherAndPeersGroup,
    treeGroup,
    treeCanopyGroup,
    treeBlossomsGroup,
    gardenGroup,
    bookSanctuaryGroup,
    bookLeftWing,
    bookRightWing,
    bookTurningLeaf,
    schoolLogoEmblemGroup,
    sunGroup,
    sunHaloRing,
    sunOuterCorona,
    harmonyRing,
    particles,
    particlesMaterial,
    dispose
  };
}

/**
 * Animates each major 3D object in the SDN Sumberejo 04 environment independently
 * according to scroll storytelling progress and ambient time.
 */
export function updateRuangTumbuhDiorama3D(
  handles: RuangTumbuhDioramaHandles,
  state: ManifestoStoryComputedState,
  elapsedSeconds: number,
  pointer: { x: number; y: number }
): void {
  const { weights, progress } = state;

  // Subtle architectural camera/scene parallax (never spins like a toy top)
  const targetRotationY = lerp(-0.12, 0.14, progress) + pointer.x * 0.1;
  const targetRotationX = 0.03 + pointer.y * -0.04;
  handles.root.rotation.y += (targetRotationY - handles.root.rotation.y) * 0.1;
  handles.root.rotation.x += (targetRotationX - handles.root.rotation.x) * 0.1;

  // 1. Main Flat-Roofed Building & Right Wing subtle architectural reveal
  handles.islandGroup.scale.setScalar(weights.landscapeScale);
  handles.flagClothMesh.rotation.y = Math.sin(elapsedSeconds * 3.2) * 0.16;
  handles.flagClothMesh.rotation.z = Math.cos(elapsedSeconds * 2.4) * 0.05;

  // 2. Student & Teacher Gotong Royong Characters (Red-Grey Uniform + Brown Hijab)
  const studentScale = Math.max(0.001, weights.studentScale);
  handles.primaryStudentGroup.scale.setScalar(studentScale);
  handles.primaryStudentGroup.rotation.z = Math.sin(elapsedSeconds * 2.0) * 0.025;

  // Teacher & Hijab Students remain visible in the campus scene and emphasize during Scene 5
  const peersBaseScale = lerp(0.88, 1.0, weights.teacherAndPeersScale);
  handles.teacherAndPeersGroup.scale.setScalar(peersBaseScale);
  handles.teacherAndPeersGroup.visible = true;

  // 3. Central Planter Sapling Tree & Courtyard Garden
  const treeScale = Math.max(0.15, weights.treeGrowth);
  handles.treeGroup.scale.set(treeScale, treeScale, treeScale);
  handles.treeCanopyGroup.rotation.y = Math.sin(elapsedSeconds * 0.9) * 0.05;

  const blossomScale = Math.max(0.01, weights.fullHarmony);
  handles.treeBlossomsGroup.scale.setScalar(blossomScale);
  handles.treeBlossomsGroup.visible = weights.fullHarmony > 0.03;

  const gardenScale = Math.max(0.2, weights.gardenBloom);
  handles.gardenGroup.scale.set(1, gardenScale, 1);

  // 4. Open 3D Book of Literacy & Official Gold Globe-Book Emblem (FOTO 3)
  const bookScale = Math.max(0.001, weights.bookReveal);
  handles.bookSanctuaryGroup.scale.setScalar(bookScale);
  handles.bookSanctuaryGroup.visible = weights.bookReveal > 0.01;
  handles.bookSanctuaryGroup.position.y =
    0.3 + weights.bookReveal * 0.06 + Math.sin(elapsedSeconds * 1.8) * 0.02;

  const wingSpread = lerp(0.55, 0.1, weights.bookReveal);
  handles.bookLeftWing.rotation.z = -wingSpread;
  handles.bookRightWing.rotation.z = wingSpread;

  const pageFlutter = Math.sin(elapsedSeconds * 2.2 + progress * 8) * 0.42 * weights.pageTurnWave;
  handles.bookTurningLeaf.rotation.z = 0.15 + pageFlutter;
  handles.schoolLogoEmblemGroup.rotation.y = elapsedSeconds * 0.65;

  // 5. Morning Sun rising behind the flat-roofed school
  handles.sunGroup.position.y = lerp(0.65, 1.68, weights.sunElevation);
  const sunScale = Math.max(0.2, lerp(0.55, 1.05, weights.sunElevation));
  handles.sunGroup.scale.setScalar(sunScale);
  handles.sunHaloRing.rotation.z = elapsedSeconds * 0.35;
  handles.sunOuterCorona.rotation.z = -elapsedSeconds * 0.22;

  // 6. Harmony Ring & Sunlight Motes
  const ringScale = Math.max(0.01, lerp(0.8, 1.0, weights.fullHarmony));
  handles.harmonyRing.scale.setScalar(ringScale);
  handles.harmonyRing.visible = weights.fullHarmony > 0.05;
  handles.harmonyRing.rotation.z = elapsedSeconds * 0.22;

  handles.particles.rotation.y = elapsedSeconds * 0.15 + progress * 1.1;
  handles.particlesMaterial.opacity = 0.2 + weights.particleAlpha * 0.55;
}
