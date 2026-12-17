# 📜 Log Aktivitas Pengembangan Frontend (Development Log)

File ini mencatat seluruh riwayat aktivitas rekayasa dan pengembangan (*engineering*) yang telah dilakukan pada **kenan-portfolio-web**. Tujuannya adalah memberikan konteks historis arsitektur kepada AI atau *Developer* di masa depan.

---

## 🛠️ Batch 1: Inisialisasi & Desain Sistem Dasar
1. **App Router & Next.js 14:** Menggunakan arsitektur App Router terbaru dari Next.js untuk mendukung *Server Components*.
2. **Internationalization (i18n):** Setup bahasa multi-regional (`en` dan `id`) dengan deteksi locale di routing `app/[locale]`.
3. **Sistem Tema Hutan (Forest Theme):** Mengganti gaya standar dengan sistem warna CSS Variabel kustom (`DESIGN.md`). Tiga mode disediakan: *Light*, *Dark*, dan *Forest*.

## 🛠️ Batch 2: Integrasi & Refactoring Admin UI (Terkini)
1. **Otentikasi Zustand:** Memindahkan logika otentikasi UI Admin dari *Context* lama dan `next-auth` ke sistem state management lokal `useAdminAuthStore` (Zustand) yang mengambil token verifikasi dari backend Hono.
2. **Component Splitting Khusus Admin:** 
   - Memecah file raksasa `layout.tsx` di area admin menjadi komponen terisolasi (`AdminSidebar`, `AdminHeader`, `AdminLayoutClient`).
   - Menyimpan komponen eksklusif admin di *Private Folder* `app/[locale]/admin/_components` agar tidak berbaur dengan elemen UI publik di folder `common/`.
3. **Mobile-First Admin Dashboard:** Merombak *sidebar* dan *layout* admin yang sebelumnya kaku menjadi responsif di perangkat bergerak (layar kecil), lengkap dengan animasi transisi elegan (CSS & Framer Motion) dan *hamburger menu*.
4. **Penyempurnaan Responsivitas Admin (iPad & iOS):** Menggeser *breakpoint* desktop Sidebar dari `md:` ke `lg:` (1024px) agar perangkat *Tablet/iPad Portrait* mendapatkan tampilan Hamburger Menu. Mengubah *height* sidebar menjadi `100dvh` (*Dynamic Viewport Height*) untuk mengatasi *bug* bilah alamat Safari di iOS yang sering menutupi tombol bagian bawah.
5. **API Client Tersentralisasi:** Membuat `apiClient.ts` untuk memfasilitasi injeksi *Bearer token* secara otomatis saat Admin berkomunikasi dengan backend, menghindarkan *boilerplate code*.
6. **Centralized Cloudinary Upload:** Merancang komponen *reusable* `<ImageUpload />` (mendukung *Drag & Drop* dan status unggahan) yang tersambung langsung dengan *endpoint* backend `POST /api/upload`. Komponen ini disematkan di seluruh form portofolio (Projects, Skills, Experiences, Education) untuk menyingkirkan proses unggahan dan *copy-paste* URL secara manual.

## 🛡️ Batch 3: BFF Security Architecture, Slug Sanitization & Case-Study Project Detail
1. **BFF HttpOnly Cookie Auth & Server-Side Guard:**
   - Memindahkan penyimpanan JWT Admin dari `localStorage` ke **HttpOnly Cookie** (`portfolio_admin_token`) melalui `/api/admin-auth/*` dan `/api/admin-proxy/[...path]`, dilengkapi proteksi rute `/(en|id)/admin/*` di `middleware.ts`.
   - Memindahkan pengiriman form publik ke proxy server `/api/public/*` sehingga `API_SECRET_KEY` tidak lagi terekspos sebagai variabel `NEXT_PUBLIC_`.
   - Menambahkan security headers ketat (`HSTS`, `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`) di `next.config.mjs`.
2. **Perbaikan Routing Detail Project & Standarisasi Slug (`common/utils/slug.ts`):**
   - Menambahkan `toProjectSlug` dan `matchProjectBySlug` untuk menangani judul proyek bersimbol (`&`, `(`, `)`) maupun bertitik (`.ac.id`) secara aman dengan dukungan kompatibilitas mundur penuh.
   - Mendesain ulang `ProjectDetail.tsx` bergaya *engineering case-study* dengan parser deskripsi terstruktur (`common/utils/projectDescription.ts`), fullscreen image lightbox, perluasan ikon & alias `stacks.tsx`, serta peningkatan UX `ProjectForm.tsx` (inline edit, tombol Delete per Key Feature, dan Bulk Paste Markdown).

## ⚡ Batch 4: Full Performance Optimization & Codebase Standardization
1. **Navigasi Instan Tanpa Redirect (`PERF-01`):** Memigrasikan seluruh link internal (Sidebar, Topbar, MobileHeader, Search/Filter, NotFound, Chat) dari `next/link` ke `@/i18n/navigation` untuk menghilangkan `307 Redirect` dan mengaktifkan RSC Prefetch penuh.
2. **Optimasi Gambar Cloudinary Otomatis (`PERF-02`):** Menambahkan `optimizeCloudinaryUrl` (`f_auto,q_auto,c_limit,w_<width>`) di `common/components/elements/Image.tsx` serta mengaktifkan Next.js Image optimization untuk aset lokal.
3. **Penyelarasan Region Singapura & ISR (`PERF-03`, `PERF-04`, `PERF-05`, `PERF-08`):**
   - Mengunci region fungsi SSR Vercel ke **`sin1` (Singapura)** di `vercel.json`.
   - Mengaktifkan Tag-Based ISR (`revalidate = 300` + `setRequestLocale` + On-Demand `revalidateTag(tag, { expire: 0 })`), membungkus `VisitorAnalytics` di Homepage dalam `<Suspense>` + `AbortSignal.timeout(2500)`, mengubah `/achievements` menjadi instant SSR `initialData` (0 client waterfall), dan mengaktifkan kembali cache 1 jam `/api/posthog` + lazy-load `TrafficTrendsChart`.
4. **Optimasi Bundle Client & Singleton Audio (`PERF-07`):**
   - Mengubah `ThemeMagicClick.tsx` menggunakan singleton `AudioContext` (bebas memory leak) dengan peningkatan volume suara Dark Theme, memuat `ThemeMagicClick` & `ChatButton` secara lazy (`ssr: false`), serta menunda inisialisasi `PostHogProvider` ke `requestIdleCallback` (dan melewati rute `/admin/*`).
   - Menyelaraskan seluruh komponen dan dokumentasi dengan aturan `DESIGN.md` & `ARCHITECTURE.md` (Next.js 16 + React 19).

---

*Catatan untuk AI: Selalu baca dokumen ini dan `ARCHITECTURE.md` sebelum mengusulkan refactoring pada struktur file UI frontend.*
