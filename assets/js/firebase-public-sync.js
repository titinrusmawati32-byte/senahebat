/**
 * SINKRONISASI REAL-TIME CLOUD & SERVER DATABASE UNTUK WEBSITE PUBLIK
 * SD NEGERI SUMBEREJO 04 AMBULU
 * Project: flowing-landing-p1ttq
 * Database: ai-studio-uptdsatdiksbj04-14c321f5-f5a2-47a6-82b3-14ca1e57b13c
 *
 * Memastikan seluruh perangkat (HP, Tablet, Laptop) selalu menampilkan
 * isi website yang 100% identik, murni bersumber dari database Admin CMS secara real-time.
 */

const DEFAULT_PUBLIC_CONFIG = {
  namaSekolah: "SDN SUMBEREJO 04 AMBULU",
  alamat: "Jl Lapangan No 88 Krajan Kidul Sumberejo Kecamatan Ambulu Jember Jawatimur",
  telepon: "(0338) 123456",
  email: "sumbersdn@gmail.com",
  whatsapp: "628193375544",
  jamLayanan: "Senin - Kamis, 07:00 - 13:00 WIB",
  mapEmbedUrl: "https://maps.google.com/maps?q=SDN+Sumberejo&t=&z=15&ie=UTF8&iwloc=&output=embed",
  spmbStatus: "buka",
  spmbMulai: "2027-01-10",
  spmbSelesai: "2027-01-31",
  spmbJadwalBerikutnya: "Pendaftaran Gelombang Berikutnya dibuka Mei 2027",
  biayaPendaftaran: "Gratis (Bebas Biaya)",
  akreditasi: "A",
  jumlahSiswa: "287",
  jumlahGuru: "19",
  sambutanKepsek:
    "Assalamu’alaikum warahmatullahi wabarakatuh. Puji syukur kita panjatkan ke hadirat Allah SWT, Tuhan Yang Maha Esa. Selamat datang di website resmi SDN Sumberejo 04. Kami berkomitmen untuk menjadikan SDN Sumberejo 04 sebagai lingkungan pendidikan yang aman, nyaman, inklusif, dan menyenangkan bagi seluruh peserta didik.",
  visiTeks:
    "MENJADI SEKOLAH KREATIF MODERN YANG UNGGUL DALAM PRESTASI DAN MULIA DALAM BERAKHLAQ",
  misiTeks: [
    "- Menumbuhkembangkan penghayatan dan pengamalan nilai-nilai keagamaan dalam kehidupan sehari-hari di lingkungan sekolah.",
    "- Menyelenggarakan proses pembelajaran yang inovatif, kreatif, efektif, menyenangkan, dan berpusat pada murid (Student-Centered Learning).",
    "- Mendorong dan memfasilitasi minat, bakat, serta potensi siswa melalui kegiatan akademik dan ekstrakurikuler yang terarah.",
    "- Membentuk karakter disiplin, sopan santun, gotong royong, dan cinta tanah air sesuai nilai-nilai Profil Pelajar Pancasila.",
    "- Menciptakan budaya sekolah yang bersih, sehat, rindang, ramah anak, dan peduli terhadap kelestarian lingkungan."
  ].join("\n"),
  sejarahTeks:
    "SDN Sumberejo 04 didirikan pada tahun 1960, sebagai bagian dari upaya untuk mendukung program pendidikan dasar di wilayah Kec. Ambulu khususnya Desa Sumberejo Dusun Krajan berada di Jalan Lapangan No 88. SDN Sumberejo 04 memiliki fasilitas infrastruktur yang lengkap dengan berbagai kondisi yang bagus dan nyaman, serta menjadi salah satu SD Favorit di Desa Sumberejo karena torehan prestasi akademik dan non-akademik.",
  batasHarianDaftar: "100",
  alurKicker: "RITME EKOSISTEM SEKOLAH",
  alurJudulUtama: "Dari embun pagi hingga kemah karakter.",
  alurJudulSub: "Perjalanan harian siswa yang terukur dan menyenangkan."
};

let hasHydratedFromCMS = false;

const liveBundle = {
  config: { ...DEFAULT_PUBLIC_CONFIG },
  alurHarian: null,
  pengumuman: null,
  guru: null,
  ekskul: null,
  fasilitas: null,
  galeri: null,
  pendaftaran: []
};

function isRowVisible(row) {
  if (!row || typeof row !== "object") return false;
  return (
    row.tampil === undefined ||
    row.tampil === true ||
    String(row.tampil).toUpperCase() === "TRUE"
  );
}

function filterAndSortPublicRows(sheetName, rawDocs) {
  const visible = (rawDocs || []).filter(isRowVisible);
  if (sheetName === "AlurHarian" || sheetName === "Guru" || sheetName === "Fasilitas") {
    visible.sort((a, b) => (Number(a.urutan) || 999) - (Number(b.urutan) || 999));
  } else if (sheetName === "Pengumuman" || sheetName === "Galeri") {
    visible.sort((a, b) => {
      const tA = new Date(a.tanggal || 0).getTime() || 0;
      const tB = new Date(b.tanggal || 0).getTime() || 0;
      return tB - tA;
    });
  }
  return visible;
}

function applyAuthoritativeBundle(bundleData) {
  if (!bundleData || typeof bundleData !== "object") return;

  if (bundleData.config && typeof bundleData.config === "object") {
    liveBundle.config = { ...DEFAULT_PUBLIC_CONFIG, ...bundleData.config };
  }
  if (Array.isArray(bundleData.alurHarian)) {
    liveBundle.alurHarian = filterAndSortPublicRows("AlurHarian", bundleData.alurHarian);
  }
  if (Array.isArray(bundleData.pengumuman)) {
    liveBundle.pengumuman = filterAndSortPublicRows("Pengumuman", bundleData.pengumuman);
  }
  if (Array.isArray(bundleData.guru)) {
    liveBundle.guru = filterAndSortPublicRows("Guru", bundleData.guru);
  }
  if (Array.isArray(bundleData.ekskul)) {
    liveBundle.ekskul = filterAndSortPublicRows("Ekstrakurikuler", bundleData.ekskul);
  }
  if (Array.isArray(bundleData.fasilitas)) {
    liveBundle.fasilitas = filterAndSortPublicRows("Fasilitas", bundleData.fasilitas);
  }
  if (Array.isArray(bundleData.galeri)) {
    liveBundle.galeri = filterAndSortPublicRows("Galeri", bundleData.galeri);
  }
  if (Array.isArray(bundleData.pendaftaran || bundleData.pendaftar)) {
    liveBundle.pendaftaran = bundleData.pendaftaran || bundleData.pendaftar;
  }

  hasHydratedFromCMS = true;
  window.__SDN_FIRESTORE_BUNDLE__ = liveBundle;

  // Bersihkan localStorage yang kedaluwarsa di perangkat ini agar HP & Laptop 100% seragam
  try {
    localStorage.setItem("sdn_site_config", JSON.stringify(liveBundle.config));
  } catch {}

  if (typeof window.applyRealtimeBundle === "function") {
    window.applyRealtimeBundle({
      config: liveBundle.config,
      ...(Array.isArray(liveBundle.alurHarian) ? { alurHarian: liveBundle.alurHarian } : {}),
      ...(Array.isArray(liveBundle.pengumuman) ? { pengumuman: liveBundle.pengumuman } : {}),
      ...(Array.isArray(liveBundle.guru) ? { guru: liveBundle.guru } : {}),
      ...(Array.isArray(liveBundle.ekskul) ? { ekskul: liveBundle.ekskul } : {}),
      ...(Array.isArray(liveBundle.fasilitas) ? { fasilitas: liveBundle.fasilitas } : {}),
      ...(Array.isArray(liveBundle.galeri) ? { galeri: liveBundle.galeri } : {}),
      pendaftaran: liveBundle.pendaftaran,
      pendaftar: liveBundle.pendaftaran
    });
  }
}

async function fetchLatestCmsBundle() {
  try {
    const res = await fetch(`/api/gas?action=getSiteBundle&_t=${Date.now()}`, {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store"
    });
    if (!res.ok) return;
    const json = await res.json();
    if (json && json.ok && json.data) {
      applyAuthoritativeBundle(json.data);
    }
  } catch {}
}

function initPublicRealtimeSync() {
  // 1. Hapus cache localStorage lama yang menyebabkan perbedaan isi antara HP & Laptop
  try {
    localStorage.removeItem("sdn04_cms_SyncData_v1");
  } catch {}

  // 2. Tarik data otoritatif terbaru dari database CMS terpusat
  fetchLatestCmsBundle();

  // 3. Langganan Server-Sent Events (/api/events) untuk pembaruan real-time lintas perangkat (HP, Tablet, Laptop)
  if ("EventSource" in window) {
    try {
      const sseUrl =
        (window.APP_CONFIG && window.APP_CONFIG.SSE_URL) || "/api/events";
      const es = new EventSource(sseUrl);
      es.addEventListener("cms_update", (ev) => {
        try {
          const parsed = JSON.parse(ev.data);
          if (parsed && parsed.bundle) {
            applyAuthoritativeBundle(parsed.bundle);
          } else {
            fetchLatestCmsBundle();
          }
        } catch {
          fetchLatestCmsBundle();
        }
      });
    } catch {}
  }

  // 4. Langganan BroadcastChannel untuk sinkronisasi instan antar-tab di perangkat yang sama
  if ("BroadcastChannel" in window) {
    try {
      const ch = new BroadcastChannel("sdn_cms_realtime");
      ch.onmessage = () => {
        fetchLatestCmsBundle();
      };
    } catch {}
  }

  // 5. Sinkronisasi otomatis saat tab/layar HP kembali aktif (visibilitychange)
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      fetchLatestCmsBundle();
    }
  });
}

async function submitPendaftaranToServer(payload = {}) {
  const res = await fetch("/api/gas", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(payload)
  });
  const json = await res.json();
  if (!json || !json.ok) {
    throw new Error((json && json.message) || "Gagal mengirim pendaftaran.");
  }
  fetchLatestCmsBundle();
  return json.data;
}

window.PublicFirestoreCMS = {
  isReady: () => hasHydratedFromCMS,
  hasHydrated: () => hasHydratedFromCMS,
  getBundle: () => liveBundle,
  refresh: fetchLatestCmsBundle,
  submitPendaftaran: submitPendaftaranToServer
};

initPublicRealtimeSync();
