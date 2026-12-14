import React, { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import {
  HERO_HEADLINE_STAGGER_CONFIG,
  HERO_STATS_ANIMATION_CONFIG,
  CINEMATIC_TRANSITION_CONFIG,
  CAMPLY_TRANSITION_CONFIG,
  parseCounterTarget,
  computeWaveControlY,
  splitHeadlineWords,
  getResponsiveMotionTier,
  getSectionRevealTiming,
  SECTION_DIVIDER_CONFIG
} from "./motionConfig";
import {
  computeRoadmapProgressState,
  computeConsoleDeckTransform,
  computeExplodedHeroLayers,
  computeCarouselVelocityScale,
  resolveSectionTransitionMeta
} from "./morphTransitionConfig";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * Helper to split an element's text into word spans for GSAP staggered text reveal
 * while keeping its text accessible and re-splittable when hero mode changes.
 */
function splitElementIntoWords(el: HTMLElement | null, textOverride?: string): HTMLElement[] {
  if (!el) return [];
  const raw = (textOverride !== undefined ? textOverride : el.textContent || "").trim();
  const words = splitHeadlineWords(raw);
  if (!words.length) return [];
  el.innerHTML = words
    .map(
      (w) =>
        `<span class="gsap-word-mask"><span class="gsap-word-inner">${w}</span></span>`
    )
    .join(" ");
  return Array.from(el.querySelectorAll<HTMLElement>(".gsap-word-inner"));
}

export const GridoraMotionOrchestrator: React.FC = () => {
  const scopeRef = useRef<HTMLElement | null>(null);

  useGSAP(
    () => {
      scopeRef.current = document.body;
      const mm = gsap.matchMedia();

      mm.add(
        {
          isDesktop: "(min-width: 1024px)",
          isTablet: "(min-width: 768px) and (max-width: 1023px)",
          isMobile: "(max-width: 767px)",
          reduceMotion: "(prefers-reduced-motion: reduce)"
        },
        (context) => {
          const { isDesktop, isTablet, reduceMotion } = context.conditions as {
            isDesktop: boolean;
            isTablet: boolean;
            isMobile: boolean;
            reduceMotion: boolean;
          };

          const cleanups: Array<() => void> = [];

          // =========================================================================
          // 1. HERO ENTRANCE (SEQUENTIAL TIMELINE + CLIP-PATH + STAGGER TEXT + PARALLAX)
          // =========================================================================
          const heroSection = document.getElementById("beranda");
          const heroCanvas = document.getElementById("heroPavilionWrap");
          const headlinePrimary = document.getElementById("heroHeadlinePrimary");
          const headlineSecondary = document.getElementById("heroHeadlineSecondary");
          const switcherDock = document.getElementById("heroSwitcherDock");
          const heroCaption = document.getElementById("heroModeCaption");
          const heroCtas = gsap.utils.toArray<HTMLElement>(".gridora-hero-actions a");

          const wordsPrimary = splitElementIntoWords(headlinePrimary);
          const wordsSecondary = splitElementIntoWords(headlineSecondary);
          const allHeroWords = [...wordsPrimary, ...wordsSecondary];

          if (!reduceMotion && heroSection) {
            const heroTl = gsap.timeline({
              defaults: { ease: "power3.out" }
            });

            // Step 0: Top Navigation Bar glides down smoothly (Camply 00:00-00:01)
            const siteHeader = document.querySelector<HTMLElement>(".site-header");
            if (siteHeader) {
              heroTl.fromTo(
                siteHeader,
                { y: -24, opacity: 0 },
                { y: 0, opacity: 1, duration: 0.72, ease: "expo.out", clearProps: "transform" },
                0
              );
            }

            // Step 1: Hero image clip-path reveal + subtle scale settle
            if (heroCanvas) {
              heroTl.fromTo(
                heroCanvas,
                {
                  clipPath: "inset(6% 4% 6% 4% round 28px)",
                  scale: 1.06
                },
                {
                  clipPath: "inset(0% 0% 0% 0% round 0px)",
                  scale: 1,
                  duration: 1.05,
                  ease: "expo.out",
                  clearProps: "clipPath,transform"
                },
                0
              );
            }

            // Step 2: Refined Line-Aware Stagger Text Reveal on Hero Headline Words
            if (wordsPrimary.length > 0) {
              heroTl.fromTo(
                wordsPrimary,
                {
                  yPercent: HERO_HEADLINE_STAGGER_CONFIG.initialYPercent,
                  opacity: 0,
                  scale: HERO_HEADLINE_STAGGER_CONFIG.initialScale,
                  filter: `blur(${HERO_HEADLINE_STAGGER_CONFIG.initialBlurPx}px)`
                },
                {
                  yPercent: 0,
                  opacity: 1,
                  scale: 1,
                  filter: "blur(0px)",
                  duration: HERO_HEADLINE_STAGGER_CONFIG.duration,
                  stagger: {
                    each: HERO_HEADLINE_STAGGER_CONFIG.staggerEach,
                    ease: HERO_HEADLINE_STAGGER_CONFIG.staggerEase
                  },
                  ease: HERO_HEADLINE_STAGGER_CONFIG.ease,
                  clearProps: "filter,transform"
                },
                0.24
              );
            }

            if (wordsSecondary.length > 0) {
              heroTl.fromTo(
                wordsSecondary,
                {
                  yPercent: HERO_HEADLINE_STAGGER_CONFIG.initialYPercent,
                  opacity: 0,
                  scale: HERO_HEADLINE_STAGGER_CONFIG.initialScale,
                  filter: `blur(${HERO_HEADLINE_STAGGER_CONFIG.initialBlurPx}px)`
                },
                {
                  yPercent: 0,
                  opacity: 1,
                  scale: 1,
                  filter: "blur(0px)",
                  duration: HERO_HEADLINE_STAGGER_CONFIG.duration,
                  stagger: {
                    each: HERO_HEADLINE_STAGGER_CONFIG.staggerEach,
                    ease: HERO_HEADLINE_STAGGER_CONFIG.staggerEase
                  },
                  ease: HERO_HEADLINE_STAGGER_CONFIG.ease,
                  clearProps: "filter,transform"
                },
                0.24 + HERO_HEADLINE_STAGGER_CONFIG.lineOverlapOffset
              );
            }

            // Step 3: Switcher Dock & Subtitle Fade-Up Sequentially
            if (switcherDock) {
              heroTl.fromTo(
                switcherDock,
                { y: 22, opacity: 0, scale: 0.96 },
                { y: 0, opacity: 1, scale: 1, duration: 0.62, ease: "expo.out" },
                0.64
              );
            }

            if (heroCaption) {
              heroTl.fromTo(
                heroCaption,
                { y: 18, opacity: 0 },
                { y: 0, opacity: 1, duration: 0.58, ease: "power3.out" },
                0.78
              );
            }

            // Step 4: Hero CTA Buttons Sequential Reveal
            if (heroCtas.length > 0) {
              heroTl.fromTo(
                heroCtas,
                { y: 18, opacity: 0, scale: 0.96 },
                {
                  y: 0,
                  opacity: 1,
                  scale: 1,
                  duration: 0.52,
                  stagger: 0.1,
                  clearProps: "transform"
                },
                0.98
              );
            }

            // Hero background parallax & 3D foreground emergence are orchestrated by SchoolBuildingScrollReveal
            if (isDesktop || isTablet) {
              // Floating Orbiting Hero Exploded Layer-by-Layer Anatomy Scroll Separation
              const explodedStage = document.getElementById("heroExplodedStage");
              const heroLayers = explodedStage
                ? gsap.utils.toArray<HTMLElement>("[data-hero-layer]", explodedStage)
                : [];
              if (explodedStage && heroLayers.length > 0) {
                ScrollTrigger.create({
                  trigger: heroSection,
                  start: "top top",
                  end: "bottom top",
                  scrub: 0.4,
                  onUpdate: (self) => {
                    const isPinnedOpen = explodedStage.getAttribute("data-exploded") === "true";
                    if (isPinnedOpen || self.progress <= 0.015) {
                      explodedStage.removeAttribute("data-scroll-scrub");
                      heroLayers.forEach((layer) => {
                        layer.style.transform = "";
                      });
                      return;
                    }
                    explodedStage.setAttribute("data-scroll-scrub", "true");
                    const offsets = computeExplodedHeroLayers(self.progress, heroLayers.length);
                    offsets.forEach((off, idx) => {
                      const layerEl = heroLayers[idx];
                      if (!layerEl) return;
                      const shiftX = (idx - 1.5) * 8 * self.progress;
                      layerEl.style.transform = `translate3d(${shiftX.toFixed(1)}px, ${off.translateYPx}px, ${off.translateZPx}px) rotateX(${(off.rotateXDeg * 0.14).toFixed(2)}deg) rotateY(${(off.rotateYDeg * 0.14).toFixed(2)}deg)`;
                    });
                  }
                });
              }
            }
          }

          // Interactive Toggle Button for Hero Exploded Anatomy
          const btnToggleAnatomy = document.getElementById("btnToggleHeroAnatomy");
          const heroAnatomyStage = document.getElementById("heroExplodedStage");
          if (btnToggleAnatomy && heroAnatomyStage) {
            const onToggleAnatomy = () => {
              const isCurrentlyExploded = heroAnatomyStage.getAttribute("data-exploded") === "true";
              const nextExploded = !isCurrentlyExploded;
              heroAnatomyStage.removeAttribute("data-scroll-scrub");
              heroAnatomyStage.setAttribute("data-exploded", String(nextExploded));
              btnToggleAnatomy.setAttribute("aria-pressed", String(nextExploded));
              const labelSpan = btnToggleAnatomy.querySelector("span");
              if (labelSpan) {
                labelSpan.textContent = nextExploded ? "Satukan Lapisan 3D" : "Pisahkan Lapisan 3D";
              }
              const layers = heroAnatomyStage.querySelectorAll<HTMLElement>("[data-hero-layer]");
              layers.forEach((layer) => {
                layer.style.transform = "";
              });
            };
            btnToggleAnatomy.addEventListener("click", onToggleAnatomy);
            cleanups.push(() => btnToggleAnatomy.removeEventListener("click", onToggleAnatomy));
          }

          // Upgrade switchGridoraHeroMode to use GSAP word-stagger & morph transitions
          const prevSwitchHero = (window as unknown as Record<string, unknown>).switchGridoraHeroMode;
          (window as unknown as Record<string, unknown>).switchGridoraHeroMode = function gsapSwitchHeroMode(
            mode: string
          ) {
            const isAfternoon = mode === "afternoon";
            const heroEl = document.getElementById("beranda");
            const dockEl = document.getElementById("heroSwitcherDock");
            const btnM = document.getElementById("btnHeroModeMorning");
            const btnA = document.getElementById("btnHeroModeAfternoon");
            const hPrimary = document.getElementById("heroHeadlinePrimary");
            const hSecondary = document.getElementById("heroHeadlineSecondary");
            const capEl = document.getElementById("heroModeCaption");
            const anatomyThumb = document.getElementById("heroAnatomyThumb") as HTMLImageElement | null;

            if (heroEl) heroEl.setAttribute("data-hero-mode", isAfternoon ? "afternoon" : "morning");
            if (document.body) {
              document.body.setAttribute("data-hero-mode", isAfternoon ? "afternoon" : "morning");
            }
            if (anatomyThumb) {
              const targetSrc = isAfternoon
                ? "/assets/aistudio/image_e537deb1.png"
                : "/assets/aistudio/image_65df5734.png";
              if (anatomyThumb.getAttribute("src") !== targetSrc) {
                anatomyThumb.setAttribute("src", targetSrc);
              }
            }
            if (dockEl) {
              dockEl.setAttribute("data-active-mode", isAfternoon ? "afternoon" : "morning");
              dockEl.classList.add("is-stretching");
              setTimeout(() => dockEl.classList.remove("is-stretching"), 260);
            }
            if (btnM) {
              btnM.classList.toggle("active", !isAfternoon);
              btnM.setAttribute("aria-selected", String(!isAfternoon));
            }
            if (btnA) {
              btnA.classList.toggle("active", isAfternoon);
              btnA.setAttribute("aria-selected", String(isAfternoon));
            }

            const nextPrimaryText = isAfternoon ? "Eksplorasi bakat." : "Cerdas di kelas.";
            const nextSecondaryText = isAfternoon ? "Tumbuh berkarakter." : "Santun di masyarakat.";
            const nextCaptionText = isAfternoon
              ? "Mode Malam Karakter: Pembinaan budi pekerti, Pramuka, olahraga, seni budaya, dan kepedulian lingkungan sekolah ramah anak."
              : "Mode Pagi Akademik: Pembelajaran intrakurikuler Kurikulum Nasional, penguatan literasi-numerasi, serta eksperimen sains dasar.";

            const existingWords = Array.from(
              document.querySelectorAll<HTMLElement>(
                "#heroHeadlinePrimary .gsap-word-inner, #heroHeadlineSecondary .gsap-word-inner"
              )
            );

            const runWordEntrance = () => {
              const w1 = splitElementIntoWords(hPrimary, nextPrimaryText);
              const w2 = splitElementIntoWords(hSecondary, nextSecondaryText);
              if (reduceMotion) return;

              const switchTl = gsap.timeline();
              if (w1.length > 0) {
                switchTl.fromTo(
                  w1,
                  {
                    yPercent: 96,
                    opacity: 0,
                    scale: 0.96,
                    filter: "blur(5px)"
                  },
                  {
                    yPercent: 0,
                    opacity: 1,
                    scale: 1,
                    filter: "blur(0px)",
                    duration: 0.68,
                    stagger: { each: 0.055, ease: "power2.out" },
                    ease: "expo.out",
                    clearProps: "filter,transform"
                  },
                  0
                );
              }
              if (w2.length > 0) {
                switchTl.fromTo(
                  w2,
                  {
                    yPercent: 96,
                    opacity: 0,
                    scale: 0.96,
                    filter: "blur(5px)"
                  },
                  {
                    yPercent: 0,
                    opacity: 1,
                    scale: 1,
                    filter: "blur(0px)",
                    duration: 0.68,
                    stagger: { each: 0.055, ease: "power2.out" },
                    ease: "expo.out",
                    clearProps: "filter,transform"
                  },
                  0.11
                );
              }
            };

            if (!reduceMotion && existingWords.length > 0) {
              gsap.to(existingWords, {
                yPercent: -65,
                opacity: 0,
                filter: "blur(4px)",
                duration: 0.15,
                stagger: 0.018,
                ease: "power2.in",
                overwrite: "auto",
                onComplete: runWordEntrance
              });
            } else {
              runWordEntrance();
            }

            if (capEl) {
              if (!reduceMotion) {
                gsap.to(capEl, {
                  opacity: 0,
                  y: 6,
                  duration: 0.16,
                  ease: "power2.in",
                  onComplete: () => {
                    capEl.textContent = nextCaptionText;
                    gsap.to(capEl, {
                      opacity: 1,
                      y: 0,
                      duration: 0.38,
                      ease: "power3.out"
                    });
                  }
                });
              } else {
                capEl.textContent = nextCaptionText;
              }
            }
          };

          cleanups.push(() => {
            if (prevSwitchHero) {
              (window as unknown as Record<string, unknown>).switchGridoraHeroMode = prevSwitchHero;
            }
          });

          if (reduceMotion) {
            const deckCard = document.getElementById("gridoraWorkspaceCard");
            if (deckCard) {
              deckCard.style.setProperty("--deck-rx", "0deg");
              deckCard.style.setProperty("--deck-ry", "0deg");
              deckCard.style.setProperty("--deck-scale", "1");
              deckCard.style.setProperty("--gold-glow-opacity", "0.2");
            }
            return () => {
              cleanups.forEach((fn) => fn());
            };
          }

          // =========================================================================
          // 2. CINEMATIC SECTION TRANSITION SYSTEM (GOLD DIVIDER + COORDINATED REVEALS)
          // =========================================================================
          const tier = getResponsiveMotionTier(window.innerWidth || 1440, reduceMotion);
          const timing = getSectionRevealTiming(tier);
          const revealEase = CINEMATIC_TRANSITION_CONFIG.heading.ease;

          // 2A. Subtle Horizontal Gold Gradient Dividers Between Major Sections
          const sectionDividers = gsap.utils.toArray<HTMLElement>(".cinematic-section-divider");

          sectionDividers.forEach((divider) => {
            const line = divider.querySelector<HTMLElement>(".divider-gold-line");
            const aura = divider.querySelector<HTMLElement>(".divider-gold-aura");
            const gem = divider.querySelector<HTMLElement>(".divider-gold-gem");

            if (reduceMotion) {
              if (line) gsap.set(line, { scaleX: 1, opacity: 1 });
              if (aura) gsap.set(aura, { scaleX: 1, opacity: SECTION_DIVIDER_CONFIG.auraOpacity });
              if (gem) gsap.set(gem, { scale: 1, opacity: 1 });
              return;
            }

            const divTl = gsap.timeline({
              scrollTrigger: {
                trigger: divider,
                start: SECTION_DIVIDER_CONFIG.scrollStart,
                toggleActions: "play none none none"
              }
            });

            if (line) {
              divTl.fromTo(
                line,
                {
                  scaleX: SECTION_DIVIDER_CONFIG.initialScaleX,
                  opacity: SECTION_DIVIDER_CONFIG.initialOpacity,
                  transformOrigin: SECTION_DIVIDER_CONFIG.transformOrigin
                },
                {
                  scaleX: SECTION_DIVIDER_CONFIG.finalScaleX,
                  opacity: SECTION_DIVIDER_CONFIG.finalOpacity,
                  duration: timing.dividerDuration || SECTION_DIVIDER_CONFIG.duration,
                  ease: SECTION_DIVIDER_CONFIG.ease
                },
                0
              );
            }

            if (aura) {
              divTl.fromTo(
                aura,
                {
                  scaleX: 0,
                  opacity: 0,
                  transformOrigin: "center center"
                },
                {
                  scaleX: 1,
                  opacity: SECTION_DIVIDER_CONFIG.auraOpacity,
                  duration: (timing.dividerDuration || SECTION_DIVIDER_CONFIG.duration) * 1.15,
                  ease: "power2.out"
                },
                0.04
              );
            }

            if (gem) {
              divTl.fromTo(
                gem,
                { scale: 0, opacity: 0 },
                {
                  scale: 1,
                  opacity: 1,
                  duration: (timing.dividerDuration || SECTION_DIVIDER_CONFIG.duration) * 0.72,
                  ease: "back.out(2)"
                },
                0.08
              );
            }
          });

          // 2B. Camply/Worldline Section Container Depth Glide & Opposing Split-Header Choreography
          const transitionSections = gsap.utils.toArray<HTMLElement>(
            "section.wl-steps-section, section.wl-roadmap-section, section.wl-metrics-section, section.wl-cta-section, section.gridora-dark-platform, section.gridora-section, section.site-section"
          );

          transitionSections.forEach((section) => {
            // Clean up any legacy inside-container divider if present
            const legacyDivider = section.querySelector(":scope > .container > .cinematic-gold-divider");
            if (legacyDivider) legacyDivider.remove();

            const secContainer = section.querySelector<HTMLElement>(":scope > .container");
            if (secContainer && section.id !== "alur-harian") {
              gsap.fromTo(
                secContainer,
                {
                  y: CAMPLY_TRANSITION_CONFIG.sectionGlide.initialY,
                  scale: CAMPLY_TRANSITION_CONFIG.sectionGlide.initialScale,
                  opacity: 0
                },
                {
                  y: 0,
                  scale: 1,
                  opacity: 1,
                  duration: CAMPLY_TRANSITION_CONFIG.sectionGlide.duration,
                  ease: CAMPLY_TRANSITION_CONFIG.sectionGlide.ease,
                  clearProps: "transform,opacity",
                  scrollTrigger: {
                    trigger: section,
                    start: CAMPLY_TRANSITION_CONFIG.sectionGlide.scrollStart,
                    toggleActions: "play none none none"
                  }
                }
              );
            }

            // Opposing Split-Header Entrance (Left Title vs Right Controls/Stepper/Pills)
            const splitHeader = section.querySelector<HTMLElement>(".gridora-split-header");
            if (splitHeader) {
              const leftCol = splitHeader.children[0] as HTMLElement | undefined;
              const rightCol = splitHeader.children[1] as HTMLElement | undefined;

              const hdrTl = gsap.timeline({
                scrollTrigger: {
                  trigger: splitHeader,
                  start: CINEMATIC_TRANSITION_CONFIG.heading.scrollStart,
                  toggleActions: "play none none none"
                }
              });

              if (leftCol) {
                hdrTl.fromTo(
                  leftCol,
                  {
                    x: isDesktop ? CAMPLY_TRANSITION_CONFIG.splitHeader.leftInitialX : 0,
                    y: CAMPLY_TRANSITION_CONFIG.splitHeader.initialY,
                    opacity: 0
                  },
                  {
                    x: 0,
                    y: 0,
                    opacity: 1,
                    duration: CAMPLY_TRANSITION_CONFIG.splitHeader.duration,
                    ease: CAMPLY_TRANSITION_CONFIG.splitHeader.ease,
                    clearProps: "transform,opacity"
                  },
                  0
                );
              }

              if (rightCol) {
                hdrTl.fromTo(
                  rightCol,
                  {
                    x: isDesktop ? CAMPLY_TRANSITION_CONFIG.splitHeader.rightInitialX : 0,
                    y: CAMPLY_TRANSITION_CONFIG.splitHeader.initialY,
                    opacity: 0
                  },
                  {
                    x: 0,
                    y: 0,
                    opacity: 1,
                    duration: CAMPLY_TRANSITION_CONFIG.splitHeader.duration,
                    ease: CAMPLY_TRANSITION_CONFIG.splitHeader.ease,
                    clearProps: "transform,opacity"
                  },
                  0.08
                );
              }
              return;
            }

            // Fallback for non-split headers (.gridora-dark-header, .gridora-kicker-row, .section-header, .argon-accreditation-copy-col)
            const headerBlock = section.querySelector<HTMLElement>(
              ".gridora-dark-header, .gridora-kicker-row, .section-header, .argon-accreditation-copy-col"
            );
            const headingTargets = headerBlock
              ? Array.from(
                  headerBlock.querySelectorAll<HTMLElement>(
                    ".gridora-kicker-label, .gridora-dark-kicker, .argon-kicker-badge, h2, .section-heading, .gridora-dark-sub, .section-subtitle, .argon-accreditation-lead, .argon-identity-status-bar"
                  )
                ).filter((el) => !el.hasAttribute("data-building-reveal-text"))
              : [];

            if (headingTargets.length === 0) return;

            gsap.fromTo(
              headingTargets,
              {
                y: timing.translateY,
                opacity: 0
              },
              {
                y: 0,
                opacity: 1,
                duration: timing.headingDuration,
                stagger: CINEMATIC_TRANSITION_CONFIG.heading.staggerEach,
                ease: revealEase,
                clearProps: "transform,opacity",
                scrollTrigger: {
                  trigger: section,
                  start: CINEMATIC_TRANSITION_CONFIG.heading.scrollStart,
                  toggleActions: "play none none none"
                }
              }
            );
          });

          // 2B-2. Pengumuman Track Horizontal Entrance Slide (Camply 00:11-00:14)
          const pengumumanTrackWrap = document.getElementById("pengumumanTrackWrapper");
          if (pengumumanTrackWrap) {
            gsap.fromTo(
              pengumumanTrackWrap,
              {
                x: isDesktop ? CAMPLY_TRANSITION_CONFIG.horizontalTrackSlide.initialX : 28,
                opacity: 0
              },
              {
                x: 0,
                opacity: 1,
                duration: CAMPLY_TRANSITION_CONFIG.horizontalTrackSlide.duration,
                ease: CAMPLY_TRANSITION_CONFIG.horizontalTrackSlide.ease,
                clearProps: "transform",
                scrollTrigger: {
                  trigger: pengumumanTrackWrap,
                  start: "top 88%",
                  toggleActions: "play none none none"
                }
              }
            );
          }

          // 2B-3. Standalone Fade-Up Elements (toggleActions: "play none none none")
          const fadeUpSelectors = [
            ".gridora-trust-caption",
            ".gridora-progress-row",
            ".gridora-subheader-row",
            "#spmbStatusAlert"
          ];
          gsap.utils.toArray<HTMLElement>(fadeUpSelectors.join(", ")).forEach((el) => {
            gsap.fromTo(
              el,
              { y: timing.translateY, opacity: 0 },
              {
                y: 0,
                opacity: 1,
                duration: timing.headingDuration,
                ease: revealEase,
                clearProps: "transform",
                scrollTrigger: {
                  trigger: el,
                  start: "top 88%",
                  toggleActions: "play none none none"
                }
              }
            );
          });

          // 2C. Contact Cards Stagger & Image Mask Reveal (toggleActions: "play none none none")
          const contactCardsCol = document.querySelector<HTMLElement>(".gridora-contact-cards");
          if (contactCardsCol) {
            const contactCards = contactCardsCol.querySelectorAll<HTMLElement>(".gridora-bento-card");
            if (contactCards.length > 0) {
              gsap.fromTo(
                contactCards,
                { y: timing.translateY, opacity: 0 },
                {
                  y: 0,
                  opacity: 1,
                  duration: timing.headingDuration,
                  stagger: timing.cardStagger,
                  ease: revealEase,
                  clearProps: "transform",
                  scrollTrigger: {
                    trigger: contactCardsCol,
                    start: "top 86%",
                    toggleActions: "play none none none"
                  }
                }
              );
            }
          }

          // 2D. Image Mask Reveal (clip-path reveal on Sambutan Photo Frame & Map Frame, toggleActions: "play none none none")
          const maskTargets = gsap.utils.toArray<HTMLElement>(
            ".sambutan-photo-frame, .gridora-map-frame"
          );
          maskTargets.forEach((target) => {
            gsap.fromTo(
              target,
              {
                clipPath: CINEMATIC_TRANSITION_CONFIG.imageMask.initialClip,
                scale: CINEMATIC_TRANSITION_CONFIG.imageMask.initialScale,
                opacity: 0
              },
              {
                clipPath: CINEMATIC_TRANSITION_CONFIG.imageMask.finalClip,
                scale: CINEMATIC_TRANSITION_CONFIG.imageMask.finalScale,
                opacity: 1,
                duration: CINEMATIC_TRANSITION_CONFIG.imageMask.duration,
                ease: CINEMATIC_TRANSITION_CONFIG.imageMask.ease,
                clearProps: "clipPath,transform",
                scrollTrigger: {
                  trigger: target,
                  start: CINEMATIC_TRANSITION_CONFIG.imageMask.scrollStart,
                  toggleActions: "play none none none"
                }
              }
            );
          });

          // 2E. Text Reveal on Editorial Manifesto Phrases (skipped when 3D Scroll Storytelling controls #manifestoStorySection)
          const hasManifesto3DStory = Boolean(document.getElementById("manifestoStorySection"));
          if (!hasManifesto3DStory) {
            const manifestoPhrases = gsap.utils.toArray<HTMLElement>(
              ".gridora-manifesto-text > span"
            );
            if (manifestoPhrases.length > 0) {
              gsap.fromTo(
                manifestoPhrases,
                { y: 22, opacity: 0 },
                {
                  y: 0,
                  opacity: 1,
                  duration: 0.72,
                  stagger: 0.12,
                  ease: revealEase,
                  clearProps: "transform",
                  scrollTrigger: {
                    trigger: ".gridora-manifesto-text",
                    start: "top 84%",
                    toggleActions: "play none none none"
                  }
                }
              );
            }

            // Progress Fill Bar Reveal in Manifesto (toggleActions: "play none none none")
            const progressFill = document.querySelector<HTMLElement>(".gridora-progress-fill");
            if (progressFill) {
              gsap.fromTo(
                progressFill,
                { scaleX: 0, transformOrigin: "left center" },
                {
                  scaleX: 1,
                  duration: 1.1,
                  ease: "expo.out",
                  scrollTrigger: {
                    trigger: ".gridora-progress-row",
                    start: "top 88%",
                    toggleActions: "play none none none"
                  }
                }
              );
            }
          }

          // 2F. Subtle GSAP + ScrollTrigger Entrance Animation for Hero Stats Cards (toggleActions: "play none none none")
          const heroStatsSection = document.getElementById("heroStatsSection");
          const heroStatsGrid = document.getElementById("heroStatsGrid");
          if (heroStatsGrid) {
            const heroStatCards = gsap.utils.toArray<HTMLElement>(
              ".hero-stat-card",
              heroStatsGrid
            );
            const heroStatIcons = gsap.utils.toArray<HTMLElement>(
              ".hero-stat-icon",
              heroStatsGrid
            );

            if (heroStatCards.length > 0) {
              const statsTl = gsap.timeline({
                scrollTrigger: {
                  trigger: heroStatsSection || heroStatsGrid,
                  start: HERO_STATS_ANIMATION_CONFIG.scrollStart,
                  toggleActions: "play none none none"
                }
              });

              statsTl.fromTo(
                heroStatCards,
                {
                  y: HERO_STATS_ANIMATION_CONFIG.initialY,
                  opacity: 0,
                  scale: HERO_STATS_ANIMATION_CONFIG.initialScale
                },
                {
                  y: 0,
                  opacity: 1,
                  scale: 1,
                  duration: HERO_STATS_ANIMATION_CONFIG.duration,
                  stagger: {
                    each: HERO_STATS_ANIMATION_CONFIG.staggerEach,
                    ease: "power2.out"
                  },
                  ease: HERO_STATS_ANIMATION_CONFIG.ease,
                  clearProps: "transform"
                },
                0
              );

              if (heroStatIcons.length > 0) {
                statsTl.fromTo(
                  heroStatIcons,
                  {
                    scale: 0.72,
                    rotate: -8,
                    opacity: 0
                  },
                  {
                    scale: 1,
                    rotate: 0,
                    opacity: 1,
                    duration: 0.62,
                    stagger: {
                      each: HERO_STATS_ANIMATION_CONFIG.staggerEach,
                      ease: "power2.out"
                    },
                    ease: "back.out(1.8)",
                    clearProps: "transform"
                  },
                  0.08
                );
              }
            }
          }

          // 2G. Spring Pop-In Card Groups (toggleActions: "play none none none")
          const staggerGroups: Array<{ container: string; items: string }> = [
            { container: ".wl-steps-grid", items: ".wl-step-card" },
            { container: ".wl-metrics-grid", items: ".wl-metric-card" },
            { container: ".gridora-ws-kpi-grid", items: ".gridora-kpi-card" },
            { container: "#programBentoGrid", items: ".gridora-bento-card" },
            { container: "#spmb .gridora-bento-tri", items: ".gridora-bento-card" },
            { container: ".steps-grid", items: ".step-item" },
            { container: ".footer-grid", items: ".footer-col" },
            { container: ".gridora-faq-grid", items: ".faq-item" }
          ];

          staggerGroups.forEach(({ container, items }) => {
            const wrap = document.querySelector<HTMLElement>(container);
            if (!wrap) return;
            const cards = wrap.querySelectorAll<HTMLElement>(items);
            if (!cards.length) return;
            gsap.fromTo(
              cards,
              {
                y: CAMPLY_TRANSITION_CONFIG.springCardPop.initialY,
                opacity: 0,
                scale: CAMPLY_TRANSITION_CONFIG.springCardPop.initialScale
              },
              {
                y: 0,
                opacity: 1,
                scale: 1,
                duration: CAMPLY_TRANSITION_CONFIG.springCardPop.duration,
                stagger: CAMPLY_TRANSITION_CONFIG.springCardPop.staggerEach,
                ease: CAMPLY_TRANSITION_CONFIG.springCardPop.ease,
                clearProps: "transform,opacity",
                scrollTrigger: {
                  trigger: wrap,
                  start: CINEMATIC_TRANSITION_CONFIG.cards.scrollStart,
                  toggleActions: "play none none none"
                }
              }
            );
          });

          // 2H. Footer Wordmark Upward Curtain Reveal (Camply 00:15-00:16)
          const footerWordmark = document.querySelector<HTMLElement>(".gridora-footer-wordmark");
          if (footerWordmark) {
            gsap.fromTo(
              footerWordmark,
              { y: 40, opacity: 0, scale: 0.96 },
              {
                y: 0,
                opacity: 1,
                scale: 1,
                duration: 0.95,
                ease: "expo.out",
                clearProps: "transform",
                scrollTrigger: {
                  trigger: footerWordmark,
                  start: "top 95%",
                  toggleActions: "play none none none"
                }
              }
            );
          }

          // =========================================================================
          // 4. 3D CONSOLE DECK SCRUBBING + SVG WAVE + DOMINO + CAROUSEL + CARTRIDGE FX
          // =========================================================================
          const deckStage = document.getElementById("wlConsoleDeckStage");
          const workspaceCard = document.getElementById("gridoraWorkspaceCard");
          if (deckStage && workspaceCard) {
            gsap.fromTo(
              workspaceCard,
              { opacity: 0.2 },
              {
                opacity: 1,
                duration: 0.65,
                ease: "power2.out",
                scrollTrigger: {
                  trigger: deckStage,
                  start: "top 90%",
                  toggleActions: "play none none none"
                }
              }
            );

            const applyConsoleDeckVars = (progress: number) => {
              const st = computeConsoleDeckTransform(progress);
              workspaceCard.style.setProperty("--deck-rx", `${st.rotateXDeg}deg`);
              workspaceCard.style.setProperty("--deck-ry", `${st.rotateYDeg}deg`);
              workspaceCard.style.setProperty("--deck-scale", `${st.scale}`);
              workspaceCard.style.setProperty("--gold-spot-x", `${st.spotXPercent}%`);
              workspaceCard.style.setProperty("--gold-spot-y", `${st.spotYPercent}%`);
              workspaceCard.style.setProperty("--gold-glow-opacity", `${st.goldGlowOpacity}`);
            };

            applyConsoleDeckVars(0.06);

            ScrollTrigger.create({
              trigger: deckStage,
              start: "top 92%",
              end: "bottom 18%",
              scrub: 0.35,
              onUpdate: (self) => applyConsoleDeckVars(self.progress)
            });
          }

          const ctaBanner = document.querySelector<HTMLElement>(".gridora-cta-banner");
          if (ctaBanner) {
            gsap.fromTo(
              ctaBanner,
              {
                scale: 0.94,
                borderRadius: "42px",
                opacity: 0.5,
                y: 28
              },
              {
                scale: 1,
                borderRadius: "24px",
                opacity: 1,
                y: 0,
                duration: 0.85,
                ease: "power3.out",
                scrollTrigger: {
                  trigger: ctaBanner,
                  start: "top 88%"
                }
              }
            );
          }

          // Scroll-Driven SVG Wave Morph (#morphWaveTopPath) via GSAP ScrollTrigger
          const wavePath = document.getElementById("morphWaveTopPath");
          const waveDivider = document.querySelector<HTMLElement>(".gridora-morph-divider");
          if (wavePath && waveDivider) {
            ScrollTrigger.create({
              trigger: waveDivider,
              start: "top bottom",
              end: "bottom 25%",
              scrub: 0.4,
              onUpdate: (self) => {
                const cy = computeWaveControlY(self.progress);
                wavePath.setAttribute("d", `M0,96 Q720,${cy} 1440,96 L1440,96 L0,96 Z`);
              }
            });
          }

          // Worldline Winding Topographic Roadmap Scrub + Domino Experience Stagger
          const roadmapWrap = document.getElementById("wlRoadmapContainer");
          const activeRoadPath = document.getElementById("wlRoadmapPathActive") as SVGPathElement | null;
          const roadmapStops = gsap.utils.toArray<HTMLElement>("[data-wl-stop]");
          if (roadmapWrap && activeRoadPath && typeof activeRoadPath.getTotalLength === "function") {
            const totalLen = activeRoadPath.getTotalLength() || 1000;
            activeRoadPath.style.strokeDasharray = `${totalLen}`;
            activeRoadPath.style.strokeDashoffset = `${totalLen}`;

            ScrollTrigger.create({
              trigger: roadmapWrap,
              start: "top 72%",
              end: "bottom 65%",
              scrub: 0.35,
              onUpdate: (self) => {
                const state = computeRoadmapProgressState(self.progress, totalLen, roadmapStops.length || 4);
                activeRoadPath.style.strokeDashoffset = `${state.strokeDashoffset}`;
                roadmapStops.forEach((stopEl, idx) => {
                  stopEl.classList.toggle("is-reached", idx + 1 <= state.activeStopCount);
                  stopEl.classList.toggle("is-current", idx + 1 === state.activeStopCount);
                });
              }
            });

            // Alternating Domino Stagger on Roadmap Experience Rows
            const stopRows = gsap.utils.toArray<HTMLElement>(".wl-roadmap-stops .wl-stop-row", roadmapWrap);
            stopRows.forEach((row, idx) => {
              const card = row.querySelector<HTMLElement>(".wl-stop-card");
              if (!card) return;
              const altX = idx % 2 === 0 ? (isDesktop ? -44 : -20) : (isDesktop ? 44 : 20);
              gsap.fromTo(
                card,
                {
                  x: altX,
                  y: 30,
                  rotateX: -12,
                  transformPerspective: 1100,
                  opacity: 0
                },
                {
                  x: 0,
                  y: 0,
                  rotateX: 0,
                  opacity: 1,
                  duration: 0.72,
                  delay: idx * 0.05,
                  ease: "power3.out",
                  clearProps: "transform,opacity",
                  scrollTrigger: {
                    trigger: row,
                    start: "top 88%",
                    toggleActions: "play none none none"
                  }
                }
              );
            });
          }

          // Velocity-Responsive Carousel Widening (#pengumumanContainer)
          const pengumumanContainer = document.getElementById("pengumumanContainer");
          if (pengumumanContainer) {
            let velSettleTimer = 0;
            let lastScrollY = window.scrollY;
            let lastScrollTime = performance.now();

            const applyCarouselVelVars = (vx: number) => {
              const st = computeCarouselVelocityScale(vx);
              pengumumanContainer.style.setProperty("--carousel-vel-sx", `${st.scaleX}`);
              pengumumanContainer.style.setProperty("--carousel-vel-sy", `${st.scaleY}`);
              pengumumanContainer.style.setProperty("--carousel-vel-glow", `${st.glowOpacity}`);
            };

            const triggerVelocityPulse = (velocity: number) => {
              if (Math.abs(velocity) < 35) return;
              applyCarouselVelVars(velocity);
              window.clearTimeout(velSettleTimer);
              velSettleTimer = window.setTimeout(() => {
                applyCarouselVelVars(0);
              }, 240);
            };

            ScrollTrigger.create({
              start: 0,
              end: "max",
              onUpdate: (self) => triggerVelocityPulse(self.getVelocity())
            });

            const onScrollVelocity = () => {
              const now = performance.now();
              const dt = Math.max(8, now - lastScrollTime);
              const dy = window.scrollY - lastScrollY;
              lastScrollY = window.scrollY;
              lastScrollTime = now;
              const pxPerSec = (dy / dt) * 1000;
              triggerVelocityPulse(pxPerSec);
            };

            window.addEventListener("scroll", onScrollVelocity, { passive: true });

            cleanups.push(() => {
              window.removeEventListener("scroll", onScrollVelocity);
              window.clearTimeout(velSettleTimer);
              applyCarouselVelVars(0);
            });
          }

          // Bottom Console Cartridge Tools Hop-In (#wlConsoleCartridgeDock)
          const cartridgeDock = document.getElementById("wlConsoleCartridgeDock");
          if (cartridgeDock) {
            const cartridges = gsap.utils.toArray<HTMLElement>(".wl-cartridge-btn", cartridgeDock);
            if (cartridges.length > 0) {
              gsap.fromTo(
                cartridges,
                {
                  y: -50,
                  scale: 0.86,
                  rotateX: 24,
                  transformPerspective: 900,
                  opacity: 0
                },
                {
                  y: 0,
                  scale: 1,
                  rotateX: 0,
                  opacity: 1,
                  duration: 0.58,
                  stagger: 0.085,
                  ease: "back.out(2.3)",
                  clearProps: "transform,opacity",
                  scrollTrigger: {
                    trigger: cartridgeDock,
                    start: "top 92%",
                    toggleActions: "play none none none"
                  }
                }
              );
            }
          }

          // =========================================================================
          // 5. INTERACTIVE MICRO-ANIMATIONS (COUNTERS, HOVER PARALLAX, MAGNETIC CTAS, NAV)
          // =========================================================================
          // 5A. Animated Counters (non-achievement progress counters only; #angka-mutu & #profil counters are handled by CinematicMotionEnhancer)
          const counterElements = gsap.utils.toArray<HTMLElement>(
            ".gridora-progress-value"
          );

          const animateCounterElement = (el: HTMLElement) => {
            if (el.dataset.cinematicCounterBound === "1") return;
            const raw = el.getAttribute("data-counter-target") || el.textContent || "";
            const parsed = parseCounterTarget(raw);
            if (parsed.numericValue === null || parsed.numericValue <= 0) return;

            el.dataset.cinematicCounterBound = "1";
            el.setAttribute("data-counter-target", raw.trim());
            const proxy = { val: 0 };
            gsap.to(proxy, {
              val: parsed.numericValue,
              duration: 1.45,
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
          };

          counterElements.forEach(animateCounterElement);

          // 5B. Smooth Card Hover Micro-Animations & Button Magnetic Pull (Desktop only)
          if (isDesktop) {
            const interactiveCards = gsap.utils.toArray<HTMLElement>(
              ".story-step-card"
            );
            interactiveCards.forEach((card) => {
              const onEnter = () => {
                gsap.to(card, {
                  y: -5,
                  scale: 1.008,
                  duration: 0.32,
                  ease: "power2.out",
                  overwrite: "auto"
                });
              };
              const onLeave = () => {
                gsap.to(card, {
                  y: 0,
                  scale: 1,
                  duration: 0.38,
                  ease: "power3.out",
                  overwrite: "auto"
                });
              };
              card.addEventListener("mouseenter", onEnter, { passive: true });
              card.addEventListener("mouseleave", onLeave, { passive: true });
              cleanups.push(() => {
                card.removeEventListener("mouseenter", onEnter);
                card.removeEventListener("mouseleave", onLeave);
              });
            });

            // Magnetic Button Interaction is orchestrated by CinematicMotionEnhancer
          }

          // 5C. ScrollTrigger Active Navigation State + Section Boundary Crossing FX
          // (Retro Scanline Sweep + Dynamic Island Elastic Bounce + Transition Badge)
          const navLinks = gsap.utils.toArray<HTMLAnchorElement>(
            ".gridora-nav-menu .nav-link:not(.nav-cta)"
          );
          let lastActiveHref = "";
          const syncActiveNavByHref = (targetHref: string) => {
            const hasMatchingNav = navLinks.some((link) => link.getAttribute("href") === targetHref);
            if (!hasMatchingNav || lastActiveHref === targetHref) return;
            lastActiveHref = targetHref;
            const navMenu = document.querySelector<HTMLElement>(".gridora-nav-menu");
            const glider = navMenu?.querySelector<HTMLElement>(".gridora-nav-glider");
            navLinks.forEach((link) => {
              const isMatch = link.getAttribute("href") === targetHref;
              link.classList.toggle("active", isMatch);
              if (isMatch && navMenu && glider && window.innerWidth > 960) {
                requestAnimationFrame(() => {
                  const menuRect = navMenu.getBoundingClientRect();
                  const linkRect = link.getBoundingClientRect();
                  glider.style.width = `${linkRect.width}px`;
                  glider.style.transform = `translate3d(${linkRect.left - menuRect.left}px, -50%, 0)`;
                  glider.style.opacity = "1";
                });
              }
            });
          };

          const scanOverlay = document.getElementById("wlScanlineOverlay");
          const scanBeam = document.getElementById("wlScanlineBeam");
          const boundaryBadge = document.getElementById("wlBoundaryBadge");
          const boundaryCodeEl = document.getElementById("wlBoundaryCode");
          const boundaryTextEl = document.getElementById("wlBoundaryText");
          const navPillEl = document.querySelector<HTMLElement>("#navMenu.wl-nav-pill");
          const brandPillEl = document.querySelector<HTMLElement>(".wl-brand-pill");

          const mountTimestamp = performance.now();
          let lastBoundaryId = "beranda";
          let lastScanTime = 0;
          let badgeHideTimer = 0;

          const triggerSectionBoundaryFX = (secId: string) => {
            const now = performance.now();
            // Skip initial mount trigger unless page actually scrolled past hero
            if (now - mountTimestamp < 420 && window.scrollY < 120) return;
            if (secId === lastBoundaryId) return;
            lastBoundaryId = secId;

            const meta = resolveSectionTransitionMeta(secId);

            // 1. Transition Badge below Dynamic Island
            if (boundaryBadge && boundaryCodeEl && boundaryTextEl) {
              boundaryCodeEl.textContent = meta.code;
              boundaryTextEl.textContent = meta.label;
              boundaryBadge.classList.add("is-visible");
              window.clearTimeout(badgeHideTimer);
              badgeHideTimer = window.setTimeout(() => {
                boundaryBadge.classList.remove("is-visible");
              }, 1850);
            }

            // 2. Dynamic Island Elastic Spring Bounce
            const bounceTarget =
              window.innerWidth > 960 ? navPillEl : brandPillEl;
            if (bounceTarget) {
              gsap.fromTo(
                bounceTarget,
                { scaleX: 1.07, scaleY: 0.9, y: -3 },
                {
                  scaleX: 1,
                  scaleY: 1,
                  y: 0,
                  duration: 0.64,
                  ease: "elastic.out(1.18, 0.46)",
                  clearProps: "transform",
                  overwrite: "auto"
                }
              );
            }

            // 3. Retro Scanline Light Sweep (throttled cleanly to prevent overlap on fast jumps)
            if (scanOverlay && scanBeam && now - lastScanTime > 260) {
              lastScanTime = now;
              scanOverlay.classList.add("is-active");
              gsap.killTweensOf(scanBeam);
              gsap.fromTo(
                scanBeam,
                { y: -140, opacity: 0.95 },
                {
                  y: (window.innerHeight || 900) + 140,
                  opacity: 0,
                  duration: 0.58,
                  ease: "power2.inOut",
                  onComplete: () => {
                    scanOverlay.classList.remove("is-active");
                  }
                }
              );
            }
          };

          cleanups.push(() => {
            window.clearTimeout(badgeHideTimer);
            if (boundaryBadge) boundaryBadge.classList.remove("is-visible");
            if (scanOverlay) scanOverlay.classList.remove("is-active");
          });

          const trackedSectionIds = [
            "beranda",
            "alur-proses",
            "program",
            "angka-mutu",
            "alur-harian",
            "profil",
            "pengumuman",
            "fasilitas",
            "guru",
            "galeri",
            "spmb",
            "kontak"
          ];
          const boundBoundaryIds = new Set<string>();
          const bindSectionBoundaryTrigger = (secId: string) => {
            if (boundBoundaryIds.has(secId)) return false;
            const secEl = document.getElementById(secId);
            if (!secEl) return false;
            boundBoundaryIds.add(secId);
            ScrollTrigger.create({
              trigger: secEl,
              start: "top 45%",
              end: "bottom 45%",
              onEnter: () => {
                syncActiveNavByHref(`#${secId}`);
                triggerSectionBoundaryFX(secId);
              },
              onEnterBack: () => {
                syncActiveNavByHref(`#${secId}`);
                triggerSectionBoundaryFX(secId);
              }
            });
            return true;
          };

          trackedSectionIds.forEach((secId) => {
            bindSectionBoundaryTrigger(secId);
          });

          // Ensure dynamically mounted #alur-harian binds its boundary trigger once rendered
          if (!boundBoundaryIds.has("alur-harian")) {
            const stickyRoot = document.getElementById("gridoraStickyStoryRoot");
            if (stickyRoot) {
              const storyObs = new MutationObserver(() => {
                if (bindSectionBoundaryTrigger("alur-harian")) {
                  storyObs.disconnect();
                  ScrollTrigger.refresh();
                }
              });
              storyObs.observe(stickyRoot, { childList: true, subtree: true });
              cleanups.push(() => storyObs.disconnect());
            }
          }

          return () => {
            cleanups.forEach((fn) => fn());
          };
        }
      );

      return () => {
        mm.revert();
      };
    },
    { scope: scopeRef }
  );

  // Observe dynamic CMS containers (#ekskulContainer, #pengumumanContainer, #fasilitasContainer, #guruContainer, #galeriContainer)
  // so newly hydrated CMS cards receive stagger/image-mask animations and ScrollTrigger refreshes cleanly.
  useEffect(() => {
    const prefersReduced =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const dynamicContainers = [
      "ekskulContainer",
      "guruContainer"
    ];

    const observers: MutationObserver[] = [];
    let debounceRefreshId = 0;
    const scheduleScrollTriggerRefresh = () => {
      window.clearTimeout(debounceRefreshId);
      debounceRefreshId = window.setTimeout(() => {
        ScrollTrigger.refresh();
      }, 140);
    };

    dynamicContainers.forEach((id) => {
      const container = document.getElementById(id);
      if (!container) return;

      const animateChildren = () => {
        const children = Array.from(container.children) as HTMLElement[];
        if (!children.length) return;

        if (!prefersReduced) {
          gsap.fromTo(
            children,
            {
              x: (idx: number) => (idx % 2 === 0 ? -24 : 24),
              y: 26,
              rotateX: -8,
              transformPerspective: 1000,
              opacity: 0,
              scale: 0.97
            },
            {
              x: 0,
              y: 0,
              rotateX: 0,
              opacity: 1,
              scale: 1,
              duration: 0.64,
              stagger: 0.08,
              ease: "power3.out",
              clearProps: "transform",
              overwrite: "auto",
              scrollTrigger: {
                trigger: container,
                start: "top 88%",
                once: true
              }
            }
          );

          // Image hover parallax on cards with images
          children.forEach((card) => {
            const img = card.querySelector<HTMLElement>("img");
            if (!img || card.dataset.gsapHoverBound === "1") return;
            card.dataset.gsapHoverBound = "1";
            card.addEventListener("mouseenter", () => {
              gsap.to(img, { scale: 1.06, duration: 0.48, ease: "power2.out", overwrite: "auto" });
            }, { passive: true });
            card.addEventListener("mouseleave", () => {
              gsap.to(img, { scale: 1, duration: 0.48, ease: "power2.out", overwrite: "auto" });
            }, { passive: true });
          });
        }

        scheduleScrollTriggerRefresh();
      };

      // Run once if already populated
      if (container.children.length > 0) {
        animateChildren();
      }

      const obs = new MutationObserver(() => {
        animateChildren();
      });
      obs.observe(container, { childList: true });
      observers.push(obs);
    });

    const refreshTimer = window.setTimeout(() => {
      scheduleScrollTriggerRefresh();
    }, 650);

    // 3D Perspective & Fade-Depth Transition when navigating between menu items
    const onMenuAnchorClick = (ev: MouseEvent) => {
      if (prefersReduced) return;
      const target = ev.target as HTMLElement | null;
      const anchor = target?.closest<HTMLAnchorElement>('a.nav-link[href^="#"], .footer-links a[href^="#"]');
      if (!anchor || anchor.hasAttribute("data-cta-morph") || anchor.classList.contains("nav-cta")) return;
      const hash = anchor.getAttribute("href");
      if (!hash || hash.length < 2) return;

      const destSection = document.querySelector<HTMLElement>(hash);
      if (!destSection) return;
      const innerContainer =
        destSection.querySelector<HTMLElement>(".container, .story-shell-container") || destSection;

      gsap.fromTo(
        innerContainer,
        {
          opacity: 0.78,
          scale: 0.976,
          y: 26,
          rotateX: 2.2,
          transformPerspective: 1200,
          transformOrigin: "center top"
        },
        {
          opacity: 1,
          scale: 1,
          y: 0,
          rotateX: 0,
          duration: 0.78,
          ease: "power3.out",
          clearProps: "transform,opacity",
          overwrite: "auto"
        }
      );
    };

    document.addEventListener("click", onMenuAnchorClick, { passive: true });

    return () => {
      observers.forEach((o) => o.disconnect());
      document.removeEventListener("click", onMenuAnchorClick);
      window.clearTimeout(refreshTimer);
    };
  }, []);

  return null;
};
