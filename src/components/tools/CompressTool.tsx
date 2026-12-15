"use client";

import React, { useState } from "react";
import {
  FileText,
  Gauge,
  Image as ImageIcon,
  Loader2,
  Minimize2,
  Sliders,
  Trash2,
} from "lucide-react";
import { Dropzone } from "@/components/ui/Dropzone";
import { TargetSizeControl } from "@/components/ui/TargetSizeControl";
import { ResultPanel } from "@/components/ui/ResultPanel";
import { formatBytes, getFileExt, stripExt } from "@/lib/formatters";
import { useLanguage } from "@/lib/i18n";
import { compressPdfByPreset, compressPdfToTargetMB } from "@/lib/pdfEngine";
import { convertOrCompressImage } from "@/lib/imageEngine";
import type { ActivityRecord, ImageOutputFormat, ProcessedFile } from "@/types/tools";

interface CompressToolProps {
  onRecordActivity: (record: Omit<ActivityRecord, "id" | "timestamp">) => void;
}

type CompressionStrategy = "target-mb" | "preset";
type PresetLevel = "extreme" | "recommended" | "light";

export function CompressTool({ onRecordActivity }: CompressToolProps) {
  const { t } = useLanguage();
  const [files, setFiles] = useState<File[]>([]);
  const [strategy, setStrategy] = useState<CompressionStrategy>("target-mb");
  const [targetSizeMB, setTargetSizeMB] = useState(1);
  const [preset, setPreset] = useState<PresetLevel>("recommended");
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusLabel, setStatusLabel] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<ProcessedFile[]>([]);

  const handleAddFiles = (incoming: File[]) => {
    setError(null);
    const valid = incoming.filter((f) => {
      const ext = getFileExt(f.name);
      return (
        f.type === "application/pdf" ||
        f.type.startsWith("image/") ||
        ["pdf", "png", "jpg", "jpeg", "webp", "bmp"].includes(ext)
      );
    });
    if (valid.length === 0) {
      setError(t.compressErrInvalid);
      return;
    }
    setFiles((prev) => [...prev, ...valid]);
  };

  const handleCompress = async () => {
    if (files.length === 0) return;
    setProcessing(true);
    setError(null);
    setResults([]);
    setProgress(2);

    const processed: ProcessedFile[] = [];

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const isPdf =
          file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
        const baseStart = Math.round((i / files.length) * 100);
        const slice = 100 / files.length;

        setStatusLabel(`${file.name} (${i + 1}/${files.length})...`);

        if (isPdf) {
          const out =
            strategy === "target-mb"
              ? await compressPdfToTargetMB(
                  file,
                  targetSizeMB,
                  `${stripExt(file.name)}_compressed.pdf`,
                  (pct, lbl) => {
                    setProgress(Math.min(99, Math.round(baseStart + (pct / 100) * slice)));
                    setStatusLabel(`${file.name}: ${lbl}`);
                  }
                )
              : await compressPdfByPreset(file, preset, (pct, lbl) => {
                  setProgress(Math.min(99, Math.round(baseStart + (pct / 100) * slice)));
                  setStatusLabel(`${file.name}: ${lbl}`);
                });
          processed.push(out);
        } else {
          const ext = getFileExt(file.name);
          const outFmt: ImageOutputFormat =
            ext === "webp" ? "webp" : ext === "png" && strategy === "preset" ? "png" : "jpeg";
          const qualityMap: Record<PresetLevel, number> = {
            extreme: 0.45,
            recommended: 0.72,
            light: 0.86,
          };

          const out = await convertOrCompressImage(file, {
            format: outFmt,
            quality: qualityMap[preset],
            targetSizeMB: strategy === "target-mb" ? targetSizeMB : undefined,
          });
          processed.push({
            ...out,
            name: `${stripExt(file.name)}_compressed.${outFmt === "jpeg" ? "jpg" : outFmt}`,
          });
          setProgress(Math.min(99, Math.round(((i + 1) / files.length) * 100)));
        }
      }

      setProgress(100);
      setStatusLabel(t.compressAllDone);
      setResults(processed);

      const origTotal = files.reduce((s, f) => s + f.size, 0);
      const outTotal = processed.reduce((s, r) => s + r.size, 0);
      onRecordActivity({
        tool: "compress",
        toolLabel: t.navCompress,
        fileName:
          files.length === 1 ? files[0].name : `${files.length} ${t.filePlural}`,
        originalBytes: origTotal,
        outputBytes: outTotal,
        details:
          strategy === "target-mb"
            ? `Target ≤ ${targetSizeMB} MB`
            : `Preset: ${preset}`,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Compression failed.");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-tail-stroke-light bg-white p-6 shadow-card dark:border-tail-stroke-dark dark:bg-tail-card-dark">
        <div className="mb-5">
          <h2 className="text-lg font-bold text-tail-text-dark dark:text-white">
            {t.compressTitle}
          </h2>
          <p className="text-sm text-tail-text-muted dark:text-tail-text-dark-muted">
            {t.compressDesc}
          </p>
        </div>

        <Dropzone
          accept=".pdf,image/png,image/jpeg,image/webp,image/bmp"
          multiple
          title={t.compressDropTitle}
          subtitle={t.compressDropSub}
          badges={["PDF", "JPG", "PNG", "WebP", "BMP", t.compressBadgeTarget]}
          onFilesSelected={handleAddFiles}
        />

        {files.length > 0 && (
          <div className="mt-5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-tail-text-muted dark:text-tail-text-dark-muted">
                {t.selectedFiles} ({files.length}) &bull;{" "}
                {formatBytes(files.reduce((s, f) => s + f.size, 0))}
              </span>
              <button
                type="button"
                onClick={() => setFiles([])}
                className="text-xs font-medium text-rose-500 hover:text-rose-600"
              >
                {t.clearAll}
              </button>
            </div>

            <div className="divide-y divide-tail-stroke-light rounded-xl border border-tail-stroke-light bg-slate-50/50 dark:divide-tail-stroke-dark dark:border-tail-stroke-dark dark:bg-tail-body-dark/40">
              {files.map((file, idx) => {
                const isPdf =
                  file.type === "application/pdf" ||
                  file.name.toLowerCase().endsWith(".pdf");
                return (
                  <div
                    key={`${file.name}-${idx}`}
                    className="flex items-center justify-between gap-3 px-4 py-2.5"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      {isPdf ? (
                        <FileText className="h-4 w-4 shrink-0 text-rose-500" />
                      ) : (
                        <ImageIcon className="h-4 w-4 shrink-0 text-tail-primary" />
                      )}
                      <span className="truncate text-sm font-medium text-tail-text-dark dark:text-white">
                        {file.name}
                      </span>
                      <span className="shrink-0 text-xs text-tail-text-muted dark:text-tail-text-dark-muted">
                        {formatBytes(file.size)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setFiles((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="rounded-lg p-1 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setStrategy("target-mb")}
            className={`flex items-center gap-3 rounded-xl border p-4 text-left transition ${
              strategy === "target-mb"
                ? "border-tail-primary bg-tail-primary/5 ring-2 ring-tail-primary/20 dark:bg-tail-primary/15"
                : "border-tail-stroke-light bg-white hover:border-tail-primary/50 dark:border-tail-stroke-dark dark:bg-tail-body-dark/40"
            }`}
          >
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                strategy === "target-mb"
                  ? "bg-tail-primary text-white"
                  : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              <Gauge className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-tail-text-dark dark:text-white">
                {t.strategyTargetTitle}
              </p>
              <p className="text-xs text-tail-text-muted dark:text-tail-text-dark-muted">
                {t.strategyTargetDesc}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setStrategy("preset")}
            className={`flex items-center gap-3 rounded-xl border p-4 text-left transition ${
              strategy === "preset"
                ? "border-tail-primary bg-tail-primary/5 ring-2 ring-tail-primary/20 dark:bg-tail-primary/15"
                : "border-tail-stroke-light bg-white hover:border-tail-primary/50 dark:border-tail-stroke-dark dark:bg-tail-body-dark/40"
            }`}
          >
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                strategy === "preset"
                  ? "bg-tail-primary text-white"
                  : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              <Sliders className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-tail-text-dark dark:text-white">
                {t.strategyPresetTitle}
              </p>
              <p className="text-xs text-tail-text-muted dark:text-tail-text-dark-muted">
                {t.strategyPresetDesc}
              </p>
            </div>
          </button>
        </div>

        <div className="mt-4">
          {strategy === "target-mb" ? (
            <TargetSizeControl
              enabled
              alwaysEnabled
              valueMB={targetSizeMB}
              onChangeMB={setTargetSizeMB}
              title={t.compressTargetTitle}
              description={t.compressTargetDesc}
            />
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {(
                [
                  {
                    id: "extreme",
                    title: t.presetExtremeTitle,
                    desc: t.presetExtremeDesc,
                    badge: t.presetExtremeBadge,
                  },
                  {
                    id: "recommended",
                    title: t.presetRecTitle,
                    desc: t.presetRecDesc,
                    badge: t.presetRecBadge,
                  },
                  {
                    id: "light",
                    title: t.presetLightTitle,
                    desc: t.presetLightDesc,
                    badge: t.presetLightBadge,
                  },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setPreset(item.id)}
                  className={`rounded-xl border p-4 text-left transition ${
                    preset === item.id
                      ? "border-tail-primary bg-tail-primary/5 ring-2 ring-tail-primary/20 dark:bg-tail-primary/15"
                      : "border-tail-stroke-light bg-slate-50/70 hover:border-tail-primary/40 dark:border-tail-stroke-dark dark:bg-tail-body-dark/50"
                  }`}
                >
                  <span className="inline-block rounded-md bg-tail-primary/10 px-2 py-0.5 text-[11px] font-semibold text-tail-primary">
                    {item.badge}
                  </span>
                  <p className="mt-2 text-sm font-bold text-tail-text-dark dark:text-white">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-xs text-tail-text-muted dark:text-tail-text-dark-muted">
                    {item.desc}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>

        {error && (
          <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
            {error}
          </div>
        )}

        {processing && (
          <div className="mt-5 space-y-2">
            <div className="flex items-center justify-between text-xs font-medium text-tail-text-muted dark:text-tail-text-dark-muted">
              <span>{statusLabel}</span>
              <span>{progress}%</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
              <div
                className="h-full rounded-full bg-tail-primary transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            disabled={files.length === 0 || processing}
            onClick={handleCompress}
            className="inline-flex items-center gap-2 rounded-xl bg-tail-primary px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-tail-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            {processing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Minimize2 className="h-4 w-4" />
            )}
            {processing
              ? t.compressBtnBusy
              : `${t.compressBtnIdle} ${files.length > 0 ? files.length : ""} ${
                  files.length === 1 ? t.fileSingular : t.filePlural
                }`}
          </button>
        </div>
      </div>

      <ResultPanel
        results={results}
        zipName="compressed_files.zip"
        onClear={() => setResults([])}
      />
    </div>
  );
}
