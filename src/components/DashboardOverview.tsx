"use client";

import React from "react";
import {
  ArrowRight,
  ArrowRightLeft,
  Clock,
  HardDriveDownload,
  Layers,
  Minimize2,
  Scissors,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import { calcSavingsPercent, formatBytes } from "@/lib/formatters";
import { useLanguage } from "@/lib/i18n";
import type { ActivityRecord, ToolId } from "@/types/tools";

interface DashboardOverviewProps {
  activities: ActivityRecord[];
  onSelectTool: (tool: ToolId) => void;
  onClearHistory: () => void;
}

export function DashboardOverview({
  activities,
  onSelectTool,
  onClearHistory,
}: DashboardOverviewProps) {
  const { t } = useLanguage();

  const toolCards: Array<{
    id: Exclude<ToolId, "dashboard">;
    title: string;
    desc: string;
    badge: string;
    accent: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      id: "merge",
      title: t.navMerge,
      desc: t.cardMergeDesc,
      badge: t.cardMergeBadge,
      accent:
        "bg-indigo-500/10 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-400",
      icon: Layers,
    },
    {
      id: "split",
      title: t.navSplit,
      desc: t.cardSplitDesc,
      badge: t.cardSplitBadge,
      accent: "bg-sky-500/10 text-sky-600 dark:bg-sky-500/20 dark:text-sky-400",
      icon: Scissors,
    },
    {
      id: "compress",
      title: t.navCompress,
      desc: t.cardCompressDesc,
      badge: t.cardCompressBadge,
      accent:
        "bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400",
      icon: Minimize2,
    },
    {
      id: "convert",
      title: t.navConvert,
      desc: t.cardConvertDesc,
      badge: t.cardConvertBadge,
      accent:
        "bg-amber-500/10 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400",
      icon: ArrowRightLeft,
    },
  ];

  const totalProcessed = activities.length;
  const totalSavedBytes = activities.reduce(
    (sum, a) => sum + Math.max(0, a.originalBytes - a.outputBytes),
    0
  );
  const totalOrigBytes = activities.reduce((sum, a) => sum + a.originalBytes, 0);
  const avgSavedPct =
    totalOrigBytes > 0
      ? calcSavingsPercent(totalOrigBytes, totalOrigBytes - totalSavedBytes)
      : 0;

  return (
    <div className="space-y-6">
      {/* TailAdmin KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-tail-stroke-light bg-white p-5 shadow-card dark:border-tail-stroke-dark dark:bg-tail-card-dark">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-tail-primary/10 text-tail-primary dark:bg-tail-primary/20">
            <Sparkles className="h-5 w-5" />
          </div>
          <div className="mt-4 flex items-end justify-between">
            <div>
              <h4 className="text-2xl font-bold text-tail-text-dark dark:text-white">
                {totalProcessed}
              </h4>
              <span className="text-xs font-medium text-tail-text-muted dark:text-tail-text-dark-muted">
                {t.kpiTasks}
              </span>
            </div>
            <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              {t.kpiActive}
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-tail-stroke-light bg-white p-5 shadow-card dark:border-tail-stroke-dark dark:bg-tail-card-dark">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400">
            <HardDriveDownload className="h-5 w-5" />
          </div>
          <div className="mt-4 flex items-end justify-between">
            <div>
              <h4 className="text-2xl font-bold text-tail-text-dark dark:text-white">
                {formatBytes(totalSavedBytes)}
              </h4>
              <span className="text-xs font-medium text-tail-text-muted dark:text-tail-text-dark-muted">
                {t.kpiSaved}
              </span>
            </div>
            {avgSavedPct > 0 && (
              <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                -{avgSavedPct}%
              </span>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-tail-stroke-light bg-white p-5 shadow-card dark:border-tail-stroke-dark dark:bg-tail-card-dark">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-sky-500/10 text-sky-600 dark:bg-sky-500/20 dark:text-sky-400">
            <ArrowRightLeft className="h-5 w-5" />
          </div>
          <div className="mt-4 flex items-end justify-between">
            <div>
              <h4 className="text-2xl font-bold text-tail-text-dark dark:text-white">
                {t.kpiFormatsTitle}
              </h4>
              <span className="text-xs font-medium text-tail-text-muted dark:text-tail-text-dark-muted">
                {t.kpiFormatsDesc}
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-tail-stroke-light bg-white p-5 shadow-card dark:border-tail-stroke-dark dark:bg-tail-card-dark">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-violet-500/10 text-violet-600 dark:bg-violet-500/20 dark:text-violet-400">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div className="mt-4 flex items-end justify-between">
            <div>
              <h4 className="text-2xl font-bold text-tail-text-dark dark:text-white">
                {t.kpiLocalTitle}
              </h4>
              <span className="text-xs font-medium text-tail-text-muted dark:text-tail-text-dark-muted">
                {t.kpiLocalDesc}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Tool Launchpad */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-base font-bold text-tail-text-dark dark:text-white">
            {t.studioTitle}
          </h3>
          <span className="text-xs text-tail-text-muted dark:text-tail-text-dark-muted">
            {t.studioSub}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {toolCards.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => onSelectTool(card.id)}
                className="group flex flex-col justify-between rounded-xl border border-tail-stroke-light bg-white p-5 text-left shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-tail-primary/60 hover:shadow-card-hover dark:border-tail-stroke-dark dark:bg-tail-card-dark"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-xl ${card.accent}`}
                    >
                      <Icon className="h-6 w-6" />
                    </div>
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:bg-tail-body-dark dark:text-slate-300">
                      {card.badge}
                    </span>
                  </div>
                  <h4 className="mt-4 text-base font-bold text-tail-text-dark dark:text-white">
                    {card.title}
                  </h4>
                  <p className="mt-1 text-xs leading-relaxed text-tail-text-muted dark:text-tail-text-dark-muted">
                    {card.desc}
                  </p>
                </div>

                <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-tail-primary">
                  {t.openTool}
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Recent Activity Table */}
      <div className="rounded-xl border border-tail-stroke-light bg-white shadow-card dark:border-tail-stroke-dark dark:bg-tail-card-dark">
        <div className="flex items-center justify-between border-b border-tail-stroke-light px-6 py-4 dark:border-tail-stroke-dark">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-tail-primary" />
            <h3 className="text-sm font-bold text-tail-text-dark dark:text-white">
              {t.recentActivity}
            </h3>
          </div>
          {activities.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              className="inline-flex items-center gap-1 text-xs font-medium text-rose-500 hover:text-rose-600"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {t.clearLog}
            </button>
          )}
        </div>

        {activities.length === 0 ? (
          <div className="px-6 py-10 text-center">
            <p className="text-sm font-medium text-tail-text-dark dark:text-white">
              {t.noActivityTitle}
            </p>
            <p className="mt-1 text-xs text-tail-text-muted dark:text-tail-text-dark-muted">
              {t.noActivityDesc}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-tail-stroke-light bg-slate-50 text-xs uppercase text-tail-text-muted dark:border-tail-stroke-dark dark:bg-tail-body-dark/70 dark:text-tail-text-dark-muted">
                  <th className="px-6 py-3 font-semibold">{t.colTool}</th>
                  <th className="px-6 py-3 font-semibold">{t.colFile}</th>
                  <th className="px-6 py-3 font-semibold">{t.colDetails}</th>
                  <th className="px-6 py-3 font-semibold">{t.colSizeChange}</th>
                  <th className="px-6 py-3 font-semibold">{t.colTime}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-tail-stroke-light dark:divide-tail-stroke-dark">
                {activities.slice(0, 10).map((item) => {
                  const saved = calcSavingsPercent(
                    item.originalBytes,
                    item.outputBytes
                  );
                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-tail-body-dark/40"
                    >
                      <td className="whitespace-nowrap px-6 py-3.5">
                        <span className="rounded-md bg-tail-primary/10 px-2.5 py-1 text-xs font-semibold text-tail-primary">
                          {item.toolLabel}
                        </span>
                      </td>
                      <td className="max-w-[200px] truncate px-6 py-3.5 font-medium text-tail-text-dark dark:text-white">
                        {item.fileName}
                      </td>
                      <td className="px-6 py-3.5 text-xs text-tail-text-muted dark:text-tail-text-dark-muted">
                        {item.details}
                      </td>
                      <td className="whitespace-nowrap px-6 py-3.5 text-xs">
                        <span className="text-tail-text-muted dark:text-tail-text-dark-muted">
                          {formatBytes(item.originalBytes)} &rarr;{" "}
                        </span>
                        <span className="font-semibold text-tail-text-dark dark:text-white">
                          {formatBytes(item.outputBytes)}
                        </span>
                        {saved > 0 && (
                          <span className="ml-1.5 rounded bg-emerald-500/10 px-1.5 py-0.5 font-semibold text-emerald-600 dark:text-emerald-400">
                            -{saved}%
                          </span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-6 py-3.5 text-xs text-tail-text-muted dark:text-tail-text-dark-muted">
                        {new Date(item.timestamp).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
