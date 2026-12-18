#!/usr/bin/env node
// Usage: npm run new -- "Entry title" --duration 4:21 [--url <spotify/youtube link>] [--track "Song"] [--artist "Artist"] [--moods wistful,curious]
import fs from "node:fs";
import { parseDuration, wordBudget, budgetRange, formatDuration } from "./lib.mjs";

const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : undefined; };
const title = args.find((a, i) => !a.startsWith("--") && !(i > 0 && args[i - 1].startsWith("--")));
if (!title) { console.error('Give a title: npm run new -- "My title" --duration 4:21'); process.exit(1); }

const duration = opt("duration") || "4:00";
const seconds = parseDuration(duration);
if (Number.isNaN(seconds)) { console.error(`Duration should look like 4:21 (got ${duration})`); process.exit(1); }
const budget = wordBudget(seconds), { min, max } = budgetRange(budget);
const slug = title.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "-").slice(0, 60);
const file = `src/entries/${slug}.md`;
if (fs.existsSync(file)) { console.error(`${file} already exists`); process.exit(1); }

const tpl = fs.readFileSync("templates/entry-template.md", "utf8")
  .replace(/^title: .*$/m, `title: "${title.replace(/"/g, '\\"')}"`)
  .replace(/^date: .*$/m, `date: ${new Date().toISOString().slice(0, 10)}`)
  .replace(/^draft: .*$/m, "draft: true")
  .replace(/^  duration: .*$/m, `  duration: "${formatDuration(seconds)}"`)
  .replace(/^  url: .*$/m, `  url: ${opt("url") || "https://open.spotify.com/track/REPLACE_ME"}`)
  .replace(/^  title: .*$/m, `  title: "${opt("track") || "Song title"}"`)
  .replace(/^  artist: .*$/m, `  artist: "${opt("artist") || "Artist"}"`)
  .replace(/^moods: .*$/m, `moods: [${(opt("moods") || "curious").split(",").map((s) => s.trim()).join(", ")}]`);
fs.writeFileSync(file, tpl);
console.log(`Created ${file}\nWord budget: ${budget} words (aim for ${min}–${max}) for a ${formatDuration(seconds)} track.\nRemove "draft: true" when it's ready, then run: npm run check`);
