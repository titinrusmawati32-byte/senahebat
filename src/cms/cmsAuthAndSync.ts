/**
 * Pure, decoupled logic for Admin CMS Firebase Google Authentication,
 * UID Permanent Identity Resolution, Migration, and Cross-Device Sync
 * SD Negeri Sumberejo 04 Ambulu
 */

export const BOOTSTRAPPED_SUPERADMIN_EMAIL = "bahanajarp@gmail.com";
export const OFFICIAL_SCHOOL_EMAIL = "sumbersdn@gmail.com";

export interface UserRecord {
  uid: string;
  email: string;
  nama: string;
  role: "superadmin" | "editor" | "admin_spmb";
  status: "active" | "inactive";
  fotoProfil: string;
  createdAt: string;
  updatedAt: string;
  lastLogin: string;

  // Backward compatibility fields
  id?: string;
  namaPengguna?: string;
  namaTampil?: string;
  peran?: "superadmin" | "editor" | "admin_spmb";
  aktif?: boolean;
  firebaseUid?: string;
}

export interface FirebaseLoginPayload {
  uid: string;
  email: string;
  displayName?: string;
  photoURL?: string;
  emailVerified?: boolean;
}

export interface AuthResolutionResult {
  authorized: boolean;
  reason?: string;
  user?: UserRecord;
  migrated?: boolean;
}

export function normalizeRole(rawRole?: string): "superadmin" | "editor" | "admin_spmb" {
  const clean = String(rawRole || "").trim().toLowerCase();
  if (clean === "superadmin") return "superadmin";
  if (clean === "admin_spmb" || clean === "panitia") return "admin_spmb";
  if (clean === "editor" || clean === "guru") return "editor";
  return "editor";
}

/**
 * Resolves Firebase Google Sign-In identity against database users with UID permanent mapping.
 * 
 * Rules:
 * 1. Cari pengguna berdasarkan Firebase UID.
 * 2. Jika belum ditemukan, lakukan pencocokan email terdaftar untuk proses migrasi akun lama.
 * 3. Jika cocok, hubungkan UID dengan profil lama.
 * 4. Pertahankan seluruh relasi data lama & role.
 * 5. Jika tidak ditemukan, tolak akses dan tampilkan pesan bahwa akun belum terdaftar.
 * 6. Jangan melakukan penggabungan dua akun hanya berdasarkan kesamaan nama.
 * 7. Tolak akun yang statusnya NONAKTIF / inactive / suspended.
 */
export function resolveUserIdentityAndAccess(
  payload: FirebaseLoginPayload,
  userDatabase: UserRecord[],
  timestamp: string = new Date().toISOString()
): AuthResolutionResult {
  const cleanEmail = String(payload.email || "").trim().toLowerCase();
  const cleanUid = String(payload.uid || "").trim();

  if (!cleanEmail || !cleanEmail.includes("@")) {
    return {
      authorized: false,
      reason: "Email akun Google tidak valid."
    };
  }

  if (payload.emailVerified === false) {
    return {
      authorized: false,
      reason: "Email akun Google belum diverifikasi oleh Google."
    };
  }

  // 1. Search by Firebase UID first (primary permanent identity)
  let matchedUser = userDatabase.find(
    (u) =>
      (cleanUid && u.uid === cleanUid) ||
      (cleanUid && u.firebaseUid === cleanUid)
  );

  let migrated = false;

  // 2. If not found by UID, search by registered email for migration
  if (!matchedUser) {
    matchedUser = userDatabase.find(
      (u) => u.email && u.email.trim().toLowerCase() === cleanEmail
    );

    if (matchedUser && cleanUid) {
      // 3. Link Firebase UID with existing profile (migration)
      matchedUser.uid = cleanUid;
      matchedUser.firebaseUid = cleanUid;
      migrated = true;
    }
  }

  const isBootstrapped =
    cleanEmail === BOOTSTRAPPED_SUPERADMIN_EMAIL || cleanEmail === OFFICIAL_SCHOOL_EMAIL;

  // If not found and is bootstrapped owner, initialize default superadmin profile
  if (!matchedUser && isBootstrapped) {
    matchedUser = {
      uid: cleanUid || `uid-${cleanEmail.replace(/[^a-z0-9]/g, "_")}`,
      email: cleanEmail,
      nama: payload.displayName || (cleanEmail === BOOTSTRAPPED_SUPERADMIN_EMAIL ? "Superadmin Utama (Google)" : "Kepala Sekolah"),
      role: "superadmin",
      status: "active",
      fotoProfil: payload.photoURL || "",
      createdAt: timestamp,
      updatedAt: timestamp,
      lastLogin: timestamp,
      id: "USR-FB-OWNER",
      namaPengguna: cleanEmail.split("@")[0],
      namaTampil: payload.displayName || (cleanEmail === BOOTSTRAPPED_SUPERADMIN_EMAIL ? "Superadmin Utama (Google)" : "Kepala Sekolah"),
      peran: "superadmin",
      aktif: true,
      firebaseUid: cleanUid
    };
    userDatabase.unshift(matchedUser);
    migrated = true;
  }

  // 4. Reject unregistered accounts
  if (!matchedUser) {
    return {
      authorized: false,
      reason: `Akses Ditolak: Akun Google (${cleanEmail}) belum terdaftar di database Admin CMS SDN Sumberejo 04. Hubungi Superadmin (${BOOTSTRAPPED_SUPERADMIN_EMAIL}) untuk mendaftarkan akun Anda.`
    };
  }

  // 5. Check if user is suspended / inactive
  const isInactive =
    matchedUser.status === "inactive" ||
    (matchedUser as any).status === "suspended" ||
    matchedUser.aktif === false;

  if (isInactive && cleanEmail !== BOOTSTRAPPED_SUPERADMIN_EMAIL) {
    return {
      authorized: false,
      reason: `Akses Ditolak: Akun Google (${cleanEmail}) sedang berstatus NONAKTIF di database CMS.`
    };
  }

  // 6. Update user metadata without creating duplicate profiles
  matchedUser.lastLogin = timestamp;
  matchedUser.updatedAt = timestamp;
  if (payload.photoURL) {
    matchedUser.fotoProfil = payload.photoURL;
  }
  if (payload.displayName && !matchedUser.nama) {
    matchedUser.nama = payload.displayName;
  }

  // Normalize roles & status
  matchedUser.role = normalizeRole(matchedUser.role || matchedUser.peran);
  matchedUser.peran = matchedUser.role;
  matchedUser.status = "active";
  matchedUser.aktif = true;

  return {
    authorized: true,
    user: matchedUser,
    migrated
  };
}

/**
 * Backward compatibility wrapper for verifyGoogleAdminAccess
 */
export function verifyGoogleAdminAccess(
  email: string,
  uid: string,
  displayName: string,
  whitelistRecords: any[] = [],
  adminRecords: any[] = []
) {
  const combinedDatabase: UserRecord[] = [...whitelistRecords, ...adminRecords].map((u) => ({
    uid: u.uid || u.firebaseUid || "",
    email: u.email || "",
    nama: u.nama || u.displayName || u.namaTampil || "",
    role: normalizeRole(u.role || u.peran),
    status: u.status === "suspended" || u.aktif === false ? "inactive" : "active",
    fotoProfil: u.fotoProfil || "",
    createdAt: u.createdAt || "",
    updatedAt: u.updatedAt || "",
    lastLogin: u.lastLogin || "",
    id: u.id,
    namaPengguna: u.namaPengguna || u.username,
    namaTampil: u.namaTampil || u.displayName,
    peran: normalizeRole(u.role || u.peran),
    aktif: u.status !== "suspended" && u.aktif !== false,
    firebaseUid: u.firebaseUid || u.uid
  }));

  const res = resolveUserIdentityAndAccess(
    { uid, email, displayName, emailVerified: true },
    combinedDatabase
  );

  return {
    authorized: res.authorized,
    reason: res.reason,
    user: res.user
      ? {
          id: res.user.id || `USR-FB-${res.user.uid.slice(0, 8)}`,
          namaPengguna: res.user.namaPengguna || res.user.email.split("@")[0],
          namaTampil: res.user.namaTampil || res.user.nama,
          peran: res.user.peran || res.user.role,
          email: res.user.email,
          firebaseUid: res.user.uid,
          provider: "firebase" as const
        }
      : undefined
  };
}

/**
 * Filters and sorts CMS collection items for pure, deterministic public website display across devices.
 */
export function filterAndSortPublicCollection<T extends Record<string, any>>(
  sheetName: string,
  items: T[] = []
): T[] {
  if (!Array.isArray(items)) return [];

  const visible = items.filter(
    (item) =>
      item &&
      (item.tampil === undefined ||
        item.tampil === true ||
        String(item.tampil).toUpperCase() === "TRUE")
  );

  if (sheetName === "AlurHarian" || sheetName === "Guru" || sheetName === "Fasilitas") {
    return [...visible].sort(
      (a, b) => (Number(a.urutan) || 999) - (Number(b.urutan) || 999)
    );
  }

  if (sheetName === "Pengumuman" || sheetName === "Galeri") {
    return [...visible].sort((a, b) => {
      const tA = new Date(a.tanggal || 0).getTime() || 0;
      const tB = new Date(b.tanggal || 0).getTime() || 0;
      return tB - tA;
    });
  }

  return [...visible];
}
