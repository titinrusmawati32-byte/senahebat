import React, { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  computeHeroMouseParallax,
  computeCardTilt3D,
  computeMagneticVector,
  computeHorizontalGalleryMetrics,
  computeLiquidDistortionParams,
  computeParallaxImageRange
} from "./cinematicAnimationLogic";
import { getResponsiveMotionTier, parseCounterTarget } from "./motionConfig";

gsap.registerPlugin(ScrollTrigger);

/**
 * Ensures the shared subtle SVG liquid distortion filter exists once in the DOM.
 * Only applied transiently to the actively hovered gallery image for 60 FPS performance.
 */
function ensureLiquidSvgFilter(): {
  turbulence: SVGFETurbulenceElement | null;
  displacement: SVGFEDisplacementMapElement | null;
} {
  let svg = document.getElementById("cinematicLiquidSvgDefs") as SVGSVGElement | null;
  if (!svg) {
    const svgNS = "http://www.w3.org/2000/svg";
    svg = document.createElementNS(svgNS, "svg");
    svg.id = "cinematicLiquidSvgDefs";
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("width", "0");
    svg.setAttribute("height", "0");
    svg.style.position = "fixed";
    svg.style.width = "0";
    svg.style.height = "0";
    svg.style.pointerEvents = "none";
    svg.style.overflow = "hidden";

    const defs = document.createElementNS(svgNS, "defs");
    const filter = document.createElementNS(svgNS, "filter");
    filter.id = "cinematicLiquidFilter";
    filter.setAttribute("x", "-8%");
    filter.setAttribute("y", "-8%");
    filter.setAttribute("width", "116%");
    filter.setAttribute("height", "116%");
    filter.setAttribute("color-interpolation-filters", "sRGB");

    const turb = document.createElementNS(svgNS, "feTurbulence");
    turb.id = "cinematicLiquidTurb";
    turb.setAttribute("type", "fractalNoise");
    turb.setAttribute("baseFrequency", "0.012 0.016");
    turb.setAttribute("numOctaves", "2");
    turb.setAttribute("seed", "3");
    turb.setAttribute("result", "noise");

    const disp = document.createElementNS(svgNS, "feDisplacementMap");
    disp.id = "cinematicLiquidDisp";
    disp.setAttribute("in", "SourceGraphic");
    disp.setAttribute("in2", "noise");
    disp.setAttribute("scale", "0");
    disp.setAttribute("xChannelSelector", "R");
    disp.setAttribute("yChannelSelector", "G");

    filter.appendChild(turb);
    filter.appendChild(disp);
    defs.appendChild(filter);
    svg.appendChild(defs);
    document.body.appendChild(svg);
  }

  return {
    turbulence: document.getElementById("cinematicLiquidTurb") as SVGFETurbulenceElement | null,
    displacement: document.getElementById("cinematicLiquidDisp") as SVGFEDisplacementMapElement | null
  };
}

/**
 * Attaches smooth GPU-composited 3D perspective tilt + specular glow tracking to an element.
 */
function bind3DPerspectiveTilt(
  card: HTMLElement,
  maxTiltDeg: number,
  reduceMotion: boolean
): () => void {
  if (reduceMotion || card.dataset.cinematicTiltBound === "1") return () => {};
  card.dataset.cinematicTiltBound = "1";
  card.classList.add("cinematic-tilt-card");

  const rxTo = gsap.quickTo(card, "rotateX", { duration: 0.42, ease: "power3.out" });
  const ryTo = gsap.quickTo(card, "rotateY", { duration: 0.42, ease: "power3.out" });
  const zTo = gsap.quickTo(card, "z", { duration: 0.42, ease: "power3.out" });

  let rect: DOMRect | null = null;

  const onEnter = () => {
    rect = card.getBoundingClientRect();
    card.classList.add("is-tilting");
    gsap.set(card, { transformPerspective: 1200, transformStyle: "preserve-3d" });
  };

  const onMove = (ev: MouseEvent) => {
    if (!rect) rect = card.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const relX = (ev.clientX - rect.left) / rect.width - 0.5;
    const relY = (ev.clientY - rect.top) / rect.height - 0.5;
    const state = computeCardTilt3D(relX, relY, maxTiltDeg, false);
    rxTo(state.rotateX);
    ryTo(state.rotateY);
    zTo(state.translateZ);
    card.style.setProperty("--tilt-glow-x", `${state.spotXPercent}%`);
    card.style.setProperty("--tilt-glow-y", `${state.spotYPercent}%`);
    card.style.setProperty("--tilt-glow-opacity", `${state.glowOpacity}`);
  };

  const onLeave = () => {
    rect = null;
    card.classList.remove("is-tilting");
    rxTo(0);
    ryTo(0);
    zTo(0);
    card.style.setProperty("--tilt-glow-opacity", "0");
  };

  card.addEventListener("mouseenter", onEnter, { passive: true });
  card.addEventListener("mousemove", onMove, { passive: true });
  card.addEventListener("mouseleave", onLeave, { passive: true });

  return () => {
    card.removeEventListener("mouseenter", onEnter);
    card.removeEventListener("mousemove", onMove);
    card.removeEventListener("mouseleave", onLeave);
    delete card.dataset.cinematicTiltBound;
  };
}

export const CinematicMotionEnhancer: React.FC = () => {
  useEffect(() => {
    const cleanups: Array<() => void> = [];
    const scrollTriggers: ScrollTrigger[] = [];

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
    const isCoarsePointer =
      typeof window !== "undefined" &&
      Boolean(window.matchMedia?.("(pointer: coarse)").matches);
    const viewportWidth = window.innerWidth || 1440;
    const isDesktopFine = viewportWidth >= 1024 && !isCoarsePointer;
    const motionTier = getResponsiveMotionTier(viewportWidth, prefersReducedMotion);

    // Lenis smooth scroll is managed globally as a single standalone instance in LenisSmoothScroll.tsx.

    if (prefersReducedMotion) {
      return () => {
        cleanups.forEach((fn) => fn());
      };
    }

    // =========================================================================
    // 1. HERO SECTION: 3D MOUSE MOVEMENT, FLOATING DECO, HERO->ABOUT DEPTH BRIDGE, MAGNETIC CTAS
    // =========================================================================
    const heroSection = document.getElementById("beranda");
    const heroCanvas = document.getElementById("heroPavilionWrap");
    const heroStack = document.getElementById("heroExplodedStack");
    const heroDecoNear = gsap.utils.toArray<HTMLElement>('[data-hero-deco="near"]');
    const heroDecoFar = gsap.utils.toArray<HTMLElement>('[data-hero-deco="far"]');

    if (heroSection && isDesktopFine) {
      const decoNearX = heroDecoNear.map((el) =>
        gsap.quickTo(el, "x", { duration: 0.72, ease: "power3.out" })
      );
      const decoNearY = heroDecoNear.map((el) =>
        gsap.quickTo(el, "y", { duration: 0.72, ease: "power3.out" })
      );
      const decoFarX = heroDecoFar.map((el) =>
        gsap.quickTo(el, "x", { duration: 0.95, ease: "power3.out" })
      );
      const decoFarY = heroDecoFar.map((el) =>
        gsap.quickTo(el, "y", { duration: 0.95, ease: "power3.out" })
      );

      let heroRect: DOMRect | null = null;
      const mouseProxy = {
        bgX: 0,
        bgY: 0,
        bgRx: 0,
        bgRy: 0,
        stRx: 0,
        stRy: 0,
        stX: 0,
        stY: 0
      };

      const applyHeroVars = () => {
        if (heroCanvas) {
          heroCanvas.style.setProperty("--hero-mx", `${mouseProxy.bgX.toFixed(2)}px`);
          heroCanvas.style.setProperty("--hero-my", `${mouseProxy.bgY.toFixed(2)}px`);
          heroCanvas.style.setProperty("--hero-rx", `${mouseProxy.bgRx.toFixed(2)}deg`);
          heroCanvas.style.setProperty("--hero-ry", `${mouseProxy.bgRy.toFixed(2)}deg`);
        }
        if (heroStack) {
          heroStack.style.setProperty("--stack-mx", `${mouseProxy.stX.toFixed(2)}px`);
          heroStack.style.setProperty("--stack-my", `${mouseProxy.stY.toFixed(2)}px`);
          heroStack.style.setProperty("--stack-rx", `${mouseProxy.stRx.toFixed(2)}deg`);
          heroStack.style.setProperty("--stack-ry", `${mouseProxy.stRy.toFixed(2)}deg`);
        }
      };

      const onHeroEnter = () => {
        heroRect = heroSection.getBoundingClientRect();
      };

      const onHeroMove = (ev: MouseEvent) => {
        if (!heroRect) heroRect = heroSection.getBoundingClientRect();
        if (!heroRect.width || !heroRect.height) return;
        const normX = ((ev.clientX - heroRect.left) / heroRect.width) * 2 - 1;
        const normY = ((ev.clientY - heroRect.top) / heroRect.height) * 2 - 1;
        const p = computeHeroMouseParallax(normX, normY, 1, false);

        gsap.to(mouseProxy, {
          bgX: p.bgX,
          bgY: p.bgY,
          bgRx: p.bgRotateX,
          bgRy: p.bgRotateY,
          stRx: p.stackRotateX,
          stRy: p.stackRotateY,
          stX: p.stackShiftX,
          stY: p.stackShiftY,
          duration: 0.65,
          ease: "power3.out",
          overwrite: "auto",
          onUpdate: applyHeroVars
        });

        decoNearX.forEach((fn) => fn(p.decoNearX));
        decoNearY.forEach((fn) => fn(p.decoNearY));
        decoFarX.forEach((fn) => fn(p.decoFarX));
        decoFarY.forEach((fn) => fn(p.decoFarY));
      };

      const onHeroLeave = () => {
        heroRect = null;
        gsap.to(mouseProxy, {
          bgX: 0,
          bgY: 0,
          bgRx: 0,
          bgRy: 0,
          stRx: 0,
          stRy: 0,
          stX: 0,
          stY: 0,
          duration: 0.9,
          ease: "power3.out",
          overwrite: "auto",
          onUpdate: applyHeroVars
        });
        decoNearX.forEach((fn) => fn(0));
        decoNearY.forEach((fn) => fn(0));
        decoFarX.forEach((fn) => fn(0));
        decoFarY.forEach((fn) => fn(0));
      };

      heroSection.addEventListener("mouseenter", onHeroEnter, { passive: true });
      heroSection.addEventListener("mousemove", onHeroMove, { passive: true });
      heroSection.addEventListener("mouseleave", onHeroLeave, { passive: true });

      cleanups.push(() => {
        heroSection.removeEventListener("mouseenter", onHeroEnter);
        heroSection.removeEventListener("mousemove", onHeroMove);
        heroSection.removeEventListener("mouseleave", onHeroLeave);
      });
    }

    // Hero scroll transition is orchestrated by SchoolBuildingScrollReveal (3D School Building Scroll Reveal)

    // Enhanced Magnetic Hover Interaction on CTA buttons (with inner text micro-shift & elastic release)
    if (isDesktopFine) {
      const magneticSelectors =
        ".btn-gridora-pill, .btn-gridora-ghost, .btn-gridora-light, .wl-btn-primary, .wl-anatomy-toggle-btn";
      const magneticButtons = gsap.utils.toArray<HTMLElement>(magneticSelectors);

      magneticButtons.forEach((btn) => {
        if (btn.dataset.cinematicMagneticBound === "1") return;
        btn.dataset.cinematicMagneticBound = "1";

        const innerEl = btn.querySelector<HTMLElement>(".wl-btn-sweep-inner, span");
        const xTo = gsap.quickTo(btn, "x", { duration: 0.36, ease: "power3.out" });
        const yTo = gsap.quickTo(btn, "y", { duration: 0.36, ease: "power3.out" });
        const innerXTo = innerEl
          ? gsap.quickTo(innerEl, "x", { duration: 0.42, ease: "power3.out" })
          : null;
        const innerYTo = innerEl
          ? gsap.quickTo(innerEl, "y", { duration: 0.42, ease: "power3.out" })
          : null;

        let rect: DOMRect | null = null;
        const onEnter = () => {
          rect = btn.getBoundingClientRect();
        };
        const onMove = (ev: MouseEvent) => {
          if (!rect) rect = btn.getBoundingClientRect();
          const relX = ev.clientX - (rect.left + rect.width / 2);
          const relY = ev.clientY - (rect.top + rect.height / 2);
          const vec = computeMagneticVector(relX, relY, rect.width, rect.height, 0.24, false);
          xTo(vec.btnX);
          yTo(vec.btnY);
          innerXTo?.(vec.innerX);
          innerYTo?.(vec.innerY);
        };
        const onLeave = () => {
          rect = null;
          gsap.to(btn, {
            x: 0,
            y: 0,
            duration: 0.58,
            ease: "elastic.out(1, 0.45)",
            overwrite: "auto"
          });
          if (innerEl) {
            gsap.to(innerEl, {
              x: 0,
              y: 0,
              duration: 0.52,
              ease: "elastic.out(1, 0.5)",
              overwrite: "auto"
            });
          }
        };

        btn.addEventListener("mouseenter", onEnter, { passive: true });
        btn.addEventListener("mousemove", onMove, { passive: true });
        btn.addEventListener("mouseleave", onLeave, { passive: true });

        cleanups.push(() => {
          btn.removeEventListener("mouseenter", onEnter);
          btn.removeEventListener("mousemove", onMove);
          btn.removeEventListener("mouseleave", onLeave);
          delete btn.dataset.cinematicMagneticBound;
        });
      });
    }

    // =========================================================================
    // 2. ABOUT SCHOOL SECTION: SCROLL-TRIGGERED IMAGE REVEAL + SCALE & PARALLAX + STAGGERED TEXT
    // =========================================================================
    const imgParallax = computeParallaxImageRange(motionTier);
    const aboutPhotoFrames = gsap.utils.toArray<HTMLElement>(
      "#alur-proses .wl-mock-photo-box, #program .wl-stop-card-media"
    );

    aboutPhotoFrames.forEach((frame) => {
      const img = frame.querySelector<HTMLImageElement>("img");
      if (!img) return;

      const revealTween = gsap.fromTo(
        frame,
        {
          clipPath: "inset(10% 4% 10% 4% round 18px)",
          opacity: 0.4
        },
        {
          clipPath: "inset(0% 0% 0% 0% round 18px)",
          opacity: 1,
          duration: 0.92,
          ease: "expo.out",
          clearProps: "clipPath",
          scrollTrigger: {
            trigger: frame,
            start: "top 88%",
            toggleActions: "play none none none"
          }
        }
      );
      if (revealTween.scrollTrigger) scrollTriggers.push(revealTween.scrollTrigger);

      const parallaxTween = gsap.fromTo(
        img,
        { yPercent: imgParallax.fromYPercent, scale: imgParallax.scale },
        {
          yPercent: imgParallax.toYPercent,
          scale: Math.max(1.03, imgParallax.scale - 0.04),
          ease: "none",
          scrollTrigger: {
            trigger: frame,
            start: "top bottom",
            end: "bottom top",
            scrub: 0.65
          }
        }
      );
      if (parallaxTween.scrollTrigger) scrollTriggers.push(parallaxTween.scrollTrigger);
    });

    // Staggered text reveal on Vision/Mission list items & About descriptions
    const misiListItems = gsap.utils.toArray<HTMLElement>("#wsCardMisi .gridora-misi-list li");
    if (misiListItems.length > 0) {
      const misiTween = gsap.fromTo(
        misiListItems,
        { y: 18, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.62,
          stagger: 0.08,
          ease: "power3.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: "#wsCardMisi",
            start: "top 85%",
            toggleActions: "play none none none"
          }
        }
      );
      if (misiTween.scrollTrigger) scrollTriggers.push(misiTween.scrollTrigger);
    }

    // =========================================================================
    // 3. VISION & MISSION SECTION: 3D FLOATING GLASS CARDS + PERSPECTIVE TILT & GLOW
    // =========================================================================
    const glassCardSelectors = [
      "#profil .gridora-ws-panel-card",
      "#profil .gridora-ws-side-card",
      "#profil .gridora-visi-highlight",
      "#wsCardMisi",
      "#wsCardIdentitas"
    ];
    const visionMissionCards = gsap.utils.toArray<HTMLElement>(glassCardSelectors.join(", "));
    visionMissionCards.forEach((card) => {
      card.classList.add("cinematic-glass-3d");
      if (isDesktopFine) {
        const tiltDeg = card.classList.contains("gridora-visi-highlight") ? 7.5 : 5.5;
        cleanups.push(bind3DPerspectiveTilt(card, tiltDeg, false));
      }
    });

    // =========================================================================
    // 4. ACHIEVEMENTS SECTION (#angka-mutu): ANIMATED COUNTERS + STAGGERED SCALE + 3D TILT
    // =========================================================================
    const metricCards = gsap.utils.toArray<HTMLElement>("#angka-mutu .wl-metric-card");
    metricCards.forEach((card) => {
      if (isDesktopFine) {
        cleanups.push(bind3DPerspectiveTilt(card, 7.2, false));
      }
    });

    // Animate all numeric achievement counters cleanly with tabular-nums
    const achievementCounters = gsap.utils.toArray<HTMLElement>(
      "#angka-mutu .stat-number, #profil .gridora-kpi-val"
    );
    achievementCounters.forEach((el) => {
      if (el.dataset.cinematicCounterBound === "1") return;
      const raw = (el.getAttribute("data-counter-target") || el.textContent || "").trim();
      const parsed = parseCounterTarget(raw);
      if (parsed.numericValue === null || parsed.numericValue <= 0) return;

      el.dataset.cinematicCounterBound = "1";
      el.setAttribute("data-counter-target", raw);
      el.classList.add("cinematic-tabular-num");

      const customStart = Number(el.getAttribute("data-counter-start"));
      const startVal =
        Number.isFinite(customStart) && customStart >= 0 && customStart < parsed.numericValue
          ? customStart
          : 0;

      const proxy = { val: startVal };
      const counterTween = gsap.to(proxy, {
        val: parsed.numericValue,
        duration: 1.55,
        ease: "power3.out",
        scrollTrigger: {
          trigger: el,
          start: "top 90%",
          toggleActions: "play none none none"
        },
        onUpdate: () => {
          el.textContent = `${parsed.prefix}${Math.round(proxy.val)}${parsed.suffix}`;
        }
      });
      if (counterTween.scrollTrigger) scrollTriggers.push(counterTween.scrollTrigger);
    });

    // =========================================================================
    // 5. FACILITIES SECTION (#fasilitas): HORIZONTAL SCROLLING GALLERY + REVEAL + 3D TILT + ZOOM
    // =========================================================================
    const fasilitasSection = document.getElementById("fasilitas");
    const fasilitasViewport = document.getElementById("fasilitasViewport");
    const fasilitasContainer = document.getElementById("fasilitasContainer");
    const fasilitasProgressFill = document.getElementById("fasilitasScrollProgressFill");
    const fasilitasPrevBtn = document.getElementById("fasilitasPrevBtn");
    const fasilitasNextBtn = document.getElementById("fasilitasNextBtn");

    let fasilitasPinTrigger: ScrollTrigger | null = null;
    let fasilitasCardCleanups: Array<() => void> = [];

    const teardownFasilitasHorizontal = () => {
      if (fasilitasPinTrigger) {
        fasilitasPinTrigger.kill();
        fasilitasPinTrigger = null;
      }
      if (fasilitasContainer) {
        gsap.set(fasilitasContainer, { clearProps: "x,transform" });
      }
      fasilitasCardCleanups.forEach((fn) => fn());
      fasilitasCardCleanups = [];
    };

    const setupFasilitasHorizontalGallery = () => {
      if (!fasilitasSection || !fasilitasViewport || !fasilitasContainer) return;
      teardownFasilitasHorizontal();

      const cards = Array.from(fasilitasContainer.children).filter((el): el is HTMLElement =>
        el.classList.contains("card")
      );
      if (cards.length === 0) return;

      // Wrap facility images in a clean clipped reveal frame for zoom & curtain reveal
      cards.forEach((card, idx) => {
        card.classList.add("fasilitas-h-card");
        card.style.setProperty("--fas-idx", String(idx));

        const directImg = card.querySelector<HTMLElement>(":scope > img, :scope > .card-img");
        if (directImg && !directImg.parentElement?.classList.contains("fasilitas-media-frame")) {
          const mediaWrap = document.createElement("div");
          mediaWrap.className = "fasilitas-media-frame";
          directImg.parentElement?.insertBefore(mediaWrap, directImg);
          mediaWrap.appendChild(directImg);
        }

        if (isDesktopFine) {
          fasilitasCardCleanups.push(bind3DPerspectiveTilt(card, 6.8, false));
        }

        // Image curtain reveal on entry
        const mediaFrame = card.querySelector<HTMLElement>(".fasilitas-media-frame");
        if (mediaFrame) {
          gsap.fromTo(
            mediaFrame,
            { clipPath: "inset(0% 0% 100% 0% round 16px)", opacity: 0.45 },
            {
              clipPath: "inset(0% 0% 0% 0% round 16px)",
              opacity: 1,
              duration: 0.85,
              delay: Math.min(idx * 0.07, 0.35),
              ease: "expo.out",
              clearProps: "clipPath",
              scrollTrigger: {
                trigger: fasilitasSection,
                start: "top 82%",
                once: true
              }
            }
          );
        }
      });

      const currentViewportW = fasilitasViewport.clientWidth || window.innerWidth;
      const currentTrackW = fasilitasContainer.scrollWidth;
      const metrics = computeHorizontalGalleryMetrics(
        currentTrackW,
        currentViewportW,
        cards.length,
        false
      );

      // Desktop pinned horizontal scroll experience
      if (window.innerWidth >= 1024 && metrics.enabled) {
        fasilitasSection.classList.add("is-horizontal-pinned");

        const hTween = gsap.to(fasilitasContainer, {
          x: () => {
            const vw = fasilitasViewport.clientWidth || window.innerWidth;
            const sw = fasilitasContainer.scrollWidth;
            return -Math.max(0, sw - vw);
          },
          ease: "none",
          scrollTrigger: {
            trigger: fasilitasSection,
            start: "top 84px",
            end: () => {
              const vw = fasilitasViewport.clientWidth || window.innerWidth;
              const sw = fasilitasContainer.scrollWidth;
              return `+=${Math.max(360, Math.round((sw - vw) * 1.08))}`;
            },
            pin: true,
            pinSpacing: true,
            scrub: 0.72,
            invalidateOnRefresh: true,
            anticipatePin: 1,
            onUpdate: (self) => {
              if (fasilitasProgressFill) {
                fasilitasProgressFill.style.transform = `scaleX(${Math.max(0.06, self.progress).toFixed(4)})`;
              }
            }
          }
        });

        fasilitasPinTrigger = hTween.scrollTrigger || null;
      } else {
        fasilitasSection.classList.remove("is-horizontal-pinned");
        // Sync progress bar with native horizontal touch scroll on tablet/mobile
        const onNativeScroll = () => {
          const maxScroll = Math.max(1, fasilitasViewport.scrollWidth - fasilitasViewport.clientWidth);
          const ratio = Math.max(0.06, Math.min(1, fasilitasViewport.scrollLeft / maxScroll));
          if (fasilitasProgressFill) {
            fasilitasProgressFill.style.transform = `scaleX(${ratio.toFixed(4)})`;
          }
        };
        fasilitasViewport.addEventListener("scroll", onNativeScroll, { passive: true });
        onNativeScroll();
        fasilitasCardCleanups.push(() =>
          fasilitasViewport.removeEventListener("scroll", onNativeScroll)
        );
      }

      ScrollTrigger.refresh();
    };

    const stepFasilitasGallery = (direction: -1 | 1) => {
      if (!fasilitasViewport || !fasilitasContainer) return;
      const cards = fasilitasContainer.querySelectorAll<HTMLElement>(".card");
      const count = Math.max(1, cards.length);

      if (fasilitasPinTrigger && window.innerWidth >= 1024) {
        const totalSpan = Math.max(1, fasilitasPinTrigger.end - fasilitasPinTrigger.start);
        const stepPx = totalSpan / Math.max(1, count - 1);
        const currentY = window.scrollY;
        const targetY = Math.max(
          fasilitasPinTrigger.start,
          Math.min(fasilitasPinTrigger.end, currentY + direction * stepPx)
        );
        if (window.__sdnLenis) {
          window.__sdnLenis.scrollTo(targetY, { duration: 0.85 });
        } else {
          window.scrollTo({ top: targetY, behavior: "smooth" });
        }
      } else {
        const cardW = cards[0]?.getBoundingClientRect().width || 320;
        fasilitasViewport.scrollBy({
          left: direction * (cardW + 24),
          behavior: "smooth"
        });
      }
    };

    if (fasilitasPrevBtn) {
      const onPrev = () => stepFasilitasGallery(-1);
      fasilitasPrevBtn.addEventListener("click", onPrev);
      cleanups.push(() => fasilitasPrevBtn.removeEventListener("click", onPrev));
    }
    if (fasilitasNextBtn) {
      const onNext = () => stepFasilitasGallery(1);
      fasilitasNextBtn.addEventListener("click", onNext);
      cleanups.push(() => fasilitasNextBtn.removeEventListener("click", onNext));
    }

    if (fasilitasContainer) {
      let fasRebuildTimer = 0;
      const scheduleFasilitasRebuild = () => {
        window.clearTimeout(fasRebuildTimer);
        fasRebuildTimer = window.setTimeout(() => {
          setupFasilitasHorizontalGallery();
        }, 120);
      };

      if (fasilitasContainer.children.length > 0) {
        scheduleFasilitasRebuild();
      }
      const fasObserver = new MutationObserver(scheduleFasilitasRebuild);
      fasObserver.observe(fasilitasContainer, { childList: true });

      const onResizeFas = () => scheduleFasilitasRebuild();
      window.addEventListener("resize", onResizeFas, { passive: true });

      cleanups.push(() => {
        window.clearTimeout(fasRebuildTimer);
        fasObserver.disconnect();
        window.removeEventListener("resize", onResizeFas);
        teardownFasilitasHorizontal();
      });
    }

    // =========================================================================
    // 6. GALLERY SECTION (#galeri): CINEMATIC REVEAL + SUBTLE LIQUID DISTORTION + PARALLAX
    // =========================================================================
    const galeriContainer = document.getElementById("galeriContainer");
    const { turbulence, displacement } = isDesktopFine
      ? ensureLiquidSvgFilter()
      : { turbulence: null, displacement: null };

    let activeLiquidImg: HTMLImageElement | null = null;
    const liquidState = { scale: 0, freqX: 0.012, freqY: 0.016 };
    let galeriCardCleanups: Array<() => void> = [];
    let galeriParallaxTriggers: ScrollTrigger[] = [];

    const applyLiquidFilterAttrs = () => {
      if (displacement) {
        displacement.setAttribute("scale", liquidState.scale.toFixed(2));
      }
      if (turbulence) {
        turbulence.setAttribute(
          "baseFrequency",
          `${liquidState.freqX.toFixed(4)} ${liquidState.freqY.toFixed(4)}`
        );
      }
    };

    const bindGalleryEffects = () => {
      galeriCardCleanups.forEach((fn) => fn());
      galeriCardCleanups = [];
      galeriParallaxTriggers.forEach((st) => st.kill());
      galeriParallaxTriggers = [];

      if (!galeriContainer) return;
      const cards = Array.from(galeriContainer.querySelectorAll<HTMLElement>(".galeri-card"));
      if (cards.length === 0) return;

      // Cinematic staggered depth & scale reveal (crisp, non-clipping)
      const galReveal = gsap.fromTo(
        cards,
        {
          y: 28,
          opacity: 0,
          scale: 0.965
        },
        {
          y: 0,
          opacity: 1,
          scale: 1,
          duration: 0.72,
          stagger: 0.06,
          ease: "expo.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: galeriContainer,
            start: "top 90%",
            once: true
          }
        }
      );
      if (galReveal.scrollTrigger) galeriParallaxTriggers.push(galReveal.scrollTrigger);

      cards.forEach((card) => {
        const img = card.querySelector<HTMLImageElement>("img");
        if (!img) return;

        // Parallax image movement inside each gallery card (extra scale headroom prevents edge gaps)
        const baseScale = Math.max(1.14, imgParallax.scale + 0.04);
        const pTween = gsap.fromTo(
          img,
          { yPercent: imgParallax.fromYPercent, scale: baseScale },
          {
            yPercent: imgParallax.toYPercent,
            scale: Math.max(1.09, baseScale - 0.04),
            ease: "none",
            scrollTrigger: {
              trigger: card,
              start: "top bottom",
              end: "bottom top",
              scrub: 0.55
            }
          }
        );
        if (pTween.scrollTrigger) galeriParallaxTriggers.push(pTween.scrollTrigger);

        // Subtle Liquid Distortion Effect on desktop pointer hover
        if (isDesktopFine && turbulence && displacement) {
          let lastX = 0;
          let lastY = 0;
          let lastT = performance.now();
          let settleTimer = 0;

          const onEnter = (ev: MouseEvent) => {
            if (activeLiquidImg && activeLiquidImg !== img) {
              activeLiquidImg.style.filter = "";
            }
            activeLiquidImg = img;
            img.style.filter = "url(#cinematicLiquidFilter)";
            lastX = ev.clientX;
            lastY = ev.clientY;
            lastT = performance.now();

            gsap.killTweensOf(liquidState);
            gsap.to(liquidState, {
              scale: 11.5,
              freqX: 0.02,
              freqY: 0.024,
              duration: 0.34,
              ease: "power2.out",
              onUpdate: applyLiquidFilterAttrs,
              onComplete: () => {
                gsap.to(liquidState, {
                  scale: 3.2,
                  freqX: 0.013,
                  freqY: 0.017,
                  duration: 0.58,
                  ease: "power2.out",
                  onUpdate: applyLiquidFilterAttrs
                });
              }
            });
          };

          const onMove = (ev: MouseEvent) => {
            const now = performance.now();
            const dt = Math.max(12, now - lastT);
            const dist = Math.hypot(ev.clientX - lastX, ev.clientY - lastY);
            const speed = (dist / dt) * 1000;
            lastX = ev.clientX;
            lastY = ev.clientY;
            lastT = now;

            const params = computeLiquidDistortionParams(speed, true, false);
            gsap.to(liquidState, {
              scale: params.displacementScale,
              freqX: params.baseFrequencyX,
              freqY: params.baseFrequencyY,
              duration: 0.28,
              ease: "power2.out",
              overwrite: "auto",
              onUpdate: applyLiquidFilterAttrs
            });

            window.clearTimeout(settleTimer);
            settleTimer = window.setTimeout(() => {
              gsap.to(liquidState, {
                scale: 2.2,
                freqX: 0.012,
                freqY: 0.016,
                duration: 0.55,
                ease: "power2.out",
                onUpdate: applyLiquidFilterAttrs
              });
            }, 140);
          };

          const onLeave = () => {
            window.clearTimeout(settleTimer);
            gsap.to(liquidState, {
              scale: 0,
              freqX: 0.012,
              freqY: 0.016,
              duration: 0.45,
              ease: "power3.out",
              overwrite: "auto",
              onUpdate: applyLiquidFilterAttrs,
              onComplete: () => {
                img.style.filter = "";
                if (activeLiquidImg === img) activeLiquidImg = null;
              }
            });
          };

          card.addEventListener("mouseenter", onEnter, { passive: true });
          card.addEventListener("mousemove", onMove, { passive: true });
          card.addEventListener("mouseleave", onLeave, { passive: true });

          galeriCardCleanups.push(() => {
            window.clearTimeout(settleTimer);
            card.removeEventListener("mouseenter", onEnter);
            card.removeEventListener("mousemove", onMove);
            card.removeEventListener("mouseleave", onLeave);
            img.style.filter = "";
          });
        }
      });
    };

    if (galeriContainer) {
      let galRebuildTimer = 0;
      const scheduleGalRebuild = () => {
        window.clearTimeout(galRebuildTimer);
        galRebuildTimer = window.setTimeout(bindGalleryEffects, 120);
      };

      scheduleGalRebuild();
      const galObs = new MutationObserver(scheduleGalRebuild);
      galObs.observe(galeriContainer, { childList: true });

      cleanups.push(() => {
        window.clearTimeout(galRebuildTimer);
        galObs.disconnect();
        galeriCardCleanups.forEach((fn) => fn());
        galeriParallaxTriggers.forEach((st) => st.kill());
      });
    }

    // =========================================================================
    // 7. FOOTER: SMOOTH FADE-UP ENTRANCE + SUBTLE BACKGROUND MOVEMENT
    // =========================================================================
    const footerCard = document.querySelector<HTMLElement>(".site-footer.wl-footer-card");
    if (footerCard) {
      const footerEntrance = gsap.fromTo(
        footerCard,
        { y: 46, opacity: 0.15, scale: 0.98 },
        {
          y: 0,
          opacity: 1,
          scale: 1,
          duration: 0.95,
          ease: "expo.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: footerCard,
            start: "top 92%",
            toggleActions: "play none none none"
          }
        }
      );
      if (footerEntrance.scrollTrigger) scrollTriggers.push(footerEntrance.scrollTrigger);

      const footerTopRow = footerCard.querySelector<HTMLElement>(".wl-footer-top-row");
      const footerBottom = footerCard.querySelector<HTMLElement>(".footer-bottom");
      const footerStaggerTargets = [footerTopRow, footerBottom].filter(Boolean) as HTMLElement[];

      if (footerStaggerTargets.length > 0) {
        const footerItemsTween = gsap.fromTo(
          footerStaggerTargets,
          { y: 24, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.78,
            stagger: 0.14,
            ease: "power3.out",
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: footerCard,
              start: "top 86%",
              toggleActions: "play none none none"
            }
          }
        );
        if (footerItemsTween.scrollTrigger) scrollTriggers.push(footerItemsTween.scrollTrigger);
      }

      const footerTopo = footerCard.querySelector<HTMLElement>(".wl-topo-bg");
      if (footerTopo) {
        const topoParallax = gsap.fromTo(
          footerTopo,
          { yPercent: -10, scale: 1.04 },
          {
            yPercent: 10,
            scale: 1.08,
            ease: "none",
            scrollTrigger: {
              trigger: footerCard,
              start: "top bottom",
              end: "bottom bottom",
              scrub: 0.8
            }
          }
        );
        if (topoParallax.scrollTrigger) scrollTriggers.push(topoParallax.scrollTrigger);
      }
    }

    // Refresh ScrollTrigger once images settle
    const settleRefreshTimer = window.setTimeout(() => {
      ScrollTrigger.refresh();
    }, 500);

    cleanups.push(() => {
      window.clearTimeout(settleRefreshTimer);
      scrollTriggers.forEach((st) => st.kill());
    });

    return () => {
      cleanups.forEach((fn) => fn());
    };
  }, []);

  return null;
};
