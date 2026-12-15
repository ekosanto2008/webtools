"use client";

import React from "react";
import {
  Archive,
  CheckCircle2,
  Download,
  FileText,
  Image as ImageIcon,
  TrendingDown,
} from "lucide-react";
import {
  calcSavingsPercent,
  downloadAsZip,
  downloadBlob,
  formatBytes,
} from "@/lib/formatters";
import { useLanguage } from "@/lib/i18n";
import type { ProcessedFile } from "@/types/tools";

interface ResultPanelProps {
  results: ProcessedFile[];
  zipName?: string;
  onClear?: () => void;
}

export function ResultPanel({
  results,
  zipName = "docuflow_output.zip",
  onClear,
}: ResultPanelProps) {
  const { t } = useLanguage();
  if (results.length === 0) return null;

  const totalOut = results.reduce((sum, r) => sum + r.size, 0);
  const totalOrig = results.reduce((sum, r) => sum + (r.originalSize ?? 0), 0);
  const hasSavings = totalOrig > 0 && totalOut < totalOrig;
  const savedPct = hasSavings ? calcSavingsPercent(totalOrig, totalOut) : 0;

  return (
    <div className="rounded-xl border border-emerald-200 bg-white p-5 shadow-card dark:border-emerald-900/60 dark:bg-tail-card-dark">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-tail-stroke-light pb-4 dark:border-tail-stroke-dark">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-tail-text-dark dark:text-white">
              {t.readyToDownload} ({results.length}{" "}
              {results.length === 1 ? t.fileSingular : t.filePlural})
            </h4>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-tail-text-muted dark:text-tail-text-dark-muted">
              <span>
                {t.totalOutput} {formatBytes(totalOut)}
              </span>
              {hasSavings && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 font-semibold text-emerald-600 dark:text-emerald-400">
                  <TrendingDown className="h-3 w-3" />
                  {t.savedLabel} {savedPct}% ({formatBytes(totalOrig - totalOut)})
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {results.length > 1 && (
            <button
              type="button"
              onClick={() => downloadAsZip(results, zipName)}
              className="inline-flex items-center gap-2 rounded-lg bg-tail-primary px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-tail-primary-hover"
            >
              <Archive className="h-4 w-4" />
              {t.downloadAllZip}
            </button>
          )}
          {onClear && (
            <button
              type="button"
              onClick={onClear}
              className="rounded-lg border border-tail-stroke-light px-3 py-2 text-xs font-medium text-tail-text-muted hover:bg-slate-50 dark:border-tail-stroke-dark dark:text-tail-text-dark-muted dark:hover:bg-tail-body-dark"
            >
              {t.clear}
            </button>
          )}
        </div>
      </div>

      <div className="mt-4 divide-y divide-tail-stroke-light dark:divide-tail-stroke-dark">
        {results.map((item) => {
          const itemSaved =
            item.originalSize && item.originalSize > item.size
              ? calcSavingsPercent(item.originalSize, item.size)
              : null;

          return (
            <div
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
            >
              <div className="flex min-w-0 items-center gap-3">
                {item.previewUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.previewUrl}
                    alt={item.name}
                    className="h-11 w-11 shrink-0 rounded-lg border border-tail-stroke-light object-cover dark:border-tail-stroke-dark"
                  />
                ) : (
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-tail-primary/10 text-tail-primary dark:bg-tail-primary/20">
                    {item.mimeType.startsWith("image/") ? (
                      <ImageIcon className="h-5 w-5" />
                    ) : (
                      <FileText className="h-5 w-5" />
                    )}
                  </div>
                )}

                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-tail-text-dark dark:text-white">
                    {item.name}
                  </p>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-tail-text-muted dark:text-tail-text-dark-muted">
                    {item.originalSize ? (
                      <span>
                        {formatBytes(item.originalSize)} &rarr;{" "}
                        <strong className="text-tail-text-dark dark:text-white">
                          {formatBytes(item.size)}
                        </strong>
                      </span>
                    ) : (
                      <strong className="text-tail-text-dark dark:text-white">
                        {formatBytes(item.size)}
                      </strong>
                    )}
                    {item.pageCount && (
                      <span>
                        &bull; {item.pageCount}{" "}
                        {item.pageCount === 1 ? t.pageSingular : t.pagePlural}
                      </span>
                    )}
                    {itemSaved !== null && (
                      <span className="rounded bg-emerald-500/10 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                        -{itemSaved}%
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => downloadBlob(item.blob, item.name)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-tail-primary/30 bg-tail-primary/10 px-3.5 py-2 text-xs font-semibold text-tail-primary transition hover:bg-tail-primary hover:text-white"
              >
                <Download className="h-3.5 w-3.5" />
                {t.download}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
