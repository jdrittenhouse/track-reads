// Track Reads: reading list, mood mixer, and the read-along clock. No dependencies.
(() => {
  const BASE = window.TR_BASE || "/";
  const KEY = "track-reads:list";
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const fmt = (sec) => `${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, "0")}`;

  /* ---------- reading list (saved on this device) ---------- */
  const getList = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
  const setList = (list) => { localStorage.setItem(KEY, JSON.stringify([...new Set(list)])); syncList(); };
  function syncList() {
    const list = getList();
    $$("[data-list-count]").forEach((el) => (el.textContent = list.length ? list.length : ""));
    $$("[data-list-toggle]").forEach((btn) => {
      const on = list.includes(btn.dataset.listToggle);
      btn.setAttribute("aria-pressed", on);
      btn.textContent = on ? (btn.classList.contains("list-toggle") ? "✓ Listed" : "✓ On your list") : (btn.classList.contains("list-toggle") ? "＋ List" : "＋ Reading list");
    });
  }
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-list-toggle]");
    if (!btn) return;
    const slug = btn.dataset.listToggle, list = getList();
    setList(list.includes(slug) ? list.filter((s) => s !== slug) : [...list, slug]);
  });
  syncList();

  /* ---------- home: mood mixer ---------- */
  const grid = $("[data-grid]");
  if (grid) {
    const cards = $$(".card", grid);
    const chips = $$(".chip[data-mood]");
    const status = $("[data-mixer-status]");
    const limitSel = $("[data-time-limit]");
    const picked = () => chips.filter((c) => c.getAttribute("aria-pressed") === "true").map((c) => c.dataset.mood);

    function filter() {
      const moods = picked();
      let shown = 0;
      cards.forEach((card) => {
        const cm = card.dataset.moods.split(" ");
        const show = !moods.length || moods.some((m) => cm.includes(m));
        card.hidden = !show; card.classList.remove("is-picked");
        if (show) shown++;
      });
      $("[data-empty]").hidden = shown > 0;
      status.textContent = moods.length ? `${shown} read${shown === 1 ? "" : "s"} in that mix.` : "";
    }
    chips.forEach((chip) => chip.addEventListener("click", () => {
      chip.setAttribute("aria-pressed", chip.getAttribute("aria-pressed") !== "true");
      filter();
    }));

    $("[data-build-list]").addEventListener("click", () => {
      const limit = Number(limitSel.value);
      const pool = cards.filter((c) => !c.hidden).sort(() => Math.random() - 0.5);
      const chosen = []; let total = 0;
      for (const card of pool) {
        const s = Number(card.dataset.seconds);
        if (limit && total + s > limit) continue;
        chosen.push(card); total += s;
        if (!limit && chosen.length >= 5) break;
      }
      cards.forEach((c) => c.classList.remove("is-picked"));
      if (!chosen.length) { status.textContent = "Nothing fits that much time yet. Try a longer stretch."; return; }
      chosen.forEach((c) => c.classList.add("is-picked"));
      setList(chosen.map((c) => $("[data-list-toggle]", c).dataset.listToggle));
      status.innerHTML = `${chosen.length} read${chosen.length === 1 ? "" : "s"}, ${fmt(total)} total. <a href="${BASE}reading-list/">Open your list →</a>`;
    });
  }

  /* ---------- entry: read along with the song ---------- */
  const entry = $(".entry[data-seconds]");
  if (entry) {
    const total = Number(entry.dataset.seconds);
    const body = $(".entry-body", entry);
    const songBar = $("[data-song-bar]"), readBar = $("[data-read-bar]");
    const pill = document.createElement("div");
    pill.className = "pace-pill"; pill.hidden = true; pill.setAttribute("aria-live", "polite");
    pill.innerHTML = `<span data-pill-text></span><button type="button" data-pill-stop>Stop</button>`;
    document.body.append(pill);
    let start = null, timer = null;

    const readFraction = () => {
      const r = body.getBoundingClientRect();
      const span = r.height - window.innerHeight * 0.6;
      return Math.min(1, Math.max(0, (window.innerHeight * 0.4 - r.top) / Math.max(span, 1)));
    };
    function tick() {
      const read = readFraction();
      readBar.style.width = `${read * 100}%`;
      if (start === null) return;
      const elapsed = Math.min(total, (Date.now() - start) / 1000);
      const song = elapsed / total;
      songBar.style.width = `${song * 100}%`;
      const diff = (read - song) * total; // seconds ahead (+) or behind (-)
      let msg;
      if (elapsed >= total) msg = read > 0.95 ? "Song's over. Perfect landing ✨" : "Song's over. Take your time.";
      else if (Math.abs(diff) < 12) msg = `On the beat · ${fmt(total - elapsed)} left`;
      else if (diff > 0) msg = `${fmt(diff)} ahead of the song · slow down and listen`;
      else msg = `${fmt(-diff)} behind the song`;
      $("[data-pill-text]", pill).textContent = msg;
      if (elapsed >= total) stop(false);
    }
    function stop(hide = true) {
      clearInterval(timer); timer = null;
      if (hide) { pill.hidden = true; start = null; songBar.style.width = "0"; }
    }
    $("[data-start-reading]")?.addEventListener("click", (e) => {
      start = Date.now(); pill.hidden = false;
      e.currentTarget.textContent = "↺ Restart the clock";
      clearInterval(timer); timer = setInterval(tick, 500); tick();
      body.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    $("[data-pill-stop]", pill).addEventListener("click", () => stop());
    window.addEventListener("scroll", tick, { passive: true });
    tick();
  }

  /* ---------- favourite player: remembered per device ---------- */
  const PKEY = "track-reads:player";
  const box = $("[data-embed-box]");
  function usePlayer(service, remember) {
    const link = $(`[data-listen="${service}"]`);
    if (!link) return;
    if (remember) localStorage.setItem(PKEY, service);
    $$("[data-listen]").forEach((a) => a.classList.toggle("is-preferred", a.dataset.listen === service));
    if (box && link.dataset.embed) {
      const frame = $("iframe", box);
      if (frame.src !== link.dataset.embed) frame.src = link.dataset.embed;
      box.className = `embed embed--${service}`;
      $$("[data-player]", box).forEach((b) => b.setAttribute("aria-pressed", b.dataset.player === service));
    }
  }
  $$("[data-player]").forEach((b) => b.addEventListener("click", () => usePlayer(b.dataset.player, true)));
  $$("[data-listen]").forEach((a) => a.addEventListener("click", () => localStorage.setItem(PKEY, a.dataset.listen)));
  const fav = localStorage.getItem(PKEY);
  if (fav) usePlayer(fav, false);

  /* ---------- reading list page ---------- */
  const listEl = $("[data-reading-list]");
  if (listEl) {
    fetch(`${BASE}entries.json`).then((r) => r.json()).then((entries) => {
      const bySlug = Object.fromEntries(entries.map((e) => [e.slug, e]));
      function render() {
        const list = getList().filter((s) => bySlug[s]);
        listEl.innerHTML = "";
        let total = 0;
        list.forEach((slug, i) => {
          const e = bySlug[slug]; total += e.seconds;
          const li = document.createElement("li");
          li.innerHTML = `<div><a class="rl-title" href="${e.url}"></a><div class="rl-meta"></div></div>
            <div class="rl-actions"><button data-up title="Move up">↑</button><button data-down title="Move down">↓</button><button data-remove title="Remove">✕</button></div>`;
          $(".rl-title", li).textContent = e.title;
          $(".rl-meta", li).textContent = `${fmt(e.seconds)} · ♪ ${e.track} · by ${e.author}`;
          const move = (to) => { const l = getList().filter((s) => bySlug[s]); l.splice(i, 1); l.splice(to, 0, slug); setList(l); render(); };
          $("[data-up]", li).onclick = () => i > 0 && move(i - 1);
          $("[data-down]", li).onclick = () => i < list.length - 1 && move(i + 1);
          $("[data-remove]", li).onclick = () => { setList(getList().filter((s) => s !== slug)); render(); };
          listEl.append(li);
        });
        $("[data-list-empty]").hidden = list.length > 0;
        $("[data-clear-list]").hidden = !list.length;
        $("[data-list-total]").textContent = list.length ? `${list.length} read${list.length === 1 ? "" : "s"} · ${fmt(total)} of reading and listening` : "";
      }
      $("[data-clear-list]").onclick = () => { setList([]); render(); };
      render();
    });
  }

  /* ---------- contribute: word budget calculator ---------- */
  const calc = $("[data-calc-input]");
  if (calc) {
    const out = $("[data-calc-out]");
    const wpm = Number(document.documentElement.dataset.wpm) || 230;
    calc.addEventListener("input", () => {
      const v = calc.value.trim();
      if (!/^\d+(:\d{1,2}){1,2}$/.test(v)) { out.textContent = "Type a length like 3:45 to see your budget."; return; }
      const sec = v.split(":").map(Number).reduce((a, n) => a * 60 + n, 0);
      const budget = Math.round((sec / 60) * wpm);
      out.innerHTML = `<strong>${budget} words</strong> (aim for ${Math.floor(budget * 0.9)} to ${Math.ceil(budget * 1.1)}).`;
    });
  }
})();
