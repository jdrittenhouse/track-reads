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

/** Recognise Spotify and YouTube links and give back an embed URL. */
export function trackEmbed(url = "") {
  let m = url.match(/open\.spotify\.com\/(?:intl-[a-z]+\/)?track\/([A-Za-z0-9]+)/);
  if (m) return { service: "spotify", id: m[1], embed: `https://open.spotify.com/embed/track/${m[1]}?utm_source=generator&theme=0` };
  m = url.match(/(?:youtube\.com\/watch\?[^#]*v=|youtu\.be\/|music\.youtube\.com\/watch\?[^#]*v=|youtube\.com\/embed\/)([\w-]{11})/);
  if (m) return { service: "youtube", id: m[1], embed: `https://www.youtube-nocookie.com/embed/${m[1]}` };
  return null;
}
