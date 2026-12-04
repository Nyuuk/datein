import React from "react";
import type { ThemeDefinition, ThemeId, ThemeMeta } from "../../shared/theme-contract";

// Meta objects declared inline , JANGAN static import component agar code-splitting Vite terjaga
const playfulPastelMeta: ThemeMeta = {
  id: "playful-pastel",
  name: "Playful Pastel",
  tagline: "Ceria, manis, penuh warna",
  description: "Palet pastel lembut dengan maskot ceria dan animasi playful. Cocok untuk ajakan kencan kasual, gebetan, atau akhir pekan seru.",
  moodTags: ["ceria", "hangat", "manis", "casual"],
  previewColors: ["#FFF1F2", "#F9A8D4", "#FB7185"],
  supportsPlayfulNo: true,
};

const cozyCoffeeMeta: ThemeMeta = {
  id: "cozy-coffee",
  name: "Cozy Coffee",
  tagline: "Hangat, tenang, artisanal",
  description: "Nuansa kafe hangat dengan maskot barista dan animasi lembut. Tiket bergaya struk kedai kopi yang elegan.",
  moodTags: ["hangat", "tenang", "artisanal", "intimate"],
  previewColors: ["#FAF6F0", "#9A5B2F", "#2C1E18"],
  supportsPlayfulNo: true,
};

const midnightCinemaMeta: ThemeMeta = {
  id: "midnight-cinema",
  name: "Midnight Cinema",
  tagline: "Romantis, elegan, sinematik",
  description: "Maskot penonton dan animasi sinematik melengkapi latar midnight navy, aksen gold, serta tiket 'Admit One' klasik.",
  moodTags: ["romantis", "elegan", "malam", "sinematik"],
  previewColors: ["#0B1020", "#131B2E", "#F59E0B"],
  supportsPlayfulNo: true,
};

const pixelArcadeMeta: ThemeMeta = {
  id: "pixel-arcade",
  name: "Pixel Quest",
  tagline: "8-bit RPG date, pixel hero & love meter",
  description: "Tema game retro pixel-art lengkap dengan karakter 8-bit animasi, love meter, dan kotak dialog RPG.",
  moodTags: ["pixel", "retro", "playful", "unik"],
  previewColors: ["#FEF9EF", "#DB2777", "#1E1B4B"],
  supportsPlayfulNo: true,
};

const plushieCloudMeta: ThemeMeta = {
  id: "plushie-cloud",
  name: "Plushie Cuddle",
  tagline: "Boneka beruang empuk & awan pastel manis",
  description: "Boneka plushie interaktif dengan telinga bergoyang, ekspresi lucu, dan kartu tag kenangan.",
  moodTags: ["boneka", "imut", "pastel", "hangat"],
  previewColors: ["#FAF5FF", "#EC4899", "#4C1D95"],
  supportsPlayfulNo: true,
};

const pocketPetMeta: ThemeMeta = {
  id: "pocket-pet",
  name: "Pocket Pet",
  tagline: "Peliharaan virtual gemas yang ikut nemenin",
  description: "Konsol mini dengan pet animasi (kucing/shiba) yang bisa dielus, ekor bergoyang, dan meteran bahagia.",
  moodTags: ["pet", "interaktif", "gemas", "playful"],
  previewColors: ["#ECFDF5", "#10B981", "#064E3B"],
  supportsPlayfulNo: true,
};

export const THEME_REGISTRY: Record<ThemeId, ThemeDefinition> = {
  "playful-pastel": {
    meta: playfulPastelMeta,
    Component: React.lazy(() => import("./playful-pastel")),
  },
  "cozy-coffee": {
    meta: cozyCoffeeMeta,
    Component: React.lazy(() => import("./cozy-coffee")),
  },
  "midnight-cinema": {
    meta: midnightCinemaMeta,
    Component: React.lazy(() => import("./midnight-cinema")),
  },
  "pixel-arcade": {
    meta: pixelArcadeMeta,
    Component: React.lazy(() => import("./pixel-arcade")),
  },
  "plushie-cloud": {
    meta: plushieCloudMeta,
    Component: React.lazy(() => import("./plushie-cloud")),
  },
  "pocket-pet": {
    meta: pocketPetMeta,
    Component: React.lazy(() => import("./pocket-pet")),
  },
};

export const DEFAULT_THEME_ID: ThemeId = "playful-pastel";

export const THEME_LIST: ThemeMeta[] = Object.values(THEME_REGISTRY).map((d) => d.meta);

export function getThemeDefinition(themeId: string): ThemeDefinition {
  return (THEME_REGISTRY as Record<string, ThemeDefinition>)[themeId] ?? THEME_REGISTRY["playful-pastel"];
}
