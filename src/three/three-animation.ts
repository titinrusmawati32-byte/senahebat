import * as THREE from "three";
import {
  ThreePerformanceProfile,
  MORNING_LIGHTING_STATE,
  NIGHT_LIGHTING_STATE,
  computeFloatingPose,
  computeLightingScalarBlend
} from "./three-performance";
import { HeroThreeSceneContext } from "./three-scene";
import { HeroThreeObjectsBundle } from "./three-objects";
import { ThreeInteractionController } from "./three-interaction";
import {
  createCameraController,
  PublicSectionId
} from "./camera-controller";
import { createSceneManager } from "./scene-manager";

export interface ThreeAnimationRunner {
  setNightMode: (isNight: boolean) => void;
  setActiveSection: (sectionId: PublicSectionId) => void;
  triggerMenuTransitionPulse: () => void;
  dispose: () => void;
}

/**
 * Runs the frame-rate-independent Three.js animation loop with:
 * - Intro entrance animation on initial load
 * - CameraController dolly/parallax/zoom per active public section
 * - SceneManager section-aware lighting & wind strength
 * - Floating & rotational kinematics for 3D educational props
 * - Raycaster hover response
 * - Natural wind sway on botanical leaves
 * - Morning <-> Night lighting & particle color morphing
 * - Visibility & viewport intersection pause + software-WebGL frame pacing
 */
export function createThreeAnimationRunner(
  heroContainer: HTMLElement,
  sceneCtx: HeroThreeSceneContext,
  objectsBundle: HeroThreeObjectsBundle,
  interaction: ThreeInteractionController,
  profile: ThreePerformanceProfile,
  initialNightMode: boolean
): ThreeAnimationRunner {
  let lastFrameTimeMs = performance.now();
  let elapsedSeconds = 0;
  let rafId = 0;
  let paceTimerId = 0;
  let isDisposed = false;
  let isTabVisible = typeof document !== "undefined" ? !document.hidden : true;
  let isHeroInViewport = true;

  let targetNightBlend = initialNightMode ? 1 : 0;
  let currentNightBlend = initialNightMode ? 1 : 0;
  let introProgress = 0;

  const cameraController = createCameraController("beranda");
  const sceneManager = createSceneManager("beranda");
  const stopObservingSections = sceneManager.observePublicSections((secId) => {
    cameraController.setActiveSection(secId);
  });

  const cParticleMorning = new THREE.Color(MORNING_LIGHTING_STATE.particleHex);
  const cParticleNight = new THREE.Color(NIGHT_LIGHTING_STATE.particleHex);

  // Pre-warm shaders on hardware GPU
  if (!profile.isSoftwareGl) {
    try {
      sceneCtx.renderer.compile(sceneCtx.scene, sceneCtx.camera);
    } catch {}
  }

  sceneCtx.applyLightingBlend(currentNightBlend);

  const afterDraw = (cb: FrameRequestCallback) => {
    if (profile.isSoftwareGl) {
      paceTimerId = window.setTimeout(() => {
        if (!isDisposed) rafId = requestAnimationFrame(cb);
      }, 16);
    } else {
      rafId = requestAnimationFrame(cb);
    }
  };

  const stepFrame = () => {
    if (isDisposed || !isTabVisible || !isHeroInViewport) {
      return;
    }

    const nowMs = performance.now();
    const dt = Math.min(Math.max(0.001, (nowMs - lastFrameTimeMs) / 1000), 0.05);
    lastFrameTimeMs = nowMs;
    elapsedSeconds += dt;
    const elapsed = elapsedSeconds;
    const dampFast = 1 - Math.exp(-6.5 * dt);
    const dampSmooth = 1 - Math.exp(-3.8 * dt);

    const activeAtmos = sceneManager.getActiveAtmosphere();

    // 1. Intro entrance progression (0 -> 1 over ~1.35s)
    if (introProgress < 1) {
      introProgress = Math.min(1, introProgress + dt * 0.78);
    }
    const introEase = 1 - Math.pow(1 - introProgress, 3);

    // 2. Smooth Day <-> Night lighting & emissive transition
    if (Math.abs(targetNightBlend - currentNightBlend) > 0.001) {
      currentNightBlend += (targetNightBlend - currentNightBlend) * dampSmooth;
    }
    sceneCtx.applyLightingBlend(currentNightBlend, activeAtmos.accentLightHex);

    const scalars = computeLightingScalarBlend(currentNightBlend);
    objectsBundle.particleMaterial.color
      .copy(cParticleMorning)
      .lerp(cParticleNight, currentNightBlend);
    objectsBundle.particleMaterial.opacity = scalars.particleOpacity;

    // 3. Raycaster hover update & CameraController update
    interaction.updateRaycaster(sceneCtx.camera);
    const hoveredId = interaction.getHoveredPropId();
    const parallax = interaction.getParallaxTarget();
    const scrollProg = interaction.getScrollDepthProgress();

    const camState = cameraController.update(
      sceneCtx.camera,
      dt,
      parallax,
      scrollProg
    );

    // 4. Update 3D Educational Props (Book, Globe, Pencil Set, Achievement Badge)
    for (const prop of objectsBundle.interactiveProps) {
      const isHovered = hoveredId === prop.id ? 1 : 0;
      prop.hoverAmount += (isHovered - prop.hoverAmount) * dampFast;

      for (const mat of prop.emissiveMaterials) {
        mat.emissiveIntensity = scalars.emissiveIntensity + prop.hoverAmount * 0.25;
      }

      const pose = computeFloatingPose(
        elapsed,
        prop.phaseOffset,
        prop.floatAmplitude,
        prop.floatSpeed,
        prop.hoverAmount
      );

      // Intro outward-in & upward glide
      const sideSign = prop.basePosition.x < 0 ? -1 : 1;
      const introOffsetX = (1 - introEase) * sideSign * 0.65;
      const introOffsetY = -(1 - introEase) * 0.55;

      prop.group.position.set(
        prop.basePosition.x * camState.propSpread + introOffsetX + camState.dampedX * -0.15,
        prop.basePosition.y + introOffsetY + pose.offsetY - scrollProg * 0.32,
        prop.basePosition.z + prop.hoverAmount * 0.24 + camState.dollyPulse * 0.2
      );

      prop.group.rotation.set(
        prop.baseRotation.x + pose.rotX + camState.dampedY * 0.14,
        prop.baseRotation.y + pose.rotY + camState.dampedX * 0.22,
        prop.baseRotation.z + pose.rotZ
      );

      const finalScale =
        prop.baseScale *
        pose.scaleBoost *
        (0.35 + 0.65 * introEase) *
        THREE.MathUtils.lerp(1.0, camState.propScale, scrollProg * 0.45);
      prop.group.scale.setScalar(finalScale);

      // Continuous axial spin on Globe sphere
      if (prop.spinTarget) {
        prop.spinTarget.rotation.y += dt * (0.38 + prop.hoverAmount * 0.65);
      }
    }

    // 5. Update Natural Swaying Foliage Leaves
    const windMultiplier = (1 + currentNightBlend * 0.28) * activeAtmos.windStrength;
    for (const leaf of objectsBundle.leaves) {
      const t = elapsed * leaf.swaySpeed * windMultiplier + leaf.phaseOffset;
      leaf.mesh.rotation.z = leaf.baseRotation.z + Math.sin(t) * leaf.swayAmount;
      leaf.mesh.rotation.x = leaf.baseRotation.x + Math.cos(t * 0.8) * (leaf.swayAmount * 0.6);
      leaf.mesh.position.y = leaf.basePosition.y + Math.sin(t * 0.65) * 0.04;
    }

    // 6. Update Ambient Light Motes / Night Starlight Particles
    const posAttr = objectsBundle.particles.geometry.getAttribute(
      "position"
    ) as THREE.BufferAttribute;
    const arr = objectsBundle.particlePositions;
    const baseY = objectsBundle.particleBaseY;
    const phases = objectsBundle.particlePhases;
    const totalParticles = phases.length;

    for (let i = 0; i < totalParticles; i++) {
      const phase = phases[i];
      arr[i * 3 + 1] = baseY[i] + Math.sin(elapsed * 0.65 + phase) * 0.22;
    }
    posAttr.needsUpdate = true;
    objectsBundle.particles.rotation.y = elapsed * 0.025 + camState.dampedX * 0.08;

    sceneCtx.renderer.render(sceneCtx.scene, sceneCtx.camera);
    afterDraw(stepFrame);
  };

  const startLoopIfActive = () => {
    if (isDisposed || !isTabVisible || !isHeroInViewport) return;
    cancelAnimationFrame(rafId);
    clearTimeout(paceTimerId);
    lastFrameTimeMs = performance.now();
    rafId = requestAnimationFrame(stepFrame);
  };

  const stopLoop = () => {
    cancelAnimationFrame(rafId);
    clearTimeout(paceTimerId);
  };

  const onVisibilityChange = () => {
    isTabVisible = !document.hidden;
    if (isTabVisible) {
      startLoopIfActive();
    } else {
      stopLoop();
    }
  };

  let intersectionObserver: IntersectionObserver | null = null;
  if (typeof IntersectionObserver !== "undefined") {
    intersectionObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          isHeroInViewport = entry.isIntersecting;
        }
        if (isHeroInViewport) {
          startLoopIfActive();
        } else {
          stopLoop();
        }
      },
      { threshold: 0.02 }
    );
    intersectionObserver.observe(heroContainer);
  }

  document.addEventListener("visibilitychange", onVisibilityChange);
  startLoopIfActive();

  return {
    setNightMode: (isNight: boolean) => {
      targetNightBlend = isNight ? 1 : 0;
    },
    setActiveSection: (sectionId: PublicSectionId) => {
      sceneManager.setActiveSection(sectionId);
      cameraController.setActiveSection(sectionId);
    },
    triggerMenuTransitionPulse: () => {
      cameraController.triggerDollyPulse(1.0);
    },
    dispose: () => {
      isDisposed = true;
      stopLoop();
      stopObservingSections();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      if (intersectionObserver) {
        intersectionObserver.disconnect();
        intersectionObserver = null;
      }
    }
  };
}
