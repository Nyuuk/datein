import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router";
import { AuthProvider } from "./lib/auth";
import ProtectedRoute from "./components/ProtectedRoute";
import LandingPage from "./pages/LandingPage";
import DashboardPage from "./pages/DashboardPage";
import CreateInvitePage from "./pages/CreateInvitePage";
import EditInvitePage from "./pages/EditInvitePage";
import PublicInvitePage from "./pages/PublicInvitePage";
import { Home } from "lucide-react";

function NotFoundPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
      <h1 className="mb-2 text-2xl font-bold text-slate-800">Halaman Tidak Ditemukan</h1>
      <p className="mb-6 text-slate-600">URL yang kamu kunjungi tidak ada atau sudah dipindahkan.</p>
      <a href="/" className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-rose-700">
        <Home size={15} aria-hidden="true" /> Kembali ke Beranda
      </a>
    </main>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/create"
            element={
              <ProtectedRoute>
                <CreateInvitePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/edit/:slug"
            element={
              <ProtectedRoute>
                <EditInvitePage />
              </ProtectedRoute>
            }
          />
          <Route path="/d/:slug" element={<PublicInvitePage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
