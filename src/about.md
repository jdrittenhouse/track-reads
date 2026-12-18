---
layout: base.njk
title: About
permalink: /about/
bodyClass: prose-page
---
<div class="prose">

# One song, one story

Track Reads is a small experiment in pairing. Every read on this site is a history, a story, a short lecture or a memory, written to last exactly as long as the song it's paired with. Press play, start reading, and the last line lands as the last note fades.

## How the timing works

We assume a relaxed reading pace of **{{ site.wordsPerMinute }} words a minute**. A track's length sets its **word budget**: a 4:00 song gets about {{ (4 * site.wordsPerMinute) }} words, a 6:30 song about {{ (6.5 * site.wordsPerMinute) | round }}. Writers aim to land within 10% of that budget, and every read shows its count.

## Build a reading list

Every read has one to three **mood tags**. Pick the moods that fit your day, tell us how much time you have, and the site stacks reads (and their songs) into a list for you.

## Who writes them

Anyone. Each read credits its writer by name, and the whole site is open source. See [how to contribute](../contribute/).

{% if site.donateUrl %}## Keep it running

Hosting is cheap, but reviewing and editing take time. If you enjoy the site, [you can chip in]({{ site.donateUrl }}).{% endif %}

</div>
