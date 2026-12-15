export type ToolId =
  | "dashboard"
  | "merge"
  | "split"
  | "compress"
  | "convert";

export type ImageOutputFormat = "png" | "jpeg" | "webp" | "bmp" | "ico";
export type UniversalOutputFormat = ImageOutputFormat | "pdf";

export interface ProcessedFile {
  id: string;
  name: string;
  blob: Blob;
  size: number;
  originalSize?: number;
  mimeType: string;
  pageCount?: number;
  previewUrl?: string;
}

export interface ActivityRecord {
  id: string;
  tool: Exclude<ToolId, "dashboard">;
  toolLabel: string;
  fileName: string;
  originalBytes: number;
  outputBytes: number;
  timestamp: number;
  details: string;
}
