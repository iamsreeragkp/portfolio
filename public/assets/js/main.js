(() => {
  "use strict";
  const doc = document.documentElement;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  /* ---------- Hero load: staggered word reveal ---------- */
  $$(".hero .w > span").forEach((el, i) => el.style.setProperty("--d", `${0.1 + i * 0.08}s`));
  requestAnimationFrame(() => requestAnimationFrame(() => doc.classList.add("is-loaded")));

  /* ---------- Count-up in the spec card ---------- */
  if (!reduced) {
    $$("[data-count]").forEach((el) => {
      const end = +el.dataset.count;
      const start = performance.now() + 700;
      el.textContent = "0";
      const tick = (now) => {
        const t = Math.min(Math.max((now - start) / 1000, 0), 1);
        el.textContent = Math.round(end * (1 - Math.pow(1 - t, 3)));
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }

  /* ---------- Text scramble for section labels ---------- */
  const glyphs = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/#*+";
  const scramble = (el) => {
    const final = el.dataset.text;
    let frame = 0;
    const total = 22;
    const run = () => {
      const progress = frame / total;
      el.textContent = [...final].map((ch, i) => {
        if (ch === " " || ch === "—") return ch;
        return i / final.length < progress ? ch : glyphs[(Math.random() * glyphs.length) | 0];
      }).join("");
      if (frame++ < total) requestAnimationFrame(run);
      else el.textContent = final;
    };
    run();
  };
  const labels = $$("[data-scramble]");
  labels.forEach((el) => { el.dataset.text = el.textContent; });

  /* ---------- Scroll reveals ---------- */
  const revealEls = $$(".reveal");
  if ("IntersectionObserver" in window && !reduced) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const el = e.target;
        if (el.hasAttribute("data-scramble")) scramble(el);
        else el.classList.add("is-in");
        io.unobserve(el);
      });
    }, { rootMargin: "0px 0px -10% 0px", threshold: 0.08 });
    revealEls.forEach((el) => io.observe(el));
    labels.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-in"));
  }

  /* ---------- Live Bengaluru clock ---------- */
  const clocks = [$("#clock"), $("#clock2")].filter(Boolean);
  const fmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Kolkata" });
  const updateClock = () => { const t = fmt.format(new Date()); clocks.forEach((c) => (c.textContent = t)); };
  updateClock();
  setInterval(updateClock, 15000);

  /* ---------- Scroll-linked: header, progress, nav + experience spy ---------- */
  const header = $(".site-header");
  const bar = $("#progress");
  const navLinks = $$(".nav a");
  const sections = navLinks.map((a) => {
    const href = a.getAttribute("href");
    const id = a.dataset.section || (href.startsWith("#") ? href.slice(1) : "");
    return id ? document.getElementById(id) : null;
  });
  const spyLinks = $$("[data-spy]");
  const roles = spyLinks.map((a) => document.getElementById(a.dataset.spy));

  let ticking = false;
  const onScroll = () => {
    ticking = false;
    const y = window.scrollY;
    const vh = window.innerHeight;
    const max = document.documentElement.scrollHeight - vh;
    header?.classList.toggle("is-scrolled", y > 8);
    if (bar) bar.style.transform = `scaleX(${max > 0 ? Math.min(y / max, 1) : 0})`;

    let current = -1;
    sections.forEach((s, i) => { if (s && s.getBoundingClientRect().top < vh * 0.45) current = i; });
    if (sections.some(Boolean)) navLinks.forEach((a, i) => a.classList.toggle("is-active", i === current));

    let role = 0;
    roles.forEach((r, i) => { if (r && r.getBoundingClientRect().top < vh * 0.5) role = i; });
    spyLinks.forEach((a, i) => a.classList.toggle("is-active", i === role));
    roles.forEach((r, i) => r && r.classList.toggle("is-current", i === role));
  };
  const requestTick = () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } };
  window.addEventListener("scroll", requestTick, { passive: true });
  window.addEventListener("resize", requestTick);
  onScroll();

  /* ---------- Project accordion ---------- */
  $$(".project-toggle").forEach((btn) => {
    btn.addEventListener("click", () => {
      const item = btn.closest(".project");
      const open = !item.classList.contains("is-open");
      item.classList.toggle("is-open", open);
      btn.setAttribute("aria-expanded", String(open));
      btn.dataset.cursor = open ? "Close" : "Open";
      if (cursorLabel && cursor.classList.contains("is-active")) cursorLabel.textContent = btn.dataset.cursor;
    });
  });

  /* ---------- Mobile nav ---------- */
  const toggle = $("#navToggle");
  const nav = $("#nav");
  const setNav = (open) => {
    toggle.setAttribute("aria-expanded", String(open));
    nav.classList.toggle("is-open", open);
    document.body.classList.toggle("nav-open", open);
    $(".nav-toggle-text", toggle).textContent = open ? "Close" : "Menu";
  };
  if (toggle && nav) {
    toggle.addEventListener("click", () => setNav(toggle.getAttribute("aria-expanded") !== "true"));
    nav.addEventListener("click", (e) => { if (e.target.closest("a")) setNav(false); });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && nav.classList.contains("is-open")) { setNav(false); toggle.focus(); }
    });
    window.matchMedia("(min-width: 761px)").addEventListener("change", (m) => { if (m.matches) setNav(false); });
  }

  /* ---------- Custom cursor ---------- */
  const cursor = $(".cursor");
  const cursorLabel = $("#cursorLabel");
  if (finePointer && !reduced && cursor) {
    doc.classList.add("has-cursor");
    const ring = $(".cursor-ring", cursor);
    let x = -100, y = -100, cx = -100, cy = -100;
    window.addEventListener("pointermove", (e) => { x = e.clientX; y = e.clientY; cursor.classList.remove("is-hidden"); }, { passive: true });
    document.addEventListener("pointerleave", () => cursor.classList.add("is-hidden"));
    const loop = () => {
      cx += (x - cx) * 0.2;
      cy += (y - cy) * 0.2;
      ring.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
      requestAnimationFrame(loop);
    };
    loop();
    document.addEventListener("pointerover", (e) => {
      const t = e.target.closest("[data-cursor]");
      cursor.classList.toggle("is-active", !!t);
      if (t) cursorLabel.textContent = t.dataset.cursor;
    });
  }

  /* ---------- Background: gradients drift with scroll, contours with scroll + mouse ---------- */
  const bgArt = $("#bgArt");
  const bgArt2 = $("#bgArt2");
  const blobs = $$(".blob");
  if ((bgArt || blobs.length) && !reduced) {
    let mx = 0, my = 0, queued = false;
    const paint = () => {
      queued = false;
      const vw = window.innerWidth, vh = window.innerHeight;
      const max = Math.max(document.documentElement.scrollHeight - vh, 1);
      const p = Math.min(window.scrollY / max, 1);           // 0 → 1 down the page
      const wave = Math.sin(p * Math.PI * 2);                  // -1 → 1 → -1
      if (blobs[0]) blobs[0].style.transform = `translate3d(${-p * vw * 0.7}px, ${p * vh * 0.9}px, 0) scale(${1 + p * 0.35})`;
      if (blobs[1]) blobs[1].style.transform = `translate3d(${p * vw * 0.75}px, ${-p * vh * 0.85}px, 0) scale(${1.2 - p * 0.3})`;
      if (blobs[2]) blobs[2].style.transform = `translate3d(${wave * vw * 0.3}px, ${-wave * vh * 0.22}px, 0) scale(${1 + Math.abs(wave) * 0.45})`;
      if (blobs[3]) blobs[3].style.transform = `translate3d(${-wave * vw * 0.45}px, ${-p * vh * 0.7}px, 0) scale(${1 + p * 0.4})`;
      // Main pattern rises and turns slightly as you scroll; the mirrored depth layer sinks the other way, slower
      if (bgArt) bgArt.style.transform = `translate3d(${mx}px, ${my - p * 300}px, 0) rotate(${p * 3}deg) scale(${1 + p * 0.06})`;
      if (bgArt2) bgArt2.style.transform = `translate3d(${-mx * 0.6 + p * vw * 0.08}px, ${-my * 0.6 + p * 200}px, 0) rotate(${-p * 2}deg) scale(-1.05, 1.05)`;
    };
    const queue = () => { if (!queued) { queued = true; requestAnimationFrame(paint); } };
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    if (finePointer) {
      window.addEventListener("pointermove", (e) => {
        mx = (e.clientX / window.innerWidth - 0.5) * -18;
        my = (e.clientY / window.innerHeight - 0.5) * -12;
        queue();
      }, { passive: true });
    }
    paint();
  }

  /* ---------- Copy email ---------- */
  const copyBtn = $("#copyEmail");
  const toast = $("#toast");
  let timer;
  copyBtn?.addEventListener("click", async () => {
    const email = copyBtn.dataset.email;
    let msg = "Copied to clipboard";
    try { await navigator.clipboard.writeText(email); } catch { msg = email; }
    toast.textContent = msg;
    toast.classList.add("is-on");
    copyBtn.classList.add("is-done");
    clearTimeout(timer);
    timer = setTimeout(() => { toast.classList.remove("is-on"); copyBtn.classList.remove("is-done"); }, 2400);
  });

  /* ---------- Articles: reading time, contents, copyable code ---------- */
  const prose = $(".prose");
  if (prose) {
    const words = prose.textContent.trim().split(/\s+/).length;
    $$("[data-read-time]").forEach((el) => (el.textContent = `${Math.max(1, Math.round(words / 220))} min read`));

    const toc = $("#toc");
    const heads = $$("h2", prose);
    if (toc && heads.length >= 2) {
      const slug = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      const list = document.createElement("ol");
      heads.forEach((h) => {
        if (!h.id) h.id = slug(h.textContent);
        const li = document.createElement("li");
        const a = document.createElement("a");
        a.href = `#${h.id}`;
        a.textContent = h.textContent;
        li.appendChild(a);
        list.appendChild(li);
      });
      toc.appendChild(list);
      toc.hidden = false;
      const tocLinks = $$("a", toc);
      const spyToc = () => {
        let cur = 0;
        heads.forEach((h, i) => { if (h.getBoundingClientRect().top < window.innerHeight * 0.3) cur = i; });
        tocLinks.forEach((a, i) => a.classList.toggle("is-active", i === cur));
      };
      window.addEventListener("scroll", spyToc, { passive: true });
      spyToc();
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
        setTimeout(() => (btn.textContent = "Copy"), 1800);
      });
      const wrap = document.createElement("div");
      wrap.className = "code-block";
      pre.replaceWith(wrap);
      wrap.append(pre, btn);
    });
  }

  /* ---------- Footer year ---------- */
  const year = $("#year");
  if (year) year.textContent = new Date().getFullYear();
})();
