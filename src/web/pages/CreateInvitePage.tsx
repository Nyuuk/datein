import React, { useState } from "react";
import { useNavigate } from "react-router";
import { ArrowLeft } from "lucide-react";
import { Link } from "react-router";
import Navbar from "../components/Navbar";
import InviteBuilder from "../components/InviteBuilder";
import { api, ApiError } from "../lib/api";
import type { InviteConfig } from "../../shared/theme-contract";

export default function CreateInvitePage() {
  const navigate = useNavigate();
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const handleSubmit = async (data: {
    slug: string;
    title: string;
    theme: string;
    config: InviteConfig;
    isActive: boolean;
  }) => {
    setIsSaving(true);
    setSaveError(null);
    try {
      await api.createInvite(data);
      navigate("/dashboard");
    } catch (e: unknown) {
      if (e instanceof ApiError && e.status === 409) {
        setSaveError(`Slug "${data.slug}" sudah dipakai. Gunakan slug lain.`);
      } else if (e instanceof ApiError) {
        setSaveError(e.message);
      } else {
        setSaveError("Gagal membuat undangan. Coba lagi.");
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-8">
        <div className="mb-6 flex items-center gap-3">
          <Link to="/dashboard" aria-label="Kembali ke dashboard"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg p-2 text-slate-700 hover:bg-slate-200 focus-visible:outline-2 focus-visible:outline-rose-800">
            <ArrowLeft size={18} aria-hidden="true" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Buat Undangan Baru</h1>
            <p className="text-sm text-slate-600">Isi detail undangan dan preview langsung di kanan.</p>
          </div>
        </div>

        <InviteBuilder
          mode="create"
          onSubmit={handleSubmit}
          isSaving={isSaving}
          saveError={saveError}
        />
      </main>
    </div>
  );
}
