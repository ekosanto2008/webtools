"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type Language = "en" | "id";

export const TRANSLATIONS = {
  en: {
    // Brand & Layout
    brandSub: "TailAdmin File Suite",
    navOverview: "OVERVIEW",
    navTools: "PDF & FILE TOOLS",
    navDashboard: "Dashboard",
    navMerge: "Merge PDF",
    navSplit: "Split PDF",
    navCompress: "Smart Compress",
    navConvert: "Format Converter",
    privateEngineTitle: "Private Client-Side Engine",
    privateEngineDesc:
      "All PDF merging, splitting, MB compression, and format conversions run directly on your PC.",
    searchPlaceholder: "Search tools (merge, split, MB, webp)...",
    offlineReady: "Offline Ready",
    switchToLight: "Switch to Light Mode",
    switchToDark: "Switch to Dark Mode",
    languageLabel: "Language",

    // Dashboard
    kpiTasks: "Tasks Completed",
    kpiActive: "Active",
    kpiSaved: "Storage Saved Locally",
    kpiFormatsTitle: "6 Formats",
    kpiFormatsDesc: "PDF, PNG, JPG, WebP, BMP, ICO",
    kpiLocalTitle: "100% Local",
    kpiLocalDesc: "Files Never Leave Your Browser",
    studioTitle: "Document & Media Studio",
    studioSub: "Select a workspace to begin",
    openTool: "Open Tool",
    cardMergeDesc:
      "Combine multiple PDFs in custom order with optional target MB size cap.",
    cardMergeBadge: "Target MB",
    cardSplitDesc:
      "Divide by max MB per part, custom page ranges, every N pages, or all pages.",
    cardSplitBadge: "Split by MB",
    cardCompressDesc:
      "Shrink PDF, PNG, JPG, WebP, and BMP files to your exact chosen MB limit.",
    cardCompressBadge: "Exact Size",
    cardConvertDesc:
      "Convert PNG, JPG, WebP, BMP, ICO, and PDF both ways with DPI & quality controls.",
    cardConvertBadge: "6+ Formats",
    recentActivity: "Recent Local Activity",
    clearLog: "Clear Log",
    noActivityTitle: "No files processed yet",
    noActivityDesc:
      "Run any PDF merge, split, compression, or format conversion to track savings here.",
    colTool: "Tool",
    colFile: "File",
    colDetails: "Details",
    colSizeChange: "Size Change",
    colTime: "Time",

    // Shared UI
    quickPresets: "Quick presets:",
    targetSizeDefaultTitle: "Target Output Size (MB)",
    targetSizeDefaultDesc:
      "Automatically optimizes quality & resolution so the output stays under your chosen MB limit.",
    readyToDownload: "Ready to Download",
    fileSingular: "file",
    filePlural: "files",
    pageSingular: "page",
    pagePlural: "pages",
    totalOutput: "Total output:",
    savedLabel: "Saved",
    downloadAllZip: "Download All (.ZIP)",
    clear: "Clear",
    clearAll: "Clear All",
    download: "Download",

    // Merge PDF
    mergeTitle: "Merge PDF Documents",
    mergeDesc:
      "Combine multiple PDFs in custom order and optionally cap the final output size in MB.",
    mergeDropTitle: "Drop PDF files here or click to browse",
    mergeDropSub: "Select 2 or more PDFs. You can reorder them before merging.",
    mergeBadge1: "PDF",
    mergeBadge2: "Unlimited Local Merge",
    mergeBadge3: "Optional Target MB Cap",
    mergeOrder: "Merge Order",
    outputFilename: "Output Filename",
    outputFilenameDesc: "Name your combined PDF document.",
    limitMergedTitle: "Limit Merged Output Size (MB)",
    limitMergedDesc:
      "Auto-compress the final merged PDF if it exceeds your chosen MB size.",
    mergeErrInvalid: "Please select valid PDF files.",
    mergeErrMin: "Add at least 2 PDF files to merge.",
    mergeBtnIdle: "Merge",
    mergeBtnBusy: "Merging PDFs...",
    mergePreparing: "Preparing PDF documents...",
    moveUp: "Move up",
    moveDown: "Move down",
    remove: "Remove",

    // Split PDF
    splitTitle: "Split PDF Document",
    splitDesc:
      "Split by max file size (MB), custom page ranges, every N pages, or extract all pages into a ZIP.",
    splitDropTitle: "Drop a PDF file here to split",
    splitDropSub: "Choose how to divide pages or cap each part by MB.",
    splitBadge1: "Split by MB",
    splitBadge2: "Custom Ranges",
    splitBadge3: "Every N Pages",
    splitBadge4: "Auto ZIP",
    changeFile: "Change File",
    splitModeLabel: "Split Mode",
    modeMaxSize: "By Max Size (MB)",
    modeMaxSizeDesc: "Auto-split so every part stays under your chosen MB",
    modeRanges: "Custom Ranges",
    modeRangesDesc: "Extract specific ranges like 1-3, 5, 7-10",
    modeEveryN: "Every N Pages",
    modeEveryNDesc: "Divide equally into fixed-page chunks",
    modeAll: "All Pages",
    modeAllDesc: "Export every single page as its own PDF",
    splitMaxSizeTitle: "Maximum Size per Split File (MB)",
    splitMaxSizeDesc:
      "Pages are automatically grouped so every resulting PDF stays under this MB limit.",
    pageRangesLabel: "Page Ranges (comma-separated)",
    pageRangesHint:
      "Each comma-separated entry generates one output PDF. Example:",
    validPages: "Valid pages:",
    pagesPerFileLabel: "Pages per Output File",
    pagesPerFileDesc: "Split the PDF into equal segments of N pages each.",
    producesFiles: "Produces",
    outputFilesSuffix: "output file(s)",
    pagesPerPdf: "pages per PDF",
    allPagesInfo:
      "Every page will be extracted into its own standalone PDF file, ready for individual download or 1-click ZIP export.",
    splitBtnIdle: "Split PDF Now",
    splitBtnBusy: "Splitting PDF...",
    splitAnalyzing: "Analyzing PDF...",
    splitErrInvalid: "Please select a valid PDF file.",
    splitErrRead:
      "Unable to read PDF pages. The file may be corrupted or encrypted.",

    // Compress
    compressTitle: "Smart File Compressor",
    compressDesc:
      "Shrink PDFs and images to an exact Target Size (MB) or choose a balanced quality preset.",
    compressDropTitle: "Drop PDFs or Images to compress",
    compressDropSub:
      "Supports batch compression with live Before vs. After savings.",
    compressBadgeTarget: "Exact MB Target",
    selectedFiles: "Selected Files",
    strategyTargetTitle: "Choose Target Size (MB)",
    strategyTargetDesc: "Set an exact MB cap (e.g. 0.5 MB, 1 MB, 2 MB)",
    strategyPresetTitle: "Quality Presets",
    strategyPresetDesc: "Extreme, Recommended, or Light compression",
    compressTargetTitle: "Target File Size per File (MB)",
    compressTargetDesc:
      "Adaptive binary search adjusts DPI & compression to get the sharpest result under your MB limit.",
    presetExtremeTitle: "Extreme Compression",
    presetExtremeDesc: "Smallest size, ideal for email & forms",
    presetExtremeBadge: "~60–80% smaller",
    presetRecTitle: "Recommended",
    presetRecDesc: "Balanced clarity and file size",
    presetRecBadge: "~40–60% smaller",
    presetLightTitle: "Light Optimization",
    presetLightDesc: "High visual sharpness, gentle reduction",
    presetLightBadge: "~15–35% smaller",
    compressBtnIdle: "Compress",
    compressBtnBusy: "Compressing...",
    compressErrInvalid:
      "Please select PDF or image files (PNG, JPG, WebP, BMP).",
    compressAllDone: "All files compressed!",

    // Convert
    convertTitle: "Universal Format Converter",
    convertDesc:
      "Convert between PNG, JPG, WebP, BMP, ICO, and PDF with resolution & target MB controls.",
    dirImgToAnyTitle: "Images → PNG / JPG / WebP / BMP / ICO / PDF",
    dirImgToAnyDesc: "Batch convert image formats or combine images into PDF",
    dirPdfToImgTitle: "PDF → PNG / JPG / WebP Images",
    dirPdfToImgDesc: "Render PDF pages to high-DPI images with ZIP export",
    convertDropPdfTitle: "Drop a PDF to export pages as images",
    convertDropPdfSub: "Select 1 PDF file. Export all pages or a custom range.",
    convertDropImgTitle: "Drop images here to convert format",
    convertDropImgSub: "Supports PNG, JPG, WebP, BMP, GIF, and SVG inputs.",
    inputQueue: "Input Queue",
    outputFormat: "Output Format",
    tagLossless: "Lossless",
    tagCompact: "Compact",
    tagModernWeb: "Modern Web",
    tagDocument: "Document",
    tagBitmap: "Bitmap",
    tagIcon: "Icon 256px",
    tagCrisp: "Crisp Lossless",
    tagSmall: "Small Size",
    tagWebOpt: "Web Optimized",
    renderDpi: "Render Resolution (DPI)",
    dpiBalanced: "(Balanced)",
    dpiPrint: "(Print)",
    pageFilterOpt: "Page Filter (Optional)",
    pageFilterHint: "Leave blank for all pages, or enter e.g.",
    allPagesPlaceholder: "All pages",
    outputQuality: "Output Quality",
    combineSinglePdf: "Combine all images into 1 PDF",
    pageSizeLabel: "Page Size:",
    capConvertedTitle: "Cap Converted File Size (MB)",
    capConvertedDesc:
      "Optional: keep each converted output under your chosen MB limit.",
    convertBtnBusy: "Converting...",
    exportTo: "Export to",
    convertTo: "Convert to",
    convertDone: "Conversion complete!",
    convertErrPdf: "Please select a valid PDF file.",
    convertErrImg:
      "Please select valid image files (PNG, JPG, WebP, BMP, GIF, SVG).",
  },
  id: {
    // Brand & Layout
    brandSub: "Suite File TailAdmin",
    navOverview: "RINGKASAN",
    navTools: "ALAT PDF & FILE",
    navDashboard: "Dasbor",
    navMerge: "Gabung PDF",
    navSplit: "Pisah PDF",
    navCompress: "Kompres Pintar",
    navConvert: "Konversi Format",
    privateEngineTitle: "Mesin Lokal 100% Privat",
    privateEngineDesc:
      "Semua proses gabung, pisah, kompres MB, dan konversi format berjalan langsung di PC Anda.",
    searchPlaceholder: "Cari alat (gabung, pisah, MB, webp)...",
    offlineReady: "Siap Offline",
    switchToLight: "Ubah ke Mode Terang",
    switchToDark: "Ubah ke Mode Gelap",
    languageLabel: "Bahasa",

    // Dashboard
    kpiTasks: "Tugas Selesai",
    kpiActive: "Aktif",
    kpiSaved: "Penyimpanan Dihemat",
    kpiFormatsTitle: "6 Format",
    kpiFormatsDesc: "PDF, PNG, JPG, WebP, BMP, ICO",
    kpiLocalTitle: "100% Lokal",
    kpiLocalDesc: "File Tidak Pernah Keluar Browser",
    studioTitle: "Studio Dokumen & Media",
    studioSub: "Pilih alat untuk memulai",
    openTool: "Buka Alat",
    cardMergeDesc:
      "Gabungkan beberapa PDF sesuai urutan dengan batas ukuran output MB opsional.",
    cardMergeBadge: "Target MB",
    cardSplitDesc:
      "Pisahkan berdasarkan maks MB per bagian, rentang halaman, tiap N halaman, atau semua halaman.",
    cardSplitBadge: "Pisah per MB",
    cardCompressDesc:
      "Perkecil file PDF, PNG, JPG, WebP, dan BMP sesuai batas MB yang Anda tentukan.",
    cardCompressBadge: "Ukuran Pasti",
    cardConvertDesc:
      "Konversi PNG, JPG, WebP, BMP, ICO, dan PDF dua arah dengan kontrol DPI & kualitas.",
    cardConvertBadge: "6+ Format",
    recentActivity: "Aktivitas Lokal Terbaru",
    clearLog: "Hapus Riwayat",
    noActivityTitle: "Belum ada file diproses",
    noActivityDesc:
      "Jalankan gabung PDF, pisah, kompresi, atau konversi format untuk melacak penghematan di sini.",
    colTool: "Alat",
    colFile: "File",
    colDetails: "Detail",
    colSizeChange: "Perubahan Ukuran",
    colTime: "Waktu",

    // Shared UI
    quickPresets: "Preset cepat:",
    targetSizeDefaultTitle: "Target Ukuran Output (MB)",
    targetSizeDefaultDesc:
      "Otomatis mengoptimalkan kualitas & resolusi agar hasil tetap di bawah batas MB pilihan Anda.",
    readyToDownload: "Siap Diunduh",
    fileSingular: "file",
    filePlural: "file",
    pageSingular: "halaman",
    pagePlural: "halaman",
    totalOutput: "Total hasil:",
    savedLabel: "Hemat",
    downloadAllZip: "Unduh Semua (.ZIP)",
    clear: "Bersihkan",
    clearAll: "Hapus Semua",
    download: "Unduh",

    // Merge PDF
    mergeTitle: "Gabungkan Dokumen PDF",
    mergeDesc:
      "Satukan beberapa PDF sesuai urutan dan batasi ukuran hasil akhir dalam MB jika diperlukan.",
    mergeDropTitle: "Tarik file PDF ke sini atau klik untuk memilih",
    mergeDropSub:
      "Pilih 2 PDF atau lebih. Anda dapat mengatur urutannya sebelum digabungkan.",
    mergeBadge1: "PDF",
    mergeBadge2: "Gabung Lokal Tanpa Batas",
    mergeBadge3: "Target MB Opsional",
    mergeOrder: "Urutan Penggabungan",
    outputFilename: "Nama File Output",
    outputFilenameDesc: "Beri nama dokumen PDF gabungan Anda.",
    limitMergedTitle: "Batasi Ukuran Hasil Gabungan (MB)",
    limitMergedDesc:
      "Otomatis kompres PDF gabungan jika melebihi batas MB yang dipilih.",
    mergeErrInvalid: "Harap pilih file PDF yang valid.",
    mergeErrMin: "Tambahkan minimal 2 file PDF untuk digabungkan.",
    mergeBtnIdle: "Gabungkan",
    mergeBtnBusy: "Menggabungkan PDF...",
    mergePreparing: "Menyiapkan dokumen PDF...",
    moveUp: "Naikkan",
    moveDown: "Turunkan",
    remove: "Hapus",

    // Split PDF
    splitTitle: "Pisahkan Dokumen PDF",
    splitDesc:
      "Pisahkan berdasarkan maks ukuran (MB), rentang halaman kustom, tiap N halaman, atau ekstrak semua halaman ke ZIP.",
    splitDropTitle: "Tarik file PDF ke sini untuk dipisahkan",
    splitDropSub:
      "Pilih cara membagi halaman atau batasi tiap bagian dalam MB.",
    splitBadge1: "Pisah per MB",
    splitBadge2: "Rentang Kustom",
    splitBadge3: "Tiap N Halaman",
    splitBadge4: "ZIP Otomatis",
    changeFile: "Ganti File",
    splitModeLabel: "Mode Pemisahan",
    modeMaxSize: "Batas Ukuran (MB)",
    modeMaxSizeDesc: "Pisah otomatis agar tiap file di bawah batas MB pilihan",
    modeRanges: "Rentang Halaman",
    modeRangesDesc: "Ekstrak halaman tertentu seperti 1-3, 5, 7-10",
    modeEveryN: "Tiap N Halaman",
    modeEveryNDesc: "Bagi rata menjadi potongan berisi N halaman",
    modeAll: "Semua Halaman",
    modeAllDesc: "Ekspor setiap halaman menjadi PDF terpisah",
    splitMaxSizeTitle: "Ukuran Maksimal per File Pisahan (MB)",
    splitMaxSizeDesc:
      "Halaman dikelompokkan otomatis agar setiap file PDF hasil tetap di bawah batas MB ini.",
    pageRangesLabel: "Rentang Halaman (pisahkan dengan koma)",
    pageRangesHint:
      "Setiap entri yang dipisah koma menghasilkan 1 file PDF. Contoh:",
    validPages: "Halaman valid:",
    pagesPerFileLabel: "Jumlah Halaman per File",
    pagesPerFileDesc: "Bagi PDF menjadi beberapa bagian berisi N halaman.",
    producesFiles: "Menghasilkan",
    outputFilesSuffix: "file output",
    pagesPerPdf: "halaman per PDF",
    allPagesInfo:
      "Setiap halaman akan diekstrak menjadi file PDF tersendiri, siap diunduh satuan atau sekaligus dalam 1 klik ZIP.",
    splitBtnIdle: "Pisahkan PDF Sekarang",
    splitBtnBusy: "Memisahkan PDF...",
    splitAnalyzing: "Menganalisis PDF...",
    splitErrInvalid: "Harap pilih file PDF yang valid.",
    splitErrRead:
      "Gagal membaca halaman PDF. File mungkin rusak atau terkunci sandi.",

    // Compress
    compressTitle: "Kompresor File Pintar",
    compressDesc:
      "Perkecil ukuran PDF dan gambar ke Target Ukuran (MB) pasti atau pilih preset kualitas seimbang.",
    compressDropTitle: "Tarik PDF atau Gambar untuk dikompres",
    compressDropSub:
      "Mendukung kompresi massal dengan perbandingan ukuran Sebelum vs. Sesudah.",
    compressBadgeTarget: "Target MB Pasti",
    selectedFiles: "File Dipilih",
    strategyTargetTitle: "Pilih Target Ukuran (MB)",
    strategyTargetDesc: "Tentukan batas MB pasti (mis. 0.5 MB, 1 MB, 2 MB)",
    strategyPresetTitle: "Preset Kualitas",
    strategyPresetDesc: "Kompresi Ekstrem, Direkomendasikan, atau Ringan",
    compressTargetTitle: "Target Ukuran per File (MB)",
    compressTargetDesc:
      "Pencarian biner adaptif menyesuaikan DPI & kompresi untuk hasil paling tajam di bawah batas MB Anda.",
    presetExtremeTitle: "Kompresi Ekstrem",
    presetExtremeDesc: "Ukuran terkecil, cocok untuk email & formulir",
    presetExtremeBadge: "~60–80% lebih kecil",
    presetRecTitle: "Direkomendasikan",
    presetRecDesc: "Keseimbangan kejernihan dan ukuran file",
    presetRecBadge: "~40–60% lebih kecil",
    presetLightTitle: "Optimasi Ringan",
    presetLightDesc: "Ketajaman visual tinggi, pengurangan ringan",
    presetLightBadge: "~15–35% lebih kecil",
    compressBtnIdle: "Kompres",
    compressBtnBusy: "Mengompres...",
    compressErrInvalid:
      "Harap pilih file PDF atau gambar (PNG, JPG, WebP, BMP).",
    compressAllDone: "Semua file berhasil dikompres!",

    // Convert
    convertTitle: "Konverter Format Universal",
    convertDesc:
      "Ubah format antara PNG, JPG, WebP, BMP, ICO, dan PDF dengan kontrol resolusi & target MB.",
    dirImgToAnyTitle: "Gambar → PNG / JPG / WebP / BMP / ICO / PDF",
    dirImgToAnyDesc: "Konversi format gambar massal atau gabung gambar ke PDF",
    dirPdfToImgTitle: "PDF → Gambar PNG / JPG / WebP",
    dirPdfToImgDesc: "Render halaman PDF ke gambar DPI tinggi dengan ekspor ZIP",
    convertDropPdfTitle: "Tarik file PDF untuk diekspor menjadi gambar",
    convertDropPdfSub:
      "Pilih 1 file PDF. Ekspor semua halaman atau rentang tertentu.",
    convertDropImgTitle: "Tarik gambar ke sini untuk ubah format",
    convertDropImgSub: "Mendukung input PNG, JPG, WebP, BMP, GIF, dan SVG.",
    inputQueue: "Antrean Input",
    outputFormat: "Format Output",
    tagLossless: "Tanpa Kompresi",
    tagCompact: "Ringkas",
    tagModernWeb: "Web Modern",
    tagDocument: "Dokumen",
    tagBitmap: "Bitmap",
    tagIcon: "Ikon 256px",
    tagCrisp: "Tajam Lossless",
    tagSmall: "Ukuran Kecil",
    tagWebOpt: "Optimal Web",
    renderDpi: "Resolusi Render (DPI)",
    dpiBalanced: "(Seimbang)",
    dpiPrint: "(Cetak)",
    pageFilterOpt: "Filter Halaman (Opsional)",
    pageFilterHint: "Kosongkan untuk semua halaman, atau isi mis.",
    allPagesPlaceholder: "Semua halaman",
    outputQuality: "Kualitas Output",
    combineSinglePdf: "Gabungkan semua gambar ke 1 PDF",
    pageSizeLabel: "Ukuran Halaman:",
    capConvertedTitle: "Batasi Ukuran Hasil Konversi (MB)",
    capConvertedDesc:
      "Opsional: jaga setiap file hasil konversi tetap di bawah batas MB pilihan Anda.",
    convertBtnBusy: "Mengonversi...",
    exportTo: "Ekspor ke",
    convertTo: "Konversi ke",
    convertDone: "Konversi selesai!",
    convertErrPdf: "Harap pilih file PDF yang valid.",
    convertErrImg:
      "Harap pilih file gambar yang valid (PNG, JPG, WebP, BMP, GIF, SVG).",
  },
} as const;

export type TranslationKeys = {
  [K in keyof (typeof TRANSLATIONS)["en"]]: string;
};

interface LanguageContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  t: TranslationKeys;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: "en",
  setLang: () => {},
  t: TRANSLATIONS.en,
});

const LANG_STORAGE_KEY = "docuflow_lang";

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>("en");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === "en" || saved === "id") {
        setLangState(saved);
        document.documentElement.lang = saved;
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const setLang = (next: Language) => {
    setLangState(next);
    document.documentElement.lang = next;
    try {
      localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <LanguageContext.Provider value={{ lang, setLang, t: TRANSLATIONS[lang] }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
