import * as THREE from "three";

export type PublicSectionId =
  | "beranda"
  | "profil"
  | "program"
  | "pengumuman"
  | "fasilitas"
  | "guru"
  | "galeri"
  | "spmb"
  | "kontak";

export interface SectionCameraPose {
  position: { x: number; y: number; z: number };
  lookAt: { x: number; y: number; z: number };
  fovOffset: number;
  propSpreadMultiplier: number;
  propScaleMultiplier: number;
}

/**
 * Section-aware camera choreography presets (dolly, pan, tilt, FOV, and peripheral prop spread)
 * so the single Three.js camera responds cinematically as the visitor scrolls through the site.
 */
export const SECTION_CAMERA_POSES: Record<PublicSectionId, SectionCameraPose> = {
  beranda: {
    position: { x: 0, y: 0.1, z: 7.2 },
    lookAt: { x: 0, y: 0, z: 0 },
    fovOffset: 0,
    propSpreadMultiplier: 1.0,
    propScaleMultiplier: 1.0
  },
  profil: {
    position: { x: 0.08, y: -0.12, z: 6.65 }, // Dolly-in for storytelling depth
    lookAt: { x: 0.02, y: -0.08, z: 0 },
    fovOffset: -1.5,
    propSpreadMultiplier: 1.28,
    propScaleMultiplier: 0.56
  },
  program: {
    position: { x: -0.08, y: -0.18, z: 7.45 },
    lookAt: { x: -0.02, y: -0.1, z: 0 },
    fovOffset: 0.5,
    propSpreadMultiplier: 1.32,
    propScaleMultiplier: 0.52
  },
  pengumuman: {
    position: { x: 0.1, y: -0.22, z: 7.6 },
    lookAt: { x: 0.04, y: -0.12, z: 0 },
    fovOffset: 1.0,
    propSpreadMultiplier: 1.36,
    propScaleMultiplier: 0.48
  },
  fasilitas: {
    position: { x: -0.06, y: -0.24, z: 7.35 },
    lookAt: { x: -0.02, y: -0.12, z: 0 },
    fovOffset: 0,
    propSpreadMultiplier: 1.34,
    propScaleMultiplier: 0.5
  },
  guru: {
    position: { x: 0.05, y: -0.26, z: 7.5 },
    lookAt: { x: 0.02, y: -0.14, z: 0 },
    fovOffset: 0.5,
    propSpreadMultiplier: 1.36,
    propScaleMultiplier: 0.46
  },
  galeri: {
    position: { x: -0.05, y: -0.2, z: 6.95 }, // Slight dolly-in for immersive gallery wall
    lookAt: { x: 0, y: -0.1, z: 0 },
    fovOffset: -1.0,
    propSpreadMultiplier: 1.3,
    propScaleMultiplier: 0.54
  },
  spmb: {
    position: { x: 0, y: -0.16, z: 7.15 },
    lookAt: { x: 0, y: -0.08, z: 0 },
    fovOffset: -0.5,
    propSpreadMultiplier: 1.26,
    propScaleMultiplier: 0.58
  },
  kontak: {
    position: { x: 0, y: -0.28, z: 7.75 }, // Gentle pull-back for campus location overview
    lookAt: { x: 0, y: -0.15, z: 0 },
    fovOffset: 1.2,
    propSpreadMultiplier: 1.38,
    propScaleMultiplier: 0.45
  }
};

export interface CameraController {
  setActiveSection: (sectionId: PublicSectionId) => void;
  getActiveSection: () => PublicSectionId;
  triggerDollyPulse: (intensity?: number) => void;
  update: (
    camera: THREE.PerspectiveCamera,
    dt: number,
    parallax: { targetX: number; targetY: number },
    heroScrollProgress: number
  ) => {
    dampedX: number;
    dampedY: number;
    dampedZ: number;
    propSpread: number;
    propScale: number;
    dollyPulse: number;
  };
}

/**
 * Module B — Camera Controller
 * Manages camera movement, mouse parallax, zoom, dolly-in/out per section, and smooth transitions.
 */
export function createCameraController(
  initialSection: PublicSectionId = "beranda"
): CameraController {
  let activeSection: PublicSectionId = initialSection;
  let currentX = SECTION_CAMERA_POSES[initialSection].position.x;
  let currentY = SECTION_CAMERA_POSES[initialSection].position.y;
  let currentZ = SECTION_CAMERA_POSES[initialSection].position.z;
  let lookX = SECTION_CAMERA_POSES[initialSection].lookAt.x;
  let lookY = SECTION_CAMERA_POSES[initialSection].lookAt.y;
  let lookZ = SECTION_CAMERA_POSES[initialSection].lookAt.z;
  let currentSpread = SECTION_CAMERA_POSES[initialSection].propSpreadMultiplier;
  let currentPropScale = SECTION_CAMERA_POSES[initialSection].propScaleMultiplier;
  let dollyPulse = 0;

  return {
    setActiveSection: (sectionId: PublicSectionId) => {
      if (SECTION_CAMERA_POSES[sectionId]) {
        activeSection = sectionId;
      }
    },
    getActiveSection: () => activeSection,
    triggerDollyPulse: (intensity = 1.0) => {
      dollyPulse = Math.max(dollyPulse, Math.min(1.5, intensity));
    },
    update: (camera, dt, parallax, heroScrollProgress) => {
      const targetPose = SECTION_CAMERA_POSES[activeSection] || SECTION_CAMERA_POSES.beranda;
      const dampPos = 1 - Math.exp(-3.6 * dt);
      const dampFast = 1 - Math.exp(-5.5 * dt);

      if (dollyPulse > 0.001) {
        dollyPulse *= Math.exp(-4.2 * dt);
      } else {
        dollyPulse = 0;
      }

      // Blend between Hero pose and active section pose smoothly based on scroll
      const scrollWeight = Math.min(1, heroScrollProgress * 1.15);
      const goalX =
        THREE.MathUtils.lerp(SECTION_CAMERA_POSES.beranda.position.x, targetPose.position.x, scrollWeight) +
        parallax.targetX;
      const goalY =
        THREE.MathUtils.lerp(SECTION_CAMERA_POSES.beranda.position.y, targetPose.position.y, scrollWeight) +
        parallax.targetY -
        heroScrollProgress * 0.28;
      const goalZ =
        THREE.MathUtils.lerp(SECTION_CAMERA_POSES.beranda.position.z, targetPose.position.z, scrollWeight) +
        heroScrollProgress * 0.35 -
        dollyPulse * 0.38;

      const goalLookX =
        THREE.MathUtils.lerp(SECTION_CAMERA_POSES.beranda.lookAt.x, targetPose.lookAt.x, scrollWeight) +
        parallax.targetX * 0.25;
      const goalLookY =
        THREE.MathUtils.lerp(SECTION_CAMERA_POSES.beranda.lookAt.y, targetPose.lookAt.y, scrollWeight) -
        heroScrollProgress * 0.16;
      const goalLookZ = targetPose.lookAt.z;

      const goalSpread = THREE.MathUtils.lerp(
        1.0,
        targetPose.propSpreadMultiplier,
        scrollWeight
      );
      const goalPropScale = THREE.MathUtils.lerp(
        1.0,
        targetPose.propScaleMultiplier,
        scrollWeight
      );

      currentX += (goalX - currentX) * dampPos;
      currentY += (goalY - currentY) * dampPos;
      currentZ += (goalZ - currentZ) * dampFast;
      lookX += (goalLookX - lookX) * dampPos;
      lookY += (goalLookY - lookY) * dampPos;
      lookZ += (goalLookZ - lookZ) * dampPos;
      currentSpread += (goalSpread - currentSpread) * dampPos;
      currentPropScale += (goalPropScale - currentPropScale) * dampPos;

      camera.position.set(currentX, currentY, currentZ);
      camera.lookAt(lookX, lookY, lookZ);

      return {
        dampedX: currentX,
        dampedY: currentY,
        dampedZ: currentZ,
        propSpread: currentSpread,
        propScale: currentPropScale,
        dollyPulse
      };
    }
  };
}
