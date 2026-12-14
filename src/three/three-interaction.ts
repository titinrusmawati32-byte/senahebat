import * as THREE from "three";
import { ThreePerformanceProfile, computeParallaxOffset } from "./three-performance";
import { HeroThreeObjectsBundle } from "./three-objects";

export interface ThreeInteractionController {
  getParallaxTarget: () => { targetX: number; targetY: number };
  getHoveredPropId: () => string | null;
  getScrollDepthProgress: () => number;
  updateRaycaster: (camera: THREE.Camera) => void;
  dispose: () => void;
}

/**
 * Manages mouse movement parallax, Raycaster 3D object hover detection,
 * and scroll-linked depth perspective transitions.
 */
export function createThreeInteractionController(
  heroContainer: HTMLElement,
  objectsBundle: HeroThreeObjectsBundle,
  profile: ThreePerformanceProfile
): ThreeInteractionController {
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2(-99, -99);
  let normMouseX = 0;
  let normMouseY = 0;
  let pointerDirty = false;
  let hoveredPropId: string | null = null;
  let scrollDepthProgress = 0;
  let lastRaycastTime = 0;

  let cachedVh = typeof window !== "undefined" ? Math.max(400, window.innerHeight || 800) : 800;
  let cachedVw = typeof window !== "undefined" ? Math.max(320, window.innerWidth || 1280) : 1280;

  const onResize = () => {
    cachedVh = Math.max(400, window.innerHeight || 800);
    cachedVw = Math.max(320, window.innerWidth || 1280);
  };

  const onPointerMove = (ev: PointerEvent) => {
    if (!profile.enableMouseParallax) return;
    // Ignore if scrolled past hero
    if (scrollDepthProgress >= 1) return;

    const relX = ev.clientX / cachedVw;
    const relY = ev.clientY / cachedVh;

    normMouseX = Math.max(-1, Math.min(1, relX * 2 - 1));
    normMouseY = Math.max(-1, Math.min(1, -(relY * 2 - 1)));

    pointerNdc.set(normMouseX, normMouseY);
    pointerDirty = true;
  };

  const onPointerLeave = () => {
    normMouseX = 0;
    normMouseY = 0;
    hoveredPropId = null;
    pointerDirty = false;
  };

  const onScroll = () => {
    const raw = (window.scrollY || 0) / cachedVh;
    scrollDepthProgress = Math.max(0, Math.min(1, raw));
  };

  if (profile.enableMouseParallax) {
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerleave", onPointerLeave, { passive: true });
  }
  window.addEventListener("resize", onResize, { passive: true });
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const updateRaycaster = (camera: THREE.Camera) => {
    if (!profile.enableRaycasterHover || !pointerDirty) return;
    const now = performance.now();
    // Throttle raycast to ~20Hz for zero frame-time overhead
    if (now - lastRaycastTime < 48) return;
    lastRaycastTime = now;
    pointerDirty = false;

    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(objectsBundle.hitMeshes, true);
    if (hits.length > 0) {
      let obj: THREE.Object3D | null = hits[0].object;
      let foundId: string | null = null;
      while (obj) {
        if (obj.userData && obj.userData.propId) {
          foundId = String(obj.userData.propId);
          break;
        }
        obj = obj.parent;
      }
      hoveredPropId = foundId;
    } else {
      hoveredPropId = null;
    }
  };

  const getParallaxTarget = () => {
    if (!profile.enableMouseParallax) {
      return { targetX: 0, targetY: 0 };
    }
    return computeParallaxOffset(normMouseX, normMouseY, 0.36, 0.22);
  };

  const getHoveredPropId = () => hoveredPropId;
  const getScrollDepthProgress = () => scrollDepthProgress;

  const dispose = () => {
    if (profile.enableMouseParallax) {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerleave", onPointerLeave);
    }
    window.removeEventListener("scroll", onScroll);
  };

  return {
    getParallaxTarget,
    getHoveredPropId,
    getScrollDepthProgress,
    updateRaycaster,
    dispose
  };
}
