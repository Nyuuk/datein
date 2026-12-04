import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { Link } from "react-router";
import { ArrowLeft, CheckCircle } from "lucide-react";
import Navbar from "../components/Navbar";
import InviteBuilder from "../components/InviteBuilder";
import { api, ApiError } from "../lib/api";
import type { ApiInviteDetail } from "../lib/api";
import type { InviteConfig } from "../../shared/theme-contract";

export default function EditInvitePage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [invite, setInvite] = useState<ApiInviteDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!slug) { setLoadError("Slug undangan tidak ditemukan pada alamat halaman."); setLoading(false); return; }
    api.getInvite(slug)
      .then((r) => setInvite(r.invite))
      .catch((e: unknown) => {
        if (e instanceof ApiError && e.status === 404) {
          navigate("/dashboard", { replace: true });
        } else {
          setLoadError("Gagal memuat undangan.");
        }
      })
      .finally(() => setLoading(false));
  }, [slug, navigate]);

  const handleSubmit = async (data: {
    slug: string;
    title: string;
    theme: string;
    config: InviteConfig;
    isActive: boolean;
  }) => {
    if (!slug) return;
    setIsSaving(true);
    setSaveError(null);
    setSaved(false);
    try {
      await api.updateInvite(slug, {
        title: data.title,
        theme: data.theme,
        config: data.config,
        isActive: data.isActive,
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (e: unknown) {
      setSaveError(e instanceof ApiError ? e.message : "Gagal menyimpan.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-8">
        <div className="mb-6 flex items-center gap-3">
          <Link to="/dashboard" aria-label="Kembali ke dashboard" className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg p-2 text-slate-600 hover:bg-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700">
            <ArrowLeft size={18} aria-hidden="true" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Edit Undangan</h1>
            {invite && <p className="font-mono text-sm text-slate-600">/d/{invite.slug}</p>}
          </div>
          {saved && (
            <div className="ml-auto flex items-center gap-1.5 rounded-lg bg-green-100 px-3 py-1.5 text-xs font-semibold text-green-700">
              <CheckCircle size={14} aria-hidden="true" /> Tersimpan
            </div>
          )}
        </div>

        {loading && (
          <div role="status" aria-label="Memuat detail undangan..." className="space-y-4">
            {[1, 2, 3].map((n) => <div key={n} className="h-32 animate-pulse rounded-2xl bg-slate-200" />)}
          </div>
        )}

        {loadError && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{loadError}</div>}

        {!loading && invite && (
          <InviteBuilder
            mode="edit"
            initialData={invite}
            onSubmit={handleSubmit}
            isSaving={isSaving}
            saveError={saveError}
          />
        )}
      </main>
    </div>
  );
}
