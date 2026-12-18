// Shared helpers used by the site build and the entry checker.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const site = JSON.parse(fs.readFileSync(path.join(root, "src/_data/site.json"), "utf8"));
export const moods = JSON.parse(fs.readFileSync(path.join(root, "src/_data/moodTags.json"), "utf8"));

/** "4:21" or "1:02:03" or 261 -> seconds */
export function parseDuration(value) {
  if (typeof value === "number") return Math.round(value);
  if (typeof value !== "string" || !/^\d+(:\d{1,2}){1,2}$/.test(value.trim())) return NaN;
  return value.trim().split(":").map(Number).reduce((acc, n) => acc * 60 + n, 0);
}

export function formatDuration(seconds) {
  const m = Math.floor(seconds / 60);
  const s = String(seconds % 60).padStart(2, "0");
  return `${m}:${s}`;
}

/** Words a reader at site.wordsPerMinute gets through in the track's length. */
export function wordBudget(seconds, wpm = site.wordsPerMinute) {
  return Math.round((seconds / 60) * wpm);
}

/** Count words in Markdown, ignoring front matter, code, HTML tags, image and link syntax. */
export function countWords(markdown) {
  const text = markdown
    .replace(/^---[\s\S]*?\n---\n?/, "")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_`~|-]+/g, " ");
  const words = text.match(/[\p{L}\p{N}][\p{L}\p{N}'’.-]*/gu);
  return words ? words.length : 0;
}

export function budgetRange(budget, tol = site.budgetTolerance) {
  return { min: Math.floor(budget * (1 - tol)), max: Math.ceil(budget * (1 + tol)) };
}

export const SERVICES = {
  spotify: "Spotify",
  apple: "Apple Music",
  youtube: "YouTube",
};

/** Recognise a Spotify, Apple Music or YouTube link and give back its service and embed URL.
 *  A Spotify search link (no track id) is recognised but has no embed. */
export function trackEmbed(url = "") {
  let m = url.match(/open\.spotify\.com\/(?:intl-[a-z]+\/)?track\/([A-Za-z0-9]+)/);
  if (m) return { service: "spotify", id: m[1], url, embed: `https://open.spotify.com/embed/track/${m[1]}?utm_source=generator&theme=0` };
  if (/open\.spotify\.com\/search\//.test(url)) return { service: "spotify", url, embed: null };
  m = url.match(/music\.apple\.com\/([a-z]{2})\/(album|song)\/([^?#]+)(\?[^#]*)?/);
  if (m) return { service: "apple", url, embed: `https://embed.music.apple.com/${m[1]}/${m[2]}/${m[3]}${(m[4] || "").replace(/&?uo=\d+/, "")}` };
  m = url.match(/(?:youtube\.com\/watch\?[^#]*v=|youtu\.be\/|music\.youtube\.com\/watch\?[^#]*v=|youtube\.com\/embed\/)([\w-]{11})/);
  if (m) return { service: "youtube", id: m[1], url, embed: `https://www.youtube-nocookie.com/embed/${m[1]}` };
  return null;
}

/** Every listening link for a track, in a fixed order (Spotify, Apple Music, YouTube): [{service, label, url, embed}]. */
export function trackLinks(track = {}) {
  const urls = [track.url, track.spotify, track.apple, track.youtube].filter(Boolean);
  const seen = new Set(), out = [];
  for (const u of urls) {
    const e = trackEmbed(u);
    if (!e || seen.has(e.service)) continue;
    seen.add(e.service);
    out.push({ ...e, label: SERVICES[e.service] });
  }
  const order = Object.keys(SERVICES);
  return out.sort((a, b) => order.indexOf(a.service) - order.indexOf(b.service));
}

/** A Spotify search link: works without an API key, lands on the right song in one tap. */
export const spotifySearchUrl = (song, artist) => `https://open.spotify.com/search/${encodeURIComponent(`${song} ${artist}`)}`;
