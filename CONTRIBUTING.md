# Contributing a read

Thanks for wanting to write for Track Reads! Here's everything you need.

## The brief

1. **Pick a song.** Anything on Spotify, Apple Music or YouTube.
2. **Write something that lasts as long as it plays.** A story, a slice of history, a mini lecture, a memory. At 230 words a minute, a track's minutes × 230 is your word budget. Land within 10% of it.
3. **Tag it with 1 to 3 moods** from [`src/_data/moodTags.json`](src/_data/moodTags.json).

## Submit without Git

Open the [Submit a read](../../issues/new?template=submit-a-read.yml) form, paste your piece and the song link, and an editor will turn it into a page with your name on it.

## Submit with Git

1. Fork this repo and clone your fork.
2. `npm install`
3. Create your entry, either by copying `templates/entry-template.md` into `src/entries/your-title.md`, or with the helper:
   ```bash
   npm run new -- "Your title" --duration 4:21 --url https://open.spotify.com/track/... --track "Song" --artist "Artist" --moods tender,nostalgic
   ```
4. Write. Preview with `npm start` at http://localhost:8080.
5. Run `npm run check`. It tells you your word count against the budget and flags any problems.
6. Remove `draft: true`, commit, push, and open a pull request. The same check runs automatically.

### Images

Optional. Put the file in `src/images/` (JPG, PNG or WebP, ideally 1600px wide or less), set `image: /images/your-file.jpg`, and describe it in `imageAlt`. Only use images you made or have the rights to share.

## Ground rules

- **Original writing only.** Short quotes with credit are fine. **Never include song lyrics.**
- **Be kind.** No hate, harassment, explicit sexual content, or content that targets real private people.
- **Credit is yours.** You keep copyright and license your piece to the site under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), so anyone sharing it must credit you.
- **Editors have the last word.** Every submission is reviewed before it goes live, and we may suggest edits or decline a piece.

## Proposing a new mood

Open an issue explaining the mood and a few songs that fit it. New moods are added to `src/_data/moodTags.json`.
