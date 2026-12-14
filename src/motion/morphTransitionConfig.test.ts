import test from "node:test";
import assert from "node:assert/strict";
import {
  MORPH_SYSTEM_DEFAULTS,
  computeFlipInvertTransform,
  shouldMorphNavbarToPill,
  computePageScrollProgress,
  interpolateSvgWavePath,
  computeCircleRevealClipPath,
  computeRoadmapProgressState,
  computeConsoleDeckTransform,
  computeExplodedHeroLayers,
  computeCarouselVelocityScale,
  resolveSectionTransitionMeta
} from "./morphTransitionConfig";

test("shouldMorphNavbarToPill triggers floating pill state strictly above 80px scroll", () => {
  assert.equal(shouldMorphNavbarToPill(0), false);
  assert.equal(shouldMorphNavbarToPill(80), false);
  assert.equal(shouldMorphNavbarToPill(81), true);
  assert.equal(shouldMorphNavbarToPill(320), true);
});

test("computeFlipInvertTransform computes accurate center translation and scale ratios", () => {
  const origin = { left: 100, top: 200, width: 200, height: 100 };
  const target = { left: 420, top: 150, width: 600, height: 400 };
  const delta = computeFlipInvertTransform(origin, target);

  // origin center = (200, 250), target center = (720, 350) -> dx = -520, dy = -100
  assert.equal(delta.translateX, -520);
  assert.equal(delta.translateY, -100);
  assert.equal(delta.scaleX, 0.3333);
  assert.equal(delta.scaleY, 0.25);
  assert.ok(delta.transformString.includes("translate3d(-520px, -100px, 0)"));
});

test("computePageScrollProgress returns bounded [0, 1] ratio", () => {
  assert.equal(computePageScrollProgress(0, 900, 4500), 0);
  assert.equal(computePageScrollProgress(1800, 900, 4500), 0.5);
  assert.equal(computePageScrollProgress(5000, 900, 4500), 1);
});

test("interpolateSvgWavePath generates valid SVG path commands across scroll progress", () => {
  const pathStart = interpolateSvgWavePath(0);
  const pathMid = interpolateSvgWavePath(0.5);
  const pathEnd = interpolateSvgWavePath(1);

  assert.ok(pathStart.startsWith("M0,64 C360,"));
  assert.notEqual(pathStart, pathMid);
  assert.notEqual(pathMid, pathEnd);
  assert.ok(pathEnd.endsWith("L1440,96 L0,96 Z"));
});

test("computeCircleRevealClipPath produces expanding and collapsing circle clip-path strings", () => {
  assert.equal(computeCircleRevealClipPath(false, 90, 5), "circle(0% at 90% 5%)");
  assert.equal(computeCircleRevealClipPath(true, 90, 5), "circle(150% at 90% 5%)");
  assert.equal(MORPH_SYSTEM_DEFAULTS.easingCss, "cubic-bezier(0.22, 1, 0.36, 1)");
});

test("computeRoadmapProgressState calculates stroke offset and active stops monotonically", () => {
  const start = computeRoadmapProgressState(0, 1000, 4);
  assert.equal(start.strokeDashoffset, 1000);
  assert.equal(start.activeStopCount, 1);

  const mid = computeRoadmapProgressState(0.55, 1000, 4);
  assert.equal(mid.strokeDashoffset, 450);
  assert.equal(mid.activeStopCount, 3);

  const end = computeRoadmapProgressState(1.2, 1000, 4);
  assert.equal(end.clampedProgress, 1);
  assert.equal(end.strokeDashoffset, 0);
  assert.equal(end.activeStopCount, 4);
});

test("computeConsoleDeckTransform smoothly flattens tilt, enlarges at center, and tracks golden spotlight", () => {
  const entry = computeConsoleDeckTransform(0);
  const mid = computeConsoleDeckTransform(0.5);
  const exit = computeConsoleDeckTransform(1);

  assert.ok(entry.rotateXDeg > 10);
  assert.equal(mid.rotateXDeg, 0);
  assert.ok(mid.scale > entry.scale);
  assert.ok(mid.goldGlowOpacity > entry.goldGlowOpacity);
  assert.ok(exit.rotateXDeg < 0);
  assert.ok(exit.spotXPercent > entry.spotXPercent);
});

test("computeExplodedHeroLayers increases Z-depth and Y-lift separation along scroll progress", () => {
  const rest = computeExplodedHeroLayers(0, 4);
  const exploded = computeExplodedHeroLayers(1, 4);

  assert.equal(rest.length, 4);
  assert.ok(Math.abs(exploded[3].translateZPx) > Math.abs(rest[3].translateZPx));
  assert.ok(exploded[2].translateYPx < rest[2].translateYPx);
});

test("computeCarouselVelocityScale widens cards proportionally to scroll speed with safe clamp", () => {
  const idle = computeCarouselVelocityScale(0);
  const fast = computeCarouselVelocityScale(1500);
  const extreme = computeCarouselVelocityScale(-9000);

  assert.equal(idle.scaleX, 1);
  assert.ok(fast.scaleX > 1 && fast.scaleX < extreme.scaleX);
  assert.equal(extreme.scaleX, 1.085);
});

test("resolveSectionTransitionMeta resolves clean section code and label", () => {
  assert.deepEqual(resolveSectionTransitionMeta("#profil"), {
    id: "profil",
    code: "06",
    label: "Console Portal Sekolah"
  });
  assert.equal(resolveSectionTransitionMeta("galeri").code, "10");
});
