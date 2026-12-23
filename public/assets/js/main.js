(() => {
  "use strict";
  const root = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const store = { set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };

  /* ---------- Dark / light ---------- */
  const themeBtn = $("#themeToggle");
  const syncTheme = () => {
    const dark = root.classList.contains("dark-mode");
    themeBtn?.setAttribute("aria-pressed", String(dark));
    $('meta[name="theme-color"]')?.setAttribute("content", dark ? "#060a24" : root.dataset.phase === "page" ? "#fff3e2" : "#f7a98b");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) window.scene?.redraw();
  };
  themeBtn?.addEventListener("click", () => {
    store.set("theme", root.classList.toggle("dark-mode") ? "dark" : "light");
    syncTheme();
  });
  syncTheme();

  /* ---------- Mobile nav ---------- */
  const toggle = $("#navToggle");
  const nav = $("#nav");
  const setNav = (open) => {
    toggle.setAttribute("aria-expanded", String(open));
    nav.classList.toggle("is-open", open);
  };
  if (toggle && nav) {
    toggle.addEventListener("click", () => setNav(toggle.getAttribute("aria-expanded") !== "true"));
    nav.addEventListener("click", (e) => { if (e.target.closest("a")) setNav(false); });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && nav.classList.contains("is-open")) { setNav(false); toggle.focus(); }
    });
  }

  /* ---------- Clock, year, copy email ---------- */
  const clock = $("#clock");
  if (clock) {
    const fmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" });
    const tick = () => { clock.textContent = fmt.format(new Date()); };
    tick();
    setInterval(tick, 15000);
  }
  const year = $("#year");
  if (year) year.textContent = new Date().getFullYear();

  const copyBtn = $("#copyEmail");
  copyBtn?.addEventListener("click", async () => {
    const label = copyBtn.textContent;
    try { await navigator.clipboard.writeText(copyBtn.dataset.email); copyBtn.textContent = "Copied!"; }
    catch { copyBtn.textContent = copyBtn.dataset.email; }
    setTimeout(() => { copyBtn.textContent = label; }, 2000);
  });

  /* ---------- Articles: reading time, contents, copyable code ---------- */
  const prose = $(".prose");
  if (prose) {
    const words = prose.textContent.trim().split(/\s+/).length;
    $$("[data-read-time]").forEach((el) => { el.textContent = `${Math.max(1, Math.round(words / 220))} min read`; });

    const toc = $("#toc");
    const heads = $$("h2", prose);
    if (toc && heads.length >= 2) {
      const list = document.createElement("ol");
      heads.forEach((h) => {
        if (!h.id) h.id = h.textContent.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
        const li = document.createElement("li");
        const a = document.createElement("a");
        a.href = `#${h.id}`;
        a.textContent = h.textContent;
        li.appendChild(a);
        list.appendChild(li);
      });
      toc.appendChild(list);
      toc.hidden = false;
      const links = $$("a", toc);
      const spy = () => {
        let cur = 0;
        heads.forEach((h, i) => { if (h.getBoundingClientRect().top < window.innerHeight * 0.3) cur = i; });
        links.forEach((a, i) => a.classList.toggle("is-active", i === cur));
      };
      window.addEventListener("scroll", spy, { passive: true });
      spy();
    }

    $$("pre", prose).forEach((pre) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "code-copy";
      btn.textContent = "Copy";
      btn.setAttribute("aria-label", "Copy code");
      btn.addEventListener("click", async () => {
        try { await navigator.clipboard.writeText((pre.querySelector("code") || pre).innerText); btn.textContent = "Copied"; }
        catch { btn.textContent = "Press Ctrl+C"; }
        setTimeout(() => { btn.textContent = "Copy"; }, 1800);
      });
      const wrap = document.createElement("div");
      wrap.className = "code-block";
      pre.replaceWith(wrap);
      wrap.append(pre, btn);
    });
  }

  /* ---------- Time of day: the section in the middle of the screen sets the phase ---------- */
  const timed = $$("[data-time]");
  if (timed.length) {
    let queued = false;
    const setPhase = () => {
      queued = false;
      let phase = timed[0].dataset.time;
      timed.forEach((el) => { if (el.getBoundingClientRect().top < window.innerHeight * 0.55) phase = el.dataset.time; });
      if (root.dataset.phase === phase) return;
      root.dataset.phase = phase;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) window.scene?.redraw();
    };
    window.addEventListener("scroll", () => { if (!queued) { queued = true; requestAnimationFrame(setPhase); } }, { passive: true });
    window.addEventListener("resize", setPhase);
    setPhase();
  }

  /* ---------- Motion (GSAP; the page is complete without it) ---------- */
  root.classList.add("is-ready");
  const { gsap, ScrollTrigger, scene } = window;
  if (!gsap || !ScrollTrigger) { if (scene) scene.rise = scene.reflect = 1; return; }
  gsap.registerPlugin(ScrollTrigger);
  const mm = gsap.matchMedia();
  const OK = "(prefers-reduced-motion: no-preference)";
  const BIG = "(min-width: 1024px) and (min-height: 680px)";
  const ripple = (el) => { const r = el.getBoundingClientRect(); scene?.drop(r.left + r.width * 0.3, r.top + r.height * 0.7); };

  mm.add(OK, () => {
    /* Sunrise: the sun and the name come up out of the water together */
    if ($(".hero")) {
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
      if (scene) tl.to(scene, { rise: 1, duration: 2.6, ease: "power2.out" }, 0.1).to(scene, { reflect: 1, duration: 1.4, ease: "none" }, 0.7);
      tl.from(".hero-name .letter", { yPercent: 70, opacity: 0, rotation: () => gsap.utils.random(-9, 9), duration: 1.2, stagger: 0.06, ease: "back.out(1.4)" }, 0.25)
        .from(".hero-face", { scale: 0, duration: 0.8, ease: "back.out(1.8)" }, 1.1)
        .from(".hero-text > *, .hero .btn", { opacity: 0, y: 26, duration: 0.7, stagger: 0.09 }, 1.1);
    }

    /* Titles surface word by word and leave a ripple behind */
    $$(".title").forEach((t) => {
      const words = t.textContent.trim().split(/\s+/);
      t.setAttribute("aria-label", words.join(" "));
      t.innerHTML = words.map((w) => `<span class="w" aria-hidden="true"><span>${w}</span></span>`).join(" ");
      gsap.from($$(".w > span", t), { yPercent: 120, rotation: 5, duration: 0.95, stagger: 0.07, ease: "power4.out", scrollTrigger: { trigger: t, start: "top 88%", once: true, onEnter: () => ripple(t) } });
    });
    $$(".reveal:not(.title):not(.work)").forEach((el) => {
      gsap.from(el, { opacity: 0, y: 44, duration: 0.85, ease: "power3.out", clearProps: "all", scrollTrigger: { trigger: el, start: "top 90%", once: true } });
    });

    $$("[data-count]").forEach((el) => {
      const o = { v: 0 };
      gsap.to(o, { v: +el.dataset.count, duration: 1.4, ease: "power2.out", onUpdate: () => { el.firstChild.data = Math.round(o.v); }, scrollTrigger: { trigger: el, start: "top 90%", once: true } });
    });

    if ($(".roles-line i")) gsap.from(".roles-line i", { scaleY: 0, ease: "none", scrollTrigger: { trigger: ".roles", start: "top 60%", end: "bottom 60%", scrub: 0.5 } });
    $$(".role").forEach((r) => ScrollTrigger.create({ trigger: r, start: "top 60%", onEnter: () => ripple(r) }));

    /* Email: letters bob like floats when the pointer passes */
    const mail = $(".contact-email");
    if (mail) {
      const label = mail.textContent;
      mail.setAttribute("aria-label", label);
      mail.innerHTML = [...label].map((c) => `<span class="letter" aria-hidden="true">${c}</span>`).join("");
      $$(".letter", mail).forEach((l) => l.addEventListener("pointerenter", () => {
        gsap.timeline({ overwrite: true }).to(l, { y: "-0.22em", rotation: gsap.utils.random(-12, 12), duration: 0.18, ease: "power2.out" }).to(l, { y: 0, rotation: 0, duration: 1.1, ease: "elastic.out(1.1, 0.35)" });
      }));
    }
  });

  /* What I do: clients, then the API and data, then events and AI */
  const node = { opacity: 0, scale: 0.4, transformOrigin: "50% 50%", duration: 0.5, stagger: 0.15, ease: "back.out(2)" };
  const edge = { strokeDashoffset: 1, opacity: 0, duration: 0.6, stagger: 0.1, ease: "none" };
  const step = { opacity: 0, x: 36, duration: 0.6, ease: "power2.out" };
  const build = () => gsap.timeline()
    .from(".n1", node, 0).from(".step-1", step, 0.1)
    .from(".e2", edge, 1).from(".n2", node, 1.2).from(".step-2", step, 1.3).from(".p2", { opacity: 0, duration: 0.2 }, 1.8)
    .from(".e3", edge, 2.3).from(".n3", node, 2.5).from(".step-3", step, 2.6).from(".p3", { opacity: 0, duration: 0.2 }, 3.1)
    .to({}, { duration: 0.5 });
  if ($(".services")) {
    mm.add(`${OK} and ${BIG}`, () => {
      ScrollTrigger.create({ trigger: ".services", start: "center center", end: "+=170%", pin: true, scrub: 0.6, animation: build(), refreshPriority: 1 });
    });
    mm.add(`${OK} and (max-width: 1023.98px), ${OK} and (max-height: 679.98px)`, () => {
      ScrollTrigger.create({ trigger: ".services-grid", start: "top 75%", once: true, animation: build().timeScale(1.6) });
    });
  }

  /* Projects: each card slides over the one before it, which sinks back */
  mm.add(`${OK} and (min-width: 1024px) and (min-height: 700px)`, () => {
    const cards = $$(".work");
    cards.slice(0, -1).forEach((card, i) => {
      gsap.to(card, { scale: 0.9 + i * 0.02, rotation: i % 2 ? 1.2 : -1.2, ease: "none", scrollTrigger: { trigger: cards[i + 1], start: "top bottom", end: "top 12%", scrub: true } });
    });
  });

  const settle = () => { ScrollTrigger.refresh(); scene?.measure(); };
  window.addEventListener("load", settle);
  document.fonts?.ready.then(settle);
})();
