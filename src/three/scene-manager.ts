import { PublicSectionId } from "./camera-controller";

export interface SectionVisualAtmosphere {
  sectionId: PublicSectionId;
  accentLightHex: number;
  particleTintHex: number;
  windStrength: number;
  ambientBoost: number;
  stageOpacityBeyondHero: number;
}

/**
 * Palette aligned with Identity Specification:
 * - School Green: #176B32
 * - Deep Forest: #104B29
 * - Fresh Green: #2E984B
 * - Nature Mint: #DDF1E2
 * - Sky Blue: #A9D1F5
 * - Warm White: #F7F9F5
 */
export const SECTION_ATMOSPHERE_PRESETS: Record<PublicSectionId, SectionVisualAtmosphere> = {
  beranda: {
    sectionId: "beranda",
    accentLightHex: 0x2e984b,
    particleTintHex: 0xfff3b0,
    windStrength: 1.0,
    ambientBoost: 1.0,
    stageOpacityBeyondHero: 1.0
  },
  profil: {
    sectionId: "profil",
    accentLightHex: 0x104b29, // Deep Forest storytelling
    particleTintHex: 0xddf1e2, // Nature Mint motes against dark forest
    windStrength: 0.85,
    ambientBoost: 1.15,
    stageOpacityBeyondHero: 0.42
  },
  program: {
    sectionId: "program",
    accentLightHex: 0x176b32, // School Green
    particleTintHex: 0xa9d1f5, // Sky Blue
    windStrength: 1.05,
    ambientBoost: 1.0,
    stageOpacityBeyondHero: 0.36
  },
  pengumuman: {
    sectionId: "pengumuman",
    accentLightHex: 0xd4a72c, // Warm gold news highlight
    particleTintHex: 0xfef08a,
    windStrength: 0.92,
    ambientBoost: 0.98,
    stageOpacityBeyondHero: 0.32
  },
  fasilitas: {
    sectionId: "fasilitas",
    accentLightHex: 0x2e984b,
    particleTintHex: 0xddf1e2,
    windStrength: 1.1,
    ambientBoost: 1.02,
    stageOpacityBeyondHero: 0.36
  },
  guru: {
    sectionId: "guru",
    accentLightHex: 0x176b32,
    particleTintHex: 0xfff3b0,
    windStrength: 0.88,
    ambientBoost: 1.0,
    stageOpacityBeyondHero: 0.32
  },
  galeri: {
    sectionId: "galeri",
    accentLightHex: 0x2e984b,
    particleTintHex: 0xa9d1f5,
    windStrength: 1.0,
    ambientBoost: 1.08,
    stageOpacityBeyondHero: 0.38
  },
  spmb: {
    sectionId: "spmb",
    accentLightHex: 0x176b32,
    particleTintHex: 0xfde68a,
    windStrength: 0.95,
    ambientBoost: 1.05,
    stageOpacityBeyondHero: 0.36
  },
  kontak: {
    sectionId: "kontak",
    accentLightHex: 0x104b29,
    particleTintHex: 0xddf1e2,
    windStrength: 0.9,
    ambientBoost: 1.0,
    stageOpacityBeyondHero: 0.34
  }
};

export const PUBLIC_SECTION_ORDER: PublicSectionId[] = [
  "beranda",
  "profil",
  "program",
  "pengumuman",
  "fasilitas",
  "guru",
  "galeri",
  "spmb",
  "kontak"
];

export interface SceneManager {
  getActiveSection: () => PublicSectionId;
  getActiveAtmosphere: () => SectionVisualAtmosphere;
  setActiveSection: (id: PublicSectionId) => void;
  observePublicSections: (onSectionChange?: (id: PublicSectionId) => void) => () => void;
}

/**
 * Module C — Scene Manager
 * Tracks the currently active public section via IntersectionObserver and exposes
 * section-specific lighting/atmosphere configurations for the shared Three.js canvas.
 */
export function createSceneManager(initialSection: PublicSectionId = "beranda"): SceneManager {
  let activeSection: PublicSectionId = initialSection;

  const setActiveSection = (id: PublicSectionId) => {
    if (SECTION_ATMOSPHERE_PRESETS[id]) {
      activeSection = id;
    }
  };

  const observePublicSections = (onSectionChange?: (id: PublicSectionId) => void) => {
    if (typeof document === "undefined" || typeof IntersectionObserver === "undefined") {
      return () => {};
    }

    const observer = new IntersectionObserver(
      (entries) => {
        let bestId: PublicSectionId | null = null;
        let bestRatio = 0;

        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= bestRatio) {
            const rawId = entry.target.id as PublicSectionId;
            if (SECTION_ATMOSPHERE_PRESETS[rawId]) {
              bestRatio = entry.intersectionRatio;
              bestId = rawId;
            }
          }
        }

        if (bestId && bestId !== activeSection) {
          activeSection = bestId;
          if (document.body) {
            document.body.setAttribute("data-active-section", bestId);
          }
          if (onSectionChange) {
            onSectionChange(bestId);
          }
        }
      },
      {
        threshold: [0.18, 0.35, 0.55],
        rootMargin: "-12% 0px -25% 0px"
      }
    );

    for (const secId of PUBLIC_SECTION_ORDER) {
      const el = document.getElementById(secId);
      if (el) {
        observer.observe(el);
      }
    }

    return () => {
      observer.disconnect();
    };
  };

  return {
    getActiveSection: () => activeSection,
    getActiveAtmosphere: () =>
      SECTION_ATMOSPHERE_PRESETS[activeSection] || SECTION_ATMOSPHERE_PRESETS.beranda,
    setActiveSection,
    observePublicSections
  };
}
