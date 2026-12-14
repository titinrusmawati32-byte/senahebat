import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  ThreePerformanceProfile,
  MORNING_LIGHTING_STATE,
  NIGHT_LIGHTING_STATE,
  computeLightingScalarBlend
} from "./three-performance";

export interface HeroThreeSceneContext {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  ambientLight: THREE.AmbientLight;
  hemiLight: THREE.HemisphereLight;
  keyLight: THREE.DirectionalLight;
  rimLight: THREE.DirectionalLight;
  pointGlowLeft: THREE.PointLight;
  pointGlowRight: THREE.PointLight;
  envRenderTarget: THREE.WebGLRenderTarget | null;
  applyLightingBlend: (nightBlend: number, sectionAccentHex?: number) => void;
  resize: (width: number, height: number) => void;
  dispose: () => void;
}

/**
 * Creates the shared Three.js Scene, PerspectiveCamera, WebGLRenderer, AmbientLight,
 * HemisphereLight, DirectionalLights, PointLights, and PBR RoomEnvironment for the public website.
 */
export function createHeroThreeScene(
  container: HTMLElement,
  profile: ThreePerformanceProfile
): HeroThreeSceneContext {
  const width = Math.max(320, container.clientWidth || window.innerWidth);
  const height = Math.max(360, container.clientHeight || window.innerHeight);

  const scene = new THREE.Scene();

  // PerspectiveCamera calibrated for peripheral framing without distortion
  const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 60);
  camera.position.set(0, 0.1, 7.2);
  camera.lookAt(0, 0, 0);

  const renderer = new THREE.WebGLRenderer({
    alpha: true,
    antialias: !profile.isSoftwareGl && profile.tier !== "mobile",
    powerPreference: "high-performance"
  });

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = MORNING_LIGHTING_STATE.exposure;
  renderer.setPixelRatio(profile.pixelRatio);
  renderer.setSize(width, height, false);
  renderer.setClearColor(0x000000, 0);

  renderer.domElement.className = "gridora-three-hero-canvas";
  renderer.domElement.setAttribute("aria-hidden", "true");
  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "100%";
  renderer.domElement.style.display = "block";
  renderer.domElement.style.pointerEvents = "none";

  // WebGL context loss & restoration safety listeners
  const onContextLost = (ev: Event) => {
    ev.preventDefault();
  };
  const onContextRestored = () => {
    renderer.setSize(
      Math.max(320, container.clientWidth || window.innerWidth),
      Math.max(360, container.clientHeight || window.innerHeight),
      false
    );
  };
  renderer.domElement.addEventListener("webglcontextlost", onContextLost, false);
  renderer.domElement.addEventListener("webglcontextrestored", onContextRestored, false);

  container.innerHTML = "";
  container.appendChild(renderer.domElement);

  // Studio PBR Environment lighting via PMREMGenerator + RoomEnvironment
  let envRenderTarget: THREE.WebGLRenderTarget | null = null;
  if (profile.enableEnvironmentMap) {
    try {
      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      pmremGenerator.compileEquirectangularShader();
      const roomEnv = new RoomEnvironment();
      envRenderTarget = pmremGenerator.fromScene(roomEnv, 0.04);
      scene.environment = envRenderTarget.texture;
      roomEnv.dispose();
      pmremGenerator.dispose();
    } catch {
      // Fallback if PMREM fails on older contexts
    }
  }

  // 0. Base AmbientLight for soft global illumination
  const ambientLight = new THREE.AmbientLight(0xf7f9f5, 0.36);
  scene.add(ambientLight);

  // 1. Sky/Ground Hemisphere Fill Light
  const hemiLight = new THREE.HemisphereLight(
    MORNING_LIGHTING_STATE.ambientSkyHex,
    MORNING_LIGHTING_STATE.ambientGroundHex,
    MORNING_LIGHTING_STATE.hemiIntensity
  );
  hemiLight.position.set(0, 12, 0);
  scene.add(hemiLight);

  // 2. Warm Morning Sunlight / Cool Night Moonlight Key Light
  const keyLight = new THREE.DirectionalLight(
    MORNING_LIGHTING_STATE.keyLightHex,
    MORNING_LIGHTING_STATE.keyIntensity
  );
  keyLight.position.set(5.5, 7.2, 6.0);
  scene.add(keyLight);

  // 3. Emerald/Teal Botanical Rim Light
  const rimLight = new THREE.DirectionalLight(
    MORNING_LIGHTING_STATE.rimLightHex,
    MORNING_LIGHTING_STATE.rimIntensity
  );
  rimLight.position.set(-6.0, 3.5, -3.5);
  scene.add(rimLight);

  // 4. Left & Right Warm Accent Point Lights (intensify in Night Mode for glowing 3D props)
  const pointGlowLeft = new THREE.PointLight(
    MORNING_LIGHTING_STATE.pointGlowHex,
    MORNING_LIGHTING_STATE.pointGlowIntensity,
    8.5,
    1.8
  );
  pointGlowLeft.position.set(-3.4, 0.1, 2.2);
  scene.add(pointGlowLeft);

  const pointGlowRight = new THREE.PointLight(
    MORNING_LIGHTING_STATE.pointGlowHex,
    MORNING_LIGHTING_STATE.pointGlowIntensity,
    8.5,
    1.8
  );
  pointGlowRight.position.set(3.4, 0.1, 2.2);
  scene.add(pointGlowRight);

  // Pre-allocated scratch Color objects for zero-allocation Day/Night blending
  const cMorningSky = new THREE.Color(MORNING_LIGHTING_STATE.ambientSkyHex);
  const cNightSky = new THREE.Color(NIGHT_LIGHTING_STATE.ambientSkyHex);
  const cMorningGround = new THREE.Color(MORNING_LIGHTING_STATE.ambientGroundHex);
  const cNightGround = new THREE.Color(NIGHT_LIGHTING_STATE.ambientGroundHex);
  const cMorningKey = new THREE.Color(MORNING_LIGHTING_STATE.keyLightHex);
  const cNightKey = new THREE.Color(NIGHT_LIGHTING_STATE.keyLightHex);
  const cMorningRim = new THREE.Color(MORNING_LIGHTING_STATE.rimLightHex);
  const cNightRim = new THREE.Color(NIGHT_LIGHTING_STATE.rimLightHex);
  const cMorningPoint = new THREE.Color(MORNING_LIGHTING_STATE.pointGlowHex);
  const cNightPoint = new THREE.Color(NIGHT_LIGHTING_STATE.pointGlowHex);
  const cSectionAccent = new THREE.Color(0x2e984b);

  const applyLightingBlend = (nightBlend: number, sectionAccentHex?: number) => {
    const t = Math.max(0, Math.min(1, nightBlend));
    const scalars = computeLightingScalarBlend(t);

    ambientLight.intensity = THREE.MathUtils.lerp(0.38, 0.24, t);

    hemiLight.color.copy(cMorningSky).lerp(cNightSky, t);
    hemiLight.groundColor.copy(cMorningGround).lerp(cNightGround, t);
    hemiLight.intensity = scalars.hemiIntensity;

    keyLight.color.copy(cMorningKey).lerp(cNightKey, t);
    keyLight.intensity = scalars.keyIntensity;

    rimLight.color.copy(cMorningRim).lerp(cNightRim, t);
    if (sectionAccentHex !== undefined) {
      cSectionAccent.setHex(sectionAccentHex);
      rimLight.color.lerp(cSectionAccent, 0.28);
    }
    rimLight.intensity = scalars.rimIntensity;

    pointGlowLeft.color.copy(cMorningPoint).lerp(cNightPoint, t);
    pointGlowLeft.intensity = scalars.pointGlowIntensity;
    pointGlowRight.color.copy(cMorningPoint).lerp(cNightPoint, t);
    pointGlowRight.intensity = scalars.pointGlowIntensity;

    renderer.toneMappingExposure = scalars.exposure;
  };

  const resize = (newWidth: number, newHeight: number) => {
    const w = Math.max(320, newWidth);
    const h = Math.max(360, newHeight);
    camera.aspect = w / h;
    // Slightly widen effective frustum on narrower screens so peripheral objects stay near edges
    camera.fov = w < 768 ? 46 : w < 1100 ? 42 : 38;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  };

  // Run initial resize for responsive FOV calibration
  resize(width, height);

  const dispose = () => {
    renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
    renderer.domElement.removeEventListener("webglcontextrestored", onContextRestored);
    if (envRenderTarget) {
      envRenderTarget.dispose();
      envRenderTarget = null;
    }
    renderer.dispose();
    if (renderer.domElement && renderer.domElement.parentNode) {
      renderer.domElement.parentNode.removeChild(renderer.domElement);
    }
  };

  return {
    scene,
    camera,
    renderer,
    ambientLight,
    hemiLight,
    keyLight,
    rimLight,
    pointGlowLeft,
    pointGlowRight,
    envRenderTarget,
    applyLightingBlend,
    resize,
    dispose
  };
}
