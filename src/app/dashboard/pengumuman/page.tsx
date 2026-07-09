"use client"

import { useMemo, useState } from "react"
import { toast } from "sonner"
import { Plus, Send, Copy, Trash2 } from "lucide-react"
import { useSession } from "next-auth/react"
import { useSheet } from "@/hooks/useSheets"
import { useRole } from "@/hooks/useRole"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { KelasSelector } from "@/components/shared/KelasSelector"
import { EmptyState } from "@/components/shared/EmptyState"
import { mutateSheet } from "@/lib/api"
import { genId, formatTanggal, generateWALink, templatePengumuman } from "@/lib/utils"

type TargetType = "semua" | "kelas" | "individu"

export default function PengumumanPage() {
  const { data, loading, reload } = useSheet("pengumuman")
  const { data: siswaData } = useSheet("siswa")
  const { canManage } = useRole()
  const bolehKelola = canManage("pengumuman")
  const { data: session } = useSession()

  const [open, setOpen] = useState(false)
  const [judul, setJudul] = useState("")
  const [isi, setIsi] = useState("")
  const [targetType, setTargetType] = useState<TargetType>("semua")
  const [kelasVal, setKelasVal] = useState("1")
  const [siswaId, setSiswaId] = useState("")

  const siswaBernomor = useMemo(
    () => siswaData.filter((s) => (s["no_hp_wali"] || s["no_hp"])),
    [siswaData],
  )

  const resetForm = () => {
    setJudul(""); setIsi(""); setTargetType("semua"); setKelasVal("1"); setSiswaId("")
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    let target = "semua"
    if (targetType === "kelas") target = `kelas:${kelasVal}`
    if (targetType === "individu") {
      if (!siswaId) { toast.error("Pilih siswa tujuan terlebih dahulu"); return }
      target = `siswa:${siswaId}`
    }
    try {
      const id = genId("PG")
      await mutateSheet("pengumuman", "append", {
        data: [id, judul, isi, target, session?.user?.name ?? "Admin", new Date().toISOString()],
      })
      toast.success("Pengumuman dipublikasikan")
      resetForm(); setOpen(false); reload()
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus pengumuman?")) return
    try {
      await mutateSheet("pengumuman", "delete", { id })
      toast.success("Dihapus"); reload()
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  const labelTarget = (target: string): string => {
    if (!target || target === "semua") return "Semua warga madrasah"
    if (target.startsWith("kelas:")) return `Kelas ${target.slice(6)}`
    if (target.startsWith("siswa:")) {
      const s = siswaData.find((x) => x["id"] === target.slice(6))
      return `Individu: ${s?.["nama"] ?? "siswa"}`
    }
    return target
  }

  const handleSend = (p: Record<string, string>) => {
    const target = p["target"] ?? "semua"
    const msg = templatePengumuman(p["judul"] ?? "", p["isi"] ?? "")
    if (target.startsWith("siswa:")) {
      const s = siswaData.find((x) => x["id"] === target.slice(6))
      const phone = s?.["no_hp_wali"] || s?.["no_hp"] || ""
      if (!phone) { toast.error("Nomor WhatsApp siswa tidak tersedia"); return }
      window.open(generateWALink(phone, msg), "_blank")
      return
    }
    // semua / per kelas -> salin pesan untuk ditempel ke grup WhatsApp
    navigator.clipboard
      .writeText(msg)
      .then(() => toast.success("Pesan disalin. Tempel di grup WhatsApp kelas/madrasah."))
      .catch(() => toast.error("Gagal menyalin pesan"))
  }

  const isIndividu = (t: string) => (t ?? "").startsWith("siswa:")

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Pengumuman</h1>
          <p className="text-sm text-muted-foreground">Informasi untuk warga madrasah</p>
        </div>
        {bolehKelola && (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button><Plus className="h-4 w-4" /> Buat</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Buat Pengumuman</DialogTitle></DialogHeader>
              <form onSubmit={submit} className="space-y-3">
                <Input placeholder="Judul" value={judul} onChange={(e) => setJudul(e.target.value)} required />
                <textarea
                  placeholder="Isi pengumuman"
                  value={isi}
                  onChange={(e) => setIsi(e.target.value)}
                  required
                  rows={5}
                  className="w-full rounded-lg border bg-card px-3 py-2 text-sm"
                />
                <div>
                  <label className="mb-1 block text-sm font-medium">Tujuan Pengumuman</label>
                  <select
                    value={targetType}
                    onChange={(e) => setTargetType(e.target.value as TargetType)}
                    className="w-full rounded-lg border bg-card px-3 py-2 text-sm"
                  >
                    <option value="semua">Semua warga madrasah</option>
                    <option value="kelas">Per kelas</option>
                    <option value="individu">Individu (nomor sudah terdaftar)</option>
                  </select>
                </div>
                {targetType === "kelas" && (
                  <KelasSelector value={kelasVal} onChange={setKelasVal} className="w-full" />
                )}
                {targetType === "individu" && (
                  <select
                    value={siswaId}
                    onChange={(e) => setSiswaId(e.target.value)}
                    className="w-full rounded-lg border bg-card px-3 py-2 text-sm"
                  >
                    <option value="">-- Pilih siswa --</option>
                    {siswaBernomor.map((s) => (
                      <option key={s["id"]} value={s["id"]}>
                        {s["nama"]} (Kelas {s["kelas"]})
                      </option>
                    ))}
                  </select>
                )}
                {targetType === "individu" && siswaBernomor.length === 0 && (
                  <p className="text-xs text-amber-600">Belum ada siswa dengan nomor WhatsApp. Isi No. HP Wali di menu Siswa.</p>
                )}
                <Button type="submit" className="w-full">Publikasikan</Button>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Memuat...</p>
      ) : data.length === 0 ? (
        <EmptyState title="Belum ada pengumuman" />
      ) : (
        <div className="space-y-3">
          {data.slice().reverse().map((p) => (
            <Card key={p["id"]} className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold">{p["judul"]}</h3>
                    <Badge variant="secondary">{labelTarget(p["target"] ?? "semua")}</Badge>
                  </div>
                  <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{p["isi"]}</p>
                  <p className="mt-2 text-xs text-muted-foreground">{p["created_by"]} - {formatTanggal(p["created_at"] ?? "")}</p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <Button
                    variant="outline"
                    size="icon"
                    title={isIndividu(p["target"] ?? "") ? "Kirim WhatsApp" : "Salin pesan"}
                    onClick={() => handleSend(p)}
                  >
                    {isIndividu(p["target"] ?? "") ? <Send className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  </Button>
                  {bolehKelola && (
                    <Button variant="ghost" size="icon" onClick={() => handleDelete(p["id"])}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
