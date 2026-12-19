// Track Reads: read-along. Lights up each word in time with the track.
//
// Timing: every word gets a weight. Commas, periods and paragraph ends add a pause,
// dialogue runs a little faster, longer words take a little longer. The weights are
// then stretched so the last word lands a few seconds before the music ends (songs
// usually trail off in a fade or a ringing chord). A read can set that moment itself
// with track.finish, per player if their versions differ.
//
// Clock: the Spotify and YouTube players report where the song is, so the words
// follow the actual music (pause, scrub, it follows). Apple Music's player can't
// share its position, so "Start the clock" runs a timer instead.
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const fmt = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;
  const entry = $(".entry[data-seconds]");
  if (!entry) return;

  const TOTAL = Number(entry.dataset.seconds);
  // When the last word should land. Default: a few seconds before the player's own
  // length (YouTube uploads often run longer or shorter than the album version).
  const LEAD = 4;
  const toSec = (v) => (typeof v === "number" ? v : /^\d+:\d{1,2}$/.test(String(v)) ? String(v).split(":").reduce((m, x) => m * 60 + Number(x), 0) : Number(v));
  let finishCfg = null;
  try { finishCfg = JSON.parse(entry.dataset.finish || "null"); } catch {}
  const playerLength = {}; // seconds, as each player reports it
  function endFor(src) {
    const pick = finishCfg && typeof finishCfg === "object" ? (finishCfg[src] ?? finishCfg.default) : finishCfg;
    const set = pick != null && pick !== "" ? toSec(pick) : NaN;
    if (set > 0) return set;
    return Math.max(10, (playerLength[src] || TOTAL) - LEAD);
  }
  let END = endFor("clock");
  const body = $(".entry-body", entry);
  const songBar = $("[data-song-bar]"), readBar = $("[data-read-bar]");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- 1. wrap words and give each a start time ---------- */
  const PAUSE = { comma: 0.7, stop: 1.3, ellipsis: 1.8, dash: 0.6, paragraph: 1.6 };
  const DIALOGUE = 0.85;
  const words = [];
  let inQuote = false;

  for (const block of $$("p, li, blockquote, h2, h3", body)) {
    const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    const firstInBlock = words.length;
    for (const node of nodes) {
      const parts = node.textContent.split(/(\s+)/);
      if (parts.every((p) => !p.trim())) continue;
      const frag = document.createDocumentFragment();
      for (const part of parts) {
        if (!part.trim()) { frag.append(part); continue; }
        const span = document.createElement("span");
        span.className = "w";
        span.textContent = part;
        // Quote state: a word that opens a quote is dialogue; one that closes it still is.
        const opens = /^[("“'‘*_]*["“]/.test(part);
        const quotes = (part.match(/["“”]/g) || []).length;
        const dialogue = inQuote || opens;
        if (quotes % 2 === 1) inQuote = !inQuote;
        else if (/”/.test(part) && !/“/.test(part)) inQuote = false;
        const letters = part.replace(/[^\p{L}\p{N}]/gu, "").length;
        let w = 1 + Math.max(0, letters - 6) * 0.05;
        if (dialogue) w *= DIALOGUE;
        const tail = part.replace(/["”’'*_)\]]+$/, "");
        if (/(\.\.\.|…)$/.test(tail)) w += PAUSE.ellipsis;
        else if (/[.!?]$/.test(tail)) w += PAUSE.stop;
        else if (/[,;:]$/.test(tail)) w += PAUSE.comma;
        else if (/[—–-]$/.test(tail)) w += PAUSE.dash;
        words.push({ el: span, w });
        frag.append(span);
      }
      node.replaceWith(frag);
    }
    if (words.length > firstInBlock) words[words.length - 1].w += PAUSE.paragraph;
  }
  if (!words.length) return;
  // Each word's start, as a fraction of the read; times come from END.
  const weightTotal = words.reduce((a, x) => a + x.w, 0);
  let acc = 0;
  for (const x of words) { x.f = acc / weightTotal; acc += x.w; }
  // The last word has its full beat before END, so it lands with time to spare.

  /* ---------- 2. paint the current word ---------- */
  let shown = -1, following = false, userScrolledAt = 0;
  const findWord = (t) => { // last word whose start time is <= t
    const f = t / END;
    let lo = 0, hi = words.length - 1;
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (words[mid].f <= f) lo = mid; else hi = mid - 1; }
    return lo;
  };
  function paint(t) {
    const i = t <= 0 ? -1 : findWord(Math.min(t, END));
    if (i === shown) return;
    if (i > shown) for (let k = Math.max(shown, 0); k <= i; k++) words[k].el.classList.add("is-read");
    else for (let k = i + 1; k <= shown; k++) words[k].el.classList.remove("is-read");
    if (shown >= 0) words[shown].el.classList.remove("is-now");
    if (i >= 0) words[i].el.classList.add("is-now");
    shown = i;
    if (i >= 0 && Date.now() - userScrolledAt > 4000) keepInView(words[i].el);
  }
  function keepInView(el) {
    const r = el.getBoundingClientRect(), vh = window.innerHeight;
    if (r.top < vh * 0.25 || r.bottom > vh * 0.7) {
      window.scrollTo({ top: window.scrollY + r.top - vh * 0.4, behavior: reduceMotion ? "auto" : "smooth" });
    }
  }
  // A reader who scrolls on their own gets left alone for a few seconds.
  for (const ev of ["wheel", "touchmove", "keydown"]) addEventListener(ev, () => (userScrolledAt = Date.now()), { passive: true });

  /* ---------- 3. one clock, fed by a player or by the timer ---------- */
  const pill = document.createElement("div");
  pill.className = "pace-pill"; pill.hidden = true; pill.setAttribute("aria-live", "off");
  pill.innerHTML = `<span data-pill-text></span><button type="button" data-pill-stop>Stop</button>`;
  document.body.append(pill);
  const note = $("[data-pace]");
  const say = (msg) => { if (note) { note.hidden = !msg; note.textContent = msg || ""; } };

  let source = null; // "spotify" | "youtube" | "clock"
  let stopped = false; // reader pressed Stop: ignore the player until it plays again
  function setTime(t, playing, from) {
    if (stopped && !playing) return;
    if (playing) { stopped = false; source = from; if (from !== "clock") stopClock(); }
    if (from !== source && source) return;
    END = endFor(from || "clock");
    following = playing || t > 0;
    entry.classList.toggle("is-following", following);
    pill.hidden = !following;
    $("[data-pill-text]", pill).textContent =
      `♪ ${fmt(Math.min(t, TOTAL))} / ${fmt(TOTAL)}${from === "clock" ? " · clock" : from ? ` · following ${from === "spotify" ? "Spotify" : "YouTube"}` : ""}`;
    songBar.style.width = `${Math.min(1, t / TOTAL) * 100}%`;
    paint(t);
  }
  // The player is busy (an ad, buffering) but the song hasn't started moving yet.
  function waiting(from, t) {
    stopped = false; stopClock(); source = from;
    entry.classList.add("is-following");
    pill.hidden = false;
    $("[data-pill-text]", pill).textContent = t > 0.2 ? `♪ ${fmt(t)} · waiting for the song…` : "♪ Waiting for the song to start…";
    paint(t);
  }
  function reset() {
    stopClock(); source = null; following = false; paint(0);
    entry.classList.remove("is-following"); pill.hidden = true; songBar.style.width = "0";
  }
  $("[data-pill-stop]", pill).addEventListener("click", () => { stopped = true; pausePlayer(); reset(); });

  let clockStart = null, clockTimer = null;
  function stopClock() { clearInterval(clockTimer); clockTimer = null; clockStart = null; }
  const startBtn = $("[data-start-reading]");
  startBtn?.addEventListener("click", () => {
    stopClock(); source = "clock"; stopped = false;
    clockStart = Date.now();
    clockTimer = setInterval(() => {
      const t = (Date.now() - clockStart) / 1000;
      setTime(t, true, "clock");
      if (t >= TOTAL) stopClock();
    }, 100);
    startBtn.textContent = "↺ Restart the clock";
    userScrolledAt = 0;
  });

  // Reading progress bar (how far down the page you are).
  addEventListener("scroll", () => {
    const r = body.getBoundingClientRect();
    const f = (innerHeight * 0.4 - r.top) / Math.max(r.height - innerHeight * 0.6, 1);
    readBar.style.width = `${Math.min(1, Math.max(0, f)) * 100}%`;
  }, { passive: true });

  /* ---------- 4. players ---------- */
  const PKEY = "track-reads:player";
  const box = $("[data-embed-box]");
  let pausePlayer = () => {};
  let teardown = () => {};

  function loadScript(src) {
    return new Promise((res, rej) => {
      if ($(`script[src="${src}"]`)) return res();
      const s = document.createElement("script"); s.src = src; s.async = true;
      s.onload = res; s.onerror = rej; document.head.append(s);
    });
  }
  let spotifyApi;
  const spotifyReady = () => spotifyApi || (spotifyApi = new Promise((res) => {
    window.onSpotifyIframeApiReady = res;
    loadScript("https://open.spotify.com/embed/iframe-api/v1");
  }));
  let ytApi;
  const youtubeReady = () => ytApi || (ytApi = new Promise((res) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { prev?.(); res(window.YT); };
    loadScript("https://www.youtube.com/iframe_api");
  }));

  async function mount(service, embedUrl, linkUrl) {
    teardown(); teardown = () => {}; pausePlayer = () => {};
    // One stable slot inside the box; each player is built fresh inside it.
    let slot = $(".embed-slot", box);
    if (!slot) {
      slot = document.createElement("div");
      slot.className = "embed-slot";
      box.prepend(slot);
    }
    $$(":scope > iframe", box).forEach((f) => f.remove());
    slot.replaceChildren();
    const holder = document.createElement("div");
    slot.append(holder);
    box.className = `embed embed--${service}`;
    say("");

    if (service === "spotify") {
      const id = (linkUrl.match(/track\/([A-Za-z0-9]+)/) || [])[1];
      try {
        const api = await spotifyReady();
        api.createController(holder, { uri: `spotify:track:${id}`, width: "100%", height: 152 }, (ctl) => {
          let warned = false;
          ctl.addListener("playback_update", (e) => {
            const { position, duration, isPaused } = e.data;
            if (duration >= 60000) playerLength.spotify = duration / 1000; // not the 30s preview
            if (!warned && duration && duration < 60000 && TOTAL > 60) {
              warned = true;
              say("Spotify is playing a 30-second preview. Sign in to Spotify in this browser for the full song, or switch to YouTube.");
            }
            setTime(position / 1000, !isPaused, "spotify");
          });
          pausePlayer = () => ctl.pause();
          teardown = () => { try { ctl.destroy(); } catch {} };
        });
      } catch { fallbackFrame(holder, embedUrl); }
      return;
    }

    const frame = fallbackFrame(holder, service === "youtube" ? withJsApi(embedUrl) : embedUrl);
    if (service === "youtube") {
      try {
        const YT = await youtubeReady();
        let poll = null;
        const player = new YT.Player(frame, {
          events: {
            // Ads: while an ad runs, the song's own clock (getCurrentTime) doesn't move.
            // So the words only advance when the song's time actually moves forward,
            // and until then the reader sees "waiting for the song".
            onStateChange: (e) => {
              clearInterval(poll);
              const active = e.data === YT.PlayerState.PLAYING || e.data === YT.PlayerState.BUFFERING;
              let lastT = -1, lastMove = 0;
              const tick = () => {
                const t = player.getCurrentTime() || 0;
                const len = player.getDuration?.();
                if (len > 60) playerLength.youtube = len;
                const now = Date.now();
                if (t !== lastT) { lastT = t; lastMove = now; }
                const songMoving = e.data === YT.PlayerState.PLAYING && t > 0.2 && now - lastMove < 700;
                if (active && !songMoving) waiting("youtube", t);
                else setTime(t, songMoving, "youtube");
              };
              tick();
              if (active) poll = setInterval(tick, 150);
            },
          },
        });
        pausePlayer = () => player.pauseVideo?.();
        teardown = () => clearInterval(poll);
      } catch { /* the video still plays; use the clock */ }
    } else if (service === "apple") {
      say("Apple Music's player can't share where the song is. Press play there, then Start the clock.");
    }
  }
  function withJsApi(url) {
    const u = new URL(url);
    u.searchParams.set("enablejsapi", "1");
    u.searchParams.set("origin", location.origin);
    return u.toString();
  }
  function fallbackFrame(holder, src) {
    const f = document.createElement("iframe");
    f.src = src; f.title = "Track player"; f.loading = "lazy";
    f.allow = "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture";
    f.allowFullscreen = true;
    holder.replaceWith(f);
    return f;
  }

  function usePlayer(service, remember) {
    const link = $(`[data-listen="${service}"]`);
    if (!link) return;
    if (remember) localStorage.setItem(PKEY, service);
    $$("[data-listen]").forEach((a) => a.classList.toggle("is-preferred", a.dataset.listen === service));
    $$("[data-player]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.player === service));
    if (box && link.dataset.embed) { reset(); mount(service, link.dataset.embed, link.href); }
  }
  $$("[data-player]").forEach((b) => b.addEventListener("click", () => usePlayer(b.dataset.player, true)));
  $$("[data-listen]").forEach((a) => a.addEventListener("click", () => localStorage.setItem(PKEY, a.dataset.listen)));

  if (box) {
    const fav = localStorage.getItem(PKEY);
    const first = $("[data-player][aria-pressed='true']")?.dataset.player || box.className.match(/embed--(\w+)/)?.[1];
    usePlayer($(`[data-listen="${fav}"][data-embed]`) ? fav : first, false);
  }
})();
