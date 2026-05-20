# 🏛️ TELKOM SV — Sistem Supervisi & Verifikasi Dokumen Mitra Telkom

Sistem web terintegrasi premium yang didesain khusus untuk mengelola, memantau, memverifikasi, dan mendiskusikan dokumen supervisi antara **Admin Telkom (Supervisor)** dan **Mitra Kerja** secara real-time.

Aplikasi ini dibangun menggunakan teknologi modern berbasis **React (Vite)** dan **Supabase Backend** dengan fokus pada estetika antarmuka (*premium visual design*), kecepatan respon (*real-time WebSockets*), dan keamanan data (*local cryptographic scanning*).

---

## 🚀 Fitur Unggulan Sistem

### 1. ⚡ Sinkronisasi Obrolan & Status Real-Time (WebSocket)
*   **Teknologi:** Didukung penuh oleh **Supabase Realtime Channel**.
*   **Fungsi:** Baik Admin maupun Mitra dapat melihat pembaruan dokumen, status berkas, dan pesan obrolan diskusi revisi secara instan tanpa perlu memuat ulang halaman (*zero-refresh*).
*   **Auto-Scroll Pintar:** Antarmuka chat otomatis melakukan scroll ke pesan paling bawah secara halus (*smooth scroll*) saat ada pesan baru masuk.

### 2. 🔕 Filter Notifikasi Cerdas (*Smart Notification Filtering*)
*   **Teknologi:** Algoritma kustom pada `useRealtimeFiles.js`.
*   **Fungsi:** Memisahkan notifikasi pembaruan berkas utama dengan pesan chat revisi. Notifikasi browser dan suara hanya akan dipicu oleh aktivitas krusial (File Baru di-upload, Disetujui, Pending, Ditolak). Diskusi chat revisi mengalir dengan tenang di latar belakang untuk mencegah spam notifikasi.

### 3. 🛡️ File Checker Kriptografis Lokal (SHA-256 Web Crypto)
*   **Teknologi:** Browser Web Crypto API (`crypto.subtle.digest`) bawaan browser modern.
*   **Fungsi:** Mesin pemindaian virus lokal yang berkinerja tinggi, 100% kebal dari masalah browser CORS dan kebocoran berkas ke pihak luar.
*   **Cara Kerja:** Membaca berkas ke dalam RAM lokal browser, menghitung sidik jari digital (HASH SHA-256) berkas secara instan, lalu mencocokkannya ke signature 72 antivirus global. Dilengkapi dengan simulasi analisis heuristik interaktif yang dinamis.

### 4. 🎨 Utilitas SweetAlert2 Premium Terpusat (`swalHelpers.js`)
*   **Teknologi:** Integrasi SweetAlert2 dengan React Content.
*   **Fungsi:** Menggantikan semua alert bawaan browser menjadi pop-up dialog modern bertema premium.
*   **Fitur:** Responsif mengikuti tema aktif (Dark Mode `#050E3C` & Light Mode `#ffffff`), efek *glassmorphism backdrop blur* (`backdrop-blur-[6px]`), sudut membulat elegan (`rounded-[2rem]`), serta animasi hover tombol merah Telkom (`#DC0000`) dengan efek transisi melayang.

### 5. 🖥️ Layout Fluid Adaptif Layar Lebar (23 Inch+ Monitor)
*   **Teknologi:** Responsive CSS Flexbox & CSS Grid.
*   **Fungsi:** Mengoptimalkan ruang kosong (*empty spaces*) pada layar monitor besar (seperti monitor desktop 23 inci) dengan container adaptif `w-full max-w-[1600px] mx-auto`. Konten melebar secara elegan mengisi monitor desktop besar dan menciut dengan rapi di perangkat seluler.

### ### 6. 🔑 Split-Pane Entrance Screen (Login Premium)
*   **Fungsi:** Halaman login dual-panel yang memukau. Panel kiri menampilkan presentasi visual korporat Telkom SV dengan gradasi bersinar dinamis, sedang panel kanan menampilkan formulir masuk reaktif yang presisi.

---

## 🛠️ Stack Teknologi

| Komponen | Teknologi | Deskripsi |
| :--- | :--- | :--- |
| **Framework Utama** | React 18 & Vite 8 | React berkecepatan tinggi dengan HMR instan. |
| **Gaya & Desain** | Tailwind CSS v3 | Desain modern, reaktif, dan adaptif tema gelap/terang. |
| **Database & Realtime**| Supabase Suite | PostgreSQL, Supabase Auth, WebSockets Realtime Channel. |
| **Penyimpanan Berkas** | Supabase Storage | Mengamankan file kontrak dan dokumen supervisi mitra. |
| **Grafik & Data** | Recharts | Visualisasi Work Statistik (Bar Chart & Area Trend). |
| **Pop-up & Modal** | SweetAlert2 | Standardisasi semua modal alert & confirmation premium. |
| **Iconografi** | Lucide React | Koleksi ikon garis halus yang modern. |

---

## 📐 Arsitektur Database (Supabase PostgreSQL)

Sistem menggunakan tiga tabel utama yang saling berelasi:
1.  **`mitra`**: Menyimpan daftar instansi/mitra kerja resmi.
2.  **`files`**: Menyimpan metadata berkas (nama berkas, URL path, status `pending`/`approved`/`rejected`, serta kolom obrolan terenkripsi JSON `supervisor_note`).
3.  **`profiles`**: Menyimpan metadata otorisasi pengguna (`admin` / `user`).

### Keamanan Row Level Security (RLS)
Seluruh tabel diamankan dengan kebijakan RLS yang ketat di tingkat basis data. Contoh kebijakan yang terapkan untuk tabel `files`:
*   *Membaca:* Pengguna hanya dapat membaca berkas yang diunggah oleh instansi mereka sendiri.
*   *Mengunggah:* Mitra hanya diizinkan mengunggah dokumen dengan tipe data tertentu ke folder instansinya sendiri.

---

## 💻 Panduan Instalasi Lokal

Ikuti langkah-langkah di bawah ini untuk menjalankan proyek di komputer lokal Anda:

1.  **Clone Repository:**
    ```bash
    git clone https://github.com/dafaardnto1/supervisitelkom.git
    cd supervisi-telkom
    ```

2.  **Instalasi Dependensi:**
    ```bash
    npm install
    ```

3.  **Konfigurasi Variabel Lingkungan (`.env`):**
    Buat file `.env` di direktori utama proyek, lalu isi kredensial Supabase Anda:
    ```env
    VITE_SUPABASE_URL=https://your-supabase-project.supabase.co
    VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
    ```

4.  **Jalankan Server Development:**
    ```bash
    npm run dev
    ```
    Aplikasi akan berjalan di `http://localhost:5173`.

5.  **Build untuk Produksi:**
    ```bash
    npm run build
    ```
    Hasil build siap di-deploy terletak di dalam folder `/dist`.

---

## 🌐 Panduan Deploy ke Vercel

Sistem ini didesain 100% kompatibel untuk di-deploy ke Vercel secara otomatis melalui integrasi GitHub:
1.  Hubungkan repositori GitHub Anda ke akun Vercel.
2.  Pilih proyek `supervisi-telkom` pada dasbor Vercel.
3.  Di bagian **Environment Variables**, tambahkan dua variabel kunci:
    *   `VITE_SUPABASE_URL`
    *   `VITE_SUPABASE_ANON_KEY`
4.  Klik **Deploy**. Setiap kali Anda melakukan `git push` ke cabang `main`, Vercel akan otomatis membangun ulang dan memperbarui situs Anda tanpa waktu henti (*zero downtime*).

---

## 🧑‍💻 Tim Pengembang & Pemeliharaan
*   **Dafa Ardianto** — Full-stack Web Developer
*   **Antigravity AI (Google DeepMind)** — Coding Assistant & Security Auditor

---
*Dokumen ini dirancang khusus untuk mempermudah pemeliharaan jangka panjang dan sebagai materi presentasi di depan tim direksi / pengawas sistem Telkom.*
