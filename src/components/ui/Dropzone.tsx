"use client";

import React, { useRef, useState } from "react";
import { UploadCloud } from "lucide-react";

interface DropzoneProps {
  accept: string;
  multiple?: boolean;
  title: string;
  subtitle: string;
  badges?: string[];
  onFilesSelected: (files: File[]) => void;
}

export function Dropzone({
  accept,
  multiple = true,
  title,
  subtitle,
  badges = [],
  onFilesSelected,
}: DropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    onFilesSelected(multiple ? files : [files[0]]);
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div
      onClick={() => inputRef.current?.click()}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        handleFiles(e.dataTransfer.files);
      }}
      className={`group relative cursor-pointer rounded-xl border-2 border-dashed p-8 text-center transition-all duration-200 ${
        isDragging
          ? "border-tail-primary bg-tail-primary/5 dark:bg-tail-primary/10"
          : "border-slate-300 bg-slate-50/70 hover:border-tail-primary/70 hover:bg-white dark:border-tail-stroke-dark dark:bg-tail-body-dark/50 dark:hover:border-tail-primary dark:hover:bg-tail-card-dark"
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />

      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-tail-primary/10 text-tail-primary transition-transform duration-200 group-hover:scale-105 dark:bg-tail-primary/20">
        <UploadCloud className="h-7 w-7" />
      </div>

      <h3 className="text-base font-semibold text-tail-text-dark dark:text-white">
        {title}
      </h3>
      <p className="mt-1 text-sm text-tail-text-muted dark:text-tail-text-dark-muted">
        {subtitle}
      </p>

      {badges.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5">
          {badges.map((badge) => (
            <span
              key={badge}
              className="rounded-md border border-tail-stroke-light bg-white px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:border-tail-stroke-dark dark:bg-tail-card-dark dark:text-slate-300"
            >
              {badge}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
