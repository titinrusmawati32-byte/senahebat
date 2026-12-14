/**
 * Pure Logic & Kinematics for the Awwwards-Grade Cinematic Animation System
 * Covers Lenis smooth scroll configuration, Hero 3D mouse depth parallax,
 * 3D perspective card tilt + specular glow, magnetic CTA vectors,
 * horizontal facilities scrolling metrics, subtle liquid image distortion,
 * and responsive parallax ranges.
 */

export interface LenisDeviceConfig {
  enabled: boolean;
  duration: number;
  smoothWheel: boolean;
  wheelMultiplier: number;
  touchMultiplier: number;
  lerp: number;
}

export interface HeroMouseParallaxState {
  bgX: number;
  bgY: number;
  bgRotateX: number;
  bgRotateY: number;
  decoNearX: number;
  decoNearY: number;
  decoFarX: number;
  decoFarY: number;
  stackRotateX: number;
  stackRotateY: number;
  stackShiftX: number;
  stackShiftY: number;
}

export interface CardTilt3DState {
  rotateX: number;
  rotateY: number;
  translateZ: number;
  spotXPercent: number;
  spotYPercent: number;
  glowOpacity: number;
}

export interface MagneticVectorState {
  btnX: number;
  btnY: number;
  innerX: number;
  innerY: number;
}

export interface HorizontalGalleryMetrics {
  enabled: boolean;
  travelX: number;
  cardCount: number;
  scrollDistancePx: number;
}

export interface LiquidDistortionParams {
  displacementScale: number;
  baseFrequencyX: number;
  baseFrequencyY: number;
  active: boolean;
}

export interface ParallaxImageRange {
  fromYPercent: number;
  toYPercent: number;
  scale: number;
}

export const CINEMATIC_MOTION_DEFAULTS = {
  maxCardTiltDeg: 9.5,
  heroBgMaxShiftPx: 22,
  heroBgMaxTiltDeg: 2.2,
  heroStackMaxTiltDeg: 7.5,
  magneticMaxPullPx: 14,
  liquidMaxDisplacement: 16,
  liquidIdleFrequency: 0.012,
  liquidActiveMaxFrequency: 0.028
} as const;

function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
}

function roundTo(val: number, decimals: number = 2): number {
  const factor = Math.pow(10, decimals);
  const rounded = Math.round(val * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

/**
 * Resolves Lenis smooth-scroll settings based on viewport width, touch capability,
 * and prefers-reduced-motion accessibility settings.
 */
export function getLenisConfigForDevice(
  viewportWidth: number,
  prefersReducedMotion: boolean,
  isCoarsePointer: boolean = false
): LenisDeviceConfig {
  if (prefersReducedMotion) {
    return {
      enabled: false,
      duration: 0,
      smoothWheel: false,
      wheelMultiplier: 1,
      touchMultiplier: 1,
      lerp: 1
    };
  }

  // On touch-first mobile viewports keep native inertial scrolling for best 60FPS feel
  if (viewportWidth < 768 || isCoarsePointer) {
    return {
      enabled: false,
      duration: 0.9,
      smoothWheel: false,
      wheelMultiplier: 1,
      touchMultiplier: 1.2,
      lerp: 0.14
    };
  }

  return {
    enabled: true,
    duration: 1.15,
    smoothWheel: true,
    wheelMultiplier: 0.92,
    touchMultiplier: 1.35,
    lerp: 0.088
  };
}

/**
 * Computes multi-layer 3D depth parallax offsets for Hero section mouse movement.
 * normX & normY are normalized pointer coordinates in [-1, 1] relative to hero center.
 */
export function computeHeroMouseParallax(
  normX: number,
  normY: number,
  intensity: number = 1,
  prefersReducedMotion: boolean = false
): HeroMouseParallaxState {
  if (prefersReducedMotion || intensity <= 0) {
    return {
      bgX: 0,
      bgY: 0,
      bgRotateX: 0,
      bgRotateY: 0,
      decoNearX: 0,
      decoNearY: 0,
      decoFarX: 0,
      decoFarY: 0,
      stackRotateX: 0,
      stackRotateY: 0,
      stackShiftX: 0,
      stackShiftY: 0
    };
  }

  const nx = clamp(normX, -1, 1);
  const ny = clamp(normY, -1, 1);
  const scale = clamp(intensity, 0, 1.5);

  return {
    bgX: roundTo(-nx * CINEMATIC_MOTION_DEFAULTS.heroBgMaxShiftPx * scale, 2),
    bgY: roundTo(-ny * (CINEMATIC_MOTION_DEFAULTS.heroBgMaxShiftPx * 0.72) * scale, 2),
    bgRotateX: roundTo(ny * CINEMATIC_MOTION_DEFAULTS.heroBgMaxTiltDeg * scale, 2),
    bgRotateY: roundTo(-nx * CINEMATIC_MOTION_DEFAULTS.heroBgMaxTiltDeg * scale, 2),
    decoNearX: roundTo(nx * 28 * scale, 2),
    decoNearY: roundTo(ny * 22 * scale, 2),
    decoFarX: roundTo(-nx * 14 * scale, 2),
    decoFarY: roundTo(-ny * 10 * scale, 2),
    stackRotateX: roundTo(-ny * CINEMATIC_MOTION_DEFAULTS.heroStackMaxTiltDeg * scale, 2),
    stackRotateY: roundTo(nx * CINEMATIC_MOTION_DEFAULTS.heroStackMaxTiltDeg * scale, 2),
    stackShiftX: roundTo(nx * 12 * scale, 2),
    stackShiftY: roundTo(ny * 9 * scale, 2)
  };
}

/**
 * Computes 3D perspective tilt rotation and specular glow hotspot coordinates
 * for Vision/Mission floating glass cards, Facilities cards, and Achievement cards.
 * relX & relY are normalized coordinates in [-0.5, 0.5] relative to card center.
 */
export function computeCardTilt3D(
  relX: number,
  relY: number,
  maxTiltDeg: number = CINEMATIC_MOTION_DEFAULTS.maxCardTiltDeg,
  prefersReducedMotion: boolean = false
): CardTilt3DState {
  if (prefersReducedMotion) {
    return {
      rotateX: 0,
      rotateY: 0,
      translateZ: 0,
      spotXPercent: 50,
      spotYPercent: 50,
      glowOpacity: 0
    };
  }

  const cx = clamp(relX, -0.5, 0.5);
  const cy = clamp(relY, -0.5, 0.5);
  const safeMax = clamp(maxTiltDeg, 0, 18);

  const rotateX = roundTo(-cy * 2 * safeMax, 2);
  const rotateY = roundTo(cx * 2 * safeMax, 2);
  const distanceFromCenter = Math.min(1, Math.hypot(cx * 2, cy * 2));
  const translateZ = roundTo(10 + distanceFromCenter * 8, 2);
  const spotXPercent = roundTo((cx + 0.5) * 100, 1);
  const spotYPercent = roundTo((cy + 0.5) * 100, 1);
  const glowOpacity = roundTo(0.42 + distanceFromCenter * 0.45, 3);

  return {
    rotateX,
    rotateY,
    translateZ,
    spotXPercent,
    spotYPercent,
    glowOpacity
  };
}

/**
 * Computes magnetic hover translation vector for CTA buttons and subtle inner-label parallax.
 */
export function computeMagneticVector(
  relXFromCenterPx: number,
  relYFromCenterPx: number,
  widthPx: number,
  heightPx: number,
  strength: number = 0.24,
  prefersReducedMotion: boolean = false
): MagneticVectorState {
  if (prefersReducedMotion || widthPx <= 0 || heightPx <= 0) {
    return { btnX: 0, btnY: 0, innerX: 0, innerY: 0 };
  }

  const safeStrength = clamp(strength, 0, 0.5);
  const maxPull = CINEMATIC_MOTION_DEFAULTS.magneticMaxPullPx;

  const rawX = relXFromCenterPx * safeStrength;
  const rawY = relYFromCenterPx * (safeStrength * 1.15);

  const btnX = roundTo(clamp(rawX, -maxPull, maxPull), 2);
  const btnY = roundTo(clamp(rawY, -maxPull * 0.85, maxPull * 0.85), 2);

  return {
    btnX,
    btnY,
    innerX: roundTo(btnX * 0.36, 2),
    innerY: roundTo(btnY * 0.36, 2)
  };
}

/**
 * Computes horizontal scrolling travel bounds for the Facilities gallery track.
 */
export function computeHorizontalGalleryMetrics(
  trackScrollWidth: number,
  viewportWidth: number,
  cardCount: number,
  prefersReducedMotion: boolean = false
): HorizontalGalleryMetrics {
  const safeCount = Math.max(0, Math.floor(Number.isFinite(cardCount) ? cardCount : 0));
  const safeTrack = Math.max(0, Number.isFinite(trackScrollWidth) ? trackScrollWidth : 0);
  const safeView = Math.max(1, Number.isFinite(viewportWidth) ? viewportWidth : 1);

  const overflow = Math.max(0, safeTrack - safeView);
  if (prefersReducedMotion || safeCount <= 1 || overflow <= 24) {
    return {
      enabled: false,
      travelX: 0,
      cardCount: safeCount,
      scrollDistancePx: 0
    };
  }

  // Slight buffer so the final card settles comfortably inside the viewport padding
  const travelX = Math.round(overflow);
  const scrollDistancePx = Math.round(Math.max(travelX * 1.08, 360));

  return {
    enabled: true,
    travelX,
    cardCount: safeCount,
    scrollDistancePx
  };
}

/**
 * Computes subtle SVG liquid displacement filter parameters driven by hover state
 * and pointer speed so gallery images exhibit an organic, never-overbearing ripple.
 */
export function computeLiquidDistortionParams(
  pointerSpeedPxPerSec: number,
  isHovered: boolean,
  prefersReducedMotion: boolean = false
): LiquidDistortionParams {
  if (prefersReducedMotion || !isHovered) {
    return {
      displacementScale: 0,
      baseFrequencyX: CINEMATIC_MOTION_DEFAULTS.liquidIdleFrequency,
      baseFrequencyY: CINEMATIC_MOTION_DEFAULTS.liquidIdleFrequency,
      active: false
    };
  }

  const safeSpeed = clamp(Math.abs(pointerSpeedPxPerSec || 0), 0, 1800);
  const speedRatio = safeSpeed / 1800;

  const displacementScale = roundTo(
    4.5 + speedRatio * (CINEMATIC_MOTION_DEFAULTS.liquidMaxDisplacement - 4.5),
    2
  );
  const baseFrequencyX = roundTo(
    CINEMATIC_MOTION_DEFAULTS.liquidIdleFrequency + speedRatio * 0.014,
    4
  );
  const baseFrequencyY = roundTo(
    CINEMATIC_MOTION_DEFAULTS.liquidIdleFrequency * 1.35 + speedRatio * 0.012,
    4
  );

  return {
    displacementScale,
    baseFrequencyX,
    baseFrequencyY,
    active: true
  };
}

/**
 * Returns safe inner image scale and vertical parallax travel range per motion tier
 * so parallax images never reveal empty gaps inside clipped containers.
 */
export function computeParallaxImageRange(
  tier: "reduced" | "mobile" | "tablet" | "desktop"
): ParallaxImageRange {
  if (tier === "reduced") {
    return { fromYPercent: 0, toYPercent: 0, scale: 1 };
  }
  if (tier === "mobile") {
    return { fromYPercent: -3, toYPercent: 3, scale: 1.07 };
  }
  if (tier === "tablet") {
    return { fromYPercent: -5, toYPercent: 5, scale: 1.1 };
  }
  return { fromYPercent: -7.5, toYPercent: 7.5, scale: 1.14 };
}
