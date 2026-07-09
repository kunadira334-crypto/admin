"use client"

import { useSession } from "next-auth/react"
import type { Role } from "@/constants/kelas"
import { canWriteSheet, isAdminRole } from "@/lib/permissions"

export function useRole() {
  const { data: session } = useSession()
  const role: Role = session?.user?.role ?? "siswa"
  const isAdmin = isAdminRole(role)
  const isGuru = role === "guru"
  const isStaff = role === "staff_tu"
  const isSiswa = role === "siswa"
  const canEdit = role !== "siswa"
  const canManage = (sheet: string) => canWriteSheet(role, sheet)
  return { role, isAdmin, isGuru, isStaff, isSiswa, canEdit, canManage }
}
