"use client"

import { useState } from "react"
import { signIn } from "next-auth/react"
import { useRouter } from "next/navigation"
import { motion } from "framer-motion"
import { GraduationCap, User } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

const cardMotion = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.4 },
}

export default function LoginPage() {
  const router = useRouter()
  const [nama, setNama] = useState("")
  const [nis, setNis] = useState("")
  const [loading, setLoading] = useState(false)

  const loginSiswa = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!nama.trim() || !nis.trim()) {
      toast.error("Nama dan NIS wajib diisi")
      return
    }
    setLoading(true)
    const res = await signIn("siswa", { nama, nis, redirect: false })
    setLoading(false)
    if (res?.error) {
      toast.error("Nama atau NIS tidak cocok. Pastikan sesuai data sekolah.")
    } else {
      toast.success("Berhasil masuk")
      router.push("/dashboard")
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-primary/10 via-background to-background p-4">
      <motion.div
        initial={cardMotion.initial}
        animate={cardMotion.animate}
        transition={cardMotion.transition}
        className="w-full max-w-sm rounded-2xl border bg-card p-8 shadow-lg"
      >
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
            <GraduationCap className="h-7 w-7" />
          </div>
          <h1 className="text-xl font-bold">Sistem Informasi MI</h1>
          <p className="mt-1 text-sm text-muted-foreground">Masuk untuk mengakses aplikasi madrasah</p>
        </div>

        {/* ==== Login Siswa: Nama + NIS ==== */}
        <form onSubmit={loginSiswa} className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <User className="h-4 w-4 text-primary" />
            <span>Masuk sebagai Siswa</span>
          </div>
          <Input
            placeholder="Nama Lengkap (sesuai data sekolah)"
            value={nama}
            onChange={(e) => setNama(e.target.value)}
            autoComplete="off"
          />
          <Input
            placeholder="NIS"
            value={nis}
            onChange={(e) => setNis(e.target.value)}
            autoComplete="off"
          />
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Memproses..." : "Masuk sebagai Siswa"}
          </Button>
        </form>

        {/* ==== Pemisah ==== */}
        <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
          <div className="h-px flex-1 bg-border" />
          <span>atau</span>
          <div className="h-px flex-1 bg-border" />
        </div>

        {/* ==== Login Staff/Guru/Admin: Google ==== */}
        <div className="space-y-2">
          <p className="text-sm font-semibold">Guru / Staff / Admin</p>
          <Button
            variant="outline"
            className="w-full"
            onClick={() => signIn("google", { callbackUrl: "/dashboard" })}
          >
            Masuk dengan Google
          </Button>
        </div>

        <p className="mt-4 text-center text-xs text-muted-foreground">
          Siswa cukup memakai Nama & NIS. Guru/Admin memakai akun Google terdaftar.
        </p>
      </motion.div>
    </div>
  )
}
