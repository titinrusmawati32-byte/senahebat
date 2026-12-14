import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  createAccreditationAMedalModel,
  computeSequentialStarGlow
} from "./accreditation-medal-3d";
import {
  isWebGLAvailable,
  detectSoftwareWebGL,
  disposeSceneResources,
  getThreePerformanceProfile
} from "./performance-manager";

type CameraFocusPreset = "default" | "closeup" | "turntable";

export const AccreditationThreeShowcase: React.FC = () => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const starIndicatorRef = useRef<HTMLSpanElement | null>(null);
  const [webglSupported, setWebglSupported] = useState<boolean>(true);
  const [activePreset, setActivePreset] = useState<CameraFocusPreset>("default");

  // Refs shared with the requestAnimationFrame loop
  const presetRef = useRef<CameraFocusPreset>("default");
  const spinBurstRef = useRef<number>(0);

  const handlePresetChange = (preset: CameraFocusPreset) => {
    presetRef.current = preset;
    setActivePreset(preset);
    if (preset === "turntable") {
      spinBurstRef.current = Math.PI * 2;
    }
  };

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    if (!isWebGLAvailable()) {
      setWebglSupported(false);
      return;
    }
    const isSoftwareGl = detectSoftwareWebGL();

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const profile = getThreePerformanceProfile(
      window.innerWidth,
      window.devicePixelRatio || 1,
      prefersReducedMotion,
      isSoftwareGl
    );

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: !isSoftwareGl && profile.tier === "desktop",
        powerPreference: "high-performance"
      });
    } catch {
      setWebglSupported(false);
      return;
    }

    let cachedBounds = container.getBoundingClientRect();
    const initialW = Math.max(300, cachedBounds.width || 540);
    const initialH = Math.max(360, cachedBounds.height || 520);

    renderer.setPixelRatio(Math.min(profile.pixelRatio, 1.5));
    renderer.setSize(initialW, initialH, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.22;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, initialW / initialH, 0.1, 50);
    camera.position.set(0, 0.15, 7.6); // Starts zoomed out for opening cinematic reveal
    camera.lookAt(0, -0.1, 0);

    // Realistic PBR Environment Lighting
    let envMapTexture: THREE.Texture | null = null;
    try {
      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      envMapTexture = pmremGenerator.fromScene(roomEnv, 0.04).texture;
      scene.environment = envMapTexture;
      roomEnv.dispose();
      pmremGenerator.dispose();
    } catch {
      // Continue with direct lights if PMREM fails
    }

    // Studio & Gold Sweep Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xfffbeb, 0x064e3b, 1.25);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7d6, 2.4);
    keyLight.position.set(3.8, 5.2, 4.8);
    scene.add(keyLight);

    const emeraldRimLight = new THREE.DirectionalLight(0x34d399, 1.35);
    emeraldRimLight.position.set(-4.2, 2.4, -3.2);
    scene.add(emeraldRimLight);

    // Dynamic Gold Light Sweep across the medal face
    const sweepLight = new THREE.PointLight(0xffd54f, 3.6, 9.5, 1.6);
    sweepLight.position.set(-2.4, 0.8, 2.2);
    scene.add(sweepLight);

    // Build Real 3D Accreditation A Medal & Multi-Tiered Pedestal
    const particleCount =
      profile.tier === "desktop" ? 56 : profile.tier === "tablet" ? 32 : 18;
    const medalScale =
      profile.tier === "desktop" ? 0.84 : profile.tier === "tablet" ? 0.8 : 0.74;

    const medalBundle = createAccreditationAMedalModel({
      includePedestal: true,
      particleCount,
      scale: medalScale
    });

    // Opening reveal starting pose (rises from below)
    const startRevealY = prefersReducedMotion ? -0.02 : -1.85;
    const targetRestY = -0.02;
    medalBundle.rootGroup.position.set(0, startRevealY, 0);
    scene.add(medalBundle.rootGroup);

    // Interactive Drag Rotation & Mouse Parallax State
    let isDragging = false;
    let prevPointerX = 0;
    let prevPointerY = 0;
    let userYawOffset = 0;
    let userPitchOffset = 0;
    let pointerNormX = 0;
    let pointerNormY = 0;
    let revealProgress = prefersReducedMotion ? 1 : 0;
    let hasEnteredViewport = false;
    let isVisibleInViewport = false;
    let isTabVisible = !document.hidden;
    let isDisposed = false;
    let lastActiveStarIdx = 2;

    const handlePointerEnter = () => {
      cachedBounds = container.getBoundingClientRect();
    };

    const handlePointerDown = (e: PointerEvent) => {
      cachedBounds = container.getBoundingClientRect();
      isDragging = true;
      prevPointerX = e.clientX;
      prevPointerY = e.clientY;
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (!isVisibleInViewport) return;
      if (cachedBounds.width > 0 && cachedBounds.height > 0) {
        pointerNormX = ((e.clientX - cachedBounds.left) / cachedBounds.width) * 2 - 1;
        pointerNormY = ((e.clientY - cachedBounds.top) / cachedBounds.height) * 2 - 1;
      }

      if (isDragging) {
        const dx = e.clientX - prevPointerX;
        const dy = e.clientY - prevPointerY;
        prevPointerX = e.clientX;
        prevPointerY = e.clientY;
        userYawOffset += dx * 0.011;
        userPitchOffset = Math.max(-0.42, Math.min(0.42, userPitchOffset + dy * 0.007));
      }
    };

    const handlePointerUp = () => {
      isDragging = false;
    };

    const handlePointerLeave = () => {
      isDragging = false;
      pointerNormX = 0;
      pointerNormY = 0;
    };

    container.addEventListener("pointerenter", handlePointerEnter, { passive: true });
    container.addEventListener("pointerdown", handlePointerDown, { passive: true });
    container.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerup", handlePointerUp, { passive: true });
    container.addEventListener("pointerleave", handlePointerLeave, { passive: true });

    const handleResize = () => {
      if (!container) return;
      const r = container.getBoundingClientRect();
      cachedBounds = r;
      const w = Math.max(280, r.width);
      const h = Math.max(340, r.height);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    window.addEventListener("resize", handleResize, { passive: true });

    let rafId = 0;
    let prevTime = performance.now() * 0.001;
    let lastStarBadgeUpdate = 0;

    const animate = (nowMs: number) => {
      if (isDisposed || !isVisibleInViewport || !isTabVisible) return;

      const nowSec = nowMs * 0.001;
      const dt = Math.min(0.05, Math.max(0.001, nowSec - prevTime));
      prevTime = nowSec;

      // 1. Opening Cinematic Reveal (Medal rises from below + Camera zoom-in)
      if (hasEnteredViewport && revealProgress < 1) {
        revealProgress = Math.min(1, revealProgress + dt * 0.68);
      }
      // Cubic ease-out
      const easeOut = 1 - Math.pow(1 - revealProgress, 3);
      medalBundle.rootGroup.position.y =
        startRevealY + (targetRestY - startRevealY) * easeOut;

      // 2. Camera Zoom-In & Mouse Parallax
      const activeMode = presetRef.current;
      const baseTargetZ =
        activeMode === "closeup"
          ? 4.35
          : profile.tier === "mobile"
          ? 5.85
          : 5.45;
      const startZoomZ = 7.8;
      const zoomZ = startZoomZ + (baseTargetZ - startZoomZ) * easeOut;

      const parallaxX = profile.enableMouseParallax ? pointerNormX * 0.28 : 0;
      const parallaxY = profile.enableMouseParallax ? -pointerNormY * 0.18 : 0;

      camera.position.x += (parallaxX - camera.position.x) * Math.min(1, dt * 4.5);
      camera.position.y +=
        (0.1 + parallaxY - camera.position.y) * Math.min(1, dt * 4.5);
      camera.position.z += (zoomZ - camera.position.z) * Math.min(1, dt * 4.2);

      const lookTargetY = activeMode === "closeup" ? 0.24 : -0.14;
      camera.lookAt(0, lookTargetY, 0);

      // 3. Slow Regal Rotation + Interactive Drag + Optional 360 Spin Burst
      if (spinBurstRef.current > 0.01) {
        const step = spinBurstRef.current * Math.min(1, dt * 4.2);
        userYawOffset += step;
        spinBurstRef.current -= step;
      } else if (!isDragging && activeMode !== "turntable") {
        // Gentle automatic decay back toward front-facing showcase angle when not dragged
        userYawOffset *= 1 - Math.min(1, dt * 1.8);
        userPitchOffset *= 1 - Math.min(1, dt * 2.5);
      }

      const autoSpinAngle = prefersReducedMotion
        ? 0
        : activeMode === "turntable"
        ? nowSec * 0.65
        : Math.sin(nowSec * 0.72) * 0.36;

      medalBundle.medalAssembly.rotation.y = autoSpinAngle + userYawOffset;
      medalBundle.medalAssembly.rotation.x =
        userPitchOffset + (profile.enableMouseParallax ? -pointerNormY * 0.12 : 0);

      // Pedestal rotates subtly with user drag
      medalBundle.pedestalGroup.rotation.y = userYawOffset * 0.65;

      // 4. Floating Sine Animation on Medal Assembly
      const floatY = prefersReducedMotion ? 0 : Math.sin(nowSec * 1.65) * 0.065;
      medalBundle.medalAssembly.position.y = 0.36 + floatY;

      // 5. Gold Light Sweep across the Medal & Embossed "A"
      const sweepX = Math.sin(nowSec * 1.35) * 2.65;
      const sweepY = 0.55 + Math.cos(nowSec * 0.9) * 0.65;
      sweepLight.position.set(sweepX, sweepY, 2.35);

      // 6. Sequential 5 Gold Stars Illumination (DOM updated via ref without React re-render)
      let brightestStar = 0;
      let maxGlow = -1;
      for (let i = 0; i < medalBundle.stars.length; i++) {
        const glow = computeSequentialStarGlow(nowSec, i);
        const mat = medalBundle.starMaterials[i];
        if (mat) {
          mat.emissiveIntensity = 0.15 + glow * 0.95;
        }
        const baseScale = i === 2 ? 1.0 : i === 1 || i === 3 ? 0.84 : 0.72;
        const pulseScale = baseScale * (1 + glow * 0.12);
        medalBundle.stars[i].scale.setScalar(pulseScale);
        if (glow > maxGlow) {
          maxGlow = glow;
          brightestStar = i;
        }
      }
      if (nowSec - lastStarBadgeUpdate > 0.35 && brightestStar !== lastActiveStarIdx) {
        lastStarBadgeUpdate = nowSec;
        lastActiveStarIdx = brightestStar;
        if (starIndicatorRef.current) {
          const stars = starIndicatorRef.current.children;
          for (let s = 0; s < stars.length; s++) {
            stars[s].classList.toggle("is-glowing", s === brightestStar);
          }
        }
      }

      // 7. Floating Gold Particles Animation
      const posAttr = medalBundle.particles.geometry.getAttribute(
        "position"
      ) as THREE.BufferAttribute;
      const positions = medalBundle.particlePositions;
      const baseY = medalBundle.particleBaseY;
      const phases = medalBundle.particlePhases;
      const count = phases.length;

      for (let i = 0; i < count; i++) {
        const phase = phases[i];
        const rise = ((nowSec * 0.28 + phase) % 2.8) - 1.4;
        positions[i * 3 + 1] = baseY[i] * 0.35 + rise;
        positions[i * 3] += Math.sin(nowSec * 1.1 + phase) * 0.0015;
      }
      posAttr.needsUpdate = true;
      medalBundle.particles.rotation.y = nowSec * 0.08;

      renderer.render(scene, camera);
      rafId = window.requestAnimationFrame(animate);
    };

    const startLoop = () => {
      if (isDisposed || !isVisibleInViewport || !isTabVisible) return;
      window.cancelAnimationFrame(rafId);
      prevTime = performance.now() * 0.001;
      rafId = window.requestAnimationFrame(animate);
    };

    const stopLoop = () => {
      window.cancelAnimationFrame(rafId);
    };

    // Render 1 initial static frame so canvas is ready before scrolling into view
    renderer.render(scene, camera);

    // IntersectionObserver triggers opening reveal & pauses offscreen rendering
    let intersectionObserver: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      intersectionObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            isVisibleInViewport = entry.isIntersecting;
            if (entry.isIntersecting) {
              cachedBounds = container.getBoundingClientRect();
              if (!hasEnteredViewport) {
                hasEnteredViewport = true;
              }
            }
          }
          if (isVisibleInViewport) {
            startLoop();
          } else {
            stopLoop();
          }
        },
        { threshold: 0.04, rootMargin: "120px 0px" }
      );
      intersectionObserver.observe(container);
    } else {
      hasEnteredViewport = true;
      isVisibleInViewport = true;
      startLoop();
    }

    const handleVisibilityChange = () => {
      isTabVisible = !document.hidden;
      if (isTabVisible) {
        startLoop();
      } else {
        stopLoop();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      isDisposed = true;
      stopLoop();
      container.removeEventListener("pointerenter", handlePointerEnter);
      container.removeEventListener("pointerdown", handlePointerDown);
      container.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      container.removeEventListener("pointerleave", handlePointerLeave);
      window.removeEventListener("resize", handleResize);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if (intersectionObserver) intersectionObserver.disconnect();
      if (envMapTexture) envMapTexture.dispose();
      disposeSceneResources(scene);
      renderer.dispose();
    };
  }, []);

  return (
    <div className="argon-accreditation-stage-shell">
      <div
        ref={containerRef}
        className="argon-accreditation-canvas-wrap"
        role="img"
        aria-label="Model 3D Interaktif Medali Terakreditasi A SD Negeri Sumberejo 04"
      >
        {/* Top Floating Status Pill inside 3D Stage */}
        <div className="argon-stage-top-hud">
          <span className="argon-stage-live-badge">
            <span className="argon-live-dot" aria-hidden="true"></span>
            INTERAKTIF 3D REAL-TIME
          </span>
          <span ref={starIndicatorRef} className="argon-stage-star-indicator" aria-hidden="true">
            {[0, 1, 2, 3, 4].map((idx) => (
              <span
                key={idx}
                className={`argon-hud-star ${idx === 2 ? "is-glowing" : ""}`}
              >
                ★
              </span>
            ))}
          </span>
        </div>

        {webglSupported ? (
          <canvas
            ref={canvasRef}
            className="argon-accreditation-canvas"
            data-testid="accreditation-3d-canvas"
          />
        ) : (
          <div className="argon-accreditation-fallback">
            <div className="argon-fallback-medal">
              <div className="argon-fallback-stars">★★★★★</div>
              <div className="argon-fallback-letter">A</div>
              <div className="argon-fallback-ribbon">TERAKREDITASI A</div>
            </div>
          </div>
        )}

        {/* Interactive 3D Stage Controls */}
        <div className="argon-stage-controls" role="toolbar" aria-label="Kontrol Kamera 3D Medali">
          <button
            type="button"
            className={`argon-ctrl-btn ${activePreset === "default" ? "active" : ""}`}
            onClick={() => handlePresetChange("default")}
          >
            Sudut Utama
          </button>
          <button
            type="button"
            className={`argon-ctrl-btn ${activePreset === "closeup" ? "active" : ""}`}
            onClick={() => handlePresetChange("closeup")}
          >
            Detail Medali
          </button>
          <button
            type="button"
            className={`argon-ctrl-btn ${activePreset === "turntable" ? "active" : ""}`}
            onClick={() => handlePresetChange("turntable")}
          >
            Putar 360°
          </button>
        </div>

        <p className="argon-stage-hint">
          Geser atau tarik medali untuk memutar objek 3D dari berbagai sudut
        </p>
      </div>
    </div>
  );
};
