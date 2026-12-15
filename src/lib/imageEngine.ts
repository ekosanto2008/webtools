import { PDFDocument } from "pdf-lib";
import { stripExt } from "./formatters";
import { compressPdfToTargetMB } from "./pdfEngine";
import type { ImageOutputFormat, ProcessedFile } from "@/types/tools";

const MIME_BY_FORMAT: Record<ImageOutputFormat, string> = {
  png: "image/png",
  jpeg: "image/jpeg",
  webp: "image/webp",
  bmp: "image/bmp",
  ico: "image/x-icon",
};

const EXT_BY_FORMAT: Record<ImageOutputFormat, string> = {
  png: "png",
  jpeg: "jpg",
  webp: "webp",
  bmp: "bmp",
  ico: "ico",
};

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(`Could not decode image: ${file.name}`));
    };
    img.src = url;
  });
}

function drawToCanvas(
  img: HTMLImageElement,
  scale = 1,
  fillWhiteBg = false,
  forceSquareSize?: number
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  const w = forceSquareSize ?? Math.max(1, Math.round(img.naturalWidth * scale));
  const h = forceSquareSize ?? Math.max(1, Math.round(img.naturalHeight * scale));
  canvas.width = w;
  canvas.height = h;

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas context unavailable.");

  if (fillWhiteBg) {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
  }

  if (forceSquareSize) {
    const ratio = Math.min(w / img.naturalWidth, h / img.naturalHeight);
    const dw = Math.round(img.naturalWidth * ratio);
    const dh = Math.round(img.naturalHeight * ratio);
    const dx = Math.floor((w - dw) / 2);
    const dy = Math.floor((h - dh) / 2);
    ctx.drawImage(img, dx, dy, dw, dh);
  } else {
    ctx.drawImage(img, 0, 0, w, h);
  }
  return canvas;
}

/**
 * Encodes an HTMLCanvasElement into a true 24-bit uncompressed BMP Blob.
 */
function encodeCanvasToBmp(canvas: HTMLCanvasElement): Blob {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas context unavailable for BMP encoding.");
  const { width, height } = canvas;
  const imageData = ctx.getImageData(0, 0, width, height).data;

  const rowStride = Math.ceil((width * 3) / 4) * 4;
  const pixelArraySize = rowStride * height;
  const fileSize = 54 + pixelArraySize;
  const buffer = new ArrayBuffer(fileSize);
  const view = new DataView(buffer);

  // BITMAPFILEHEADER
  view.setUint8(0, 0x42); // B
  view.setUint8(1, 0x4d); // M
  view.setUint32(2, fileSize, true);
  view.setUint32(6, 0, true);
  view.setUint32(10, 54, true);

  // BITMAPINFOHEADER
  view.setUint32(14, 40, true);
  view.setInt32(18, width, true);
  view.setInt32(22, height, true); // bottom-up
  view.setUint16(26, 1, true);
  view.setUint16(28, 24, true);
  view.setUint32(30, 0, true);
  view.setUint32(34, pixelArraySize, true);
  view.setInt32(38, 2835, true);
  view.setInt32(42, 2835, true);
  view.setUint32(46, 0, true);
  view.setUint32(50, 0, true);

  const bytes = new Uint8Array(buffer);
  for (let y = 0; y < height; y++) {
    const srcY = height - 1 - y;
    const rowStart = 54 + y * rowStride;
    for (let x = 0; x < width; x++) {
      const srcIdx = (srcY * width + x) * 4;
      const dstIdx = rowStart + x * 3;
      bytes[dstIdx] = imageData[srcIdx + 2]; // B
      bytes[dstIdx + 1] = imageData[srcIdx + 1]; // G
      bytes[dstIdx + 2] = imageData[srcIdx]; // R
    }
  }

  return new Blob([buffer], { type: "image/bmp" });
}

/**
 * Encodes a PNG-backed Windows .ICO file (256x256 icon).
 */
async function encodeCanvasToIco(canvas: HTMLCanvasElement): Promise<Blob> {
  const pngBlob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("ICO PNG encoding failed"))), "image/png");
  });
  const pngBytes = new Uint8Array(await pngBlob.arrayBuffer());
  const headerSize = 6 + 16;
  const totalSize = headerSize + pngBytes.byteLength;
  const buffer = new ArrayBuffer(totalSize);
  const view = new DataView(buffer);

  // ICONDIR
  view.setUint16(0, 0, true);
  view.setUint16(2, 1, true); // type 1 = ICO
  view.setUint16(4, 1, true); // 1 image

  // ICONDIRENTRY
  view.setUint8(6, canvas.width >= 256 ? 0 : canvas.width);
  view.setUint8(7, canvas.height >= 256 ? 0 : canvas.height);
  view.setUint8(8, 0);
  view.setUint8(9, 0);
  view.setUint16(10, 1, true);
  view.setUint16(12, 32, true);
  view.setUint32(14, pngBytes.byteLength, true);
  view.setUint32(18, headerSize, true);

  new Uint8Array(buffer, headerSize).set(pngBytes);
  return new Blob([buffer], { type: "image/x-icon" });
}

async function canvasToFormatBlob(
  canvas: HTMLCanvasElement,
  format: ImageOutputFormat,
  quality: number
): Promise<Blob> {
  if (format === "bmp") return encodeCanvasToBmp(canvas);
  if (format === "ico") return encodeCanvasToIco(canvas);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error(`Failed to encode as ${format}`))),
      MIME_BY_FORMAT[format],
      format === "png" ? undefined : quality
    );
  });
}

/**
 * Converts and/or compresses a single image to a target format and optional Target Size (MB).
 */
export async function convertOrCompressImage(
  file: File,
  options: {
    format: ImageOutputFormat;
    quality?: number;
    targetSizeMB?: number;
  }
): Promise<ProcessedFile> {
  const { format, quality = 0.88, targetSizeMB } = options;
  const img = await loadImageElement(file);
  const fillWhiteBg = format === "jpeg" || format === "bmp";
  const forceSquare = format === "ico" ? 256 : undefined;

  let finalBlob: Blob;

  if (targetSizeMB && targetSizeMB > 0 && format !== "ico") {
    const targetBytes = Math.max(0.02, targetSizeMB) * 1024 * 1024;
    const lossy = format === "jpeg" || format === "webp";
    let scale = 1.0;
    let bestBlob: Blob | null = null;

    // Try binary search on quality at decreasing resolution steps if needed
    for (let scaleStep = 0; scaleStep < 6; scaleStep++) {
      const canvas = drawToCanvas(img, scale, fillWhiteBg);

      if (!lossy) {
        const blob = await canvasToFormatBlob(canvas, format, 1);
        canvas.width = 0;
        canvas.height = 0;
        bestBlob = blob;
        if (blob.size <= targetBytes) break;
        scale *= Math.max(0.55, Math.sqrt(targetBytes / blob.size) * 0.94);
        continue;
      }

      // First check max quality at current scale
      const highBlob = await canvasToFormatBlob(canvas, format, 0.95);
      if (highBlob.size <= targetBytes) {
        canvas.width = 0;
        canvas.height = 0;
        bestBlob = highBlob;
        break;
      }

      // Check low quality at current scale
      const lowBlob = await canvasToFormatBlob(canvas, format, 0.14);
      if (lowBlob.size > targetBytes) {
        bestBlob = lowBlob;
        canvas.width = 0;
        canvas.height = 0;
        scale *= 0.72;
        continue;
      }

      // Binary search quality between 0.14 and 0.95
      let lo = 0.14;
      let hi = 0.95;
      let matched = lowBlob;
      for (let iter = 0; iter < 7; iter++) {
        const mid = (lo + hi) / 2;
        const attempt = await canvasToFormatBlob(canvas, format, mid);
        if (attempt.size <= targetBytes) {
          matched = attempt;
          lo = mid;
        } else {
          hi = mid;
        }
      }
      canvas.width = 0;
      canvas.height = 0;
      bestBlob = matched;
      break;
    }

    finalBlob = bestBlob ?? (await canvasToFormatBlob(drawToCanvas(img, 1, fillWhiteBg), format, quality));
  } else {
    const canvas = drawToCanvas(img, 1, fillWhiteBg, forceSquare);
    finalBlob = await canvasToFormatBlob(canvas, format, quality);
    canvas.width = 0;
    canvas.height = 0;
  }

  return {
    id: crypto.randomUUID(),
    name: `${stripExt(file.name)}.${EXT_BY_FORMAT[format]}`,
    blob: finalBlob,
    size: finalBlob.size,
    originalSize: file.size,
    mimeType: MIME_BY_FORMAT[format],
    previewUrl: URL.createObjectURL(finalBlob),
  };
}

/**
 * Combines one or more images into a single PDF document, with optional Target MB limit.
 */
export async function imagesToPdf(
  files: File[],
  options: {
    outputName?: string;
    pageSize?: "fit" | "a4" | "letter";
    margin?: number;
    quality?: number;
    targetSizeMB?: number;
    onProgress?: (percent: number, label: string) => void;
  } = {}
): Promise<ProcessedFile> {
  const {
    outputName = "converted_images.pdf",
    pageSize = "fit",
    margin = 20,
    quality = 0.9,
    targetSizeMB,
    onProgress,
  } = options;

  const pdfDoc = await PDFDocument.create();
  let totalOriginal = 0;

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    totalOriginal += file.size;
    onProgress?.(
      Math.round(((i + 0.5) / files.length) * (targetSizeMB ? 55 : 92)),
      `Adding ${file.name} (${i + 1}/${files.length})...`
    );

    const img = await loadImageElement(file);
    const canvas = drawToCanvas(img, 1, true);
    const jpegBlob = await canvasToFormatBlob(canvas, "jpeg", quality);
    const jpegBytes = new Uint8Array(await jpegBlob.arrayBuffer());
    const embedded = await pdfDoc.embedJpg(jpegBytes);

    let pageW = embedded.width;
    let pageH = embedded.height;
    let drawW = embedded.width;
    let drawH = embedded.height;
    let x = 0;
    let y = 0;

    if (pageSize !== "fit") {
      const dims = pageSize === "a4" ? [595.28, 841.89] : [612, 792];
      const landscape = embedded.width > embedded.height;
      pageW = landscape ? dims[1] : dims[0];
      pageH = landscape ? dims[0] : dims[1];

      const maxW = Math.max(50, pageW - margin * 2);
      const maxH = Math.max(50, pageH - margin * 2);
      const ratio = Math.min(maxW / embedded.width, maxH / embedded.height);
      drawW = embedded.width * ratio;
      drawH = embedded.height * ratio;
      x = (pageW - drawW) / 2;
      y = (pageH - drawH) / 2;
    }

    const page = pdfDoc.addPage([pageW, pageH]);
    page.drawImage(embedded, { x, y, width: drawW, height: drawH });
    canvas.width = 0;
    canvas.height = 0;
  }

  const rawPdfBytes = await pdfDoc.save({ useObjectStreams: true });
  const finalName = outputName.toLowerCase().endsWith(".pdf")
    ? outputName
    : `${outputName}.pdf`;

  if (targetSizeMB && targetSizeMB > 0 && rawPdfBytes.byteLength > targetSizeMB * 1024 * 1024) {
    const fitted = await compressPdfToTargetMB(
      rawPdfBytes,
      targetSizeMB,
      finalName,
      (pct, label) => onProgress?.(55 + Math.round(pct * 0.45), label)
    );
    return { ...fitted, originalSize: totalOriginal };
  }

  onProgress?.(100, "PDF created");
  const blob = new Blob([rawPdfBytes.slice().buffer], { type: "application/pdf" });
  return {
    id: crypto.randomUUID(),
    name: finalName,
    blob,
    size: blob.size,
    originalSize: totalOriginal,
    mimeType: "application/pdf",
    pageCount: pdfDoc.getPageCount(),
  };
}
