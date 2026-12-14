import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  MANIFESTO_STORY_SCENES,
  computeManifestoStoryState,
  createRuangTumbuhDiorama3D,
  updateRuangTumbuhDiorama3D,
  type ManifestoStoryComputedState
} from "./ruang-tumbuh-story-3d";

gsap.registerPlugin(ScrollTrigger);

declare global {
  interface Window {
    __gridoraManifestoStoryDebug?: {
      getState: () => ManifestoStoryComputedState;
      setProgress: (progress: number) => void;
      isWebGLActive: () => boolean;
    };
  }
}

function isNightModeActive(): boolean {
  if (typeof document === "undefined") return false;
  return (
    document.body.classList.contains("character-night-mode") ||
    document.documentElement.getAttribute("data-theme") === "night"
  );
}

export const ManifestoStoryThreeShowcase: React.FC = () => {
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const [webglReady, setWebglReady] = useState<boolean>(true);

  useEffect(() => {
    const sectionEl = document.getElementById("manifestoStorySection");
    const pinWrapEl = document.getElementById("manifestoStoryPinWrap");
    const hostEl = canvasHostRef.current;
    if (!sectionEl || !hostEl) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const sceneCardEls = Array.from(
      sectionEl.querySelectorAll<HTMLElement>("[data-manifesto-scene-index]")
    );
    const stepButtonEls = Array.from(
      sectionEl.querySelectorAll<HTMLButtonElement>("[data-manifesto-step-btn]")
    );
    const activeBadgeEl = sectionEl.querySelector<HTMLElement>("#manifestoActivePhaseBadge");
    const activeStepCounterEl = sectionEl.querySelector<HTMLElement>("#manifestoActiveStepCounter");
    const activeCaptionEl = sectionEl.querySelector<HTMLElement>("#manifestoActiveCaption");
    const activeFocusChipEl = sectionEl.querySelector<HTMLElement>("#manifestoActiveFocusChip");
    const progressFillEl = sectionEl.querySelector<HTMLElement>(".gridora-progress-fill");
    const progressValueEl = sectionEl.querySelector<HTMLElement>(".gridora-progress-value");

    let currentProgress = 0;
    let targetProgress = 0;
    let latestComputedState = computeManifestoStoryState(0);
    let isWebGLActive = false;

    const applyDOMState = (state: ManifestoStoryComputedState) => {
      latestComputedState = state;
      const activeSpec =
        MANIFESTO_STORY_SCENES[state.activeSceneIndex] || MANIFESTO_STORY_SCENES[0];

      sectionEl.setAttribute("data-active-story-scene", String(state.activeSceneIndex + 1));

      if (activeBadgeEl) {
        activeBadgeEl.textContent = activeSpec.phaseBadge;
      }
      if (activeStepCounterEl) {
        activeStepCounterEl.textContent = `${activeSpec.stepNumber} / 06`;
      }
      if (activeCaptionEl) {
        activeCaptionEl.textContent = activeSpec.caption;
      }
      if (activeFocusChipEl) {
        activeFocusChipEl.textContent = activeSpec.focusLabel;
      }

      if (progressFillEl) {
        progressFillEl.style.width = `${state.progressPercent}%`;
        progressFillEl.style.transform = "scaleX(1)";
      }
      if (progressValueEl) {
        progressValueEl.textContent = `${state.progressPercent}%`;
      }

      sceneCardEls.forEach((cardEl) => {
        const idx = Number(cardEl.getAttribute("data-manifesto-scene-index") || "0");
        const sceneVis = state.scenes[idx];
        if (!sceneVis) return;

        cardEl.classList.toggle("is-active", sceneVis.isActive);
        cardEl.setAttribute("aria-hidden", sceneVis.isActive ? "false" : "true");
        cardEl.style.opacity = String(sceneVis.opacity);
        cardEl.style.transform = `translate3d(0, ${sceneVis.translateY}px, 0) scale(${sceneVis.scale})`;
        cardEl.style.pointerEvents = sceneVis.isActive ? "auto" : "none";

        const phraseEls = cardEl.querySelectorAll<HTMLElement>("[data-manifesto-phrase-index]");
        phraseEls.forEach((phraseEl) => {
          const pIdx = Number(phraseEl.getAttribute("data-manifesto-phrase-index") || "0");
          const pOp = sceneVis.phraseOpacities[pIdx] ?? sceneVis.opacity;
          const pY = sceneVis.phraseTranslateYs[pIdx] ?? 0;
          phraseEl.style.opacity = String(pOp);
          phraseEl.style.transform = `translate3d(0, ${pY}px, 0)`;
        });
      });

      stepButtonEls.forEach((btnEl) => {
        const idx = Number(btnEl.getAttribute("data-manifesto-step-btn") || "0");
        const isCurrent = idx === state.activeSceneIndex;
        const isPassed = idx < state.activeSceneIndex;
        btnEl.classList.toggle("is-active", isCurrent);
        btnEl.classList.toggle("is-passed", isPassed);
        btnEl.setAttribute("aria-selected", isCurrent ? "true" : "false");
      });
    };

    // Initialize DOM to Scene 1 immediately
    applyDOMState(latestComputedState);

    // Setup step button click handlers so users can also click any scene 01..06 directly
    let scrollTriggerInstance: ScrollTrigger | null = null;
    const handleStepClick = (e: Event) => {
      const btn = e.currentTarget as HTMLButtonElement;
      const idx = Number(btn.getAttribute("data-manifesto-step-btn") || "0");
      const targetNorm =
        idx === MANIFESTO_STORY_SCENES.length - 1
          ? 0.96
          : (idx + 0.35) / MANIFESTO_STORY_SCENES.length;

      if (scrollTriggerInstance && scrollTriggerInstance.vars.pin) {
        const scrollPos =
          scrollTriggerInstance.start +
          (scrollTriggerInstance.end - scrollTriggerInstance.start) * targetNorm;
        window.scrollTo({ top: scrollPos, behavior: "smooth" });
      } else {
        targetProgress = targetNorm;
        currentProgress = targetNorm;
        applyDOMState(computeManifestoStoryState(targetNorm));
      }
    };

    stepButtonEls.forEach((btn) => btn.addEventListener("click", handleStepClick));

    // Setup GSAP ScrollTrigger for scroll-driven storytelling
    const isDesktopViewport = () => window.innerWidth >= 768;

    const createStoryScrollTrigger = () => {
      if (scrollTriggerInstance) {
        scrollTriggerInstance.kill();
        scrollTriggerInstance = null;
      }

      if (prefersReducedMotion) {
        return;
      }

      const desktopMode = isDesktopViewport();

      if (desktopMode && pinWrapEl) {
        scrollTriggerInstance = ScrollTrigger.create({
          trigger: sectionEl,
          pin: pinWrapEl,
          start: "top top+=76",
          end: "+=195%",
          scrub: 0.2,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            targetProgress = self.progress;
            currentProgress = self.progress;
            applyDOMState(computeManifestoStoryState(self.progress));
          }
        });
      } else {
        // Mobile natural scroll mode: sequential reveal as user scrolls through the section naturally
        scrollTriggerInstance = ScrollTrigger.create({
          trigger: sectionEl,
          start: "top 72%",
          end: "bottom 22%",
          scrub: 0.2,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            targetProgress = self.progress;
            currentProgress = self.progress;
            applyDOMState(computeManifestoStoryState(self.progress));
          }
        });
      }
    };

    createStoryScrollTrigger();

    // ============================================================================
    // Setup Single Reusable Three.js Scene & WebGLRenderer for "RUANG TUMBUH ANAK"
    // ============================================================================
    let renderer: THREE.WebGLRenderer | null = null;
    let pmremGenerator: THREE.PMREMGenerator | null = null;
    let envRenderTarget: THREE.WebGLRenderTarget | null = null;
    let dioramaHandles: ReturnType<typeof createRuangTumbuhDiorama3D> | null = null;
    let rafId: number | null = null;
    let isInViewport = false;
    let isDisposed = false;

    const pointer = { x: 0, y: 0 };
    const targetPointer = { x: 0, y: 0 };

    try {
      const isMobile = window.innerWidth <= 767;
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: !isMobile,
        powerPreference: "high-performance"
      });

      const gl = renderer.getContext();
      const debugInfo = gl.getExtension("WEBGL_debug_renderer_info");
      const rendererStr = debugInfo
        ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || "")
        : "";
      const isSoftwareGL = /SwiftShader|llvmpipe|Software/i.test(rendererStr);

      const maxDpr = isSoftwareGL ? 1.0 : isMobile ? 1.25 : 1.5;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 0.96;

      const width = Math.max(280, hostEl.clientWidth || 520);
      const height = Math.max(260, hostEl.clientHeight || 420);
      renderer.setSize(width, height, false);

      renderer.domElement.className = "manifesto-story-webgl-canvas";
      renderer.domElement.setAttribute("aria-label", "Ekosistem 3D Ruang Tumbuh Anak SDN Sumberejo 04");
      hostEl.innerHTML = "";
      hostEl.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 45);
      camera.position.set(...latestComputedState.cameraPosition);
      camera.lookAt(...latestComputedState.cameraTarget);

      pmremGenerator = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      envRenderTarget = pmremGenerator.fromScene(roomEnv, 0.04);
      scene.environment = envRenderTarget.texture;
      scene.environmentIntensity = 0.55;
      roomEnv.dispose();

      // Natural ambient + warm golden directional morning light
      const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x3f6212, 0.82);
      scene.add(hemiLight);

      const keySunLight = new THREE.DirectionalLight(0xfffbeb, 1.38);
      keySunLight.position.set(3.6, 5.2, 3.4);
      scene.add(keySunLight);

      const sunriseBackLight = new THREE.PointLight(0xf59e0b, 1.1, 9);
      sunriseBackLight.position.set(0.15, 1.4, -1.3);
      scene.add(sunriseBackLight);

      const emeraldFillLight = new THREE.DirectionalLight(0x6ee7b7, 0.45);
      emeraldFillLight.position.set(-3.4, 2.2, -2.0);
      scene.add(emeraldFillLight);

      dioramaHandles = createRuangTumbuhDiorama3D({
        isMobile,
        nightMode: isNightModeActive()
      });
      scene.add(dioramaHandles.root);

      sectionEl.classList.add("manifesto-3d-ready");
      isWebGLActive = true;
      setWebglReady(true);

      const currentCamPos = new THREE.Vector3(...latestComputedState.cameraPosition);
      const currentCamTarget = new THREE.Vector3(...latestComputedState.cameraTarget);
      const desiredCamPos = new THREE.Vector3();
      const desiredCamTarget = new THREE.Vector3();

      const coolMorningColor = new THREE.Color(0xf8fafc);
      const warmGoldenColor = new THREE.Color(0xfde68a);
      const nightMoonColor = new THREE.Color(0x93c5fd);

      const clock = new THREE.Clock();
      let lastRenderMs = 0;
      const minFrameIntervalMs = isSoftwareGL ? 42 : 16;

      const renderFrame = (nowMs: number) => {
        if (isDisposed || !renderer || !dioramaHandles || !isInViewport || document.hidden) {
          rafId = null;
          return;
        }
        rafId = window.requestAnimationFrame(renderFrame);

        if (nowMs - lastRenderMs < minFrameIntervalMs) return;
        lastRenderMs = nowMs;

        const elapsed = prefersReducedMotion ? 0 : clock.getElapsedTime();

        // Smooth pointer interpolation
        pointer.x += (targetPointer.x - pointer.x) * 0.08;
        pointer.y += (targetPointer.y - pointer.y) * 0.08;

        // Smooth scroll progress interpolation
        currentProgress += (targetProgress - currentProgress) * 0.16;

        const state = latestComputedState;

        // Interpolate camera position & lookAt smoothly according to active scene
        desiredCamPos.set(...state.cameraPosition);
        desiredCamTarget.set(...state.cameraTarget);
        currentCamPos.lerp(desiredCamPos, 0.12);
        currentCamTarget.lerp(desiredCamTarget, 0.12);

        camera.position.set(
          currentCamPos.x + pointer.x * 0.18,
          currentCamPos.y + pointer.y * 0.12,
          currentCamPos.z
        );
        camera.lookAt(currentCamTarget.x, currentCamTarget.y, currentCamTarget.z);

        // Adapt lighting for Scene 4 ("Pembiasaan adab pagi") warm golden sunrise & Night Mode
        const nightActive = isNightModeActive();
        const warmBlend = state.weights.warmLightBlend;
        if (nightActive) {
          keySunLight.color.copy(nightMoonColor).lerp(warmGoldenColor, warmBlend * 0.78);
          keySunLight.intensity = 1.15 + warmBlend * 0.75;
          hemiLight.intensity = 0.68 + warmBlend * 0.25;
        } else {
          keySunLight.color.copy(coolMorningColor).lerp(warmGoldenColor, warmBlend);
          keySunLight.intensity = 1.35 + warmBlend * 0.65;
          hemiLight.intensity = 0.82 + warmBlend * 0.22;
        }
        sunriseBackLight.intensity = 0.35 + state.weights.sunElevation * 1.8;

        updateRuangTumbuhDiorama3D(dioramaHandles, state, elapsed, pointer);
        renderer.render(scene, camera);
      };

      const startLoop = () => {
        if (isDisposed || !isInViewport || document.hidden) return;
        if (rafId !== null) window.cancelAnimationFrame(rafId);
        rafId = window.requestAnimationFrame(renderFrame);
      };

      const stopLoop = () => {
        if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
      };

      // Render initial frame immediately so canvas is populated before scrolling
      updateRuangTumbuhDiorama3D(dioramaHandles, latestComputedState, 0, pointer);
      renderer.render(scene, camera);

      let cachedHostRect: DOMRect | null = null;

      const handlePointerEnter = () => {
        cachedHostRect = hostEl.getBoundingClientRect();
      };

      const handlePointerMove = (e: MouseEvent) => {
        if (prefersReducedMotion || !isInViewport) return;
        const rect = cachedHostRect || hostEl.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
        targetPointer.x = Math.max(-1, Math.min(1, nx));
        targetPointer.y = Math.max(-1, Math.min(1, ny));
      };

      const handlePointerLeave = () => {
        cachedHostRect = null;
        targetPointer.x = 0;
        targetPointer.y = 0;
      };

      sectionEl.addEventListener("mouseenter", handlePointerEnter, { passive: true });
      sectionEl.addEventListener("mousemove", handlePointerMove, { passive: true });
      sectionEl.addEventListener("mouseleave", handlePointerLeave, { passive: true });

      const handleResize = () => {
        if (!renderer || !hostEl) return;
        cachedHostRect = hostEl.getBoundingClientRect();
        const w = Math.max(280, hostEl.clientWidth || 520);
        const h = Math.max(260, hostEl.clientHeight || 420);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      };

      window.addEventListener("resize", handleResize, { passive: true });

      const onVisibilityChange = () => {
        if (!document.hidden && isInViewport) {
          startLoop();
        } else {
          stopLoop();
        }
      };
      document.addEventListener("visibilitychange", onVisibilityChange);

      const intersectionObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            isInViewport = entry.isIntersecting;
            if (entry.isIntersecting) {
              cachedHostRect = hostEl.getBoundingClientRect();
            }
          });
          if (isInViewport) {
            startLoop();
          } else {
            stopLoop();
          }
        },
        { threshold: 0.02, rootMargin: "150px 0px" }
      );
      intersectionObserver.observe(sectionEl);

      window.__gridoraManifestoStoryDebug = {
        getState: () => latestComputedState,
        setProgress: (prog: number) => {
          targetProgress = prog;
          currentProgress = prog;
          const nextState = computeManifestoStoryState(prog);
          applyDOMState(nextState);
          if (dioramaHandles && renderer) {
            camera.position.set(...nextState.cameraPosition);
            camera.lookAt(...nextState.cameraTarget);
            updateRuangTumbuhDiorama3D(dioramaHandles, nextState, 0.5, pointer);
            renderer.render(scene, camera);
          }
        },
        isWebGLActive: () => isWebGLActive
      };

      return () => {
        isDisposed = true;
        stopLoop();
        intersectionObserver.disconnect();
        document.removeEventListener("visibilitychange", onVisibilityChange);
        window.removeEventListener("resize", handleResize);
        sectionEl.removeEventListener("mouseenter", handlePointerEnter);
        sectionEl.removeEventListener("mousemove", handlePointerMove);
        sectionEl.removeEventListener("mouseleave", handlePointerLeave);
        stepButtonEls.forEach((btn) => btn.removeEventListener("click", handleStepClick));
        if (scrollTriggerInstance) scrollTriggerInstance.kill();
        if (dioramaHandles) dioramaHandles.dispose();
        if (envRenderTarget) envRenderTarget.dispose();
        if (pmremGenerator) pmremGenerator.dispose();
        if (renderer) renderer.dispose();
      };
    } catch {
      isWebGLActive = false;
      setWebglReady(false);
      sectionEl.classList.remove("manifesto-3d-ready");
      window.__gridoraManifestoStoryDebug = {
        getState: () => latestComputedState,
        setProgress: (prog: number) => {
          targetProgress = prog;
          currentProgress = prog;
          applyDOMState(computeManifestoStoryState(prog));
        },
        isWebGLActive: () => false
      };
      return () => {
        stepButtonEls.forEach((btn) => btn.removeEventListener("click", handleStepClick));
        if (scrollTriggerInstance) scrollTriggerInstance.kill();
      };
    }
  }, []);

  return (
    <div
      ref={canvasHostRef}
      className={`manifesto-story-canvas-host ${webglReady ? "is-webgl-ready" : "is-webgl-fallback"}`}
      data-webgl-ready={webglReady ? "true" : "false"}
    />
  );
};
