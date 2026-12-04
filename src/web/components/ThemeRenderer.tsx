import React, { Suspense } from "react";
import { getThemeDefinition } from "../themes/registry";
import type { ThemeComponentProps } from "../../shared/theme-contract";

type ThemeRendererProps = { themeId: string } & ThemeComponentProps;

function ThemeSkeleton() {
  return (
    <div role="status" aria-live="polite" className="min-h-screen w-full animate-pulse bg-slate-100 px-4 py-10"><span className="sr-only">Memuat tampilan tema...</span>
      <div className="mx-auto max-w-md space-y-4">
        <div className="h-48 rounded-2xl bg-slate-200" />
        <div className="h-12 rounded-xl bg-slate-200" />
        <div className="h-12 rounded-xl bg-slate-200" />
      </div>
    </div>
  );
}

export default function ThemeRenderer({ themeId, ...props }: ThemeRendererProps) {
  const { Component } = getThemeDefinition(themeId);
  return (
    <Suspense fallback={<ThemeSkeleton />}>
      <Component {...props} />
    </Suspense>
  );
}
