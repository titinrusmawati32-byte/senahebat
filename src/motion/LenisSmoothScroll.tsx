import React, { useEffect } from "react";
import Lenis from "lenis";
import {
  DEFAULT_ANCHOR_HEADER_OFFSET_PX,
  resolveAnchorScrollTarget,
  resolveLenisActivation
} from "./lenisScrollLogic";

export interface SdnScrollToOptions {
  offset?: number;
  duration?: number;
  immediate?: boolean;
}

declare global {
  interface Window {
    __sdnLenis?: Lenis | null;
    __sdnScrollTo?: (target: number | string | HTMLElement, options?: SdnScrollToOptions) => void;
    __sdnScrollToTop?: (options?: SdnScrollToOptions) => void;
  }
}

let activeSingleton: Lenis | null = null;

function destroySingleton() {
  if (activeSingleton) {
    try {
      activeSingleton.destroy();
    } catch {
      // Safe teardown
    }
    activeSingleton = null;
  }
  if (typeof window !== "undefined") {
    window.__sdnLenis = null;
  }
}

function isScrollLockedByOverlay(): boolean {
  if (typeof document === "undefined") return false;
  return Boolean(
    document.querySelector(".modal-overlay.show, .modal-overlay.active") ||
      document.body.classList.contains("nav-open")
  );
}

function resolvePixelTarget(target: number | string | HTMLElement, offsetPx: number): number {
  if (typeof target === "number") {
    return Math.max(0, target + offsetPx);
  }
  const el =
    typeof target === "string"
      ? document.getElementById(target.replace(/^#/, "")) || document.querySelector<HTMLElement>(target)
      : target;
  if (!el) return 0;
  const rect = el.getBoundingClientRect();
  return Math.max(0, rect.top + (window.scrollY || window.pageYOffset || 0) + offsetPx);
}

/**
 * Global Singleton Lenis Smooth Scroll Controller
 *
 * - Pure Lenis with autoRaf: true (zero GSAP dependency or ticker coupling).
 * - Single global instance guarded against duplicate creation & memory leaks.
 * - Respects prefers-reduced-motion dynamically and preserves native touch momentum on mobile.
 * - Routes anchor links, initial URL hashes, and back-to-top actions without browser conflicts.
 */
export const LenisSmoothScroll: React.FC = () => {
  useEffect(() => {
    if (typeof window === "undefined" || typeof document === "undefined") return;

    const reducedMotionQuery = window.matchMedia?.("(prefers-reduced-motion: reduce)") || null;
    const coarsePointerQuery = window.matchMedia?.("(pointer: coarse)") || null;

    let currentMode: string | null = null;

    const syncOverlayLock = () => {
      if (!activeSingleton) return;
      if (isScrollLockedByOverlay()) {
        activeSingleton.stop();
      } else {
        activeSingleton.start();
      }
    };

    const syncLenisLifecycle = () => {
      const prefersReducedMotion = Boolean(
        window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches
      );
      const isCoarsePointer = Boolean(window.matchMedia?.("(pointer: coarse)")?.matches);
      const viewportWidth = window.innerWidth || 1440;
      const plan = resolveLenisActivation(viewportWidth, prefersReducedMotion, isCoarsePointer);

      document.documentElement.dataset.lenisState = plan.mode;

      if (!plan.enabled || !plan.options) {
        currentMode = plan.mode;
        destroySingleton();
        return;
      }

      // Already running with a valid singleton instance — just refresh bounds
      if (activeSingleton && currentMode === plan.mode) {
        activeSingleton.resize();
        syncOverlayLock();
        return;
      }

      // Guarantee strictly one instance
      destroySingleton();
      currentMode = plan.mode;

      const instance = new Lenis({
        autoRaf: plan.options.autoRaf,
        duration: plan.options.duration,
        smoothWheel: plan.options.smoothWheel,
        syncTouch: plan.options.syncTouch,
        wheelMultiplier: plan.options.wheelMultiplier,
        touchMultiplier: plan.options.touchMultiplier,
        infinite: plan.options.infinite,
        prevent: (node) => {
          if (!node || !(node instanceof HTMLElement)) return false;
          if (node.closest("[data-lenis-prevent], .modal-overlay, .modal-box, .mobile-drawer")) {
            return true;
          }
          return false;
        }
      });

      activeSingleton = instance;
      window.__sdnLenis = instance;
      syncOverlayLock();
    };

    const scrollToTarget = (
      target: number | string | HTMLElement,
      options: SdnScrollToOptions = {}
    ) => {
      const prefersReducedMotion = Boolean(
        window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches
      );
      const offset = typeof options.offset === "number" ? options.offset : 0;
      const duration = typeof options.duration === "number" ? options.duration : 1.2;
      const immediate = Boolean(options.immediate || prefersReducedMotion);
      const top = resolvePixelTarget(target, offset);

      if (activeSingleton) {
        // Ensure scroll is resumed when triggered from closing drawer/menu
        if (!isScrollLockedByOverlay()) {
          activeSingleton.start();
        }
        activeSingleton.scrollTo(top, {
          duration: immediate ? 0 : duration,
          immediate,
          force: true
        });
        return;
      }

      window.scrollTo({
        top,
        behavior: immediate ? "auto" : "smooth"
      });
    };

    const scrollToTop = (options: SdnScrollToOptions = {}) => {
      scrollToTarget(0, { offset: 0, duration: options.duration ?? 1.2, immediate: options.immediate });
    };

    window.__sdnScrollTo = scrollToTarget;
    window.__sdnScrollToTop = scrollToTop;

    // Initial lifecycle sync
    syncLenisLifecycle();

    // Pause/resume cleanly when modals or mobile nav drawer toggle
    const overlayObserver = new MutationObserver(syncOverlayLock);
    overlayObserver.observe(document.body, {
      attributes: true,
      attributeFilter: ["class"],
      subtree: true
    });

    // Global fallback click handler for back-to-top controls and dynamic anchors not handled by main.js
    const onDocumentClick = (ev: MouseEvent) => {
      if (ev.defaultPrevented) return;
      const target = ev.target as HTMLElement | null;
      if (!target) return;

      const backToTopBtn = target.closest<HTMLElement>("[data-back-to-top], .back-to-top, #backToTop");
      if (backToTopBtn) {
        ev.preventDefault();
        scrollToTop();
        return;
      }

      const link = target.closest<HTMLAnchorElement>(
        'a[href*="#"]:not([href="#"]):not([href="#!"]):not([data-cta-morph]):not([onclick*="Modal"])'
      );
      if (!link) return;

      // Ignore external links to other pages
      const rawHref = link.getAttribute("href") || "";
      if (rawHref.startsWith("http") || rawHref.startsWith("mailto:") || rawHref.startsWith("tel:")) {
        return;
      }
      if (!rawHref.startsWith("#") && !rawHref.startsWith("index.html#") && !rawHref.startsWith("/#")) {
        return;
      }

      const plan = resolveAnchorScrollTarget(rawHref, DEFAULT_ANCHOR_HEADER_OFFSET_PX);
      if (!plan.valid) return;

      const destEl = document.getElementById(plan.targetId);
      if (!plan.isBackToTop && !destEl) return;

      ev.preventDefault();

      // Close mobile drawer if open so body unlock happens immediately before scrolling
      if (document.body.classList.contains("nav-open")) {
        document.body.classList.remove("nav-open");
        document.getElementById("mobileDrawer")?.classList.remove("open");
        document.getElementById("mobileDrawerBackdrop")?.classList.remove("open");
        document.getElementById("hamburgerBtn")?.setAttribute("aria-expanded", "false");
        syncOverlayLock();
      }

      if (plan.isBackToTop) {
        scrollToTop();
      } else if (destEl) {
        scrollToTarget(destEl, { offset: plan.offsetPx, duration: 1.2 });
      }

      if (window.history?.pushState) {
        window.history.pushState(null, "", `#${plan.targetId}`);
      }
    };

    // Keyboard accessibility: ensure Home / End work smoothly alongside native Arrow/PageDown/PageUp/Space
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.defaultPrevented || ev.metaKey || ev.ctrlKey || ev.altKey) return;
      const activeEl = document.activeElement as HTMLElement | null;
      if (
        activeEl &&
        (activeEl.tagName === "INPUT" ||
          activeEl.tagName === "TEXTAREA" ||
          activeEl.tagName === "SELECT" ||
          activeEl.isContentEditable)
      ) {
        return;
      }
      if (isScrollLockedByOverlay()) return;

      if (ev.key === "Home" && activeSingleton) {
        ev.preventDefault();
        scrollToTop({ duration: 0.9 });
      } else if (ev.key === "End" && activeSingleton) {
        ev.preventDefault();
        const maxScroll = Math.max(
          0,
          document.documentElement.scrollHeight - (window.innerHeight || 0)
        );
        scrollToTarget(maxScroll, { duration: 1.0 });
      }
    };

    let resizeTimer = 0;
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(syncLenisLifecycle, 180);
    };

    const onMediaChange = () => {
      syncLenisLifecycle();
    };

    document.addEventListener("click", onDocumentClick, false);
    window.addEventListener("keydown", onKeyDown, false);
    window.addEventListener("resize", onResize, { passive: true });
    reducedMotionQuery?.addEventListener?.("change", onMediaChange);
    coarsePointerQuery?.addEventListener?.("change", onMediaChange);

    return () => {
      window.clearTimeout(resizeTimer);
      document.removeEventListener("click", onDocumentClick, false);
      window.removeEventListener("keydown", onKeyDown, false);
      window.removeEventListener("resize", onResize);
      reducedMotionQuery?.removeEventListener?.("change", onMediaChange);
      coarsePointerQuery?.removeEventListener?.("change", onMediaChange);
      overlayObserver.disconnect();
      destroySingleton();
      delete window.__sdnScrollTo;
      delete window.__sdnScrollToTop;
      delete document.documentElement.dataset.lenisState;
    };
  }, []);

  return null;
};
