"use client";

import React, { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  FilePlus2,
  FileText,
  Layers,
  Loader2,
  Trash2,
} from "lucide-react";
import { Dropzone } from "@/components/ui/Dropzone";
import { TargetSizeControl } from "@/components/ui/TargetSizeControl";
import { ResultPanel } from "@/components/ui/ResultPanel";
import { formatBytes } from "@/lib/formatters";
import { useLanguage } from "@/lib/i18n";
import { getPdfPageCount, mergePdfs } from "@/lib/pdfEngine";
import type { ActivityRecord, ProcessedFile } from "@/types/tools";

interface QueuedPdf {
  id: string;
  file: File;
  pages: number | null;
}

interface MergePdfToolProps {
  onRecordActivity: (record: Omit<ActivityRecord, "id" | "timestamp">) => void;
}

export function MergePdfTool({ onRecordActivity }: MergePdfToolProps) {
  const { t } = useLanguage();
  const [queue, setQueue] = useState<QueuedPdf[]>([]);
  const [outputName, setOutputName] = useState("merged_document.pdf");
  const [limitSize, setLimitSize] = useState(false);
  const [targetSizeMB, setTargetSizeMB] = useState(2);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusLabel, setStatusLabel] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<ProcessedFile[]>([]);

  const handleAddFiles = async (files: File[]) => {
    setError(null);
    const pdfs = files.filter(
      (f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf")
    );
    if (pdfs.length === 0) {
      setError(t.mergeErrInvalid);
      return;
    }

    const added: QueuedPdf[] = await Promise.all(
      pdfs.map(async (file) => {
        let pages: number | null = null;
        try {
          pages = await getPdfPageCount(file);
        } catch {
          pages = null;
        }
        return { id: crypto.randomUUID(), file, pages };
      })
    );

    setQueue((prev) => [...prev, ...added]);
  };

  const moveItem = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= queue.length) return;
    setQueue((prev) => {
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const removeItem = (id: string) => {
    setQueue((prev) => prev.filter((item) => item.id !== id));
  };

  const handleMerge = async () => {
    if (queue.length < 2) {
      setError(t.mergeErrMin);
      return;
    }

    setProcessing(true);
    setError(null);
    setResults([]);
    setProgress(5);
    setStatusLabel(t.mergePreparing);

    try {
      const merged = await mergePdfs(
        queue.map((q) => q.file),
        {
          outputName: outputName.trim() || "merged_document.pdf",
          targetSizeMB: limitSize ? targetSizeMB : undefined,
          onProgress: (pct, label) => {
            setProgress(pct);
            setStatusLabel(label);
          },
        }
      );

      setResults([merged]);
      onRecordActivity({
        tool: "merge",
        toolLabel: t.navMerge,
        fileName: merged.name,
        originalBytes: merged.originalSize ?? merged.size,
        outputBytes: merged.size,
        details: limitSize
          ? `${queue.length} PDF (≤ ${targetSizeMB} MB)`
          : `${queue.length} PDF (${merged.pageCount ?? "?"} ${t.pagePlural})`,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to merge PDFs.");
    } finally {
      setProcessing(false);
    }
  };

  const totalInputSize = queue.reduce((sum, q) => sum + q.file.size, 0);
  const totalPages = queue.reduce((sum, q) => sum + (q.pages ?? 0), 0);

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-tail-stroke-light bg-white p-6 shadow-card dark:border-tail-stroke-dark dark:bg-tail-card-dark">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-tail-text-dark dark:text-white">
              {t.mergeTitle}
            </h2>
            <p className="text-sm text-tail-text-muted dark:text-tail-text-dark-muted">
              {t.mergeDesc}
            </p>
          </div>
          {queue.length > 0 && (
            <div className="flex items-center gap-2 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:bg-tail-body-dark dark:text-slate-300">
              <span>
                {queue.length} {queue.length === 1 ? t.fileSingular : t.filePlural}
              </span>
              <span>&bull;</span>
              <span>
                {totalPages} {totalPages === 1 ? t.pageSingular : t.pagePlural}
              </span>
              <span>&bull;</span>
              <span>{formatBytes(totalInputSize)}</span>
            </div>
          )}
        </div>

        <Dropzone
          accept=".pdf,application/pdf"
          multiple
          title={t.mergeDropTitle}
          subtitle={t.mergeDropSub}
          badges={[t.mergeBadge1, t.mergeBadge2, t.mergeBadge3]}
          onFilesSelected={handleAddFiles}
        />

        {queue.length > 0 && (
          <div className="mt-6 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-tail-text-muted dark:text-tail-text-dark-muted">
                {t.mergeOrder} ({queue.length})
              </h3>
              <button
                type="button"
                onClick={() => setQueue([])}
                className="text-xs font-medium text-rose-500 hover:text-rose-600"
              >
                {t.clearAll}
              </button>
            </div>

            <div className="divide-y divide-tail-stroke-light rounded-xl border border-tail-stroke-light bg-slate-50/50 dark:divide-tail-stroke-dark dark:border-tail-stroke-dark dark:bg-tail-body-dark/40">
              {queue.map((item, idx) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 px-4 py-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-tail-primary/10 text-xs font-bold text-tail-primary">
                      {idx + 1}
                    </span>
                    <FileText className="h-4 w-4 shrink-0 text-rose-500" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-tail-text-dark dark:text-white">
                        {item.file.name}
                      </p>
                      <p className="text-xs text-tail-text-muted dark:text-tail-text-dark-muted">
                        {formatBytes(item.file.size)}
                        {item.pages !== null &&
                          ` • ${item.pages} ${
                            item.pages === 1 ? t.pageSingular : t.pagePlural
                          }`}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveItem(idx, -1)}
                      title={t.moveUp}
                      className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-200 disabled:opacity-30 dark:hover:bg-slate-700"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === queue.length - 1}
                      onClick={() => moveItem(idx, 1)}
                      title={t.moveDown}
                      className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-200 disabled:opacity-30 dark:hover:bg-slate-700"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      title={t.remove}
                      className="rounded-lg p-1.5 text-rose-500 transition hover:bg-rose-50 dark:hover:bg-rose-950/50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-tail-stroke-light bg-slate-50/80 p-4 dark:border-tail-stroke-dark dark:bg-tail-body-dark/60">
            <label className="block text-sm font-semibold text-tail-text-dark dark:text-white">
              {t.outputFilename}
            </label>
            <p className="mt-0.5 text-xs text-tail-text-muted dark:text-tail-text-dark-muted">
              {t.outputFilenameDesc}
            </p>
            <div className="mt-3 flex items-center gap-2">
              <FilePlus2 className="h-4 w-4 text-tail-text-muted" />
              <input
                type="text"
                value={outputName}
                onChange={(e) => setOutputName(e.target.value)}
                placeholder="merged_document.pdf"
                className="w-full rounded-lg border border-tail-stroke-light bg-white px-3 py-2 text-sm text-tail-text-dark focus:border-tail-primary focus:outline-none focus:ring-2 focus:ring-tail-primary/20 dark:border-tail-stroke-dark dark:bg-tail-card-dark dark:text-white"
              />
            </div>
          </div>

          <TargetSizeControl
            enabled={limitSize}
            onToggle={setLimitSize}
            valueMB={targetSizeMB}
            onChangeMB={setTargetSizeMB}
            title={t.limitMergedTitle}
            description={t.limitMergedDesc}
          />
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
            disabled={processing || queue.length < 2}
            onClick={handleMerge}
            className="inline-flex items-center gap-2 rounded-xl bg-tail-primary px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-tail-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            {processing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Layers className="h-4 w-4" />
            )}
            {processing
              ? t.mergeBtnBusy
              : `${t.mergeBtnIdle} ${queue.length > 0 ? queue.length : ""} PDF`}
          </button>
        </div>
      </div>

      <ResultPanel
        results={results}
        zipName="merged_pdfs.zip"
        onClear={() => setResults([])}
      />
    </div>
  );
}
