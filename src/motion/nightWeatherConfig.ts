/**
 * Pure logic and mathematical configuration for the Interactive Night Weather System
 * SDN Sumberejo 04 — Mode Malam Karakter
 */

export type RainCyclePhase = "ACTIVE" | "FADING" | "STOPPED" | "RESUMING";

export interface RainCycleState {
  phase: RainCyclePhase;
  intensity: number; // 0.0 to 1.0
  cycleProgress: number; // 0.0 to 1.0
  elapsedInPhase: number;
  totalCycleTime: number;
}

export interface RainCycleConfig {
  activeDuration: number; // 10.0 seconds
  fadeDuration: number; // 2.5 seconds
  stoppedDuration: number; // 5.0 seconds
  resumeDuration: number; // 2.5 seconds
}

export const DEFAULT_RAIN_CYCLE_CONFIG: RainCycleConfig = {
  activeDuration: 10.0,
  fadeDuration: 2.5,
  stoppedDuration: 5.0,
  resumeDuration: 2.5
};

/**
 * Calculates current rain cycle phase and intensity based on elapsed time.
 * Cycle requirement:
 * 1. Hujan aktif selama 10 detik (intensity = 1.0)
 * 2. Intensitas hujan perlahan berkurang (fade down to 0)
 * 3. Hujan berhenti selama 5 detik (intensity = 0.0)
 * 4. Hujan kembali turun secara bertahap (fade up to 1.0)
 * 5. Siklus terus berulang selama Mode Malam aktif.
 */
export function getRainCycleState(
  elapsedSeconds: number,
  config: RainCycleConfig = DEFAULT_RAIN_CYCLE_CONFIG
): RainCycleState {
  const totalDuration =
    config.activeDuration +
    config.fadeDuration +
    config.stoppedDuration +
    config.resumeDuration;

  if (totalDuration <= 0) {
    return {
      phase: "ACTIVE",
      intensity: 1.0,
      cycleProgress: 0,
      elapsedInPhase: 0,
      totalCycleTime: 0
    };
  }

  const safeElapsed = Math.max(0, elapsedSeconds);
  const cycleTime = safeElapsed % totalDuration;
  const cycleProgress = cycleTime / totalDuration;

  const t1 = config.activeDuration;
  const t2 = t1 + config.fadeDuration;
  const t3 = t2 + config.stoppedDuration;

  if (cycleTime < t1) {
    return {
      phase: "ACTIVE",
      intensity: 1.0,
      cycleProgress,
      elapsedInPhase: cycleTime,
      totalCycleTime: cycleTime
    };
  } else if (cycleTime < t2) {
    const elapsedInPhase = cycleTime - t1;
    const progress = elapsedInPhase / config.fadeDuration;
    // Smooth cosine fade out
    const intensity = Math.max(0, 0.5 * (1 + Math.cos(progress * Math.PI)));
    return {
      phase: "FADING",
      intensity,
      cycleProgress,
      elapsedInPhase,
      totalCycleTime: cycleTime
    };
  } else if (cycleTime < t3) {
    const elapsedInPhase = cycleTime - t2;
    return {
      phase: "STOPPED",
      intensity: 0.0,
      cycleProgress,
      elapsedInPhase,
      totalCycleTime: cycleTime
    };
  } else {
    const elapsedInPhase = cycleTime - t3;
    const progress = elapsedInPhase / config.resumeDuration;
    // Smooth cosine fade in
    const intensity = Math.min(1, 0.5 * (1 - Math.cos(progress * Math.PI)));
    return {
      phase: "RESUMING",
      intensity,
      cycleProgress,
      elapsedInPhase,
      totalCycleTime: cycleTime
    };
  }
}

/**
 * Calculates responsive particle count according to screen dimensions and motion preferences.
 */
export function getRaindropCount(
  width: number,
  height: number,
  isMobile = false,
  reduceMotion = false
): number {
  if (reduceMotion) return 0;
  if (width <= 0 || height <= 0) return 60;

  if (isMobile || width < 640) {
    return 75;
  }
  if (width < 1024) {
    return 120;
  }
  return 190;
}

export interface RainLayerProfile {
  layerIndex: number;
  minSpeed: number;
  maxSpeed: number;
  minLength: number;
  maxLength: number;
  lineWidth: number;
  baseAlphaMin: number;
  baseAlphaMax: number;
  slantRatio: number; // horizontal drift per vertical pixel (tan of angle ~14deg => 0.24)
}

export const RAIN_LAYERS: RainLayerProfile[] = [
  // Layer 0: Background / Distant droplets
  {
    layerIndex: 0,
    minSpeed: 9,
    maxSpeed: 13,
    minLength: 12,
    maxLength: 18,
    lineWidth: 0.9,
    baseAlphaMin: 0.2,
    baseAlphaMax: 0.35,
    slantRatio: 0.22
  },
  // Layer 1: Midground droplets
  {
    layerIndex: 1,
    minSpeed: 14,
    maxSpeed: 19,
    minLength: 20,
    maxLength: 28,
    lineWidth: 1.3,
    baseAlphaMin: 0.38,
    baseAlphaMax: 0.58,
    slantRatio: 0.24
  },
  // Layer 2: Foreground / Closer droplets
  {
    layerIndex: 2,
    minSpeed: 21,
    maxSpeed: 28,
    minLength: 30,
    maxLength: 42,
    lineWidth: 1.8,
    baseAlphaMin: 0.6,
    baseAlphaMax: 0.8,
    slantRatio: 0.26
  }
];

export interface LightningPoint {
  x: number;
  y: number;
}

export interface LightningSegment {
  from: LightningPoint;
  to: LightningPoint;
  width: number;
  alpha: number;
}

export interface LightningBolt {
  mainSegments: LightningSegment[];
  branchSegments: LightningSegment[];
  originX: number;
  originY: number;
  peakAlpha: number;
}

export interface LightningFlashConfig {
  minIntervalSeconds: number;
  maxIntervalSeconds: number;
  minDurationMs: number;
  maxDurationMs: number;
  maxSkyGlowAlpha: number;
}

export const DEFAULT_LIGHTNING_CONFIG: LightningFlashConfig = {
  minIntervalSeconds: 6.0,
  maxIntervalSeconds: 15.0,
  minDurationMs: 200,
  maxDurationMs: 340,
  maxSkyGlowAlpha: 0.26
};

/**
 * Generates a randomized delay until the next lightning strike.
 */
export function getLightningNextDelay(
  config: LightningFlashConfig = DEFAULT_LIGHTNING_CONFIG,
  randomFn = Math.random
): number {
  const range = config.maxIntervalSeconds - config.minIntervalSeconds;
  return (config.minIntervalSeconds + randomFn() * range) * 1000;
}

/**
 * Calculates current lightning flash intensity based on elapsed flash time.
 * Mimics a realistic dual-pulse atmospheric flash:
 * 1. Initial rapid rise & sharp strike (0% - 25% of duration)
 * 2. Micro-dip and secondary re-strike flicker (25% - 48%)
 * 3. Soft exponential illumination falloff (48% - 100%)
 */
export function getLightningIntensity(
  elapsedMs: number,
  durationMs: number
): number {
  if (elapsedMs <= 0 || durationMs <= 0) return 0;
  if (elapsedMs >= durationMs) return 0;

  const t = elapsedMs / durationMs;

  if (t < 0.12) {
    // Sharp strike attack
    return t / 0.12;
  } else if (t < 0.26) {
    // Dip after first pulse
    const subProgress = (t - 0.12) / 0.14;
    return 1.0 - subProgress * 0.65; // drops to ~0.35
  } else if (t < 0.42) {
    // Secondary re-strike flicker
    const subProgress = (t - 0.26) / 0.16;
    return 0.35 + Math.sin(subProgress * Math.PI) * 0.45; // peaks at ~0.80
  } else {
    // Smooth exponential tail decay
    const subProgress = (t - 0.42) / 0.58;
    return Math.max(0, 0.4 * Math.pow(1 - subProgress, 2.2));
  }
}

/**
 * Generates jagged branching lightning bolt coordinates.
 */
export function generateLightningBolt(
  width: number,
  height: number,
  randomFn = Math.random
): LightningBolt {
  const originX = width * (0.25 + randomFn() * 0.5); // Center 50% of screen
  const originY = 0;
  const targetY = height * (0.35 + randomFn() * 0.35); // Reaches 35% - 70% down

  const mainSegments: LightningSegment[] = [];
  const branchSegments: LightningSegment[] = [];

  let currentX = originX;
  let currentY = originY;
  const steps = 9 + Math.floor(randomFn() * 6);
  const stepY = (targetY - originY) / steps;

  for (let i = 0; i < steps; i++) {
    const nextY = currentY + stepY;
    const jitterX = (randomFn() - 0.5) * 44;
    const nextX = Math.max(20, Math.min(width - 20, currentX + jitterX));

    const seg: LightningSegment = {
      from: { x: currentX, y: currentY },
      to: { x: nextX, y: nextY },
      width: Math.max(1.2, 3.0 - (i / steps) * 1.8),
      alpha: 0.95
    };
    mainSegments.push(seg);

    // 35% chance to sprout a secondary branch
    if (randomFn() < 0.38 && i > 1 && i < steps - 1) {
      const branchAngle = (randomFn() - 0.5) * 60;
      let bCurrentX = currentX;
      let bCurrentY = currentY;
      const bSteps = 3 + Math.floor(randomFn() * 3);

      for (let b = 0; b < bSteps; b++) {
        const bNextY = bCurrentY + stepY * 0.7;
        const bJitterX = branchAngle + (randomFn() - 0.5) * 30;
        const bNextX = Math.max(10, Math.min(width - 10, bCurrentX + bJitterX));

        branchSegments.push({
          from: { x: bCurrentX, y: bCurrentY },
          to: { x: bNextX, y: bNextY },
          width: Math.max(0.7, 1.6 - (b / bSteps) * 1.0),
          alpha: 0.65
        });

        bCurrentX = bNextX;
        bCurrentY = bNextY;
      }
    }

    currentX = nextX;
    currentY = nextY;
  }

  return {
    mainSegments,
    branchSegments,
    originX,
    originY,
    peakAlpha: 0.92
  };
}

/**
 * Calculates ambient sky diffuse illumination alpha.
 * Keeps sky lighting subtle and readable without washing out text.
 */
export function getSkyAmbientGlowAlpha(
  flashIntensity: number,
  maxAlpha = DEFAULT_LIGHTNING_CONFIG.maxSkyGlowAlpha
): number {
  return Math.min(maxAlpha, flashIntensity * maxAlpha);
}
