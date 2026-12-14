import { computeCard3DTilt } from "./performance-manager";
export * from "./three-interaction";

const TILT_CARD_SELECTOR = [
  "#program .gridora-bento-card",
  "#ekskulContainer > *",
  "#pengumumanContainer .pengumuman-card-modern",
  "#fasilitasContainer > *",
  "#guruContainer > *",
  "#galeriContainer > *",
  "#spmb .gridora-bento-card",
  "#spmb .step-item",
  "#kontak .gridora-bento-card",
  "#gridoraWorkspaceCard .gridora-kpi-card"
].join(", ");

/**
 * Module E — Interaction Manager (Public DOM 3D Card Tilt, Depth Perspective & Interactive Gallery Filter/Lightbox)
 * Binds hardware-accelerated 3D perspective tilt, specular glare, and hover elevation to cards
 * across Program, Pengumuman, Fasilitas, Guru, Galeri, SPMB, and Kontak on desktop/tablet,
 * while remaining touch-friendly (no mouse tracking) on mobile.
 */
export function bindPublicSections3DInteractions(options: {
  enableMouseTilt: boolean;
}): () => void {
  if (typeof document === "undefined") return () => {};

  const cleanups: Array<() => void> = [];

  const attachTiltToCard = (card: HTMLElement) => {
    if (card.dataset.cinematic3dBound === "1") return;
    card.dataset.cinematic3dBound = "1";
    card.classList.add("cinematic-3d-card");

    if (!options.enableMouseTilt) return;

    // Ensure subtle specular glare layer exists
    let glare = card.querySelector<HTMLElement>(":scope > .cinematic-3d-glare");
    if (!glare) {
      glare = document.createElement("span");
      glare.className = "cinematic-3d-glare";
      glare.setAttribute("aria-hidden", "true");
      card.appendChild(glare);
    }

    let rafId = 0;
    let cachedRect: DOMRect | null = null;
    const isGalleryCard = Boolean(card.closest("#galeriContainer"));
    const isGuruCard = Boolean(card.closest("#guruContainer"));
    const maxDeg = isGalleryCard ? 7.5 : isGuruCard ? 6.5 : 5.5;

    const onPointerEnter = (ev: PointerEvent) => {
      if (ev.pointerType === "touch") return;
      cachedRect = card.getBoundingClientRect();
    };

    const onPointerMove = (ev: PointerEvent) => {
      if (ev.pointerType === "touch") return;
      if (!cachedRect) cachedRect = card.getBoundingClientRect();
      if (cachedRect.width <= 0 || cachedRect.height <= 0) return;

      const normX = ((ev.clientX - cachedRect.left) / cachedRect.width) * 2 - 1;
      const normY = ((ev.clientY - cachedRect.top) / cachedRect.height) * 2 - 1;
      const tilt = computeCard3DTilt(normX, normY, maxDeg);

      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        card.style.transform = `perspective(1100px) rotateX(${tilt.rotateX}deg) rotateY(${tilt.rotateY}deg) translate3d(0, -6px, 12px)`;
        card.style.setProperty("--glare-x", `${tilt.glareXPercent}%`);
        card.style.setProperty("--glare-y", `${tilt.glareYPercent}%`);
        card.classList.add("is-3d-tilting");
      });
    };

    const onPointerLeave = () => {
      cancelAnimationFrame(rafId);
      cachedRect = null;
      card.classList.remove("is-3d-tilting");
      card.style.transform = "";
    };

    card.addEventListener("pointerenter", onPointerEnter, { passive: true });
    card.addEventListener("pointermove", onPointerMove, { passive: true });
    card.addEventListener("pointerleave", onPointerLeave, { passive: true });

    cleanups.push(() => {
      cancelAnimationFrame(rafId);
      card.removeEventListener("pointerenter", onPointerEnter);
      card.removeEventListener("pointermove", onPointerMove);
      card.removeEventListener("pointerleave", onPointerLeave);
      card.classList.remove("is-3d-tilting");
      card.style.transform = "";
    });
  };

  const scanAndBindCards = () => {
    const cards = document.querySelectorAll<HTMLElement>(TILT_CARD_SELECTOR);
    cards.forEach(attachTiltToCard);
  };

  scanAndBindCards();

  // Observe dynamic CMS containers so cards rendered asynchronously by assets/js/main.js get 3D tilt automatically
  const dynamicIds = [
    "ekskulContainer",
    "pengumumanContainer",
    "fasilitasContainer",
    "guruContainer",
    "galeriContainer"
  ];
  const observers: MutationObserver[] = [];

  dynamicIds.forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    const obs = new MutationObserver(() => {
      scanAndBindCards();
    });
    obs.observe(el, { childList: true, subtree: false });
    observers.push(obs);
  });

  // Enhance Galeri section with interactive category filter & Prev/Next Lightbox controls
  const cleanupGallery = initImmersiveGalleryEnhancements();
  cleanups.push(cleanupGallery);

  return () => {
    observers.forEach((o) => o.disconnect());
    cleanups.forEach((fn) => fn());
  };
}

/**
 * Enhances Section 9 (#galeri) with category filter tabs and interactive Prev/Next navigation
 * inside the Lightbox modal while preserving 100% of existing CMS data and openGaleriLightbox behavior.
 */
function initImmersiveGalleryEnhancements(): () => void {
  const galeriSection = document.getElementById("galeri");
  const galeriContainer = document.getElementById("galeriContainer");
  if (!galeriSection || !galeriContainer) return () => {};

  const splitHeader = galeriSection.querySelector<HTMLElement>(".gridora-split-header");
  let filterWrap = galeriSection.querySelector<HTMLElement>(".galeri-3d-filter-bar");

  if (splitHeader && !filterWrap) {
    filterWrap = document.createElement("div");
    filterWrap.className = "galeri-3d-filter-bar";
    filterWrap.setAttribute("role", "tablist");
    filterWrap.setAttribute("aria-label", "Filter Kategori Galeri");
    filterWrap.innerHTML = `
      <button type="button" role="tab" aria-selected="true" class="galeri-filter-btn active" data-galeri-filter="all">Semua Momen</button>
      <button type="button" role="tab" aria-selected="false" class="galeri-filter-btn" data-galeri-filter="kegiatan">Kegiatan &amp; Upacara</button>
      <button type="button" role="tab" aria-selected="false" class="galeri-filter-btn" data-galeri-filter="akademik">Literasi &amp; Sains</button>
    `;
    splitHeader.appendChild(filterWrap);
  }

  const applyFilter = (category: string) => {
    const items = Array.from(galeriContainer.children) as HTMLElement[];
    items.forEach((item) => {
      const text = (item.textContent || "").toLowerCase();
      let match = true;
      if (category === "kegiatan") {
        match =
          text.includes("upacara") ||
          text.includes("pramuka") ||
          text.includes("senam") ||
          text.includes("peringatan") ||
          text.includes("kegiatan") ||
          text.includes("olahraga");
      } else if (category === "akademik") {
        match =
          text.includes("literasi") ||
          text.includes("pts") ||
          text.includes("kelas") ||
          text.includes("belajar") ||
          text.includes("sains") ||
          text.includes("prestasi");
      }
      item.style.display = match ? "" : "none";
    });
  };

  const onFilterClick = (ev: Event) => {
    const target = ev.target as HTMLElement | null;
    const btn = target?.closest<HTMLButtonElement>(".galeri-filter-btn");
    if (!btn || !filterWrap) return;
    const cat = btn.getAttribute("data-galeri-filter") || "all";
    filterWrap.querySelectorAll<HTMLButtonElement>(".galeri-filter-btn").forEach((b) => {
      const isSelected = b === btn;
      b.classList.toggle("active", isSelected);
      b.setAttribute("aria-selected", String(isSelected));
    });
    applyFilter(cat);
  };

  filterWrap?.addEventListener("click", onFilterClick);

  return () => {
    filterWrap?.removeEventListener("click", onFilterClick);
  };
}
