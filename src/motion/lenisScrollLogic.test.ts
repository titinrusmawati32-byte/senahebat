import test from "node:test";
import assert from "node:assert/strict";
import {
  LENIS_BASE_OPTIONS,
  DEFAULT_ANCHOR_HEADER_OFFSET_PX,
  resolveLenisActivation,
  resolveAnchorScrollTarget
} from "./lenisScrollLogic";

test("LENIS_BASE_OPTIONS matches the required global Lenis configuration exactly", () => {
  assert.deepEqual(LENIS_BASE_OPTIONS, {
    autoRaf: true,
    duration: 1.2,
    smoothWheel: true,
    syncTouch: false,
    wheelMultiplier: 1,
    touchMultiplier: 1,
    infinite: false
  });
});

test("resolveLenisActivation activates smooth scroll on desktop and non-coarse tablet with exact options", () => {
  const desktop = resolveLenisActivation(1440, false, false);
  assert.equal(desktop.enabled, true);
  assert.equal(desktop.mode, "desktop-smooth");
  assert.deepEqual(desktop.options, LENIS_BASE_OPTIONS);

  const tabletFine = resolveLenisActivation(900, false, false);
  assert.equal(tabletFine.enabled, true);
  assert.equal(tabletFine.mode, "tablet-smooth");
  assert.equal(tabletFine.options?.syncTouch, false);
});

test("resolveLenisActivation disables Lenis for prefers-reduced-motion and preserves native touch on mobile", () => {
  const reducedDesktop = resolveLenisActivation(1440, true, false);
  assert.equal(reducedDesktop.enabled, false);
  assert.equal(reducedDesktop.mode, "reduced-motion");
  assert.equal(reducedDesktop.options, null);

  const mobile = resolveLenisActivation(390, false, true);
  assert.equal(mobile.enabled, false);
  assert.equal(mobile.mode, "native-touch");
  assert.equal(mobile.options, null);

  const mobileNarrowFine = resolveLenisActivation(600, false, false);
  assert.equal(mobileNarrowFine.enabled, false);
  assert.equal(mobileNarrowFine.mode, "native-touch");

  const touchTablet = resolveLenisActivation(820, false, true);
  assert.equal(touchTablet.enabled, false);
  assert.equal(touchTablet.mode, "native-touch");
});

test("resolveAnchorScrollTarget identifies back-to-top anchors, section anchors, and invalid hashes", () => {
  const beranda = resolveAnchorScrollTarget("#beranda");
  assert.deepEqual(beranda, {
    valid: true,
    targetId: "beranda",
    isBackToTop: true,
    offsetPx: 0
  });

  const top = resolveAnchorScrollTarget("#top");
  assert.deepEqual(top, {
    valid: true,
    targetId: "top",
    isBackToTop: true,
    offsetPx: 0
  });

  const profil = resolveAnchorScrollTarget("#profil");
  assert.deepEqual(profil, {
    valid: true,
    targetId: "profil",
    isBackToTop: false,
    offsetPx: DEFAULT_ANCHOR_HEADER_OFFSET_PX
  });

  const indexHash = resolveAnchorScrollTarget("index.html#spmb");
  assert.equal(indexHash.valid, true);
  assert.equal(indexHash.targetId, "spmb");
  assert.equal(indexHash.isBackToTop, false);

  assert.equal(resolveAnchorScrollTarget("#").valid, false);
  assert.equal(resolveAnchorScrollTarget("#!").valid, false);
  assert.equal(resolveAnchorScrollTarget("https://example.com").valid, false);
  assert.equal(resolveAnchorScrollTarget(null).valid, false);
});
