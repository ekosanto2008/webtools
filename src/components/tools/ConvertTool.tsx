"use client";

import React, { useState } from "react";
import {
  ArrowRightLeft,
  FileImage,
  FileText,
  Image as ImageIcon,
  Loader2,
  Trash2,
} from "lucide-react";
import { Dropzone } from "@/components/ui/Dropzone";
import { TargetSizeControl } from "@/components/ui/TargetSizeControl";
import { ResultPanel } from "@/components/ui/ResultPanel";
import { formatBytes, stripExt } from "@/lib/formatters";
import { useLanguage } from "@/lib/i18n";
import { convertOrCompressImage, imagesToPdf } from "@/lib/imageEngine";
import { pdfToImages } from "@/lib/pdfEngine";
import type {
  ActivityRecord,
  ImageOutputFormat,
  ProcessedFile,
  UniversalOutputFormat,
} from "@/types/tools";

interface ConvertToolProps {
  onRecordActivity: (record: Omit<ActivityRecord, "id" | "timestamp">) => void;
}

type ConvertDirection = "image-to-any" | "pdf-to-image";

export function ConvertTool({ onRecordActivity }: ConvertToolProps) {
  const { t } = useLanguage();
  const [direction, setDirection] = useState<ConvertDirection>("image-to-any");
  const [files, setFiles] = useState<File[]>([]);
  const [targetFormat, setTargetFormat] = useState<UniversalOutputFormat>("webp");
  const [pdfImgFormat, setPdfImgFormat] = useState<"png" | "jpeg" | "webp">("png");
  const [quality, setQuality] = useState(90);
  const [dpi, setDpi] = useState(150);
  const [pdfPageRange, setPdfPageRange] = useState("");
  const [combineToSinglePdf, setCombineToSinglePdf] = useState(true);
  const [pdfPageSize, setPdfPageSize] = useState<"fit" | "a4" | "letter">("a4");
  const [limitSize, setLimitSize] = useState(false);
  const [targetSizeMB, setTargetSizeMB] = useState(1);

  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusLabel, setStatusLabel] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<ProcessedFile[]>([]);

  const imageTargets: Array<{ id: UniversalOutputFormat; label: string; tag: string }> = [
    { id: "png", label: "PNG", tag: t.tagLossless },
    { id: "jpeg", label: "JPG", tag: t.tagCompact },
    { id: "webp", label: "WebP", tag: t.tagModernWeb },
    { id: "pdf", label: "PDF", tag: t.tagDocument },
    { id: "bmp", label: "BMP", tag: t.tagBitmap },
    { id: "ico", label: "ICO", tag: t.tagIcon },
  ];

  const pdfImgTargets: Array<{ id: "png" | "jpeg" | "webp"; label: string; tag: string }> = [
    { id: "png", label: "PNG", tag: t.tagCrisp },
    { id: "jpeg", label: "JPG", tag: t.tagSmall },
    { id: "webp", label: "WebP", tag: t.tagWebOpt },
  ];

  const switchDirection = (next: ConvertDirection) => {
    setDirection(next);
    setFiles([]);
    setResults([]);
    setError(null);
  };

  const handleFilesSelected = (incoming: File[]) => {
    setError(null);
    if (direction === "pdf-to-image") {
      const pdf = incoming.find(
        (f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf")
      );
      if (!pdf) {
        setError(t.convertErrPdf);
        return;
      }
      setFiles([pdf]);
    } else {
      const imgs = incoming.filter((f) => f.type.startsWith("image/"));
      if (imgs.length === 0) {
        setError(t.convertErrImg);
        return;
      }
      setFiles((prev) => [...prev, ...imgs]);
    }
  };

  const handleConvert = async () => {
    if (files.length === 0) return;
    setProcessing(true);
    setError(null);
    setResults([]);
    setProgress(5);

    try {
      let output: ProcessedFile[] = [];

      if (direction === "pdf-to-image") {
        const pdfFile = files[0];
        output = await pdfToImages(pdfFile, {
          format: pdfImgFormat,
          dpi,
          quality: quality / 100,
          pageRange: pdfPageRange,
          onProgress: (pct, lbl) => {
            setProgress(pct);
            setStatusLabel(lbl);
          },
        });

        onRecordActivity({
          tool: "convert",
          toolLabel: t.navConvert,
          fileName: pdfFile.name,
          originalBytes: pdfFile.size,
          outputBytes: output.reduce((s, o) => s + o.size, 0),
          details: `PDF → ${pdfImgFormat.toUpperCase()} (${output.length} ${t.pagePlural}, ${dpi} DPI)`,
        });
      } else if (targetFormat === "pdf") {
        if (combineToSinglePdf) {
          const single = await imagesToPdf(files, {
            outputName:
              files.length === 1
                ? `${stripExt(files[0].name)}.pdf`
                : "converted_images.pdf",
            pageSize: pdfPageSize,
            quality: quality / 100,
            targetSizeMB: limitSize ? targetSizeMB : undefined,
            onProgress: (pct, lbl) => {
              setProgress(pct);
              setStatusLabel(lbl);
            },
          });
          output = [single];
        } else {
          for (let i = 0; i < files.length; i++) {
            const f = files[i];
            setStatusLabel(`${f.name} → PDF (${i + 1}/${files.length})...`);
            const single = await imagesToPdf([f], {
              outputName: `${stripExt(f.name)}.pdf`,
              pageSize: pdfPageSize,
              quality: quality / 100,
              targetSizeMB: limitSize ? targetSizeMB : undefined,
            });
            output.push(single);
            setProgress(Math.round(((i + 1) / files.length) * 100));
          }
        }

        onRecordActivity({
          tool: "convert",
          toolLabel: t.navConvert,
          fileName: files.length === 1 ? files[0].name : `${files.length} ${t.filePlural}`,
          originalBytes: files.reduce((s, f) => s + f.size, 0),
          outputBytes: output.reduce((s, o) => s + o.size, 0),
          details: `Images → PDF (${pdfPageSize.toUpperCase()})`,
        });
      } else {
        for (let i = 0; i < files.length; i++) {
          const f = files[i];
          setStatusLabel(
            `${f.name} → ${targetFormat.toUpperCase()} (${i + 1}/${files.length})...`
          );
          const converted = await convertOrCompressImage(f, {
            format: targetFormat as ImageOutputFormat,
            quality: quality / 100,
            targetSizeMB: limitSize ? targetSizeMB : undefined,
          });
          output.push(converted);
          setProgress(Math.round(((i + 1) / files.length) * 100));
        }

        onRecordActivity({
          tool: "convert",
          toolLabel: t.navConvert,
          fileName: files.length === 1 ? files[0].name : `${files.length} ${t.filePlural}`,
          originalBytes: files.reduce((s, f) => s + f.size, 0),
          outputBytes: output.reduce((s, o) => s + o.size, 0),
          details: `${files.length} ${t.filePlural} → ${targetFormat.toUpperCase()}`,
        });
      }

      setResults(output);
      setProgress(100);
      setStatusLabel(t.convertDone);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Conversion failed.");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-tail-stroke-light bg-white p-6 shadow-card dark:border-tail-stroke-dark dark:bg-tail-card-dark">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-tail-text-dark dark:text-white">
              {t.convertTitle}
            </h2>
            <p className="text-sm text-tail-text-muted dark:text-tail-text-dark-muted">
              {t.convertDesc}
            </p>
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => switchDirection("image-to-any")}
            className={`flex items-center gap-3 rounded-xl border p-4 text-left transition ${
              direction === "image-to-any"
                ? "border-tail-primary bg-tail-primary/5 ring-2 ring-tail-primary/20 dark:bg-tail-primary/15"
                : "border-tail-stroke-light bg-white hover:border-tail-primary/40 dark:border-tail-stroke-dark dark:bg-tail-body-dark/40"
            }`}
          >
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                direction === "image-to-any"
                  ? "bg-tail-primary text-white"
                  : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              <FileImage className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-tail-text-dark dark:text-white">
                {t.dirImgToAnyTitle}
              </p>
              <p className="text-xs text-tail-text-muted dark:text-tail-text-dark-muted">
                {t.dirImgToAnyDesc}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => switchDirection("pdf-to-image")}
            className={`flex items-center gap-3 rounded-xl border p-4 text-left transition ${
              direction === "pdf-to-image"
                ? "border-tail-primary bg-tail-primary/5 ring-2 ring-tail-primary/20 dark:bg-tail-primary/15"
                : "border-tail-stroke-light bg-white hover:border-tail-primary/40 dark:border-tail-stroke-dark dark:bg-tail-body-dark/40"
            }`}
          >
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                direction === "pdf-to-image"
                  ? "bg-tail-primary text-white"
                  : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-tail-text-dark dark:text-white">
                {t.dirPdfToImgTitle}
              </p>
              <p className="text-xs text-tail-text-muted dark:text-tail-text-dark-muted">
                {t.dirPdfToImgDesc}
              </p>
            </div>
          </button>
        </div>

        {/* Upload Zone */}
        <Dropzone
          accept={
            direction === "pdf-to-image"
              ? ".pdf,application/pdf"
              : "image/png,image/jpeg,image/webp,image/bmp,image/gif,image/svg+xml"
          }
          multiple={direction === "image-to-any"}
          title={
            direction === "pdf-to-image"
              ? t.convertDropPdfTitle
              : t.convertDropImgTitle
          }
          subtitle={
            direction === "pdf-to-image"
              ? t.convertDropPdfSub
              : t.convertDropImgSub
          }
          badges={
            direction === "pdf-to-image"
              ? ["PDF", "72–300 DPI", "PNG / JPG / WebP"]
              : ["PNG", "JPG", "WebP", "BMP", "ICO", "PDF"]
          }
          onFilesSelected={handleFilesSelected}
        />

        {/* Selected Files */}
        {files.length > 0 && (
          <div className="mt-5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-tail-text-muted dark:text-tail-text-dark-muted">
                {t.inputQueue} ({files.length}) &bull;{" "}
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
              {files.map((file, idx) => (
                <div
                  key={`${file.name}-${idx}`}
                  className="flex items-center justify-between gap-3 px-4 py-2.5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {direction === "pdf-to-image" ? (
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
              ))}
            </div>
          </div>
        )}

        {/* Format Picker */}
        <div className="mt-6">
          <label className="mb-2.5 block text-xs font-bold uppercase tracking-wider text-tail-text-muted dark:text-tail-text-dark-muted">
            {t.outputFormat}
          </label>
          {direction === "image-to-any" ? (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
              {imageTargets.map((fmt) => {
                const active = targetFormat === fmt.id;
                return (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => setTargetFormat(fmt.id)}
                    className={`rounded-xl border p-3 text-center transition ${
                      active
                        ? "border-tail-primary bg-tail-primary text-white shadow-sm"
                        : "border-tail-stroke-light bg-white text-tail-text-dark hover:border-tail-primary/50 dark:border-tail-stroke-dark dark:bg-tail-body-dark/50 dark:text-white"
                    }`}
                  >
                    <div className="text-sm font-bold">{fmt.label}</div>
                    <div
                      className={`text-[11px] ${
                        active
                          ? "text-white/80"
                          : "text-tail-text-muted dark:text-tail-text-dark-muted"
                      }`}
                    >
                      {fmt.tag}
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2.5">
              {pdfImgTargets.map((fmt) => {
                const active = pdfImgFormat === fmt.id;
                return (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => setPdfImgFormat(fmt.id)}
                    className={`rounded-xl border p-3 text-center transition ${
                      active
                        ? "border-tail-primary bg-tail-primary text-white shadow-sm"
                        : "border-tail-stroke-light bg-white text-tail-text-dark hover:border-tail-primary/50 dark:border-tail-stroke-dark dark:bg-tail-body-dark/50 dark:text-white"
                    }`}
                  >
                    <div className="text-sm font-bold">{fmt.label}</div>
                    <div
                      className={`text-[11px] ${
                        active
                          ? "text-white/80"
                          : "text-tail-text-muted dark:text-tail-text-dark-muted"
                      }`}
                    >
                      {fmt.tag}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Fine-Tuning Controls */}
        <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
          {direction === "pdf-to-image" ? (
            <>
              <div className="rounded-xl border border-tail-stroke-light bg-slate-50/80 p-4 dark:border-tail-stroke-dark dark:bg-tail-body-dark/60">
                <label className="block text-sm font-semibold text-tail-text-dark dark:text-white">
                  {t.renderDpi}
                </label>
                <div className="mt-3 flex flex-wrap gap-2">
                  {[72, 150, 200, 300].map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setDpi(val)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        dpi === val
                          ? "bg-tail-primary text-white"
                          : "border border-tail-stroke-light bg-white text-slate-700 hover:border-tail-primary dark:border-tail-stroke-dark dark:bg-tail-card-dark dark:text-slate-300"
                      }`}
                    >
                      {val} DPI{" "}
                      {val === 150
                        ? t.dpiBalanced
                        : val === 300
                        ? t.dpiPrint
                        : ""}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-tail-stroke-light bg-slate-50/80 p-4 dark:border-tail-stroke-dark dark:bg-tail-body-dark/60">
                <label className="block text-sm font-semibold text-tail-text-dark dark:text-white">
                  {t.pageFilterOpt}
                </label>
                <p className="mt-0.5 text-xs text-tail-text-muted dark:text-tail-text-dark-muted">
                  {t.pageFilterHint} <code>1-3, 5</code>
                </p>
                <input
                  type="text"
                  value={pdfPageRange}
                  onChange={(e) => setPdfPageRange(e.target.value)}
                  placeholder={t.allPagesPlaceholder}
                  className="mt-2.5 w-full rounded-lg border border-tail-stroke-light bg-white px-3 py-2 text-sm text-tail-text-dark focus:border-tail-primary focus:outline-none dark:border-tail-stroke-dark dark:bg-tail-card-dark dark:text-white"
                />
              </div>
            </>
          ) : (
            <>
              <div className="rounded-xl border border-tail-stroke-light bg-slate-50/80 p-4 dark:border-tail-stroke-dark dark:bg-tail-body-dark/60">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-semibold text-tail-text-dark dark:text-white">
                    {t.outputQuality}
                  </label>
                  <span className="rounded-md bg-tail-primary/10 px-2 py-0.5 text-xs font-bold text-tail-primary">
                    {quality}%
                  </span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={100}
                  value={quality}
                  onChange={(e) => setQuality(parseInt(e.target.value, 10))}
                  className="tail-slider mt-3 w-full"
                />
                {targetFormat === "pdf" && (
                  <div className="mt-4 space-y-3 border-t border-tail-stroke-light pt-3 dark:border-tail-stroke-dark">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-tail-text-dark dark:text-white">
                        {t.combineSinglePdf}
                      </span>
                      <input
                        type="checkbox"
                        checked={combineToSinglePdf}
                        onChange={(e) => setCombineToSinglePdf(e.target.checked)}
                        className="h-4 w-4 rounded accent-tail-primary"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-tail-text-muted dark:text-tail-text-dark-muted">
                        {t.pageSizeLabel}
                      </span>
                      {(["a4", "letter", "fit"] as const).map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => setPdfPageSize(sz)}
                          className={`rounded-md px-2.5 py-1 text-xs font-semibold uppercase ${
                            pdfPageSize === sz
                              ? "bg-tail-primary text-white"
                              : "border border-tail-stroke-light bg-white text-slate-600 dark:border-tail-stroke-dark dark:bg-tail-card-dark dark:text-slate-300"
                          }`}
                        >
                          {sz}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {targetFormat !== "ico" && (
                <TargetSizeControl
                  enabled={limitSize}
                  onToggle={setLimitSize}
                  valueMB={targetSizeMB}
                  onChangeMB={setTargetSizeMB}
                  title={t.capConvertedTitle}
                  description={t.capConvertedDesc}
                />
              )}
            </>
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
            onClick={handleConvert}
            className="inline-flex items-center gap-2 rounded-xl bg-tail-primary px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-tail-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            {processing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ArrowRightLeft className="h-4 w-4" />
            )}
            {processing
              ? t.convertBtnBusy
              : direction === "pdf-to-image"
              ? `${t.exportTo} ${pdfImgFormat.toUpperCase()}`
              : `${t.convertTo} ${targetFormat.toUpperCase()}`}
          </button>
        </div>
      </div>

      <ResultPanel
        results={results}
        zipName="converted_files.zip"
        onClear={() => setResults([])}
      />
    </div>
  );
}
