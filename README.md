# Track Reads

**Stories that last exactly one song.**

Every read on Track Reads is a short history, story, lecture or memory written to take as long to read as its paired track takes to play. Press play, start reading, and the last line lands as the last note fades. Mood tags let readers stack reads into a reading list that fits their day.

## The mission

We want a global, open library of song-length writing, credited to the people who write it. Anyone can contribute. Every piece is read by an editor before it goes live, and music is only ever linked (Spotify, Apple Music and YouTube), never hosted. Readers pick their favorite service and the site remembers it.

## Support the project

Hosting is cheap, but editing, moderation and translation take real time. If you'd like to help cover those costs:

**➜ Donate:** _coming soon (GitHub Sponsors / Ko-fi)_

## Write a read

- **No Git?** Use the [Submit a read](../../issues/new?template=submit-a-read.yml) form.
- **With Git?** See [CONTRIBUTING.md](CONTRIBUTING.md).

## How the timing works

A track's length sets its **word budget** at 230 words a minute (`src/_data/site.json`). A 4:21 track gets 1,001 words, and a read passes the check if it lands within 10% of that. The budget, count and track embed are computed for every entry at build time, and each page lights up the words in time with the song (read-along). The Spotify and YouTube players report where the song is, so the highlighting follows the actual music. Pauses come at commas, periods and paragraph ends, dialogue runs a little faster, and the whole read is stretched to end with the track. YouTube is the default player because it plays the full song for everyone (Spotify embeds play a 30-second preview unless the browser is signed in to Spotify). While a YouTube ad or buffering is playing, the highlighting waits for the song itself to start. The read finishes 4 seconds before the song ends, or at `track.finish` if a read sets it (for example `finish: "3:00"`, or per player: `finish: { youtube: "3:02", spotify: "3:00" }`). With Apple Music, "Start the clock" runs a timer instead.

## Run it locally

```bash
npm install
npm start            # live preview at http://localhost:8080
npm run lookup -- "Horses" "Jesse Welles"     # length, word budget, Spotify/Apple Music/YouTube links, lyrics link
npm run new -- "My title" --track "Horses" --artist "Jesse Welles" --moods defiant,curious
npm run check        # word budget, mood tags and front matter for every entry
npm run build        # writes the site to _site/
```

## Song lookup

`npm run lookup` runs on your own machine. It finds a track's official length and Apple Music link (Apple's free iTunes Search API, no account), a YouTube link, a Spotify link and a link to its lyrics on Genius, then works out the word budget. `npm run new` does the same lookup and starts an empty draft entry with it all filled in.

Without a Spotify key the Spotify link is a search link that opens the song in one tap. For exact Spotify track links and the Spotify player, create a free app at [developer.spotify.com](https://developer.spotify.com/dashboard) and set `SPOTIFY_CLIENT_ID` and `SPOTIFY_CLIENT_SECRET` in your shell.

Lyrics are only ever linked for the writer's reference. They're never downloaded or stored, and they never go in a read.

## Layout

| Path | What's there |
| --- | --- |
| `src/entries/` | One Markdown file per read |
| `src/images/` | Images for reads. Local image tools can write straight into this folder; reference files as `/images/name.jpg` |
| `src/_data/moodTags.json` | The allowed moods, their blurbs and colors |
| `src/_data/site.json` | Site name, reading speed, donate link |
| `templates/entry-template.md` | The template contributors copy |
| `scripts/check-entries.mjs` | The checker the pull request workflow runs |
| `.github/workflows/` | Deploy to GitHub Pages on `main`; check entries on pull requests |

## Licenses

- Code: MIT (see `LICENSE`).
- Writing in `src/entries/`: © each author, licensed to the site under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Music belongs to its artists and labels. We only link to it.
