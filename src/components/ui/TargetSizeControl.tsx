"use client";

import React from "react";
import { Gauge } from "lucide-react";
import { useLanguage } from "@/lib/i18n";

interface TargetSizeControlProps {
  enabled: boolean;
  onToggle?: (enabled: boolean) => void;
  valueMB: number;
  onChangeMB: (mb: number) => void;
  title?: string;
  description?: string;
  minMB?: number;
  maxMB?: number;
  presets?: number[];
  alwaysEnabled?: boolean;
}

export function TargetSizeControl({
  enabled,
  onToggle,
  valueMB,
  onChangeMB,
  title,
  description,
  minMB = 0.1,
  maxMB = 25,
  presets = [0.2, 0.5, 1, 2, 5, 10],
  alwaysEnabled = false,
}: TargetSizeControlProps) {
  const { t } = useLanguage();
  const isActive = alwaysEnabled || enabled;
  const resolvedTitle = title ?? t.targetSizeDefaultTitle;
  const resolvedDesc = description ?? t.targetSizeDefaultDesc;

  return (
    <div className="rounded-xl border border-tail-stroke-light bg-slate-50/80 p-4 dark:border-tail-stroke-dark dark:bg-tail-body-dark/60">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-tail-primary/10 text-tail-primary dark:bg-tail-primary/20">
            <Gauge className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-semibold text-tail-text-dark dark:text-white">
              {resolvedTitle}
            </div>
            <p className="mt-0.5 text-xs text-tail-text-muted dark:text-tail-text-dark-muted">
              {resolvedDesc}
            </p>
          </div>
        </div>

        {!alwaysEnabled && onToggle && (
          <button
            type="button"
            role="switch"
            aria-checked={enabled}
            onClick={() => onToggle(!enabled)}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 ${
              enabled ? "bg-tail-primary" : "bg-slate-300 dark:bg-slate-600"
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform duration-200 ${
                enabled ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        )}
      </div>

      {isActive && (
        <div className="mt-4 space-y-3 border-t border-tail-stroke-light pt-4 dark:border-tail-stroke-dark">
          {/* Quick MB Presets */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-medium text-tail-text-muted dark:text-tail-text-dark-muted">
              {t.quickPresets}
            </span>
            {presets.map((mb) => {
              const selected = Math.abs(valueMB - mb) < 0.01;
              return (
                <button
                  key={mb}
                  type="button"
                  onClick={() => onChangeMB(mb)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-all ${
                    selected
                      ? "bg-tail-primary text-white shadow-sm"
                      : "border border-tail-stroke-light bg-white text-slate-700 hover:border-tail-primary hover:text-tail-primary dark:border-tail-stroke-dark dark:bg-tail-card-dark dark:text-slate-300"
                  }`}
                >
                  {mb < 1 ? `${Math.round(mb * 1024)} KB` : `${mb} MB`}
                </button>
              );
            })}
          </div>

          {/* Slider + Exact Input */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex-1">
              <input
                type="range"
                min={minMB}
                max={maxMB}
                step={0.1}
                value={Math.min(maxMB, Math.max(minMB, valueMB))}
                onChange={(e) => onChangeMB(parseFloat(e.target.value))}
                className="tail-slider w-full"
              />
              <div className="mt-1 flex justify-between text-[11px] text-tail-text-muted dark:text-tail-text-dark-muted">
                <span>{minMB} MB</span>
                <span>{Math.round(maxMB / 2)} MB</span>
                <span>{maxMB} MB</span>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <input
                type="number"
                min={0.05}
                max={200}
                step={0.1}
                value={valueMB}
                onChange={(e) => {
                  const v = parseFloat(e.target.value);
                  if (!Number.isNaN(v) && v > 0) onChangeMB(v);
                }}
                className="w-24 rounded-lg border border-tail-stroke-light bg-white px-3 py-2 text-right text-sm font-semibold text-tail-text-dark focus:border-tail-primary focus:outline-none focus:ring-2 focus:ring-tail-primary/20 dark:border-tail-stroke-dark dark:bg-tail-card-dark dark:text-white"
              />
              <span className="text-xs font-semibold text-tail-text-muted dark:text-tail-text-dark-muted">
                MB
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
