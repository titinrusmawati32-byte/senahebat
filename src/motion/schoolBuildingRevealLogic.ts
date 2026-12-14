export type BuildingRevealTier = "desktop" | "tablet" | "mobile" | "reduced";

export interface BuildingRevealConfig {
  tier: BuildingRevealTier;
  enabled: boolean;
  pinHero: boolean;
  pinDistancePercent: number;
  baseSyncScale: number;
  peakScale: number;
  endScale: number;
  maxTranslateZPx: number;
  maxRotateXDeg: number;
  maxRotateYDeg: number;
  maxDropShadowYPx: number;
  maxDropShadowBlurPx: number;
  bgParallaxPercent: number;
  bgEndOpacity: number;
  profileParallaxPercent: number;
  descentVh: number;
  perspectivePx: number;
}

export interface HeroCutout3DFrame {
  /** Cutout foreground opacity (0 at initial Hero -> 1 during emergence -> 0 only at handoff) */
  fgOpacity: number;
  /** Synchronized 3D transform values starting at baseSyncScale for pixel-exact alignment */
  translateYPx: number;
  translateZPx: number;
  scale: number;
  rotateXDeg: number;
  rotateYDeg: number;
  /** Natural contour-hugging drop-shadow parameters (no border/frame/card) */
  dropShadowYPx: number;
  dropShadowBlurPx: number;
  dropShadowAlpha: number;
  /** Hero background photo parallax & gradual fade-out */
  bgOpacity: number;
  bgParallaxYPercent: number;
  bgScale: number;
  /** Existing Hero UI copy/stack fade-out during scroll (fully restored on reverse scroll to 0) */
  heroUiOpacity: number;
  heroUiTranslateYPx: number;
  heroUiScale: number;
}

export interface ProfileLandingCutoutFrame {
  opacity: number;
  translateYPx: number;
  translateZPx: number;
  scale: number;
  rotateXDeg: number;
  dropShadowYPx: number;
  dropShadowBlurPx: number;
  dropShadowAlpha: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function lerp(start: number, end: number, t: number): number {
  return start + (end - start) * clamp(t, 0, 1);
}

function easeOutCubic(t: number): number {
  const c = clamp(t, 0, 1);
  return 1 - Math.pow(1 - c, 3);
}

function easeInOutCubic(t: number): number {
  const c = clamp(t, 0, 1);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

function roundTo(value: number, decimals = 2): number {
  const factor = Math.pow(10, decimals);
  const rounded = Math.round(value * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

/**
 * Returns responsive kinematics profile for the 2-layer 3D School Building Scroll Reveal.
 * - Base scale matches .gridora-hero-canvas (1.05) so background & cutout register 1:1.
 * - Desktop: pinned Hero + dramatic 3D Z-emergence + natural contour drop-shadow.
 * - Tablet: balanced pin + medium 3D depth.
 * - Mobile: unpinned lightweight 3D scroll emergence for 60 FPS on smartphones.
 * - Reduced motion: disables scroll transforms and keeps Profile visual static.
 */
export function getBuildingRevealConfig(
  viewportWidth: number,
  prefersReducedMotion: boolean
): BuildingRevealConfig {
  if (prefersReducedMotion) {
    return {
      tier: "reduced",
      enabled: false,
      pinHero: false,
      pinDistancePercent: 0,
      baseSyncScale: 1,
      peakScale: 1,
      endScale: 1,
      maxTranslateZPx: 0,
      maxRotateXDeg: 0,
      maxRotateYDeg: 0,
      maxDropShadowYPx: 18,
      maxDropShadowBlurPx: 28,
      bgParallaxPercent: 0,
      bgEndOpacity: 1,
      profileParallaxPercent: 0,
      descentVh: 0,
      perspectivePx: 1450
    };
  }

  if (viewportWidth >= 1024) {
    return {
      tier: "desktop",
      enabled: true,
      pinHero: true,
      pinDistancePercent: 125,
      baseSyncScale: 1.05,
      peakScale: 1.24,
      endScale: 1.28,
      maxTranslateZPx: 210,
      maxRotateXDeg: 4.5,
      maxRotateYDeg: -2.2,
      maxDropShadowYPx: 38,
      maxDropShadowBlurPx: 48,
      bgParallaxPercent: 11,
      bgEndOpacity: 0.14,
      profileParallaxPercent: 5,
      descentVh: 26,
      perspectivePx: 1450
    };
  }

  if (viewportWidth >= 768) {
    return {
      tier: "tablet",
      enabled: true,
      pinHero: true,
      pinDistancePercent: 92,
      baseSyncScale: 1.05,
      peakScale: 1.16,
      endScale: 1.19,
      maxTranslateZPx: 125,
      maxRotateXDeg: 3.2,
      maxRotateYDeg: -1.4,
      maxDropShadowYPx: 28,
      maxDropShadowBlurPx: 36,
      bgParallaxPercent: 8,
      bgEndOpacity: 0.2,
      profileParallaxPercent: 4,
      descentVh: 18,
      perspectivePx: 1200
    };
  }

  return {
    tier: "mobile",
    enabled: true,
    pinHero: false,
    pinDistancePercent: 0,
    baseSyncScale: 1.05,
    peakScale: 1.12,
    endScale: 1.14,
    maxTranslateZPx: 48,
    maxRotateXDeg: 2,
    maxRotateYDeg: 0,
    maxDropShadowYPx: 18,
    maxDropShadowBlurPx: 24,
    bgParallaxPercent: 5,
    bgEndOpacity: 0.32,
    profileParallaxPercent: 3,
    descentVh: 10,
    perspectivePx: 950
  };
}

/**
 * Pure deterministic 5-stage solver for the Hero 2-layer 3D cutout reveal (p in [0, 1]):
 * 1. INITIAL HERO (p = 0): bgOpacity = 1, fgOpacity = 0, synchronized at baseSyncScale (1.05).
 * 2. BUILDING EMERGENCE (p: 0 -> 0.22): cutout fades in cleanly over identical building pixels.
 * 3. 3D DEPTH (p: 0.22 -> 0.62): scale, perspective, translateZ, subtle tilt, natural drop-shadow.
 * 4. CINEMATIC MOVEMENT (p: 0.62 -> 1.0): building glides downward; Hero background gradually fades.
 * Fully reversible when user scrolls back to p = 0.
 */
export function computeHeroBuilding3DFrame(
  rawProgress: number,
  config: BuildingRevealConfig,
  viewportHeight = 900
): HeroCutout3DFrame {
  const p = clamp(rawProgress, 0, 1);

  if (!config.enabled || p <= 0.001) {
    return {
      fgOpacity: 0,
      translateYPx: 0,
      translateZPx: 0,
      scale: config.baseSyncScale,
      rotateXDeg: 0,
      rotateYDeg: 0,
      dropShadowYPx: 0,
      dropShadowBlurPx: 0,
      dropShadowAlpha: 0,
      bgOpacity: 1,
      bgParallaxYPercent: 0,
      bgScale: 1,
      heroUiOpacity: 1,
      heroUiTranslateYPx: 0,
      heroUiScale: 1
    };
  }

  // Stage 2: Smooth emergence [0..0.20] directly at 1:1 background pixel alignment
  const emergeIn = easeOutCubic(clamp(p / 0.2, 0, 1));
  // Gentle fade-out at very end [0.88..1.0] as building glides off bottom of pinned Hero
  const handoffOut = p > 0.88 ? 1 - easeInOutCubic((p - 0.88) / 0.12) : 1;
  const fgOpacity = roundTo(clamp(emergeIn * handoffOut, 0, 1), 3);

  // Stage 3: 3D Depth [0.12..0.64] -> pops forward out of the Hero photograph
  const depthT = easeOutCubic(clamp((p - 0.1) / 0.54, 0, 1));
  // Stage 4: Cinematic downward movement [0.54..1.0]
  const descentT = easeInOutCubic(clamp((p - 0.54) / 0.46, 0, 1));

  // Scale grows monotonically from exact background baseSyncScale (1.05) -> peakScale -> endScale
  const scale =
    p <= 0.62
      ? lerp(config.baseSyncScale, config.peakScale, depthT)
      : lerp(config.peakScale, config.endScale, easeInOutCubic((p - 0.62) / 0.38));

  // TranslateZ leaps forward toward viewer during 3D Depth, settles slightly during descent
  const translateZPx =
    p <= 0.62
      ? lerp(0, config.maxTranslateZPx, depthT)
      : lerp(config.maxTranslateZPx, config.maxTranslateZPx * 0.58, easeInOutCubic((p - 0.62) / 0.38));

  // Subtle upward lift during emergence (-10px), then glides smoothly downward (+descentPx)
  const descentPx = (config.descentVh / 100) * Math.max(480, viewportHeight);
  const translateYPx =
    p <= 0.54
      ? lerp(0, -10, depthT)
      : lerp(-10, descentPx, descentT);

  // Natural architectural tilt peaks mid-emergence and levels out smoothly as building descends
  const tiltEnvelope = Math.sin(clamp((p - 0.08) / 0.84, 0, 1) * Math.PI);
  const rotateXDeg = config.maxRotateXDeg * tiltEnvelope;
  const rotateYDeg = config.maxRotateYDeg * tiltEnvelope;

  // Contour-hugging natural drop-shadow deepens proportionally with 3D lift
  const shadowStrength = clamp(depthT * handoffOut, 0, 1);
  const dropShadowYPx = lerp(4, config.maxDropShadowYPx, shadowStrength);
  const dropShadowBlurPx = lerp(8, config.maxDropShadowBlurPx, shadowStrength);
  const dropShadowAlpha = lerp(0.08, 0.58, shadowStrength);

  // Stage 4: Background Hero moves slower (parallax) and gradually fades out
  const bgFadeT = easeInOutCubic(clamp((p - 0.36) / 0.62, 0, 1));
  const bgOpacity = lerp(1, config.bgEndOpacity, bgFadeT);
  const bgParallaxYPercent = lerp(0, config.bgParallaxPercent, p);
  const bgScale = lerp(1, 0.96, p);

  // Existing Hero UI copy/stack recedes smoothly as building emerges (fully reverses at p = 0)
  const uiRecedeT = easeOutCubic(clamp(p / 0.34, 0, 1));
  const heroUiOpacity = lerp(1, 0, uiRecedeT);
  const heroUiTranslateYPx = lerp(0, -32, uiRecedeT);
  const heroUiScale = lerp(1, 0.94, uiRecedeT);

  return {
    fgOpacity,
    translateYPx: roundTo(translateYPx, 1),
    translateZPx: roundTo(translateZPx, 1),
    scale: roundTo(scale, 4),
    rotateXDeg: roundTo(rotateXDeg, 2),
    rotateYDeg: roundTo(rotateYDeg, 2),
    dropShadowYPx: roundTo(dropShadowYPx, 1),
    dropShadowBlurPx: roundTo(dropShadowBlurPx, 1),
    dropShadowAlpha: roundTo(dropShadowAlpha, 3),
    bgOpacity: roundTo(bgOpacity, 3),
    bgParallaxYPercent: roundTo(bgParallaxYPercent, 2),
    bgScale: roundTo(bgScale, 4),
    heroUiOpacity: roundTo(heroUiOpacity, 3),
    heroUiTranslateYPx: roundTo(heroUiTranslateYPx, 1),
    heroUiScale: roundTo(heroUiScale, 4)
  };
}

/**
 * Pure deterministic solver for Stage 5: PROFILE LANDING (p in [0, 1]).
 * The frameless transparent school building descends from 3D space and lands seamlessly
 * as the main visual anchor of Profil Sekolah (no border, no card, no frame).
 */
export function computeProfileBannerLandingFrame(
  rawProgress: number,
  config: BuildingRevealConfig
): ProfileLandingCutoutFrame {
  const p = clamp(rawProgress, 0, 1);

  if (!config.enabled) {
    return {
      opacity: 1,
      translateYPx: 0,
      translateZPx: 0,
      scale: 1,
      rotateXDeg: 0,
      dropShadowYPx: 24,
      dropShadowBlurPx: 36,
      dropShadowAlpha: 0.48
    };
  }

  const t = easeOutCubic(p);
  const startY = config.tier === "desktop" ? -108 : config.tier === "tablet" ? -72 : -36;
  const startZ = config.tier === "desktop" ? 155 : config.tier === "tablet" ? 90 : 34;
  const startScale = config.tier === "desktop" ? 1.1 : config.tier === "tablet" ? 1.06 : 1.03;
  const startRotateX = config.tier === "desktop" ? 6 : config.tier === "tablet" ? 4 : 2;

  return {
    opacity: roundTo(lerp(0.15, 1, easeOutCubic(clamp(p / 0.5, 0, 1))), 3),
    translateYPx: roundTo(lerp(startY, 0, t), 1),
    translateZPx: roundTo(lerp(startZ, 0, t), 1),
    scale: roundTo(lerp(startScale, 1, t), 4),
    rotateXDeg: roundTo(lerp(startRotateX, 0, t), 2),
    dropShadowYPx: roundTo(lerp(42, 24, t), 1),
    dropShadowBlurPx: roundTo(lerp(56, 36, t), 1),
    dropShadowAlpha: roundTo(lerp(0.62, 0.48, t), 3)
  };
}
