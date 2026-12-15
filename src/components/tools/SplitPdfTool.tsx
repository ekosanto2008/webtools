"use client";

import React, { useState } from "react";
import {
  FileText,
  Gauge,
  Grid,
  Hash,
  Loader2,
  Scissors,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { Dropzone } from "@/components/ui/Dropzone";
import { TargetSizeControl } from "@/components/ui/TargetSizeControl";
import { ResultPanel } from "@/components/ui/ResultPanel";
import { formatBytes, stripExt } from "@/lib/formatters";
import { useLanguage } from "@/lib/i18n";
import { getPdfPageCount, splitPdf, type SplitMode } from "@/lib/pdfEngine";
import type { ActivityRecord, ProcessedFile } from "@/types/tools";

interface SplitPdfToolProps {
  onRecordActivity: (record: Omit<ActivityRecord, "id" | "timestamp">) => void;
}

export function SplitPdfTool({ onRecordActivity }: SplitPdfToolProps) {
  const { t } = useLanguage();
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState<number>(0);
  const [mode, setMode] = useState<SplitMode>("max-size");
  const [ranges, setRanges] = useState("1-3, 4-6");
  const [everyN, setEveryN] = useState(2);
  const [maxSizeMB, setMaxSizeMB] = useState(2);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusLabel, setStatusLabel] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<ProcessedFile[]>([]);

  const splitModes: Array<{
    id: SplitMode;
    label: string;
    desc: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      id: "max-size",
      label: t.modeMaxSize,
      desc: t.modeMaxSizeDesc,
      icon: Gauge,
    },
    {
      id: "ranges",
      label: t.modeRanges,
      desc: t.modeRangesDesc,
      icon: SlidersHorizontal,
    },
    {
      id: "every-n",
      label: t.modeEveryN,
      desc: t.modeEveryNDesc,
      icon: Hash,
    },
    {
      id: "all",
      label: t.modeAll,
      desc: t.modeAllDesc,
      icon: Grid,
    },
  ];

  const handleSelectFile = async (files: File[]) => {
    setError(null);
    setResults([]);
    const picked = files[0];
    if (
      !picked ||
      (!picked.name.toLowerCase().endsWith(".pdf") &&
        picked.type !== "application/pdf")
    ) {
      setError(t.splitErrInvalid);
      return;
    }

    try {
      const count = await getPdfPageCount(picked);
      setFile(picked);
      setPageCount(count);
      if (count >= 2) {
        const half = Math.ceil(count / 2);
        setRanges(`1-${half}, ${half + 1}-${count}`);
      } else {
        setRanges("1");
      }
    } catch {
      setError(t.splitErrRead);
    }
  };

  const handleSplit = async () => {
    if (!file) return;
    setProcessing(true);
    setError(null);
    setResults([]);
    setProgress(5);
    setStatusLabel(t.splitAnalyzing);

    try {
      const parts = await splitPdf(file, {
        mode,
        ranges,
        everyN,
        maxSizeMB,
        onProgress: (pct, label) => {
          setProgress(pct);
          setStatusLabel(label);
        },
      });

      setResults(parts);
      const totalOut = parts.reduce((sum, p) => sum + p.size, 0);
      onRecordActivity({
        tool: "split",
        toolLabel: t.navSplit,
        fileName: file.name,
        originalBytes: file.size,
        outputBytes: totalOut,
        details:
          mode === "max-size"
            ? `${parts.length} PDF (≤ ${maxSizeMB} MB)`
            : `${parts.length} PDF (${mode})`,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to split PDF.");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-tail-stroke-light bg-white p-6 shadow-card dark:border-tail-stroke-dark dark:bg-tail-card-dark">
        <div className="mb-5">
          <h2 className="text-lg font-bold text-tail-text-dark dark:text-white">
            {t.splitTitle}
          </h2>
          <p className="text-sm text-tail-text-muted dark:text-tail-text-dark-muted">
            {t.splitDesc}
          </p>
        </div>

        {!file ? (
          <Dropzone
            accept=".pdf,application/pdf"
            multiple={false}
            title={t.splitDropTitle}
            subtitle={t.splitDropSub}
            badges={[t.splitBadge1, t.splitBadge2, t.splitBadge3, t.splitBadge4]}
            onFilesSelected={handleSelectFile}
          />
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-tail-stroke-light bg-slate-50 p-4 dark:border-tail-stroke-dark dark:bg-tail-body-dark">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-500/10 text-rose-500">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-tail-text-dark dark:text-white">
                  {file.name}
                </p>
                <p className="text-xs text-tail-text-muted dark:text-tail-text-dark-muted">
                  {formatBytes(file.size)} &bull; {pageCount}{" "}
                  {pageCount === 1 ? t.pageSingular : t.pagePlural}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setFile(null);
                setPageCount(0);
                setResults([]);
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-tail-stroke-light bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-rose-500 dark:border-tail-stroke-dark dark:bg-tail-card-dark dark:text-slate-300"
            >
              <X className="h-3.5 w-3.5" />
              {t.changeFile}
            </button>
          </div>
        )}

        <div className="mt-6">
          <label className="mb-2.5 block text-xs font-bold uppercase tracking-wider text-tail-text-muted dark:text-tail-text-dark-muted">
            {t.splitModeLabel}
          </label>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {splitModes.map((m) => {
              const Icon = m.icon;
              const active = mode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  className={`flex flex-col items-start rounded-xl border p-4 text-left transition-all ${
                    active
                      ? "border-tail-primary bg-tail-primary/5 ring-2 ring-tail-primary/20 dark:bg-tail-primary/15"
                      : "border-tail-stroke-light bg-white hover:border-tail-primary/50 dark:border-tail-stroke-dark dark:bg-tail-body-dark/40"
                  }`}
                >
                  <div
                    className={`mb-2 flex h-9 w-9 items-center justify-center rounded-lg ${
                      active
                        ? "bg-tail-primary text-white"
                        : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <span className="text-sm font-semibold text-tail-text-dark dark:text-white">
                    {m.label}
                  </span>
                  <span className="mt-0.5 text-xs text-tail-text-muted dark:text-tail-text-dark-muted">
                    {m.desc}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-5">
          {mode === "max-size" && (
            <TargetSizeControl
              enabled
              alwaysEnabled
              valueMB={maxSizeMB}
              onChangeMB={setMaxSizeMB}
              title={t.splitMaxSizeTitle}
              description={t.splitMaxSizeDesc}
            />
          )}

          {mode === "ranges" && (
            <div className="rounded-xl border border-tail-stroke-light bg-slate-50/80 p-4 dark:border-tail-stroke-dark dark:bg-tail-body-dark/60">
              <label className="block text-sm font-semibold text-tail-text-dark dark:text-white">
                {t.pageRangesLabel}
              </label>
              <p className="mt-0.5 text-xs text-tail-text-muted dark:text-tail-text-dark-muted">
                {t.pageRangesHint} <code>1-3, 4-6, 8</code>
                {pageCount > 0 ? ` (${t.validPages} 1–${pageCount})` : ""}
              </p>
              <input
                type="text"
                value={ranges}
                onChange={(e) => setRanges(e.target.value)}
                placeholder="1-3, 4-6, 8"
                className="mt-3 w-full rounded-lg border border-tail-stroke-light bg-white px-3.5 py-2.5 text-sm font-medium text-tail-text-dark focus:border-tail-primary focus:outline-none focus:ring-2 focus:ring-tail-primary/20 dark:border-tail-stroke-dark dark:bg-tail-card-dark dark:text-white"
              />
            </div>
          )}

          {mode === "every-n" && (
            <div className="rounded-xl border border-tail-stroke-light bg-slate-50/80 p-4 dark:border-tail-stroke-dark dark:bg-tail-body-dark/60">
              <label className="block text-sm font-semibold text-tail-text-dark dark:text-white">
                {t.pagesPerFileLabel}
              </label>
              <p className="mt-0.5 text-xs text-tail-text-muted dark:text-tail-text-dark-muted">
                {t.pagesPerFileDesc}
              </p>
              <div className="mt-3 flex items-center gap-3">
                <input
                  type="number"
                  min={1}
                  max={Math.max(1, pageCount || 500)}
                  value={everyN}
                  onChange={(e) =>
                    setEveryN(Math.max(1, parseInt(e.target.value, 10) || 1))
                  }
                  className="w-28 rounded-lg border border-tail-stroke-light bg-white px-3 py-2 text-sm font-semibold text-tail-text-dark focus:border-tail-primary focus:outline-none dark:border-tail-stroke-dark dark:bg-tail-card-dark dark:text-white"
                />
                <span className="text-xs text-tail-text-muted dark:text-tail-text-dark-muted">
                  {pageCount > 0
                    ? `${t.producesFiles} ${Math.ceil(
                        pageCount / Math.max(1, everyN)
                      )} ${t.outputFilesSuffix}`
                    : t.pagesPerPdf}
                </span>
              </div>
            </div>
          )}

          {mode === "all" && (
            <div className="rounded-xl border border-tail-stroke-light bg-slate-50/80 p-4 text-sm text-tail-text-muted dark:border-tail-stroke-dark dark:bg-tail-body-dark/60 dark:text-tail-text-dark-muted">
              {t.allPagesInfo}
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
            disabled={!file || processing}
            onClick={handleSplit}
            className="inline-flex items-center gap-2 rounded-xl bg-tail-primary px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-tail-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            {processing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Scissors className="h-4 w-4" />
            )}
            {processing ? t.splitBtnBusy : t.splitBtnIdle}
          </button>
        </div>
      </div>

      <ResultPanel
        results={results}
        zipName={file ? `${stripExt(file.name)}_split.zip` : "split_pdfs.zip"}
        onClear={() => setResults([])}
      />
    </div>
  );
}
