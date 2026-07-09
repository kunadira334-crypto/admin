"use client"

import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { Save, Upload, ImageIcon } from "lucide-react"
import { useRole } from "@/hooks/useRole"
import { fetchSheet, mutateSheet, uploadToDrive } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card } from "@/components/ui/card"

const FIELDS: { key: string; label: string }[] = [
  { key: "school_name", label: "Nama Sekolah" },
  { key: "school_npsn", label: "NPSN" },
  { key: "school_address", label: "Alamat" },
  { key: "school_phone", label: "No. Telepon" },
  { key: "kepala_sekolah", label: "Kepala Madrasah" },
  { key: "accreditation", label: "Akreditasi" },
  { key: "hero_text", label: "Teks Sambutan" },
  { key: "footer_text", label: "Teks Footer" },
]

export default function SettingsPage() {
  const { isAdmin } = useRole()
  const [values, setValues] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    fetchSheet("settings")
      .then((rows) => {
        const map: Record<string, string> = {}
        for (const r of rows) if (r["key"]) map[r["key"]] = r["value"] ?? ""
        setValues(map)
      })
      .catch(() => {})
  }, [])

  const set = (k: string, v: string) => setValues((s) => ({ ...s, [k]: v }))

  const handleLogoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith("image/")) {
      toast.error("File harus berupa gambar (PNG/JPG)")
      return
    }
    setUploading(true)
    try {
      const url = await uploadToDrive(file)
      set("logo_url", url)
      toast.success("Logo terunggah. Jangan lupa klik Simpan Pengaturan.")
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ""
    }
  }

  const simpan = async () => {
    setSaving(true)
    try {
      const allKeys = [...FIELDS.map((f) => f.key), "logo_url"]
      for (const key of allKeys) {
        await mutateSheet("settings", "update", { id: key, data: [key, values[key] ?? ""] })
      }
      toast.success("Pengaturan disimpan")
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Pengaturan</h1>
        <p className="text-sm text-muted-foreground">Identitas dan branding madrasah</p>
      </div>
      {!isAdmin ? (
        <Card className="p-6">
          <p className="text-sm text-muted-foreground">Hanya admin yang dapat mengubah pengaturan.</p>
        </Card>
      ) : (
        <Card className="max-w-2xl space-y-5 p-6">
          {/* ==== Bagian Logo (dipermudah) ==== */}
          <div className="rounded-lg border border-dashed p-4">
            <label className="text-sm font-semibold">Logo Madrasah</label>
            <p className="mt-1 text-xs text-muted-foreground">
              Cukup pilih file gambar dari perangkat Anda (PNG/JPG, disarankan bentuk persegi, maks ~1MB).
              Logo akan otomatis diunggah dan tampil di aplikasi. Tidak perlu menempel URL manual.
            </p>
            <div className="mt-3 flex items-center gap-4">
              <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-lg border bg-muted">
                {values["logo_url"] ? (
                  <img src={values["logo_url"]} alt="Logo" className="h-full w-full object-contain" />
                ) : (
                  <ImageIcon className="h-8 w-8 text-muted-foreground" />
                )}
              </div>
              <div className="space-y-2">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  onChange={handleLogoFile}
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="outline"
                  disabled={uploading}
                  onClick={() => fileRef.current?.click()}
                >
                  <Upload className="h-4 w-4" />
                  {uploading ? "Mengunggah..." : "Pilih & Unggah Logo"}
                </Button>
                {values["logo_url"] && (
                  <button
                    type="button"
                    onClick={() => set("logo_url", "")}
                    className="block text-xs text-destructive hover:underline"
                  >
                    Hapus logo
                  </button>
                )}
              </div>
            </div>
            <div className="mt-3">
              <label className="text-xs text-muted-foreground">Atau tempel URL logo (opsional)</label>
              <Input
                value={values["logo_url"] ?? ""}
                onChange={(e) => set("logo_url", e.target.value)}
                placeholder="https://..."
                className="mt-1"
              />
            </div>
          </div>

          {/* ==== Field teks lain ==== */}
          {FIELDS.map((f) => (
            <div key={f.key}>
              <label className="text-sm font-medium">{f.label}</label>
              <Input value={values[f.key] ?? ""} onChange={(e) => set(f.key, e.target.value)} className="mt-1" />
            </div>
          ))}
          <Button onClick={simpan} disabled={saving}>
            <Save className="h-4 w-4" /> {saving ? "Menyimpan..." : "Simpan Pengaturan"}
          </Button>
        </Card>
      )}
    </div>
  )
}
