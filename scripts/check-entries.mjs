#!/usr/bin/env node
// Checks every entry (or the files passed in) for valid front matter, mood tags, and word budget.
import fs from "node:fs";
import path from "node:path";
import { load as yamlLoad } from "js-yaml";
import { site, moods, parseDuration, formatDuration, wordBudget, countWords, budgetRange, trackEmbed } from "./lib.mjs";

const dir = "src/entries";
const files = (process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(dir).map((f) => path.join(dir, f)))
  .filter((f) => f.endsWith(".md"));

let failed = 0;
for (const file of files) {
  const raw = fs.readFileSync(file, "utf8");
  const errors = [], notes = [];
  const fm = raw.match(/^---\n([\s\S]*?)\n---/);
  let data = {};
  try { data = fm ? yamlLoad(fm[1]) || {} : {}; } catch (e) { errors.push(`front matter is not valid YAML: ${e.message.split("\n")[0]}`); }
  if (!fm) errors.push("missing front matter (the block between --- lines at the top)");

  for (const key of ["title", "author", "date", "moods", "track"]) if (data[key] == null || data[key] === "") errors.push(`missing "${key}"`);
  const t = data.track || {};
  for (const key of ["title", "artist", "url", "duration"]) if (!t[key]) errors.push(`missing "track.${key}"`);
  if (t.url && !trackEmbed(t.url)) errors.push(`track.url must be a Spotify, Apple Music or YouTube link (got ${t.url})`);
  for (const [key, service] of [["spotify", "spotify"], ["apple", "apple"], ["youtube", "youtube"]])
    if (t[key] && trackEmbed(t[key])?.service !== service) errors.push(`track.${key} doesn't look like a ${service} link (got ${t[key]})`);

  const ms = Array.isArray(data.moods) ? data.moods : [];
  if (data.moods && !Array.isArray(data.moods)) errors.push("moods must be a list, like [wistful, curious]");
  if (ms.length < 1 || ms.length > 3) errors.push(`pick 1 to 3 moods (found ${ms.length})`);
  for (const m of ms) if (!moods[m]) errors.push(`unknown mood "${m}". Choose from: ${Object.keys(moods).join(", ")}`);

  const seconds = parseDuration(t.duration);
  for (const [k, v] of Object.entries(t.finish && typeof t.finish === "object" ? t.finish : t.finish ? { finish: t.finish } : {}))
    if (Number.isNaN(parseDuration(String(v))) && !(Number(v) > 0)) errors.push(`track.finish ${k === "finish" ? "" : `(${k}) `}should look like "3:00" (got ${v})`);
  if (t.duration && Number.isNaN(seconds)) errors.push(`track.duration should look like "4:21" (got ${t.duration})`);
  else if (seconds) {
    const budget = wordBudget(seconds), { min, max } = budgetRange(budget), words = countWords(raw);
    const line = `${words} words for a ${formatDuration(seconds)} track (budget ${budget}, allowed ${min}–${max} at ${site.wordsPerMinute} wpm)`;
    if (data.draft) notes.push(`draft: ${line}`);
    else if (words < min) errors.push(`too short: ${line}. Add about ${min - words} words.`);
    else if (words > max) errors.push(`too long: ${line}. Cut about ${words - max} words.`);
    else notes.push(line);
  }

  if (data.image && !/^\/?images\//.test(data.image) && !/^https:\/\//.test(data.image)) errors.push("image should live in src/images/ and be referenced as /images/your-file.jpg");
  if (data.image && !data.imageAlt) errors.push("add imageAlt describing the image for screen readers");

  if (errors.length) { failed++; console.log(`✗ ${file}`); errors.forEach((e) => console.log(`   - ${e}`)); }
  else console.log(`✓ ${file}  ${notes.join("; ")}`);
}
console.log(failed ? `\n${failed} of ${files.length} entr${files.length === 1 ? "y" : "ies"} need changes.` : `\n${files.length === 1 ? "The entry looks" : `All ${files.length} entries look`} good.`);
process.exit(failed ? 1 : 0);
