export default {
  layout: "entry.njk",
  eleventyComputed: {
    // Drafts build locally with `npm start` but never ship.
    permalink: (data) => (data.draft && process.env.ELEVENTY_RUN_MODE === "build" ? false : `/reads/${data.page.fileSlug}/`),
    accent: (data) => data.moodTags?.[data.moods?.[0]]?.color,
  },
};
