import React, { useEffect, useRef, useState } from "react";
import { isWebGLAvailable } from "./performance-manager";
import { createExperienceCore } from "./experience-core";
import { bindPublicSections3DInteractions } from "./interaction-manager";

export const HeroThreeCanvas: React.FC = () => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglSupported, setWebglSupported] = useState<boolean>(true);
  const [activeMode, setActiveMode] = useState<"morning" | "afternoon">("morning");

  useEffect(() => {
    const mountEl = mountRef.current;
    if (!mountEl) return;

    const heroEl = document.getElementById("beranda") || mountEl.parentElement;
    if (!heroEl) return;

    if (!isWebGLAvailable()) {
      setWebglSupported(false);
      const cleanupFallbackDom = bindPublicSections3DInteractions({
        enableMouseTilt: false
      });
      return () => {
        cleanupFallbackDom();
      };
    }

    let isUnmounted = false;
    let cleanupThree: (() => void) | null = null;

    // Lazy-initialize ExperienceCore right after initial frame so first paint remains instant
    const initTimer = window.setTimeout(() => {
      if (isUnmounted || !mountRef.current) return;

      try {
        const core = createExperienceCore(mountRef.current, heroEl);
        if (!core) {
          setWebglSupported(false);
          return;
        }

        const initialIsNight = heroEl.getAttribute("data-hero-mode") === "afternoon";
        setActiveMode(initialIsNight ? "afternoon" : "morning");

        // Expose diagnostic state attributes for automated verification
        mountRef.current.setAttribute("data-three-ready", "true");
        mountRef.current.setAttribute("data-three-tier", core.profile.tier);
        mountRef.current.setAttribute("data-three-mode", initialIsNight ? "afternoon" : "morning");

        // Observe Hero Morning / Night Mode switches
        const syncHeroMode = () => {
          const isNight =
            heroEl.getAttribute("data-hero-mode") === "afternoon" ||
            document.body.getAttribute("data-hero-mode") === "afternoon";
          setActiveMode(isNight ? "afternoon" : "morning");
          core.animRunner.setNightMode(isNight);
          mountRef.current?.setAttribute(
            "data-three-mode",
            isNight ? "afternoon" : "morning"
          );
        };

        const modeObserver = new MutationObserver(syncHeroMode);
        modeObserver.observe(heroEl, {
          attributes: true,
          attributeFilter: ["data-hero-mode"]
        });
        modeObserver.observe(document.body, {
          attributes: true,
          attributeFilter: ["data-hero-mode"]
        });

        // Trigger smooth 3D depth transition pulse when clicking top nav links
        const onNavClick = (ev: MouseEvent) => {
          const target = ev.target as HTMLElement | null;
          if (target && target.closest(".nav-link, .btn-gridora-ghost")) {
            core.animRunner.triggerMenuTransitionPulse();
          }
        };
        document.addEventListener("click", onNavClick, { passive: true });

        // Responsive resize handler
        let resizeRaf = 0;
        const onResize = () => {
          cancelAnimationFrame(resizeRaf);
          resizeRaf = requestAnimationFrame(() => {
            if (!mountRef.current) return;
            const rect = heroEl.getBoundingClientRect();
            core.sceneCtx.resize(
              rect.width || window.innerWidth,
              rect.height || window.innerHeight
            );
          });
        };
        window.addEventListener("resize", onResize, { passive: true });

        cleanupThree = () => {
          cancelAnimationFrame(resizeRaf);
          window.removeEventListener("resize", onResize);
          document.removeEventListener("click", onNavClick);
          modeObserver.disconnect();
          core.dispose();
        };
      } catch {
        setWebglSupported(false);
      }
    }, 40);

    return () => {
      isUnmounted = true;
      clearTimeout(initTimer);
      if (cleanupThree) {
        cleanupThree();
        cleanupThree = null;
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className={`gridora-three-hero-stage mode-${activeMode}`}
      data-testid="hero-three-stage"
      aria-hidden="true"
    >
      {!webglSupported && (
        <div className="gridora-three-css-fallback" data-testid="hero-three-fallback">
          <span className="fallback-orb fallback-orb-left" />
          <span className="fallback-orb fallback-orb-right" />
        </div>
      )}
    </div>
  );
};
