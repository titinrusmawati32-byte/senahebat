/**
 * Pure Logic & Calculation Helpers for the Landing Page Morph Transition System
 * Covers FLIP (First, Last, Invert, Play) geometry, Navbar pill morph state,
 * SVG wave path interpolation, and circular clip-path origin coordinates.
 */

export interface RectBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface FlipTransformDelta {
  translateX: number;
  translateY: number;
  scaleX: number;
  scaleY: number;
  transformString: string;
}

export const MORPH_SYSTEM_DEFAULTS = {
  durationFastMs: 420,
  durationBaseMs: 580,
  durationSlowMs: 750,
  easingCss: "cubic-bezier(0.22, 1, 0.36, 1)",
  navbarScrollThresholdPx: 80,
  blobLoopDurationSec: 10
} as const;

/**
 * Calculates FLIP (First, Last, Invert, Play) delta transform from origin rect to target modal rect.
 */
export function computeFlipInvertTransform(firstRect: RectBox, lastRect: RectBox): FlipTransformDelta {
  const safeLastW = Math.max(1, lastRect.width);
  const safeLastH = Math.max(1, lastRect.height);

  const firstCenterX = firstRect.left + firstRect.width / 2;
  const firstCenterY = firstRect.top + firstRect.height / 2;
  const lastCenterX = lastRect.left + safeLastW / 2;
  const lastCenterY = lastRect.top + safeLastH / 2;

  const translateX = Math.round((firstCenterX - lastCenterX) * 100) / 100;
  const translateY = Math.round((firstCenterY - lastCenterY) * 100) / 100;
  const scaleX = Math.max(0.08, Math.min(2, Number((firstRect.width / safeLastW).toFixed(4))));
  const scaleY = Math.max(0.08, Math.min(2, Number((firstRect.height / safeLastH).toFixed(4))));

  return {
    translateX,
    translateY,
    scaleX,
    scaleY,
    transformString: `translate3d(${translateX}px, ${translateY}px, 0) scale3d(${scaleX}, ${scaleY}, 1)`
  };
}

/**
 * Determines whether the navbar should morph into the floating glass pill state.
 */
export function shouldMorphNavbarToPill(
  scrollY: number,
  thresholdPx: number = MORPH_SYSTEM_DEFAULTS.navbarScrollThresholdPx
): boolean {
  return Number(scrollY) > thresholdPx;
}

/**
 * Computes normalized page scroll progress in [0, 1] for the top progress bar.
 */
export function computePageScrollProgress(
  scrollY: number,
  viewportHeight: number,
  documentHeight: number
): number {
  const maxScroll = Math.max(1, documentHeight - viewportHeight);
  const clamped = Math.max(0, Math.min(1, scrollY / maxScroll));
  return Number(clamped.toFixed(4));
}

/**
 * Interpolates between two organic SVG wave paths based on scroll progress t in [0, 1].
 */
export function interpolateSvgWavePath(progress: number): string {
  const t = Math.max(0, Math.min(1, progress));
  const c1y = Math.round(14 + t * 52);
  const c2y = Math.round(78 - t * 50);
  const midY = Math.round(46 + Math.sin(t * Math.PI) * 16);
  return `M0,64 C360,${c1y} 720,${midY} 1080,${c2y} C1260,${Math.round((c1y + c2y) / 2)} 1380,48 1440,64 L1440,96 L0,96 Z`;
}

/**
 * Computes circular clip-path CSS value for mobile hamburger menu reveal from button center.
 */
export function computeCircleRevealClipPath(
  isOpen: boolean,
  originX: number = 92,
  originY: number = 4
): string {
  const x = Math.max(0, Math.min(100, Math.round(originX)));
  const y = Math.max(0, Math.min(100, Math.round(originY)));
  return isOpen ? `circle(150% at ${x}% ${y}%)` : `circle(0% at ${x}% ${y}%)`;
}

export interface RoadmapProgressState {
  clampedProgress: number;
  activeStopCount: number;
  strokeDashoffset: number;
}

/**
 * Computes stroke draw offset and active stop count (1..stopCount) along the winding Worldline roadmap.
 */
export function computeRoadmapProgressState(
  scrollProgress: number,
  totalLength: number,
  stopCount: number = 4
): RoadmapProgressState {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(scrollProgress) ? scrollProgress : 0));
  const safeLen = Math.max(0, Number.isFinite(totalLength) ? totalLength : 0);
  const safeStops = Math.max(1, Math.floor(Number.isFinite(stopCount) ? stopCount : 4));
  const strokeDashoffset = Number((safeLen * (1 - clamped)).toFixed(2));
  const activeStopCount = Math.max(
    1,
    Math.min(safeStops, Math.ceil(clamped * safeStops + 0.0001))
  );
  return {
    clampedProgress: Number(clamped.toFixed(4)),
    activeStopCount,
    strokeDashoffset
  };
}

export interface ConsoleDeckTransformState {
  clampedProgress: number;
  rotateXDeg: number;
  rotateYDeg: number;
  scale: number;
  spotXPercent: number;
  spotYPercent: number;
  goldGlowOpacity: number;
}

/**
 * Computes real-time 3D perspective tilt, zoom scale, and dynamic golden spotlight coordinates
 * for the 3D Console Deck Scrubbing section as scroll progresses [0..1].
 */
export function computeConsoleDeckTransform(scrollProgress: number): ConsoleDeckTransformState {
  const p = Math.max(0, Math.min(1, Number.isFinite(scrollProgress) ? scrollProgress : 0));

  // Entry tilts steeply in 3D (+13deg) -> flattens crisply to 0deg during the central reading zone (0.35..0.68) -> subtly tilts away (-7deg)
  let rotateXDeg = 0;
  if (p < 0.36) {
    rotateXDeg = Number(((1 - p / 0.36) * 13).toFixed(2));
  } else if (p > 0.68) {
    rotateXDeg = Number((((p - 0.68) / 0.32) * -7.5).toFixed(2));
  }

  // Gentle horizontal yaw sweep (-5deg -> 0 -> +4deg)
  const rotateYDeg = Number((Math.sin((p - 0.5) * Math.PI) * 4.5).toFixed(2));

  // Enlarges smoothly toward center focus then settles
  const focusBell = Math.sin(p * Math.PI);
  const scale = Number((0.91 + focusBell * 0.115).toFixed(4));

  // Golden spotlight glides across the surface smoothly
  const spotXPercent = Number((18 + p * 64).toFixed(1));
  const spotYPercent = Number((22 + Math.sin(p * Math.PI) * 32).toFixed(1));
  const goldGlowOpacity = Number((0.28 + focusBell * 0.62).toFixed(3));

  return {
    clampedProgress: Number(p.toFixed(4)),
    rotateXDeg,
    rotateYDeg,
    scale,
    spotXPercent,
    spotYPercent,
    goldGlowOpacity
  };
}

export interface ExplodedLayerOffset {
  layerIndex: number;
  translateZPx: number;
  translateYPx: number;
  rotateXDeg: number;
  rotateYDeg: number;
}

/**
 * Computes exploded layer-by-layer Z/Y separation and subtle tilt for the Floating Orbiting Hero stage.
 */
export function computeExplodedHeroLayers(
  scrollProgress: number,
  layerCount: number = 4
): ExplodedLayerOffset[] {
  const p = Math.max(0, Math.min(1, Number.isFinite(scrollProgress) ? scrollProgress : 0));
  const count = Math.max(1, Math.min(6, Math.floor(layerCount || 4)));

  return Array.from({ length: count }, (_, idx) => {
    const depthFactor = idx - (count - 1) / 2;
    const baseZ = depthFactor * (34 + p * 62);
    const liftY = -idx * (10 + p * 22);
    const tiltX = Number((14 - p * 5 + idx * 0.8).toFixed(2));
    const tiltY = Number((-16 + p * 10 - idx * 1.2).toFixed(2));
    return {
      layerIndex: idx,
      translateZPx: Number(baseZ.toFixed(1)),
      translateYPx: Number(liftY.toFixed(1)),
      rotateXDeg: tiltX,
      rotateYDeg: tiltY
    };
  });
}

export interface CarouselVelocityExpandState {
  scaleX: number;
  scaleY: number;
  glowOpacity: number;
}

/**
 * Computes dynamic horizontal widening for announcement carousel cards proportional to scroll velocity.
 */
export function computeCarouselVelocityScale(velocityPxPerSec: number): CarouselVelocityExpandState {
  const absVel = Math.max(0, Number.isFinite(velocityPxPerSec) ? Math.abs(velocityPxPerSec) : 0);
  const ratio = Math.min(1, absVel / 2200);
  const scaleX = Number((1 + ratio * 0.085).toFixed(4));
  const scaleY = Number((1 - ratio * 0.014).toFixed(4));
  const glowOpacity = Number((ratio * 0.85).toFixed(3));
  return { scaleX, scaleY, glowOpacity };
}

export interface SectionTransitionMeta {
  id: string;
  code: string;
  label: string;
}

const SECTION_META_MAP: Record<string, { code: string; label: string }> = {
  beranda: { code: "01", label: "Beranda & Ekosistem" },
  "alur-proses": { code: "02", label: "Alur Pendaftaran SPMB" },
  program: { code: "03", label: "Peta Tumbuh Siswa" },
  "angka-mutu": { code: "04", label: "Mutu & Akreditasi" },
  "alur-harian": { code: "05", label: "Ritme Harian Siswa" },
  profil: { code: "06", label: "Console Portal Sekolah" },
  pengumuman: { code: "07", label: "Kabar & Pengumuman" },
  fasilitas: { code: "08", label: "Fasilitas Belajar" },
  guru: { code: "09", label: "Dewan Pendidik" },
  galeri: { code: "10", label: "Galeri Kegiatan" },
  spmb: { code: "11", label: "Pendaftaran SPMB Online" },
  kontak: { code: "12", label: "Lokasi & Kontak" }
};

/**
 * Returns clean transition badge metadata when crossing a page section boundary.
 */
export function resolveSectionTransitionMeta(sectionId: string): SectionTransitionMeta {
  const cleanId = String(sectionId || "").replace(/^#/, "").trim();
  const entry = SECTION_META_MAP[cleanId];
  if (entry) {
    return { id: cleanId, code: entry.code, label: entry.label };
  }
  return { id: cleanId || "beranda", code: "•", label: "SDN Sumberejo 04" };
}

