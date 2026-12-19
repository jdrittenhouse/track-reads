import fs from "node:fs";
import { parseDuration, formatDuration, wordBudget, countWords, budgetRange, trackEmbed, trackLinks, moods } from "./scripts/lib.mjs";

export default function (eleventyConfig) {
  eleventyConfig.addPassthroughCopy({ "src/images": "images", "src/css": "css", "src/js": "js" });
  eleventyConfig.addWatchTarget("src/css/");
  eleventyConfig.addWatchTarget("src/js/");

  eleventyConfig.addFilter("duration", (s) => formatDuration(s));
  eleventyConfig.addFilter("readableDate", (d) =>
    new Date(d).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" }));
  eleventyConfig.addFilter("isoDate", (d) => new Date(d).toISOString().slice(0, 10));
  eleventyConfig.addFilter("moodsSorted", (list = []) => [...list].sort());
  eleventyConfig.addFilter("json", (v) => JSON.stringify(v));

  // Every entry gets its numbers computed from the track length and its own text.
  eleventyConfig.addGlobalData("eleventyComputed", {
    seconds: (data) => (data.track ? parseDuration(data.track.duration) : undefined),
    budget: (data) => (data.track ? wordBudget(parseDuration(data.track.duration)) : undefined),
    budgetRange: (data) => (data.track ? budgetRange(wordBudget(parseDuration(data.track.duration))) : undefined),
    // YouTube is the default player: it plays the full song for everyone. Spotify embeds
    // only play a 30-second preview unless the browser is signed in to Spotify.
    // Fallback order when a link is missing: YouTube, then Spotify, then Apple Music.
    embed: (data) => {
      if (!data.track) return undefined;
      const links = trackLinks(data.track).filter((l) => l.embed);
      return ["youtube", "spotify", "apple"].map((s) => links.find((l) => l.service === s)).find(Boolean) || null;
    },
    listen: (data) => (data.track ? trackLinks(data.track) : []),
    wordCount: (data) => (data.track && data.page?.inputPath ? countWords(fs.readFileSync(data.page.inputPath, "utf8")) : undefined),
  });

  eleventyConfig.addCollection("entries", (api) =>
    api.getFilteredByGlob("src/entries/*.md").filter((e) => !e.data.draft).sort((a, b) => b.date - a.date));

  eleventyConfig.addCollection("moodList", (api) => {
    const entries = api.getFilteredByGlob("src/entries/*.md").filter((e) => !e.data.draft);
    return Object.entries(moods).map(([slug, m]) => ({
      slug, ...m,
      entries: entries.filter((e) => (e.data.moods || []).includes(slug)).sort((a, b) => b.date - a.date),
    }));
  });

  return {
    dir: { input: "src", includes: "_includes", data: "_data", output: "_site" },
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
    pathPrefix: process.env.PATH_PREFIX || "/",
  };
}
