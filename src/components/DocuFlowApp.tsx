"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowRightLeft,
  ChevronRight,
  FileStack,
  Globe,
  LayoutDashboard,
  Layers,
  Menu,
  Minimize2,
  Moon,
  Scissors,
  Search,
  ShieldCheck,
  Sun,
  X,
} from "lucide-react";
import { DashboardOverview } from "./DashboardOverview";
import { MergePdfTool } from "./tools/MergePdfTool";
import { SplitPdfTool } from "./tools/SplitPdfTool";
import { CompressTool } from "./tools/CompressTool";
import { ConvertTool } from "./tools/ConvertTool";
import { LanguageProvider, useLanguage } from "@/lib/i18n";
import type { ActivityRecord, ToolId } from "@/types/tools";

const STORAGE_KEY = "docuflow_tailadmin_activity_v1";

interface NavItem {
  id: ToolId;
  label: string;
  section: "OVERVIEW" | "TOOLS";
  keywords: string;
  badge?: string;
  icon: React.ComponentType<{ className?: string }>;
}

function DocuFlowShell() {
  const { lang, setLang, t } = useLanguage();
  const [activeTool, setActiveTool] = useState<ToolId>("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activities, setActivities] = useState<ActivityRecord[]>([]);

  const navItems: NavItem[] = useMemo(
    () => [
      {
        id: "dashboard",
        label: t.navDashboard,
        section: "OVERVIEW",
        keywords: "home overview stats history dasbor ringkasan",
        icon: LayoutDashboard,
      },
      {
        id: "merge",
        label: t.navMerge,
        section: "TOOLS",
        keywords: "merge combine join pdf target mb gabung satukan",
        icon: Layers,
      },
      {
        id: "split",
        label: t.navSplit,
        section: "TOOLS",
        keywords: "split extract divide pages mb pisah bagi halaman",
        icon: Scissors,
      },
      {
        id: "compress",
        label: t.navCompress,
        section: "TOOLS",
        keywords: "compress shrink reduce size mb pdf image kompres perkecil",
        badge: "MB",
        icon: Minimize2,
      },
      {
        id: "convert",
        label: t.navConvert,
        section: "TOOLS",
        keywords: "convert png jpg webp bmp ico pdf image konversi ubah format",
        badge: "6+",
        icon: ArrowRightLeft,
      },
    ],
    [t]
  );

  // Load persisted theme and activity
  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem("docuflow_theme");
      const prefersDark =
        savedTheme === "dark" ||
        (!savedTheme && window.matchMedia("(prefers-color-scheme: dark)").matches);
      setDarkMode(prefersDark);
      document.documentElement.classList.toggle("dark", prefersDark);

      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as ActivityRecord[];
        if (Array.isArray(parsed)) setActivities(parsed);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const toggleDarkMode = () => {
    const next = !darkMode;
    setDarkMode(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("docuflow_theme", next ? "dark" : "light");
    } catch {
      // Ignore
    }
  };

  const handleRecordActivity = (entry: Omit<ActivityRecord, "id" | "timestamp">) => {
    const record: ActivityRecord = {
      ...entry,
      id: crypto.randomUUID(),
      timestamp: Date.now(),
    };
    setActivities((prev) => {
      const next = [record, ...prev].slice(0, 30);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  };

  const handleClearHistory = () => {
    setActivities([]);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  const filteredNav = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return navItems;
    return navItems.filter(
      (item) =>
        item.label.toLowerCase().includes(q) || item.keywords.toLowerCase().includes(q)
    );
  }, [navItems, searchQuery]);

  const currentNav = navItems.find((n) => n.id === activeTool) ?? navItems[0];

  const selectTool = (id: ToolId) => {
    setActiveTool(id);
    setSidebarOpen(false);
  };

  return (
    <div className="flex min-h-screen bg-tail-body-light dark:bg-tail-body-dark">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-xs lg:hidden"
        />
      )}

      {/* TailAdmin Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-tail-sidebar text-white transition-transform duration-300 ease-in-out lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand Header */}
        <div className="flex h-[72px] items-center justify-between border-b border-slate-800 px-6">
          <button
            type="button"
            onClick={() => selectTool("dashboard")}
            className="flex items-center gap-3 text-left"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-tail-primary shadow-md shadow-tail-primary/30">
              <FileStack className="h-5 w-5 text-white" />
            </div>
            <div>
              <span className="block text-base font-bold tracking-tight text-white">
                DocuFlow
              </span>
              <span className="block text-[11px] font-medium text-slate-400">
                {t.brandSub}
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-tail-sidebar-hover hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-6 overflow-y-auto px-4 py-6">
          {(["OVERVIEW", "TOOLS"] as const).map((section) => {
            const items = filteredNav.filter((i) => i.section === section);
            if (items.length === 0) return null;
            const heading = section === "OVERVIEW" ? t.navOverview : t.navTools;
            return (
              <div key={section}>
                <div className="mb-2.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  {heading}
                </div>
                <ul className="space-y-1">
                  {items.map((item) => {
                    const Icon = item.icon;
                    const active = activeTool === item.id;
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => selectTool(item.id)}
                          className={`flex w-full items-center justify-between rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors ${
                            active
                              ? "bg-tail-sidebar-hover text-white"
                              : "text-slate-300 hover:bg-tail-sidebar-hover/70 hover:text-white"
                          }`}
                        >
                          <span className="flex items-center gap-3">
                            <Icon
                              className={`h-4 w-4 ${
                                active ? "text-tail-secondary" : "text-slate-400"
                              }`}
                            />
                            {item.label}
                          </span>
                          {item.badge && (
                            <span className="rounded bg-tail-primary px-1.5 py-0.5 text-[10px] font-bold text-white">
                              {item.badge}
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </nav>

        {/* Sidebar Footer Card */}
        <div className="border-t border-slate-800 p-4">
          <div className="rounded-xl bg-tail-sidebar-hover/70 p-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
              <ShieldCheck className="h-4 w-4" />
              {t.privateEngineTitle}
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
              {t.privateEngineDesc}
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* TailAdmin Sticky Topbar */}
        <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between gap-4 border-b border-tail-stroke-light bg-white px-4 shadow-xs dark:border-tail-stroke-dark dark:bg-tail-card-dark sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg border border-tail-stroke-light p-2 text-slate-600 hover:bg-slate-50 dark:border-tail-stroke-dark dark:text-slate-300 dark:hover:bg-tail-body-dark lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Quick Tool Search */}
            <div className="relative hidden sm:block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="w-72 rounded-lg border border-tail-stroke-light bg-slate-50 py-2 pl-9 pr-3 text-sm text-tail-text-dark placeholder:text-slate-400 focus:border-tail-primary focus:bg-white focus:outline-none dark:border-tail-stroke-dark dark:bg-tail-body-dark dark:text-white"
              />
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <span className="hidden items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-400 md:inline-flex">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              {t.offlineReady}
            </span>

            {/* Language Switcher (EN / ID) */}
            <div
              role="group"
              aria-label={t.languageLabel}
              className="inline-flex items-center rounded-full border border-tail-stroke-light bg-slate-50 p-1 dark:border-tail-stroke-dark dark:bg-tail-body-dark"
            >
              <Globe className="ml-2 mr-1.5 hidden h-3.5 w-3.5 text-slate-400 sm:block" />
              <button
                type="button"
                onClick={() => setLang("en")}
                className={`rounded-full px-2.5 py-1 text-xs font-bold transition ${
                  lang === "en"
                    ? "bg-tail-primary text-white shadow-xs"
                    : "text-slate-600 hover:text-tail-primary dark:text-slate-300"
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang("id")}
                className={`rounded-full px-2.5 py-1 text-xs font-bold transition ${
                  lang === "id"
                    ? "bg-tail-primary text-white shadow-xs"
                    : "text-slate-600 hover:text-tail-primary dark:text-slate-300"
                }`}
              >
                ID
              </button>
            </div>

            {/* Dark/Light Switcher */}
            <button
              type="button"
              onClick={toggleDarkMode}
              title={darkMode ? t.switchToLight : t.switchToDark}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-tail-stroke-light bg-slate-50 text-slate-600 transition hover:border-tail-primary hover:text-tail-primary dark:border-tail-stroke-dark dark:bg-tail-body-dark dark:text-slate-300"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        {/* Page Container */}
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          {/* TailAdmin Breadcrumb Header */}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-tail-text-dark dark:text-white">
              {currentNav.label}
            </h1>
            <div className="flex items-center gap-1.5 text-xs font-medium text-tail-text-muted dark:text-tail-text-dark-muted">
              <button
                type="button"
                onClick={() => selectTool("dashboard")}
                className="hover:text-tail-primary"
              >
                DocuFlow
              </button>
              <ChevronRight className="h-3.5 w-3.5" />
              <span className="text-tail-primary">{currentNav.label}</span>
            </div>
          </div>

          {activeTool === "dashboard" && (
            <DashboardOverview
              activities={activities}
              onSelectTool={selectTool}
              onClearHistory={handleClearHistory}
            />
          )}
          {activeTool === "merge" && (
            <MergePdfTool onRecordActivity={handleRecordActivity} />
          )}
          {activeTool === "split" && (
            <SplitPdfTool onRecordActivity={handleRecordActivity} />
          )}
          {activeTool === "compress" && (
            <CompressTool onRecordActivity={handleRecordActivity} />
          )}
          {activeTool === "convert" && (
            <ConvertTool onRecordActivity={handleRecordActivity} />
          )}
        </main>
      </div>
    </div>
  );
}

export function DocuFlowApp() {
  return (
    <LanguageProvider>
      <DocuFlowShell />
    </LanguageProvider>
  );
}
