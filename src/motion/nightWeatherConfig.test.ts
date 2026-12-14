import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_RAIN_CYCLE_CONFIG,
  DEFAULT_LIGHTNING_CONFIG,
  getRainCycleState,
  getRaindropCount,
  getLightningNextDelay,
  getLightningIntensity,
  generateLightningBolt,
  getSkyAmbientGlowAlpha,
  RAIN_LAYERS
} from "./nightWeatherConfig";

test("getRainCycleState accurately follows 10s active -> fade -> 5s stopped -> resume loop", () => {
  const config = DEFAULT_RAIN_CYCLE_CONFIG;
  // Total cycle: 10 + 2.5 + 5 + 2.5 = 20s

  // 1. Initial active phase (0s to 10s)
  const state0 = getRainCycleState(0);
  assert.equal(state0.phase, "ACTIVE");
  assert.equal(state0.intensity, 1.0);
  assert.equal(state0.elapsedInPhase, 0);

  const state5 = getRainCycleState(5.0);
  assert.equal(state5.phase, "ACTIVE");
  assert.equal(state5.intensity, 1.0);
  assert.equal(state5.elapsedInPhase, 5.0);

  const state99 = getRainCycleState(9.9);
  assert.equal(state99.phase, "ACTIVE");
  assert.equal(state99.intensity, 1.0);

  // 2. Fading phase (10s to 12.5s)
  const state11 = getRainCycleState(11.25);
  assert.equal(state11.phase, "FADING");
  assert.ok(state11.intensity > 0 && state11.intensity < 1.0);
  assert.ok(Math.abs(state11.intensity - 0.5) < 0.05); // Halfway through cosine fade is ~0.5

  // 3. Stopped phase (12.5s to 17.5s - strictly 5 seconds)
  const state13 = getRainCycleState(13.0);
  assert.equal(state13.phase, "STOPPED");
  assert.equal(state13.intensity, 0.0);

  const state16 = getRainCycleState(16.5);
  assert.equal(state16.phase, "STOPPED");
  assert.equal(state16.intensity, 0.0);

  // 4. Resuming phase (17.5s to 20s)
  const state18 = getRainCycleState(18.75);
  assert.equal(state18.phase, "RESUMING");
  assert.ok(state18.intensity > 0 && state18.intensity < 1.0);
  assert.ok(Math.abs(state18.intensity - 0.5) < 0.05);

  // 5. Seamless looping after 20s (e.g. 21s should be back in ACTIVE phase)
  const state21 = getRainCycleState(21.0);
  assert.equal(state21.phase, "ACTIVE");
  assert.equal(state21.intensity, 1.0);
  assert.equal(state21.elapsedInPhase, 1.0);

  // 6. Multiple cycles check (e.g. at 45 seconds: 45 % 20 = 5s => ACTIVE)
  const state45 = getRainCycleState(45.0);
  assert.equal(state45.phase, "ACTIVE");
  assert.equal(state45.intensity, 1.0);
});

test("getRaindropCount respects screen dimensions and reduced motion preference", () => {
  // Reduced motion should return 0 particles
  assert.equal(getRaindropCount(1440, 900, false, true), 0);
  assert.equal(getRaindropCount(375, 667, true, true), 0);

  // Mobile viewport
  const mobileCount = getRaindropCount(375, 667, true, false);
  assert.ok(mobileCount >= 60 && mobileCount <= 90);

  // Tablet viewport
  const tabletCount = getRaindropCount(768, 1024, false, false);
  assert.ok(tabletCount >= 100 && tabletCount <= 140);

  // Desktop viewport
  const desktopCount = getRaindropCount(1440, 900, false, false);
  assert.ok(desktopCount >= 160 && desktopCount <= 220);
});

test("RAIN_LAYERS contains 3 depth levels with increasing speed, length, and alpha", () => {
  assert.equal(RAIN_LAYERS.length, 3);

  const [bg, mid, fg] = RAIN_LAYERS;
  assert.ok(bg.minSpeed < mid.minSpeed);
  assert.ok(mid.minSpeed < fg.minSpeed);

  assert.ok(bg.minLength < mid.minLength);
  assert.ok(mid.minLength < fg.minLength);

  assert.ok(bg.lineWidth < mid.lineWidth);
  assert.ok(mid.lineWidth < fg.lineWidth);

  assert.ok(bg.baseAlphaMax < mid.baseAlphaMax);
  assert.ok(mid.baseAlphaMax < fg.baseAlphaMax);
});

test("getLightningNextDelay produces randomized interval within configured bounds", () => {
  const minMock = getLightningNextDelay(DEFAULT_LIGHTNING_CONFIG, () => 0);
  const maxMock = getLightningNextDelay(DEFAULT_LIGHTNING_CONFIG, () => 1);

  assert.ok(minMock >= 6000);
  assert.ok(maxMock <= 16000);
  assert.ok(maxMock > minMock);
});

test("getLightningIntensity models realistic dual-peak flash and decays smoothly to 0", () => {
  const duration = 300;

  // At start
  assert.equal(getLightningIntensity(0, duration), 0);

  // Sharp initial peak (around 30-36ms)
  const peak1 = getLightningIntensity(36, duration);
  assert.ok(peak1 >= 0.9);

  // Secondary re-strike flicker (around 100ms)
  const peak2 = getLightningIntensity(100, duration);
  assert.ok(peak2 >= 0.5);

  // Decay towards end
  const nearEnd = getLightningIntensity(280, duration);
  assert.ok(nearEnd < 0.15);

  // Past duration
  assert.equal(getLightningIntensity(301, duration), 0);
});

test("generateLightningBolt creates valid main and branch segments within canvas limits", () => {
  const width = 1200;
  const height = 800;
  const bolt = generateLightningBolt(width, height);

  assert.ok(bolt.mainSegments.length >= 8);
  assert.ok(bolt.originX > 0 && bolt.originX < width);
  assert.equal(bolt.originY, 0);

  bolt.mainSegments.forEach((seg) => {
    assert.ok(seg.from.x >= 0 && seg.from.x <= width);
    assert.ok(seg.to.x >= 0 && seg.to.x <= width);
    assert.ok(seg.from.y >= 0 && seg.from.y <= height);
    assert.ok(seg.to.y >= 0 && seg.to.y <= height);
    assert.ok(seg.width > 0);
  });
});

test("getSkyAmbientGlowAlpha keeps diffuse glow subtle to preserve text legibility", () => {
  const zeroGlow = getSkyAmbientGlowAlpha(0);
  assert.equal(zeroGlow, 0);

  const fullIntensityGlow = getSkyAmbientGlowAlpha(1.0);
  // Max glow should not exceed 0.30
  assert.ok(fullIntensityGlow <= 0.30);
  assert.ok(fullIntensityGlow > 0.15);
});
