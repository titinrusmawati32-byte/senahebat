import {
  detectSoftwareWebGL,
  isWebGLAvailable,
  getThreePerformanceProfile,
  disposeSceneResources,
  createLazyGLTFModelLoader,
  type ThreePerformanceProfile,
  type LazyGLTFModelLoader
} from "./performance-manager";
import { buildHeroThreeSceneObjects, type HeroThreeObjectsBundle } from "./three-objects";
import { createHeroThreeScene, type HeroThreeSceneContext } from "./three-scene";
import {
  createThreeInteractionController,
  bindPublicSections3DInteractions,
  type ThreeInteractionController
} from "./interaction-manager";
import {
  createThreeAnimationRunner,
  type ThreeAnimationRunner
} from "./animation-manager";

export interface ExperienceCoreInstance {
  profile: ThreePerformanceProfile;
  sceneCtx: HeroThreeSceneContext;
  objectsBundle: HeroThreeObjectsBundle;
  interaction: ThreeInteractionController;
  animRunner: ThreeAnimationRunner;
  gltfLoader: LazyGLTFModelLoader;
  dispose: () => void;
}

/**
 * Module A — Experience Core
 * Central orchestrator that initializes the single WebGLRenderer, PerspectiveCamera,
 * Scene, Lighting Rig, 3D Educational Objects, CameraController, SceneManager,
 * InteractionManager (Raycaster + Public 3D Card Tilt), and PerformanceManager.
 */
export function createExperienceCore(
  mountContainer: HTMLElement,
  heroElement: HTMLElement
): ExperienceCoreInstance | null {
  if (!isWebGLAvailable()) {
    return null;
  }

  const prefersReduced =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isSoftwareGl = detectSoftwareWebGL();
  const profile = getThreePerformanceProfile(
    typeof window !== "undefined" ? window.innerWidth : 1440,
    typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1,
    prefersReduced,
    isSoftwareGl
  );

  const sceneCtx = createHeroThreeScene(mountContainer, profile);
  const objectsBundle = buildHeroThreeSceneObjects({
    particleCount: profile.particleCount,
    leafCount: profile.leafCount,
    scaleMultiplier: profile.objectScaleMultiplier,
    showSecondaryProps: profile.showSecondaryProps
  });
  sceneCtx.scene.add(objectsBundle.rootGroup);

  const interaction = createThreeInteractionController(
    heroElement,
    objectsBundle,
    profile
  );

  const initialIsNight =
    heroElement.getAttribute("data-hero-mode") === "afternoon" ||
    document.body.getAttribute("data-hero-mode") === "afternoon";

  const animRunner = createThreeAnimationRunner(
    heroElement,
    sceneCtx,
    objectsBundle,
    interaction,
    profile,
    initialIsNight
  );

  const gltfLoader = createLazyGLTFModelLoader();

  // Bind 3D Card Tilt & Interactive Gallery across all public sections
  const cleanupPublicDom3D = bindPublicSections3DInteractions({
    enableMouseTilt: profile.enableMouseParallax
  });

  return {
    profile,
    sceneCtx,
    objectsBundle,
    interaction,
    animRunner,
    gltfLoader,
    dispose: () => {
      cleanupPublicDom3D();
      gltfLoader.dispose();
      animRunner.dispose();
      interaction.dispose();
      disposeSceneResources(objectsBundle.rootGroup);
      sceneCtx.dispose();
    }
  };
}
