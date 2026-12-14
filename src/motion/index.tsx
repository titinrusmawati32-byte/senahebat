import React from "react";
import { createRoot } from "react-dom/client";
import { StickyStorytellingSection } from "./StickyStorytellingSection";
import { SpmbFaqAccordion } from "./SpmbFaqAccordion";
import { GridoraMotionOrchestrator } from "./GridoraMotionOrchestrator";
import { CinematicMotionEnhancer } from "./CinematicMotionEnhancer";
import { SchoolBuildingScrollReveal } from "./SchoolBuildingScrollReveal";
import { PengumumanAutoScroll } from "./PengumumanAutoScroll";
import { NightWeatherCanvas } from "./NightWeatherCanvas";
import { LenisSmoothScroll } from "./LenisSmoothScroll";
function mountGridoraMotionExperience() {
  // 1. Mount Night Weather Interactive Canvas into Hero Pavilion
  let weatherMount = document.getElementById("gridoraNightWeatherRoot");
  if (!weatherMount) {
    const heroWrap = document.getElementById("heroPavilionWrap");
    if (heroWrap) {
      weatherMount = document.createElement("div");
      weatherMount.id = "gridoraNightWeatherRoot";
      weatherMount.className = "gridora-night-weather-mount";
      weatherMount.setAttribute("aria-hidden", "true");
      const scrim = heroWrap.querySelector(".gridora-hero-scrim");
      if (scrim) {
        heroWrap.insertBefore(weatherMount, scrim);
      } else {
        heroWrap.appendChild(weatherMount);
      }
    }
  }
  if (weatherMount && !weatherMount.dataset.mounted) {
    weatherMount.dataset.mounted = "true";
    createRoot(weatherMount).render(
      <React.StrictMode>
        <NightWeatherCanvas />
      </React.StrictMode>
    );
  }

  // 2. Mount Sticky Scroll Storytelling React + GSAP Component
  const storyMount = document.getElementById("gridoraStickyStoryRoot");
  if (storyMount && !storyMount.dataset.mounted) {
    storyMount.dataset.mounted = "true";
    createRoot(storyMount).render(
      <React.StrictMode>
        <StickyStorytellingSection />
      </React.StrictMode>
    );
  }

  // 2. Mount Smooth SPMB FAQ Accordion React + GSAP Component
  const faqMount = document.getElementById("gridoraFaqAccordionRoot");
  if (faqMount && !faqMount.dataset.mounted) {
    faqMount.dataset.mounted = "true";
    createRoot(faqMount).render(
      <React.StrictMode>
        <SpmbFaqAccordion />
      </React.StrictMode>
    );
  }

  // 3. Mount Top-Level GSAP + ScrollTrigger Page Orchestrator & Pengumuman Auto-Scroll Controller
  let orchestratorMount = document.getElementById("gridoraMotionOrchestratorRoot");
  if (!orchestratorMount) {
    orchestratorMount = document.createElement("div");
    orchestratorMount.id = "gridoraMotionOrchestratorRoot";
    orchestratorMount.setAttribute("aria-hidden", "true");
    document.body.appendChild(orchestratorMount);
  }
  if (!orchestratorMount.dataset.mounted) {
    orchestratorMount.dataset.mounted = "true";
    createRoot(orchestratorMount).render(
      <React.StrictMode>
        <LenisSmoothScroll />
        <GridoraMotionOrchestrator />
        <SchoolBuildingScrollReveal />
        <CinematicMotionEnhancer />
        <PengumumanAutoScroll />
      </React.StrictMode>
    );
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", mountGridoraMotionExperience);
} else {
  mountGridoraMotionExperience();
}
