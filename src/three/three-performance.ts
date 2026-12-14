import * as THREE from "three";

export type ThreePerformanceTier = "reduced" | "mobile" | "tablet" | "desktop";

export interface ThreePerformanceProfile {
  tier: ThreePerformanceTier;
  isSoftwareGl: boolean;
  pixelRatio: number;
  particleCount: number;
  leafCount: number;
  enableMouseParallax: boolean;
  enableRaycasterHover: boolean;
  enableEnvironmentMap: boolean;
  objectScaleMultiplier: number;
  showSecondaryProps: boolean;
}

/**
 * Detects software WebGL renderers (SwiftShader, llvmpipe, softpipe, Basic Render)
 * from the unmasked renderer string, freeing the probe context immediately.
 */
export function detectSoftwareWebGL(): boolean {
  if (typeof document === "undefined") return true;
  try {
    const canvas = document.createElement("canvas");
    const gl =
      (canvas.getContext("webgl2") as WebGLRenderingContext | null) ||
      (canvas.getContext("webgl") as WebGLRenderingContext | null);
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || "");
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

/**
 * Checks if WebGL is supported in the current browser environment.
 */
export function isWebGLAvailable(): boolean {
  if (typeof document === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    const gl =
      canvas.getContext("webgl2") ||
      canvas.getContext("webgl") ||
      canvas.getContext("experimental-webgl");
    if (!gl) return false;
    (gl as WebGLRenderingContext).getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}

/**
 * Computes the responsive and hardware-aware Three.js performance profile.
 */
export function getThreePerformanceProfile(
  viewportWidth: number,
  devicePixelRatio: number,
  prefersReducedMotion: boolean,
  isSoftwareGl: boolean
): ThreePerformanceProfile {
  if (prefersReducedMotion) {
    return {
      tier: "reduced",
      isSoftwareGl,
      pixelRatio: 1,
      particleCount: 16,
      leafCount: 4,
      enableMouseParallax: false,
      enableRaycasterHover: false,
      enableEnvironmentMap: !isSoftwareGl,
      objectScaleMultiplier: 0.78,
      showSecondaryProps: false
    };
  }

  if (viewportWidth < 768) {
    return {
      tier: "mobile",
      isSoftwareGl,
      pixelRatio: isSoftwareGl ? 1 : Math.min(devicePixelRatio || 1, 1.35),
      particleCount: isSoftwareGl ? 18 : 28,
      leafCount: 4,
      enableMouseParallax: false,
      enableRaycasterHover: false,
      enableEnvironmentMap: !isSoftwareGl,
      objectScaleMultiplier: 0.68,
      showSecondaryProps: false
    };
  }

  if (viewportWidth < 1024) {
    return {
      tier: "tablet",
      isSoftwareGl,
      pixelRatio: isSoftwareGl ? 1 : Math.min(devicePixelRatio || 1, 1.65),
      particleCount: isSoftwareGl ? 28 : 44,
      leafCount: 6,
      enableMouseParallax: true,
      enableRaycasterHover: true,
      enableEnvironmentMap: !isSoftwareGl,
      objectScaleMultiplier: 0.85,
      showSecondaryProps: true
    };
  }

  return {
    tier: "desktop",
    isSoftwareGl,
    pixelRatio: isSoftwareGl ? 1 : Math.min(devicePixelRatio || 1, 2),
    particleCount: isSoftwareGl ? 36 : 68,
    leafCount: 8,
    enableMouseParallax: true,
    enableRaycasterHover: true,
    enableEnvironmentMap: true,
    objectScaleMultiplier: 1.0,
    showSecondaryProps: true
  };
}

export interface LightingModeColors {
  ambientSkyHex: number;
  ambientGroundHex: number;
  hemiIntensity: number;
  keyLightHex: number;
  keyIntensity: number;
  rimLightHex: number;
  rimIntensity: number;
  pointGlowHex: number;
  pointGlowIntensity: number;
  emissiveIntensity: number;
  particleHex: number;
  particleOpacity: number;
  exposure: number;
}

export const MORNING_LIGHTING_STATE: LightingModeColors = {
  ambientSkyHex: 0xe0f4ff,
  ambientGroundHex: 0x2d6a3e,
  hemiIntensity: 1.25,
  keyLightHex: 0xfff5dc,
  keyIntensity: 2.35,
  rimLightHex: 0x93e2b6,
  rimIntensity: 1.1,
  pointGlowHex: 0xfde68a,
  pointGlowIntensity: 0.85,
  emissiveIntensity: 0.08,
  particleHex: 0xfff3b0,
  particleOpacity: 0.72,
  exposure: 1.12
};

export const NIGHT_LIGHTING_STATE: LightingModeColors = {
  ambientSkyHex: 0x1e3a8a,
  ambientGroundHex: 0x06281e,
  hemiIntensity: 0.95,
  keyLightHex: 0x93c5fd,
  keyIntensity: 1.45,
  rimLightHex: 0x34d399,
  rimIntensity: 1.55,
  pointGlowHex: 0xfbbf24,
  pointGlowIntensity: 2.25,
  emissiveIntensity: 0.52,
  particleHex: 0xbae6fd,
  particleOpacity: 0.88,
  exposure: 1.05
};

/**
 * Smoothly interpolates scalar lighting parameters between Morning (0) and Night (1).
 */
export function computeLightingScalarBlend(
  nightBlend: number
): {
  hemiIntensity: number;
  keyIntensity: number;
  rimIntensity: number;
  pointGlowIntensity: number;
  emissiveIntensity: number;
  particleOpacity: number;
  exposure: number;
} {
  const t = Math.max(0, Math.min(1, nightBlend));
  const lerp = (a: number, b: number) => a + (b - a) * t;
  return {
    hemiIntensity: lerp(MORNING_LIGHTING_STATE.hemiIntensity, NIGHT_LIGHTING_STATE.hemiIntensity),
    keyIntensity: lerp(MORNING_LIGHTING_STATE.keyIntensity, NIGHT_LIGHTING_STATE.keyIntensity),
    rimIntensity: lerp(MORNING_LIGHTING_STATE.rimIntensity, NIGHT_LIGHTING_STATE.rimIntensity),
    pointGlowIntensity: lerp(
      MORNING_LIGHTING_STATE.pointGlowIntensity,
      NIGHT_LIGHTING_STATE.pointGlowIntensity
    ),
    emissiveIntensity: lerp(
      MORNING_LIGHTING_STATE.emissiveIntensity,
      NIGHT_LIGHTING_STATE.emissiveIntensity
    ),
    particleOpacity: lerp(
      MORNING_LIGHTING_STATE.particleOpacity,
      NIGHT_LIGHTING_STATE.particleOpacity
    ),
    exposure: lerp(MORNING_LIGHTING_STATE.exposure, NIGHT_LIGHTING_STATE.exposure)
  };
}

/**
 * Computes natural floating & gentle rotational pose for a 3D educational prop.
 */
export function computeFloatingPose(
  elapsedSeconds: number,
  phaseOffset: number,
  amplitudeY = 0.14,
  speed = 1.15,
  hoverBoost = 0
): {
  offsetY: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  scaleBoost: number;
} {
  const t = elapsedSeconds * speed + phaseOffset;
  const offsetY = Math.sin(t) * amplitudeY + Math.cos(t * 0.55) * (amplitudeY * 0.25);
  const rotX = Math.sin(t * 0.7) * 0.08 + hoverBoost * 0.12;
  const rotY = Math.cos(t * 0.5) * 0.16 + hoverBoost * 0.28;
  const rotZ = Math.sin(t * 0.65 + 1.2) * 0.06;
  const scaleBoost = 1 + hoverBoost * 0.11;
  return { offsetY, rotX, rotY, rotZ, scaleBoost };
}

/**
 * Computes damped mouse parallax offset for camera & peripheral object groups.
 */
export function computeParallaxOffset(
  normMouseX: number,
  normMouseY: number,
  maxOffsetX = 0.38,
  maxOffsetY = 0.24
): { targetX: number; targetY: number } {
  const clampedX = Math.max(-1, Math.min(1, normMouseX));
  const clampedY = Math.max(-1, Math.min(1, normMouseY));
  return {
    targetX: clampedX * maxOffsetX,
    targetY: clampedY * maxOffsetY
  };
}

/**
 * Disposes all geometries, materials, and textures inside a Three.js Scene or Object3D
 * to prevent GPU memory leaks on unmount.
 */
export function disposeSceneResources(root: THREE.Object3D): void {
  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of materials) {
        if (!mat) continue;
        const stdMat = mat as THREE.MeshStandardMaterial;
        stdMat.map?.dispose();
        stdMat.bumpMap?.dispose();
        stdMat.normalMap?.dispose();
        stdMat.roughnessMap?.dispose();
        stdMat.emissiveMap?.dispose();
        mat.dispose();
      }
    }
  });
}
