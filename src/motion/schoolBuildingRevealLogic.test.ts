import test from "node:test";
import assert from "node:assert/strict";
import {
  getBuildingRevealConfig,
  computeHeroBuilding3DFrame,
  computeProfileBannerLandingFrame
} from "./schoolBuildingRevealLogic";

test("getBuildingRevealConfig scales 3D depth by breakpoint and respects reduced-motion", () => {
  const desktop = getBuildingRevealConfig(1440, false);
  const tablet = getBuildingRevealConfig(820, false);
  const mobile = getBuildingRevealConfig(390, false);
  const reduced = getBuildingRevealConfig(1440, true);

  assert.equal(desktop.tier, "desktop");
  assert.equal(desktop.pinHero, true);
  assert.equal(desktop.baseSyncScale, 1.05);
  assert.ok(desktop.maxTranslateZPx > tablet.maxTranslateZPx);

  assert.equal(tablet.tier, "tablet");
  assert.equal(tablet.pinHero, true);

  assert.equal(mobile.tier, "mobile");
  assert.equal(mobile.pinHero, false);
  assert.ok(mobile.maxTranslateZPx > 0 && mobile.maxTranslateZPx < tablet.maxTranslateZPx);

  assert.equal(reduced.tier, "reduced");
  assert.equal(reduced.enabled, false);
  assert.equal(reduced.pinHero, false);
});

test("Stage 1 (INITIAL HERO): background normal, foreground invisible & pixel-synchronized at baseSyncScale", () => {
  const cfg = getBuildingRevealConfig(1440, false);
  const initial = computeHeroBuilding3DFrame(0, cfg, 900);

  assert.equal(initial.fgOpacity, 0);
  assert.equal(initial.bgOpacity, 1);
  assert.equal(initial.heroUiOpacity, 1);
  assert.equal(initial.scale, cfg.baseSyncScale);
  assert.equal(initial.translateYPx, 0);
  assert.equal(initial.translateZPx, 0);
  assert.equal(initial.dropShadowAlpha, 0);
});

test("Stages 2-4 (EMERGENCE -> 3D DEPTH -> CINEMATIC MOVEMENT): cutout emerges, lifts in Z, casts natural drop-shadow, glides down, and fades background", () => {
  const cfg = getBuildingRevealConfig(1440, false);
  const emerge = computeHeroBuilding3DFrame(0.2, cfg, 900);
  const depth = computeHeroBuilding3DFrame(0.55, cfg, 900);
  const move = computeHeroBuilding3DFrame(0.84, cfg, 900);

  // Stage 2: Foreground emerges cleanly over background
  assert.equal(emerge.fgOpacity, 1);
  assert.ok(emerge.scale >= cfg.baseSyncScale);

  // Stage 3: 3D Depth — scale, translateZ, and natural contour drop-shadow increase
  assert.ok(depth.translateZPx > 150);
  assert.ok(depth.scale > emerge.scale);
  assert.ok(depth.dropShadowBlurPx > emerge.dropShadowBlurPx);
  assert.ok(depth.dropShadowAlpha > 0.45);

  // Stage 4: Cinematic Movement — glides downward & Hero background fades out
  assert.ok(move.translateYPx > depth.translateYPx);
  assert.ok(move.bgOpacity < depth.bgOpacity);
  assert.ok(move.bgOpacity < 0.45);
  assert.ok(move.bgParallaxYPercent > depth.bgParallaxYPercent);
});

test("Reverse scroll returns deterministically to exact Stage 1 initial state", () => {
  const cfg = getBuildingRevealConfig(1440, false);
  const mid = computeHeroBuilding3DFrame(0.5, cfg, 900);
  const backToStart = computeHeroBuilding3DFrame(0, cfg, 900);

  assert.ok(mid.fgOpacity > 0.9);
  assert.equal(backToStart.fgOpacity, 0);
  assert.equal(backToStart.bgOpacity, 1);
  assert.equal(backToStart.heroUiOpacity, 1);
  assert.equal(backToStart.scale, cfg.baseSyncScale);
});

test("Stage 5 (PROFILE LANDING): frameless cutout lands smoothly at identity transform", () => {
  const cfg = getBuildingRevealConfig(1440, false);
  const entering = computeProfileBannerLandingFrame(0, cfg);
  const landed = computeProfileBannerLandingFrame(1, cfg);

  assert.ok(entering.translateYPx < 0);
  assert.ok(entering.translateZPx > 0);
  assert.ok(entering.scale > 1);

  assert.equal(landed.opacity, 1);
  assert.equal(landed.translateYPx, 0);
  assert.equal(landed.translateZPx, 0);
  assert.equal(landed.scale, 1);
  assert.equal(landed.rotateXDeg, 0);
  assert.ok(landed.dropShadowBlurPx > 0);
});

test("prefers-reduced-motion keeps Hero cutout hidden and Profile building statically visible", () => {
  const reduced = getBuildingRevealConfig(1440, true);
  const hero = computeHeroBuilding3DFrame(0.5, reduced, 900);
  const profil = computeProfileBannerLandingFrame(0, reduced);

  assert.equal(hero.fgOpacity, 0);
  assert.equal(hero.bgOpacity, 1);
  assert.equal(profil.opacity, 1);
  assert.equal(profil.translateYPx, 0);
  assert.equal(profil.scale, 1);
});
