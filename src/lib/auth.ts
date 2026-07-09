import type { NextAuthOptions } from "next-auth"
import GoogleProvider from "next-auth/providers/google"
import CredentialsProvider from "next-auth/providers/credentials"
import { findRow, appendRow, readSheet } from "@/lib/sheets"
import type { Role } from "@/constants/kelas"

declare module "next-auth" {
  interface Session {
    user: { id: string; name?: string | null; email?: string | null; image?: string | null; role: Role }
  }
}
declare module "next-auth/jwt" {
  interface JWT {
    role?: Role
    uid?: string
  }
}

export const authOptions: NextAuthOptions = {
  providers: [
    // Untuk admin / guru / staff TU
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
    }),
    // Untuk SISWA: cukup Nama Lengkap + NIS (dicocokkan ke sheet "siswa")
    CredentialsProvider({
      id: "siswa",
      name: "Siswa",
      credentials: {
        nama: { label: "Nama Lengkap", type: "text" },
        nis: { label: "NIS", type: "text" },
      },
      async authorize(credentials) {
        const nama = (credentials?.nama ?? "").trim()
        const nis = (credentials?.nis ?? "").trim()
        if (!nama || !nis) return null
        try {
          const rows = await readSheet("siswa")
          const match = rows.find(
            (r) =>
              (r["nis"] ?? "").trim() === nis &&
              (r["nama"] ?? "").trim().toLowerCase() === nama.toLowerCase(),
          )
          if (!match) return null
          return {
            id: match["id"] ?? nis,
            name: match["nama"] ?? nama,
            email: match["email"] || `${nis}@siswa.mi`,
            role: "siswa" as Role,
          }
        } catch {
          return null
        }
      },
    }),
  ],
  session: { strategy: "jwt" },
  secret: process.env.NEXTAUTH_SECRET,
  pages: { signIn: "/login" },
  callbacks: {
    async signIn({ user, account }) {
      // Login siswa (Nama + NIS): diizinkan bila authorize mengembalikan data.
      if (account?.provider === "credentials") return true
      // Login Google: auto-daftar ke sheet users bila belum ada.
      // Role default "siswa" (paling aman) -- admin lalu menaikkan role di sheet users.
      if (!user.email) return false
      try {
        const existing = await findRow("users", "email", user.email)
        if (!existing) {
          const id = `U${Date.now()}`
          await appendRow("users", [
            id,
            user.name ?? "",
            user.email,
            "siswa",
            user.image ?? "",
            new Date().toISOString(),
          ])
        }
      } catch (e) {
        console.error("signIn provision error", e)
      }
      return true
    },
    async jwt({ token, user, account }) {
      // Login credentials (siswa): role sudah ada di objek user.
      if (account?.provider === "credentials" && user) {
        token.role = (user as { role?: Role }).role ?? "siswa"
        token.uid = user.id
        return token
      }
      // Login Google: ambil role dari sheet users.
      if (account?.provider === "google" && token.email) {
        try {
          const row = await findRow("users", "email", token.email)
          token.role = (row?.["role"] as Role) ?? "siswa"
          token.uid = row?.["id"] ?? token.sub
        } catch {
          token.role = token.role ?? "siswa"
        }
      }
      if (!token.role) token.role = "siswa"
      return token
    },
    async session({ session, token }) {
      session.user.role = token.role ?? "siswa"
      session.user.id = token.uid ?? ""
      return session
    },
  },
}
