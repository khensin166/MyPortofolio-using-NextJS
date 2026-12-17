# 🏛️ Arsitektur & Standar Kode Frontend (`kenan-portfolio-web`)

Dokumen ini merupakan panduan arsitektur, konvensi kode, strategi performa/ISR, dan keamanan BFF pada **kenan-portfolio-web** agar seluruh pengembang maupun agen AI bekerja di atas standar yang seragam.

---

## 1. Stack Inti & Pemisahan Tanggung Jawab (*Separation of Concerns*)

Aplikasi dibangun menggunakan **Next.js 16.2 (App Router)**, **React 19.2**, **TypeScript**, **Tailwind CSS**, dan **`next-intl` v4.8** (`localePrefix: "always"` untuk `en` & `id`), di-deploy di Vercel pada region **`sin1` (Singapura)**.

### Hierarki Direktori Utama
```text
kenan-portfolio-web/
├── app/
│   ├── api/                     # Route Handlers & BFF Proxy (Admin Auth, Admin Proxy, Revalidate, Public Forms)
│   ├── providers/               # Global Client Providers (PostHog idle loader, dsb.)
│   └── [locale]/                # Seluruh halaman ber-locale (/en/* dan /id/*)
│       ├── admin/               # Area privat Admin Dashboard (+ _components eksklusif Admin)
│       └── (public routes)/     # Home, About, Projects, Achievements, Contents, Dashboard, Contact
├── modules/                     # Komponen & UI domain spesifik halaman publik
├── common/                      # Elemen UI reusable, stores Zustand, utils (slug, parser), types, constants
├── services/                    # Data fetching layer ke Hono Backend, Go Analytics API, & PostHog
├── i18n/                        # Konfigurasi routing & wrapper navigasi resmi next-intl
└── Documentation/               # ARCHITECTURE.md, DESIGN.md, DEVELOPMENT_LOG.md
```

**Aturan Modularitas:**
- `app/` hanya menangani routing, metadata SEO, `setRequestLocale`, pengambilan data Server Component, dan batas `<Suspense>`.
- Komponen eksklusif Admin **wajib** ditempatkan di dalam `app/[locale]/admin/` (mis. `_components/` atau form berdampingan rute admin) dan dilarang dicampur ke dalam `modules/` publik.

---

## 2. Standar Navigasi & Slug (Wajib Dipatuhi)

1. **Wajib Gunakan `@/i18n/navigation` untuk Seluruh Rute Internal:**
   - Selalu impor `{ Link, useRouter, usePathname }` dari `@/i18n/navigation`.
   - **Dilarang** memakai `import Link from "next/link"` atau `useRouter` dari `"next/navigation"` untuk berpindah antar-halaman internal (`/about`, `/projects`, `/achievements`, dll.), karena akan menghilangkan prefix locale, memicu `307 Temporary Redirect` di middleware, merusak Next.js RSC Prefetch, dan me-reset bahasa user `/id` ke `/en`.
   - Untuk tautan eksternal (`https://...` dengan `target="_blank"`), gunakan elemen standar `<a href="..." target="_blank" rel="noopener noreferrer">`.
2. **Standar Slug Proyek (`common/utils/slug.ts`):**
   - Semua pembentukan URL detail proyek wajib memakai `toProjectSlug(title)` (menghasilkan slug bersih `[a-z0-9-]`, bebas titik `.` atau simbol `&`/`(`).
   - Semua pembacaan parameter `[slug]` wajib memakai `matchProjectBySlug(projects, slug)` yang menangani `decodeURIComponent` sekaligus kompatibilitas mundur terhadap link lama.

---

## 3. Standar Performa, Caching & Data Fetching

1. **ISR Berbasis Tag + Instant On-Demand Revalidation:**
   - Halaman publik utama (`/`, `/about`, `/projects`, `/projects/[slug]`, `/achievements`) menggunakan `export const revalidate = 300;` dipadukan dengan `setRequestLocale(locale)` (hindari `export const dynamic = "force-dynamic"` pada halaman konten publik).
   - Fetch di `services/portfolio.ts` menyertakan `next: { tags: ['<module>'], revalidate }` dan **`AbortSignal.timeout(...)`** (`8s` untuk API utama, `2.5s` untuk analytics eksternal) agar satu upstream lambat tidak pernah menggantung TTFB halaman.
   - Saat Admin melakukan `POST`/`PUT`/`DELETE`, `/api/admin-proxy` dan `/api/revalidate` langsung mengeksekusi `revalidateTag(tag, { expire: 0 })` + `revalidatePath("/", "layout")` sehingga pembaruan tampil di publik dalam **0 detik**.
2. **SSR `initialData` & `<Suspense>` Streaming:**
   - Data yang dibutuhkan saat halaman dibuka (seperti daftar sertifikasi di `/achievements`) diambil **1x di Server Component** dan dikirim sebagai `initialData` ke komponen interaktif client (menghindari *client SWR waterfall*).
   - Widget bawah layar yang memanggil server terpisah (seperti `VisitorAnalytics` di Homepage) dibungkus `<Suspense>` agar bagian Hero & konten utama langsung tampil tanpa menunggu.
3. **Optimasi Gambar (`common/components/elements/Image.tsx`):**
   - Selalu gunakan komponen `<Image>` dari `@/common/components/elements/Image`.
   - URL `res.cloudinary.com` otomatis diinjeksi transformasi `f_auto,q_auto,c_limit,w_<targetWidth>` melalui `optimizeCloudinaryUrl`, mengubah gambar ukuran MB menjadi WebP/AVIF ringan langsung dari CDN Cloudinary tanpa membebani kuota Vercel Image.
   - Aset lokal (`/images/...`) dioptimasi otomatis oleh Next.js Image.
4. **Disiplin Client Bundle & Memory:**
   - Library berat non-kritis (`chart.js` di Dashboard, `ThemeMagicClick`, `ChatButton`, `Notif`) wajib dimuat secara lazy dengan `next/dynamic(..., { ssr: false })`.
   - Inisialisasi analytics pihak ketiga (`PostHogProvider`) ditunda ke `requestIdleCallback` dan dilewati sepenuhnya pada rute `/admin/*`.
   - Web Audio di `ThemeMagicClick` wajib menggunakan **singleton `AudioContext`** (dilarang membuat `new AudioContext()` baru di setiap event klik).

---

## 4. Arsitektur Keamanan Admin (BFF HttpOnly Cookie)

- **Tidak Ada JWT atau API Secret di `localStorage` / Bundle Client:**
  - Login Admin mengirim kredensial ke `POST /api/admin-auth/login`, yang menyimpan JWT ke dalam **HttpOnly, Secure, SameSite=Lax Cookie** (`portfolio_admin_token`).
  - Seluruh request mutasi/pembacaan Admin dari `common/services/apiClient.ts` (`requireAuth: true`, timeout mutasi `45s`) diarahkan ke `/api/admin-proxy/[...path]`, yang menyematkan header `Authorization: Bearer <token>` di sisi server.
  - `middleware.ts` memproteksi seluruh rute `/(en|id)/admin/*` di sisi server sebelum halaman dirender.
  - Pengiriman form publik (`/api/public/inquiry`, `/api/public/messages`) menyuntikkan `X-Public-API-Key` (`API_SECRET_KEY`) murni di sisi server Next.js (tidak pernah menggunakan prefix `NEXT_PUBLIC_`).

---

## 5. Kepatuhan Design System (`DESIGN.md`)

- **Warna:** Wajib menggunakan token CSS Variables melalui Tailwind (`bg-background`, `bg-card`, `bg-secondary`, `text-foreground`, `text-muted-foreground`, `text-primary`, `border-border`) agar selaras di ketiga tema (*Light*, *Dark*, *Forest*).
- **Elevasi Tanpa Drop Shadow:** Pemisahan permukaan kartu/panel dilakukan menggunakan kontras border (`border border-border`) dan layer background (`bg-card` / `bg-secondary`), tanpa `shadow-md`/`shadow-lg`/`shadow-xl` pada kartu UI.
