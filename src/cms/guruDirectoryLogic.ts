export type GuruCategoryKey = "semua" | "guru_kelas" | "guru_mapel" | "tendik";

export interface GuruItem {
  id?: string;
  nama: string;
  jabatan: string;
  kategori?: string;
  fotoUrl?: string;
  urutan?: number;
  tampil?: boolean;
}

export interface ParsedGuruRole {
  primaryRole: string;
  extraRole: string | null;
  category: Exclude<GuruCategoryKey, "semua"> | "pimpinan";
  categoryLabel: string;
}

/**
 * Extracts up to 2 clean initials from a teacher's name, ignoring academic titles/degrees.
 */
export function getGuruInitials(nama: string): string {
  if (!nama || typeof nama !== "string") return "G";
  // Strip academic titles after comma or common degree tokens
  const beforeComma = nama.split(",")[0].trim();
  const cleaned = beforeComma
    .replace(/\b(Drs?|Ir|H|Hj|S\.Pd(\.SD|\.I)?|M\.Pd|S\.Ag|S\.Kom|A\.Ma)\b\.?/gi, "")
    .trim();

  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length === 0) return nama.trim().charAt(0).toUpperCase() || "G";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0].charAt(0) + words[1].charAt(0)).toUpperCase();
}

/**
 * Classifies a Guru entry into 'pimpinan' | 'guru_kelas' | 'guru_mapel' | 'tendik'
 * based on explicit `kategori` or `jabatan` text.
 */
export function classifyGuruCategory(
  guru: Pick<GuruItem, "jabatan" | "kategori" | "nama">
): Exclude<GuruCategoryKey, "semua"> | "pimpinan" {
  const rawKat = String(guru?.kategori || "").toLowerCase().trim();
  const rawJabatan = String(guru?.jabatan || "").toLowerCase().trim();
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

  // Default fallback for generic "Guru"
  return "guru_kelas";
}

/**
 * Splits compound roles like "Guru Kelas 2 & Pembina Pramuka" into primaryRole and extraRole
 * so cards stay compact and visually balanced.
 */
export function parseGuruRoleDetails(guru: Pick<GuruItem, "jabatan" | "kategori" | "nama">): ParsedGuruRole {
  const rawJabatan = String(guru?.jabatan || "Pendidik").trim();
  const category = classifyGuruCategory(guru);

  let categoryLabel = "Guru Kelas";
  if (category === "pimpinan") categoryLabel = "Pimpinan Sekolah";
  else if (category === "guru_mapel") categoryLabel = "Guru Mapel";
  else if (category === "tendik") categoryLabel = "Tenaga Kependidikan";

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

/**
 * Separates the primary leadership (Kepala Sekolah) from the rest of the staff list.
 */
export function partitionGuruLeadershipAndStaff(list: GuruItem[]): {
  leader: GuruItem | null;
  staff: GuruItem[];
} {
  if (!Array.isArray(list) || list.length === 0) {
    return { leader: null, staff: [] };
  }

  const visible = list.filter((g) => g && g.tampil !== false);
  const leaderIdx = visible.findIndex((g) => classifyGuruCategory(g) === "pimpinan");

  if (leaderIdx === -1) {
    return { leader: null, staff: visible };
  }

  const leader = visible[leaderIdx];
  const staff = visible.filter((_, idx) => idx !== leaderIdx);
  return { leader, staff };
}

/**
 * Filters staff list by selected category tab.
 */
export function filterGuruByCategory(staff: GuruItem[], category: GuruCategoryKey): GuruItem[] {
  if (!Array.isArray(staff)) return [];
  if (!category || category === "semua") return staff;
  return staff.filter((item) => classifyGuruCategory(item) === category);
}

/**
 * Computes counts per filter category for the educator staff list.
 */
export function computeGuruCategoryCounts(staff: GuruItem[]): Record<GuruCategoryKey, number> {
  const counts: Record<GuruCategoryKey, number> = {
    semua: 0,
    guru_kelas: 0,
    guru_mapel: 0,
    tendik: 0
  };

  if (!Array.isArray(staff)) return counts;

  for (const item of staff) {
    const cat = classifyGuruCategory(item);
    if (cat === "pimpinan") continue;
    counts.semua += 1;
    if (cat in counts) {
      counts[cat as Exclude<GuruCategoryKey, "semua">] += 1;
    }
  }

  return counts;
}
