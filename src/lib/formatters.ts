import JSZip from "jszip";
import type { ProcessedFile } from "@/types/tools";

export function formatBytes(bytes: number, decimals = 2): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), sizes.length - 1);
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

export function stripExt(filename: string): string {
  return filename.replace(/\.[^/.]+$/, "");
}

export function getFileExt(filename: string): string {
  const parts = filename.split(".");
  return parts.length > 1 ? parts[parts.length - 1].toLowerCase() : "";
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function downloadAsZip(
  files: ProcessedFile[],
  zipFilename: string
): Promise<void> {
  const zip = new JSZip();
  const usedNames = new Map<string, number>();

  for (const file of files) {
    let finalName = file.name;
    const count = usedNames.get(finalName) ?? 0;
    if (count > 0) {
      const ext = getFileExt(finalName);
      const base = stripExt(finalName);
      finalName = ext ? `${base}_${count}.${ext}` : `${base}_${count}`;
    }
    usedNames.set(file.name, count + 1);
    zip.file(finalName, file.blob);
  }

  const content = await zip.generateAsync({ type: "blob" });
  downloadBlob(content, zipFilename);
}

/**
 * Parses a range string like "1-3, 5, 7-9" into 0-based page index groups.
 * Example: "1-3, 5" with maxPages=10 -> [[0, 1, 2], [4]]
 */
export function parsePageRangeGroups(
  input: string,
  maxPages: number
): number[][] {
  const groups: number[][] = [];
  const parts = input
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);

  for (const part of parts) {
    if (part.includes("-")) {
      const [rawStart, rawEnd] = part.split("-").map((n) => parseInt(n.trim(), 10));
      if (Number.isNaN(rawStart) || Number.isNaN(rawEnd)) continue;
      const start = Math.max(1, Math.min(rawStart, maxPages));
      const end = Math.max(1, Math.min(rawEnd, maxPages));
      const [lo, hi] = start <= end ? [start, end] : [end, start];
      const group: number[] = [];
      for (let p = lo; p <= hi; p++) {
        group.push(p - 1);
      }
      if (group.length > 0) groups.push(group);
    } else {
      const pageNum = parseInt(part, 10);
      if (!Number.isNaN(pageNum) && pageNum >= 1 && pageNum <= maxPages) {
        groups.push([pageNum - 1]);
      }
    }
  }
  return groups;
}

export function calcSavingsPercent(originalBytes: number, outputBytes: number): number {
  if (originalBytes <= 0) return 0;
  return Math.round(((originalBytes - outputBytes) / originalBytes) * 100);
}
