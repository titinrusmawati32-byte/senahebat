/**
 * Logika Frontend SDN Sumberejo 04 Ambulu
 * Menangani interaksi UI, navigasi mobile drawer, pemanggilan API GAS,
 * sinkronisasi real-time SSE/BroadcastChannel, validasi form, dan rendering data dinamis.
 */

document.addEventListener("DOMContentLoaded", () => {
  initNavigation();
  initGlobalData();
  initHomyzTransitions();
  initPageSpecific();
  initRealtimeSync();
});

// ==========================================
// 1. TRANSISI, SCROLL REVEAL & PREFERS-REDUCED-MOTION
// ==========================================
function initHomyzTransitions() {
  initNavbarScrollEffect();
  initHeroVideoAccessibility();
  triggerHomyzReveal();
  initAnimatedCounters();
}

function initHeroVideoAccessibility() {
  const video = document.getElementById("heroBgVideo");
  if (!video) return;
  const prefersReducedMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (prefersReducedMotion) {
    try {
      video.pause();
      video.removeAttribute("autoplay");
    } catch (e) {}
  }
}

// ==========================================
// 2. NAVBAR MORPH (Scroll > 80px menjadi Pil Melayang Glassmorphism)
// Ubah angka 80 di bawah jika ingin mengubah batas scroll perubahan navbar
// ==========================================
function initNavbarScrollEffect() {
  const header = document.querySelector(".site-header");
  if (!header) return;
  const SCROLL_THRESHOLD_PX = 80;
  const handleScroll = () => {
    if (window.scrollY > SCROLL_THRESHOLD_PX) {
      header.classList.add("scrolled");
    } else {
      header.classList.remove("scrolled");
    }
  };
  window.addEventListener("scroll", handleScroll, { passive: true });
  handleScroll();
}

let sharedRevealObserver = null;

function triggerHomyzReveal() {
  // When GridoraMotionOrchestrator is active on the landing page, GSAP ScrollTrigger
  // handles section/card reveals cleanly.
  if (document.getElementById("gridoraMotionOrchestratorRoot") || document.getElementById("motionOrchestratorRoot")) {
    document.querySelectorAll(".homyz-reveal:not(.is-revealed), .fade-in-on-scroll:not(.is-visible)").forEach((el) => {
      el.classList.add("is-revealed");
      el.classList.add("is-visible");
    });
    return;
  }

  const targets = document.querySelectorAll(
    ".section, .card, .pillar-card, .galeri-card, .stat-card, .section-header, .steps-grid > *, .hero-badge, .cta-banner, .footer-col, .homyz-reveal, .fade-in-on-scroll"
  );

  if (!("IntersectionObserver" in window)) {
    targets.forEach((el) => {
      el.classList.add("is-revealed");
      el.classList.add("is-visible");
    });
    return;
  }

  if (!sharedRevealObserver) {
    sharedRevealObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-revealed");
            entry.target.classList.add("is-visible");
            obs.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.08,
        rootMargin: "0px 0px -24px 0px"
      }
    );
  }

  targets.forEach((el) => {
    if (el.classList.contains("is-revealed") || el.classList.contains("is-visible")) return;
    if (!el.classList.contains("homyz-reveal") && !el.classList.contains("fade-in-on-scroll")) {
      el.classList.add("homyz-reveal");
    }
    sharedRevealObserver.observe(el);
  });
}
window.triggerHomyzReveal = triggerHomyzReveal;

function initAnimatedCounters() {
  // Skip if GSAP GridoraMotionOrchestrator handles counters on this page
  if (document.getElementById("gridoraMotionOrchestratorRoot") || document.getElementById("motionOrchestratorRoot")) return;
  const statNumbers = document.querySelectorAll(".stat-number");
  if (statNumbers.length === 0) return;

  const animateNumber = (el, targetStr) => {
    const numericMatch = targetStr.match(/\d+/);
    if (!numericMatch) return;

    const numericVal = parseInt(numericMatch[0], 10);
    const isPercent = targetStr.includes("%");
    const isPlus = targetStr.includes("+");

    const duration = 1200;
    const startTime = performance.now();

    const updateCounter = (currentTime) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easeProgress = 1 - Math.pow(1 - progress, 3);
      const currentVal = Math.floor(easeProgress * numericVal);

      el.textContent = `${currentVal}${isPlus ? "+" : ""}${isPercent ? "%" : ""}`;

      if (progress < 1) {
        requestAnimationFrame(updateCounter);
      } else {
        el.textContent = targetStr;
      }
    };

    requestAnimationFrame(updateCounter);
  };

  if (!("IntersectionObserver" in window)) return;

  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const el = entry.target;
          const targetText = el.textContent.trim();
          animateNumber(el, targetText);
          obs.unobserve(el);
        }
      });
    },
    { threshold: 0.4 }
  );

  statNumbers.forEach((el) => observer.observe(el));
}

// ==========================================
// 2. NAVIGASI, MOBILE DRAWER & SCROLLSPY
// ==========================================
function initNavigation() {
  const toggleBtn = document.getElementById("navToggle");
  const navMenu = document.getElementById("navMenu");
  const navBackdrop = document.getElementById("navBackdrop");
  const navCloseBtn = document.getElementById("navCloseBtn");

  // ==========================================
  // 3. HAMBURGER MENU MORPH (Ikon 3 Garis -> X & Circle Clip-Path dari Posisi Tombol)
  // ==========================================
  const updateHamburgerCircleOrigin = () => {
    if (!toggleBtn || !navMenu) return;
    const rect = toggleBtn.getBoundingClientRect();
    const menuRect = navMenu.getBoundingClientRect();
    const menuW = menuRect.width || Math.min(320, window.innerWidth * 0.86);
    const menuH = menuRect.height || window.innerHeight || 800;
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const relX = Math.max(5, Math.min(98, ((centerX - (window.innerWidth - menuW)) / menuW) * 100));
    const relY = Math.max(2, Math.min(95, (centerY / menuH) * 100));
    navMenu.style.setProperty("--nav-origin-x", `${relX.toFixed(1)}%`);
    navMenu.style.setProperty("--nav-origin-y", `${relY.toFixed(1)}%`);
  };

  const setDrawerState = (isOpen) => {
    if (!toggleBtn || !navMenu) return;
    updateHamburgerCircleOrigin();
    toggleBtn.classList.toggle("open", isOpen);
    navMenu.classList.toggle("open", isOpen);
    toggleBtn.setAttribute("aria-expanded", isOpen ? "true" : "false");
    document.body.classList.toggle("nav-open", isOpen);
    if (navBackdrop) {
      navBackdrop.classList.toggle("open", isOpen);
    }
  };

  if (toggleBtn && navMenu) {
    toggleBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const willOpen = !navMenu.classList.contains("open");
      setDrawerState(willOpen);
    });

    if (navCloseBtn) {
      navCloseBtn.addEventListener("click", () => setDrawerState(false));
    }

    if (navBackdrop) {
      navBackdrop.addEventListener("click", () => setDrawerState(false));
    }

    document.addEventListener("click", (e) => {
      if (
        navMenu.classList.contains("open") &&
        !navMenu.contains(e.target) &&
        !toggleBtn.contains(e.target)
      ) {
        setDrawerState(false);
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (navMenu.classList.contains("open")) {
          setDrawerState(false);
        }
        closePengumumanModal();
        closeAllPengumumanModal();
        closeGaleriLightbox();
        if (typeof closeGuruDetailModal === "function") closeGuruDetailModal();
        if (typeof closeSpmbModal === "function") closeSpmbModal();
        if (typeof closeSpmbSuccessModal === "function") closeSpmbSuccessModal();
        if (typeof closeCekStatusModal === "function") closeCekStatusModal();
      }
    });
  }

  const scrollAnchors = document.querySelectorAll(
    'a[href^="#"]:not([href="#"]):not([href="#!"]):not([role="tab"]):not([data-cta-morph]):not([onclick*="Modal"]), a[href*="#"]:not([href="#"]):not([href="#!"]):not([data-cta-morph]):not([onclick*="Modal"])'
  );
  const isHomePage =
    window.location.pathname.endsWith("index.html") ||
    window.location.pathname === "/" ||
    window.location.pathname.split("/").pop() === "";

  scrollAnchors.forEach((link) => {
    link.addEventListener("click", (e) => {
      if (
        link.hasAttribute("data-cta-morph") ||
        (link.getAttribute("onclick") || "").includes("Modal")
      ) {
        return;
      }
      const href = link.getAttribute("href") || "";
      const isAnchor = href.startsWith("#") || (isHomePage && href.includes("#"));

      if (isAnchor) {
        const targetId = href.startsWith("#") ? href.slice(1) : href.split("#")[1];
        if (!targetId) return;
        const targetEl = document.getElementById(targetId);

        if (targetEl) {
          e.preventDefault();
          setDrawerState(false);

          const isTopAnchor = targetId.toLowerCase() === "beranda" || targetId.toLowerCase() === "top";
          if (isTopAnchor && typeof window.__sdnScrollToTop === "function") {
            window.__sdnScrollToTop({ duration: 1.2 });
          } else if (typeof window.__sdnScrollTo === "function") {
            window.__sdnScrollTo(targetEl, { offset: isTopAnchor ? 0 : -84, duration: 1.2 });
          } else {
            const headerOffset = 82;
            const elementPosition = targetEl.getBoundingClientRect().top;
            const offsetPosition = isTopAnchor
              ? 0
              : Math.max(0, elementPosition + window.pageYOffset - headerOffset);

            window.scrollTo({
              top: offsetPosition,
              behavior: "smooth"
            });
          }

          if (history.pushState) {
            history.pushState(null, "", "#" + targetId);
          }

          const navLinks = document.querySelectorAll(".nav-link");
          navLinks.forEach((l) => {
            if (!l.classList.contains("nav-cta")) l.classList.remove("active");
          });
          if (link.classList.contains("nav-link") && !link.classList.contains("nav-cta")) {
            link.classList.add("active");
          }
        }
      } else {
        setDrawerState(false);
      }
    });
  });

  if (isHomePage) {
    initScrollSpy();

    // Smooth scroll to initial anchor hash if present in URL
    if (window.location.hash) {
      const initialHashId = window.location.hash.slice(1);
      const initialTarget = document.getElementById(initialHashId);
      if (initialTarget) {
        setTimeout(() => {
          const isTopAnchor =
            initialHashId.toLowerCase() === "beranda" || initialHashId.toLowerCase() === "top";
          if (isTopAnchor && typeof window.__sdnScrollToTop === "function") {
            window.__sdnScrollToTop({ duration: 1.2 });
          } else if (typeof window.__sdnScrollTo === "function") {
            window.__sdnScrollTo(initialTarget, { offset: isTopAnchor ? 0 : -84, duration: 1.2 });
          } else {
            const headerOffset = 82;
            const pos = initialTarget.getBoundingClientRect().top + window.pageYOffset - headerOffset;
            window.scrollTo({ top: Math.max(0, pos), behavior: "smooth" });
          }
        }, 320);
      }
    }
  } else {
    const currentPath = window.location.pathname.split("/").pop();
    navLinks.forEach((link) => {
      const href = link.getAttribute("href");
      if (href === currentPath && !link.classList.contains("nav-cta")) {
        navLinks.forEach((l) => {
          if (!l.classList.contains("nav-cta")) l.classList.remove("active");
        });
        link.classList.add("active");
      }
    });
  }
}

function initScrollSpy() {
  const sectionIds = [
    "beranda",
    "pengumuman",
    "profil",
    "program",
    "guru",
    "galeri",
    "fasilitas",
    "spmb",
    "kontak"
  ];
  const sections = sectionIds.map((id) => document.getElementById(id)).filter(Boolean);
  if (sections.length === 0) return;

  const navLinks = document.querySelectorAll(".nav-menu .nav-link:not(.nav-cta)");

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const activeId = entry.target.getAttribute("id");
          navLinks.forEach((link) => {
            const href = link.getAttribute("href") || "";
            const cleanHref = href.startsWith("#") ? href.slice(1) : href.split("#")[1];
            if (cleanHref === activeId) {
              link.classList.add("active");
            } else {
              link.classList.remove("active");
            }
          });
        }
      });
    },
    {
      rootMargin: "-22% 0px -58% 0px",
      threshold: 0
    }
  );

  sections.forEach((sec) => observer.observe(sec));
}

// ==========================================
// 3. DATA GLOBAL DARI GETSITECONFIG & SINKRONISASI REAL-TIME
// ==========================================
function applyConfigToDom(config) {
  if (!config) return;

  document.querySelectorAll("[data-config]").forEach((el) => {
    const key = el.getAttribute("data-config");
    if (config[key] !== undefined && config[key] !== "") {
      const valStr = String(config[key]);
      if (el.tagName === "INPUT" || el.tagName === "TEXTAREA") {
        el.value = valStr;
      } else if (el.tagName === "A" && key === "whatsapp") {
        const cleanWa = valStr.replace(/\D/g, "");
        el.href = `https://wa.me/${cleanWa}?text=Halo%20Admin%20${encodeURIComponent(config.namaSekolah || "SDN Sumberejo 04 Ambulu")},%20saya%20ingin%20bertanya%20informasi%20sekolah.`;
      } else if (el.tagName === "A" && key === "telepon") {
        el.href = `tel:${valStr}`;
        el.textContent = valStr;
      } else if (el.tagName === "A" && key === "email") {
        el.href = `mailto:${valStr}`;
        el.textContent = valStr;
      } else if (el.tagName === "IFRAME" && key === "mapEmbedUrl") {
        if (el.src !== valStr) el.src = valStr;
      } else if (key === "misiTeks" && (el.tagName === "OL" || el.tagName === "UL")) {
        const lines = valStr
          .split(/\r?\n/)
          .map((l) => l.replace(/^\s*\d+[\.\)]\s*/, "").trim())
          .filter(Boolean);
        if (lines.length > 0) {
          el.innerHTML = lines.map((line) => `<li>${escapeHtml(line)}</li>`).join("");
        }
      } else if (key === "visiTeks") {
        const trimmed = valStr.trim();
        el.textContent = trimmed.startsWith('"') ? trimmed : `"${trimmed}"`;
      } else if (key === "sambutanKepsek") {
        el.innerHTML = formatSambutanHtml(valStr);
      } else {
        el.textContent = valStr;
      }
    }
  });

  const floatWa = document.getElementById("floatingWa");
  if (floatWa && config.whatsapp) {
    const cleanWa = String(config.whatsapp).replace(/\D/g, "");
    floatWa.href = `https://wa.me/${cleanWa}?text=Halo%20Admin%20${encodeURIComponent(config.namaSekolah || "SDN Sumberejo 04 Ambulu")},%20saya%20ingin%20bertanya.`;
  }

  const spmbStatusBadges = document.querySelectorAll(".spmb-status-badge");
  spmbStatusBadges.forEach((badge) => {
    if (config.spmbStatus === "buka") {
      badge.className = "spmb-status-badge alert alert-success";
      badge.innerHTML = `<strong>SPMB Telah Dibuka!</strong> Pendaftaran peserta didik baru dibuka mulai tanggal ${formatDateId(config.spmbMulai)} hingga ${formatDateId(config.spmbSelesai)}.`;
    } else {
      badge.className = "spmb-status-badge alert alert-warning";
      badge.innerHTML = `<strong>Pendaftaran Ditutup.</strong> ${config.spmbJadwalBerikutnya || "Nantikan informasi pembukaan gelombang berikutnya."}`;
    }
  });
}

function initGlobalData() {
  try {
    const cached = localStorage.getItem("sdn_site_config");
    if (cached) {
      applyConfigToDom(JSON.parse(cached));
    }
  } catch (e) {}

  SchoolAPI.get("getSiteConfig")
    .then((freshConfig) => {
      if (freshConfig && Object.keys(freshConfig).length > 0) {
        try {
          localStorage.setItem("sdn_site_config", JSON.stringify(freshConfig));
        } catch (e) {}
        applyConfigToDom(freshConfig);
      }
    })
    .catch(() => {});
}

function safeLocalStorageSet(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch (e) {}
}

function applyRealtimeBundle(bundle) {
  if (!bundle) return;
  if (bundle.config && Object.keys(bundle.config).length > 0) {
    safeLocalStorageSet("sdn_site_config", bundle.config);
    applyConfigToDom(bundle.config);
    window.dispatchEvent(new CustomEvent("sdn:config-updated", { detail: bundle.config }));
  }
  const alurList = bundle.alurHarian || (bundle.collections && bundle.collections.AlurHarian);
  if (Array.isArray(alurList) && alurList.length > 0) {
    safeLocalStorageSet("sdn_alur_harian_list", alurList);
    window.dispatchEvent(new CustomEvent("sdn:alur-harian-updated", { detail: alurList }));
  }
  if (Array.isArray(bundle.pengumuman)) {
    safeLocalStorageSet("sdn_pengumuman_list", bundle.pengumuman);
    const pContainer = document.getElementById("pengumumanContainer");
    if (pContainer) renderPengumumanCards(pContainer, bundle.pengumuman);
  }
  if (Array.isArray(bundle.guru)) {
    safeLocalStorageSet("sdn_guru_list", bundle.guru);
    const gContainer = document.getElementById("guruContainer");
    if (gContainer) renderGuruCards(gContainer, bundle.guru);
    updateKepsekPhotoFromGuru(bundle.guru);
  }
  if (Array.isArray(bundle.ekskul)) {
    safeLocalStorageSet("sdn_ekskul_list", bundle.ekskul);
    const eContainer = document.getElementById("ekskulContainer");
    if (eContainer) renderEkskulCards(eContainer, bundle.ekskul);
  }
  if (Array.isArray(bundle.fasilitas)) {
    safeLocalStorageSet("sdn_fasilitas_list", bundle.fasilitas);
    const fContainer = document.getElementById("fasilitasContainer");
    if (fContainer) renderFasilitasCards(fContainer, bundle.fasilitas);
  }
  if (Array.isArray(bundle.galeri)) {
    safeLocalStorageSet("sdn_galeri_list", bundle.galeri);
    const galContainer = document.getElementById("galeriContainer");
    if (galContainer) renderGaleriCards(galContainer, bundle.galeri);
  }
}
window.applyRealtimeBundle = applyRealtimeBundle;

function initRealtimeSync() {
  if ("BroadcastChannel" in window) {
    try {
      const bc = new BroadcastChannel("sdn_cms_realtime");
      bc.onmessage = (ev) => {
        if (ev.data && ev.data.bundle) {
          applyRealtimeBundle(ev.data.bundle);
        } else {
          SchoolAPI.get("getSiteBundle").then(applyRealtimeBundle).catch(() => {});
        }
      };
    } catch (e) {}
  }

  if ("EventSource" in window && window.APP_CONFIG && window.APP_CONFIG.SSE_URL) {
    try {
      const es = new EventSource(window.APP_CONFIG.SSE_URL);
      es.addEventListener("cms_update", (ev) => {
        try {
          const payload = JSON.parse(ev.data);
          if (payload && payload.bundle) {
            applyRealtimeBundle(payload.bundle);
          }
        } catch (err) {}
      });
    } catch (e) {}
  }

  window.addEventListener("storage", (ev) => {
    if (!ev.key || !ev.newValue) return;
    try {
      if (ev.key === "sdn_site_config") {
        applyConfigToDom(JSON.parse(ev.newValue));
      } else if (ev.key === "sdn_pengumuman_list") {
        const c = document.getElementById("pengumumanContainer");
        if (c) renderPengumumanCards(c, JSON.parse(ev.newValue));
      } else if (ev.key === "sdn_guru_list") {
        const list = JSON.parse(ev.newValue);
        const c = document.getElementById("guruContainer");
        if (c) renderGuruCards(c, list);
        updateKepsekPhotoFromGuru(list);
      } else if (ev.key === "sdn_ekskul_list") {
        const c = document.getElementById("ekskulContainer");
        if (c) renderEkskulCards(c, JSON.parse(ev.newValue));
      } else if (ev.key === "sdn_fasilitas_list") {
        const c = document.getElementById("fasilitasContainer");
        if (c) renderFasilitasCards(c, JSON.parse(ev.newValue));
      } else if (ev.key === "sdn_galeri_list") {
        const c = document.getElementById("galeriContainer");
        if (c) renderGaleriCards(c, JSON.parse(ev.newValue));
      }
    } catch (e) {}
  });
}

// ==========================================
// 4. LOGIKA TIAP HALAMAN
// ==========================================
function initPageSpecific() {
  initHomePage();
  initDaftarPage();
}

// ------------------------------------------
// Berita & Pengumuman (Featured + Portal Cards)
// ------------------------------------------
const DEFAULT_FEATURED_PENGUMUMAN = [
  {
    id: "ann-sumpah-pemuda-2026",
    judul: "PERINGATAN HARI SUMPAH PEMUDA",
    tanggal: "2026-10-28",
    kategori: "Kegiatan Sekolah",
    kategoriClass: "blue",
    kategoriIcon: "📢",
    fotoUrl: "assets/img/pengumuman-sumpah-pemuda.svg",
    bannerUrl: "assets/img/pengumuman-sumpah-pemuda.svg",
    fallbackSvg: "assets/img/pengumuman-sumpah-pemuda.svg",
    isi: "Diberitahukan kepada seluruh siswa-siswi dan orang tua/wali murid SDN Sumberejo 04 Ambulu, dalam rangka memperingati Hari Sumpah Pemuda pada tanggal 28 Oktober 2026, sekolah menyelenggarakan Upacara Bendera Peringatan Hari Sumpah Pemuda serta Kegiatan Literasi dan Kreativitas Siswa mulai pukul 07.00 WIB dengan mengenakan Pakaian Adat / Batik Sekolah."
  },
  {
    id: "ann-pts-2026",
    judul: "Jadwal Penilaian Tengah Semester (PTS)",
    tanggal: "2026-10-25",
    kategori: "Akademik",
    kategoriClass: "green",
    kategoriIcon: "📖",
    fotoUrl: "assets/img/pengumuman-pts.svg",
    bannerUrl: "assets/img/pengumuman-pts.svg",
    fallbackSvg: "assets/img/pengumuman-pts.svg",
    isi: "Diberitahukan kepada seluruh siswa-siswi kelas 1 s.d. kelas 6 bahwa pelaksanaan Penilaian Tengah Semester (PTS) akan dilaksanakan pada tanggal 2 November – 7 November 2026. Mohon seluruh peserta didik mempersiapkan diri dengan baik dan belajar secara teratur."
  },
  {
    id: "ann-rapat-ortu-2026",
    judul: "Rapat Koordinasi Orang Tua / Wali Murid",
    tanggal: "2026-10-22",
    kategori: "Orang Tua",
    kategoriClass: "purple",
    kategoriIcon: "👥",
    fotoUrl: "assets/img/pengumuman-rapat-ortu.svg",
    bannerUrl: "assets/img/pengumuman-rapat-ortu.svg",
    fallbackSvg: "assets/img/pengumuman-rapat-ortu.svg",
    isi: "Mengharap kehadiran Bapak/Ibu Orang Tua/Wali Murid kelas 1–6 pada pertemuan rutin komite dan wali kelas untuk membahas perkembangan pembelajaran semester berjalan serta penguatan program pembiasaan karakter siswa."
  }
];

let currentAllPengumumanList = [...DEFAULT_FEATURED_PENGUMUMAN];

function normalizePengumumanList(rawList) {
  if (!rawList || !Array.isArray(rawList) || rawList.length === 0) {
    return DEFAULT_FEATURED_PENGUMUMAN;
  }

  const mapSingleItem = (item, idx) => {
    let kategori = item.kategori !== undefined && item.kategori !== null ? String(item.kategori) : "";
    let kategoriClass = item.kategoriClass || "blue";
    let kategoriIcon = item.kategoriIcon || "📢";

    const judulStr = item.judul !== undefined && item.judul !== null ? String(item.judul) : "Pengumuman Sekolah";
    const isiStr = item.isi !== undefined && item.isi !== null ? String(item.isi) : "";
    const titleLower = judulStr.toLowerCase();

    if (kategori) {
      const catLower = kategori.toLowerCase();
      if (catLower.includes("akademik") || catLower.includes("belajar") || catLower.includes("ujian") || catLower.includes("pts")) {
        kategoriClass = "green";
        kategoriIcon = "📖";
      } else if (catLower.includes("orang tua") || catLower.includes("wali") || catLower.includes("rapat")) {
        kategoriClass = "purple";
        kategoriIcon = "👥";
      } else if (catLower.includes("kegiatan") || catLower.includes("ekskul") || catLower.includes("lomba") || catLower.includes("sumpah")) {
        kategoriClass = "blue";
        kategoriIcon = "📢";
      } else {
        kategoriClass = "amber";
        kategoriIcon = "📢";
      }
    } else {
      if (titleLower.includes("pts") || titleLower.includes("semester") || titleLower.includes("ujian") || titleLower.includes("akademik") || titleLower.includes("rapor")) {
        kategori = "Akademik";
        kategoriClass = "green";
        kategoriIcon = "📖";
      } else if (titleLower.includes("orang tua") || titleLower.includes("wali") || titleLower.includes("rapat") || titleLower.includes("komite")) {
        kategori = "Orang Tua";
        kategoriClass = "purple";
        kategoriIcon = "👥";
      } else if (titleLower.includes("sumpah pemuda") || titleLower.includes("upacara") || titleLower.includes("kegiatan") || titleLower.includes("pramuka") || titleLower.includes("lomba") || titleLower.includes("peringatan")) {
        kategori = "Kegiatan Sekolah";
        kategoriClass = "blue";
        kategoriIcon = "📢";
      } else {
        kategori = "Informasi Sekolah";
        kategoriClass = "amber";
        kategoriIcon = "📢";
      }
    }

    let fallbackSvg = "assets/img/pengumuman-sumpah-pemuda.svg";
    if (kategoriClass === "green" || titleLower.includes("pts") || titleLower.includes("semester")) {
      fallbackSvg = "assets/img/pengumuman-pts.svg";
    } else if (kategoriClass === "purple" || titleLower.includes("orang tua") || titleLower.includes("rapat") || titleLower.includes("wali")) {
      fallbackSvg = "assets/img/pengumuman-rapat-ortu.svg";
    }

    const localSavedPhoto = item.id ? localStorage.getItem("sdn_photo_" + item.id) : null;
    const dbPhoto =
      item.fotoUrl ||
      item.bannerUrl ||
      item.foto ||
      item.gambar ||
      item.thumbnail ||
      item.foto_url ||
      item.image ||
      item.url ||
      item.urlFoto ||
      "";
    // Nilai database Firestore/CMS adalah prioritas utama
    const rawUploaded = (dbPhoto && !String(dbPhoto).endsWith(".svg"))
      ? dbPhoto
      : ((localSavedPhoto && !String(localSavedPhoto).endsWith(".svg")) ? localSavedPhoto : (dbPhoto || localSavedPhoto || ""));
    const uploadedPhoto = String(rawUploaded);
    let isCustomPhoto = false;
    let bannerUrl = "";

    if (uploadedPhoto && uploadedPhoto.trim() !== "" && !uploadedPhoto.endsWith(".svg")) {
      bannerUrl = formatPhotoUrl(uploadedPhoto.trim());
      isCustomPhoto = true;
    } else if (uploadedPhoto && uploadedPhoto.includes("pts.svg")) {
      bannerUrl = "assets/img/pengumuman-pts.svg";
    } else if (uploadedPhoto && uploadedPhoto.includes("rapat-ortu.svg")) {
      bannerUrl = "assets/img/pengumuman-rapat-ortu.svg";
    } else if (
      uploadedPhoto &&
      uploadedPhoto.includes("sumpah-pemuda.svg") &&
      !titleLower.includes("pts") &&
      !titleLower.includes("rapat") &&
      !titleLower.includes("orang tua")
    ) {
      bannerUrl = "assets/img/pengumuman-sumpah-pemuda.svg";
    } else {
      bannerUrl = fallbackSvg;
    }

    return {
      id: item.id ? String(item.id) : `ann-${idx}-${Date.now()}`,
      judul: judulStr,
      tanggal: item.tanggal ? String(item.tanggal) : new Date().toISOString().split("T")[0],
      kategori,
      kategoriClass,
      kategoriIcon,
      bannerUrl,
      rawPhoto: uploadedPhoto,
      isCustomPhoto,
      fallbackSvg,
      isi: isiStr
    };
  };

  const processed = rawList.map(mapSingleItem);
  return processed;
}

function renderPengumumanCards(container, list) {
  const items = normalizePengumumanList(list);
  currentAllPengumumanList = items;

  const displayItems = items;

  container.innerHTML = displayItems
    .map((item, idx) => {
      const driveId = extractDriveId(item.rawPhoto || item.bannerUrl);
      const fallbackSvg = item.fallbackSvg || "assets/img/pengumuman-sumpah-pemuda.svg";
      const safeId = escapeHtml(item.id);
      const vtName = `vt-berita-${String(item.id).replace(/[^a-zA-Z0-9_-]/g, "")}-${idx}`;
      return `
    <article class="pengumuman-card is-revealed"
             data-pengumuman-id="${safeId}"
             data-pengumuman-origin="true"
             data-vt-name="${vtName}"
             style="--stagger-index: ${idx};"
             tabindex="0"
             role="button"
             aria-label="Baca pengumuman ${escapeHtml(item.judul)}"
             onclick="openPengumumanModal('${safeId}', this)"
             onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openPengumumanModal('${safeId}', this);}">
      <div class="pengumuman-thumb-wrap">
        <img src="${escapeHtml(item.bannerUrl)}" 
             alt="${escapeHtml(item.judul)}" 
             class="pengumuman-thumb image-fit-contain" 
             loading="lazy" 
             referrerpolicy="no-referrer"
             onerror="handleThumbError(this, '${driveId || ""}', '${fallbackSvg}')">
      </div>
      <div class="pengumuman-card-content">
        <div class="pengumuman-meta-row">
          <span class="pengumuman-date">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
            ${formatDateId(item.tanggal)}
          </span>
          <span class="pengumuman-category-badge badge-cat-${escapeHtml(item.kategoriClass || "blue")}">
            <span>${item.kategoriIcon || "📢"}</span> ${escapeHtml(item.kategori || "Informasi")}
          </span>
        </div>
        <h3 class="pengumuman-title">${escapeHtml(item.judul)}</h3>
        <p class="pengumuman-excerpt">${escapeHtml(item.isi)}</p>
        <div class="pengumuman-card-footer">
          <button type="button" class="btn-read-more" data-pengumuman-id="${safeId}" onclick="event.stopPropagation(); openPengumumanModal('${safeId}', this.closest('.pengumuman-card'))">
            <span>Baca Selengkapnya</span>
            <span style="font-size: 1.1rem; font-weight: 700; line-height: 1;">&rarr;</span>
          </button>
        </div>
      </div>
    </article>
  `;
    })
    .join("");

  window.dispatchEvent(
    new CustomEvent("pengumuman:updated", {
      detail: { count: displayItems.length }
    })
  );
  triggerHomyzReveal();
}
window.renderPengumumanCards = renderPengumumanCards;

// ==========================================
// 4. SHARED ELEMENT TRANSITION ENGINE (Ghost Container + Photo Flight + FLIP)
// Menangani morph Kartu (Berita, Galeri, Guru), Tombol CTA, & Form -> Sukses ke Modal Detail
// ==========================================
const activeMorphOrigins = new Map();
let activeMorphSessionToken = 0;
let activeMorphTimers = [];

function prefersReducedMotionActive() {
  return Boolean(
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function clearMorphTimers() {
  activeMorphTimers.forEach((id) => clearTimeout(id));
  activeMorphTimers = [];
}

function cleanupSharedMorphGhosts(restoreHiddenOrigins = true) {
  clearMorphTimers();
  ["wlSharedMorphGhost", "wlSharedMediaGhost"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) {
      if (typeof el.getAnimations === "function") {
        el.getAnimations().forEach((anim) => {
          try { anim.cancel(); } catch (e) {}
        });
      }
      el.remove();
    }
  });
  document.querySelectorAll(".morph-modal-box.is-morph-flying").forEach((b) => {
    b.classList.remove("is-morph-flying");
  });
  if (restoreHiddenOrigins) {
    document.querySelectorAll(".is-morph-origin-hidden").forEach((el) => {
      el.classList.remove("is-morph-origin-hidden");
    });
  }
}

function resolveOriginElement(originEl) {
  if (originEl && originEl instanceof HTMLElement && document.body.contains(originEl)) {
    return originEl;
  }
  try {
    if (window.event && window.event.currentTarget instanceof HTMLElement) {
      return window.event.currentTarget;
    }
  } catch (e) {}
  const active = document.activeElement;
  if (
    active &&
    active instanceof HTMLElement &&
    active !== document.body &&
    active !== document.documentElement &&
    !active.closest(".modal-overlay")
  ) {
    return active;
  }
  return null;
}

function getMorphElementSurface(el, fallbackBg = "#FFFFFF") {
  if (!el || !(el instanceof HTMLElement)) {
    return { bg: fallbackBg, radius: "24px" };
  }
  const style = window.getComputedStyle(el);
  let bg = style.backgroundColor || "";
  if (!bg || bg === "transparent" || bg === "rgba(0, 0, 0, 0)") {
    if (
      el.classList.contains("wl-btn-primary") ||
      el.classList.contains("nav-cta") ||
      el.classList.contains("wl-cartridge-btn")
    ) {
      bg = "#1E3A2F";
    } else if (el.classList.contains("wl-btn-ghost")) {
      bg = "#F5EFE6";
    } else {
      bg = fallbackBg;
    }
  }
  const radius = style.borderRadius && style.borderRadius !== "0px" ? style.borderRadius : "16px";
  return { bg, radius };
}

function findVisibleMorphImage(container, preferSelector = "img") {
  if (!container || !(container instanceof HTMLElement)) return null;
  const img = container.querySelector(preferSelector) || container.querySelector("img");
  if (!img || !(img instanceof HTMLImageElement)) return null;
  if (!img.complete || img.naturalWidth <= 0) return null;
  const rect = img.getBoundingClientRect();
  if (!rect || rect.width < 20 || rect.height < 20) return null;
  const cs = window.getComputedStyle(img);
  return {
    img,
    src: img.currentSrc || img.src,
    rect,
    radius: cs.borderRadius && cs.borderRadius !== "0px" ? cs.borderRadius : "14px"
  };
}

function runSharedMorphOpen(originEl, modalOverlay, modalBox, renderContentFn, options = {}) {
  if (!modalOverlay) return;
  const box = modalBox || modalOverlay.querySelector(".modal-box");
  const resolvedOrigin = resolveOriginElement(originEl);
  const firstRectOverride = options && options.firstRectOverride ? options.firstRectOverride : null;
  const isAlreadyOpen = modalOverlay.classList.contains("active") && !firstRectOverride;

  if (resolvedOrigin && modalOverlay.id) {
    activeMorphOrigins.set(modalOverlay.id, resolvedOrigin);
  }

  if (isAlreadyOpen) {
    cleanupSharedMorphGhosts(true);
    if (typeof renderContentFn === "function") renderContentFn();
    if (box && !prefersReducedMotionActive() && typeof box.animate === "function") {
      box.animate(
        [
          { opacity: 0.72, transform: "scale(0.985)" },
          { opacity: 1, transform: "scale(1)" }
        ],
        { duration: 240, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
      );
    }
    document.body.setAttribute("data-morph-phase", "open");
    return;
  }

  const firstRect =
    firstRectOverride ||
    (resolvedOrigin && resolvedOrigin.getBoundingClientRect
      ? resolvedOrigin.getBoundingClientRect()
      : null);

  const originSurface = resolvedOrigin
    ? getMorphElementSurface(resolvedOrigin, firstRectOverride ? "#FFFFFF" : "#F5EFE6")
    : { bg: "#FFFFFF", radius: "24px" };

  const firstMedia =
    !firstRectOverride && resolvedOrigin ? findVisibleMorphImage(resolvedOrigin, "img") : null;

  const applyDomOpen = () => {
    if (typeof renderContentFn === "function") renderContentFn();
    modalOverlay.classList.add("active");
  };

  if (
    prefersReducedMotionActive() ||
    !firstRect ||
    firstRect.width <= 0 ||
    firstRect.height <= 0 ||
    !box ||
    typeof HTMLElement.prototype.animate !== "function"
  ) {
    cleanupSharedMorphGhosts(true);
    applyDomOpen();
    document.body.setAttribute("data-morph-phase", "open");
    return;
  }

  cleanupSharedMorphGhosts(true);
  const sessionToken = ++activeMorphSessionToken;

  // Sembunyikan modal asli sementara ghost container melesat dari komponen asal ke tengah layar
  box.classList.add("is-morph-flying");
  applyDomOpen();
  void box.offsetWidth;

  const lastRect = box.getBoundingClientRect();
  const targetSurface = getMorphElementSurface(box, "#FFFFFF");
  const lastMedia = findVisibleMorphImage(
    box,
    ".galeri-lightbox-img, .image-fit-contain, img"
  );

  if (!lastRect || lastRect.width <= 0 || lastRect.height <= 0) {
    box.classList.remove("is-morph-flying");
    document.body.setAttribute("data-morph-phase", "open");
    return;
  }

  if (!firstRectOverride && resolvedOrigin) {
    resolvedOrigin.classList.add("is-morph-origin-hidden");
  }
  document.body.setAttribute("data-morph-phase", "opening");

  const ghost = document.createElement("div");
  ghost.id = "wlSharedMorphGhost";
  ghost.className = "wl-shared-morph-ghost";
  ghost.setAttribute("aria-hidden", "true");
  document.body.appendChild(ghost);

  const morphEase = "cubic-bezier(0.22, 1, 0.36, 1)";
  ghost.animate(
    [
      {
        left: `${firstRect.left}px`,
        top: `${firstRect.top}px`,
        width: `${firstRect.width}px`,
        height: `${firstRect.height}px`,
        borderRadius: originSurface.radius,
        backgroundColor: originSurface.bg,
        opacity: 0.98
      },
      {
        left: `${lastRect.left}px`,
        top: `${lastRect.top}px`,
        width: `${lastRect.width}px`,
        height: `${lastRect.height}px`,
        borderRadius: targetSurface.radius,
        backgroundColor: targetSurface.bg,
        opacity: 1
      }
    ],
    {
      duration: 460,
      easing: morphEase,
      fill: "forwards"
    }
  );

  let mediaGhost = null;
  if (firstMedia && lastMedia && firstMedia.src) {
    mediaGhost = document.createElement("img");
    mediaGhost.id = "wlSharedMediaGhost";
    mediaGhost.className = "wl-shared-media-ghost";
    mediaGhost.src = firstMedia.src;
    mediaGhost.alt = "";
    mediaGhost.setAttribute("aria-hidden", "true");
    document.body.appendChild(mediaGhost);

    mediaGhost.animate(
      [
        {
          left: `${firstMedia.rect.left}px`,
          top: `${firstMedia.rect.top}px`,
          width: `${firstMedia.rect.width}px`,
          height: `${firstMedia.rect.height}px`,
          borderRadius: firstMedia.radius,
          opacity: 1
        },
        {
          left: `${lastMedia.rect.left}px`,
          top: `${lastMedia.rect.top}px`,
          width: `${lastMedia.rect.width}px`,
          height: `${lastMedia.rect.height}px`,
          borderRadius: lastMedia.radius,
          opacity: 1
        }
      ],
      {
        duration: 450,
        easing: morphEase,
        fill: "forwards"
      }
    );
  }

  const revealTimer = setTimeout(() => {
    if (sessionToken !== activeMorphSessionToken) return;
    box.classList.remove("is-morph-flying");
    box.style.opacity = "1";
    box.animate(
      [
        { opacity: 0.65, transform: "scale(0.975)" },
        { opacity: 1, transform: "scale(1)" }
      ],
      {
        duration: 180,
        easing: morphEase
      }
    );

    const fadeGhost = (el) => {
      if (!el) return;
      const anim = el.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: 150,
        easing: "ease-out",
        fill: "forwards"
      });
      anim.onfinish = () => el.remove();
    };
    fadeGhost(ghost);
    fadeGhost(mediaGhost);
  }, 270);

  const settleTimer = setTimeout(() => {
    if (sessionToken !== activeMorphSessionToken) return;
    if (ghost.parentNode) ghost.remove();
    if (mediaGhost && mediaGhost.parentNode) mediaGhost.remove();
    box.classList.remove("is-morph-flying");
    box.style.opacity = "1";
    document.body.setAttribute("data-morph-phase", "open");
  }, 450);

  activeMorphTimers.push(revealTimer, settleTimer);
}

function runSharedMorphClose(modalOverlay, modalBox) {
  if (!modalOverlay || !modalOverlay.classList.contains("active")) return;
  const box = modalBox || modalOverlay.querySelector(".modal-box");
  const originEl = activeMorphOrigins.get(modalOverlay.id);

  if (box) {
    box.classList.remove("is-morph-flying");
  }

  if (
    prefersReducedMotionActive() ||
    !originEl ||
    !box ||
    !document.body.contains(originEl) ||
    typeof HTMLElement.prototype.animate !== "function"
  ) {
    cleanupSharedMorphGhosts(true);
    modalOverlay.classList.remove("active");
    if (originEl) originEl.classList.remove("is-morph-origin-hidden");
    document.body.setAttribute("data-morph-phase", "idle");
    return;
  }

  const originRect = originEl.getBoundingClientRect();
  const boxRect = box.getBoundingClientRect();

  // Pastikan kartu asal masih terlihat di layar sebelum animasi menyusut balik
  const isOriginInViewport =
    originRect.bottom > 0 &&
    originRect.top < (window.innerHeight || 900) &&
    originRect.width > 0 &&
    originRect.height > 0;

  if (!isOriginInViewport || !boxRect.width || !boxRect.height) {
    cleanupSharedMorphGhosts(true);
    modalOverlay.classList.remove("active");
    originEl.classList.remove("is-morph-origin-hidden");
    document.body.setAttribute("data-morph-phase", "idle");
    return;
  }

  const boxMedia = findVisibleMorphImage(
    box,
    ".galeri-lightbox-img, .image-fit-contain, img"
  );
  const originMedia = findVisibleMorphImage(originEl, "img");
  const boxSurface = getMorphElementSurface(box, "#FFFFFF");
  const originSurface = getMorphElementSurface(originEl, "#F5EFE6");

  cleanupSharedMorphGhosts(false);
  const sessionToken = ++activeMorphSessionToken;
  document.body.setAttribute("data-morph-phase", "closing");
  originEl.classList.add("is-morph-origin-hidden");
  modalOverlay.classList.remove("active");

  const morphEase = "cubic-bezier(0.22, 1, 0.36, 1)";
  const ghost = document.createElement("div");
  ghost.id = "wlSharedMorphGhost";
  ghost.className = "wl-shared-morph-ghost";
  ghost.setAttribute("aria-hidden", "true");
  document.body.appendChild(ghost);

  ghost.animate(
    [
      {
        left: `${boxRect.left}px`,
        top: `${boxRect.top}px`,
        width: `${boxRect.width}px`,
        height: `${boxRect.height}px`,
        borderRadius: boxSurface.radius,
        backgroundColor: boxSurface.bg,
        opacity: 1
      },
      {
        left: `${originRect.left}px`,
        top: `${originRect.top}px`,
        width: `${originRect.width}px`,
        height: `${originRect.height}px`,
        borderRadius: originSurface.radius,
        backgroundColor: originSurface.bg,
        opacity: 0.92
      }
    ],
    {
      duration: 420,
      easing: morphEase,
      fill: "forwards"
    }
  );

  let mediaGhost = null;
  if (boxMedia && originMedia && originMedia.src) {
    mediaGhost = document.createElement("img");
    mediaGhost.id = "wlSharedMediaGhost";
    mediaGhost.className = "wl-shared-media-ghost";
    mediaGhost.src = originMedia.src;
    mediaGhost.alt = "";
    mediaGhost.setAttribute("aria-hidden", "true");
    document.body.appendChild(mediaGhost);

    mediaGhost.animate(
      [
        {
          left: `${boxMedia.rect.left}px`,
          top: `${boxMedia.rect.top}px`,
          width: `${boxMedia.rect.width}px`,
          height: `${boxMedia.rect.height}px`,
          borderRadius: boxMedia.radius,
          opacity: 1
        },
        {
          left: `${originMedia.rect.left}px`,
          top: `${originMedia.rect.top}px`,
          width: `${originMedia.rect.width}px`,
          height: `${originMedia.rect.height}px`,
          borderRadius: originMedia.radius,
          opacity: 1
        }
      ],
      {
        duration: 410,
        easing: morphEase,
        fill: "forwards"
      }
    );
  }

  const finishTimer = setTimeout(() => {
    if (sessionToken !== activeMorphSessionToken) return;
    if (ghost.parentNode) ghost.remove();
    if (mediaGhost && mediaGhost.parentNode) mediaGhost.remove();
    originEl.classList.remove("is-morph-origin-hidden");
    document.body.setAttribute("data-morph-phase", "idle");
    if (originEl && typeof originEl.focus === "function") {
      try {
        originEl.focus({ preventScroll: true });
      } catch (e) {}
    }
  }, 430);

  activeMorphTimers.push(finishTimer);
}

function openPengumumanModal(id, originEl) {
  const item = currentAllPengumumanList.find((x) => String(x.id) === String(id));
  if (!item) return;

  const modal = document.getElementById("modalPengumumanDetail");
  const modalBox = document.getElementById("modalPengumumanBox");
  const content = document.getElementById("modalPengumumanContent");
  if (!modal || !content) return;

  const resolvedOrigin =
    originEl ||
    document.querySelector(`.pengumuman-card[data-pengumuman-id="${CSS.escape ? CSS.escape(String(id)) : id}"]`);

  const paragraphs = escapeHtml(item.isi)
    .split("\n")
    .filter((p) => p.trim() !== "")
    .map((p) => `<p style="margin-bottom: 0.85rem; line-height: 1.75; color: var(--body-text);">${p}</p>`)
    .join("");

  const modalDriveId = extractDriveId(item.rawPhoto || item.bannerUrl);
  const modalFallbackSvg = item.fallbackSvg || "assets/img/pengumuman-sumpah-pemuda.svg";

  runSharedMorphOpen(resolvedOrigin, modal, modalBox, () => {
    content.innerHTML = `
      <div style="border-radius: 14px; overflow: hidden; margin-bottom: 1.25rem; max-height: 520px; min-height: 260px; background: linear-gradient(180deg, #F8FAFC 0%, #EEF2F6 100%); display: flex; align-items: center; justify-content: center; padding: 1rem;">
        <img src="${escapeHtml(item.bannerUrl)}" alt="${escapeHtml(item.judul)}" class="image-fit-contain" style="max-height: 500px; width: auto; max-width: 100%; object-fit: contain; object-position: center; display: block; border-radius: 8px; box-shadow: 0 10px 25px -4px rgba(11, 31, 58, 0.12);" loading="lazy" referrerpolicy="no-referrer" onerror="handleThumbError(this, '${modalDriveId || ""}', '${modalFallbackSvg}')">
      </div>
      <div class="morph-detail-stagger">
        <div style="display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; margin-bottom: 0.75rem; flex-wrap: wrap;">
          <span class="pengumuman-date" style="font-size: 0.9rem;">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
            ${formatDateId(item.tanggal)}
          </span>
          <span class="pengumuman-category-badge badge-cat-${escapeHtml(item.kategoriClass || "blue")}">
            <span>${item.kategoriIcon || "📢"}</span> ${escapeHtml(item.kategori || "Informasi")}
          </span>
        </div>
        <h2 style="font-size: 1.45rem; font-weight: 800; color: var(--heading); margin-bottom: 1.15rem; line-height: 1.35;">${escapeHtml(item.judul)}</h2>
        <div style="font-size: 0.98rem; line-height: 1.75; color: var(--body-text); margin-bottom: 1.75rem;">
          ${paragraphs}
        </div>
        <div style="display: flex; gap: 0.75rem; justify-content: flex-end; flex-wrap: wrap; border-top: 1px solid var(--border-color); padding-top: 1.25rem;">
          <a href="https://wa.me/?text=${encodeURIComponent(item.judul + "\n\n" + item.isi)}" target="_blank" rel="noopener" class="btn btn-outline-primary btn-sm" style="color: var(--success); border-color: var(--success);">
            💬 Bagikan ke WhatsApp
          </a>
          <button type="button" class="btn btn-primary btn-sm" onclick="closePengumumanModal()">
            Tutup
          </button>
        </div>
      </div>
    `;
  });
}

function closePengumumanModal() {
  const modal = document.getElementById("modalPengumumanDetail");
  const modalBox = document.getElementById("modalPengumumanBox");
  runSharedMorphClose(modal, modalBox);
}

function openAllPengumumanModal() {
  const modal = document.getElementById("modalAllPengumuman");
  const listEl = document.getElementById("modalAllPengumumanList");
  if (!modal || !listEl) return;

  listEl.innerHTML = currentAllPengumumanList
    .map((item) => {
      const driveId = extractDriveId(item.rawPhoto || item.bannerUrl);
      const fallbackSvg = item.fallbackSvg || "assets/img/pengumuman-sumpah-pemuda.svg";
      return `
    <div style="background: var(--bg-page); border: 1px solid var(--border-color); border-radius: 12px; padding: 1.1rem; display: flex; gap: 1rem; align-items: center; transition: var(--transition);">
      <div style="width: 96px; height: 74px; border-radius: 8px; overflow: hidden; flex-shrink: 0; background: linear-gradient(180deg, #F8FAFC 0%, #EEF2F6 100%); display: flex; align-items: center; justify-content: center; padding: 4px;">
        <img src="${escapeHtml(item.bannerUrl)}" alt="${escapeHtml(item.judul)}" class="image-fit-contain" style="max-width: 100%; max-height: 100%; width: auto; height: 100%; object-fit: contain; object-position: center; border-radius: 4px; box-shadow: 0 2px 6px rgba(11, 31, 58, 0.08);" loading="lazy" referrerpolicy="no-referrer" onerror="handleThumbError(this, '${driveId || ""}', '${fallbackSvg}')">
      </div>
      <div style="flex: 1; min-width: 0;">
        <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.25rem;">
          <span style="font-size: 0.78rem; color: var(--muted-text);">📅 ${formatDateId(item.tanggal)}</span>
          <span class="pengumuman-category-badge badge-cat-${escapeHtml(item.kategoriClass || "blue")}" style="padding: 0.15rem 0.5rem; font-size: 0.72rem;">${escapeHtml(item.kategori)}</span>
        </div>
        <h4 style="margin: 0 0 0.25rem 0; font-size: 1rem; font-weight: 700; color: var(--heading); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${escapeHtml(item.judul)}</h4>
        <p style="margin: 0; font-size: 0.85rem; color: var(--body-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${escapeHtml(item.isi)}</p>
      </div>
      <button type="button" class="btn btn-primary btn-sm" style="flex-shrink: 0;" onclick="closeAllPengumumanModal(); openPengumumanModal('${item.id}')">
        Baca
      </button>
    </div>
  `;
    })
    .join("");

  modal.classList.add("active");
}

function closeAllPengumumanModal() {
  const modal = document.getElementById("modalAllPengumuman");
  if (modal) modal.classList.remove("active");
}

window.openPengumumanModal = openPengumumanModal;
window.closePengumumanModal = closePengumumanModal;
window.openAllPengumumanModal = openAllPengumumanModal;
window.closeAllPengumumanModal = closeAllPengumumanModal;

// ------------------------------------------
// Galeri Kegiatan Sekolah & Lightbox
// ------------------------------------------
const DEFAULT_GALERI_ITEMS = [
  {
    id: "gal-1",
    judul: "Suasana Pagi Akademik & Apel Budaya 5S",
    kategori: "Kegiatan Sekolah",
    tanggal: "2026-10-28",
    fotoUrl: "assets/aistudio/image_65df5734.png"
  },
  {
    id: "gal-2",
    judul: "Taman Apotek Hidup (TOGA) & Lingkungan Sekolah Asri",
    kategori: "Karakter & Lingkungan",
    tanggal: "2026-10-26",
    fotoUrl: "assets/img/school-garden.jpg"
  },
  {
    id: "gal-3",
    judul: "Gerakan Literasi Sekolah & Pojok Baca Aktif",
    kategori: "Akademik & Literasi",
    tanggal: "2026-10-25",
    fotoUrl: "assets/img/school-literacy.jpg"
  },
  {
    id: "gal-4",
    judul: "Perkemahan Pramuka & Pembinaan Karakter Sore",
    kategori: "Pramuka & Bakat",
    tanggal: "2026-10-24",
    fotoUrl: "assets/img/school-scouts.jpg"
  },
  {
    id: "gal-5",
    judul: "Eksplorasi Sains, Numerasi & Seni Kreatif Siswa",
    kategori: "Aktivitas Siswa",
    tanggal: "2026-10-22",
    fotoUrl: "assets/img/school-creative.jpg"
  },
  {
    id: "gal-6",
    judul: "Kegiatan Malam Karakter & Kebersamaan Kampus",
    kategori: "Fasilitas Kampus",
    tanggal: "2026-10-20",
    fotoUrl: "assets/aistudio/image_e537deb1.png"
  }
];

let currentGaleriList = [...DEFAULT_GALERI_ITEMS];

const WL_CLEAN_GALERI_FALLBACKS = [
  "assets/aistudio/image_65df5734.png",
  "assets/img/school-garden.jpg",
  "assets/img/school-literacy.jpg",
  "assets/img/school-scouts.jpg",
  "assets/img/school-creative.jpg",
  "assets/aistudio/image_e537deb1.png"
];

function sanitizeGaleriPhoto(url, idx) {
  const clean = String(url || "").trim();
  const isLegacyPlaceholder =
    !clean ||
    /pengumuman-.*\.svg|kampus-arsitektur-viewport\.png|image_1e1dda82\.png|image_d90df87b\.png|image_9a6a7bd5\.png|image_5c453520\.png/i.test(
      clean
    );
  if (isLegacyPlaceholder) {
    return WL_CLEAN_GALERI_FALLBACKS[idx % WL_CLEAN_GALERI_FALLBACKS.length];
  }
  return clean;
}

function renderGaleriCards(container, list) {
  if (!container) return;
  const rawItems = Array.isArray(list) && list.length > 0 ? list : DEFAULT_GALERI_ITEMS;
  currentGaleriList = rawItems.map((item, idx) => {
    const rawUrl = sanitizeGaleriPhoto(item.fotoUrl || item.url || item.gambar, idx);
    return {
      id: item.id ? String(item.id) : `gal-${idx}`,
      judul: item.judul || item.nama || "Dokumentasi Kegiatan SDN Sumberejo 04",
      kategori: item.kategori || "Dokumentasi Sekolah",
      tanggal: item.tanggal || "",
      fotoUrl: formatPhotoUrl(rawUrl),
      rawPhoto: rawUrl
    };
  });

  container.innerHTML = currentGaleriList
    .slice(0, 12)
    .map((item, idx) => {
      const driveId = extractDriveId(item.rawPhoto);
      const safeId = escapeHtml(item.id);
      const vtName = `vt-galeri-${String(item.id).replace(/[^a-zA-Z0-9_-]/g, "")}`;
      const fallbackImg = WL_CLEAN_GALERI_FALLBACKS[idx % WL_CLEAN_GALERI_FALLBACKS.length];
      return `
      <article class="galeri-card is-revealed"
               data-galeri-id="${safeId}"
               style="view-transition-name: ${vtName}; --stagger-index: ${idx};"
               onclick="openGaleriLightbox('${safeId}', this)"
               ontouchstart="this.classList.add('is-touched')"
               ontouchend="setTimeout(()=>this.classList.remove('is-touched'), 420)"
               tabindex="0"
               role="button"
               aria-label="Lihat foto ${escapeHtml(item.judul)}"
               onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openGaleriLightbox('${safeId}', this);}">
        <img src="${escapeHtml(item.fotoUrl)}"
             alt="${escapeHtml(item.judul)}"
             loading="lazy"
             referrerpolicy="no-referrer"
             onerror="handleThumbError(this, '${driveId || ""}', '${fallbackImg}')">
        <span class="galeri-zoom-badge" aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            <line x1="11" y1="8" x2="11" y2="14"></line>
            <line x1="8" y1="11" x2="14" y2="11"></line>
          </svg>
        </span>
        <div class="galeri-overlay">
          <span class="galeri-tag">${escapeHtml(item.kategori)}</span>
          <h3 class="galeri-title">${escapeHtml(item.judul)}</h3>
          ${item.tanggal ? `<span class="galeri-date">📅 ${formatDateId(item.tanggal)}</span>` : ""}
        </div>
      </article>
    `;
    })
    .join("");

  triggerHomyzReveal();
}

let currentGaleriLightboxIndex = 0;

function openGaleriLightbox(id, originEl) {
  const idx = currentGaleriList.findIndex((x) => String(x.id) === String(id));
  if (idx === -1) return;
  currentGaleriLightboxIndex = idx;
  const item = currentGaleriList[idx];
  const modal = document.getElementById("modalGaleriLightbox");
  const modalBox = document.getElementById("modalGaleriBox");
  const content = document.getElementById("modalGaleriLightboxContent");
  if (!modal || !content) return;

  const resolvedOrigin =
    originEl ||
    document.querySelector(`.galeri-card[data-galeri-id="${CSS.escape ? CSS.escape(String(id)) : id}"]`);

  const total = Math.max(1, currentGaleriList.length);
  const driveId = extractDriveId(item.rawPhoto);

  runSharedMorphOpen(resolvedOrigin, modal, modalBox, () => {
    content.innerHTML = `
      <div class="galeri-lightbox-stage" style="position: relative; border-radius: 14px; overflow: hidden; background: transparent; max-height: 70vh; display: flex; align-items: center; justify-content: center; border: none; box-shadow: none;">
        <img src="${escapeHtml(item.fotoUrl)}"
             alt="${escapeHtml(item.judul)}"
             class="galeri-lightbox-img"
             style="width: 100%; max-height: 70vh; object-fit: contain; display: block; border: none; box-shadow: none;"
             referrerpolicy="no-referrer"
             onerror="handleThumbError(this, '${driveId || ""}', 'assets/img/pengumuman-sumpah-pemuda.svg')">
      </div>
      <div class="morph-detail-stagger" style="padding: 1rem 0.25rem 0.25rem; display: flex; align-items: flex-end; justify-content: space-between; gap: 1rem; flex-wrap: wrap;">
        <div>
          <span class="section-tag" style="margin-bottom: 0.4rem;">${escapeHtml(item.kategori)} &middot; ${idx + 1} / ${total}</span>
          <h3 style="margin: 0 0 0.25rem 0; color: var(--heading); font-size: 1.25rem;">${escapeHtml(item.judul)}</h3>
          ${item.tanggal ? `<p style="margin: 0; font-size: 0.85rem; color: var(--muted-text);">📅 ${formatDateId(item.tanggal)}</p>` : ""}
        </div>
        ${
          total > 1
            ? `<div style="display: flex; align-items: center; gap: 0.5rem;">
                 <button type="button" class="btn-pengumuman-arrow" onclick="navigateGaleriLightbox(-1)" aria-label="Foto sebelumnya">←</button>
                 <button type="button" class="btn-pengumuman-arrow" onclick="navigateGaleriLightbox(1)" aria-label="Foto berikutnya">→</button>
               </div>`
            : ""
        }
      </div>
    `;
  });
}

function navigateGaleriLightbox(step) {
  if (!Array.isArray(currentGaleriList) || currentGaleriList.length === 0) return;
  const total = currentGaleriList.length;
  currentGaleriLightboxIndex = (currentGaleriLightboxIndex + step + total) % total;
  const nextItem = currentGaleriList[currentGaleriLightboxIndex];
  if (nextItem) {
    openGaleriLightbox(nextItem.id);
  }
}

function closeGaleriLightbox() {
  const modal = document.getElementById("modalGaleriLightbox");
  const modalBox = document.getElementById("modalGaleriBox");
  runSharedMorphClose(modal, modalBox);
}

window.openGaleriLightbox = openGaleriLightbox;
window.navigateGaleriLightbox = navigateGaleriLightbox;
window.closeGaleriLightbox = closeGaleriLightbox;

function updateKepsekPhotoFromGuru(list) {
  const frame = document.getElementById("sambutanPhotoFrame");
  if (!frame || !Array.isArray(list) || list.length === 0) return;

  const kepsek =
    list.find((g) => String(g.jabatan || "").toLowerCase().includes("kepala")) ||
    list[0];
  if (!kepsek) return;

  const formattedUrl = formatPhotoUrl(kepsek.fotoUrl);
  const driveId = extractDriveId(kepsek.fotoUrl);
  const namaKepsek = kepsek.nama || "Kepala Sekolah SDN Sumberejo 04";

  if (formattedUrl) {
    frame.innerHTML = `
      <img src="${escapeHtml(formattedUrl)}"
           alt="${escapeHtml(namaKepsek)}"
           style="width: 100%; height: 100%; object-fit: cover; border-radius: inherit; display: block;"
           loading="lazy"
           referrerpolicy="no-referrer"
           onerror="this.onerror=null; ${driveId ? `this.src='https://drive.google.com/thumbnail?id=${driveId}&sz=w1000';` : `this.style.display='none';`}">
      <div class="sambutan-badge-pill">${escapeHtml(namaKepsek)}</div>
    `;
  } else {
    frame.innerHTML = `
      <div style="font-size: 5.5rem; line-height: 1; filter: drop-shadow(0 8px 16px rgba(0,0,0,0.35));">👨‍🏫</div>
      <div class="sambutan-badge-pill">${escapeHtml(namaKepsek)}</div>
    `;
  }
}

async function initHomePage() {
  const pContainer = document.getElementById("pengumumanContainer");
  const gContainer = document.getElementById("guruContainer");
  const eContainer = document.getElementById("ekskulContainer");
  const fContainer = document.getElementById("fasilitasContainer");
  const galContainer = document.getElementById("galeriContainer");

  // 1. Render instan (0ms) dari localStorage bila tersedia
  try {
    const cachedP = JSON.parse(localStorage.getItem("sdn_pengumuman_list") || "null");
    if (pContainer) {
      renderPengumumanCards(pContainer, Array.isArray(cachedP) && cachedP.length > 0 ? cachedP : DEFAULT_FEATURED_PENGUMUMAN);
    }
    const cachedG = JSON.parse(localStorage.getItem("sdn_guru_list") || "null");
    if (Array.isArray(cachedG) && cachedG.length > 0) {
      if (gContainer) renderGuruCards(gContainer, cachedG);
      updateKepsekPhotoFromGuru(cachedG);
    }
    const cachedE = JSON.parse(localStorage.getItem("sdn_ekskul_list") || "null");
    if (eContainer && Array.isArray(cachedE) && cachedE.length > 0) {
      renderEkskulCards(eContainer, cachedE);
    }
    const cachedF = JSON.parse(localStorage.getItem("sdn_fasilitas_list") || "null");
    if (fContainer && Array.isArray(cachedF) && cachedF.length > 0) {
      renderFasilitasCards(fContainer, cachedF);
    }
    const cachedGal = JSON.parse(localStorage.getItem("sdn_galeri_list") || "null");
    if (galContainer) {
      renderGaleriCards(galContainer, Array.isArray(cachedGal) && cachedGal.length > 0 ? cachedGal : DEFAULT_GALERI_ITEMS);
    }
  } catch (e) {
    if (pContainer) renderPengumumanCards(pContainer, DEFAULT_FEATURED_PENGUMUMAN);
    if (galContainer) renderGaleriCards(galContainer, DEFAULT_GALERI_ITEMS);
  }

  // 2. Ambil seluruh bundle situs dalam 1 panggilan cepat (<10ms via /api/gas -> Google Apps Script)
  try {
    const bundle = await SchoolAPI.get("getSiteBundle");
    if (bundle) {
      applyRealtimeBundle(bundle);
      return;
    }
  } catch (e) {}

  initGuruPage();
  initProgramPage();
  initFasilitasPage();
}

// ------------------------------------------
// Direktori Guru (Opsi A: Bento Kepala Sekolah + Filter Kategori + Kartu Avatar Bulat Kompak)
// ------------------------------------------
let currentGuruList = [];
let currentGuruFilter = "semua";

function getGuruInitials(nama) {
  if (!nama || typeof nama !== "string") return "G";
  const beforeComma = nama.split(",")[0].trim();
  const cleaned = beforeComma
    .replace(/\b(Drs?|Ir|H|Hj|S\.Pd(\.SD|\.I)?|M\.Pd|S\.Ag|S\.Kom|A\.Ma(\.Pust)?)\b\.?/gi, "")
    .trim();
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length === 0) return nama.trim().charAt(0).toUpperCase() || "G";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0].charAt(0) + words[1].charAt(0)).toUpperCase();
}

function classifyGuruCategory(guru) {
  const rawKat = String((guru && guru.kategori) || "").toLowerCase().trim();
  const rawJabatan = String((guru && guru.jabatan) || "").toLowerCase().trim();
  const combined = `${rawKat} ${rawJabatan}`;

  if (
    combined.includes("kepala sekolah") ||
    combined.includes("plt. kepala") ||
    combined.includes("pimpinan") ||
    rawJabatan === "kepala"
  ) {
    return "pimpinan";
  }

  if (
    rawKat === "tendik" ||
    rawKat === "tenaga kependidikan" ||
    combined.includes("tenaga kependidikan") ||
    combined.includes("operator") ||
    combined.includes("tata usaha") ||
    combined.includes("administrasi") ||
    combined.includes("pustakawan") ||
    combined.includes("perpustakaan") ||
    combined.includes("penjaga") ||
    combined.includes("keamanan") ||
    combined.includes("satpam") ||
    combined.includes("kebersihan") ||
    combined.includes("bendahara") ||
    /\btu\b/.test(combined)
  ) {
    return "tendik";
  }

  if (
    rawKat === "guru_kelas" ||
    rawKat === "guru kelas" ||
    combined.includes("guru kelas") ||
    combined.includes("wali kelas")
  ) {
    return "guru_kelas";
  }

  if (
    rawKat === "guru_mapel" ||
    rawKat === "guru mapel" ||
    combined.includes("pjok") ||
    combined.includes("olahraga") ||
    combined.includes("pai") ||
    combined.includes("agama") ||
    combined.includes("bahasa") ||
    combined.includes("mapel") ||
    combined.includes("mata pelajaran") ||
    combined.includes("seni") ||
    combined.includes("mulok") ||
    combined.includes("tik") ||
    combined.includes("pendamping")
  ) {
    return "guru_mapel";
  }

  return "guru_kelas";
}

function parseGuruRoleDetails(guru) {
  const rawJabatan = String((guru && guru.jabatan) || "Pendidik").trim();
  const category = classifyGuruCategory(guru);

  let categoryLabel = "Wali Kelas";
  if (category === "pimpinan") categoryLabel = "Pimpinan Sekolah";
  else if (category === "guru_mapel") categoryLabel = "Guru Mapel";
  else if (category === "tendik") categoryLabel = "Tendik";

  const parts = rawJabatan.split(/\s*(?:&|\bdan\b|\/|\|)\s*/i).filter(Boolean);
  if (parts.length > 1) {
    return {
      primaryRole: parts[0].trim(),
      extraRole: parts.slice(1).join(" • ").trim(),
      category,
      categoryLabel
    };
  }

  return {
    primaryRole: rawJabatan || "Pendidik",
    extraRole: null,
    category,
    categoryLabel
  };
}

function partitionGuruLeadershipAndStaff(list) {
  if (!Array.isArray(list) || list.length === 0) {
    return { leader: null, staff: [] };
  }
  const visible = list.filter((g) => g && g.tampil !== false);
  const leaderIdx = visible.findIndex((g) => classifyGuruCategory(g) === "pimpinan");
  if (leaderIdx === -1) {
    return { leader: null, staff: visible };
  }
  return {
    leader: visible[leaderIdx],
    staff: visible.filter((_, idx) => idx !== leaderIdx)
  };
}

function buildStaffCardHtml(guru, idx) {
  const formattedUrl = formatPhotoUrl(guru.fotoUrl);
  const driveId = extractDriveId(guru.fotoUrl);
  const roleInfo = parseGuruRoleDetails(guru);
  const safeNameAttr = escapeHtml(guru.nama).replace(/'/g, "\\'");
  const guruId = guru.id ? String(guru.id) : `guru-${idx || 0}`;
  const safeGuruId = escapeHtml(guruId);
  const vtName = `vt-guru-${guruId.replace(/[^a-zA-Z0-9_-]/g, "")}`;

  const avatarHtml = formattedUrl
    ? `<div class="guru-avatar-circle guru-avatar-has-photo">
         <img src="${escapeHtml(formattedUrl)}"
              alt="${escapeHtml(guru.nama)}"
              class="guru-photo-circle"
              loading="lazy"
              referrerpolicy="no-referrer"
              onerror="this.onerror=null; ${
                driveId
                  ? `this.src='https://lh3.googleusercontent.com/d/${driveId}'; this.onerror=function(){this.parentElement.outerHTML=getDefaultAvatarHtml('${safeNameAttr}','${roleInfo.category}');};`
                  : `this.parentElement.outerHTML=getDefaultAvatarHtml('${safeNameAttr}','${roleInfo.category}');`
              }">
       </div>`
    : getDefaultAvatarHtml(guru.nama, roleInfo.category);

  return `
    <article class="card guru-card guru-card-compact guru-cat-${escapeHtml(roleInfo.category)}"
             data-guru-category="${escapeHtml(roleInfo.category)}"
             data-guru-id="${safeGuruId}"
             style="view-transition-name: ${vtName}; --stagger-index: ${idx || 0};"
             tabindex="0"
             role="button"
             aria-label="Lihat profil ${escapeHtml(guru.nama)}"
             onclick="openGuruDetailModal('${safeGuruId}', this)"
             onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openGuruDetailModal('${safeGuruId}', this);}">
      <div class="guru-card-banner">
        <span class="guru-card-cat-tag">${escapeHtml(roleInfo.categoryLabel)}</span>
      </div>
      <div class="guru-avatar-stage">
        ${avatarHtml}
      </div>
      <div class="guru-card-body">
        <h3 class="guru-name">${escapeHtml(guru.nama)}</h3>
        <div class="guru-badges-stack">
          <span class="guru-role-badge">${escapeHtml(roleInfo.primaryRole)}</span>
          ${
            roleInfo.extraRole
              ? `<span class="guru-extra-role-badge" title="Tugas Tambahan">${escapeHtml(roleInfo.extraRole)}</span>`
              : `<span class="guru-extra-role-placeholder" aria-hidden="true">Pendidik Aktif SDN 04</span>`
          }
        </div>
      </div>
    </article>
  `;
}

function openGuruDetailModal(guruId, originEl) {
  const modal = document.getElementById("modalGuruDetail");
  const modalBox = document.getElementById("modalGuruBox");
  const content = document.getElementById("modalGuruDetailContent");
  if (!modal || !content) return;

  const list = Array.isArray(currentGuruList) ? currentGuruList : [];
  let guru = list.find((g, idx) => String(g.id || `guru-${idx}`) === String(guruId) || String(g.nama) === String(guruId));
  if (!guru && originEl) {
    const nameEl = originEl.querySelector(".guru-name, .guru-leader-name");
    const roleEl = originEl.querySelector(".guru-role-badge, .guru-leader-role-pill");
    const imgEl = originEl.querySelector("img");
    guru = {
      id: guruId,
      nama: nameEl ? nameEl.textContent.trim() : "Pendidik SDN Sumberejo 04",
      jabatan: roleEl ? roleEl.textContent.trim() : "Pendidik",
      fotoUrl: imgEl ? imgEl.getAttribute("src") : ""
    };
  }
  if (!guru) return;

  const roleInfo = parseGuruRoleDetails(guru);
  const formattedUrl = formatPhotoUrl(guru.fotoUrl);
  const initials = getGuruInitials(guru.nama);

  const visualHtml = formattedUrl
    ? `<div style="width: 112px; height: 112px; border-radius: 50%; overflow: hidden; margin: 0 auto 1rem; border: 4px solid #DCFCE7; box-shadow: 0 12px 28px -8px rgba(11, 31, 58, 0.25);">
         <img src="${escapeHtml(formattedUrl)}" alt="${escapeHtml(guru.nama)}" style="width: 100%; height: 100%; object-fit: cover; display: block;" referrerpolicy="no-referrer">
       </div>`
    : `<div style="width: 104px; height: 104px; border-radius: 50%; margin: 0 auto 1rem; display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, #14532D 0%, #15803D 100%); color: #FFFFFF; font-family: var(--font-display); font-size: 2.1rem; font-weight: 800; border: 4px solid #DCFCE7; box-shadow: 0 12px 28px -8px rgba(21, 128, 61, 0.35);">
         ${escapeHtml(initials)}
       </div>`;

  runSharedMorphOpen(originEl, modal, modalBox, () => {
    content.innerHTML = `
      <div style="text-align: center; padding: 0.5rem 0 0.25rem;">
        ${visualHtml}
        <div class="morph-detail-stagger">
          <span class="pengumuman-category-badge badge-cat-green" style="margin-bottom: 0.6rem;">
            🎓 ${escapeHtml(roleInfo.categoryLabel)}
          </span>
          <h3 style="font-family: var(--font-display); font-size: 1.4rem; font-weight: 800; color: var(--heading); margin: 0 0 0.35rem;">
            ${escapeHtml(guru.nama)}
          </h3>
          <p style="font-weight: 700; color: #15803D; font-size: 0.96rem; margin: 0 0 1rem;">
            ${escapeHtml(roleInfo.primaryRole)}${roleInfo.extraRole ? ` &middot; ${escapeHtml(roleInfo.extraRole)}` : ""}
          </p>
          <div style="background: var(--bg-page); border: 1px solid var(--border-color); border-radius: 14px; padding: 1rem 1.15rem; text-align: left; font-size: 0.9rem; margin-bottom: 1.25rem;">
            <div style="display: flex; justify-content: space-between; padding: 0.35rem 0; border-bottom: 1px dashed var(--border-color);">
              <span style="color: var(--muted-text);">Satuan Pendidikan</span>
              <strong style="color: var(--heading);">SDN Sumberejo 04 Ambulu</strong>
            </div>
            <div style="display: flex; justify-content: space-between; padding: 0.35rem 0; border-bottom: 1px dashed var(--border-color);">
              <span style="color: var(--muted-text);">Bidang Tugas</span>
              <strong style="color: var(--heading);">${escapeHtml(roleInfo.primaryRole)}</strong>
            </div>
            <div style="display: flex; justify-content: space-between; padding: 0.35rem 0;">
              <span style="color: var(--muted-text);">Status Keaktifan</span>
              <strong style="color: #15803D;">Aktif Mengajar</strong>
            </div>
          </div>
          <button type="button" class="btn-gridora-pill" onclick="closeGuruDetailModal()" style="width: 100%; justify-content: center; cursor: pointer;">
            Tutup Profil Pendidik
          </button>
        </div>
      </div>
    `;
  });
}

function closeGuruDetailModal() {
  const modal = document.getElementById("modalGuruDetail");
  const modalBox = document.getElementById("modalGuruBox");
  runSharedMorphClose(modal, modalBox);
}

window.openGuruDetailModal = openGuruDetailModal;
window.closeGuruDetailModal = closeGuruDetailModal;

function syncGuruFilterGlider() {
  const tabsWrap = document.querySelector(".guru-filter-tabs");
  if (!tabsWrap) return;
  let glider = tabsWrap.querySelector(".guru-filter-glider");
  if (!glider) {
    glider = document.createElement("span");
    glider.className = "guru-filter-glider";
    glider.id = "guruFilterGlider";
    glider.setAttribute("aria-hidden", "true");
    tabsWrap.prepend(glider);
  }
  tabsWrap.classList.add("has-glider");
  const activeBtn = tabsWrap.querySelector(".guru-filter-tab.active");
  if (!activeBtn) {
    glider.style.opacity = "0";
    return;
  }
  glider.style.left = `${activeBtn.offsetLeft}px`;
  glider.style.top = `${activeBtn.offsetTop}px`;
  glider.style.width = `${activeBtn.offsetWidth}px`;
  glider.style.height = `${activeBtn.offsetHeight}px`;
  glider.style.opacity = "1";
}

function renderGuruStaffGridOnly() {
  const gridEl = document.getElementById("guruStaffGrid");
  if (!gridEl) return;

  const { staff } = partitionGuruLeadershipAndStaff(currentGuruList);
  const filtered =
    !currentGuruFilter || currentGuruFilter === "semua"
      ? staff
      : staff.filter((g) => classifyGuruCategory(g) === currentGuruFilter);

  const filterLabels = {
    semua: "Semua Pendidik",
    guru_kelas: "Guru Kelas",
    guru_mapel: "Guru Mapel",
    tendik: "Tenaga Kependidikan"
  };

  if (filtered.length === 0) {
    const activeLabel = filterLabels[currentGuruFilter] || "Kategori Ini";
    gridEl.innerHTML = `
      <div class="guru-empty-category" style="grid-column: 1 / -1;">
        <div class="guru-empty-icon">🗂️</div>
        <h4 class="guru-empty-title">Belum Ada Data ${escapeHtml(activeLabel)}</h4>
        <p class="guru-empty-desc">Saat ini belum ada personel yang terdaftar pada kategori <strong>${escapeHtml(activeLabel)}</strong> di database CMS.</p>
        <button type="button" class="btn btn-outline-primary btn-sm" onclick="setGuruCategoryFilter('semua')">
          Tampilkan Semua Pendidik
        </button>
      </div>
    `;
    return;
  }

  gridEl.innerHTML = filtered.map((g, i) => buildStaffCardHtml(g, i)).join("");
}

function setGuruCategoryFilter(categoryKey) {
  const nextFilter = categoryKey || "semua";
  const gridEl = document.getElementById("guruStaffGrid");
  const firstRects = new Map();

  if (gridEl && !prefersReducedMotionActive()) {
    gridEl.querySelectorAll(".guru-card[data-guru-id]").forEach((card) => {
      const id = card.getAttribute("data-guru-id");
      if (id) firstRects.set(id, card.getBoundingClientRect());
    });
  }

  currentGuruFilter = nextFilter;
  const filterButtons = document.querySelectorAll(".guru-filter-tab");
  filterButtons.forEach((btn) => {
    const isMatch = btn.getAttribute("data-guru-filter") === currentGuruFilter;
    btn.classList.toggle("active", isMatch);
    btn.setAttribute("aria-pressed", isMatch ? "true" : "false");
  });
  syncGuruFilterGlider();
  renderGuruStaffGridOnly();

  if (gridEl && !prefersReducedMotionActive() && typeof HTMLElement.prototype.animate === "function") {
    void gridEl.offsetWidth;
    const newCards = Array.from(gridEl.querySelectorAll(".guru-card[data-guru-id]"));
    newCards.forEach((card, idx) => {
      const id = card.getAttribute("data-guru-id");
      const first = id ? firstRects.get(id) : null;
      const last = card.getBoundingClientRect();
      if (first && last.width > 0 && last.height > 0) {
        const dx = first.left - last.left;
        const dy = first.top - last.top;
        const sx = first.width / last.width;
        const sy = first.height / last.height;
        card.animate(
          [
            { transform: `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})` },
            { transform: "translate3d(0, 0, 0) scale(1, 1)" }
          ],
          {
            duration: 480,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)"
          }
        );
      } else {
        card.animate(
          [
            { opacity: 0, transform: "translate3d(0, 18px, 0) scale(0.92)" },
            { opacity: 1, transform: "translate3d(0, 0, 0) scale(1)" }
          ],
          {
            duration: 400,
            delay: Math.min(idx * 35, 180),
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
            fill: "both"
          }
        );
      }
    });
  }
}
window.setGuruCategoryFilter = setGuruCategoryFilter;

function renderGuruCards(container, list) {
  if (!list || list.length === 0) {
    container.innerHTML = `<div style="text-align: center; color: var(--muted-text); padding: 3rem;">Belum ada data guru.</div>`;
    return;
  }

  currentGuruList = Array.isArray(list) ? list : [];
  const { leader, staff } = partitionGuruLeadershipAndStaff(currentGuruList);

  const counts = {
    semua: staff.length,
    guru_kelas: staff.filter((g) => classifyGuruCategory(g) === "guru_kelas").length,
    guru_mapel: staff.filter((g) => classifyGuruCategory(g) === "guru_mapel").length,
    tendik: staff.filter((g) => classifyGuruCategory(g) === "tendik").length
  };

  if (!["semua", "guru_kelas", "guru_mapel", "tendik"].includes(currentGuruFilter)) {
    currentGuruFilter = "semua";
  }

  let leaderHtml = "";
  if (leader) {
    const leaderUrl = formatPhotoUrl(leader.fotoUrl);
    const leaderDriveId = extractDriveId(leader.fotoUrl);
    const leaderInitials = getGuruInitials(leader.nama);
    const totalPersonel = (leader ? 1 : 0) + staff.length;
    const leaderId = leader.id ? String(leader.id) : "kepala-sekolah";

    const leaderPhotoContent = leaderUrl
      ? `<img src="${escapeHtml(leaderUrl)}"
              alt="${escapeHtml(leader.nama)}"
              class="guru-leader-photo"
              loading="lazy"
              referrerpolicy="no-referrer"
              onerror="this.onerror=null; ${
                leaderDriveId
                  ? `this.src='https://lh3.googleusercontent.com/d/${leaderDriveId}'; this.onerror=function(){this.parentElement.innerHTML='<div class=\\'guru-leader-fallback\\'><span>${escapeHtml(leaderInitials)}</span></div>';};`
                  : `this.parentElement.innerHTML='<div class=\\'guru-leader-fallback\\'><span>${escapeHtml(leaderInitials)}</span></div>';`
              }">`
      : `<div class="guru-leader-fallback"><span>${escapeHtml(leaderInitials)}</span></div>`;

    leaderHtml = `
      <div class="guru-bento-leader"
           data-testid="guru-bento-leader"
           data-guru-id="${escapeHtml(leaderId)}"
           tabindex="0"
           role="button"
           aria-label="Lihat profil Kepala Sekolah ${escapeHtml(leader.nama)}"
           onclick="openGuruDetailModal('${escapeHtml(leaderId)}', this)"
           onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openGuruDetailModal('${escapeHtml(leaderId)}', this);}">
        <div class="guru-leader-photo-col">
          <div class="guru-leader-photo-frame">
            ${leaderPhotoContent}
            <span class="guru-leader-verified" title="Kepala Sekolah Definitif">★</span>
          </div>
        </div>
        <div class="guru-leader-info-col">
          <div class="guru-leader-top-meta">
            <span class="guru-leader-kicker">PIMPINAN SATUAN PENDIDIKAN</span>
            <span class="guru-leader-role-pill">${escapeHtml(leader.jabatan || "Kepala Sekolah")}</span>
          </div>
          <h3 class="guru-leader-name">${escapeHtml(leader.nama)}</h3>
          <p class="guru-leader-quote">
            &ldquo;Menggerakkan sinergi pendidik yang mengajar dengan hati, menumbuhkan adab mulia, serta memastikan setiap anak di SDN Sumberejo 04 mendapatkan ruang tumbuh terbaik.&rdquo;
          </p>
          <div class="guru-leader-chips">
            <span class="guru-leader-chip">🏫 SDN Sumberejo 04 Ambulu</span>
            <span class="guru-leader-chip">🎓 Standar Akreditasi A</span>
            <span class="guru-leader-chip">👥 ${totalPersonel} Pendidik &amp; Tendik Aktif</span>
          </div>
        </div>
      </div>
    `;
  }

  const filterBarHtml = `
    <div class="guru-filter-bar" role="region" aria-label="Filter Kategori Pendidik">
      <div class="guru-filter-info">
        <span class="guru-filter-title">Direktori Dewan Guru &amp; Staf</span>
        <span class="guru-filter-subtitle">Pilih kategori untuk memfilter daftar pendidik</span>
      </div>
      <div class="guru-filter-tabs has-glider" role="group" aria-label="Kategori Guru">
        <span class="guru-filter-glider" id="guruFilterGlider" aria-hidden="true"></span>
        <button type="button" class="guru-filter-tab ${currentGuruFilter === "semua" ? "active" : ""}" data-guru-filter="semua" aria-pressed="${currentGuruFilter === "semua" ? "true" : "false"}" onclick="setGuruCategoryFilter('semua')">
          <span>Semua</span>
          <span class="guru-filter-count">${counts.semua}</span>
        </button>
        <button type="button" class="guru-filter-tab ${currentGuruFilter === "guru_kelas" ? "active" : ""}" data-guru-filter="guru_kelas" aria-pressed="${currentGuruFilter === "guru_kelas" ? "true" : "false"}" onclick="setGuruCategoryFilter('guru_kelas')">
          <span>Guru Kelas</span>
          <span class="guru-filter-count">${counts.guru_kelas}</span>
        </button>
        <button type="button" class="guru-filter-tab ${currentGuruFilter === "guru_mapel" ? "active" : ""}" data-guru-filter="guru_mapel" aria-pressed="${currentGuruFilter === "guru_mapel" ? "true" : "false"}" onclick="setGuruCategoryFilter('guru_mapel')">
          <span>Guru Mapel</span>
          <span class="guru-filter-count">${counts.guru_mapel}</span>
        </button>
        <button type="button" class="guru-filter-tab ${currentGuruFilter === "tendik" ? "active" : ""}" data-guru-filter="tendik" aria-pressed="${currentGuruFilter === "tendik" ? "true" : "false"}" onclick="setGuruCategoryFilter('tendik')">
          <span>Tenaga Kependidikan</span>
          <span class="guru-filter-count">${counts.tendik}</span>
        </button>
      </div>
    </div>
  `;

  container.innerHTML = `
    ${leaderHtml}
    ${filterBarHtml}
    <div class="guru-cards-grid" id="guruStaffGrid"></div>
  `;

  renderGuruStaffGridOnly();
  requestAnimationFrame(syncGuruFilterGlider);
  if (!window.__guruGliderResizeBound) {
    window.__guruGliderResizeBound = true;
    window.addEventListener("resize", syncGuruFilterGlider, { passive: true });
  }
  triggerHomyzReveal();
}

async function initGuruPage() {
  const container = document.getElementById("guruContainer");
  if (!container) return;

  try {
    const cached = localStorage.getItem("sdn_guru_list");
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed) && parsed.length > 0) {
        renderGuruCards(container, parsed);
        updateKepsekPhotoFromGuru(parsed);
      }
    }
  } catch (e) {}

  try {
    const list = await SchoolAPI.get("getGuru");
    if (list && Array.isArray(list)) {
      safeLocalStorageSet("sdn_guru_list", list);
      renderGuruCards(container, list);
      updateKepsekPhotoFromGuru(list);
    }
  } catch (e) {}
}

// ------------------------------------------
// Program & Ekstrakurikuler (program.html)
// ------------------------------------------
function renderEkskulCards(container, list) {
  if (!list || list.length === 0) {
    container.innerHTML = `<div style="grid-column: 1/-1; text-align: center; color: var(--muted-text); padding: 3rem;">Belum ada program ekstrakurikuler.</div>`;
    return;
  }
  container.innerHTML = list
    .map(
      (item) => `
    <div class="card">
      ${item.fotoUrl ? `<img src="${formatPhotoUrl(item.fotoUrl)}" alt="${escapeHtml(item.nama)}" class="card-img image-fit-contain" referrerpolicy="no-referrer">` : ""}
      <div class="card-body">
        <h3 class="card-title" style="color: var(--primary);">${escapeHtml(item.nama)}</h3>
        <p>${escapeHtml(item.deskripsi)}</p>
        <div class="card-footer" style="font-size: 0.86rem; color: var(--muted-text);">
          <div><strong>Pembina:</strong> ${escapeHtml(item.pembina || "-")}</div>
          <div><strong>Jadwal:</strong> ${escapeHtml(item.jadwal || "-")}</div>
        </div>
      </div>
    </div>
  `
    )
    .join("");
  triggerHomyzReveal();
}

async function initProgramPage() {
  const container = document.getElementById("ekskulContainer");
  if (!container) return;

  try {
    const cached = localStorage.getItem("sdn_ekskul_list");
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed) && parsed.length > 0) renderEkskulCards(container, parsed);
    }
  } catch (e) {}

  try {
    const list = await SchoolAPI.get("getEkskul");
    if (list && Array.isArray(list)) {
      safeLocalStorageSet("sdn_ekskul_list", list);
      renderEkskulCards(container, list);
    }
  } catch (e) {}
}

// ------------------------------------------
// Fasilitas (fasilitas.html)
// ------------------------------------------
const WL_FACILITY_FALLBACK_PHOTOS = [
  "assets/img/kampus-arsitektur-viewport.png",
  "assets/img/school-literacy.jpg",
  "assets/img/school-scouts.jpg",
  "assets/img/school-creative.jpg",
  "assets/img/school-garden.jpg"
];

function getFacilityFallbackPhoto(nama, idx) {
  const lower = String(nama || "").toLowerCase();
  if (lower.includes("kelas") || lower.includes("gedung") || lower.includes("ruang belajar")) {
    return "assets/img/kampus-arsitektur-viewport.png";
  }
  if (lower.includes("perpustakaan") || lower.includes("buku") || lower.includes("baca") || lower.includes("lab")) {
    return "assets/img/school-literacy.jpg";
  }
  if (lower.includes("lapangan") || lower.includes("olahraga") || lower.includes("upacara") || lower.includes("pramuka")) {
    return "assets/img/school-scouts.jpg";
  }
  if (lower.includes("uks") || lower.includes("kesehatan") || lower.includes("seni") || lower.includes("komputer")) {
    return "assets/img/school-creative.jpg";
  }
  if (lower.includes("taman") || lower.includes("toga") || lower.includes("musholla") || lower.includes("ibadah") || lower.includes("kantin")) {
    return "assets/img/school-garden.jpg";
  }
  return WL_FACILITY_FALLBACK_PHOTOS[idx % WL_FACILITY_FALLBACK_PHOTOS.length];
}

function renderFasilitasCards(container, list) {
  if (!list || list.length === 0) {
    container.innerHTML = `<div style="grid-column: 1/-1; text-align: center; color: var(--muted-text); padding: 3rem;">Belum ada data fasilitas.</div>`;
    return;
  }
  container.innerHTML = list
    .map((fasilitas, idx) => {
      const fallbackUrl = getFacilityFallbackPhoto(fasilitas.nama, idx);
      const rawUrl = fasilitas.fotoUrl ? formatPhotoUrl(fasilitas.fotoUrl) : fallbackUrl;
      const photoHtml = `
        <div class="fasilitas-media-frame">
          <img src="${escapeHtml(rawUrl)}"
               alt="${escapeHtml(fasilitas.nama)}"
               class="card-img"
               loading="lazy"
               referrerpolicy="no-referrer"
               onerror="this.onerror=null;this.src='${fallbackUrl}';">
        </div>
      `;

      return `
      <div class="card">
        ${photoHtml}
        <div class="card-body">
          <h3 class="card-title">${escapeHtml(fasilitas.nama)}</h3>
          <p>${escapeHtml(fasilitas.deskripsi)}</p>
        </div>
      </div>
    `;
    })
    .join("");
  triggerHomyzReveal();
}

async function initFasilitasPage() {
  const container = document.getElementById("fasilitasContainer");
  if (!container) return;

  try {
    const cached = localStorage.getItem("sdn_fasilitas_list");
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed) && parsed.length > 0) renderFasilitasCards(container, parsed);
    }
  } catch (e) {}

  try {
    const list = await SchoolAPI.get("getFasilitas");
    if (list && Array.isArray(list)) {
      safeLocalStorageSet("sdn_fasilitas_list", list);
      renderFasilitasCards(container, list);
    }
  } catch (e) {}
}

// ------------------------------------------
// SPMB Info (spmb.html)
// ------------------------------------------
async function initSpmbPage() {
  const btnDaftar = document.getElementById("btnKePendaftaran");
  const spmbAlert = document.getElementById("spmbStatusAlert");

  try {
    const config = await SchoolAPI.get("getSiteConfig");
    if (!config) return;

    if (config.spmbStatus === "buka") {
      if (spmbAlert) {
        spmbAlert.className = "alert alert-success";
        spmbAlert.innerHTML = `<strong>Pendaftaran Terbuka!</strong> Segera daftarkan putra/putri Anda. Periode berlangsung dari ${formatDateId(config.spmbMulai)} hingga ${formatDateId(config.spmbSelesai)}.`;
      }
      if (btnDaftar) {
        btnDaftar.classList.remove("btn-outline");
        btnDaftar.classList.add("btn-secondary");
      }
    } else {
      if (spmbAlert) {
        spmbAlert.className = "alert alert-warning";
        spmbAlert.innerHTML = `<strong>Pendaftaran Saat Ini Ditutup.</strong> ${config.spmbJadwalBerikutnya || "Informasi jadwal gelombang berikutnya akan diumumkan di sini."}`;
      }
      if (btnDaftar) {
        btnDaftar.removeAttribute("href");
        btnDaftar.style.opacity = "0.5";
        btnDaftar.style.cursor = "not-allowed";
        btnDaftar.textContent = "Pendaftaran Ditutup";
      }
    }
  } catch (e) {}
}

// ------------------------------------------
// Formulir Pendaftaran (daftar.html)
// ------------------------------------------
function initDaftarPage() {
  const form = document.getElementById("spmbForm");
  const alertContainer = document.getElementById("formAlertContainer");
  const submitBtn = document.getElementById("btnSubmitDaftar");
  const modal = document.getElementById("successModal");

  checkPeriodOnDaftar(form, submitBtn, alertContainer);

  setupFileInput("inputKk", "statusKk");
  setupFileInput("inputAkta", "statusAkta");

  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    hideFormAlert(alertContainer);

    const isValid = validateFormInputs(form);
    if (!isValid) {
      showFormAlert(alertContainer, "danger", "Harap periksa kembali isian formulir yang ditandai merah.");
      return;
    }

    const fileKk = document.getElementById("inputKk").files[0];
    const fileAkta = document.getElementById("inputAkta").files[0];

    if (!fileKk || !fileAkta) {
      showFormAlert(alertContainer, "danger", "Berkas Kartu Keluarga dan Akta Kelahiran wajib diunggah.");
      return;
    }

    submitBtn.disabled = true;
    const originalBtnText = submitBtn.innerHTML;
    submitBtn.innerHTML = `<span class="spinner"></span> Sedang memproses dan mengunggah berkas...`;

    try {
      const [base64Kk, base64Akta] = await Promise.all([
        readFileAsBase64(fileKk),
        readFileAsBase64(fileAkta)
      ]);

      const payload = {
        action: "submitPendaftaran",
        honeypot: form.honeypot ? form.honeypot.value : "",
        data: {
          namaMurid: form.namaMurid.value.trim(),
          nik: form.nik.value.trim(),
          tempatLahir: form.tempatLahir.value.trim(),
          tanggalLahir: form.tanggalLahir.value.trim(),
          jenisKelamin: form.jenisKelamin.value,
          namaOrtu: form.namaOrtu.value.trim(),
          nikOrtu: form.nikOrtu.value.trim(),
          hp: form.hp.value.trim(),
          email: form.email.value.trim(),
          alamat: form.alamat.value.trim(),
          asalTk: form.asalTk ? form.asalTk.value.trim() : "",
          setujuData: form.setujuData.checked
        },
        berkas: [
          {
            field: "kk",
            nama: fileKk.name,
            mime: fileKk.type || "application/pdf",
            base64: base64Kk
          },
          {
            field: "akta",
            nama: fileAkta.name,
            mime: fileAkta.type || "application/pdf",
            base64: base64Akta
          }
        ]
      };

      const result = await SchoolAPI.post(payload);

      showSuccessModal(modal, result.nomorPendaftaran, payload.data);
      form.reset();
      document.getElementById("statusKk").textContent = "";
      document.getElementById("statusAkta").textContent = "";
    } catch (err) {
      showFormAlert(alertContainer, "danger", err.message || "Gagal mengirim formulir pendaftaran. Silakan coba kembali atau hubungi sekolah.");
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalBtnText;
    }
  });
}

async function checkPeriodOnDaftar(form, submitBtn, alertContainer) {
  try {
    const config = await SchoolAPI.get("getSiteConfig");
    if (config && config.spmbStatus !== "buka") {
      showFormAlert(alertContainer, "warning", `Pendaftaran SPMB saat ini sedang ditutup. ${config.spmbJadwalBerikutnya || ""}`);
      if (form) {
        const inputs = form.querySelectorAll("input, select, textarea, button");
        inputs.forEach((el) => (el.disabled = true));
      }
    }
  } catch (e) {}
}

function setupFileInput(inputId, statusId) {
  const input = document.getElementById(inputId);
  const status = document.getElementById(statusId);
  if (!input || !status) return;

  input.addEventListener("change", () => {
    if (input.files && input.files[0]) {
      const file = input.files[0];
      const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
      if (file.size > 2 * 1024 * 1024) {
        status.style.color = "var(--danger)";
        status.textContent = `❌ Ukuran berkas terlalu besar (${sizeMb} MB). Maksimal 2 MB.`;
        input.value = "";
      } else {
        status.style.color = "var(--success)";
        status.textContent = `✓ ${file.name} (${sizeMb} MB) siap diunggah`;
      }
    } else {
      status.textContent = "";
    }
  });
}

function validateFormInputs(form) {
  let isValid = true;

  const markField = (input, valid, msg) => {
    const feedback = input.parentElement.querySelector(".invalid-feedback");
    if (!valid) {
      input.classList.add("is-invalid");
      if (feedback) feedback.textContent = msg;
      isValid = false;
    } else {
      input.classList.remove("is-invalid");
    }
  };

  const namaMurid = form.namaMurid;
  markField(namaMurid, namaMurid.value.trim().length > 0 && namaMurid.value.length <= 100, "Nama lengkap calon murid wajib diisi (maks 100 karakter).");

  const nik = form.nik;
  markField(nik, /^\d{16}$/.test(nik.value.trim()), "NIK murid harus tepat 16 digit angka.");

  const tempatLahir = form.tempatLahir;
  markField(tempatLahir, tempatLahir.value.trim().length > 0, "Tempat lahir wajib diisi.");

  const tanggalLahir = form.tanggalLahir;
  const isDateValid = /^\d{4}-\d{2}-\d{2}$/.test(tanggalLahir.value.trim()) && new Date(tanggalLahir.value) <= new Date();
  markField(tanggalLahir, isDateValid, "Pilih tanggal lahir yang valid (tidak melebihi hari ini).");

  const jenisKelamin = form.jenisKelamin;
  markField(jenisKelamin, jenisKelamin.value !== "", "Pilih jenis kelamin.");

  const namaOrtu = form.namaOrtu;
  markField(namaOrtu, namaOrtu.value.trim().length > 0, "Nama orang tua/wali wajib diisi.");

  const nikOrtu = form.nikOrtu;
  markField(nikOrtu, /^\d{16}$/.test(nikOrtu.value.trim()), "NIK orang tua/wali harus tepat 16 digit angka.");

  const hp = form.hp;
  markField(hp, /^(08|62)\d{8,12}$/.test(hp.value.trim()), "Nomor HP/WA harus diawali 08 atau 62 (10-14 digit).");

  const email = form.email;
  if (email.value.trim() !== "") {
    markField(email, /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim()), "Format email tidak valid.");
  } else {
    markField(email, true);
  }

  const alamat = form.alamat;
  markField(alamat, alamat.value.trim().length > 0 && alamat.value.length <= 250, "Alamat domisili wajib diisi (maks 250 karakter).");

  const setuju = form.setujuData;
  if (!setuju.checked) {
    setuju.classList.add("is-invalid");
    isValid = false;
  } else {
    setuju.classList.remove("is-invalid");
  }

  return isValid;
}

function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const base64String = reader.result.split(",")[1];
      resolve(base64String);
    };
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
}

function showSuccessModal(modal, nomorPendaftaran, data) {
  if (!modal) return;
  const regNumberEl = document.getElementById("modalNomorPendaftaran");
  const detailEl = document.getElementById("modalDataRingkas");
  const registerModal = document.getElementById("modalSpmbRegister");
  const registerBox = document.getElementById("modalSpmbBox");
  const successBox = document.getElementById("modalSuccessBox");

  if (regNumberEl) regNumberEl.textContent = nomorPendaftaran;
  if (detailEl) {
    detailEl.innerHTML = `
      <table style="width: 100%; text-align: left; font-size: 0.9rem; margin-top: 1rem; border-collapse: collapse;">
        <tr><td style="padding: 4px 0; color: var(--muted-text);">Nama Calon Murid:</td><td><strong>${escapeHtml(data.namaMurid)}</strong></td></tr>
        <tr><td style="padding: 4px 0; color: var(--muted-text);">NIK Murid:</td><td>${escapeHtml(data.nik)}</td></tr>
        <tr><td style="padding: 4px 0; color: var(--muted-text);">Orang Tua / Wali:</td><td>${escapeHtml(data.namaOrtu)}</td></tr>
        <tr><td style="padding: 4px 0; color: var(--muted-text);">No. WhatsApp:</td><td>${escapeHtml(data.hp)}</td></tr>
      </table>
    `;
  }

  // Simpan origin tombol CTA dari modal form agar saat panel sukses ditutup, menyusut kembali ke tombol CTA
  const ctaOrigin = registerModal ? activeMorphOrigins.get(registerModal.id) : null;
  if (ctaOrigin && modal.id) {
    activeMorphOrigins.set(modal.id, ctaOrigin);
  }

  // Tangkap posisi kotak modal SPMB SEBELUM disembunyikan untuk morph Form -> Sukses
  const isRegisterOpen = Boolean(registerBox && registerModal && registerModal.classList.contains("active"));
  const spmbBoxRect = isRegisterOpen ? registerBox.getBoundingClientRect() : null;
  if (registerModal) registerModal.classList.remove("active");

  runSharedMorphOpen(
    ctaOrigin || registerBox,
    modal,
    successBox,
    null,
    spmbBoxRect && spmbBoxRect.width > 0 ? { firstRectOverride: spmbBoxRect } : {}
  );

  const btnCopy = document.getElementById("btnSalinNomor");
  if (btnCopy) {
    btnCopy.onclick = () => {
      navigator.clipboard.writeText(nomorPendaftaran).then(() => {
        btnCopy.textContent = "✓ Tersalin!";
        setTimeout(() => (btnCopy.textContent = "Salin Nomor"), 2000);
      });
    };
  }

  const btnTutup = document.getElementById("btnTutupModal");
  if (btnTutup) {
    btnTutup.onclick = () => closeSpmbSuccessModal();
  }
}

function showFormAlert(container, type, message) {
  if (!container) return;
  container.className = `alert alert-${type}`;
  container.textContent = message;
  container.style.display = "block";
  container.scrollIntoView({ behavior: "smooth", block: "center" });
}

function hideFormAlert(container) {
  if (!container) return;
  container.style.display = "none";
}

function initKontakPage() {}

// ==========================================
// 5. TOMBOL CTA "DAFTAR SEKARANG" MORPH MENJADI FORM
// ==========================================
function openSpmbModal(originEl) {
  const modal = document.getElementById("modalSpmbRegister");
  const modalBox = document.getElementById("modalSpmbBox");
  if (modal) {
    const resolvedOrigin =
      originEl ||
      document.getElementById("heroMainCtaRegister") ||
      document.querySelector(".morph-cta-register");

    runSharedMorphOpen(resolvedOrigin, modal, modalBox, () => {
      const form = document.getElementById("spmbForm");
      const submitBtn = document.getElementById("btnSubmitDaftar");
      const alertContainer = document.getElementById("formAlertContainer");
      checkPeriodOnDaftar(form, submitBtn, alertContainer);
    });
  }
}
window.openSpmbModal = openSpmbModal;

function closeSpmbModal() {
  const modal = document.getElementById("modalSpmbRegister");
  const modalBox = document.getElementById("modalSpmbBox");
  runSharedMorphClose(modal, modalBox);
}
window.closeSpmbModal = closeSpmbModal;

function closeSpmbSuccessModal() {
  const modal = document.getElementById("successModal");
  const modalBox = document.getElementById("modalSuccessBox");
  runSharedMorphClose(modal, modalBox);
}
window.closeSpmbSuccessModal = closeSpmbSuccessModal;

function openCekStatusModal(originEl) {
  const modal = document.getElementById("modalCekStatusSpmb");
  if (modal) {
    runSharedMorphOpen(originEl || null, modal, modal.querySelector(".modal-box"), () => {
      const input = document.getElementById("inputCekQuery");
      if (input) setTimeout(() => input.focus(), 180);
    });
  }
}
window.openCekStatusModal = openCekStatusModal;

function closeCekStatusModal() {
  const modal = document.getElementById("modalCekStatusSpmb");
  runSharedMorphClose(modal, modal ? modal.querySelector(".modal-box") : null);
}
window.closeCekStatusModal = closeCekStatusModal;

async function handleCekStatusSubmit(e) {
  if (e) e.preventDefault();
  const input = document.getElementById("inputCekQuery");
  const resultBox = document.getElementById("hasilCekStatus");
  const btn = document.getElementById("btnCariStatus");
  if (!input || !resultBox) return;

  const query = input.value.trim();
  if (!query) {
    resultBox.innerHTML = `<div class="alert alert-danger" style="margin-top: 1rem;">Masukkan nomor pendaftaran atau NIK calon murid.</div>`;
    return;
  }

  btn.disabled = true;
  resultBox.innerHTML = `<div style="text-align: center; color: var(--muted-text); padding: 1rem;"><span class="spinner"></span> Memeriksa data pendaftaran...</div>`;

  try {
    const res = await SchoolAPI.get("getSiteBundle");
    const registrations = res?.pendaftaran || [];
    const match = registrations.find(
      (r) =>
        (r.nomorPendaftaran && r.nomorPendaftaran.toLowerCase() === query.toLowerCase()) ||
        (r.nik && r.nik === query)
    );

    if (match) {
      const statusBadgeClass =
        match.status === "Diterima"
          ? "badge-cat-green"
          : match.status === "Ditolak"
          ? "badge-cat-amber"
          : "badge-cat-blue";

      resultBox.innerHTML = `
        <div style="background: var(--bg-page); border: 1px solid var(--border-color); border-radius: 12px; padding: 1.25rem;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem;">
            <strong style="color: var(--primary); font-size: 1.1rem;">${escapeHtml(match.nomorPendaftaran || query)}</strong>
            <span class="pengumuman-category-badge ${statusBadgeClass}">${escapeHtml(match.status || "Menunggu Verifikasi")}</span>
          </div>
          <table style="width: 100%; font-size: 0.88rem; border-collapse: collapse;">
            <tr><td style="padding: 4px 0; color: var(--muted-text); width: 140px;">Nama Calon Murid:</td><td><strong>${escapeHtml(match.namaMurid || "-")}</strong></td></tr>
            <tr><td style="padding: 4px 0; color: var(--muted-text);">NIK:</td><td>${escapeHtml(match.nik || "-")}</td></tr>
            <tr><td style="padding: 4px 0; color: var(--muted-text);">Wali Murid:</td><td>${escapeHtml(match.namaOrtu || "-")}</td></tr>
            <tr><td style="padding: 4px 0; color: var(--muted-text);">Tanggal Daftar:</td><td>${escapeHtml(match.tanggalDaftar || "-")}</td></tr>
          </table>
          <p style="margin: 0.75rem 0 0; font-size: 0.82rem; color: var(--muted-text);">
            ${match.catatan ? `Catatan Panitia: <em>${escapeHtml(match.catatan)}</em>` : "Berkas sedang dalam antrean verifikasi panitia SPMB."}
          </p>
        </div>
      `;
    } else {
      resultBox.innerHTML = `
        <div class="alert alert-warning" style="margin: 0;">
          Data pendaftaran dengan kata kunci "<strong>${escapeHtml(query)}</strong>" tidak ditemukan. Pastikan nomor pendaftaran atau NIK sudah benar.
        </div>
      `;
    }
  } catch (err) {
    resultBox.innerHTML = `<div class="alert alert-danger">Terjadi kendala saat memeriksa status: ${escapeHtml(err.message || "Koneksi terganggu")}</div>`;
  } finally {
    btn.disabled = false;
  }
}
window.handleCekStatusSubmit = handleCekStatusSubmit;

function handleWorldlineQuickBar(event, inputId) {
  if (event) event.preventDefault();
  const input = document.getElementById(inputId);
  const rawVal = input ? input.value.trim() : "";

  if (!rawVal) {
    openSpmbModal(event && event.submitter ? event.submitter : null);
    return;
  }

  // Jika user mengetik NIK (angka) atau nomor SPMB-, langsung buka Cek Status dan cari otomatis
  if (/^\d{6,16}$/.test(rawVal) || /^spmb/i.test(rawVal)) {
    openCekStatusModal(event && event.submitter ? event.submitter : null);
    setTimeout(() => {
      const modalInput = document.getElementById("inputCekQuery");
      if (modalInput) {
        modalInput.value = rawVal;
        handleCekStatusSubmit();
      }
    }, 220);
    return;
  }

  // Selain itu buka formulir SPMB dengan nama calon murid terisi otomatis
  openSpmbModal(event && event.submitter ? event.submitter : null);
  setTimeout(() => {
    const namaInput = document.getElementById("namaMurid");
    if (namaInput && !namaInput.value.trim()) {
      namaInput.value = rawVal;
    }
  }, 220);
}
window.handleWorldlineQuickBar = handleWorldlineQuickBar;

// ==========================================
// 5. HELPER & FORMATTER
// ==========================================
function formatDateId(dateStr) {
  if (!dateStr) return "-";
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return dateStr;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric"
  }).format(date);
}

function formatSambutanHtml(rawText) {
  if (!rawText) return "";
  // Bersihkan heading markdown seperti "# SAMBUTAN KEPALA SEKOLAH" atau "### SDN SUMBEREJO 04"
  const cleaned = String(rawText)
    .replace(/#+\s*SAMBUTAN KEPALA SEKOLAH\s*/gi, "")
    .replace(/#+\s*SDN SUMBEREJO 04(\s*AMBULU)?\s*/gi, "")
    .replace(/^#+\s+/gm, "")
    .trim();

  // Pecah menjadi paragraf yang nyaman dibaca
  let paragraphs = cleaned
    .split(/\n{2,}|\r\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  // Jika seluruh teks berada dalam 1 baris panjang, pecah setiap ~3 kalimat agar mudah dipindai
  if (paragraphs.length === 1 && paragraphs[0].length > 360) {
    const sentences = paragraphs[0].match(/[^.!?]+[.!?]+(\s|$)/g) || [paragraphs[0]];
    paragraphs = [];
    let chunk = "";
    sentences.forEach((s, idx) => {
      chunk += s;
      if ((idx + 1) % 3 === 0 || idx === sentences.length - 1) {
        paragraphs.push(chunk.trim());
        chunk = "";
      }
    });
  }

  const formatInlineBold = (str) =>
    escapeHtml(str).replace(/\*\*(.+?)\*\*/g, '<strong style="color: var(--heading);">$1</strong>');

  if (paragraphs.length <= 3) {
    return paragraphs
      .map((p) => `<span style="display: block; margin-bottom: 0.85rem;">${formatInlineBold(p)}</span>`)
      .join("");
  }

  const previewHtml = paragraphs
    .slice(0, 3)
    .map((p) => `<span style="display: block; margin-bottom: 0.85rem;">${formatInlineBold(p)}</span>`)
    .join("");
  const restHtml = paragraphs
    .slice(3)
    .map((p) => `<span style="display: block; margin-bottom: 0.85rem;">${formatInlineBold(p)}</span>`)
    .join("");

  return `
    ${previewHtml}
    <span id="sambutanMoreText" style="display: none;">${restHtml}</span>
    <button type="button" id="btnToggleSambutan" onclick="const more=document.getElementById('sambutanMoreText'); const open=more.style.display==='inline'; more.style.display=open?'none':'inline'; this.textContent=open?'Baca Sambutan Selengkapnya ▾':'Sembunyikan ▴';" style="background: none; border: none; padding: 0; color: var(--secondary-blue); font-family: var(--font-display); font-weight: 700; font-size: 0.9rem; cursor: pointer;">
      Baca Sambutan Selengkapnya ▾
    </button>
  `;
}

function escapeHtml(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function getDefaultAvatarHtml(nama, category) {
  const initials = getGuruInitials(nama);
  let badgeIcon = "📘";
  if (category === "guru_mapel") badgeIcon = "🏅";
  else if (category === "tendik") badgeIcon = "🗂️";
  else if (category === "pimpinan") badgeIcon = "👑";

  return `
    <div class="guru-avatar-circle guru-avatar-monogram guru-avatar-cat-${escapeHtml(category || "guru_kelas")}">
      <span class="guru-avatar-initials">${escapeHtml(initials)}</span>
      <span class="guru-avatar-corner-icon" aria-hidden="true">${badgeIcon}</span>
    </div>
  `;
}
window.getDefaultAvatarHtml = getDefaultAvatarHtml;

function formatPhotoUrl(url) {
  if (!url) return "";
  const clean = String(url).trim();
  if (clean.includes("lh3.googleusercontent.com")) {
    return clean;
  }
  const fileId = extractDriveId(clean);
  if (fileId) {
    return `https://lh3.googleusercontent.com/d/${fileId}=w1200`;
  }
  if (
    clean.startsWith("data:") ||
    clean.startsWith("blob:") ||
    clean.startsWith("assets/") ||
    clean.startsWith("./assets/") ||
    clean.startsWith("/assets/")
  ) {
    return clean;
  }
  return clean;
}

function handleThumbError(imgEl, driveId, fallbackSvg) {
  if (!imgEl) return;
  const cur = imgEl.src || "";
  if (cur.startsWith("data:")) return;
  if (driveId && cur.includes("/api/drive-image")) {
    imgEl.src = `https://lh3.googleusercontent.com/d/${driveId}=w1200`;
    return;
  }
  if (driveId && cur.includes("googleusercontent.com")) {
    imgEl.src = `https://drive.google.com/thumbnail?id=${driveId}&sz=w1200`;
    return;
  }
  if (driveId && cur.includes("thumbnail?id=")) {
    imgEl.src = `https://drive.google.com/uc?export=view&id=${driveId}`;
    return;
  }
  imgEl.onerror = null;
  imgEl.src = fallbackSvg || "assets/img/pengumuman-pts.svg";
}
window.handleThumbError = handleThumbError;

function extractDriveId(url) {
  if (!url) return null;
  const str = String(url).trim();
  const m1 = str.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (m1) return m1[1];
  const m2 = str.match(/\/d\/([a-zA-Z0-9_-]+)/);
  if (m2) return m2[1];
  const m3 = str.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (m3) return m3[1];
  return null;
}

function getDefaultFacilityImgHtml() {
  return `
    <div class="card-img" style="background: var(--bg-muted); color: var(--primary); font-size: 2.75rem;">
      🏫
    </div>
  `;
}

// ==========================================
// 11. GRIDORA KINETIC & ARCHITECTURAL MORPH SYSTEM
// ==========================================
window.switchGridoraHeroMode = function switchGridoraHeroMode(mode) {
  const heroEl = document.getElementById("beranda");
  const dockEl = document.getElementById("heroSwitcherDock");
  const btnMorning = document.getElementById("btnHeroModeMorning");
  const btnAfternoon = document.getElementById("btnHeroModeAfternoon");
  const headingsBox = document.getElementById("heroHeadingsMorphBox");
  const headlinePrimary = document.getElementById("heroHeadlinePrimary");
  const headlineSecondary = document.getElementById("heroHeadlineSecondary");
  const captionEl = document.getElementById("heroModeCaption");

  const isAfternoon = mode === "afternoon";
  const nextMode = isAfternoon ? "afternoon" : "morning";

  if (heroEl && heroEl.getAttribute("data-hero-mode") === nextMode) {
    return;
  }

  // Trigger elastic pill stretch morph on switcher dock
  if (dockEl) {
    dockEl.classList.add("is-stretching");
    dockEl.setAttribute("data-active-mode", nextMode);
    setTimeout(() => {
      dockEl.classList.remove("is-stretching");
    }, 240);
  }

  if (heroEl) {
    heroEl.setAttribute("data-hero-mode", nextMode);
  }

  if (btnMorning && btnAfternoon) {
    btnMorning.classList.toggle("active", !isAfternoon);
    btnMorning.setAttribute("aria-selected", String(!isAfternoon));
    btnAfternoon.classList.toggle("active", isAfternoon);
    btnAfternoon.setAttribute("aria-selected", String(isAfternoon));
  }
  if (document.body) {
    document.body.setAttribute("data-hero-mode", isAfternoon ? "afternoon" : "morning");
  }

  // Choreographed Blur-Scale Text Morph
  if (headingsBox) headingsBox.classList.add("is-morphing");
  if (captionEl) captionEl.classList.add("is-morphing");

  setTimeout(() => {
    if (headlinePrimary && headlineSecondary) {
      if (isAfternoon) {
        headlinePrimary.textContent = "Eksplorasi bakat.";
        headlineSecondary.textContent = "Tumbuh berkarakter.";
      } else {
        headlinePrimary.textContent = "Cerdas di kelas.";
        headlineSecondary.textContent = "Santun di masyarakat.";
      }
    }
    if (captionEl) {
      captionEl.textContent = isAfternoon
        ? "Mode Malam Karakter: Pembinaan budi pekerti, Pramuka, olahraga, seni budaya, dan kepedulian lingkungan sekolah ramah anak."
        : "Mode Pagi Akademik: Pembelajaran intrakurikuler Kurikulum Nasional, penguatan literasi-numerasi, serta eksperimen sains dasar.";
    }
    const blobImg = document.getElementById("heroBlobFramedImg");
    if (blobImg) {
      blobImg.src = isAfternoon
        ? "assets/img/hero-night-character.png"
        : "assets/img/hero-morning-academic.png";
    }
    if (headingsBox) headingsBox.classList.remove("is-morphing");
    if (captionEl) captionEl.classList.remove("is-morphing");
  }, 190);
};

function syncWorkspaceGliders() {
  const groups = [
    { wrapSel: ".gridora-ws-tabs", activeSel: ".gridora-ws-tab.active" },
    { wrapSel: ".gridora-ws-range-group", activeSel: ".gridora-range-btn.active" }
  ];
  groups.forEach(({ wrapSel, activeSel }) => {
    const wrap = document.querySelector(wrapSel);
    if (!wrap) return;
    let glider = wrap.querySelector(".ws-tab-glider");
    if (!glider) {
      glider = document.createElement("span");
      glider.className = "ws-tab-glider";
      glider.setAttribute("aria-hidden", "true");
      wrap.prepend(glider);
    }
    wrap.classList.add("has-glider");
    const activeBtn = wrap.querySelector(activeSel);
    if (!activeBtn || activeBtn.offsetWidth <= 0) {
      glider.style.opacity = "0";
      return;
    }
    glider.style.left = `${activeBtn.offsetLeft}px`;
    glider.style.top = `${activeBtn.offsetTop}px`;
    glider.style.width = `${activeBtn.offsetWidth}px`;
    glider.style.height = `${activeBtn.offsetHeight}px`;
    glider.style.opacity = "1";
  });
}

window.switchWorkspaceTab = function switchWorkspaceTab(tabKey) {
  const wsCard = document.getElementById("gridoraWorkspaceCard");
  const panelsContainer = document.getElementById("wsPanelsContainer");
  const flipPanelIds = ["wsPanelSambutan", "wsPanelDetails", "wsCardMisi", "wsCardIdentitas"];
  const firstRects = new Map();

  if (!prefersReducedMotionActive()) {
    flipPanelIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) firstRects.set(id, el.getBoundingClientRect());
    });
  }

  const tabs = document.querySelectorAll(".gridora-ws-tab");
  tabs.forEach((btn) => {
    const isMatch = btn.getAttribute("data-ws-tab") === tabKey;
    btn.classList.toggle("active", isMatch);
    btn.setAttribute("aria-selected", String(isMatch));
  });

  const rangeBtns = document.querySelectorAll(".gridora-range-btn");
  rangeBtns.forEach((btn) => {
    const rangeAttr = btn.getAttribute("data-ws-range");
    const isMatch = rangeAttr
      ? rangeAttr === tabKey
      : (tabKey === "sambutan" && btn.textContent.includes("Sambutan")) ||
        (tabKey === "visimisi" && btn.textContent.includes("Visi")) ||
        (tabKey === "identitas" && btn.textContent.includes("Data"));
    btn.classList.toggle("active", isMatch);
  });

  if (wsCard) {
    wsCard.setAttribute("data-active-ws", tabKey);
  }
  syncWorkspaceGliders();

  // Data Bar & Sparkline Morph Configurations per Workspace Tab
  const mixPresets = {
    sambutan: {
      title: "Komposisi Fokus Pendidikan",
      sub: "Proporsi harian",
      bars: [42, 28, 18, 12],
      guruBar: "92%",
      spark1: "M4 22 L22 18 L40 15 L58 9 L76 5",
      spark2: "M4 20 L24 16 L44 14 L60 10 L76 6",
    },
    visimisi: {
      title: "Pilar Visi & Profil Pancasila",
      sub: "Target capaian",
      bars: [34, 36, 18, 12],
      guruBar: "96%",
      spark1: "M4 24 L22 16 L40 11 L58 7 L76 4",
      spark2: "M4 22 L24 18 L44 11 L60 8 L76 5",
    },
    identitas: {
      title: "Indeks Standar Pelayanan",
      sub: "Rekam jejak 1960–2026",
      bars: [48, 24, 16, 12],
      guruBar: "100%",
      spark1: "M4 20 L22 19 L40 13 L58 8 L76 4",
      spark2: "M4 23 L24 15 L44 12 L60 7 L76 4",
    },
  };

  const preset = mixPresets[tabKey] || mixPresets.sambutan;

  const titleEl = document.getElementById("wsMixTitle");
  const subEl = document.getElementById("wsMixSub");
  if (titleEl) titleEl.textContent = preset.title;
  if (subEl) subEl.textContent = preset.sub;

  preset.bars.forEach((pct, i) => {
    const seg = document.getElementById(`mixSeg${i + 1}`);
    const val = document.getElementById(`mixVal${i + 1}`);
    if (seg) seg.style.width = `${pct}%`;
    if (val) val.textContent = `${pct}%`;
  });

  const guruFill = document.getElementById("kpiGuruBarFill");
  if (guruFill) guruFill.style.width = preset.guruBar;

  const sp1 = document.getElementById("sparkPath1");
  const sp2 = document.getElementById("sparkPath2");
  if (sp1) sp1.setAttribute("d", preset.spark1);
  if (sp2) sp2.setAttribute("d", preset.spark2);

  const panelSambutan = document.getElementById("wsPanelSambutan");
  const cardMisi = document.getElementById("wsCardMisi");
  const cardIdentitas = document.getElementById("wsCardIdentitas");

  [panelSambutan, cardMisi, cardIdentitas].forEach((el) => {
    if (el) el.classList.remove("ws-morph-focused");
  });

  const targetEl =
    tabKey === "visimisi" ? cardMisi : tabKey === "identitas" ? cardIdentitas : panelSambutan;
  if (targetEl) {
    targetEl.classList.add("ws-morph-focused");
  }

  // FLIP Morph Layout Reordering across #wsPanelSambutan, #wsPanelDetails, #wsCardMisi, #wsCardIdentitas
  if (panelsContainer && !prefersReducedMotionActive() && typeof HTMLElement.prototype.animate === "function") {
    void panelsContainer.offsetHeight;
    flipPanelIds.forEach((id) => {
      const el = document.getElementById(id);
      const first = firstRects.get(id);
      if (!el || !first) return;
      const last = el.getBoundingClientRect();
      if (!last.width || !last.height) return;
      const dx = first.left - last.left;
      const dy = first.top - last.top;
      if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
        el.animate(
          [
            {
              transform: `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(0.985)`
            },
            {
              transform: "translate3d(0, 0, 0) scale(1)"
            }
          ],
          {
            duration: 440,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)"
          }
        );
      }
    });
  }
};

window.switchProgramPhase = function switchProgramPhase(phaseIdx) {
  const idx = Number(phaseIdx) || 0;
  const lineEl = document.getElementById("programStepperLine");
  const nodes = document.querySelectorAll(".gridora-step-node[data-step-idx]");
  const cards = document.querySelectorAll("#programBentoGrid .gridora-bento-card");

  const widths = ["34%", "68%", "100%"];
  if (lineEl) {
    lineEl.style.width = widths[idx] || "68%";
  }

  nodes.forEach((node) => {
    const nIdx = Number(node.getAttribute("data-step-idx")) || 0;
    node.classList.toggle("active", nIdx <= idx);
  });

  cards.forEach((card) => {
    const cIdx = Number(card.getAttribute("data-bento-phase"));
    card.classList.toggle("is-active-phase", cIdx === idx);
  });
};

function initGridoraMorphSystem() {
  syncWorkspaceGliders();
  window.addEventListener("resize", syncWorkspaceGliders, { passive: true });
  setTimeout(syncWorkspaceGliders, 120);

  // 1. Liquid Navigation Capsule Glider inside .gridora-nav-menu
  const navMenu = document.querySelector(".gridora-nav-menu");
  if (navMenu && !navMenu.querySelector(".gridora-nav-glider")) {
    const glider = document.createElement("span");
    glider.className = "gridora-nav-glider";
    glider.setAttribute("aria-hidden", "true");
    navMenu.prepend(glider);
    navMenu.classList.add("has-glider");

    const navLinks = Array.from(
      navMenu.querySelectorAll(".nav-link:not(.nav-cta)")
    );

    const moveGliderTo = (linkEl) => {
      if (!linkEl || window.innerWidth <= 960) {
        glider.style.opacity = "0";
        return;
      }
      const menuRect = navMenu.getBoundingClientRect();
      const linkRect = linkEl.getBoundingClientRect();
      const offsetLeft = linkRect.left - menuRect.left;
      glider.style.width = `${linkRect.width}px`;
      glider.style.transform = `translate3d(${offsetLeft}px, -50%, 0)`;
      glider.style.opacity = "1";
    };

    const syncToActiveLink = () => {
      const activeLink =
        navMenu.querySelector(".nav-link.active:not(.nav-cta)") || navLinks[0];
      if (activeLink) moveGliderTo(activeLink);
    };

    navLinks.forEach((link) => {
      link.addEventListener("mouseenter", () => moveGliderTo(link));
      link.addEventListener("focus", () => moveGliderTo(link));
      link.addEventListener("click", () => {
        navLinks.forEach((l) => l.classList.remove("active"));
        link.classList.add("active");
        moveGliderTo(link);
      });
    });

    navMenu.addEventListener("mouseleave", syncToActiveLink);
    window.addEventListener("resize", syncToActiveLink, { passive: true });
    setTimeout(syncToActiveLink, 120);
  }

  // 2. Scroll-Driven Organic SVG Wave Curve Morph (#morphWaveTopPath)
  // Only bind fallback listener if GSAP GridoraMotionOrchestrator is not handling it
  const wavePath = document.getElementById("morphWaveTopPath");
  const dividerEl = document.querySelector(".gridora-morph-divider");
  if (wavePath && dividerEl && !document.getElementById("motionOrchestratorRoot")) {
    let ticking = false;
    const updateWaveMorph = () => {
      const rect = dividerEl.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      const progress = Math.max(0, Math.min(1, (vh - rect.top) / (vh * 0.75)));
      const controlY = Math.round(6 + progress * 78);
      wavePath.setAttribute(
        "d",
        `M0,96 Q720,${controlY} 1440,96 L1440,96 L0,96 Z`
      );
      ticking = false;
    };

    window.addEventListener(
      "scroll",
      () => {
        if (!ticking) {
          window.requestAnimationFrame(updateWaveMorph);
          ticking = true;
        }
      },
      { passive: true }
    );
    updateWaveMorph();
  }

  // 3. Radial Cursor Spotlight Morph on Bento Cards (cache rect on mouseenter to avoid layout thrashing)
  const bentoCards = document.querySelectorAll(".gridora-bento-card");
  bentoCards.forEach((card) => {
    let cachedRect = null;
    card.addEventListener(
      "mouseenter",
      () => {
        cachedRect = card.getBoundingClientRect();
      },
      { passive: true }
    );
    card.addEventListener(
      "mousemove",
      (e) => {
        if (!cachedRect) cachedRect = card.getBoundingClientRect();
        const x = e.clientX - cachedRect.left;
        const y = e.clientY - cachedRect.top;
        card.style.setProperty("--mouse-x", `${Math.round(x)}px`);
        card.style.setProperty("--mouse-y", `${Math.round(y)}px`);
      },
      { passive: true }
    );
  });

  // 4. Interactive 6-Scene Switcher in "MENGAPA SDN SUMBEREJO 04"
  const stepButtons = document.querySelectorAll("[data-manifesto-step-btn]");
  const sceneCards = document.querySelectorAll(".manifesto-story-scene-card");
  const phaseBadge = document.getElementById("manifestoActivePhaseBadge");
  const stepCounter = document.getElementById("manifestoActiveStepCounter");
  const captionEl = document.getElementById("manifestoActiveCaption");
  const progressFill = document.querySelector(".manifesto-story-progress-row .gridora-progress-fill");
  const progressVal = document.querySelector(".manifesto-story-progress-row .gridora-progress-value");

  const SCENE_DATA = [
    {
      badge: "SCENE 01 — POTENSI ALAMI",
      counter: "01 / 06",
      caption: "Lingkungan arsitektur asli SDN Sumberejo 04 beratap datar dan halaman hijau tempat siswa mulai bertumbuh.",
      progress: "18%"
    },
    {
      badge: "SCENE 02 — RUANG TUMBUH",
      counter: "02 / 06",
      caption: "Pendidikan dasar yang ramah, sehat, dan menyenangkan menjadi wahana terbaik menyemai karakter sejak dini.",
      progress: "36%"
    },
    {
      badge: "SCENE 03 — LITERASI & LOGO",
      counter: "03 / 06",
      caption: "Literasi membaca dan wawasan sains global berakar kuat pada nilai luhur budi pekerti.",
      progress: "54%"
    },
    {
      badge: "SCENE 04 — ADAB PAGI",
      counter: "04 / 06",
      caption: "Pembiasaan adab pagi 5S, doa bersama, dan keteladanan harian menyatu dalam budaya sekolah.",
      progress: "72%"
    },
    {
      badge: "SCENE 05 — GURU & SISWA",
      counter: "05 / 06",
      caption: "Kolaborasi hangat dewan guru profesional dan siswa menumbuhkan rasa percaya diri.",
      progress: "88%"
    },
    {
      badge: "SCENE 06 — TUMBUH OPTIMAL",
      counter: "06 / 06",
      caption: "Keseluruhan ekosistem arsitektur SDN Sumberejo 04, taman hijau, pendidik, dan murid berpadu harmonis.",
      progress: "100%"
    }
  ];

  window.switchManifestoScene = function(idx) {
    const sceneIdx = Math.max(0, Math.min(SCENE_DATA.length - 1, Number(idx) || 0));
    const data = SCENE_DATA[sceneIdx];

    sceneCards.forEach((card, i) => {
      const isCurrent = i === sceneIdx;
      card.classList.toggle("is-active", isCurrent);
      card.setAttribute("aria-hidden", isCurrent ? "false" : "true");
    });

    stepButtons.forEach((btn, i) => {
      const isCurrent = i === sceneIdx;
      btn.classList.toggle("is-active", isCurrent);
      btn.setAttribute("aria-selected", isCurrent ? "true" : "false");
    });

    if (phaseBadge) phaseBadge.textContent = data.badge;
    if (stepCounter) stepCounter.textContent = data.counter;
    if (captionEl) captionEl.textContent = data.caption;
    if (progressFill) progressFill.style.width = data.progress;
    if (progressVal) progressVal.textContent = data.progress;

    const manifestoSec = document.getElementById("manifestoStorySection");
    if (manifestoSec) {
      manifestoSec.setAttribute("data-active-story-scene", String(sceneIdx + 1));
    }
  };

  stepButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.getAttribute("data-manifesto-step-btn") || "0");
      window.switchManifestoScene(idx);
    });
  });

  // ==========================================
  // 7 & 8. PROGRESS BAR ATAS, DIVIDER GELOMBANG SVG MORPH, & STAGGER SECTION REVEAL
  // ==========================================
  const progressBar = document.getElementById("morphScrollProgressBar");
  const sectionDividers = document.querySelectorAll(".cinematic-section-divider");
  const dividerWavePaths = [];

  sectionDividers.forEach((div, idx) => {
    if (!div.querySelector(".morph-section-wave-svg")) {
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("class", "morph-section-wave-svg");
      svg.setAttribute("viewBox", "0 0 1440 54");
      svg.setAttribute("preserveAspectRatio", "none");
      svg.setAttribute("aria-hidden", "true");
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("class", "morph-section-wave-path");
      const initY1 = idx % 2 === 0 ? 10 : 44;
      const initY2 = idx % 2 === 0 ? 44 : 10;
      path.setAttribute("d", `M0,27 C360,${initY1} 1080,${initY2} 1440,27 L1440,54 L0,54 Z`);
      svg.appendChild(path);
      div.prepend(svg);
      dividerWavePaths.push({ el: div, path, idx });
    }
  });

  let scrollMorphTicking = false;
  const updateScrollProgressAndWaves = () => {
    const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
    const docHeight = Math.max(
      1,
      (document.documentElement.scrollHeight || 1) - (window.innerHeight || 1)
    );
    const ratio = Math.max(0, Math.min(1, scrollTop / docHeight));

    if (progressBar) {
      progressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
    }

    if (!prefersReducedMotionActive() && dividerWavePaths.length > 0) {
      const vh = window.innerHeight || 900;
      dividerWavePaths.forEach(({ el, path, idx }) => {
        const rect = el.getBoundingClientRect();
        if (rect.bottom < -100 || rect.top > vh + 100) return;
        const localProgress = Math.max(0, Math.min(1, (vh - rect.top) / (vh + rect.height)));
        const c1Y = Math.round(
          idx % 2 === 0 ? 8 + localProgress * 38 : 46 - localProgress * 38
        );
        const c2Y = Math.round(
          idx % 2 === 0 ? 46 - localProgress * 38 : 8 + localProgress * 38
        );
        path.setAttribute(
          "d",
          `M0,27 C360,${c1Y} 1080,${c2Y} 1440,27 L1440,54 L0,54 Z`
        );
      });
    }

    scrollMorphTicking = false;
  };

  window.addEventListener(
    "scroll",
    () => {
      if (!scrollMorphTicking) {
        window.requestAnimationFrame(updateScrollProgressAndWaves);
        scrollMorphTicking = true;
      }
    },
    { passive: true }
  );
  updateScrollProgressAndWaves();

  // 8A. Efek Muncul Berurutan (Fade Up + Stagger) per Section dengan IntersectionObserver
  if ("IntersectionObserver" in window && !prefersReducedMotionActive()) {
    const sections = document.querySelectorAll("main section");
    const sectionStaggerObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const cards = entry.target.querySelectorAll(".morph-stagger-item");
            cards.forEach((c) => c.classList.add("is-revealed"));
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -40px 0px" }
    );

    sections.forEach((sec) => {
      const items = sec.querySelectorAll(
        ".gridora-bento-card, .step-item, .argon-pillar-item, .manifesto-glass-pedestal-unit"
      );
      items.forEach((item, idx) => {
        item.style.setProperty("--stagger-index", String(idx % 8));
        item.classList.add("morph-stagger-item");
      });
      if (items.length > 0) {
        sectionStaggerObserver.observe(sec);
      }
    });
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initGridoraMorphSystem);
} else {
  initGridoraMorphSystem();
}



