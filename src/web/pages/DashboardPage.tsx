import React, { useEffect, useState } from "react";
import { Link } from "react-router";
import { Plus, Copy, ExternalLink, Eye, Edit, Trash2, ToggleLeft, ToggleRight, Check } from "lucide-react";
import Navbar from "../components/Navbar";
import ResponsesModal from "../components/ResponsesModal";
import ApiKeysSection from "../components/ApiKeysSection";
import { api, ApiError } from "../lib/api";
import type { ApiInviteSummary } from "../lib/api";
import { useAuth } from "../lib/auth";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [invites, setInvites] = useState<ApiInviteSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [responsesSlug, setResponsesSlug] = useState<string | null>(null);
  const [deletingSlug, setDeletingSlug] = useState<string | null>(null);
  const [togglingSlug, setTogglingSlug] = useState<string | null>(null);
  const [actionError, setActionError] = useState<{ slug: string; message: string; action: "toggle" | "delete" | "copy" }>({ slug: "", message: "", action: "toggle" });

  useEffect(() => {
    api.listInvites()
      .then((r) => setInvites(r.invites))
      .catch((e: unknown) => setError(e instanceof ApiError ? e.message : "Gagal memuat"))
      .finally(() => setLoading(false));
  }, []);

  const handleCopy = async (slug: string) => {
    const url = `${window.location.origin}/d/${slug}`;
    try { await navigator.clipboard.writeText(url); setCopiedSlug(slug); setTimeout(() => setCopiedSlug(null), 2000); }
    catch { setActionError({ slug, message: "Tautan gagal disalin. Salin URL dari alamat undangan.", action: "copy" }); }
  };

  const handleToggleActive = async (invite: ApiInviteSummary) => {
    setTogglingSlug(invite.slug);
    try {
      const updated = await api.updateInvite(invite.slug, {
        title: invite.title,
        theme: invite.theme,
        config: invite.config,
        isActive: !invite.isActive,
      });
      setInvites((prev) => prev.map((i) => i.slug === invite.slug ? { ...i, ...updated.invite } : i));
    } catch {
      setActionError({ slug: invite.slug, message: "Gagal mengubah status undangan. Coba lagi.", action: "toggle" });
    } finally {
      setTogglingSlug(null);
    }
  };

  const handleDelete = async (slug: string) => {
    if (!window.confirm(`Hapus undangan "${slug}"? Semua respons akan ikut terhapus.`)) return;
    setDeletingSlug(slug);
    try {
      await api.deleteInvite(slug);
      setInvites((prev) => prev.filter((i) => i.slug !== slug));
    } catch {
      setActionError({ slug, message: "Gagal menghapus undangan. Coba lagi.", action: "delete" });
    } finally {
      setDeletingSlug(null);
    }
  };

  const totalResponses = invites.reduce((s, i) => s + i.responseCount, 0);
  const activeCount = invites.filter((i) => i.isActive).length;

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-8">
        {/* Header */}
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
            <p className="text-sm text-slate-600">Halo, {user?.name}.</p>
          </div>
          <Link to="/create" className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-rose-800 focus-visible:outline-2 focus-visible:outline-rose-800">
            <Plus size={16} aria-hidden="true" /> Buat Undangan
          </Link>
        </div>

        {/* Summary cards */}
        {!loading && invites.length > 0 && (
          <div className="mb-6 grid grid-cols-3 gap-3">
            {[
              { label: "Total Undangan", value: invites.length },
              { label: "Aktif", value: activeCount },
              { label: "Total Respons", value: totalResponses },
            ].map((s) => (
              <div key={s.label} className="rounded-xl border border-slate-200 bg-white p-4 text-center shadow-sm">
                <p className="text-2xl font-bold text-slate-900">{s.value}</p>
                <p className="text-xs text-slate-600">{s.label}</p>
              </div>
            ))}
          </div>
        )}

        {/* States */}
        {loading && (
          <div role="status" aria-label="Memuat daftar undangan..." className="space-y-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-28 animate-pulse rounded-2xl bg-slate-200" />
            ))}
          </div>
        )}

        {!loading && error && (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}<button onClick={() => { setLoading(true); setError(null); api.listInvites().then((r) => setInvites(r.invites)).catch((e: unknown) => setError(e instanceof ApiError ? e.message : "Gagal memuat")).finally(() => setLoading(false)); }} className="ml-3 min-h-[44px] rounded-lg px-3 font-semibold text-red-800 underline">Coba lagi</button></div>
        )}

        {!loading && !error && invites.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center">
            <p className="mb-4 font-semibold text-slate-700">Belum ada undangan</p>
            <Link to="/create" className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-rose-800">
              <Plus size={15} aria-hidden="true" /> Buat Undangan Pertamamu
            </Link>
          </div>
        )}

        {/* Invite list */}
        {!loading && !error && invites.length > 0 && (
          <div className="space-y-3">
            {invites.map((invite) => (
              <div key={invite.slug} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="mb-1 flex flex-wrap items-center gap-2">
                      <h2 className="font-semibold text-slate-900 truncate">{invite.title}</h2>
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${invite.isActive ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-600"}`}>
                        {invite.isActive ? "Aktif" : "Nonaktif"}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                      <span className="font-mono">/d/{invite.slug}</span>
                      <span>{invite.responseCount} respons</span>
                      <span>Diubah {formatDate(invite.updatedAt)}</span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-600">{invite.theme}</span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-2">
                    {/* Copy link */}
                    <button
                      onClick={() => handleCopy(invite.slug)}
                      aria-label={`Salin tautan undangan ${invite.title}`}
                      title="Salin link"
                      className="flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-rose-800"
                    >
                      {copiedSlug === invite.slug ? <Check size={13} aria-hidden="true" className="text-green-700" /> : <Copy size={13} aria-hidden="true" />}
                      {copiedSlug === invite.slug ? "Tersalin" : "Salin Link"}
                    </button>

                    {/* Open public */}
                    <a
                      href={`/d/${invite.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Buka undangan ${invite.title}`}
                      title="Buka halaman publik"
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-rose-800"
                    >
                      <ExternalLink size={15} aria-hidden="true" />
                    </a>

                    {/* Toggle active */}
                    <button
                      onClick={() => handleToggleActive(invite)}
                      disabled={togglingSlug === invite.slug}
                      aria-label={`${invite.isActive ? "Nonaktifkan" : "Aktifkan"} undangan ${invite.title}`}
                      title={invite.isActive ? "Nonaktifkan" : "Aktifkan"}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-rose-800"
                    >
                      {invite.isActive ? <ToggleRight size={15} aria-hidden="true" className="text-green-700" /> : <ToggleLeft size={15} aria-hidden="true" />}
                    </button>

                    {/* View responses */}
                    <button
                      onClick={() => setResponsesSlug(invite.slug)}
                      aria-label={`Lihat respons undangan ${invite.title}`}
                      title="Lihat respons"
                      className="flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-rose-800"
                    >
                      <Eye size={13} aria-hidden="true" /> Respons ({invite.responseCount})
                    </button>

                    {/* Edit */}
                    <Link
                      to={`/edit/${invite.slug}`}
                      aria-label={`Edit undangan ${invite.title}`}
                      className="flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-rose-800"
                    >
                      <Edit size={13} aria-hidden="true" /> Edit
                    </Link>

                    {/* Delete */}
                    <button
                      onClick={() => handleDelete(invite.slug)}
                      disabled={deletingSlug === invite.slug}
                      aria-label={`Hapus undangan ${invite.title}`}
                      title="Hapus"
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-red-200 p-1.5 text-red-700 hover:bg-red-50 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-red-400"
                    >
                      <Trash2 size={15} aria-hidden="true" />
                    </button>
                  </div>
                </div>
                {actionError.slug === invite.slug && actionError.message && <div role="alert" className="mt-3 flex flex-wrap items-center gap-3 rounded-lg bg-red-50 p-3 text-sm text-red-800"><span>{actionError.message}</span>{actionError.action !== "copy" && <button onClick={() => actionError.action === "toggle" ? handleToggleActive(invite) : handleDelete(invite.slug)} className="min-h-[44px] rounded border px-3">Coba lagi</button>}<button aria-label="Tutup pesan kesalahan" onClick={() => setActionError({ slug: "", message: "", action: "toggle" })} className="min-h-[44px] min-w-[44px]">Tutup</button></div>}
              </div>
            ))}
          </div>
        )}
        <ApiKeysSection />
      </main>

      {responsesSlug && (
        <ResponsesModal
          slug={responsesSlug}
          inviteTitle={invites.find((i) => i.slug === responsesSlug)?.title ?? responsesSlug}
          onClose={() => setResponsesSlug(null)}
        />
      )}
    </div>
  );
}
