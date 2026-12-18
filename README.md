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

A track's length sets its **word budget** at 230 words a minute (`src/_data/site.json`). A 4:21 track gets 1,001 words, and a read passes the check if it lands within 10% of that. The budget, count and track embed are computed for every entry at build time, and each page has a "Start the clock" button that shows readers whether they're ahead of or behind the song.

## Run it locally

```bash
npm install
npm start            # live preview at http://localhost:8080
npm run new -- "My title" --duration 4:21 --url https://open.spotify.com/track/... --moods wistful,curious
npm run check        # word budget, mood tags and front matter for every entry
npm run build        # writes the site to _site/
```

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
