import { PDFDocument } from "pdf-lib";
import { parsePageRangeGroups, stripExt } from "./formatters";
import type { ProcessedFile } from "@/types/tools";

type PdfJsModule = typeof import("pdfjs-dist");

let cachedPdfJs: PdfJsModule | null = null;

async function getPdfJs(): Promise<PdfJsModule> {
  if (cachedPdfJs) return cachedPdfJs;
  const pdfjsLib = await import("pdfjs-dist");
  if (typeof window !== "undefined") {
    pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  }
  cachedPdfJs = pdfjsLib;
  return pdfjsLib;
}

function bytesToPdfBlob(bytes: Uint8Array): Blob {
  return new Blob([bytes.slice().buffer], { type: "application/pdf" });
}

export async function getPdfPageCount(file: File): Promise<number> {
  const buf = await file.arrayBuffer();
  const doc = await PDFDocument.load(buf, { ignoreEncryption: true });
  return doc.getPageCount();
}

/**
 * Renders every page of a PDF to JPEG at a given scale and quality,
 * then packs them into a clean, lightweight PDF.
 */
async function rebuildPdfViaCanvas(
  pdfBytes: Uint8Array,
  scale: number,
  jpegQuality: number,
  onPageProgress?: (current: number, total: number) => void
): Promise<Uint8Array> {
  const pdfjsLib = await getPdfJs();
  const loadingTask = pdfjsLib.getDocument({ data: pdfBytes.slice() });
  const srcPdf = await loadingTask.promise;
  const totalPages = srcPdf.numPages;

  const outPdf = await PDFDocument.create();

  for (let i = 1; i <= totalPages; i++) {
    const page = await srcPdf.getPage(i);
    const originalViewport = page.getViewport({ scale: 1 });
    const renderViewport = page.getViewport({ scale });

    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.floor(renderViewport.width));
    canvas.height = Math.max(1, Math.floor(renderViewport.height));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Unable to initialize 2D canvas context.");

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({
      canvasContext: ctx,
      viewport: renderViewport,
    }).promise;

    const jpegBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("Canvas JPEG encoding failed"))),
        "image/jpeg",
        jpegQuality
      );
    });

    const jpegBytes = new Uint8Array(await jpegBlob.arrayBuffer());
    const embeddedImage = await outPdf.embedJpg(jpegBytes);

    const newPage = outPdf.addPage([
      originalViewport.width,
      originalViewport.height,
    ]);
    newPage.drawImage(embeddedImage, {
      x: 0,
      y: 0,
      width: originalViewport.width,
      height: originalViewport.height,
    });

    canvas.width = 0;
    canvas.height = 0;
    onPageProgress?.(i, totalPages);
  }

  await srcPdf.destroy();
  return outPdf.save({ useObjectStreams: true });
}

/**
 * Compresses a PDF to fit under `targetSizeMB` using adaptive quality & DPI search.
 */
export async function compressPdfToTargetMB(
  source: File | Uint8Array,
  targetSizeMB: number,
  outputFileName: string,
  onProgress?: (percent: number, label: string) => void
): Promise<ProcessedFile> {
  const rawBytes =
    source instanceof File ? new Uint8Array(await source.arrayBuffer()) : source;
  const targetBytes = Math.max(0.05, targetSizeMB) * 1024 * 1024;

  // Step 1: Try lossless structural repack first
  onProgress?.(10, "Optimizing PDF structure...");
  let bestBytes = rawBytes;
  try {
    const doc = await PDFDocument.load(rawBytes, { ignoreEncryption: true });
    const repacked = await doc.save({ useObjectStreams: true });
    if (repacked.byteLength < bestBytes.byteLength) {
      bestBytes = repacked;
    }
    if (bestBytes.byteLength <= targetBytes) {
      onProgress?.(100, "Already within target size");
      const blob = bytesToPdfBlob(bestBytes);
      return {
        id: crypto.randomUUID(),
        name: outputFileName,
        blob,
        size: blob.size,
        originalSize: rawBytes.byteLength,
        mimeType: "application/pdf",
        pageCount: doc.getPageCount(),
      };
    }
  } catch {
    // Fallback directly to raster optimization
  }

  // Step 2: Adaptive quality/scale ladder + binary refinement
  const ratio = targetBytes / Math.max(1, rawBytes.byteLength);
  const initialScale = ratio > 0.65 ? 1.5 : ratio > 0.35 ? 1.25 : ratio > 0.15 ? 1.0 : 0.78;

  const candidates: Array<{ scale: number; quality: number }> = [
    { scale: initialScale, quality: 0.78 },
    { scale: Math.max(0.75, initialScale * 0.85), quality: 0.58 },
    { scale: Math.max(0.62, initialScale * 0.7), quality: 0.42 },
    { scale: 0.55, quality: 0.3 },
    { scale: 0.45, quality: 0.22 },
  ];

  let chosenBytes: Uint8Array | null = null;
  let smallestBytes: Uint8Array = bestBytes;

  for (let idx = 0; idx < candidates.length; idx++) {
    const { scale, quality } = candidates[idx];
    const basePct = 15 + Math.round((idx / candidates.length) * 75);
    onProgress?.(
      basePct,
      `Pass ${idx + 1}/${candidates.length}: optimizing (${Math.round(scale * 72)} DPI, Q${Math.round(quality * 100)})...`
    );

    const attempt = await rebuildPdfViaCanvas(rawBytes, scale, quality);

    if (attempt.byteLength < smallestBytes.byteLength) {
      smallestBytes = attempt;
    }

    if (attempt.byteLength <= targetBytes) {
      chosenBytes = attempt;
      // If we undershot dramatically on a later pass, try one midpoint upgrade for better crispness
      if (idx > 0 && attempt.byteLength < targetBytes * 0.72) {
        const prev = candidates[idx - 1];
        const midScale = (scale + prev.scale) / 2;
        const midQuality = (quality + prev.quality) / 2;
        onProgress?.(92, "Refining visual quality near target limit...");
        const refined = await rebuildPdfViaCanvas(rawBytes, midScale, midQuality);
        if (refined.byteLength <= targetBytes && refined.byteLength > attempt.byteLength) {
          chosenBytes = refined;
        }
      }
      break;
    }
  }

  const finalBytes = chosenBytes ?? smallestBytes;
  onProgress?.(100, "Compression complete");

  const finalDoc = await PDFDocument.load(finalBytes, { ignoreEncryption: true });
  const blob = bytesToPdfBlob(finalBytes);

  return {
    id: crypto.randomUUID(),
    name: outputFileName,
    blob,
    size: blob.size,
    originalSize: rawBytes.byteLength,
    mimeType: "application/pdf",
    pageCount: finalDoc.getPageCount(),
  };
}

export async function compressPdfByPreset(
  file: File,
  level: "light" | "recommended" | "extreme",
  onProgress?: (percent: number, label: string) => void
): Promise<ProcessedFile> {
  const presets = {
    light: { scale: 1.65, quality: 0.82 },
    recommended: { scale: 1.25, quality: 0.62 },
    extreme: { scale: 0.85, quality: 0.36 },
  };
  const { scale, quality } = presets[level];
  const rawBytes = new Uint8Array(await file.arrayBuffer());

  const outBytes = await rebuildPdfViaCanvas(rawBytes, scale, quality, (c, t) => {
    onProgress?.(Math.round((c / t) * 95), `Compressing page ${c} of ${t}...`);
  });

  onProgress?.(100, "Done");
  const finalBytes = outBytes.byteLength < rawBytes.byteLength ? outBytes : rawBytes;
  const doc = await PDFDocument.load(finalBytes, { ignoreEncryption: true });
  const blob = bytesToPdfBlob(finalBytes);

  return {
    id: crypto.randomUUID(),
    name: `${stripExt(file.name)}_compressed.pdf`,
    blob,
    size: blob.size,
    originalSize: file.size,
    mimeType: "application/pdf",
    pageCount: doc.getPageCount(),
  };
}

/**
 * Merges multiple PDF files in order, with optional Target Output Size (MB) enforcement.
 */
export async function mergePdfs(
  files: File[],
  options: {
    outputName?: string;
    targetSizeMB?: number;
    onProgress?: (percent: number, label: string) => void;
  } = {}
): Promise<ProcessedFile> {
  const { outputName = "merged_document.pdf", targetSizeMB, onProgress } = options;
  const mergedPdf = await PDFDocument.create();
  let totalOriginalSize = 0;

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    totalOriginalSize += file.size;
    onProgress?.(
      Math.round(((i + 0.5) / files.length) * (targetSizeMB ? 45 : 90)),
      `Merging ${file.name} (${i + 1}/${files.length})...`
    );
    const bytes = await file.arrayBuffer();
    const srcDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
    const copiedPages = await mergedPdf.copyPages(srcDoc, srcDoc.getPageIndices());
    copiedPages.forEach((p) => mergedPdf.addPage(p));
  }

  onProgress?.(targetSizeMB ? 50 : 95, "Finalizing merged PDF...");
  const mergedBytes = await mergedPdf.save({ useObjectStreams: true });
  const finalName = outputName.toLowerCase().endsWith(".pdf")
    ? outputName
    : `${outputName}.pdf`;

  if (targetSizeMB && targetSizeMB > 0 && mergedBytes.byteLength > targetSizeMB * 1024 * 1024) {
    const compressed = await compressPdfToTargetMB(
      mergedBytes,
      targetSizeMB,
      finalName,
      (pct, label) => {
        onProgress?.(50 + Math.round(pct * 0.5), label);
      }
    );
    return {
      ...compressed,
      originalSize: totalOriginalSize,
    };
  }

  onProgress?.(100, "Merge complete");
  const blob = bytesToPdfBlob(mergedBytes);

  return {
    id: crypto.randomUUID(),
    name: finalName,
    blob,
    size: blob.size,
    originalSize: totalOriginalSize,
    mimeType: "application/pdf",
    pageCount: mergedPdf.getPageCount(),
  };
}

export type SplitMode = "ranges" | "every-n" | "all" | "max-size";

export async function splitPdf(
  file: File,
  options: {
    mode: SplitMode;
    ranges?: string;
    everyN?: number;
    maxSizeMB?: number;
    onProgress?: (percent: number, label: string) => void;
  }
): Promise<ProcessedFile[]> {
  const { mode, ranges = "", everyN = 1, maxSizeMB = 2, onProgress } = options;
  const baseName = stripExt(file.name);
  const srcBytes = await file.arrayBuffer();
  const srcDoc = await PDFDocument.load(srcBytes, { ignoreEncryption: true });
  const totalPages = srcDoc.getPageCount();

  if (mode === "max-size") {
    const maxBytes = Math.max(0.1, maxSizeMB) * 1024 * 1024;
    const results: ProcessedFile[] = [];
    let currentIndices: number[] = [];
    let lastValidBytes: Uint8Array | null = null;
    let partNum = 1;

    const flushChunk = async (indices: number[], knownBytes?: Uint8Array) => {
      let bytes = knownBytes;
      if (!bytes) {
        const subDoc = await PDFDocument.create();
        const copied = await subDoc.copyPages(srcDoc, indices);
        copied.forEach((p) => subDoc.addPage(p));
        bytes = await subDoc.save({ useObjectStreams: true });
      }

      const fileName = `${baseName}_part${partNum}_p${indices[0] + 1}-${indices[indices.length - 1] + 1}.pdf`;

      if (bytes.byteLength > maxBytes) {
        const fitted = await compressPdfToTargetMB(bytes, maxSizeMB, fileName);
        results.push(fitted);
      } else {
        const blob = bytesToPdfBlob(bytes);
        results.push({
          id: crypto.randomUUID(),
          name: fileName,
          blob,
          size: blob.size,
          mimeType: "application/pdf",
          pageCount: indices.length,
        });
      }
      partNum++;
    };

    for (let i = 0; i < totalPages; i++) {
      onProgress?.(
        Math.round(((i + 1) / totalPages) * 95),
        `Measuring page ${i + 1} of ${totalPages} against ${maxSizeMB} MB limit...`
      );

      const testIndices = [...currentIndices, i];
      const testDoc = await PDFDocument.create();
      const copied = await testDoc.copyPages(srcDoc, testIndices);
      copied.forEach((p) => testDoc.addPage(p));
      const testBytes = await testDoc.save({ useObjectStreams: true });

      if (testBytes.byteLength <= maxBytes) {
        currentIndices = testIndices;
        lastValidBytes = testBytes;
      } else if (currentIndices.length > 0) {
        await flushChunk(currentIndices, lastValidBytes ?? undefined);
        currentIndices = [i];
        const singleDoc = await PDFDocument.create();
        const singleCopied = await singleDoc.copyPages(srcDoc, [i]);
        singleCopied.forEach((p) => singleDoc.addPage(p));
        lastValidBytes = await singleDoc.save({ useObjectStreams: true });
      } else {
        // Single page itself exceeds maxBytes; flush and auto-compress it to fit
        await flushChunk([i], testBytes);
        currentIndices = [];
        lastValidBytes = null;
      }
    }

    if (currentIndices.length > 0) {
      await flushChunk(currentIndices, lastValidBytes ?? undefined);
    }

    onProgress?.(100, "Split complete");
    return results;
  }

  let pageGroups: number[][] = [];
  if (mode === "ranges") {
    pageGroups = parsePageRangeGroups(ranges, totalPages);
    if (pageGroups.length === 0) {
      throw new Error(`Invalid page range. Enter values between 1 and ${totalPages} (e.g., 1-3, 4-6).`);
    }
  } else if (mode === "every-n") {
    const step = Math.max(1, Math.floor(everyN));
    for (let i = 0; i < totalPages; i += step) {
      const group: number[] = [];
      for (let j = i; j < Math.min(i + step, totalPages); j++) {
        group.push(j);
      }
      pageGroups.push(group);
    }
  } else {
    // all pages
    for (let i = 0; i < totalPages; i++) {
      pageGroups.push([i]);
    }
  }

  const results: ProcessedFile[] = [];
  for (let g = 0; g < pageGroups.length; g++) {
    const indices = pageGroups[g];
    onProgress?.(
      Math.round(((g + 1) / pageGroups.length) * 95),
      `Creating part ${g + 1} of ${pageGroups.length}...`
    );

    const subDoc = await PDFDocument.create();
    const copied = await subDoc.copyPages(srcDoc, indices);
    copied.forEach((p) => subDoc.addPage(p));
    const outBytes = await subDoc.save({ useObjectStreams: true });
    const blob = bytesToPdfBlob(outBytes);

    const rangeLabel =
      indices.length === 1
        ? `p${indices[0] + 1}`
        : `p${indices[0] + 1}-${indices[indices.length - 1] + 1}`;

    results.push({
      id: crypto.randomUUID(),
      name: `${baseName}_${rangeLabel}.pdf`,
      blob,
      size: blob.size,
      mimeType: "application/pdf",
      pageCount: indices.length,
    });
  }

  onProgress?.(100, "Split complete");
  return results;
}

/**
 * Converts PDF pages to PNG, JPG, or WebP images.
 */
export async function pdfToImages(
  file: File,
  options: {
    format: "png" | "jpeg" | "webp";
    dpi: number;
    quality: number;
    pageRange?: string;
    onProgress?: (percent: number, label: string) => void;
  }
): Promise<ProcessedFile[]> {
  const { format, dpi, quality, pageRange, onProgress } = options;
  const pdfjsLib = await getPdfJs();
  const rawBytes = new Uint8Array(await file.arrayBuffer());
  const srcPdf = await pdfjsLib.getDocument({ data: rawBytes }).promise;
  const totalPages = srcPdf.numPages;

  let pageNumbers: number[] = [];
  if (pageRange && pageRange.trim()) {
    const groups = parsePageRangeGroups(pageRange, totalPages);
    const unique = new Set<number>();
    groups.flat().forEach((idx) => unique.add(idx + 1));
    pageNumbers = Array.from(unique).sort((a, b) => a - b);
  }
  if (pageNumbers.length === 0) {
    pageNumbers = Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const mimeMap = {
    png: "image/png",
    jpeg: "image/jpeg",
    webp: "image/webp",
  };
  const extMap = {
    png: "png",
    jpeg: "jpg",
    webp: "webp",
  };

  const scale = Math.max(0.5, dpi / 72);
  const baseName = stripExt(file.name);
  const results: ProcessedFile[] = [];

  for (let idx = 0; idx < pageNumbers.length; idx++) {
    const pageNum = pageNumbers[idx];
    onProgress?.(
      Math.round(((idx + 1) / pageNumbers.length) * 95),
      `Rendering page ${pageNum} of ${totalPages}...`
    );

    const page = await srcPdf.getPage(pageNum);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.floor(viewport.width));
    canvas.height = Math.max(1, Math.floor(viewport.height));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas context unavailable.");

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({ canvasContext: ctx, viewport }).promise;

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("Image export failed"))),
        mimeMap[format],
        format === "png" ? undefined : quality
      );
    });

    results.push({
      id: crypto.randomUUID(),
      name: `${baseName}_page_${pageNum}.${extMap[format]}`,
      blob,
      size: blob.size,
      mimeType: mimeMap[format],
      previewUrl: URL.createObjectURL(blob),
    });

    canvas.width = 0;
    canvas.height = 0;
  }

  await srcPdf.destroy();
  onProgress?.(100, "Export complete");
  return results;
}
