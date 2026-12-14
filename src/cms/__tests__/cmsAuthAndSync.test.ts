import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  resolveUserIdentityAndAccess,
  verifyGoogleAdminAccess,
  filterAndSortPublicCollection,
  normalizeRole,
  type UserRecord
} from "../cmsAuthAndSync.ts";

describe("CMS Google Database Authentication & UID Permanent Identity", () => {
  it("Test 1: Login using registered Google email (bahanajarp@gmail.com)", () => {
    const db: UserRecord[] = [
      {
        uid: "uid-initial-owner",
        email: "bahanajarp@gmail.com",
        nama: "Superadmin Utama",
        role: "superadmin",
        status: "active",
        fotoProfil: "",
        createdAt: "2026-01-01T00:00:00Z",
        updatedAt: "2026-01-01T00:00:00Z",
        lastLogin: "2026-01-01T00:00:00Z"
      }
    ];

    const res = resolveUserIdentityAndAccess(
      {
        uid: "uid-google-laptop-1",
        email: "bahanajarp@gmail.com",
        displayName: "Superadmin Google",
        emailVerified: true
      },
      db
    );

    assert.equal(res.authorized, true);
    assert.equal(res.user?.role, "superadmin");
    assert.equal(res.user?.email, "bahanajarp@gmail.com");
    assert.equal(res.user?.uid, "uid-google-laptop-1");
  });

  it("Test 2: Login using unregistered Google email is rejected", () => {
    const db: UserRecord[] = [
      {
        uid: "uid-admin-1",
        email: "bahanajarp@gmail.com",
        nama: "Admin Resmi",
        role: "superadmin",
        status: "active",
        fotoProfil: "",
        createdAt: "2026-01-01T00:00:00Z",
        updatedAt: "2026-01-01T00:00:00Z",
        lastLogin: ""
      }
    ];

    const res = resolveUserIdentityAndAccess(
      {
        uid: "uid-stranger-999",
        email: "orang.luar@gmail.com",
        displayName: "Orang Luar",
        emailVerified: true
      },
      db
    );

    assert.equal(res.authorized, false);
    assert.match(res.reason || "", /Akses Ditolak/i);
    assert.match(res.reason || "", /belum terdaftar di database Admin CMS/i);
    assert.equal(db.length, 1, "Must NOT auto-register unauthorized Google users");
  });

  it("Test 3: Login using inactive / suspended account is rejected", () => {
    const db: UserRecord[] = [
      {
        uid: "uid-nonaktif",
        email: "guru.pensiun@gmail.com",
        nama: "Guru Pensiun",
        role: "editor",
        status: "inactive",
        fotoProfil: "",
        createdAt: "2026-01-01T00:00:00Z",
        updatedAt: "2026-01-01T00:00:00Z",
        lastLogin: ""
      }
    ];

    const res = resolveUserIdentityAndAccess(
      {
        uid: "uid-nonaktif",
        email: "guru.pensiun@gmail.com",
        displayName: "Guru Pensiun",
        emailVerified: true
      },
      db
    );

    assert.equal(res.authorized, false);
    assert.match(res.reason || "", /NONAKTIF/i);
  });

  it("Test 4: Login using Admin account retains superadmin role and permissions", () => {
    const db: UserRecord[] = [
      {
        uid: "uid-kepsek-123",
        email: "sumbersdn@gmail.com",
        nama: "Samsul Arifin, S.Pd",
        role: "superadmin",
        status: "active",
        fotoProfil: "",
        createdAt: "2026-01-01T00:00:00Z",
        updatedAt: "2026-01-01T00:00:00Z",
        lastLogin: ""
      }
    ];

    const res = resolveUserIdentityAndAccess(
      {
        uid: "uid-kepsek-123",
        email: "sumbersdn@gmail.com",
        displayName: "Kepala Sekolah",
        emailVerified: true
      },
      db
    );

    assert.equal(res.authorized, true);
    assert.equal(res.user?.role, "superadmin");
  });

  it("Test 5: Login using Guru / Editor account retains editor role", () => {
    const db: UserRecord[] = [
      {
        uid: "uid-guru-endang",
        email: "endang.guru@gmail.com",
        nama: "Endang Sri Wahyuni, S.Pd.",
        role: "editor",
        status: "active",
        fotoProfil: "",
        createdAt: "2026-01-01T00:00:00Z",
        updatedAt: "2026-01-01T00:00:00Z",
        lastLogin: ""
      }
    ];

    const res = resolveUserIdentityAndAccess(
      {
        uid: "uid-guru-endang",
        email: "endang.guru@gmail.com",
        displayName: "Endang Sri Wahyuni",
        emailVerified: true
      },
      db
    );

    assert.equal(res.authorized, true);
    assert.equal(res.user?.role, "editor");
    assert.notEqual(res.user?.role, "superadmin");
  });

  it("Test 6: Cross-device access maps identical UID and data profile without duplicating accounts", () => {
    const db: UserRecord[] = [
      {
        uid: "", // legacy account not yet linked to UID
        email: "guru.andi@gmail.com",
        nama: "Andi Wijaya, S.Pd",
        role: "editor",
        status: "active",
        fotoProfil: "",
        createdAt: "2026-01-15T08:00:00Z",
        updatedAt: "2026-01-15T08:00:00Z",
        lastLogin: ""
      },
      {
        uid: "uid-other-andi",
        email: "andi.lain@gmail.com",
        nama: "Andi Wijaya, S.Pd", // Same name, different email!
        role: "admin_spmb",
        status: "active",
        fotoProfil: "",
        createdAt: "2026-02-01T08:00:00Z",
        updatedAt: "2026-02-01T08:00:00Z",
        lastLogin: ""
      }
    ];

    // Device 1 (School Laptop): Logs in with Google
    const resDev1 = resolveUserIdentityAndAccess(
      {
        uid: "firebase-uid-andi-12345",
        email: "guru.andi@gmail.com",
        displayName: "Andi Google",
        emailVerified: true
      },
      db
    );

    assert.equal(resDev1.authorized, true);
    assert.equal(resDev1.migrated, true);
    assert.equal(resDev1.user?.uid, "firebase-uid-andi-12345");
    assert.equal(db.length, 2, "No duplicate user profile created");

    // Device 2 (Android Phone): Logs in with same Google UID
    const resDev2 = resolveUserIdentityAndAccess(
      {
        uid: "firebase-uid-andi-12345",
        email: "guru.andi@gmail.com",
        displayName: "Andi Phone",
        emailVerified: true
      },
      db
    );

    assert.equal(resDev2.authorized, true);
    assert.equal(resDev2.migrated, false);
    assert.equal(resDev2.user?.uid, "firebase-uid-andi-12345");
    assert.equal(resDev2.user?.email, "guru.andi@gmail.com");
    assert.equal(db.length, 2, "Still exactly 2 profiles, no duplicate created");

    // Must NOT merge with the other user who happens to share the same name
    const otherUser = db.find((u) => u.email === "andi.lain@gmail.com");
    assert.equal(otherUser?.uid, "uid-other-andi");
    assert.equal(otherUser?.role, "admin_spmb");
  });

  it("Test 7: Backward compatibility verifyGoogleAdminAccess preserves whitelist filtering", () => {
    const whitelist = [
      {
        email: "humas@gmail.com",
        username: "humas",
        role: "editor" as const,
        status: "active" as const
      }
    ];
    const res = verifyGoogleAdminAccess(
      "humas@gmail.com",
      "uid-humas-456",
      "Humas SDN 04",
      whitelist,
      []
    );
    assert.equal(res.authorized, true);
    assert.equal(res.user?.peran, "editor");
  });

  it("Test 8: Filters hidden items and sorts public collections deterministically", () => {
    const rawGuru = [
      { id: "G-3", nama: "Guru C", urutan: 3, tampil: true },
      { id: "G-2", nama: "Guru B (Hidden)", urutan: 2, tampil: false },
      { id: "G-1", nama: "Kepala Sekolah", urutan: 1, tampil: true }
    ];
    const publicGuru = filterAndSortPublicCollection("Guru", rawGuru);
    assert.equal(publicGuru.length, 2);
    assert.equal(publicGuru[0].id, "G-1");
    assert.equal(publicGuru[1].id, "G-3");
  });
});
