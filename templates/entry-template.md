---
# Copy this file into src/entries/ and rename it, e.g. src/entries/the-night-the-lights-went-out.md
# The file name becomes the page address: /reads/the-night-the-lights-went-out/
title: "Your title here"
description: "One sentence that makes someone want to press play."
author: "Your name as you'd like it credited"
authorUrl: ""            # optional: your site or profile
authorLocation: ""       # optional: e.g. "Lisbon, Portugal"
date: 2026-12-18
draft: false             # set true to hide it from the site while you work
moods: [wistful, curious]   # 1 to 3 from src/_data/moodTags.json
track:
  title: "Song title"
  artist: "Artist"
  url: https://open.spotify.com/track/REPLACE_ME   # the player shown on the page: Spotify track, Apple Music or YouTube link
  spotify:               # listen links: fill in any you have (npm run new does this for you)
  apple:
  youtube:
  duration: "4:21"       # the track's length; this sets your word budget
  finish:                # optional: when the read-along should finish, like "4:15". Blank = 4 seconds before the song ends.
image: ""                # optional: /images/your-image.jpg (put the file in src/images/)
imageAlt: ""             # required if you add an image: describe it
---

Start here. Your read should take about as long as the song: at 230 words a minute,
a 4:21 track gives you about 1,000 words. Run `npm run check` to see your count.

Write in your own words and never paste song lyrics. Markdown works: *italics*, **bold**,
> quotes, and `---` for a section break (it shows as ♪ ♪ ♪).
