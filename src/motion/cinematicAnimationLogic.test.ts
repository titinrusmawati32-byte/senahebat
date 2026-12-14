import test from "node:test";
import assert from "node:assert/strict";
import {
  getLenisConfigForDevice,
  computeHeroMouseParallax,
  computeCardTilt3D,
  computeMagneticVector,
  computeHorizontalGalleryMetrics,
  computeLiquidDistortionParams,
  computeParallaxImageRange,
  CINEMATIC_MOTION_DEFAULTS
} from "./cinematicAnimationLogic";

test("getLenisConfigForDevice enables smooth scroll on desktop and disables for reduced-motion or mobile touch", () => {
  const desktop = getLenisConfigForDevice(1440, false, false);
  assert.equal(desktop.enabled, true);
  assert.equal(desktop.smoothWheel, true);
  assert.ok(desktop.duration > 0.8 && desktop.duration <= 1.5);

  const reduced = getLenisConfigForDevice(1440, true, false);
  assert.equal(reduced.enabled, false);
  assert.equal(reduced.smoothWheel, false);

  const mobile = getLenisConfigForDevice(390, false, true);
  assert.equal(mobile.enabled, false);
});

test("computeHeroMouseParallax computes opposing background/foreground 3D offsets and zeros on reduced motion", () => {
  const rightDown = computeHeroMouseParallax(1, 1, 1, false);
  assert.ok(rightDown.bgX < 0, "Background should counter-shift opposite cursor X");
  assert.ok(rightDown.decoNearX > 0, "Foreground decorative layer should shift with cursor X");
  assert.ok(rightDown.stackRotateY > 0, "3D stack should tilt toward cursor");

  const clamped = computeHeroMouseParallax(5, -5, 1, false);
  assert.equal(clamped.bgX, -CINEMATIC_MOTION_DEFAULTS.heroBgMaxShiftPx);

  const reduced = computeHeroMouseParallax(0.8, 0.4, 1, true);
  assert.equal(reduced.bgX, 0);
  assert.equal(reduced.stackRotateX, 0);
  assert.equal(reduced.decoNearX, 0);
});

test("computeCardTilt3D calculates bounded perspective rotation and specular glow hotspot", () => {
  const topRight = computeCardTilt3D(0.5, -0.5, 9, false);
  assert.equal(topRight.rotateX, 9);
  assert.equal(topRight.rotateY, 9);
  assert.equal(topRight.spotXPercent, 100);
  assert.equal(topRight.spotYPercent, 0);
  assert.ok(topRight.glowOpacity > 0.7);
  assert.ok(topRight.translateZ > 10);

  const center = computeCardTilt3D(0, 0, 9, false);
  assert.equal(center.rotateX, 0);
  assert.equal(center.rotateY, 0);
  assert.equal(center.spotXPercent, 50);
  assert.equal(center.spotYPercent, 50);

  const reduced = computeCardTilt3D(0.4, 0.4, 9, true);
  assert.equal(reduced.rotateX, 0);
  assert.equal(reduced.rotateY, 0);
  assert.equal(reduced.glowOpacity, 0);
});

test("computeMagneticVector clamps button pull and produces proportional inner text parallax", () => {
  const mild = computeMagneticVector(20, 10, 180, 48, 0.25, false);
  assert.equal(mild.btnX, 5);
  assert.ok(mild.innerX > 0 && mild.innerX < mild.btnX);

  const extreme = computeMagneticVector(400, -400, 180, 48, 0.3, false);
  assert.equal(extreme.btnX, CINEMATIC_MOTION_DEFAULTS.magneticMaxPullPx);
  assert.ok(Math.abs(extreme.btnY) <= CINEMATIC_MOTION_DEFAULTS.magneticMaxPullPx);

  const reduced = computeMagneticVector(30, 20, 180, 48, 0.25, true);
  assert.equal(reduced.btnX, 0);
  assert.equal(reduced.innerY, 0);
});

test("computeHorizontalGalleryMetrics enables pinned travel only when track overflows viewport", () => {
  const active = computeHorizontalGalleryMetrics(2400, 1200, 6, false);
  assert.equal(active.enabled, true);
  assert.equal(active.travelX, 1200);
  assert.ok(active.scrollDistancePx >= 1200);

  const fits = computeHorizontalGalleryMetrics(1100, 1200, 3, false);
  assert.equal(fits.enabled, false);
  assert.equal(fits.travelX, 0);

  const reduced = computeHorizontalGalleryMetrics(2400, 1200, 6, true);
  assert.equal(reduced.enabled, false);
});

test("computeLiquidDistortionParams yields subtle ripple on hover and 0 displacement at rest or reduced motion", () => {
  const rest = computeLiquidDistortionParams(500, false, false);
  assert.equal(rest.active, false);
  assert.equal(rest.displacementScale, 0);

  const slowHover = computeLiquidDistortionParams(120, true, false);
  const fastHover = computeLiquidDistortionParams(1600, true, false);
  assert.equal(slowHover.active, true);
  assert.ok(slowHover.displacementScale >= 4.5 && slowHover.displacementScale < fastHover.displacementScale);
  assert.ok(fastHover.displacementScale <= CINEMATIC_MOTION_DEFAULTS.liquidMaxDisplacement);

  const reduced = computeLiquidDistortionParams(1200, true, true);
  assert.equal(reduced.active, false);
  assert.equal(reduced.displacementScale, 0);
});

test("computeParallaxImageRange scales safely across viewport tiers", () => {
  const desk = computeParallaxImageRange("desktop");
  const mob = computeParallaxImageRange("mobile");
  const red = computeParallaxImageRange("reduced");
  assert.ok(desk.scale > mob.scale && mob.scale > red.scale);
  assert.equal(red.fromYPercent, 0);
  assert.equal(red.toYPercent, 0);
});
