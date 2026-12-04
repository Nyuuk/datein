import React from "react";
import { Navigate } from "react-router";
import { useAuth } from "../lib/auth";

export default function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div role="status" aria-label="Memuat sesi" className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3 text-slate-700">
          <div aria-hidden="true" className="h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-rose-500" />
          <p className="text-sm">Memuat sesi...</p>
        </div>
      </div>
    );
  }

  if (!user) return <Navigate to="/" replace />;

  return <>{children}</>;
}
