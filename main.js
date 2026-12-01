/* ==========================================================================
   Saru — portfolio · interactions
   Vanilla JS, no dependencies.
   ========================================================================== */
(() => {
  "use strict";

  // ───────── Config — edit me ─────────
  const CONFIG = {
    timezone: "Asia/Colombo",
    email: "saruatwork@gmail.com", // shown in the footer + copied on click
    medium: "saruatwork", // Medium username — the Writing section loads its live feed
    links: {
      "GitHub — Saru-Work": "https://github.com/Saru-Work",
      "LinkedIn": "https://linkedin.com/in/saruhasan-thavachelvan",
      "Medium — articles": "https://medium.com/@saruatwork",
      "All repositories": "https://github.com/Saru-Work?tab=repositories",
    },
  };

  // ───────── Helpers ─────────
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const root = document.documentElement;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  const cssVar = (name) => getComputedStyle(root).getPropertyValue(name).trim();


  // shared "heartbeat" value (drives --pulse)
  const beat = { pulse: 0, next: 0 };

  // ───────── Theme ─────────
  const mqDark = matchMedia("(prefers-color-scheme: dark)");
  const currentTheme = () => root.dataset.theme || (mqDark.matches ? "dark" : "light");

  function readPalette() {
    const meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", cssVar("--bg"));
  }
  function onThemeChanged() {
    readPalette();
  }
  function toggleTheme(origin) {
    const next = currentTheme() === "dark" ? "light" : "dark";
    const apply = () => {
      root.dataset.theme = next;
      try { localStorage.setItem("theme", next); } catch (e) { /* storage unavailable */ }
      onThemeChanged();
    };
    if (!document.startViewTransition || reduced) { apply(); return; }
    let x = innerWidth - 60, y = 30;
    if (origin && origin.getBoundingClientRect) {
      const r = origin.getBoundingClientRect();
      if (r.width) { x = r.left + r.width / 2; y = r.top + r.height / 2; }
    }
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const vt = document.startViewTransition(apply);
    vt.ready.then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 850, easing: "cubic-bezier(.7,0,.2,1)", pseudoElement: "::view-transition-new(root)" }
      );
    }).catch(() => {});
  }
  function initTheme() {
    readPalette();
    $$("[data-theme-toggle]").forEach((b) => b.addEventListener("click", () => toggleTheme(b)));
    mqDark.addEventListener("change", () => { if (!root.dataset.theme) onThemeChanged(); });
  }

  // ───────── Loader ─────────
  // Percentage follows real progress (DOM → fonts → window load), never
  // runs ahead of it, and is eased so it always feels smooth.
  function runLoader() {
    const digits = $("#loadNum"), bar = $("#loadBar"), msg = $("#loadMsg"), loader = $("#loader");
    const msgs = ["resolving modules…", "compiling shaders…", "loading type…", "linking assets…", "ready."];
    const finish = () => {
      root.classList.add("is-loaded");
      setTimeout(() => { root.classList.remove("is-loading"); loader.style.display = "none"; }, reduced ? 0 : 1300);
    };
    if (reduced) { finish(); return; }

    // odometer: hundreds · tens · ones, each a reel of 0–9
    const reels = [0, 1, 2].map(() => {
      const slot = document.createElement("span");
      slot.className = "loader__slot";
      slot.innerHTML = `<span class="loader__reel">${"0123456789".split("").map((d) => `<b>${d}</b>`).join("")}</span>`;
      digits.appendChild(slot);
      return { slot, reel: slot.firstChild };
    });
    const show = (v) => {
      const d = [Math.floor(v / 100), Math.floor(v / 10) % 10, v % 10];
      reels[0].slot.classList.toggle("is-off", v < 100);
      reels[1].slot.classList.toggle("is-off", v < 10);
      reels.forEach((r, i) => (r.reel.style.transform = `translateY(${-d[i] * 10}%)`));
    };
    show(0);

    const done = { fonts: false, load: document.readyState === "complete" };
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => (done.fonts = true));
    if (!done.load) addEventListener("load", () => (done.load = true), { once: true });
    setTimeout(() => { done.fonts = done.load = true; }, 4000); // never hang on a slow asset

    const minDur = 1400, start = performance.now();
    let shown = 0, last = -1;
    const tick = (now) => {
      const t = clamp((now - start) / minDur, 0, 1);
      const timeP = 1 - Math.pow(1 - t, 3);
      // Decide "finished" from the flags, never from summed floats
      // (0.35 + 0.3 + 0.35 === 0.9999999999999999 in JS).
      const ready = done.fonts && done.load;
      const cap = ready ? 1 : 0.35 + (done.fonts ? 0.3 : 0) + (done.load ? 0.3 : 0);
      const target = Math.min(timeP, cap);
      shown += (target - shown) * 0.1;
      if (ready && t >= 1 && shown > 0.995) shown = 1;
      const v = Math.round(shown * 100);
      if (v !== last) {
        last = v;
        show(v);
        bar.style.transform = `scaleX(${shown})`;
        msg.textContent = msgs[Math.min(msgs.length - 1, Math.floor(shown * (msgs.length - 1)))];
      }
      if (shown < 1) requestAnimationFrame(tick);
      else setTimeout(finish, 350);
    };
    requestAnimationFrame(tick);
  }

  // ───────── Clock ─────────
  function runClock() {
    const fmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: CONFIG.timezone });
    const els = [$("#clock"), $("#clock2")].filter(Boolean);
    const upd = () => { const t = fmt.format(new Date()); els.forEach((el) => (el.textContent = t)); };
    upd(); setInterval(upd, 10000);
  }

  // ───────── Menu ─────────
  function initMenu() {
    const btn = $("#menuBtn"), menu = $("#menu");
    const set = (open) => {
      btn.setAttribute("aria-expanded", open);
      menu.classList.toggle("is-open", open);
      menu.setAttribute("aria-hidden", !open);
    };
    btn.addEventListener("click", () => set(btn.getAttribute("aria-expanded") !== "true"));
    $$("a", menu).forEach((a) => a.addEventListener("click", () => set(false)));
    addEventListener("keydown", (e) => e.key === "Escape" && set(false));
  }

  // ───────── Heartbeat ─────────
  function updateBeat(dt, now) {
    if (now >= beat.next) {
      beat.pulse = Math.max(beat.pulse, 1);
      setTimeout(() => (beat.pulse = Math.max(beat.pulse, 0.55)), 200);
      beat.next = now + 1.6;
    }
    beat.pulse *= Math.exp(-dt * 6);
    root.style.setProperty("--pulse", (beat.pulse * (reduced ? 0.3 : 1)).toFixed(3));
  }

  // ───────── Terminal ─────────
  function initTerminal() {
    const body = $("#termBody");
    if (!body) return;
    const script = [
      { cmd: "whoami", out: `<span class="c">saruhasan</span> — software engineer · backend &amp; full-stack` },
      { cmd: "cat stack.json", out:
`{
  <span class="k">"lang"</span>: [<span class="c">"ts","python","java"</span>],
  <span class="k">"api"</span>:  [<span class="c">"node","fastapi","spring"</span>],
  <span class="k">"data"</span>: [<span class="c">"postgres","mongodb","redis"</span>],
  <span class="k">"learning"</span>: [<span class="c">"ai engineering"</span>]
}` },
      { cmd: "cat motto.txt", out: `Understand the problem. Design the solution.\nEngineer it. Improve it.` },
    ];
    let html = "";
    const prompt = `<span class="p">~ $</span> `;
    const render = (extra = "") => (body.innerHTML = html + extra + `<span class="term__cursor"></span>`);
    const finalHTML = () => script.map((s) => `${prompt}<span class="c">${s.cmd}</span>\n${s.out}\n`).join("") + prompt;
    if (reduced) { html = finalHTML(); render(); return; }
    render(prompt);

    const run = async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      for (const s of script) {
        let typed = "";
        for (const ch of s.cmd) { typed += ch; render(prompt + `<span class="c">${typed}</span>`); await wait(55 + Math.random() * 60); }
        await wait(260);
        html += `${prompt}<span class="c">${s.cmd}</span>\n${s.out}\n`;
        render(prompt);
        await wait(500);
      }
      html += prompt;
      render();
    };
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); run(); } }, { threshold: 0.4 });
    io.observe(body);
  }

  // ───────── Command palette ─────────
  function initPalette() {
    const wrap = $("#palette"), input = $("#paletteInput"), list = $("#paletteList");
    const mod = isMac ? "⌘" : "Ctrl";
    $("#modKey").textContent = mod;
    $$(".mod-key-mirror").forEach((k) => (k.textContent = mod));

    const go = (sel) => () => document.querySelector(sel).scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
    const openLink = (url) => () => { if (url && url !== "#") window.open(url, "_blank", "noopener"); };
    const commands = [
      { group: "Navigate", label: "Work", hint: "03", run: go("#work") },
      { group: "Navigate", label: "Focus areas", hint: "04", run: go("#capabilities") },
      { group: "Navigate", label: "Toolbox — tech stack", hint: "05", run: go("#toolbox") },
      { group: "Navigate", label: "Writing — articles", hint: "06", run: go("#writing") },
      { group: "Navigate", label: "Contact", hint: "07", run: go("#contact") },
      { group: "Navigate", label: "Back to top", hint: "01", run: go("#top") },
      { group: "Actions", label: "Toggle light / dark mode", hint: "theme", run: () => toggleTheme($("[data-theme-toggle]")) },
      { group: "Actions", label: "Copy email address", hint: "copy", run: () => copyEmail() },
      ...Object.entries(CONFIG.links).map(([label, url]) => ({ group: "Links", label, hint: "↗", run: openLink(url) })),
    ];
    let filtered = commands, sel = 0, lastFocus = null;

    const match = (q, s) => { // subsequence fuzzy match
      q = q.toLowerCase(); s = s.toLowerCase();
      let i = 0;
      for (const ch of s) if (ch === q[i]) i++;
      return i === q.length;
    };
    const render = () => {
      const q = input.value.trim();
      filtered = q ? commands.filter((c) => match(q, c.label)) : commands;
      sel = clamp(sel, 0, Math.max(0, filtered.length - 1));
      if (!filtered.length) { list.innerHTML = `<li class="palette__empty">No matches. Try “work” or “theme”.</li>`; return; }
      let html = "", group = "";
      filtered.forEach((c, i) => {
        if (!q && c.group !== group) { group = c.group; html += `<li class="palette__group" role="presentation">${group}</li>`; }
        html += `<li class="palette__item" role="option" id="pc-${i}" data-i="${i}" aria-selected="${i === sel}"><span>${c.label}</span><span>${c.hint}</span></li>`;
      });
      list.innerHTML = html;
      const active = $(`#pc-${sel}`, list);
      if (active) { active.scrollIntoView({ block: "nearest" }); input.setAttribute("aria-activedescendant", active.id); }
    };
    const open = () => {
      lastFocus = document.activeElement;
      wrap.hidden = false; input.value = ""; sel = 0; render();
      requestAnimationFrame(() => input.focus());
    };
    const close = () => { wrap.hidden = true; if (lastFocus && lastFocus.focus) lastFocus.focus(); };
    const exec = (i) => { const c = filtered[i]; if (!c) return; close(); setTimeout(c.run, 10); };

    $("#paletteBtn").addEventListener("click", open);
    input.addEventListener("input", () => { sel = 0; render(); });
    list.addEventListener("pointermove", (e) => {
      const it = e.target.closest(".palette__item");
      if (it && +it.dataset.i !== sel) { sel = +it.dataset.i; render(); }
    });
    list.addEventListener("click", (e) => { const it = e.target.closest(".palette__item"); if (it) exec(+it.dataset.i); });
    wrap.addEventListener("pointerdown", (e) => { if (e.target === wrap) close(); });
    addEventListener("keydown", (e) => {
      const typing = /INPUT|TEXTAREA/.test(document.activeElement.tagName) && document.activeElement !== input;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); wrap.hidden ? open() : close(); return; }
      if (!wrap.hidden) {
        if (e.key === "Escape") { e.preventDefault(); close(); }
        else if (e.key === "ArrowDown") { e.preventDefault(); sel = (sel + 1) % filtered.length; render(); }
        else if (e.key === "ArrowUp") { e.preventDefault(); sel = (sel - 1 + filtered.length) % filtered.length; render(); }
        else if (e.key === "Enter") { e.preventDefault(); exec(sel); }
        else if (e.key === "Tab") { e.preventDefault(); input.focus(); }
      } else if (e.key === "/" && !typing) { e.preventDefault(); open(); }
    });
  }

  // ───────── Marquee ─────────
  const marquee = { track: $("#marquee"), x: 0, w: 0, dir: -1 };
  function initMarquee() {
    const group = $(".marquee__group", marquee.track);
    const fill = () => {
      $$(".marquee__group", marquee.track).slice(1).forEach((g) => g.remove());
      marquee.w = group.getBoundingClientRect().width;
      const copies = Math.max(2, Math.ceil((innerWidth * 2) / marquee.w));
      for (let i = 1; i < copies; i++) {
        const c = group.cloneNode(true); c.setAttribute("aria-hidden", "true"); marquee.track.appendChild(c);
      }
    };
    fill();
    addEventListener("resize", fill);
    if (document.fonts) document.fonts.ready.then(fill);
  }
  function updateMarquee(dt, vel) {
    if (!marquee.w || reduced) return;
    if (Math.abs(vel) > 0.5) marquee.dir = vel > 0 ? -1 : 1;
    const speed = 80 * (1 + Math.min(Math.abs(vel) * 0.08, 4)) + beat.pulse * 40;
    marquee.x += marquee.dir * speed * dt;
    if (marquee.x <= -marquee.w) marquee.x += marquee.w;
    if (marquee.x > 0) marquee.x -= marquee.w;
    const skew = clamp(vel * 0.25, -12, 12);
    marquee.track.style.transform = `translate3d(${marquee.x}px,0,0) skewX(${skew}deg)`;
  }

  // ───────── About: words light up as you read ─────────
  const about = { el: $("#aboutText"), words: [] };
  function initAbout() {
    const words = about.el.textContent.trim().split(/\s+/);
    about.el.innerHTML = words.map((w) => `<span class="w">${w}</span>`).join(" ");
    about.words = $$(".w", about.el);
  }
  function updateAbout() {
    const r = about.el.getBoundingClientRect(), vh = innerHeight;
    if (r.bottom < 0 || r.top > vh) return;
    const p = clamp((vh * 0.85 - r.top) / (r.height + vh * 0.25), 0, 1);
    const on = Math.floor(p * about.words.length * 1.05);
    about.words.forEach((w, i) => w.classList.toggle("on", i < on));
  }

  // ───────── Reveals ─────────
  function initReveals() {
    // Observe the parent: a fully clipped element never registers as intersecting.
    const map = new Map();
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      map.get(e.target).forEach((el) => el.classList.add("in"));
      io.unobserve(e.target);
    }), { threshold: 0.15 });
    $$("[data-reveal]").forEach((el) => {
      const host = el.parentElement;
      if (!map.has(host)) { map.set(host, []); io.observe(host); }
      map.get(host).push(el);
    });
  }

  // ───────── Work: project art thumbs ─────────
  function initWork() {
    const items = $$(".work__item");
    const artHTML = (item) => `<div class="art" style="${item.getAttribute("style")}">
        <small>${item.dataset.stack || ""}</small><b>${item.dataset.glyph || ""}</b><strong>${item.dataset.metric || ""}</strong></div>`;
    items.forEach((item) => { $(".work__thumb", item).innerHTML = artHTML(item); });
  }

  // ───────── Numbers ─────────
  function initNumbers() {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      const el = e.target, end = +el.dataset.count, dec = +(el.dataset.decimals || 0);
      const start = performance.now(), dur = reduced ? 1 : 1600;
      const tick = (now) => {
        const p = clamp((now - start) / dur, 0, 1);
        el.textContent = (end * (1 - Math.pow(2, -10 * p))).toFixed(dec);
        if (p < 1) requestAnimationFrame(tick); else el.textContent = end.toFixed(dec);
      };
      requestAnimationFrame(tick);
    }), { threshold: 0.6 });
    $$("[data-count]").forEach((el) => io.observe(el));
  }

  // ───────── Email copy ─────────
  async function copyEmail() {
    const hint = $("#emailHint");
    try {
      await navigator.clipboard.writeText(CONFIG.email);
      hint.textContent = "Copied — talk soon ✓";
    } catch (e) {
      location.href = `mailto:${CONFIG.email}`;
    }
    setTimeout(() => { hint.textContent = "Click to copy"; }, 2200);
  }
  function initEmail() {
    $("#emailText").textContent = CONFIG.email;
    $("#emailBtn").addEventListener("click", copyEmail);
  }

  // ───────── Big name: letters breathe in weight ─────────
  const big = { el: $("#bigname"), letters: [], weights: [], visible: false };
  function initBigName() {
    const text = big.el.textContent;
    big.el.innerHTML = [...text].map((c) => `<span aria-hidden="true">${c}</span>`).join("");
    big.letters = $$("span", big.el);
    big.weights = big.letters.map(() => 200);
    new IntersectionObserver(([e]) => (big.visible = e.isIntersecting)).observe(big.el);
  }
  function updateBigName(time) {
    if (!big.visible) return;
    big.letters.forEach((l, i) => {
      let target = reduced ? 400 : 200 + 350 * (0.5 + 0.5 * Math.sin(time * 1.6 - i * 0.9));
      target += beat.pulse * 100;
      big.weights[i] = lerp(big.weights[i], clamp(target, 200, 900), 0.12);
      l.style.fontWeight = Math.round(big.weights[i]);
    });
  }

  // ───────── Writing: live Medium feed ─────────
  // Medium's RSS doesn't allow cross-origin requests, so the feed goes through
  // rss2json (free, no key). If that fails, the articles baked into the HTML stay.
  const CURATED_EXCERPTS = {
    "2d6994e8811d": "Putting the theory into practice — a simple authentication system with Node.js and MongoDB, built step by step with JSON Web Tokens.",
    "661220a9e686": "What JSON Web Tokens are, how they work, and why they took over from traditional session-based authentication.",
  };
  async function initWriting() {
    const list = $("#writingList");
    if (!list || !CONFIG.medium) return;
    const feed = `https://medium.com/feed/@${CONFIG.medium}`;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 6000);
    try {
      const res = await fetch(`https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(feed)}`, { signal: ctrl.signal });
      const data = await res.json();
      if (data.status !== "ok" || !Array.isArray(data.items) || !data.items.length) return;
      const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
      const fmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "2-digit", year: "numeric" });
      list.innerHTML = data.items.map((it) => {
        const link = String(it.link || "").split("?")[0];
        if (!/^https:\/\/medium\.com\//.test(link)) return "";
        const id = link.split("-").pop();
        const text = String(it.content || it.description || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
        const words = text.split(" ").length;
        const mins = Math.max(1, Math.round(words / 238));
        const excerpt = CURATED_EXCERPTS[id] || (text.split(" ").slice(0, 28).join(" ") + "…");
        const date = new Date(String(it.pubDate).replace(" ", "T") + "Z");
        const iso = isNaN(date) ? "" : date.toISOString().slice(0, 10);
        const tags = (it.categories || []).slice(0, 4).map((t) => `<span>${esc(t)}</span>`).join("");
        return `<li class="post"><a href="${esc(link)}" target="_blank" rel="noopener">
            <span class="post__meta mono"><time datetime="${iso}">${isNaN(date) ? "" : fmt.format(date)}</time><span>${mins} min read</span></span>
            <span class="post__main">
              <span class="post__title">${esc(it.title)}</span>
              <span class="post__excerpt">${esc(excerpt)}</span>
              <span class="post__tags">${tags}</span>
            </span>
            <span class="post__arrow" aria-hidden="true">↗</span>
          </a></li>`;
      }).join("") || list.innerHTML;
    } catch (e) {
      /* offline or rate-limited — keep the baked-in list */
    } finally {
      clearTimeout(timer);
    }
  }

  // ───────── Main loop ─────────
  let last = performance.now(), lastY = scrollY, vel = 0;
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    vel = lerp(vel, scrollY - lastY, 0.15);
    lastY = scrollY;

    updateBeat(dt, now / 1000);
    updateMarquee(dt, vel);
    updateAbout();
    updateBigName(now / 1000);
    requestAnimationFrame(frame);
  }

  // ───────── Boot ─────────
  initTheme();
  runLoader();
  runClock();
  initMenu();
  initMarquee();
  initAbout();
  initTerminal();
  initReveals();
  initWork();
  initNumbers();
  initEmail();
  initPalette();
  initBigName();
  initWriting();
  requestAnimationFrame(frame);
})();
