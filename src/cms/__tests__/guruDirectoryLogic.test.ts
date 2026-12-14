import test from "node:test";
import assert from "node:assert/strict";
import {
  getGuruInitials,
  classifyGuruCategory,
  parseGuruRoleDetails,
  partitionGuruLeadershipAndStaff,
  filterGuruByCategory,
  computeGuruCategoryCounts,
  type GuruItem
} from "../guruDirectoryLogic";

const SAMPLE_CMS_GURU: GuruItem[] = [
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
    id: "GUR-008",
    nama: "Imam Santoso, S.Pd.",
    jabatan: "Guru PJOK & Pembina Olahraga",
    fotoUrl: "",
    urutan: 8,
    tampil: true
  },
  {
    id: "GUR-009",
    nama: "Rina Wulandari, A.Ma.Pust",
    jabatan: "Operator Sekolah & Tata Usaha",
    fotoUrl: "",
    urutan: 9,
    tampil: true
  }
];

test("getGuruInitials strips degrees and returns 2-letter monogram", () => {
  assert.equal(getGuruInitials("Siti Aminah, S.Pd.SD"), "SA");
  assert.equal(getGuruInitials("Ahmad Rofi'i, S.Pd.SD"), "AR");
  assert.equal(getGuruInitials("Endang Sri Wahyuni, S.Pd."), "ES");
  assert.equal(getGuruInitials("SAMSUL ARIFIN, S.Pd"), "SA");
  assert.equal(getGuruInitials("Sukarno"), "SU");
});

test("classifyGuruCategory accurately identifies pimpinan, guru_kelas, guru_mapel, and tendik", () => {
  assert.equal(classifyGuruCategory({ nama: "Samsul", jabatan: "Kepala Sekolah" }), "pimpinan");
  assert.equal(classifyGuruCategory({ nama: "Siti", jabatan: "Guru Kelas 1" }), "guru_kelas");
  assert.equal(classifyGuruCategory({ nama: "Ahmad", jabatan: "Guru Kelas 2 & Pembina Pramuka" }), "guru_kelas");
  assert.equal(classifyGuruCategory({ nama: "Imam", jabatan: "Guru PJOK & Pembina Olahraga" }), "guru_mapel");
  assert.equal(classifyGuruCategory({ nama: "Nur", jabatan: "Guru PAI & Budi Pekerti" }), "guru_mapel");
  assert.equal(classifyGuruCategory({ nama: "Rina", jabatan: "Operator Sekolah & Tata Usaha" }), "tendik");
  assert.equal(classifyGuruCategory({ nama: "Bambang", jabatan: "Penjaga Sekolah" }), "tendik");
});

test("parseGuruRoleDetails splits compound roles into primaryRole and extraRole", () => {
  const simple = parseGuruRoleDetails({ nama: "Siti Aminah", jabatan: "Guru Kelas 1" });
  assert.equal(simple.primaryRole, "Guru Kelas 1");
  assert.equal(simple.extraRole, null);
  assert.equal(simple.category, "guru_kelas");

  const compound = parseGuruRoleDetails({
    nama: "Ahmad Rofi'i",
    jabatan: "Guru Kelas 2 & Pembina Pramuka"
  });
  assert.equal(compound.primaryRole, "Guru Kelas 2");
  assert.equal(compound.extraRole, "Pembina Pramuka");
  assert.equal(compound.categoryLabel, "Guru Kelas");
});

test("partitionGuruLeadershipAndStaff separates Kepala Sekolah from staff grid", () => {
  const { leader, staff } = partitionGuruLeadershipAndStaff(SAMPLE_CMS_GURU);
  assert.ok(leader);
  assert.equal(leader?.nama, "SAMSUL ARIFIN, S.Pd");
  assert.equal(staff.length, 5);
  assert.equal(staff.some((s) => s.nama.includes("SAMSUL")), false);
});

test("filterGuruByCategory and computeGuruCategoryCounts return accurate results", () => {
  const { staff } = partitionGuruLeadershipAndStaff(SAMPLE_CMS_GURU);
  const counts = computeGuruCategoryCounts(staff);
  assert.deepEqual(counts, {
    semua: 5,
    guru_kelas: 3,
    guru_mapel: 1,
    tendik: 1
  });

  assert.equal(filterGuruByCategory(staff, "semua").length, 5);
  assert.equal(filterGuruByCategory(staff, "guru_kelas").length, 3);
  assert.equal(filterGuruByCategory(staff, "guru_mapel").length, 1);
  assert.equal(filterGuruByCategory(staff, "tendik").length, 1);
});
