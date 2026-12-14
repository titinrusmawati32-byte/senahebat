import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
export * from "./three-performance";

export interface LazyGLTFModelLoader {
  loadModel: (url: string) => Promise<THREE.Group>;
  dispose: () => void;
}

/**
 * Module F — Performance Manager (Lazy GLTF + DRACO Loader & Adaptive Quality)
 * Lazily initializes GLTFLoader and DRACOLoader only when an external 3D asset is requested,
 * caching loaded models and disposing Draco worker decoders cleanly on teardown.
 */
export function createLazyGLTFModelLoader(
  dracoDecoderPath = "https://www.gstatic.com/draco/versioned/decoders/1.5.7/"
): LazyGLTFModelLoader {
  let gltfLoader: GLTFLoader | null = null;
  let dracoLoader: DRACOLoader | null = null;
  const cache = new Map<string, THREE.Group>();

  const ensureLoader = () => {
    if (!gltfLoader) {
      dracoLoader = new DRACOLoader();
      dracoLoader.setDecoderPath(dracoDecoderPath);
      gltfLoader = new GLTFLoader();
      gltfLoader.setDRACOLoader(dracoLoader);
    }
    return gltfLoader;
  };

  return {
    loadModel: (url: string) => {
      const cached = cache.get(url);
      if (cached) {
        return Promise.resolve(cached.clone(true));
      }
      const loader = ensureLoader();
      return new Promise<THREE.Group>((resolve, reject) => {
        loader.load(
          url,
          (gltf: GLTF) => {
            cache.set(url, gltf.scene);
            resolve(gltf.scene.clone(true));
          },
          undefined,
          (err) => reject(err)
        );
      });
    },
    dispose: () => {
      cache.clear();
      if (dracoLoader) {
        dracoLoader.dispose();
        dracoLoader = null;
      }
      gltfLoader = null;
    }
  };
}

/**
 * Computes 3D card tilt angles (rotateX, rotateY) and glare coordinates (glareX%, glareY%)
 * from normalized pointer coordinates (-1..1) within a card element.
 */
export function computeCard3DTilt(
  normX: number,
  normY: number,
  maxTiltDeg = 6.5
): {
  rotateX: number;
  rotateY: number;
  glareXPercent: number;
  glareYPercent: number;
} {
  const cx = Math.max(-1, Math.min(1, normX));
  const cy = Math.max(-1, Math.min(1, normY));
  return {
    rotateX: Number((-cy * maxTiltDeg).toFixed(3)),
    rotateY: Number((cx * maxTiltDeg).toFixed(3)),
    glareXPercent: Math.round(((cx + 1) / 2) * 100),
    glareYPercent: Math.round(((cy + 1) / 2) * 100)
  };
}
