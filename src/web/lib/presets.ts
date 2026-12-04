import type { InviteConfig, StepType, InviteStep } from "../../shared/theme-contract";
import type { ThemeId } from "../../shared/theme-contract";

export function slugify(text: string): string {
  const result = text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return result || "undangan";
}

export function createEmptyStep(type: StepType): InviteStep {
  const base: InviteStep = {
    id: crypto.randomUUID(),
    type,
    label: "",
    required: false,
  };
  if (type === "single" || type === "multi") base.options = [];
  if (type === "multi") { base.min = 1; base.max = 3; }
  if (type === "rating") { base.min = 1; base.max = 5; }
  return base;
}

export interface Preset {
  name: string;
  themeId: ThemeId;
  config: InviteConfig;
}

export const PRESETS: Preset[] = [
  {
    name: "Dinner & Chill 🍽️",
    themeId: "playful-pastel",
    config: {
      openerTitle: "Mau dinner bareng aku malam ini? 🍽️",
      openerMessage: "Ada tempat makan baru yang pengen aku cobain sama kamu~\n\nGimana, bisa? 🌹",
      openerEmoji: "🌹",
      yesLabel: "Mau banget! 🥰",
      noLabel: "Lagi nggak bisa 😔",
      playfulNoButton: true,
      askRespondentName: true,
      ticketTitle: "Dinner Date Confirmed! 🎉",
      ticketFooter: "Ditunggu ya, jangan telat 🌹",
      steps: [
        {
          id: "location",
          type: "single",
          label: "Mau dinner di mana?",
          required: true,
          options: [
            { id: "resto", label: "Restoran", emoji: "🍽️" },
            { id: "rooftop", label: "Rooftop Bar", emoji: "🌃" },
            { id: "cafe", label: "Café & Dinner", emoji: "☕" },
          ],
        },
        {
          id: "cuisine",
          type: "multi",
          label: "Pilih 1–2 jenis masakan favorit",
          required: true,
          min: 1,
          max: 2,
          options: [
            { id: "indonesia", label: "Masakan Indonesia", emoji: "🇮🇩" },
            { id: "japanese", label: "Jepang", emoji: "🍣" },
            { id: "italian", label: "Italia", emoji: "🍝" },
            { id: "korean", label: "Korea", emoji: "🌶️" },
          ],
        },
        {
          id: "date",
          type: "datetime",
          label: "Kapan enaknya?",
          required: true,
        },
        {
          id: "request",
          type: "text",
          label: "Ada permintaan khusus?",
          placeholder: "Preferensi tempat duduk, alergi makanan, dll.",
        },
        {
          id: "excitement",
          type: "rating",
          label: "Seberapa excited kamu? ⭐",
          required: true,
          min: 1,
          max: 5,
        },
      ],
    },
  },
  {
    name: "Weekend Coffee Date ☕",
    themeId: "cozy-coffee",
    config: {
      openerTitle: "Ngopi bareng aku akhir pekan ini?",
      openerMessage: "Pengen ngobrol santai sambil nikmatin kopi favorit kita 💬",
      openerEmoji: "☕",
      yesLabel: "Siap, saya mau ☕",
      noLabel: "Maaf, nggak bisa",
      playfulNoButton: false,
      askRespondentName: true,
      ticketTitle: "Coffee Date Confirmed",
      ticketFooter: "Sampai ketemu di kedai favorit kita ☕",
      steps: [
        {
          id: "cafe-pref",
          type: "single",
          label: "Jenis kafe yang kamu suka?",
          required: true,
          options: [
            { id: "specialty", label: "Specialty Coffee", emoji: "☕", description: "Single origin, pour over" },
            { id: "cozy", label: "Cozy & Quiet", emoji: "📚", description: "Nuansa baca buku" },
            { id: "outdoor", label: "Outdoor Garden", emoji: "🌿", description: "Meja di taman terbuka" },
          ],
        },
        {
          id: "drink",
          type: "single",
          label: "Minuman favorit kamu?",
          required: true,
          options: [
            { id: "espresso", label: "Espresso / Americano", emoji: "☕" },
            { id: "latte", label: "Latte", emoji: "🥛" },
            { id: "matcha", label: "Matcha Latte", emoji: "🍵" },
            { id: "non-coffee", label: "Non-Coffee", emoji: "🧃" },
          ],
        },
        {
          id: "time",
          type: "datetime",
          label: "Jam berapa enaknya?",
          required: true,
        },
        {
          id: "topic",
          type: "text",
          label: "Topik obrolan yang kamu pengen share?",
          placeholder: "Cerita random, playlist, rekomendasi buku...",
        },
      ],
    },
  },
  {
    name: "Midnight Movie Night 🎬",
    themeId: "midnight-cinema",
    config: {
      openerTitle: "Movie night bareng aku? 🎬",
      openerMessage: "Sudah lama pengen nonton bareng, gimana kalau malam ini?",
      openerEmoji: "🎬",
      yesLabel: "Ambil tiketku! 🎟️",
      noLabel: "Maaf, nggak bisa",
      playfulNoButton: true,
      askRespondentName: true,
      ticketTitle: "ADMIT ONE: Movie Night!",
      ticketFooter: "Popcorn sudah siap menunggu kamu 🍿",
      steps: [
        {
          id: "genre",
          type: "single",
          label: "Genre film pilihanmu?",
          required: true,
          options: [
            { id: "romance", label: "Romance", emoji: "💕" },
            { id: "thriller", label: "Thriller", emoji: "😰" },
            { id: "comedy", label: "Comedy", emoji: "😂" },
            { id: "sci-fi", label: "Sci-Fi", emoji: "🚀" },
            { id: "horror", label: "Horror", emoji: "👻" },
          ],
        },
        {
          id: "snacks",
          type: "multi",
          label: "Camilan pilihan (boleh 1–3)",
          min: 1,
          max: 3,
          options: [
            { id: "popcorn", label: "Popcorn", emoji: "🍿" },
            { id: "nachos", label: "Nachos", emoji: "🌽" },
            { id: "chocolate", label: "Coklat", emoji: "🍫" },
            { id: "drinks", label: "Minuman Dingin", emoji: "🥤" },
          ],
        },
        {
          id: "time",
          type: "datetime",
          label: "Malam kapan?",
          required: true,
        },
        {
          id: "note",
          type: "text",
          label: "Ada request khusus sebelum nonton?",
          placeholder: "Preferensi subtitle, posisi duduk, dll.",
        },
        {
          id: "excitement",
          type: "rating",
          label: "Seberapa excited nonton bareng? ⭐",
          required: true,
          min: 1,
          max: 5,
        },
      ],
    },
  },
];
