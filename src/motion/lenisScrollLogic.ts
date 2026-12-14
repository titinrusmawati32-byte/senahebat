/**
 * Pure Configuration & Navigation Logic for Global Lenis Smooth Scroll
 * Decoupled from DOM/GSAP for deterministic unit testing and strict singleton lifecycle.
 */

export interface LenisBaseOptions {
  autoRaf: boolean;
  duration: number;
  smoothWheel: boolean;
  syncTouch: boolean;
  wheelMultiplier: number;
  touchMultiplier: number;
  infinite: boolean;
}

export type LenisMode = "desktop-smooth" | "tablet-smooth" | "native-touch" | "reduced-motion";

export interface LenisActivationPlan {
  enabled: boolean;
  mode: LenisMode;
  options: LenisBaseOptions | null;
}

export interface AnchorScrollPlan {
  valid: boolean;
  targetId: string;
  isBackToTop: boolean;
  offsetPx: number;
}

export const LENIS_BASE_OPTIONS: Readonly<LenisBaseOptions> = Object.freeze({
  autoRaf: true,
  duration: 1.2,
  smoothWheel: true,
  syncTouch: false,
  wheelMultiplier: 1,
  touchMultiplier: 1,
  infinite: false
});

export const DEFAULT_ANCHOR_HEADER_OFFSET_PX = -84;

/**
 * Determines whether Lenis smooth scrolling should be active for the current
 * viewport, pointer modality, and accessibility preference.
 *
 * - Reduced motion: strictly disabled (native browser scroll).
 * - Mobile / touch-primary small screens (< 768px or coarse pointer on < 1024px):
 *   strictly preserves native touch momentum scrolling.
 * - Desktop & responsive tablet: enables single global Lenis with syncTouch: false
 *   so touch momentum is never hijacked on hybrid touch devices.
 */
export function resolveLenisActivation(
  viewportWidth: number,
  prefersReducedMotion: boolean,
  isCoarsePointer: boolean = false
): LenisActivationPlan {
  if (prefersReducedMotion) {
    return {
      enabled: false,
      mode: "reduced-motion",
      options: null
    };
  }

  const safeWidth = Number.isFinite(viewportWidth) && viewportWidth > 0 ? viewportWidth : 1440;

  // Preserve comfortable, stable native touch momentum on smartphones & touch-only tablets
  if (safeWidth < 768 || (isCoarsePointer && safeWidth < 1024)) {
    return {
      enabled: false,
      mode: "native-touch",
      options: null
    };
  }

  return {
    enabled: true,
    mode: safeWidth >= 1024 ? "desktop-smooth" : "tablet-smooth",
    options: { ...LENIS_BASE_OPTIONS }
  };
}

/**
 * Resolves an anchor href (e.g. "#profil", "#beranda", "#top") into a clean
 * scroll target plan, distinguishing top-of-page back-to-top anchors from section anchors.
 */
export function resolveAnchorScrollTarget(
  href: string | null | undefined,
  headerOffsetPx: number = DEFAULT_ANCHOR_HEADER_OFFSET_PX
): AnchorScrollPlan {
  if (!href || typeof href !== "string") {
    return { valid: false, targetId: "", isBackToTop: false, offsetPx: headerOffsetPx };
  }

  const trimmed = href.trim();
  const hashIndex = trimmed.indexOf("#");
  if (hashIndex === -1) {
    return { valid: false, targetId: "", isBackToTop: false, offsetPx: headerOffsetPx };
  }

  const targetId = trimmed.slice(hashIndex + 1).trim();
  if (!targetId || targetId === "!") {
    return { valid: false, targetId: "", isBackToTop: false, offsetPx: headerOffsetPx };
  }

  const normalized = targetId.toLowerCase();
  const isBackToTop = normalized === "beranda" || normalized === "top";

  return {
    valid: true,
    targetId,
    isBackToTop,
    offsetPx: isBackToTop ? 0 : headerOffsetPx
  };
}
