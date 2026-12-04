import React, { useEffect, useState } from "react";
import { useParams } from "react-router";
import { api, ApiError } from "../lib/api";
import type { ApiPublicInvite } from "../lib/api";
import type { AnswersMap } from "../../shared/theme-contract";
import ThemeRenderer from "../components/ThemeRenderer";
import { fireConfetti } from "../themes/_utils";

export default function PublicInvitePage() {
  const { slug } = useParams<{ slug: string }>();
  const [invite, setInvite] = useState<ApiPublicInvite | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);

  const [answers, setAnswers] = useState<AnswersMap>({});
  const [respondentName, setRespondentName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) { setLoading(false); setNotFound(true); return; }
    setLoading(true); setLoadError(null); setNotFound(false);
    api.getPublicInvite(slug)
      .then((r) => setInvite(r.invite))
      .catch((e: unknown) => {
        if (e instanceof ApiError && e.status === 404) setNotFound(true);
        else setLoadError(e instanceof ApiError ? e.message : "Koneksi gagal saat memuat undangan.");
      })
      .finally(() => setLoading(false));
  }, [slug, retry]);

  const handleSubmit = async () => {
    if (!slug) return;
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      await api.submitResponse(slug, {
        respondentName: respondentName || undefined,
        answers,
      });
      setIsSubmitted(true);
      // Fire confetti here (not in theme, to avoid double-fire)
      const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!prefersReduced) fireConfetti();
    } catch (e: unknown) {
      setSubmitError(e instanceof ApiError ? e.message : "Gagal mengirim jawaban. Coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50" aria-label="Memuat undangan...">
        <div role="status" aria-live="polite" className="flex items-center gap-3 text-sm text-slate-700"><div aria-hidden="true" className="h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-rose-600" />Memuat undangan...</div>
      </main>
    );
  }

  if (loadError) return <main className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center"><h1 className="mb-2 text-2xl font-bold text-slate-800">Undangan gagal dimuat</h1><p role="alert" className="max-w-sm text-slate-700">{loadError}</p><button onClick={() => setRetry((n) => n + 1)} className="mt-6 min-h-[44px] inline-flex items-center justify-center rounded-xl bg-rose-700 px-5 py-2.5 text-sm font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900">Coba Lagi</button></main>;

  if (notFound || !invite) {
    return <main className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center"><h1 className="mb-2 text-2xl font-bold text-slate-800">Undangan Tidak Tersedia</h1><p className="max-w-sm text-slate-700">Undangan ini tidak ditemukan atau sudah dinonaktifkan oleh pembuatnya.</p><a href="/" className="mt-6 min-h-[44px] inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">Kembali ke Beranda</a></main>;
  }

  return (
    <ThemeRenderer
      themeId={invite.theme}
      slug={invite.slug}
      title={invite.title}
      config={invite.config}
      answers={answers}
      respondentName={respondentName}
      onChangeAnswer={(id, val) => setAnswers((a) => ({ ...a, [id]: val }))}
      onChangeRespondentName={setRespondentName}
      onSubmit={handleSubmit}
      isSubmitting={isSubmitting}
      isSubmitted={isSubmitted}
      submitError={submitError}
      isPreview={false}
    />
  );
}
