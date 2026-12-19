#!/usr/bin/env node
// Start a new read. Looks up the song's length and link for you.
//
//   npm run new -- "Entry title" --track "Horses" --artist "Jesse Welles" --moods defiant,curious
//
// Optional: --duration 4:21 and --url <spotify/youtube link> skip the lookup.
//           --author "Name" sets the credit (defaults to site.defaultAuthor).
//           --slug my-file-name sets the file name / page address.
import fs from "node:fs";
import { parseDuration, wordBudget, budgetRange, formatDuration, site } from "./lib.mjs";
import { lookup } from "./lookup.mjs";

const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : undefined; };
const title = args.find((a, i) => !a.startsWith("--") && !(i > 0 && args[i - 1].startsWith("--")));
if (!title) { console.error('Give a title: npm run new -- "My title" --track "Song" --artist "Artist"'); process.exit(1); }

let track = opt("track") || "Song title", artist = opt("artist") || "Artist";
let duration = opt("duration"), url = opt("url"), found = null;
if (opt("track")) {
  process.stdout.write(`Looking up "${track}" by ${artist}… `);
  found = await lookup(track, artist);
  console.log(found.seconds ? `found ${found.duration}.` : "no match.");
  if (found.seconds) { track = found.song; artist = found.artist; }
  duration ||= found.duration;
  // The embedded player: an exact Spotify track if we have one, otherwise YouTube (full song, no sign-in).
  url ||= (!found.spotifyIsSearch && found.spotifyUrl) || found.youtubeUrl || found.spotifyUrl;
}
duration ||= "4:00";
const seconds = parseDuration(duration);
if (Number.isNaN(seconds)) { console.error(`Duration should look like 4:21 (got ${duration})`); process.exit(1); }
const budget = wordBudget(seconds), { min, max } = budgetRange(budget);
const slug = (opt("slug") || title).toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "-").slice(0, 60);
const file = `src/entries/${slug}.md`;
if (fs.existsSync(file)) { console.error(`${file} already exists`); process.exit(1); }

const q = (s) => `"${String(s).replace(/"/g, '\\"')}"`;
const tpl = fs.readFileSync("templates/entry-template.md", "utf8")
  .replace(/^# .*\n/gm, "")
  .replace(/^title: .*$/m, `title: ${q(title)}`)
  .replace(/^author: .*$/m, `author: ${q(opt("author") || site.defaultAuthor || "Your name")}`)
  .replace(/^date: .*$/m, `date: ${new Date().toISOString().slice(0, 10)}`)
  .replace(/^draft: .*$/m, "draft: true")
  .replace(/^  duration: .*$/m, `  duration: "${formatDuration(seconds)}"`)
  .replace(/^  finish:.*$/m, `  finish: "${formatDuration(Math.max(10, seconds - 4))}"   # when the read-along finishes; move it earlier if the song fades out sooner`)
  .replace(/^  url: .*$/m, `  url: ${url || "https://open.spotify.com/track/REPLACE_ME"}`)
  .replace(/^  spotify:.*$/m, `  spotify: ${found?.spotifyUrl || ""}`)
  .replace(/^  apple:.*$/m, `  apple: ${found?.appleUrl || ""}`)
  .replace(/^  youtube:.*$/m, `  youtube: ${found?.youtubeUrl || ""}`)
  .replace(/^  title: .*$/m, `  title: ${q(track)}`)
  .replace(/^  artist: .*$/m, `  artist: ${q(artist)}`)
  .replace(/^moods: .*$/m, `moods: [${(opt("moods") || "curious").split(",").map((s) => s.trim()).join(", ")}]`)
  .replace(/a 4:21 track gives you about 1,000 words/, `this ${formatDuration(seconds)} track gives you ${budget} words (${min}–${max} passes)`);
fs.writeFileSync(file, tpl);
console.log(`\nCreated ${file}`);
console.log(`♪ ${track} · ${artist}  ${formatDuration(seconds)}`);
console.log(`Word budget: ${budget} words (aim for ${min}–${max}) at ${site.wordsPerMinute} wpm`);
console.log(`Read-along finishes at ${formatDuration(Math.max(10, seconds - 4))} (4 seconds before the end). Listen to the ending and change track.finish if the music stops sooner.`);
if (url) console.log(`Player: ${url}`);
for (const [k, v] of [["Spotify", found?.spotifyUrl], ["Apple Music", found?.appleUrl], ["YouTube", found?.youtubeUrl]]) if (v) console.log(`${k}: ${v}`);
if (found?.lyricsUrl) console.log(`Lyrics to read while you write (never paste them in): ${found.lyricsUrl}`);
console.log(`\nIt's a draft: it shows in "npm start" but won't publish until you delete "draft: true".`);
