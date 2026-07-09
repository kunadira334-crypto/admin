import type { Role } from "@/constants/kelas"

/**
 * Perizinan terpusat. Dipakai di server (API) DAN client (UI) agar konsisten.
 * Prinsip utama: SISWA hanya bisa MELIHAT, tidak bisa mengubah data apa pun
 * (kecuali menandai notifikasi miliknya sebagai sudah dibaca).
 */

export function isAdminRole(role: Role): boolean {
  return role === "super_admin" || role === "admin"
}

/** Apakah role boleh menulis (tambah/ubah/hapus) pada sheet tertentu. */
export function canWriteSheet(role: Role, sheet: string): boolean {
  if (role === "super_admin" || role === "admin") return true
  if (role === "staff_tu") {
    return [
      "siswa", "guru", "kelas", "absensi",
      "pengumuman", "kalender_akademik", "notifications",
      "rekap_kelas", "ranking_kelas6",
    ].includes(sheet)
  }
  if (role === "guru") {
    return [
      "nilai", "absensi", "pengumuman",
      "notifications", "rekap_kelas", "ranking_kelas6",
    ].includes(sheet)
  }
  if (role === "siswa") {
    return sheet === "notifications"
  }
  return false
}

/** Menu yang boleh diakses tiap role (key = href menu). */
export const MENU_ACCESS: Record<string, Role[]> = {
  "/dashboard": ["super_admin", "admin", "guru", "staff_tu", "siswa"],
  "/dashboard/siswa": ["super_admin", "admin", "staff_tu", "guru"],
  "/dashboard/guru": ["super_admin", "admin", "staff_tu"],
  "/dashboard/kelas": ["super_admin", "admin", "staff_tu", "guru"],
  "/dashboard/absensi": ["super_admin", "admin", "staff_tu", "guru"],
  "/dashboard/nilai": ["super_admin", "admin", "staff_tu", "guru"],
  "/dashboard/ranking": ["super_admin", "admin", "staff_tu", "guru", "siswa"],
  "/dashboard/pengumuman": ["super_admin", "admin", "staff_tu", "guru", "siswa"],
  "/dashboard/notifikasi": ["super_admin", "admin", "staff_tu", "guru", "siswa"],
  "/dashboard/settings": ["super_admin", "admin"],
}

export function canAccessMenu(role: Role, href: string): boolean {
  const allowed = MENU_ACCESS[href]
  if (!allowed) return true
  return allowed.includes(role)
}

/** Label ramah untuk tiap role. */
export const ROLE_LABEL: Record<Role, string> = {
  super_admin: "Super Admin",
  admin: "Admin",
  guru: "Guru",
  staff_tu: "Staff TU",
  siswa: "Siswa",
}
