import React, { useEffect, useState } from "react";
import { Key, Plus, Trash2, Copy, Check, ExternalLink } from "lucide-react";
import { api, ApiError } from "../lib/api";
import type { ApiKeyEntry } from "../lib/api";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}

export default function ApiKeysSection() {
  const [keys, setKeys] = useState<ApiKeyEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [newKeyName, setNewKeyName] = useState("");
  const [createError, setCreateError] = useState<string | null>(null);
  const [newRawKey, setNewRawKey] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const skillUrl = `${window.location.origin}/skill.md`;
  const installPrompt = `Read ${window.location.origin}/skill.md and install skill from that link`;

  useEffect(() => {
    api.listApiKeys()
      .then((r) => setKeys(r.keys))
      .catch((e: unknown) => setError(e instanceof ApiError ? e.message : "Gagal memuat API keys"))
      .finally(() => setLoading(false));
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = newKeyName.trim();
    if (!name) return;
    setCreating(true);
    setCreateError(null);
    try {
      const res = await api.createApiKey(name);
      setKeys((prev) => [{ id: res.apiKey.id, name: res.apiKey.name, keyPrefix: res.apiKey.keyPrefix, lastUsedAt: null, createdAt: res.apiKey.createdAt }, ...prev]);
      setNewRawKey(res.key);
      setNewKeyName("");
    } catch (e: unknown) {
      setCreateError(e instanceof ApiError ? e.message : "Gagal membuat API key");
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Hapus API key "${name}"? Token yang sudah dibagikan akan langsung tidak valid.`)) return;
    setDeletingId(id);
    setDeleteError(null);
    try {
      await api.deleteApiKey(id);
      setKeys((prev) => prev.filter((k) => k.id !== id));
    } catch (e: unknown) {
      setDeleteError(e instanceof ApiError ? e.message : "Gagal menghapus API key");
    } finally {
      setDeletingId(null);
    }
  };

  const handleCopy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(label);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      /* ignore */
    }
  };

  return (
    <section className="mt-10">
      <div className="mb-4 flex items-center gap-2">
        <Key size={18} className="text-slate-600" aria-hidden="true" />
        <h2 className="text-lg font-bold text-slate-900">API Keys & AI Agent Skill</h2>
      </div>

      {/* Skill URL callout */}
      <div className="mb-5 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <p className="mb-2 text-sm font-semibold text-slate-700">AI Agent Skill</p>
        <p className="mb-3 text-xs text-slate-500">
          Instruksikan AI agent-mu untuk membaca skill dan langsung bisa mengakses datein.
        </p>
        <div className="mb-2 flex items-center gap-2">
          <code className="flex-1 truncate rounded-lg bg-slate-100 px-3 py-2 font-mono text-xs text-slate-700">{skillUrl}</code>
          <a href={skillUrl} target="_blank" rel="noopener noreferrer" aria-label="Buka Skill URL" className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50">
            <ExternalLink size={13} aria-hidden="true" />
          </a>
        </div>
        <div className="rounded-lg border border-indigo-100 bg-indigo-50 p-3">
          <p className="mb-1.5 text-xs font-semibold text-indigo-800">Prompt install untuk AI agent:</p>
          <div className="flex items-start gap-2">
            <code className="flex-1 break-all text-xs text-indigo-700">{installPrompt}</code>
            <button
              onClick={() => handleCopy(installPrompt, "prompt")}
              aria-label="Salin prompt install"
              className="inline-flex min-h-[36px] min-w-[36px] shrink-0 items-center justify-center rounded-lg border border-indigo-200 bg-white text-indigo-600 hover:bg-indigo-50"
            >
              {copiedKey === "prompt" ? <Check size={13} className="text-green-600" aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
            </button>
          </div>
          <p className="mt-2 text-[11px] text-indigo-600">
            Setelah agent install skill, berikan API key-mu via variabel <code className="font-mono">DATEIN_API_KEY</code>.
          </p>
        </div>
      </div>

      {/* New raw key callout */}
      {newRawKey && (
        <div role="alert" className="mb-4 rounded-xl border border-green-200 bg-green-50 p-4">
          <p className="mb-2 text-sm font-bold text-green-800">API Key berhasil dibuat — salin sekarang!</p>
          <p className="mb-3 text-xs text-red-700 font-semibold">⚠️ Token ini hanya ditampilkan sekali dan tidak bisa dipulihkan.</p>
          <div className="flex items-center gap-2">
            <code className="flex-1 break-all rounded-lg bg-white px-3 py-2 font-mono text-xs text-green-900 border border-green-200">{newRawKey}</code>
            <button
              onClick={() => handleCopy(newRawKey, "new-key")}
              aria-label="Salin API Key"
              className="inline-flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-lg border border-green-300 bg-white text-green-700 hover:bg-green-100"
            >
              {copiedKey === "new-key" ? <Check size={14} className="text-green-700" aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
            </button>
          </div>
          <button onClick={() => setNewRawKey(null)} className="mt-3 text-xs text-green-700 underline">Sudah disalin, tutup</button>
        </div>
      )}

      {/* Create form */}
      <form onSubmit={handleCreate} className="mb-5 flex gap-2">
        <input
          type="text"
          value={newKeyName}
          onChange={(e) => setNewKeyName(e.target.value)}
          placeholder='Nama key, misal "Claude / AI Agent"'
          maxLength={60}
          required
          className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-rose-400 focus:outline-none focus:ring-2 focus:ring-rose-200"
        />
        <button
          type="submit"
          disabled={creating || !newKeyName.trim()}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-rose-600 px-4 text-sm font-bold text-white hover:bg-rose-800 disabled:opacity-50"
        >
          <Plus size={15} aria-hidden="true" /> Buat API Key
        </button>
      </form>
      {createError && <p role="alert" className="mb-3 text-sm text-red-700">{createError}</p>}
      {deleteError && (
        <div role="alert" className="mb-3 flex items-center justify-between gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2">
          <p className="text-sm text-red-700">{deleteError}</p>
          <button onClick={() => setDeleteError(null)} aria-label="Tutup error" className="text-xs text-red-500 underline">Tutup</button>
        </div>
      )}

      {/* Keys list */}
      {loading && <div className="h-20 animate-pulse rounded-xl bg-slate-200" />}
      {!loading && error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {!loading && !error && keys.length === 0 && (
        <p className="text-sm text-slate-500">Belum ada API key. Buat satu untuk memberikan akses ke AI agent.</p>
      )}
      {!loading && !error && keys.length > 0 && (
        <div className="space-y-2">
          {keys.map((key) => (
            <div key={key.id} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-slate-900 truncate">{key.name}</p>
                <p className="font-mono text-xs text-slate-500">{key.keyPrefix}...</p>
                <div className="mt-0.5 flex flex-wrap gap-3 text-[11px] text-slate-400">
                  <span>Dibuat {formatDate(key.createdAt)}</span>
                  {key.lastUsedAt && <span>Terakhir digunakan {formatDate(key.lastUsedAt)}</span>}
                  {!key.lastUsedAt && <span>Belum pernah digunakan</span>}
                </div>
              </div>
              <button
                onClick={() => handleDelete(key.id, key.name)}
                disabled={deletingId === key.id}
                aria-label={`Hapus API key ${key.name}`}
                className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-red-200 text-red-700 hover:bg-red-50 disabled:opacity-50"
              >
                <Trash2 size={14} aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
