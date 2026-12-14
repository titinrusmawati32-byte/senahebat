import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  STAT_CARD_IDS,
  type StatCardId,
  type StatCardHoverState,
  createAllSchoolStat3DModels,
  computeStatCardKinematics
} from "./school-stats-3d";
import {
  isWebGLAvailable,
  detectSoftwareWebGL,
  getThreePerformanceProfile,
  disposeSceneResources
} from "./performance-manager";

export const SchoolStatsThreeShowcase: React.FC = () => {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const mountEl = canvasMountRef.current;
    const sectionEl = document.getElementById("heroStatsSection");
    const gridEl = document.getElementById("heroStatsGrid");
    if (!mountEl || !sectionEl || !gridEl) return;

    if (!isWebGLAvailable()) {
      sectionEl.setAttribute("data-webgl-stats-ready", "false");
      return;
    }

    const prefersReducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isSoftwareGl = detectSoftwareWebGL();
    const perfProfile = getThreePerformanceProfile(
      window.innerWidth,
      window.devicePixelRatio || 1,
      prefersReducedMotion,
      isSoftwareGl
    );

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: perfProfile.antialias && !isSoftwareGl,
        powerPreference: "high-performance"
      });
    } catch {
      sectionEl.setAttribute("data-webgl-stats-ready", "false");
      return;
    }

    renderer.setPixelRatio(Math.min(perfProfile.pixelRatio, isSoftwareGl ? 1 : 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.16;
    renderer.autoClear = false;

    const canvas = renderer.domElement;
    canvas.className = "hero-stats-webgl-canvas";
    canvas.setAttribute("aria-hidden", "true");
    mountEl.innerHTML = "";
    mountEl.appendChild(canvas);

    // Studio environment reflections
    const scene = new THREE.Scene();
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();

    // Warm/cool institutional lighting rig
    const hemiLight = new THREE.HemisphereLight(0xfef9c3, 0x064e3b, 1.35);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfffbeb, 2.5);
    keyLight.position.set(2.8, 4.2, 4.5);
    scene.add(keyLight);

    const sageFillLight = new THREE.DirectionalLight(0xa7f3d0, 1.15);
    sageFillLight.position.set(-3.2, 1.8, 2.6);
    scene.add(sageFillLight);

    const goldRimLight = new THREE.PointLight(0xfacc15, 2.1, 9);
    goldRimLight.position.set(0, 1.6, -2.2);
    scene.add(goldRimLight);

    const pointerAccentLight = new THREE.PointLight(0xfef08a, 1.6, 6);
    pointerAccentLight.position.set(0, 0.5, 2.4);
    scene.add(pointerAccentLight);

    // Camera shared across scissor slots
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 25);
    camera.position.set(0, 0.06, 3.65);
    camera.lookAt(0, 0, 0);

    // Build all 5 3D statistics models
    const detailMultiplier =
      perfProfile.tier === "mobile" ? 0.65 : perfProfile.tier === "tablet" ? 0.85 : 1.0;
    const modelsMap = createAllSchoolStat3DModels({ detailMultiplier });

    for (const id of STAT_CARD_IDS) {
      scene.add(modelsMap[id].rootGroup);
    }

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    sectionEl.setAttribute("data-webgl-stats-ready", "true");

    // Cache DOM references for the 5 cards and their 3D stages
    const cardEls: Record<StatCardId, HTMLElement | null> = {
      akreditasi: sectionEl.querySelector<HTMLElement>('[data-stat-card-id="akreditasi"]'),
      siswa: sectionEl.querySelector<HTMLElement>('[data-stat-card-id="siswa"]'),
      personel: sectionEl.querySelector<HTMLElement>('[data-stat-card-id="personel"]'),
      kelulusan: sectionEl.querySelector<HTMLElement>('[data-stat-card-id="kelulusan"]'),
      gratis: sectionEl.querySelector<HTMLElement>('[data-stat-card-id="gratis"]')
    };

    const slotEls: Record<StatCardId, HTMLElement | null> = {
      akreditasi: sectionEl.querySelector<HTMLElement>('[data-stat-3d-slot="akreditasi"]'),
      siswa: sectionEl.querySelector<HTMLElement>('[data-stat-3d-slot="siswa"]'),
      personel: sectionEl.querySelector<HTMLElement>('[data-stat-3d-slot="personel"]'),
      kelulusan: sectionEl.querySelector<HTMLElement>('[data-stat-3d-slot="kelulusan"]'),
      gratis: sectionEl.querySelector<HTMLElement>('[data-stat-3d-slot="gratis"]')
    };

    // Per-card hover & reveal state
    const cardStates: Record<
      StatCardId,
      StatCardHoverState & {
        targetHover: number;
        targetNormX: number;
        targetNormY: number;
        wasHoveringDom: boolean;
      }
    > = {
      akreditasi: { hoverProgress: 0, pointerNormX: 0, pointerNormY: 0, revealProgress: 0, targetHover: 0, targetNormX: 0, targetNormY: 0, wasHoveringDom: false },
      siswa: { hoverProgress: 0, pointerNormX: 0, pointerNormY: 0, revealProgress: 0, targetHover: 0, targetNormX: 0, targetNormY: 0, wasHoveringDom: false },
      personel: { hoverProgress: 0, pointerNormX: 0, pointerNormY: 0, revealProgress: 0, targetHover: 0, targetNormX: 0, targetNormY: 0, wasHoveringDom: false },
      kelulusan: { hoverProgress: 0, pointerNormX: 0, pointerNormY: 0, revealProgress: 0, targetHover: 0, targetNormX: 0, targetNormY: 0, wasHoveringDom: false },
      gratis: { hoverProgress: 0, pointerNormX: 0, pointerNormY: 0, revealProgress: 0, targetHover: 0, targetNormX: 0, targetNormY: 0, wasHoveringDom: false }
    };

    let globalTargetParallaxX = 0;
    let globalTargetParallaxY = 0;
    let globalSmoothParallaxX = 0;
    let globalSmoothParallaxY = 0;

    let hasTriggeredReveal = false;
    let revealStartTimestamp = performance.now();
    let isInViewport = true;
    let isPageVisible = !document.hidden;
    let isDisposed = false;

    // Cached layout metrics (measured ONLY on resize/layout change, never inside 60fps loop)
    let cachedCanvasWidth = 0;
    let cachedCanvasHeight = 0;
    let cachedSectionRect: DOMRect | null = null;
    const cachedSlotRects: Record<
      StatCardId,
      { left: number; bottom: number; width: number; height: number }
    > = {
      akreditasi: { left: 0, bottom: 0, width: 0, height: 0 },
      siswa: { left: 0, bottom: 0, width: 0, height: 0 },
      personel: { left: 0, bottom: 0, width: 0, height: 0 },
      kelulusan: { left: 0, bottom: 0, width: 0, height: 0 },
      gratis: { left: 0, bottom: 0, width: 0, height: 0 }
    };

    const syncCanvasSize = () => {
      const rect = sectionEl.getBoundingClientRect();
      cachedSectionRect = rect;
      const w = Math.max(1, Math.round(rect.width));
      const h = Math.max(1, Math.round(rect.height));
      cachedCanvasWidth = w;
      cachedCanvasHeight = h;
      renderer.setSize(w, h, false);

      for (const id of STAT_CARD_IDS) {
        const slotEl = slotEls[id];
        if (!slotEl) continue;
        const sr = slotEl.getBoundingClientRect();
        cachedSlotRects[id] = {
          left: sr.left - rect.left,
          bottom: rect.bottom - sr.bottom,
          width: sr.width,
          height: sr.height
        };
      }
    };
    syncCanvasSize();
    const postEntranceMeasureId = window.setTimeout(syncCanvasSize, 900);

    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => syncCanvasSize())
        : null;
    if (resizeObserver) {
      resizeObserver.observe(sectionEl);
      resizeObserver.observe(gridEl);
    }
    window.addEventListener("resize", syncCanvasSize, { passive: true });

    // Pointer interactions on section & individual cards
    const cleanups: Array<() => void> = [];

    const onSectionPointerEnter = () => {
      cachedSectionRect = sectionEl.getBoundingClientRect();
    };

    const onSectionPointerMove = (e: PointerEvent) => {
      const rect = cachedSectionRect || sectionEl.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      globalTargetParallaxX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      globalTargetParallaxY = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    };

    const onSectionPointerLeave = () => {
      globalTargetParallaxX = 0;
      globalTargetParallaxY = 0;
    };

    sectionEl.addEventListener("pointerenter", onSectionPointerEnter, { passive: true });
    sectionEl.addEventListener("pointermove", onSectionPointerMove, { passive: true });
    sectionEl.addEventListener("pointerleave", onSectionPointerLeave, { passive: true });
    cleanups.push(() => {
      sectionEl.removeEventListener("pointerenter", onSectionPointerEnter);
      sectionEl.removeEventListener("pointermove", onSectionPointerMove);
      sectionEl.removeEventListener("pointerleave", onSectionPointerLeave);
    });

    for (const id of STAT_CARD_IDS) {
      const cardEl = cardEls[id];
      if (!cardEl) continue;

      let cachedCardRect: DOMRect | null = null;

      const onEnter = () => {
        cachedCardRect = cardEl.getBoundingClientRect();
        cardStates[id].targetHover = 1;
        cardEl.classList.add("is-3d-hovered");
      };

      const onMove = (e: PointerEvent) => {
        const r = cachedCardRect || cardEl.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0) return;
        cardStates[id].targetHover = 1;
        cardStates[id].targetNormX = ((e.clientX - r.left) / r.width) * 2 - 1;
        cardStates[id].targetNormY = ((e.clientY - r.top) / r.height) * 2 - 1;
      };

      const onLeave = () => {
        cachedCardRect = null;
        cardStates[id].targetHover = 0;
        cardStates[id].targetNormX = 0;
        cardStates[id].targetNormY = 0;
        cardEl.classList.remove("is-3d-hovered");
      };

      cardEl.addEventListener("pointerenter", onEnter, { passive: true });
      cardEl.addEventListener("pointermove", onMove, { passive: true });
      cardEl.addEventListener("pointerleave", onLeave, { passive: true });
      cleanups.push(() => {
        cardEl.removeEventListener("pointerenter", onEnter);
        cardEl.removeEventListener("pointermove", onMove);
        cardEl.removeEventListener("pointerleave", onLeave);
      });
    }

    // Render loop with viewport pause & software WebGL pacing
    let rafId = 0;
    let timerId: ReturnType<typeof setTimeout> | null = null;
    const startTime = performance.now();
    let lastFrameTime = startTime;

    const renderFrame = (now: number) => {
      if (isDisposed || !isInViewport || !isPageVisible) {
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
      lastFrameTime = now;

      const elapsedSec = (now - startTime) / 1000;
      const damp = 1 - Math.exp(-8.5 * dt);

      globalSmoothParallaxX += (globalTargetParallaxX - globalSmoothParallaxX) * damp;
      globalSmoothParallaxY += (globalTargetParallaxY - globalSmoothParallaxY) * damp;

      // Check night mode for subtle emissive & lighting adaptation
      const isNightMode =
        document.documentElement.getAttribute("data-character-theme") === "night" ||
        document.body.classList.contains("character-night-mode");

      hemiLight.intensity = isNightMode ? 1.05 : 1.38;
      keyLight.intensity = isNightMode ? 2.15 : 2.55;
      goldRimLight.intensity = isNightMode ? 2.65 : 2.1;

      const canvasWidth = cachedCanvasWidth;
      const canvasHeight = cachedCanvasHeight;

      if (canvasWidth > 0 && canvasHeight > 0) {
        renderer.setScissorTest(false);
        renderer.clear();
        renderer.setScissorTest(true);

        STAT_CARD_IDS.forEach((id, idx) => {
          const st = cardStates[id];
          const modelEntry = modelsMap[id];
          const cardEl = cardEls[id];
          const slotBox = cachedSlotRects[id];

          // Staggered viewport entry reveal (110ms stagger per card)
          if (hasTriggeredReveal) {
            const cardElapsedAfterTrigger = Math.max(
              0,
              (now - revealStartTimestamp - idx * 110) / 820
            );
            st.revealProgress = Math.min(1, cardElapsedAfterTrigger);
          } else {
            st.revealProgress = 1;
          }

          st.hoverProgress += (st.targetHover - st.hoverProgress) * damp;
          st.pointerNormX += (st.targetNormX - st.pointerNormX) * damp;
          st.pointerNormY += (st.targetNormY - st.pointerNormY) * damp;

          const kin = computeStatCardKinematics({
            elapsedSec,
            floatPhase: modelEntry.floatPhase,
            baseScale: modelEntry.baseScale,
            state: st,
            globalParallaxX: globalSmoothParallaxX,
            globalParallaxY: globalSmoothParallaxY,
            reducedMotion: prefersReducedMotion
          });

          // Apply 3D transforms to the model
          modelEntry.turntableGroup.position.y = kin.positionY;
          modelEntry.turntableGroup.rotation.set(
            kin.rotationX,
            kin.rotationY,
            kin.rotationZ
          );
          modelEntry.turntableGroup.scale.setScalar(kin.scale);

          // Boost emissive glow on hover or night mode
          const targetEmissive =
            (isNightMode ? 0.24 : 0.14) + st.hoverProgress * 0.22;
          for (const mat of modelEntry.emissiveMaterials) {
            mat.emissiveIntensity = targetEmissive;
          }

          // Update Floating 3D Glass Card CSS variables ONLY when card is actively hovered/settling
          if (cardEl && (st.hoverProgress > 0.002 || st.targetHover > 0 || st.wasHoveringDom)) {
            st.wasHoveringDom = st.hoverProgress > 0.002 || st.targetHover > 0;
            cardEl.style.setProperty("--stat-card-elevate", `${kin.cardElevatePx}px`);
            cardEl.style.setProperty("--stat-card-tilt-x", `${kin.cardTiltXDeg}deg`);
            cardEl.style.setProperty("--stat-card-tilt-y", `${kin.cardTiltYDeg}deg`);
            cardEl.style.setProperty("--stat-light-x", `${kin.lightXPercent}%`);
            cardEl.style.setProperty("--stat-light-y", `${kin.lightYPercent}%`);
            cardEl.style.setProperty(
              "--stat-hover-alpha",
              st.hoverProgress.toFixed(3)
            );
          }

          const slotW = slotBox.width;
          const slotH = slotBox.height;
          if (slotW <= 2 || slotH <= 2) return;

          const left = slotBox.left;
          const bottom = slotBox.bottom;

          // Skip if outside section bounds
          if (
            left + slotW < 0 ||
            left > canvasWidth ||
            bottom + slotH < 0 ||
            bottom > canvasHeight
          ) {
            return;
          }

          // Isolate visibility to current card's 3D sculpture
          for (const otherId of STAT_CARD_IDS) {
            modelsMap[otherId].rootGroup.visible = otherId === id;
          }

          pointerAccentLight.position.set(
            st.pointerNormX * 1.4,
            -st.pointerNormY * 1.2 + 0.4,
            2.5
          );
          pointerAccentLight.intensity = 1.3 + st.hoverProgress * 1.5;

          camera.aspect = slotW / slotH;
          camera.updateProjectionMatrix();

          renderer.setViewport(left, bottom, slotW, slotH);
          renderer.setScissor(left, bottom, slotW, slotH);
          renderer.clearDepth();
          renderer.render(scene, camera);
        });
      }

      if (isSoftwareGl) {
        timerId = setTimeout(() => {
          if (!isDisposed && isInViewport && isPageVisible) {
            rafId = requestAnimationFrame(renderFrame);
          }
        }, 24);
      } else {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    const startLoop = () => {
      if (isDisposed || !isInViewport || !isPageVisible) return;
      cancelAnimationFrame(rafId);
      if (timerId !== null) clearTimeout(timerId);
      lastFrameTime = performance.now();
      rafId = requestAnimationFrame(renderFrame);
    };

    const stopLoop = () => {
      cancelAnimationFrame(rafId);
      if (timerId !== null) clearTimeout(timerId);
    };

    // Viewport observer to trigger stagger entry reveal & pause offscreen rendering
    const intersectionObserver =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              for (const entry of entries) {
                isInViewport = entry.isIntersecting;
                if (entry.isIntersecting) {
                  syncCanvasSize();
                  if (!hasTriggeredReveal) {
                    hasTriggeredReveal = true;
                    revealStartTimestamp = performance.now();
                  }
                }
              }
              if (isInViewport) {
                startLoop();
              } else {
                stopLoop();
              }
            },
            { threshold: 0.02, rootMargin: "120px 0px" }
          )
        : null;

    if (intersectionObserver) {
      intersectionObserver.observe(sectionEl);
    } else {
      hasTriggeredReveal = true;
    }

    const onVisibilityChange = () => {
      isPageVisible = !document.hidden;
      if (isPageVisible) {
        startLoop();
      } else {
        stopLoop();
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    startLoop();

    return () => {
      isDisposed = true;
      stopLoop();
      window.clearTimeout(postEntranceMeasureId);
      window.removeEventListener("resize", syncCanvasSize);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      if (resizeObserver) resizeObserver.disconnect();
      if (intersectionObserver) intersectionObserver.disconnect();
      cleanups.forEach((fn) => fn());
      disposeSceneResources(scene);
      envTarget.dispose();
      pmremGenerator.dispose();
      renderer.dispose();
    };
  }, []);

  return <div ref={canvasMountRef} className="hero-stats-webgl-layer" aria-hidden="true" />;
};
