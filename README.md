# DocuFlow Studio — Suite Utilitas PDF & Konversi File Modern

> **Next.js 15** · **TypeScript** · **Tailwind CSS (TailAdmin Theme)** · **100% Client-Side** · **Dwibahasa (ID / EN)**

**DocuFlow Studio** adalah aplikasi web utilitas dokumen dan media berbasis **Next.js (App Router)** dengan desain antarmuka modern **TailAdmin**. Dirancang untuk memproses file **PDF** dan **Gambar** secara cepat, akurat, dan **100% lokal di browser (*client-side*)** — tanpa perlu mengunggah file sensitif ke server eksternal.

---

## ✨ Fitur Utama

### 1. Gabung PDF (*Merge PDF*)
* Menggabungkan banyak dokumen PDF menjadi satu file utuh.
* Atur urutan file (*Naik/Turun*) sebelum digabungkan serta lihat informasi jumlah halaman dan total ukuran file.
* **Target Ukuran Output (MB) Opsional:** Aktifkan batas ukuran MB agar sistem otomatis mengompres hasil gabungan jika melebihi batas yang ditentukan.

### 2. Pisah PDF (*Split PDF*)
Mendukung 4 mode pemisahan fleksibel dengan ekspor satuan maupun **1-Klik Unduh ZIP**:
* **Batas Ukuran (MB):** Membagi halaman PDF secara otomatis sehingga setiap bagian berada di bawah batas MB pilihan pengguna.
* **Rentang Halaman Kustom:** Ekstrak rentang tertentu seperti `1-3, 5, 7-10`.
* **Tiap N Halaman:** Membagi dokumen secara merata setiap *N* halaman.
* **Semua Halaman:** Mengekstrak setiap halaman menjadi file PDF terpisah.

### 3. Kompresor File Pintar (*Smart Compress*)
* Mendukung kompresi massal untuk **PDF, PNG, JPG, WebP, dan BMP**.
* **Pilih Target Ukuran Pasti (MB):** Dilengkapi slider interaktif, input angka MB presisi, serta preset cepat (`205 KB`, `512 KB`, `1 MB`, `2 MB`, `5 MB`, `10 MB`) menggunakan pencarian adaptif kualitas & DPI.
* **Preset Kualitas:** Pilihan *Kompresi Ekstrem*, *Direkomendasikan*, dan *Optimasi Ringan*.
* Menampilkan ringkasan penghematan ukuran (*Sebelum vs. Sesudah* dalam persentase dan MB).

### 4. Konverter Format Universal (*Format Converter*)
Konversi dua arah dengan kontrol kualitas dan resolusi lengkap:
* **Gambar → PNG / JPG / WebP / BMP / ICO / PDF:** Konversi format gambar secara massal atau gabungkan gambar menjadi PDF (pilihan ukuran halaman `A4`, `Letter`, atau `Fit`) dengan opsi batas ukuran MB.
* **PDF → PNG / JPG / WebP:** Render halaman PDF menjadi gambar beresolusi tinggi (`72`, `150`, `200`, hingga `300 DPI`), filter rentang halaman opsional, dan ekspor `.ZIP`.

### 5. Pengalaman UI/UX Modern (TailAdmin Theme)
* **Tema TailAdmin Autentik:** Sidebar navigasi responsif (`#1C2434`), aksen warna primer `#3C50E0`, kartu metrik KPI, serta tabel riwayat aktivitas lokal.
* **Mode Terang & Gelap (*Light / Dark Mode*):** Berpindah tema secara instan dengan preferensi tersimpan otomatis.
* **Dukungan Dwibahasa (Indonesia & Inggris):** Tombol pengalih bahasa **ID / EN** langsung di bilah atas (*topbar*).
* **100% Privat & Siap Offline:** Seluruh pemrosesan dilakukan di perangkat pengguna menggunakan `pdf-lib`, `pdfjs-dist`, HTML5 Canvas, dan `JSZip`.

---

## 🛠️ Teknologi yang Digunakan

| Kategori | Teknologi |
| :--- | :--- |
| **Framework** | Next.js 15 (App Router), React 19, TypeScript |
| **Styling & UI** | Tailwind CSS (Tema TailAdmin), Lucide React Icons |
| **Mesin PDF** | `pdf-lib` (manipulasi & pengemasan PDF), `pdfjs-dist` (render halaman PDF) |
| **Mesin Gambar** | HTML5 Canvas API (PNG, JPG, WebP, BMP 24-bit, ICO 256px) |
| **Arsip Ekspor** | `jszip` (ekspor massal `.zip`) |

---

## 🚀 Cara Menjalankan Secara Lokal

### Prasyarat
* **Node.js** versi `18.18+` atau `20+`
* **npm** (termasuk dalam instalasi Node.js)

### Langkah Instalasi

1. **Clone repositori ini:**
   ```bash
   git clone https://github.com/ekosanto2008/webtools.git
   cd webtools
   ```

2. **Instal dependensi:**
   ```bash
   npm install
   ```

3. **Jalankan server pengembangan (*development*):**
   ```bash
   npm run dev
   ```

4. **Buka di browser:**
   Akses `http://localhost:3000`

### Build untuk Produksi
```bash
npm run build
npm run start
```

---

## 📁 Struktur Proyek

```text
├── public/
│   └── pdf.worker.min.mjs        # Worker lokal untuk pdfjs-dist
├── src/
│   ├── app/
│   │   ├── globals.css           # Gaya global & kustomisasi TailAdmin
│   │   ├── layout.tsx            # Root layout & font Inter
│   │   └── page.tsx              # Entry point aplikasi
│   ├── components/
│   │   ├── DocuFlowApp.tsx       # Shell TailAdmin, sidebar, topbar, ID/EN & dark mode
│   │   ├── DashboardOverview.tsx # Kartu KPI, launchpad alat, & riwayat lokal
│   │   ├── tools/
│   │   │   ├── MergePdfTool.tsx  # Fitur Gabung PDF + Target MB
│   │   │   ├── SplitPdfTool.tsx  # Fitur Pisah PDF (MB / Rentang / N halaman)
│   │   │   ├── CompressTool.tsx  # Fitur Kompresor Pintar PDF & Gambar
│   │   │   └── ConvertTool.tsx   # Fitur Konverter Format Universal
│   │   └── ui/
│   │       ├── Dropzone.tsx
│   │       ├── ResultPanel.tsx
│   │       └── TargetSizeControl.tsx
│   ├── lib/
│   │   ├── formatters.ts         # Utilitas ukuran file, rentang halaman, & ZIP
│   │   ├── i18n.tsx              # Context & kamus Bahasa Indonesia / Inggris
│   │   ├── imageEngine.ts        # Mesin konversi & kompresi gambar
│   │   └── pdfEngine.ts          # Mesin gabung, pisah, kompres, & render PDF
│   └── types/
│       └── tools.ts              # Definisi tipe TypeScript
├── next.config.mjs
├── tailwind.config.ts
└── package.json
```

---

## 🔒 Privasi & Keamanan

Semua file yang Anda pilih diproses sepenuhnya di memori browser pada perangkat lokal Anda. Tidak ada dokumen atau gambar yang dikirim, disimpan, atau dilacak oleh server pihak ketiga mana pun.

---

## 📄 Lisensi

Proyek ini dirilis untuk penggunaan pribadi maupun pengembangan lebih lanjut. Silakan sesuaikan dengan kebutuhan tim atau proyek Anda.
