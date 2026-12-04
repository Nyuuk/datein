import React, { useEffect, useRef, useState } from "react";
import { X, User, Clock } from "lucide-react";
import { api, ApiError } from "../lib/api";
import type { ApiInviteResponse } from "../lib/api";
import type { InviteConfig } from "../../shared/theme-contract";
import { formatAnswerDisplay } from "../themes/_utils";

function formatDate(iso: string) {
  return new Date(iso).toLocaleString("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}
interface Props { slug: string; inviteTitle: string; onClose: () => void; }
export default function ResponsesModal({ slug, inviteTitle, onClose }: Props) {
  const [data, setData] = useState<{ invite: { slug: string; title: string; config: InviteConfig }; responses: ApiInviteResponse[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const load = () => { setLoading(true); setError(null); api.listResponses(slug).then(setData).catch((e: unknown) => setError(e instanceof ApiError ? e.message : "Gagal memuat respons. Periksa koneksi lalu coba lagi.")).finally(() => setLoading(false)); };
  useEffect(() => {
    previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialogRef.current?.focus();
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") { onClose(); return; }
      if (event.key !== "Tab" || !dialogRef.current) return;
      const nodes = Array.from(dialogRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'));
      if (!nodes.length) { event.preventDefault(); return; }
      const first = nodes[0], last = nodes[nodes.length - 1];
      const active = document.activeElement;
      const activeIndex = nodes.indexOf(active as HTMLElement);
      if (event.shiftKey && (activeIndex <= 0 || !(active instanceof Node) || !dialogRef.current.contains(active))) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && (activeIndex === -1 || activeIndex === nodes.length - 1)) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("keydown", key); previousFocus.current?.focus(); };
  }, [onClose]);
  useEffect(() => { load(); }, [slug]);
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/60 px-4 py-8 backdrop-blur-sm" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="responses-title" className="relative w-full max-w-2xl rounded-xl bg-white shadow-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700">
        <div className="flex items-start justify-between border-b border-slate-100 p-5"><div><h2 id="responses-title" className="text-lg font-bold text-slate-900">Respons Masuk</h2><p className="text-sm text-slate-600">{inviteTitle} · /d/{slug}</p></div>
          <button onClick={onClose} aria-label="Tutup modal respons" className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg p-2 text-slate-600 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"><X size={20} aria-hidden="true" /></button></div>
        <div className="p-5">
          {loading && <div role="status" aria-live="polite" className="flex min-h-24 items-center justify-center gap-3 py-8 text-sm text-slate-700"><div aria-hidden="true" className="h-6 w-6 animate-spin rounded-full border-2 border-slate-200 border-t-rose-600" />Memuat respons...</div>}
          {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"><p>{error}</p><button onClick={load} className="mt-3 min-h-[44px] rounded-lg border border-red-300 px-4 font-semibold hover:bg-red-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700">Coba lagi</button></div>}
          {data && data.responses.length === 0 && <div className="py-12 text-center text-slate-700"><p className="text-sm">Belum ada respons. Bagikan tautan undangan agar penerima dapat mengisi jawabannya.</p></div>}
          {data && data.responses.length > 0 && <div className="space-y-4"><p className="text-sm font-medium text-slate-700">{data.responses.length} respons</p>{data.responses.map((r) => <div key={r.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4"><div className="mb-3 flex items-center justify-between gap-3"><div className="flex items-center gap-2"><User size={15} aria-hidden="true" /><span className="text-sm font-semibold text-slate-800">{r.respondentName || "Anonim"}</span></div><div className="flex items-center gap-1 text-xs text-slate-600"><Clock size={12} aria-hidden="true" />{formatDate(r.submittedAt)}</div></div><dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">{data.invite.config.steps.map((step) => <div key={step.id} className="rounded-lg border border-slate-100 bg-white px-3 py-2"><dt className="text-[11px] font-medium uppercase tracking-wide text-slate-600">{step.label}</dt><dd className="mt-0.5 text-sm font-semibold text-slate-800 [overflow-wrap:anywhere]">{formatAnswerDisplay(step, r.answers)}</dd></div>)}</dl></div>)}</div>}
        </div>
      </div>
    </div>
  );
}
