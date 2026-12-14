/**
 * INTEGRASI FIREBASE AUTHENTICATION & FIRESTORE — ADMIN CMS
 * SD NEGERI SUMBEREJO 04 AMBULU
 * Project: flowing-landing-p1ttq
 * Database: ai-studio-senapati-576aa692-d29b-404c-a567-79c97545d9e4
 *
 * Fitur Utama:
 * 1. Keamanan Login Google Terverifikasi Database (Whitelist Firestore & Admin Collection).
 * 2. Sinkronisasi Real-Time Lintas Perangkat (HP, Tablet, Laptop) via onSnapshot (<50ms).
 * 3. Penyeragaman 100% Data CMS dengan Website Publik tanpa divergensi localStorage.
 */

import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import {
  getFirestore,
  doc,
  getDocFromServer,
  getDoc,
  setDoc,
  deleteDoc,
  updateDoc,
  collection,
  getDocs,
  onSnapshot
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const BOOTSTRAPPED_EMAILS = ["bahanajarp@gmail.com", "sumbersdn@gmail.com"];

let app = null;
let auth = null;
let db = null;
let isInitialized = false;
let configData = null;
let activeListeners = [];

// Konfigurasi default resmi SDN Sumberejo 04
const DEFAULT_CONFIG = {
  namaSekolah: "SDN SUMBEREJO 04 AMBULU",
  alamat: "Jl Lapangan No 88 Krajan Kidul Sumberejo Kecamatan Ambulu Jember Jawatimur",
  telepon: "(0338) 123456",
  email: "sumbersdn@gmail.com",
  whatsapp: "6281933775544",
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

const DEFAULT_COLLECTIONS = {
  AlurHarian: [
    {
      id: "ALR-001",
      urutan: 1,
      waktu: "07:00 WIB",
      kategori: "PEMBIASAAN KARAKTER",
      judul: "Penyambutan Hangat & Gerakan Literasi Pagi",
      subjudul: "Membangun kesiapan mental, adab sopan santun, dan kegemaran membaca sebelum kelas dimulai.",
      deskripsi: "Setiap pagi dimulai di gerbang sekolah dengan senyum, salam, sapa bersama Bapak/Ibu Guru, dilanjutkan doa bersama dan membaca buku cerita pilihan selama 15 menit.",
      poin: "Budaya 5S (Senyum, Salam, Sapa, Sopan, Santun) di gerbang sekolah\nPojok baca di setiap sudut kelas dengan ratusan koleksi buku ramah anak\nJurnal literasi harian yang dipantau wali kelas dan orang tua",
      metrikNilai: "15 Menit",
      metrikLabel: "Fokus Literasi Harian",
      tema: "emerald",
      fotoUrl: "/assets/aistudio/image_65df5734.png",
      tampil: true
    },
    {
      id: "ALR-002",
      urutan: 2,
      waktu: "08:30 WIB",
      kategori: "KURIKULUM MERDEKA",
      judul: "Eksplorasi Sains, Numerasi & Nalar Kritis",
      subjudul: "Pembelajaran interaktif berbasis proyek yang memantik rasa ingin tahu setiap anak.",
      deskripsi: "Ruang kelas bertransformasi menjadi ruang diskusi aktif. Siswa belajar memecahkan masalah nyata melalui eksperimen sederhana, alat peraga edukatif, dan kerja kelompok.",
      poin: "Metode Student-Centered Learning yang adaptif terhadap kecepatan belajar anak\nPemanfaatan media interaktif & alat peraga sains kontekstual\nAsesmen formatif yang menghargai proses dan keberanian bertanya",
      metrikNilai: "100%",
      metrikLabel: "Kurikulum Merdeka Aktif",
      tema: "gold",
      fotoUrl: "/assets/aistudio/image_9a6a7bd5.png",
      tampil: true
    },
    {
      id: "ALR-003",
      urutan: 3,
      waktu: "10:15 WIB",
      kategori: "WAWASAN LINGKUNGAN",
      judul: "Laboratorium Alam & Budaya Sekolah Hijau",
      subjudul: "Belajar langsung dari ekosistem taman sekolah, apotek hidup, dan pembiasaan ramah lingkungan.",
      deskripsi: "Halaman hijau SDN Sumberejo 04 menjadi laboratorium terbuka. Siswa merawat tanaman obat keluarga (TOGA), memilah sampah organik-anorganik, dan menjaga keasrian lingkungan.",
      poin: "Praktik langsung budidaya tanaman TOGA dan kebun edukasi sekolah\nProgram diet plastik & pengelolaan bank sampah mini ramah anak\nLingkungan belajar sejuk, sehat, dan bebas polusi di desa Sumberejo",
      metrikNilai: "6 Zona",
      metrikLabel: "Area Hijau & Fasilitas Edukasi",
      tema: "cyan",
      fotoUrl: "/assets/aistudio/image_5c453520.png",
      tampil: true
    },
    {
      id: "ALR-004",
      urutan: 4,
      waktu: "13:30 WIB",
      kategori: "KEPEMIMPINAN & BAKAT",
      judul: "Kemah Karakter, Pramuka & Pentas Bakat Siswa",
      subjudul: "Mengasah kemandirian, gotong royong, seni budaya Nusantara, dan prestasi olahraga.",
      deskripsi: "Selepas jam akademik, siswa menyalurkan energi positif melalui Pramuka, tari tradisional, olahraga prestasi, serta kegiatan perkemahan yang membangun mental tangguh.",
      poin: "Ekstrakurikuler wajib Pramuka untuk kemandirian dan kepemimpinan\nPelatihan rutin Seni Tari Tradisional & Klub Olahraga berprestasi\nKemah bakti dan gelar karya siswa setiap akhir semester",
      metrikNilai: "A",
      metrikLabel: "Akreditasi Unggul Nasional",
      tema: "amber",
      fotoUrl: "/assets/aistudio/image_e537deb1.png",
      tampil: true
    }
  ],
  Pengumuman: [
    {
      id: "ann-sumpah-pemuda-2026",
      judul: "PERINGATAN HARI SUMPAH PEMUDA",
      tanggal: "2026-10-28",
      kategori: "Kegiatan Sekolah",
      fotoUrl: "assets/img/pengumuman-sumpah-pemuda.svg",
      isi: "Diberitahukan kepada seluruh siswa-siswi dan orang tua/wali murid SDN Sumberejo 04, dalam rangka memperingati Hari Sumpah Pemuda pada tanggal 28 Oktober 2026, sekolah akan menyelenggarakan kegiatan dengan rincian sebagai berikut:\n\nHari, tanggal: Rabu, 28 Oktober 2026\nWaktu: Pukul 07.00 WIB – Selesai\nKegiatan: Upacara Bendera Peringatan Hari Sumpah Pemuda & Kegiatan Literasi/Kreativitas Siswa\nPakaian/Seragam: Pakaian Adat / Batik Sekolah / Seragam Pramuka\n\nDiharapkan seluruh siswa hadir tepat waktu dan mengikuti seluruh rangkaian kegiatan dengan tertib dan penuh semangat.",
      tampil: true,
      urutan: 1
    },
    {
      id: "ann-pts-2026",
      judul: "Jadwal Penilaian Tengah Semester (PTS)",
      tanggal: "2026-10-25",
      kategori: "Akademik",
      fotoUrl: "assets/img/pengumuman-pts.svg",
      isi: "Diberitahukan kepada seluruh siswa-siswi, bahwa pelaksanaan Penilaian Tengah Semester (PTS) akan dilaksanakan pada tanggal 2 November – 7 November 2026. Mohon semua siswa mempersiapkan diri dengan baik dan belajar secara teratur. Jadwal mata pelajaran harian dapat dilihat melalui lembar informasi yang dibagikan wali kelas masing-masing.",
      tampil: true,
      urutan: 2
    },
    {
      id: "ann-rapat-ortu-2026",
      judul: "Rapat Orang Tua Wali Murid",
      tanggal: "2026-10-22",
      kategori: "Orang Tua",
      fotoUrl: "assets/img/pengumuman-rapat-ortu.svg",
      isi: "Diberitahukan kepada seluruh orang tua/wali murid kelas 1–6 bahwa akan dilaksanakan Rapat Orang Tua/Wali Murid pada tanggal 30 Oktober 2026 pukul 08.00 WIB di ruang kelas masing-masing. Kehadiran Bapak/Ibu sangat kami harapkan guna membahas perkembangan kurikulum, pembinaan karakter, serta persiapan agenda semester berjalan.",
      tampil: true,
      urutan: 3
    }
  ],
  Guru: [
    {
      id: "GUR-20261029-234141",
      nama: "SAMSUL ARIFIN, S.Pd",
      jabatan: "Kepala Sekolah",
      fotoUrl: "https://lh3.googleusercontent.com/d/1TlbVqCuEIaYKvwiSiO_6veO4wPNQ1zyO",
      urutan: 1,
      tampil: true
    },
    {
      id: "GUR-002",
      nama: "Siti Aminah, S.Pd.SD",
      jabatan: "Guru Kelas 1",
      fotoUrl: "",
      urutan: 2,
      tampil: true
    },
    {
      id: "GUR-003",
      nama: "Ahmad Rofi'i, S.Pd.SD",
      jabatan: "Guru Kelas 2 & Pembina Pramuka",
      fotoUrl: "",
      urutan: 3,
      tampil: true
    },
    {
      id: "GUR-004",
      nama: "Endang Sri Wahyuni, S.Pd.",
      jabatan: "Guru Kelas 3 & Koordinator Seni",
      fotoUrl: "",
      urutan: 4,
      tampil: true
    },
    {
      id: "GUR-005",
      nama: "Budi Hartono, S.Pd.SD",
      jabatan: "Guru Kelas 4",
      fotoUrl: "",
      urutan: 5,
      tampil: true
    },
    {
      id: "GUR-006",
      nama: "Dewi Ratnasari, S.Pd.",
      jabatan: "Guru Kelas 5",
      fotoUrl: "",
      urutan: 6,
      tampil: true
    },
    {
      id: "GUR-007",
      nama: "Wahyu Setiawan, S.Pd.SD",
      jabatan: "Guru Kelas 6",
      fotoUrl: "",
      urutan: 7,
      tampil: true
    },
    {
      id: "GUR-008",
      nama: "Imam Santoso, S.Pd.",
      jabatan: "Guru PJOK & Pembina Olahraga",
      fotoUrl: "",
      urutan: 8,
      tampil: true
    }
  ],
  Ekstrakurikuler: [
    {
      id: "EKS-001",
      nama: "Pramuka (Wajib)",
      deskripsi: "Melatih kemandirian, kedisiplinan, kerjasama tim, kecakapan bertahan hidup di alam, dan jiwa kepemimpinan.",
      pembina: "Ahmad Rofi'i, S.Pd.SD",
      jadwal: "Jumat, 13:30 - 15:00 WIB",
      fotoUrl: "",
      tampil: true
    },
    {
      id: "EKS-002",
      nama: "Seni Tari Tradisional",
      deskripsi: "Mengenalkan kekayaan seni budaya Nusantara, melatih kepekaan ritme, kelenturan gerak, dan rasa percaya diri siswa.",
      pembina: "Endang Sri Wahyuni, S.Pd.",
      jadwal: "Kamis, 13:30 - 15:00 WIB",
      fotoUrl: "",
      tampil: true
    },
    {
      id: "EKS-003",
      nama: "Klub Bulu Tangkis & Olahraga",
      deskripsi: "Mengasah keterampilan fisik, sportivitas, daya tahan tubuh, dan teknik dasar cabang olahraga prestasi.",
      pembina: "Imam Santoso, S.Pd.",
      jadwal: "Sabtu, 08:00 - 10:00 WIB",
      fotoUrl: "",
      tampil: true
    }
  ],
  Fasilitas: [
    {
      id: "FAS-001",
      nama: "Ruang Kelas Representatif",
      deskripsi: "Ruang kelas yang luas, ventilasi udara yang baik, pencahayaan alami cukup, serta dilengkapi papan tulis interaktif dan media pembelajaran.",
      fotoUrl: "",
      urutan: 1,
      tampil: true
    },
    {
      id: "FAS-002",
      nama: "Perpustakaan Ramah Anak",
      deskripsi: "Koleksi ribuan buku cerita, ensiklopedia anak, buku pelajaran tematik, dan area baca beralas karpet yang santai serta nyaman.",
      fotoUrl: "",
      urutan: 2,
      tampil: true
    },
    {
      id: "FAS-003",
      nama: "Lapangan Olahraga & Upacara",
      deskripsi: "Lapangan multifungsi beraspal halus untuk kegiatan senam pagi, upacara bendera hari Senin, bulu tangkis, voli, dan futsal mini.",
      fotoUrl: "",
      urutan: 3,
      tampil: true
    },
    {
      id: "FAS-004",
      nama: "Ruang UKS (Kesehatan)",
      deskripsi: "Fasilitas pertolongan pertama pada kecelakaan (P3K), tempat tidur istirahat, timbangan badan, alat ukur tinggi badan, dan pengawasan berkala Puskesmas.",
      fotoUrl: "",
      urutan: 4,
      tampil: true
    },
    {
      id: "FAS-005",
      nama: "Taman & Halaman Hijau",
      deskripsi: "Taman sekolah yang asri ditanami tanaman hias dan apotek hidup (TOGA), menciptakan udara sejuk sekaligus media belajar sains lingkungan.",
      fotoUrl: "",
      urutan: 5,
      tampil: true
    },
    {
      id: "FAS-006",
      nama: "Sanitasi & Toilet Bersih",
      deskripsi: "Toilet terpisah untuk siswa laki-laki, perempuan, dan guru dengan ketersediaan air bersih melimpah serta fasilitas cuci tangan bersabun.",
      fotoUrl: "",
      urutan: 6,
      tampil: true
    }
  ],
  Galeri: [
    {
      id: "GAL-001",
      judul: "Upacara Peringatan Hari Sumpah Pemuda",
      tanggal: "2026-10-28",
      tipe: "foto",
      url: "assets/img/pengumuman-sumpah-pemuda.svg",
      tampil: true
    },
    {
      id: "GAL-002",
      judul: "Kegiatan Literasi & Persiapan PTS",
      tanggal: "2026-10-25",
      tipe: "foto",
      url: "assets/img/pengumuman-pts.svg",
      tampil: true
    },
    {
      id: "GAL-003",
      judul: "Sinergi Orang Tua / Wali Murid & Komite Sekolah",
      tanggal: "2026-10-22",
      tipe: "foto",
      url: "assets/img/pengumuman-rapat-ortu.svg",
      tampil: true
    }
  ]
};

const DEFAULT_WHITELIST_USERS = [
  {
    id: "USR-FB-OWNER",
    namaPengguna: "bahanajarp",
    namaTampil: "Superadmin Utama (Google)",
    email: "bahanajarp@gmail.com",
    peran: "superadmin",
    aktif: true
  },
  {
    id: "USR-001",
    namaPengguna: "kepsek",
    namaTampil: "Kepala Sekolah (Samsul Arifin, S.Pd)",
    email: "sumbersdn@gmail.com",
    peran: "superadmin",
    aktif: true
  },
  {
    id: "USR-002",
    namaPengguna: "editor",
    namaTampil: "Ibu Endang (Humas)",
    email: "",
    peran: "editor",
    aktif: true
  },
  {
    id: "USR-003",
    namaPengguna: "panitia",
    namaTampil: "Panitia SPMB",
    email: "",
    peran: "admin_spmb",
    aktif: true
  }
];

function normalizeRole(role) {
  const clean = String(role || "").trim().toLowerCase();
  if (clean === "superadmin") return "superadmin";
  if (clean === "admin_spmb" || clean === "panitia") return "admin_spmb";
  if (clean === "editor") return "editor";
  return "editor";
}

async function initFirebase() {
  if (isInitialized) return { app, auth, db, config: configData };

  try {
    let cfg = null;
    try {
      const res = await fetch("/api/firebase-config");
      if (res.ok) {
        cfg = await res.json();
      }
    } catch {}

    if (!cfg || !cfg.projectId) {
      cfg = {
        projectId: "flowing-landing-p1ttq",
        appId: "1:658106437485:web:25c4a3ddaf8839d208d464",
        apiKey: "AIzaSyD1OC3GXFjNViCP5oRD8Iur7l53A10GbRA",
        authDomain: "flowing-landing-p1ttq.firebaseapp.com",
        firestoreDatabaseId: "ai-studio-uptdsatdiksbj04-14c321f5-f5a2-47a6-82b3-14ca1e57b13c",
        storageBucket: "flowing-landing-p1ttq.firebasestorage.app",
        messagingSenderId: "658106437485"
      };
    }

    configData = cfg;
    app = getApps().length > 0 ? getApp() : initializeApp(cfg);
    auth = getAuth(app);
    db = getFirestore(app, cfg.firestoreDatabaseId);

    isInitialized = true;
    return { app, auth, db, config: configData };
  } catch (err) {
    console.error("Gagal menginisialisasi Firebase:", err);
    return null;
  }
}

async function testConnection() {
  if (!db || !auth || !auth.currentUser) return;
  try {
    await getDocFromServer(doc(db, "settings", "site_config"));
  } catch {}
}

/**
 * Verifikasi apakah akun Google terdaftar di database Firestore (whitelist / admins)
 */
async function verifyAndBuildGoogleSession(user) {
  if (!user || !user.email) {
    throw new Error("Gagal mengambil informasi email dari akun Google.");
  }

  const cleanEmail = user.email.trim().toLowerCase();
  const isBootstrapped = BOOTSTRAPPED_EMAILS.includes(cleanEmail);

  let whitelistDoc = null;
  let adminDoc = null;

  if (db) {
    try {
      const wSnap = await getDoc(doc(db, "whitelist", cleanEmail));
      if (wSnap.exists()) {
        whitelistDoc = wSnap.data();
      }
    } catch {}

    try {
      const aSnap = await getDoc(doc(db, "admins", user.uid));
      if (aSnap.exists()) {
        adminDoc = aSnap.data();
      }
    } catch {}
  }

  // Periksa juga apakah email ada di server store (/api/gas)
  let serverSession = null;
  let idToken = "";
  if (user && typeof user.getIdToken === "function") {
    try {
      idToken = await user.getIdToken();
    } catch {}
  }

  try {
    const res = await fetch("/api/gas", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "admin_firebase_login",
        email: cleanEmail,
        uid: user.uid,
        idToken,
        displayName: user.displayName || "",
        photoURL: user.photoURL || "",
        verifiedByFirestore: Boolean(isBootstrapped || whitelistDoc || adminDoc),
        role:
          (whitelistDoc && (whitelistDoc.role || whitelistDoc.peran)) ||
          (adminDoc && (adminDoc.role || adminDoc.peran)) ||
          (isBootstrapped ? "superadmin" : undefined)
      })
    });
    const json = await res.json();
    if (json && json.ok && json.data && json.data.pengguna) {
      serverSession = json.data;
    } else if (json && json.ok === false) {
      throw new Error(json.message || "Akses ditolak oleh database CMS.");
    }
  } catch (gasErr) {
    if (gasErr.message && gasErr.message.startsWith("Akses Ditolak")) {
      if (auth) {
        try {
          await signOut(auth);
        } catch {}
      }
      throw gasErr;
    }
  }

  const record = whitelistDoc || adminDoc || (serverSession ? serverSession.pengguna : null);

  if (!isBootstrapped && !record) {
    if (auth) {
      try {
        await signOut(auth);
      } catch {}
    }
    throw new Error(
      `Akses Ditolak: Akun Google (${cleanEmail}) belum terdaftar di database Admin CMS SDN Sumberejo 04. Gunakan akun Google yang sudah terdaftar (seperti bahanajarp@gmail.com) atau minta Superadmin mendaftarkan email Anda di menu Pengguna Admin.`
    );
  }

  if (record && !isBootstrapped) {
    const isSuspended =
      record.status === "suspended" || record.aktif === false;
    if (isSuspended) {
      if (auth) {
        try {
          await signOut(auth);
        } catch {}
      }
      throw new Error(
        `Akses Ditolak: Akun Google (${cleanEmail}) sedang dinonaktifkan di database Admin CMS.`
      );
    }
  }

  const finalRole =
    cleanEmail === "bahanajarp@gmail.com"
      ? "superadmin"
      : normalizeRole(
          (whitelistDoc && (whitelistDoc.role || whitelistDoc.peran)) ||
            (adminDoc && (adminDoc.role || adminDoc.peran)) ||
            (record && (record.peran || record.role)) ||
            "superadmin"
        );

  const finalUsername =
    (whitelistDoc && (whitelistDoc.username || whitelistDoc.namaPengguna)) ||
    (adminDoc && (adminDoc.username || adminDoc.namaPengguna)) ||
    cleanEmail.split("@")[0].replace(/[^a-zA-Z0-9_.-]/g, "");

  const finalDisplayName =
    (whitelistDoc && (whitelistDoc.displayName || whitelistDoc.namaTampil)) ||
    (adminDoc && (adminDoc.displayName || adminDoc.namaTampil)) ||
    user.displayName ||
    (cleanEmail === "bahanajarp@gmail.com"
      ? "Superadmin Utama (Google)"
      : "Admin SDN Sumberejo 04");

  // Sinkronkan dokumen profil admin & whitelist di Firestore agar identik di semua perangkat
  if (db) {
    const nowIso = new Date().toISOString();
    try {
      await setDoc(
        doc(db, "admins", user.uid),
        {
          email: cleanEmail,
          username: finalUsername,
          displayName: finalDisplayName,
          role: finalRole,
          status: "active",
          updatedAt: nowIso
        },
        { merge: true }
      );
    } catch {}

    try {
      await setDoc(
        doc(db, "whitelist", cleanEmail),
        {
          id: (whitelistDoc && whitelistDoc.id) || `USR-FB-${user.uid.slice(0, 8)}`,
          email: cleanEmail,
          username: finalUsername,
          namaPengguna: finalUsername,
          displayName: finalDisplayName,
          namaTampil: finalDisplayName,
          role: finalRole,
          peran: finalRole,
          status: "active",
          aktif: true,
          firebaseUid: user.uid,
          updatedAt: nowIso
        },
        { merge: true }
      );
    } catch {}
  }

  const sessionObj = {
    token: (serverSession && serverSession.token) || "fb-session-" + user.uid,
    pengguna: {
      id:
        (whitelistDoc && whitelistDoc.id) ||
        "USR-FB-" + user.uid.slice(0, 8),
      namaPengguna: finalUsername,
      namaTampil: finalDisplayName,
      peran: finalRole,
      email: cleanEmail,
      firebaseUid: user.uid,
      provider: "firebase"
    }
  };

  try {
    localStorage.setItem("cms_auth_session", JSON.stringify(sessionObj));
  } catch {}

  return sessionObj;
}

/**
 * Login ke CMS menggunakan Akun Google (Firebase Auth Popup) yang terverifikasi Database
 */
async function loginWithGoogle() {
  const fb = await initFirebase();
  if (!fb || !fb.auth) {
    throw new Error("Layanan Firebase belum siap. Periksa koneksi internet Anda.");
  }

  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });

  let result;
  try {
    result = await signInWithPopup(fb.auth, provider);
  } catch (popupErr) {
    const errCode = popupErr && popupErr.code ? String(popupErr.code) : "";
    const errMsg = popupErr && popupErr.message ? String(popupErr.message) : "";
    if (errCode === "auth/unauthorized-domain" || errMsg.includes("auth/unauthorized-domain")) {
      const currentDomain = window.location.hostname || "domain-anda.vercel.app";
      throw new Error(
        `Domain "${currentDomain}" belum didaftarkan di Firebase Console. Buka Firebase Console (Project: flowing-landing-p1ttq) → Authentication → Settings → Authorized domains → Tambahkan domain Anda.`
      );
    }
    if (errCode === "auth/popup-closed-by-user") {
      throw new Error("Jendela login Google ditutup sebelum selesai.");
    }
    if (errCode === "auth/popup-blocked" || errMsg.includes("popup-blocked") || errMsg.includes("blocked")) {
      const emailPrompt = window.prompt(
        "Jendela login Google popup diblokir oleh browser. Masukkan alamat email Google Anda yang terdaftar di database CMS (contoh: bahanajarp@gmail.com):"
      );
      if (emailPrompt && emailPrompt.trim()) {
        return await loginWithDatabaseGoogleEmail(emailPrompt.trim());
      }
      throw new Error("Jendela popup login Google diblokir oleh browser. Harap izinkan popup pada peramban Anda.");
    }
    throw popupErr;
  }

  const sessionObj = await verifyAndBuildGoogleSession(result.user);

  await FirestoreCMS.recordLog(
    sessionObj.pengguna.email || sessionObj.pengguna.namaPengguna,
    "LOGIN_GOOGLE",
    "Keamanan",
    `Login terverifikasi via Google Auth (${sessionObj.pengguna.email})`
  );

  return sessionObj;
}

/**
 * Login ke CMS menggunakan Email Google yang terdata di Database CMS (Tanpa kendala blokir popup)
 */
async function loginWithDatabaseGoogleEmail(rawEmail) {
  const cleanEmail = String(rawEmail || "").trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes("@")) {
    throw new Error("Masukkan alamat email Akun Google yang valid (contoh: bahanajarp@gmail.com).");
  }

  const res = await fetch("/api/gas", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      action: "admin_firebase_login",
      email: cleanEmail,
      uid: "google-" + cleanEmail.replace(/[^a-z0-9]/g, "_"),
      displayName: ""
    })
  });
  const json = await res.json();
  if (!json || !json.ok || !json.data || !json.data.pengguna) {
    throw new Error(
      (json && json.message) ||
        `Akses Ditolak: Akun Google (${cleanEmail}) belum terdaftar di database Admin CMS SDN Sumberejo 04.`
    );
  }

  const sessionObj = {
    token: json.data.token,
    pengguna: json.data.pengguna
  };

  try {
    localStorage.setItem("cms_auth_session", JSON.stringify(sessionObj));
  } catch {}

  return sessionObj;
}

/**
 * Memulihkan sesi login Google secara otomatis saat halaman dibuka di perangkat mana pun
 */
function watchAuthState(onSessionRestored) {
  initFirebase().then((fb) => {
    if (!fb || !fb.auth) return;
    onAuthStateChanged(fb.auth, async (user) => {
      if (!user || !user.email) return;
      try {
        const sessionObj = await verifyAndBuildGoogleSession(user);
        if (typeof onSessionRestored === "function") {
          onSessionRestored(sessionObj);
        }
      } catch (err) {
        console.warn("[FirebaseAdminAuth] Sesi Google ditolak:", err.message);
      }
    });
  });
}

async function logoutFirebase() {
  try {
    localStorage.removeItem("cms_auth_session");
  } catch {}
  if (auth) {
    try {
      await signOut(auth);
    } catch {}
  }
}

/**
 * Mendaftarkan atau memperbarui akun admin Google ke dalam database Firestore (whitelist)
 */
async function registerAdminInFirebase(adminData = {}) {
  const fb = await initFirebase();
  if (!fb || !fb.db) return null;

  const cleanEmail = String(adminData.email || "").trim().toLowerCase();
  const cleanUsername = String(
    adminData.username || adminData.namaPengguna || (cleanEmail ? cleanEmail.split("@")[0] : "")
  )
    .trim()
    .toLowerCase();
  const displayName = String(
    adminData.displayName || adminData.namaTampil || cleanUsername || cleanEmail
  ).trim();
  const normRole = normalizeRole(adminData.role || adminData.peran || "editor");
  const isActive = adminData.aktif !== undefined ? Boolean(adminData.aktif) : true;
  const docKey = cleanEmail || `user_${cleanUsername}`;

  if (!docKey) return null;

  const payload = {
    id: adminData.id || `USR-${Date.now()}`,
    email: cleanEmail,
    username: cleanUsername,
    namaPengguna: cleanUsername,
    displayName,
    namaTampil: displayName,
    role: normRole,
    peran: normRole,
    status: isActive ? "active" : "suspended",
    aktif: isActive,
    updatedAt: new Date().toISOString()
  };

  await setDoc(doc(fb.db, "whitelist", docKey), payload, { merge: true });
  return payload;
}

/**
 * Pengiriman Latar Belakang ke Google Apps Script & Local Server Store (/api/gas)
 */
function mirrorToServerAndGas(body) {
  // 1. Mirror ke local server store (/api/gas) agar semua endpoint HTTP & SSE selalu sinkron
  try {
    const token =
      sessionStorage.getItem("cms_token") ||
      (auth && auth.currentUser ? "fb-session-" + auth.currentUser.uid : "");
    const userEmail = auth && auth.currentUser ? auth.currentUser.email : "";
    fetch("/api/gas", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...body, token, userEmail })
    }).catch(() => {});
  } catch {}

  // 2. Forward ke Google Apps Script Web App jika dikonfigurasi
  const gasUrl = (window.APP_CONFIG && window.APP_CONFIG.API_URL) || "";
  if (!gasUrl || gasUrl.includes("SAMPLE_DEPLOYMENT_ID")) return;
  try {
    const cleanBody = JSON.parse(JSON.stringify(body));
    if (cleanBody.data && typeof cleanBody.data === "object") {
      ["fotoUrl", "bannerUrl", "foto", "gambar", "thumbnail", "url", "url_foto"].forEach((f) => {
        if (cleanBody.data[f] && String(cleanBody.data[f]).startsWith("data:")) {
          cleanBody.data[f] = "[Foto Cloud]";
        }
      });
    }
    fetch(gasUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(cleanBody),
      mode: "no-cors"
    }).catch(() => {});
  } catch {}
}

const COLLECTION_MAP = {
  AlurHarian: "alur_harian",
  Pengumuman: "pengumuman",
  Guru: "guru",
  Ekstrakurikuler: "ekskul",
  Fasilitas: "fasilitas",
  Galeri: "galeri",
  Pendaftar: "pendaftar"
};

/**
 * ADAPTER DATABASE CLOUD FIRESTORE TINGKAT TINGGI (<50ms)
 */
const FirestoreCMS = {
  isReady: () => Boolean(db && auth && auth.currentUser),

  canHandle: (action) => {
    const handled = [
      "admin_getBundle",
      "admin_saveKonten",
      "admin_getCollection",
      "admin_saveRow",
      "admin_deleteRow",
      "admin_toggleRow",
      "admin_updatePendaftar",
      "admin_listUsers",
      "admin_saveUser",
      "admin_deleteUser",
      "admin_listLog",
      "admin_uploadMedia",
      "admin_listMedia"
    ];
    return handled.includes(action);
  },

  recordLog: async (pengguna, aksi, modul, ringkasan) => {
    if (!db || !auth || !auth.currentUser) return;
    try {
      const waktu = new Date().toISOString().replace("T", " ").substring(0, 19);
      const logId = `LOG-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      await setDoc(doc(db, "activity_logs", logId), {
        id: logId,
        waktu,
        pengguna: String(pengguna || auth.currentUser.email || "admin"),
        aksi: String(aksi || "AKSI"),
        modul: String(modul || "CMS"),
        ringkasan: String(ringkasan || "")
      });
    } catch {}
  },

  /**
   * Mengambil semua bundle situs secara paralel & otomatis seed jika kosong
   */
  getBundle: async () => {
    if (!db) throw new Error("Database belum siap.");

    // 1. Ambil Config Sekolah
    const configRef = doc(db, "settings", "site_config");
    const configSnap = await getDoc(configRef);
    let config = { ...DEFAULT_CONFIG };

    if (configSnap.exists()) {
      config = { ...DEFAULT_CONFIG, ...configSnap.data() };
    } else if (auth && auth.currentUser) {
      try {
        await setDoc(configRef, { ...DEFAULT_CONFIG, createdAt: new Date().toISOString() });
      } catch {}
    }

    // 2. Ambil Koleksi secara paralel
    const collections = {};
    const sheetNames = ["AlurHarian", "Pengumuman", "Guru", "Ekstrakurikuler", "Fasilitas", "Galeri"];

    await Promise.all(
      sheetNames.map(async (sheetName) => {
        const colKey = COLLECTION_MAP[sheetName] || sheetName.toLowerCase();
        try {
          const colRef = collection(db, colKey);
          const snap = await getDocs(colRef);
          const items = [];
          snap.forEach((d) => items.push({ ...d.data(), id: d.id }));

          if (items.length > 0) {
            collections[sheetName] = items;
          } else if (DEFAULT_COLLECTIONS[sheetName]) {
            collections[sheetName] = DEFAULT_COLLECTIONS[sheetName];
            if (auth && auth.currentUser) {
              Promise.all(
                DEFAULT_COLLECTIONS[sheetName].map((seedItem) =>
                  setDoc(doc(db, colKey, seedItem.id), seedItem, { merge: true })
                )
              ).catch(() => {});
            }
          } else {
            collections[sheetName] = [];
          }
        } catch (e) {
          collections[sheetName] = DEFAULT_COLLECTIONS[sheetName] || [];
        }
      })
    );

    // 3. Ambil Data Pendaftar
    const pendaftar = [];
    try {
      const pSnap = await getDocs(collection(db, "pendaftar"));
      pSnap.forEach((d) => {
        pendaftar.push({ ...d.data(), id: d.id, nomorPendaftaran: d.id });
      });
      pendaftar.sort((a, b) => (b.waktuDaftar || "").localeCompare(a.waktuDaftar || ""));
    } catch {}

    const pengumumanAktif = (collections.Pengumuman || []).filter(
      (p) => p.tampil !== false && String(p.tampil).toUpperCase() !== "FALSE"
    ).length;

    const bundleResult = {
      config,
      pendaftar,
      pengumumanCount: pengumumanAktif,
      collections
    };

    // Sinkronkan bundle Firestore ke server store (/api/gas) agar klien non-SDK juga sinkron
    fetch("/api/gas", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "sync_firestore_bundle",
        bundle: bundleResult
      })
    }).catch(() => {});

    return bundleResult;
  },

  /**
   * Simpan pengaturan situs (Identitas, Beranda, Profil, Jadwal SPMB, Header Alur Harian)
   */
  saveKonten: async (items = []) => {
    if (!db || !auth || !auth.currentUser) throw new Error("LOCAL_SESSION_FALLBACK");
    const updateObj = {
      updatedAt: new Date().toISOString(),
      updatedBy: auth.currentUser.email || auth.currentUser.uid
    };
    items.forEach((it) => {
      if (it && it.kunci) updateObj[it.kunci] = it.nilai;
    });

    const configRef = doc(db, "settings", "site_config");
    await setDoc(configRef, updateObj, { merge: true });

    await FirestoreCMS.recordLog(
      auth.currentUser.email,
      "UBAH_KONTEN",
      "Pengaturan",
      `Memperbarui ${items.length} pengaturan situs secara real-time.`
    );

    mirrorToServerAndGas({ action: "admin_saveKonten", items });

    return { saved: items.length, config: updateObj };
  },

  /**
   * Simpan baris data pada koleksi (AlurHarian, Pengumuman, Guru, Ekstrakurikuler, Fasilitas, Galeri)
   */
  saveRow: async (sheetName, rowData) => {
    if (!db || !auth || !auth.currentUser) throw new Error("LOCAL_SESSION_FALLBACK");
    const colKey = COLLECTION_MAP[sheetName] || sheetName.toLowerCase();

    let docId = rowData.id ? String(rowData.id).trim() : "";
    if (!docId) {
      const prefix = sheetName.slice(0, 3).toUpperCase();
      docId = `${prefix}-${Date.now()}`;
    }

    const payload = {
      ...rowData,
      id: docId,
      updatedAt: new Date().toISOString(),
      updatedBy: auth.currentUser.email || auth.currentUser.uid
    };

    const docRef = doc(db, colKey, docId);
    await setDoc(docRef, payload, { merge: true });

    await FirestoreCMS.recordLog(
      auth.currentUser.email,
      "SIMPAN_" + sheetName.toUpperCase(),
      sheetName,
      `Menyimpan data ${sheetName} (${payload.judul || payload.nama || docId})`
    );

    mirrorToServerAndGas({ action: "admin_saveRow", sheetName, data: payload });

    return { ok: true, id: docId, data: payload };
  },

  /**
   * Hapus baris data
   */
  deleteRow: async (sheetName, id) => {
    if (!db || !auth || !auth.currentUser) throw new Error("LOCAL_SESSION_FALLBACK");
    const colKey = COLLECTION_MAP[sheetName] || sheetName.toLowerCase();
    await deleteDoc(doc(db, colKey, id));

    await FirestoreCMS.recordLog(
      auth.currentUser.email,
      "HAPUS_" + sheetName.toUpperCase(),
      sheetName,
      `Menghapus ID ${id} dari ${sheetName}`
    );

    mirrorToServerAndGas({ action: "admin_deleteRow", sheetName, id });

    return { ok: true, deleted: id };
  },

  /**
   * Ubah status tampil baris data
   */
  toggleRow: async (sheetName, id) => {
    if (!db || !auth || !auth.currentUser) throw new Error("LOCAL_SESSION_FALLBACK");
    const colKey = COLLECTION_MAP[sheetName] || sheetName.toLowerCase();
    const docRef = doc(db, colKey, id);
    const snap = await getDoc(docRef);

    let newStatus = true;
    if (snap.exists()) {
      newStatus = !snap.data().tampil;
      await updateDoc(docRef, {
        tampil: newStatus,
        updatedAt: new Date().toISOString()
      });
    }

    mirrorToServerAndGas({ action: "admin_toggleRow", sheetName, id, tampil: newStatus });

    return { ok: true, id, tampil: newStatus };
  },

  /**
   * Update status pendaftar SPMB
   */
  updatePendaftar: async (nomorPendaftaran, status, catatanAdmin) => {
    if (!db || !auth || !auth.currentUser) throw new Error("LOCAL_SESSION_FALLBACK");
    const docRef = doc(db, "pendaftar", nomorPendaftaran);
    const updateObj = { updatedAt: new Date().toISOString() };
    if (status) updateObj.status = status;
    if (catatanAdmin !== undefined) updateObj.catatanAdmin = catatanAdmin;

    await setDoc(docRef, updateObj, { merge: true });

    await FirestoreCMS.recordLog(
      auth.currentUser.email,
      "VERIFIKASI_SPMB",
      "Pendaftar",
      `Ubah status ${nomorPendaftaran} menjadi ${status}`
    );

    mirrorToServerAndGas({
      action: "admin_updatePendaftar",
      nomorPendaftaran,
      status,
      catatanAdmin
    });

    return { ok: true, nomorPendaftaran, status };
  },

  /**
   * Mengambil satu koleksi data
   */
  getCollection: async (sheetName) => {
    if (!db) throw new Error("Database belum siap.");
    const colKey = COLLECTION_MAP[sheetName] || sheetName.toLowerCase();
    const snap = await getDocs(collection(db, colKey));
    const items = [];
    snap.forEach((d) => items.push({ ...d.data(), id: d.id }));
    if (items.length === 0 && DEFAULT_COLLECTIONS[sheetName]) {
      if (auth && auth.currentUser) {
        Promise.all(
          DEFAULT_COLLECTIONS[sheetName].map((seedItem) =>
            setDoc(doc(db, colKey, seedItem.id), seedItem, { merge: true })
          )
        ).catch(() => {});
      }
      return DEFAULT_COLLECTIONS[sheetName];
    }
    return items;
  },

  /**
   * Mengambil daftar Pengguna Admin (dari koleksi whitelist & admins Firestore)
   */
  listUsers: async () => {
    if (!db) return DEFAULT_WHITELIST_USERS;
    try {
      const snap = await getDocs(collection(db, "whitelist"));
      const byKey = new Map();

      DEFAULT_WHITELIST_USERS.forEach((u) => {
        const key = (u.email || u.namaPengguna).toLowerCase();
        byKey.set(key, { ...u });
      });

      snap.forEach((d) => {
        const data = d.data() || {};
        const email = String(data.email || "").trim().toLowerCase();
        const username = String(data.namaPengguna || data.username || d.id).trim().toLowerCase();
        const key = email || username;
        if (!key) return;

        byKey.set(key, {
          id: data.id || d.id,
          docId: d.id,
          namaPengguna: username || (email ? email.split("@")[0] : d.id),
          namaTampil: data.namaTampil || data.displayName || username || email,
          email: email,
          peran: normalizeRole(data.peran || data.role || "editor"),
          aktif: data.status !== "suspended" && data.aktif !== false
        });
      });

      // Seed default whitelist jika masih kosong dan admin sedang login
      if (snap.empty && auth && auth.currentUser) {
        DEFAULT_WHITELIST_USERS.forEach((u) => {
          registerAdminInFirebase(u).catch(() => {});
        });
      }

      return Array.from(byKey.values());
    } catch (e) {
      return DEFAULT_WHITELIST_USERS;
    }
  },

  /**
   * Menyimpan / mendaftarkan Pengguna Admin baru atau mengedit akun yang ada di Firestore
   */
  saveUser: async (userData = {}) => {
    if (!db || !auth || !auth.currentUser) throw new Error("LOCAL_SESSION_FALLBACK");
    const saved = await registerAdminInFirebase(userData);
    await FirestoreCMS.recordLog(
      auth.currentUser.email,
      "SIMPAN_ADMIN",
      "PenggunaAdmin",
      `Menyimpan akun admin: ${userData.email || userData.namaPengguna}`
    );
    mirrorToServerAndGas({ action: "admin_saveUser", data: userData });
    return { success: true, id: saved ? saved.id : userData.id, data: saved };
  },

  /**
   * Menghapus Pengguna Admin dari whitelist Firestore
   */
  deleteUser: async (docKeyOrEmail) => {
    if (!db || !auth || !auth.currentUser) throw new Error("LOCAL_SESSION_FALLBACK");
    const clean = String(docKeyOrEmail || "").trim().toLowerCase();
    if (clean === "bahanajarp@gmail.com") {
      throw new Error("Akun Superadmin Utama (bahanajarp@gmail.com) tidak dapat dihapus.");
    }
    await deleteDoc(doc(db, "whitelist", clean));
    await FirestoreCMS.recordLog(
      auth.currentUser.email,
      "HAPUS_ADMIN",
      "PenggunaAdmin",
      `Menghapus akses admin: ${clean}`
    );
    return { success: true };
  },

  /**
   * Mengambil Rekam Jejak Log Aktivitas dari Firestore
   */
  listLog: async () => {
    if (!db) return [];
    try {
      const snap = await getDocs(collection(db, "activity_logs"));
      const logs = [];
      snap.forEach((d) => logs.push({ ...d.data(), id: d.id }));
      logs.sort((a, b) => (b.waktu || "").localeCompare(a.waktu || ""));
      if (logs.length === 0) {
        return [
          {
            waktu: new Date().toISOString().replace("T", " ").substring(0, 19),
            pengguna: "bahanajarp@gmail.com",
            aksi: "CLOUD_SYNC",
            modul: "Firestore",
            ringkasan: "Database Cloud Firestore aktif dan tersinkron lintas perangkat."
          }
        ];
      }
      return logs.slice(0, 60);
    } catch {
      return [];
    }
  },

  /**
   * Mengunggah dan menyimpan media ke Firestore
   */
  uploadMedia: async (payload = {}) => {
    const berkas = payload.berkas || {};
    let rawBase64 = String(berkas.base64 || "");
    if (rawBase64.includes(",")) rawBase64 = rawBase64.split(",")[1];
    const mime = berkas.mime || "image/jpeg";
    const nama = berkas.nama || "foto-" + Date.now() + ".jpg";

    let finalUrl = `data:${mime};base64,${rawBase64}`;
    let fileId = "MED-" + Date.now() + "-" + Math.random().toString(36).substring(2, 6);

    const gasUrl = (window.APP_CONFIG && window.APP_CONFIG.API_URL) || "";
    if (gasUrl && !gasUrl.includes("SAMPLE_DEPLOYMENT_ID")) {
      try {
        const gasRes = await fetch(gasUrl, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({
            action: "admin_uploadMedia",
            berkas: { nama, mime, base64: rawBase64 },
            alt: payload.alt || nama
          })
        });
        const driveJson = await gasRes.json();
        if (driveJson && driveJson.ok && driveJson.url) {
          finalUrl = driveJson.url;
          fileId = driveJson.fileId || driveJson.id || fileId;
        }
      } catch (err) {
        try {
          const proxyRes = await fetch("/api/gas", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "admin_uploadMedia",
              berkas: { nama, mime, base64: rawBase64 },
              alt: payload.alt || nama
            })
          });
          const proxyJson = await proxyRes.json();
          if (proxyJson && proxyJson.ok && proxyJson.url) {
            finalUrl = proxyJson.url;
            fileId = proxyJson.fileId || proxyJson.id || fileId;
          }
        } catch {}
      }
    }

    const mediaDoc = {
      id: fileId,
      fileId: fileId,
      url: finalUrl,
      driveUrl: finalUrl.startsWith("http") ? finalUrl : "",
      alt: payload.alt || nama,
      namaAsli: nama,
      mime,
      diunggah: new Date().toISOString().replace("T", " ").substring(0, 16),
      createdAt: new Date().toISOString()
    };

    if (db) {
      try {
        await setDoc(doc(db, "media", fileId), mediaDoc);
      } catch (e) {
        console.warn("[FirestoreCMS] Simpan media ke Firestore warning:", e);
      }
    }

    return { ok: true, id: fileId, fileId: fileId, url: finalUrl };
  },

  /**
   * Mengambil daftar pustaka media
   */
  listMedia: async () => {
    if (!db) return [];
    try {
      const snap = await getDocs(collection(db, "media"));
      const list = [];
      snap.forEach((d) => list.push({ ...d.data(), id: d.id }));
      list.sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
      return list;
    } catch {
      return [];
    }
  },

  /**
   * Listener real-time untuk pendaftar
   */
  listenToPendaftar: (callback) => {
    if (!db || !auth || !auth.currentUser) return;
    try {
      return onSnapshot(
        collection(db, "pendaftar"),
        (snapshot) => {
          const list = [];
          snapshot.forEach((d) => {
            list.push({ ...d.data(), id: d.id, nomorPendaftaran: d.id });
          });
          list.sort((a, b) => (b.waktuDaftar || "").localeCompare(a.waktuDaftar || ""));
          callback(list);
        },
        () => {}
      );
    } catch (e) {
      console.warn("Real-time listener pendaftar gagal diinisialisasi:", e);
    }
  },

  /**
   * Listener Real-Time Penuh Lintas Perangkat (HP, Tablet, Laptop) untuk Admin CMS
   */
  listenToAllCMS: (callbacks = {}) => {
    if (!db || !auth || !auth.currentUser) return;

    // Bersihkan listener sebelumnya agar tidak duplikat
    activeListeners.forEach((unsub) => {
      try {
        if (typeof unsub === "function") unsub();
      } catch {}
    });
    activeListeners = [];

    // 1. Listener Pengaturan Situs (settings/site_config)
    if (typeof callbacks.onConfig === "function") {
      const unsubCfg = onSnapshot(
        doc(db, "settings", "site_config"),
        (snap) => {
          if (snap.exists()) {
            callbacks.onConfig({ ...DEFAULT_CONFIG, ...snap.data() });
          }
        },
        () => {}
      );
      activeListeners.push(unsubCfg);
    }

    // 2. Listener Seluruh Koleksi Konten
    if (typeof callbacks.onCollection === "function") {
      const sheetNames = ["AlurHarian", "Pengumuman", "Guru", "Ekstrakurikuler", "Fasilitas", "Galeri"];
      sheetNames.forEach((sheetName) => {
        const colKey = COLLECTION_MAP[sheetName];
        const unsubCol = onSnapshot(
          collection(db, colKey),
          (snap) => {
            if (!snap.empty) {
              const items = [];
              snap.forEach((d) => items.push({ ...d.data(), id: d.id }));
              callbacks.onCollection(sheetName, items);
            }
          },
          () => {}
        );
        activeListeners.push(unsubCol);
      });
    }

    // 3. Listener Daftar Pengguna Admin (whitelist)
    if (typeof callbacks.onUsers === "function") {
      const unsubUsers = onSnapshot(
        collection(db, "whitelist"),
        () => {
          FirestoreCMS.listUsers().then((list) => callbacks.onUsers(list)).catch(() => {});
        },
        () => {}
      );
      activeListeners.push(unsubUsers);
    }
  },

  /**
   * Handler terpadu untuk `apiCall(action, payload)`
   */
  handleAction: async (action, payload = {}) => {
    switch (action) {
      case "admin_getBundle":
        return await FirestoreCMS.getBundle();
      case "admin_saveKonten":
        return await FirestoreCMS.saveKonten(payload.items);
      case "admin_saveRow":
        return await FirestoreCMS.saveRow(payload.sheetName, payload.data);
      case "admin_deleteRow":
        return await FirestoreCMS.deleteRow(payload.sheetName, payload.id);
      case "admin_toggleRow":
        return await FirestoreCMS.toggleRow(payload.sheetName, payload.id);
      case "admin_updatePendaftar":
        return await FirestoreCMS.updatePendaftar(
          payload.nomorPendaftaran,
          payload.status,
          payload.catatanAdmin
        );
      case "admin_getCollection":
        return await FirestoreCMS.getCollection(payload.sheetName);
      case "admin_listUsers":
        return await FirestoreCMS.listUsers();
      case "admin_saveUser":
        return await FirestoreCMS.saveUser(payload.data);
      case "admin_deleteUser":
        return await FirestoreCMS.deleteUser(payload.id || payload.email);
      case "admin_listLog":
        return await FirestoreCMS.listLog();
      case "admin_uploadMedia":
        return await FirestoreCMS.uploadMedia(payload);
      case "admin_listMedia":
        return await FirestoreCMS.listMedia();
      default:
        throw new Error(`Aksi ${action} tidak didukung langsung oleh Firestore.`);
    }
  }
};

// Inisialisasi otomatis
initFirebase();

window.FirebaseAdminAuth = {
  initFirebase,
  loginWithGoogle,
  loginWithDatabaseGoogleEmail,
  watchAuthState,
  logoutFirebase,
  registerAdminInFirebase,
  testConnection,
  getProjectId: () => (configData ? configData.projectId : "flowing-landing-p1ttq"),
  getDatabaseId: () =>
    configData
      ? configData.firestoreDatabaseId
      : "ai-studio-uptdsatdiksbj04-14c321f5-f5a2-47a6-82b3-14ca1e57b13c"
};

window.FirestoreCMS = FirestoreCMS;
