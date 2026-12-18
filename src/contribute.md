---
layout: base.njk
title: Write a read
permalink: /contribute/
bodyClass: prose-page
---
<div class="prose">

# Write a read

Pick a song you love. Write something that takes exactly as long to read as the song takes to play. That's the whole brief.

## Find your word budget

<div class="calc" data-calc>
  <label>Track length <input type="text" inputmode="numeric" placeholder="4:21" data-calc-input aria-describedby="calc-out"></label>
  <p id="calc-out" class="calc-out" data-calc-out>Type a length like 3:45 to see your budget.</p>
</div>

## Two ways to submit

1. **No Git needed:** fill in the [story submission form]({{ site.repoUrl }}/issues/new?template=submit-a-read.yml). An editor turns it into a page and credits you.
2. **With Git:** fork the [repository]({{ site.repoUrl }}), copy `templates/entry-template.md` into `src/entries/`, and open a pull request. An automatic check counts your words against the budget and checks your mood tags. The [contributing guide]({{ site.repoUrl }}/blob/main/CONTRIBUTING.md) walks through it.

## The ground rules

- Your own original writing. Quote sparingly and **never paste song lyrics**.
- Link the song on Spotify, Apple Music or YouTube. We add the others and never host audio.
- Pick one to three moods from the list.
- You keep your copyright and license the piece to the site under CC BY 4.0, so it's shared with your name on it.
- Every submission is read by an editor before it goes live.

</div>
