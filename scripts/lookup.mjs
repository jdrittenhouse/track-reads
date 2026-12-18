#!/usr/bin/env node
// Look up a song's length and links, and work out its word budget.
//
//   npm run lookup -- "Horses" "Jesse Welles"
//   npm run lookup -- "Horses" "Jesse Welles" --json
//
// Sources (all free, run from your Mac):
//   - Apple's iTunes Search API for the official track length (no key needed)
//   - YouTube search for a video link (no key needed)
//   - Apple Music link from the same iTunes lookup
//   - Spotify Web API for an exact Spotify track link, if SPOTIFY_CLIENT_ID and
//     SPOTIFY_CLIENT_SECRET are set (free app at developer.spotify.com).
//     Without them you get a Spotify search link for the song instead.
// Lyrics are linked, never downloaded or stored: they're copyrighted and the
// site's rule is no lyrics in reads.
import { wordBudget, budgetRange, formatDuration, site, spotifySearchUrl } from "./lib.mjs";

const UA = { "User-Agent": "Mozilla/5.0 (Macintosh) track-reads-lookup", "Accept-Language": "en" };
const norm = (s = "") => s.toLowerCase().normalize("NFKD").replace(/[^\w\s]/g, "").replace(/\s+/g, " ").trim();

async function itunes(song, artist) {
  const url = `https://itunes.apple.com/search?entity=song&limit=15&term=${encodeURIComponent(`${artist} ${song}`)}`;
  const { results = [] } = await (await fetch(url, { headers: UA })).json();
  const scored = results.map((r) => {
    let score = 0;
    if (norm(r.trackName) === norm(song)) score += 3;
    else if (norm(r.trackName).includes(norm(song))) score += 1;
    if (norm(r.artistName) === norm(artist)) score += 3;
    else if (norm(r.artistName).includes(norm(artist)) || norm(artist).includes(norm(r.artistName))) score += 2;
    if (/live|remix|demo|acoustic|version/i.test(r.trackName) && !/live|remix|demo|acoustic|version/i.test(song)) score -= 2;
    return { score, title: r.trackName, artist: r.artistName, album: r.collectionName, seconds: Math.round(r.trackTimeMillis / 1000), appleUrl: r.trackViewUrl };
  });
  return scored.filter((r) => r.seconds).sort((a, b) => b.score - a.score);
}

async function youtube(song, artist) {
  const q = encodeURIComponent(`${artist} ${song}`);
  for (let attempt = 0; attempt < 3; attempt++) {
    const html = await (await fetch(`https://www.youtube.com/results?search_query=${q}&hl=en`, { headers: UA })).text();
    const m = html.match(/var ytInitialData = (\{.*?\});<\/script>/s);
    if (!m) { await new Promise((r) => setTimeout(r, 800)); continue; }
    const found = [];
    const walk = (o) => {
      if (Array.isArray(o)) return o.forEach(walk);
      if (o && typeof o === "object") {
        if (o.videoRenderer) {
          const v = o.videoRenderer;
          found.push({ id: v.videoId, title: v.title?.runs?.[0]?.text || "", length: v.lengthText?.simpleText, channel: v.ownerText?.runs?.[0]?.text || "" });
        }
        Object.values(o).forEach(walk);
      }
    };
    walk(JSON.parse(m[1]));
    // Prefer the artist's own upload or an official art track, and skip live recordings.
    const rank = (v) => (norm(v.channel).includes(norm(artist)) ? 3 : 0) + (/official|art track|audio/i.test(v.title) ? 2 : 0) - (/live|cover|reaction|lyrics/i.test(v.title) ? 2 : 0);
    return found.filter((v) => v.length).sort((a, b) => rank(b) - rank(a)).map((v) => ({ ...v, url: `https://www.youtube.com/watch?v=${v.id}` }));
  }
  return [];
}

async function spotify(song, artist) {
  const { SPOTIFY_CLIENT_ID: id, SPOTIFY_CLIENT_SECRET: secret } = process.env;
  if (!id || !secret) return null;
  const tok = await (await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: { Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString("base64")}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: "grant_type=client_credentials",
  })).json();
  const res = await (await fetch(`https://api.spotify.com/v1/search?type=track&limit=5&q=${encodeURIComponent(`track:${song} artist:${artist}`)}`, {
    headers: { Authorization: `Bearer ${tok.access_token}` },
  })).json();
  const t = res.tracks?.items?.[0];
  return t ? { url: t.external_urls.spotify, seconds: Math.round(t.duration_ms / 1000), title: t.name, artist: t.artists.map((a) => a.name).join(", ") } : null;
}

export async function lookup(song, artist) {
  const [apple, yt, sp] = await Promise.all([
    itunes(song, artist).catch(() => []),
    youtube(song, artist).catch(() => []),
    spotify(song, artist).catch(() => null),
  ]);
  const best = apple[0];
  const seconds = sp?.seconds || best?.seconds || null;
  const budget = seconds ? wordBudget(seconds) : null;
  return {
    song: best?.title || sp?.title || song,
    artist: best?.artist || sp?.artist || artist,
    album: best?.album,
    seconds,
    duration: seconds ? formatDuration(seconds) : null,
    budget,
    range: budget ? budgetRange(budget) : null,
    wpm: site.wordsPerMinute,
    spotifyUrl: sp?.url || spotifySearchUrl(best?.title || song, best?.artist || artist),
    spotifyIsSearch: !sp?.url,
    youtubeUrl: yt[0]?.url || null,
    youtubeTitle: yt[0]?.title || null,
    youtubeLength: yt[0]?.length || null,
    appleUrl: best?.appleUrl ? best.appleUrl.replace(/[?&]uo=\d+/, "").replace(/\?$/, "") : null,
    lyricsUrl: `https://genius.com/search?q=${encodeURIComponent(`${artist} ${song}`)}`,
    otherMatches: apple.slice(1, 4).map((a) => `${a.title} · ${a.artist} (${a.album}) ${formatDuration(a.seconds)}`),
  };
}

// CLI
if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2).filter((a) => !a.startsWith("--"));
  const [song, artist = ""] = args;
  if (!song) { console.error('Usage: npm run lookup -- "Song title" "Artist"'); process.exit(1); }
  const r = await lookup(song, artist);
  if (process.argv.includes("--json")) { console.log(JSON.stringify(r, null, 2)); process.exit(0); }
  if (!r.seconds) { console.log(`Couldn't find a length for "${song}" by ${artist}. Pass --duration yourself.`); process.exit(1); }
  console.log(`\n♪ ${r.song} · ${r.artist}${r.album ? `  (${r.album})` : ""}`);
  console.log(`  Length:       ${r.duration}`);
  console.log(`  Word budget:  ${r.budget} words at ${r.wpm} wpm (aim for ${r.range.min}–${r.range.max})`);
  console.log(`  Spotify:      ${r.spotifyUrl}${r.spotifyIsSearch ? "  (search link; add a Spotify key for the exact track)" : ""}`);
  if (r.youtubeUrl) console.log(`  YouTube:      ${r.youtubeUrl}  "${r.youtubeTitle}" (${r.youtubeLength})`);
  if (r.appleUrl) console.log(`  Apple Music:  ${r.appleUrl}`);
  console.log(`  Lyrics:       ${r.lyricsUrl}  (for reading only; never paste lyrics into a read)`);
  if (r.otherMatches.length) console.log(`  Other matches: \n    ${r.otherMatches.join("\n    ")}`);
  console.log("");
}
