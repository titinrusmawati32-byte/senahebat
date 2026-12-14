import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import {
  getThreePerformanceProfile,
  computeLightingScalarBlend,
  computeFloatingPose,
  computeParallaxOffset,
  disposeSceneResources,
  computeCard3DTilt,
  createLazyGLTFModelLoader,
  MORNING_LIGHTING_STATE,
  NIGHT_LIGHTING_STATE
} from "../three/performance-manager";
import { buildHeroThreeSceneObjects } from "../three/three-objects";
import {
  createCameraController,
  SECTION_CAMERA_POSES
} from "../three/camera-controller";
import {
  createSceneManager,
  SECTION_ATMOSPHERE_PRESETS,
  PUBLIC_SECTION_ORDER
} from "../three/scene-manager";
import {
  createAccreditationAMedalModel,
  computeSequentialStarGlow
} from "../three/accreditation-medal-3d";
import {
  STAT_CARD_IDS,
  createAllSchoolStat3DModels,
  computeStatCardKinematics
} from "../three/school-stats-3d";
import {
  MANIFESTO_STORY_SCENES,
  computeManifestoStoryState,
  createRuangTumbuhDiorama3D,
  updateRuangTumbuhDiorama3D
} from "../three/ruang-tumbuh-story-3d";

test("getThreePerformanceProfile scales quality and disables mouse tracking on mobile", () => {
  const desktopGpu = getThreePerformanceProfile(1440, 2, false, false);
  assert.equal(desktopGpu.tier, "desktop");
  assert.equal(desktopGpu.pixelRatio, 2);
  assert.equal(desktopGpu.enableMouseParallax, true);
  assert.equal(desktopGpu.enableRaycasterHover, true);
  assert.equal(desktopGpu.showSecondaryProps, true);

  const desktopSoftware = getThreePerformanceProfile(1440, 2, false, true);
  assert.equal(desktopSoftware.pixelRatio, 1);

  const tablet = getThreePerformanceProfile(900, 2, false, false);
  assert.equal(tablet.tier, "tablet");
  assert.equal(tablet.enableMouseParallax, true);
  assert.ok(tablet.particleCount < desktopGpu.particleCount);

  const mobile = getThreePerformanceProfile(390, 3, false, false);
  assert.equal(mobile.tier, "mobile");
  assert.equal(mobile.enableMouseParallax, false);
  assert.equal(mobile.enableRaycasterHover, false);
  assert.equal(mobile.showSecondaryProps, false);
  assert.ok(mobile.pixelRatio <= 1.35);

  const reduced = getThreePerformanceProfile(1440, 2, true, false);
  assert.equal(reduced.tier, "reduced");
  assert.equal(reduced.enableMouseParallax, false);
});

test("computeLightingScalarBlend interpolates smoothly between Morning and Night modes", () => {
  const morning = computeLightingScalarBlend(0);
  assert.equal(morning.hemiIntensity, MORNING_LIGHTING_STATE.hemiIntensity);
  assert.equal(morning.emissiveIntensity, MORNING_LIGHTING_STATE.emissiveIntensity);

  const night = computeLightingScalarBlend(1);
  assert.equal(night.hemiIntensity, NIGHT_LIGHTING_STATE.hemiIntensity);
  assert.equal(night.emissiveIntensity, NIGHT_LIGHTING_STATE.emissiveIntensity);
  assert.ok(night.emissiveIntensity > morning.emissiveIntensity);

  const mid = computeLightingScalarBlend(0.5);
  assert.ok(mid.emissiveIntensity > morning.emissiveIntensity);
  assert.ok(mid.emissiveIntensity < night.emissiveIntensity);
});

test("computeFloatingPose and computeParallaxOffset produce bounded smooth kinematics", () => {
  const poseRest = computeFloatingPose(2.5, 0.4, 0.14, 1.15, 0);
  const poseHover = computeFloatingPose(2.5, 0.4, 0.14, 1.15, 1);
  assert.ok(Math.abs(poseRest.offsetY) <= 0.2);
  assert.equal(poseRest.scaleBoost, 1);
  assert.ok(poseHover.scaleBoost > 1.05);

  const parallax = computeParallaxOffset(2.5, -3.0, 0.36, 0.22);
  assert.equal(parallax.targetX, 0.36);
  assert.equal(parallax.targetY, -0.22);
});

test("buildHeroThreeSceneObjects creates composite multi-part 3D props outside center headline zone and disposes cleanly", () => {
  const bundle = buildHeroThreeSceneObjects({
    particleCount: 32,
    leafCount: 6,
    scaleMultiplier: 1.0,
    showSecondaryProps: true
  });

  assert.equal(bundle.interactiveProps.length, 4);
  assert.equal(bundle.leaves.length, 6);
  assert.equal(bundle.particlePhases.length, 32);

  for (const prop of bundle.interactiveProps) {
    // Ensure every 3D object stays in the visible peripheral courtyard margins (2.4 <= |x| <= 3.1)
    // so "Cerdas di kelas. Santun di masyarakat." is unobstructed AND objects are not clipped at screen edges.
    const absX = Math.abs(prop.basePosition.x);
    assert.ok(
      absX >= 2.4 && absX <= 3.1,
      `Prop ${prop.id} at x=${prop.basePosition.x} must sit cleanly in the visible peripheral margin`
    );

    // Ensure composite multi-part procedural hierarchy (not a single primitive)
    let meshCount = 0;
    prop.group.traverse((child) => {
      if ((child as any).isMesh) meshCount++;
    });
    assert.ok(
      meshCount >= 5,
      `Prop ${prop.id} should be a composite multi-part group (found ${meshCount} meshes)`
    );
  }

  // Verify clean resource disposal
  disposeSceneResources(bundle.rootGroup);
});

test("CameraController and SceneManager coordinate section dolly poses and atmosphere presets across all 9 public sections", () => {
  assert.equal(PUBLIC_SECTION_ORDER.length, 9);
  for (const secId of PUBLIC_SECTION_ORDER) {
    assert.ok(SECTION_CAMERA_POSES[secId], `Missing camera pose for ${secId}`);
    assert.ok(SECTION_ATMOSPHERE_PRESETS[secId], `Missing atmosphere preset for ${secId}`);
  }

  const camCtrl = createCameraController("beranda");
  const sceneMgr = createSceneManager("beranda");
  const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 60);

  assert.equal(camCtrl.getActiveSection(), "beranda");
  assert.equal(sceneMgr.getActiveSection(), "beranda");

  // Transition to #profil (dolly-in section)
  sceneMgr.setActiveSection("profil");
  camCtrl.setActiveSection("profil");
  camCtrl.triggerDollyPulse(0.8);

  const state = camCtrl.update(camera, 0.016, { targetX: 0.1, targetY: -0.05 }, 0.5);
  assert.equal(sceneMgr.getActiveAtmosphere().sectionId, "profil");
  assert.ok(state.propSpread >= 1.0);
  assert.ok(state.dollyPulse > 0);
});

test("computeCard3DTilt and createLazyGLTFModelLoader operate cleanly", () => {
  const center = computeCard3DTilt(0, 0, 6);
  assert.equal(Math.abs(center.rotateX), 0);
  assert.equal(Math.abs(center.rotateY), 0);
  assert.equal(center.glareXPercent, 50);
  assert.equal(center.glareYPercent, 50);

  const corner = computeCard3DTilt(1, -1, 6);
  assert.equal(corner.rotateX, 6);
  assert.equal(corner.rotateY, 6);
  assert.equal(corner.glareXPercent, 100);
  assert.equal(corner.glareYPercent, 0);

  const loader = createLazyGLTFModelLoader();
  loader.dispose();
});

test("createAccreditationAMedalModel constructs multi-part 3D geometry with 5 sequential stars, letter A, laurel, green ribbon, and pedestal", () => {
  const bundle = createAccreditationAMedalModel({
    includePedestal: true,
    particleCount: 36,
    scale: 1.0
  });

  // 5 separate 3D gold star meshes
  assert.equal(bundle.stars.length, 5);
  assert.equal(bundle.starMaterials.length, 5);

  // Embossed 3D letter A, laurel wreath, green ribbon, and multi-tiered pedestal each contain multiple 3D meshes
  assert.ok(bundle.letterAMesh.children.length >= 2);
  assert.ok(bundle.laurelGroup.children.length >= 3);
  assert.ok(bundle.ribbonGroup.children.length >= 10); // Ribbon body + trims + tails + extruded 3D text characters
  assert.ok(bundle.pedestalGroup.children.length >= 5);

  // Uses MeshPhysicalMaterial for realistic gold and emerald reflections
  for (const mat of bundle.goldMaterials) {
    assert.ok(mat instanceof THREE.MeshPhysicalMaterial);
    assert.ok(mat.metalness >= 0.85);
    assert.ok(mat.clearcoat >= 0.5);
  }

  // Sequential star glow lights up star 0 before star 4
  const star0Early = computeSequentialStarGlow(0.35, 0);
  const star4Early = computeSequentialStarGlow(0.35, 4);
  assert.ok(star0Early > star4Early, "Star 0 should ignite before Star 4 in the sequential wave");

  const star4Peak = computeSequentialStarGlow(2.3, 4);
  assert.ok(star4Peak > 0.7, "Star 4 should reach full glow once wave reaches it");

  disposeSceneResources(bundle.rootGroup);
});

test("createAllSchoolStat3DModels builds 5 distinct volumetric 3D sculptures and computeStatCardKinematics solves hover & stagger animations", () => {
  const models = createAllSchoolStat3DModels({ detailMultiplier: 1.0 });
  assert.equal(STAT_CARD_IDS.length, 5);

  for (const id of STAT_CARD_IDS) {
    const entry = models[id];
    assert.ok(entry, `Missing 3D stat entry for ${id}`);
    assert.equal(entry.id, id);

    let meshCount = 0;
    entry.rootGroup.traverse((child) => {
      if ((child as any).isMesh) meshCount++;
    });

    assert.ok(
      meshCount >= 5,
      `Stat 3D sculpture ${id} must be a multi-part 3D group (found ${meshCount} meshes)`
    );
    assert.ok(entry.emissiveMaterials.length >= 2);
    disposeSceneResources(entry.rootGroup);
  }

  // Test rest vs hovered kinematic solver
  const restKin = computeStatCardKinematics({
    elapsedSec: 1.5,
    floatPhase: 0,
    baseScale: 1.0,
    state: {
      hoverProgress: 0,
      pointerNormX: 0,
      pointerNormY: 0,
      revealProgress: 1
    },
    globalParallaxX: 0,
    globalParallaxY: 0,
    reducedMotion: false
  });

  const hoverKin = computeStatCardKinematics({
    elapsedSec: 1.5,
    floatPhase: 0,
    baseScale: 1.0,
    state: {
      hoverProgress: 1,
      pointerNormX: 0.6,
      pointerNormY: -0.5,
      revealProgress: 1
    },
    globalParallaxX: 0.2,
    globalParallaxY: -0.1,
    reducedMotion: false
  });

  assert.ok(hoverKin.scale > restKin.scale, "Hovered 3D object should scale up slightly");
  assert.ok(hoverKin.cardElevatePx < restKin.cardElevatePx, "Hovered glass card should elevate upward");
  assert.ok(hoverKin.lightXPercent > 50, "Moving light highlight should track positive pointer X");
  assert.ok(hoverKin.lightYPercent < 50, "Moving light highlight should track negative pointer Y");
});

test("computeManifestoStoryState and createRuangTumbuhDiorama3D orchestrate 6 sequential Ruang Tumbuh Anak scenes", () => {
  assert.equal(MANIFESTO_STORY_SCENES.length, 6);
  assert.equal(MANIFESTO_STORY_SCENES[0].text, "Anak-anak jarang kekurangan potensi.");
  assert.equal(MANIFESTO_STORY_SCENES[1].text, "Mereka membutuhkan ruang tumbuh yang tepat.");
  assert.equal(MANIFESTO_STORY_SCENES[2].text, "SDN Sumberejo 04 menyelaraskan literasi akademik.");
  assert.equal(MANIFESTO_STORY_SCENES[3].text, "Pembiasaan adab pagi.");
  assert.equal(
    MANIFESTO_STORY_SCENES[4].text,
    "Keteladanan pendidik dalam satu ekosistem sekolah ramah anak."
  );
  assert.equal(
    MANIFESTO_STORY_SCENES[5].text,
    "Sehingga setiap murid berkembang optimal sesuai bakatnya."
  );

  // Verify sequential text isolation: at any scene midpoint, only that scene has high opacity
  for (let i = 0; i < 6; i++) {
    const sampleProgress = (i + 0.45) / 6;
    const state = computeManifestoStoryState(sampleProgress);
    assert.equal(state.activeSceneIndex, i);
    assert.equal(state.scenes[i].isActive, true);
    assert.ok(
      state.scenes[i].opacity >= 0.9,
      `Active scene ${i + 1} should have high opacity at midpoint (got ${state.scenes[i].opacity})`
    );

    const simultaneouslyOpaqueCount = state.scenes.filter((s) => s.opacity > 0.5).length;
    assert.equal(
      simultaneouslyOpaqueCount,
      1,
      `Only 1 scene should be prominently visible at progress ${sampleProgress.toFixed(2)}`
    );
  }

  // Verify progressive 3D weights across the 6 narrative stages
  const stateScene1 = computeManifestoStoryState(0.08);
  const stateScene2 = computeManifestoStoryState(0.26);
  const stateScene3 = computeManifestoStoryState(0.42);
  const stateScene4 = computeManifestoStoryState(0.58);
  const stateScene5 = computeManifestoStoryState(0.75);
  const stateScene6 = computeManifestoStoryState(0.98);

  assert.ok(stateScene2.weights.treeGrowth > stateScene1.weights.treeGrowth);
  assert.ok(stateScene3.weights.bookReveal > stateScene2.weights.bookReveal);
  assert.ok(stateScene4.weights.sunElevation > stateScene3.weights.sunElevation);
  assert.ok(stateScene5.weights.teacherAndPeersScale > stateScene4.weights.teacherAndPeersScale);
  assert.ok(stateScene6.weights.treeGrowth >= 0.98);
  assert.ok(stateScene6.weights.fullHarmony >= 0.98);
  assert.equal(stateScene6.progressPercent, 100);

  // Verify 3D diorama construction and update cycle (Real SDN Sumberejo 04 Campus Architecture & Characters)
  const diorama = createRuangTumbuhDiorama3D({ isMobile: false, nightMode: false });
  let meshCount = 0;
  diorama.root.traverse((obj) => {
    if ((obj as any).isMesh) meshCount++;
  });
  assert.ok(meshCount >= 40, `Real SDN Sumberejo 04 3D campus should contain >= 40 3D meshes (got ${meshCount})`);
  assert.ok(diorama.schoolBuildingGroup.children.length >= 15, "Flat-roofed main building with 5 front columns, upper roof block, doors & windows must be present");
  assert.ok(diorama.rightWingBuildingGroup.children.length >= 8, "Secondary right-wing building with red-white bunting must be present");
  assert.ok(diorama.flagpoleGroup.children.length >= 2, "Merah-Putih flagpole must be present");
  assert.ok(diorama.teacherAndPeersGroup.children.length >= 4, "Teacher and gotong-royong students in red-grey uniform & brown hijab must be present");
  assert.ok(diorama.schoolLogoEmblemGroup.children.length >= 4, "Official school logo 3D gold globe emblem must be present");

  updateRuangTumbuhDiorama3D(diorama, stateScene6, 1.2, { x: 0.1, y: -0.1 });
  assert.ok(diorama.treeGroup.scale.y >= 0.95);
  assert.equal(diorama.bookSanctuaryGroup.visible, true);
  assert.equal(diorama.teacherAndPeersGroup.visible, true);

  diorama.dispose();
});

