import React, { useEffect, useRef, useState, useCallback } from "react";
import {
  DEFAULT_RAIN_CYCLE_CONFIG,
  DEFAULT_LIGHTNING_CONFIG,
  getRainCycleState,
  getRaindropCount,
  getLightningNextDelay,
  getLightningIntensity,
  generateLightningBolt,
  getSkyAmbientGlowAlpha,
  RAIN_LAYERS,
  RainLayerProfile,
  LightningBolt
} from "./nightWeatherConfig";

interface Raindrop {
  x: number;
  y: number;
  layer: RainLayerProfile;
  speed: number;
  length: number;
  baseAlpha: number;
  slantRatio: number;
  active: boolean;
}

export const NightWeatherCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isNightMode, setIsNightMode] = useState<boolean>(() => {
    if (typeof document === "undefined") return false;
    const heroEl = document.getElementById("beranda");
    return heroEl?.getAttribute("data-hero-mode") === "afternoon";
  });

  // Track hero mode changes smoothly
  useEffect(() => {
    const heroEl = document.getElementById("beranda");
    if (!heroEl) return;

    const checkMode = () => {
      const mode = heroEl.getAttribute("data-hero-mode");
      const isAfternoon = mode === "afternoon";
      setIsNightMode((prev) => (prev !== isAfternoon ? isAfternoon : prev));
    };

    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (
          mutation.type === "attributes" &&
          mutation.attributeName === "data-hero-mode"
        ) {
          checkMode();
        }
      }
    });

    observer.observe(heroEl, { attributes: true });

    // Also observe body for data-hero-mode
    const bodyObserver = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (
          mutation.type === "attributes" &&
          mutation.attributeName === "data-hero-mode"
        ) {
          checkMode();
        }
      }
    });
    bodyObserver.observe(document.body, { attributes: true });

    // Initial check
    checkMode();

    return () => {
      observer.disconnect();
      bodyObserver.disconnect();
    };
  }, []);

  // Canvas weather animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let animationFrameId: number | null = null;
    let isVisible = !document.hidden;
    let dpr = window.devicePixelRatio || 1;
    let cssWidth = 0;
    let cssHeight = 0;

    // Simulation timing state
    let startTime: number | null = null;
    let raindrops: Raindrop[] = [];
    let currentBolt: LightningBolt | null = null;
    let flashStartTime = 0;
    let flashDuration = 0;
    let nextLightningTime =
      performance.now() + getLightningNextDelay(DEFAULT_LIGHTNING_CONFIG);

    // Fade factor when transitioning in/out of night mode
    let transitionFade = isNightMode ? 1.0 : 0.0;
    const transitionSpeed = 0.045; // ~22 frames (~350ms)

    const updateCanvasDimensions = () => {
      const parent = canvas.parentElement;
      if (!parent) return;

      const rect = parent.getBoundingClientRect();
      cssWidth = Math.max(320, rect.width || window.innerWidth);
      cssHeight = Math.max(300, rect.height || 600);

      dpr = Math.min(2, window.devicePixelRatio || 1); // Cap DPR at 2 for performance
      canvas.width = Math.floor(cssWidth * dpr);
      canvas.height = Math.floor(cssHeight * dpr);

      // Re-initialize particles to fit dimensions
      const isMobile = window.innerWidth < 768;
      const reduceMotion =
        window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ??
        false;
      const count = getRaindropCount(cssWidth, cssHeight, isMobile, reduceMotion);

      raindrops = [];
      for (let i = 0; i < count; i++) {
        // Distribute layers evenly (layer 0: 45%, layer 1: 35%, layer 2: 20%)
        const rand = Math.random();
        const layerIdx = rand < 0.45 ? 0 : rand < 0.8 ? 1 : 2;
        const layer = RAIN_LAYERS[layerIdx];

        const speed =
          layer.minSpeed + Math.random() * (layer.maxSpeed - layer.minSpeed);
        const length =
          layer.minLength +
          Math.random() * (layer.maxLength - layer.minLength);
        const baseAlpha =
          layer.baseAlphaMin +
          Math.random() * (layer.baseAlphaMax - layer.baseAlphaMin);

        raindrops.push({
          x: Math.random() * (cssWidth + 140) - 70,
          y: Math.random() * (cssHeight + 60) - 60,
          layer,
          speed,
          length,
          baseAlpha,
          slantRatio: layer.slantRatio,
          active: true
        });
      }
    };

    updateCanvasDimensions();

    const handleResize = () => {
      updateCanvasDimensions();
    };
    window.addEventListener("resize", handleResize, { passive: true });

    const handleVisibilityChange = () => {
      isVisible = !document.hidden;
      if (isVisible && isNightMode && !animationFrameId) {
        lastFrameTime = performance.now();
        animationFrameId = requestAnimationFrame(renderLoop);
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    let lastFrameTime = performance.now();

    const renderLoop = (now: number) => {
      if (!isVisible) {
        animationFrameId = null;
        return;
      }

      // Smoothly transition fade when switching between Day and Night
      if (isNightMode) {
        transitionFade = Math.min(1.0, transitionFade + transitionSpeed);
      } else {
        transitionFade = Math.max(0.0, transitionFade - transitionSpeed);
      }

      // If fully invisible in Day Mode, stop loop until mode changes
      if (transitionFade <= 0.001) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        animationFrameId = null;
        return;
      }

      const deltaMs = Math.min(64, now - lastFrameTime);
      lastFrameTime = now;

      if (!startTime) {
        startTime = now;
      }

      const elapsedSeconds = (now - startTime) / 1000;
      const cycleState = getRainCycleState(elapsedSeconds, DEFAULT_RAIN_CYCLE_CONFIG);
      const effectiveRainIntensity = cycleState.intensity * transitionFade;

      // Clear previous frame
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      ctx.save();
      ctx.scale(dpr, dpr);

      // ==========================================
      // 1. LIGHTNING FLASH & SKY ILLUMINATION
      // ==========================================
      if (transitionFade > 0.5) {
        if (!currentBolt && now >= nextLightningTime) {
          // Trigger random strike
          currentBolt = generateLightningBolt(cssWidth, cssHeight);
          flashStartTime = now;
          flashDuration = 220 + Math.random() * 120; // 220ms - 340ms
          nextLightningTime =
            now + getLightningNextDelay(DEFAULT_LIGHTNING_CONFIG);
        }

        if (currentBolt) {
          const flashElapsed = now - flashStartTime;
          const flashIntensity = getLightningIntensity(
            flashElapsed,
            flashDuration
          );

          if (flashIntensity > 0) {
            // A. Diffuse sky ambient glow overlay (subtle, non-jarring)
            const skyAlpha =
              getSkyAmbientGlowAlpha(flashIntensity) * transitionFade;
            if (skyAlpha > 0.01) {
              const grad = ctx.createRadialGradient(
                currentBolt.originX,
                0,
                20,
                currentBolt.originX,
                cssHeight * 0.4,
                cssWidth * 0.8
              );
              grad.addColorStop(0, `rgba(224, 242, 254, ${skyAlpha * 1.1})`);
              grad.addColorStop(0.4, `rgba(186, 230, 253, ${skyAlpha * 0.75})`);
              grad.addColorStop(1, `rgba(147, 197, 253, 0)`);

              ctx.fillStyle = grad;
              ctx.fillRect(0, 0, cssWidth, cssHeight);
            }

            // B. Lightning bolt main branch & sub-branches
            const boltAlpha = flashIntensity * currentBolt.peakAlpha * transitionFade;
            if (boltAlpha > 0.05) {
              ctx.lineCap = "round";
              ctx.lineJoin = "round";

              // 1. Soft atmospheric outer corona
              ctx.strokeStyle = `rgba(186, 230, 253, ${boltAlpha * 0.38})`;
              ctx.lineWidth = 5.5;
              ctx.beginPath();
              currentBolt.mainSegments.forEach((seg, idx) => {
                if (idx === 0) ctx.moveTo(seg.from.x, seg.from.y);
                ctx.lineTo(seg.to.x, seg.to.y);
              });
              ctx.stroke();

              // 2. High-energy core
              ctx.strokeStyle = `rgba(255, 255, 255, ${boltAlpha * 0.95})`;
              ctx.lineWidth = 2.0;
              ctx.beginPath();
              currentBolt.mainSegments.forEach((seg, idx) => {
                if (idx === 0) ctx.moveTo(seg.from.x, seg.from.y);
                ctx.lineTo(seg.to.x, seg.to.y);
              });
              ctx.stroke();

              // 3. Subsidiary branches
              if (currentBolt.branchSegments.length > 0) {
                ctx.strokeStyle = `rgba(219, 234, 254, ${boltAlpha * 0.65})`;
                ctx.lineWidth = 1.1;
                ctx.beginPath();
                currentBolt.branchSegments.forEach((seg) => {
                  ctx.moveTo(seg.from.x, seg.from.y);
                  ctx.lineTo(seg.to.x, seg.to.y);
                });
                ctx.stroke();
              }
            }
          } else {
            currentBolt = null;
          }
        }
      }

      // ==========================================
      // 2. MULTI-LAYER RAINDROP SYSTEM
      // ==========================================
      // Draw raindrops grouped by depth layer for clean rendering
      for (const drop of raindrops) {
        // Move diagonally top to bottom
        const speedFactor = deltaMs / 16.67; // normalized to 60fps
        drop.y += drop.speed * speedFactor;
        drop.x += drop.speed * drop.slantRatio * speedFactor;

        // Reset droplets when they leave bottom or right side
        if (drop.y > cssHeight + 40 || drop.x > cssWidth + 60) {
          if (effectiveRainIntensity > 0.01) {
            // Respawn above canvas
            drop.y = -drop.length - Math.random() * 50;
            drop.x = Math.random() * (cssWidth + 120) - 60;
            drop.active = true;
          } else {
            drop.active = false;
          }
        }

        // Render active droplet
        if (drop.active && effectiveRainIntensity > 0.005) {
          const finalAlpha = drop.baseAlpha * effectiveRainIntensity;

          // Diagonal line endpoints
          const tailX = drop.x - drop.length * drop.slantRatio;
          const tailY = drop.y - drop.length;

          ctx.beginPath();
          ctx.moveTo(tailX, tailY);
          ctx.lineTo(drop.x, drop.y);

          // Translucent bluish-white gradient along droplet
          const dropGrad = ctx.createLinearGradient(
            tailX,
            tailY,
            drop.x,
            drop.y
          );
          dropGrad.addColorStop(0, `rgba(191, 219, 254, 0)`);
          dropGrad.addColorStop(
            0.6,
            `rgba(219, 234, 254, ${finalAlpha * 0.65})`
          );
          dropGrad.addColorStop(1, `rgba(255, 255, 255, ${finalAlpha})`);

          ctx.strokeStyle = dropGrad;
          ctx.lineWidth = drop.layer.lineWidth;
          ctx.lineCap = "round";
          ctx.stroke();

          // Subtle splash ripple at bottom ground plane for foreground layer
          if (
            drop.layer.layerIndex === 2 &&
            drop.y >= cssHeight - 18 &&
            drop.y <= cssHeight + 4 &&
            finalAlpha > 0.35
          ) {
            const splashRadius = (drop.y - (cssHeight - 18)) * 0.45;
            ctx.beginPath();
            ctx.ellipse(
              drop.x,
              cssHeight - 4,
              splashRadius * 1.8,
              splashRadius * 0.6,
              0,
              0,
              Math.PI * 2
            );
            ctx.strokeStyle = `rgba(224, 242, 254, ${finalAlpha * 0.35})`;
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }
        }
      }

      ctx.restore();

      // Continue animation loop
      animationFrameId = requestAnimationFrame(renderLoop);
    };

    // Start loop if in night mode
    if (isNightMode) {
      lastFrameTime = performance.now();
      animationFrameId = requestAnimationFrame(renderLoop);
    }

    return () => {
      window.removeEventListener("resize", handleResize);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
      }
    };
  }, [isNightMode]);

  return (
    <canvas
      ref={canvasRef}
      id="nightWeatherCanvas"
      className="night-weather-canvas"
      aria-hidden="true"
    />
  );
};
