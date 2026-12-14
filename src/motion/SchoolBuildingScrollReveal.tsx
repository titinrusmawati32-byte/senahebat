import React, { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  getBuildingRevealConfig,
  computeHeroBuilding3DFrame,
  computeProfileBannerLandingFrame,
  type BuildingRevealTier
} from "./schoolBuildingRevealLogic";

gsap.registerPlugin(ScrollTrigger);

function splitHeadingWordsForReveal(heading: HTMLElement): HTMLElement[] {
  if (heading.dataset.profilWordsSplit === "1") {
    return Array.from(heading.querySelectorAll<HTMLElement>(".profil-reveal-word"));
  }
  const rawText = (heading.textContent || "").trim();
  if (!rawText) return [];
  const words = rawText.split(/\s+/);
  heading.dataset.profilWordsSplit = "1";
  heading.setAttribute("aria-label", rawText);
  heading.innerHTML = words
    .map(
      (word) =>
        `<span class="profil-reveal-word-mask" aria-hidden="true"><span class="profil-reveal-word">${word}</span></span>`
    )
    .join(" ");
  return Array.from(heading.querySelectorAll<HTMLElement>(".profil-reveal-word"));
}

export const SchoolBuildingScrollReveal: React.FC = () => {
  useEffect(() => {
    const heroSection = document.getElementById("beranda");
    const heroCanvas = document.getElementById("heroPavilionWrap");
    const heroStage = document.getElementById("heroBuilding3DStage");
    const heroCutout = document.getElementById("heroBuilding3DCard");
    const heroSplitInner = heroSection?.querySelector<HTMLElement>(".wl-hero-split-inner") || null;
    const photoMorning = document.getElementById("heroPhotoMorning");
    const photoNight = document.getElementById("heroPhotoNight");

    const profilStage = document.getElementById("profilBuildingBannerStage");
    const profilFigure = document.getElementById("profilBuildingBanner");
    const profilMedia = document.getElementById("profilBuildingBannerMedia");
    const profilTitle = document.getElementById("profilRevealTitle");
    const profilSub = document.getElementById("profilRevealSub");

    if (!heroSection || !heroStage || !heroCutout) return;

    let isNightMode = heroSection.getAttribute("data-hero-mode") === "afternoon";

    const syncHeroThemeMode = () => {
      isNightMode = heroSection.getAttribute("data-hero-mode") === "afternoon";
      heroCutout.classList.toggle("is-night-mode", isNightMode);
      profilFigure?.classList.toggle("is-night-mode", isNightMode);
    };
    syncHeroThemeMode();

    const modeObserver = new MutationObserver(syncHeroThemeMode);
    modeObserver.observe(heroSection, {
      attributes: true,
      attributeFilter: ["data-hero-mode"]
    });

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);

    let activeTriggers: ScrollTrigger[] = [];
    let activeTweens: gsap.core.Tween[] = [];
    let currentTier: BuildingRevealTier | null = null;

    const resetInlineState = () => {
      heroCutout.style.opacity = "0";
      heroCutout.style.transform = "";
      heroCutout.style.filter = "";
      heroCutout.dataset.revealProgress = "0";
      if (heroCanvas) {
        heroCanvas.style.opacity = "";
        heroCanvas.classList.remove("is-building-scrubbed");
      }
      if (heroSplitInner) {
        heroSplitInner.style.opacity = "";
        heroSplitInner.style.transform = "";
      }
      if (photoMorning) {
        photoMorning.style.transform = "";
        photoMorning.classList.remove("is-building-scrubbed");
      }
      if (photoNight) {
        photoNight.style.transform = "";
        photoNight.classList.remove("is-building-scrubbed");
      }
    };

    const teardown = () => {
      activeTweens.forEach((tw) => tw.kill());
      activeTweens = [];
      activeTriggers.forEach((st) => st.kill());
      activeTriggers = [];
      resetInlineState();
    };

    const setupScrollReveal = () => {
      const vw = window.innerWidth || 1440;
      const vh = window.innerHeight || 900;
      const config = getBuildingRevealConfig(vw, prefersReducedMotion);

      if (currentTier === config.tier && activeTriggers.length > 0) return;
      teardown();
      currentTier = config.tier;

      heroStage.dataset.revealTier = config.tier;
      heroStage.style.perspective = `${config.perspectivePx}px`;
      if (profilStage) {
        profilStage.style.perspective = `${config.perspectivePx}px`;
      }

      if (!config.enabled) {
        heroStage.style.display = "none";
        if (profilFigure) {
          profilFigure.style.opacity = "1";
          profilFigure.style.transform = "none";
        }
        return;
      }

      heroStage.style.display = "";

      // -----------------------------------------------------------------------
      // STAGES 1 -> 4: INITIAL HERO -> EMERGENCE -> 3D DEPTH -> CINEMATIC MOVEMENT
      // Purely scroll-driven (scrub: 1), 100% reversible on reverse scroll.
      // -----------------------------------------------------------------------
      const applyHeroFrame = (progress: number) => {
        const frame = computeHeroBuilding3DFrame(progress, config, vh);
        heroCutout.dataset.revealProgress = progress.toFixed(3);

        if (progress <= 0.002) {
          // Exact Stage 1: Initial Hero untouched, foreground hidden & synchronized
          heroCutout.style.opacity = "0";
          heroCutout.style.transform = `translate3d(0px, 0px, 0px) scale(${config.baseSyncScale})`;
          heroCutout.style.filter = "none";
          if (heroCanvas) {
            heroCanvas.style.opacity = "";
            heroCanvas.classList.remove("is-building-scrubbed");
          }
          if (photoMorning) {
            photoMorning.style.transform = "";
            photoMorning.classList.remove("is-building-scrubbed");
          }
          if (photoNight) {
            photoNight.style.transform = "";
            photoNight.classList.remove("is-building-scrubbed");
          }
          if (heroSplitInner) {
            heroSplitInner.style.opacity = "";
            heroSplitInner.style.transform = "";
          }
          return;
        }

        heroCutout.style.opacity = String(frame.fgOpacity);
        heroCutout.style.transform = `translate3d(0px, ${frame.translateYPx}px, ${frame.translateZPx}px) scale(${frame.scale}) rotateX(${frame.rotateXDeg}deg) rotateY(${frame.rotateYDeg}deg)`;

        // Natural contour-hugging drop-shadow (NO border, frame, or card box)
        const nightGrade = isNightMode ? "brightness(0.76) contrast(1.06) saturate(0.92) " : "";
        heroCutout.style.filter =
          frame.dropShadowAlpha > 0.01
            ? `${nightGrade}drop-shadow(0px ${frame.dropShadowYPx}px ${frame.dropShadowBlurPx}px rgba(6, 18, 12, ${frame.dropShadowAlpha}))`
            : nightGrade.trim() || "none";

        // Background Hero moves slower with parallax & gradually fades in Stage 4
        const bgTransform = `translate3d(0, ${frame.bgParallaxYPercent}%, 0) scale(${frame.bgScale})`;
        if (heroCanvas) {
          heroCanvas.classList.add("is-building-scrubbed");
          heroCanvas.style.opacity = String(frame.bgOpacity);
        }
        if (photoMorning) {
          photoMorning.classList.add("is-building-scrubbed");
          photoMorning.style.transform = bgTransform;
        }
        if (photoNight) {
          photoNight.classList.add("is-building-scrubbed");
          photoNight.style.transform = bgTransform;
        }

        // Recede Hero text & dock cleanly as building pops forward, restoring smoothly on reverse scroll
        if (heroSplitInner) {
          heroSplitInner.style.opacity = String(frame.heroUiOpacity);
          heroSplitInner.style.transform = `translate3d(0px, ${frame.heroUiTranslateYPx}px, 0px) scale(${frame.heroUiScale})`;
        }
      };

      applyHeroFrame(0);

      const heroProxy = { p: 0 };
      const heroTween = gsap.to(heroProxy, {
        p: 1,
        ease: "none",
        onUpdate: () => applyHeroFrame(heroProxy.p),
        scrollTrigger: {
          trigger: heroSection,
          start: "top top",
          end: config.pinHero
            ? () =>
                `+=${Math.round((window.innerHeight || 900) * (config.pinDistancePercent / 100))}`
            : "bottom top",
          pin: config.pinHero,
          pinSpacing: config.pinHero,
          scrub: 1,
          anticipatePin: config.pinHero ? 1 : 0,
          invalidateOnRefresh: true
        }
      });
      activeTweens.push(heroTween);
      if (heroTween.scrollTrigger) activeTriggers.push(heroTween.scrollTrigger);

      // -----------------------------------------------------------------------
      // STAGE 5: PROFILE LANDING (FRAMELESS TRANSPARENT BUILDING + LIGHT PARALLAX)
      // -----------------------------------------------------------------------
      if (profilStage && profilFigure) {
        const applyLandingFrame = (progress: number) => {
          const lf = computeProfileBannerLandingFrame(progress, config);
          profilFigure.dataset.landingProgress = progress.toFixed(3);
          profilFigure.style.opacity = String(lf.opacity);
          profilFigure.style.transform =
            progress >= 0.998
              ? "translate3d(0px, 0px, 0px) scale(1) rotateX(0deg)"
              : `translate3d(0px, ${lf.translateYPx}px, ${lf.translateZPx}px) scale(${lf.scale}) rotateX(${lf.rotateXDeg}deg)`;

          const nightGrade = isNightMode ? "brightness(0.82) contrast(1.06) " : "";
          profilFigure.style.filter = `${nightGrade}drop-shadow(0px ${lf.dropShadowYPx}px ${lf.dropShadowBlurPx}px rgba(5, 16, 11, ${lf.dropShadowAlpha}))`;
        };

        applyLandingFrame(0);

        const landingProxy = { p: 0 };
        const landingTween = gsap.to(landingProxy, {
          p: 1,
          ease: "none",
          onUpdate: () => applyLandingFrame(landingProxy.p),
          scrollTrigger: {
            trigger: profilStage,
            start: "top 95%",
            end: "top 24%",
            scrub: 1,
            invalidateOnRefresh: true
          }
        });
        activeTweens.push(landingTween);
        if (landingTween.scrollTrigger) activeTriggers.push(landingTween.scrollTrigger);

        // Gentle vertical scroll parallax on the landed building visual
        if (profilMedia && config.profileParallaxPercent > 0) {
          const parallaxTween = gsap.fromTo(
            profilMedia,
            { yPercent: -config.profileParallaxPercent },
            {
              yPercent: config.profileParallaxPercent,
              ease: "none",
              scrollTrigger: {
                trigger: profilFigure,
                start: "top bottom",
                end: "bottom top",
                scrub: 1,
                invalidateOnRefresh: true
              }
            }
          );
          activeTweens.push(parallaxTween);
          if (parallaxTween.scrollTrigger) activeTriggers.push(parallaxTween.scrollTrigger);
        }
      }

      // Staggered Title Reveal + Fade-Up Description synchronized in Profil Sekolah
      if (profilTitle) {
        const words = splitHeadingWordsForReveal(profilTitle);
        if (words.length > 0) {
          const titleTween = gsap.fromTo(
            words,
            { yPercent: 112, opacity: 0 },
            {
              yPercent: 0,
              opacity: 1,
              duration: 0.78,
              stagger: 0.048,
              ease: "expo.out",
              clearProps: "transform,opacity",
              scrollTrigger: {
                trigger: profilTitle,
                start: "top 92%",
                once: true
              }
            }
          );
          activeTweens.push(titleTween);
          if (titleTween.scrollTrigger) activeTriggers.push(titleTween.scrollTrigger);
        }
      }

      if (profilSub) {
        const subTween = gsap.fromTo(
          profilSub,
          { y: 24, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.72,
            delay: 0.16,
            ease: "power3.out",
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: profilTitle || profilSub,
              start: "top 92%",
              once: true
            }
          }
        );
        activeTweens.push(subTween);
        if (subTween.scrollTrigger) activeTriggers.push(subTween.scrollTrigger);
      }

      ScrollTrigger.refresh();
    };

    setupScrollReveal();

    let resizeTimer = 0;
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        const nextTier = getBuildingRevealConfig(
          window.innerWidth || 1440,
          prefersReducedMotion
        ).tier;
        if (nextTier !== currentTier) {
          setupScrollReveal();
        } else {
          ScrollTrigger.refresh();
        }
      }, 180);
    };
    window.addEventListener("resize", onResize, { passive: true });

    return () => {
      window.clearTimeout(resizeTimer);
      window.removeEventListener("resize", onResize);
      modeObserver.disconnect();
      teardown();
    };
  }, []);

  return null;
};
