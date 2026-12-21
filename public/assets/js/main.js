(() => {
  "use strict";
  const doc = document.documentElement;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* Hero: split the name into letters for a staggered slide-up */
  let i = 0;
  document.querySelectorAll("[data-split]").forEach((line) => {
    [...line.childNodes].forEach((node) => {
      if (node.nodeType !== Node.TEXT_NODE) {
        node.classList.add("ch");
        node.style.setProperty("--i", i++);
        return;
      }
      const frag = document.createDocumentFragment();
      [...node.textContent].forEach((c) => {
        const s = document.createElement("span");
        s.className = "ch";
        s.textContent = c;
        s.style.setProperty("--i", i++);
        frag.appendChild(s);
      });
      node.replaceWith(frag);
    });
  });
  // The visible name stays readable to screen readers via the h1's text; letters are plain spans.
  requestAnimationFrame(() => requestAnimationFrame(() => doc.classList.add("is-loaded")));

  /* Scroll reveals + heading wipes */
  const revealTargets = document.querySelectorAll(".reveal, .wipe");
  if ("IntersectionObserver" in window && !reduced) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add("is-in");
        io.unobserve(e.target);
      });
    }, { rootMargin: "0px 0px -12% 0px", threshold: 0.1 });
    revealTargets.forEach((el) => io.observe(el));
  } else {
    revealTargets.forEach((el) => el.classList.add("is-in"));
  }

  /* Count-up on the hero facts */
  const counters = document.querySelectorAll("[data-count]");
  if (!reduced) {
    counters.forEach((el) => {
      const end = +el.dataset.count;
      el.textContent = "0";
      const start = performance.now() + 1100;
      const tick = (now) => {
        const t = Math.min(Math.max((now - start) / 1100, 0), 1);
        el.textContent = Math.round(end * (1 - Math.pow(1 - t, 3)));
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }

  /* Header border, active nav link, timeline progress */
  const header = document.querySelector(".site-header");
  const timeline = document.getElementById("timeline");
  const fill = document.getElementById("timelineFill");
  const roles = timeline ? [...timeline.querySelectorAll(".role")] : [];
  const navLinks = [...document.querySelectorAll(".nav a")];
  const sections = navLinks.map((a) => document.querySelector(a.getAttribute("href")));

  let ticking = false;
  const onScroll = () => {
    ticking = false;
    const y = window.scrollY;
    const vh = window.innerHeight;
    header.classList.toggle("is-scrolled", y > 8);

    let current = -1;
    sections.forEach((s, idx) => { if (s && s.getBoundingClientRect().top < vh * 0.4) current = idx; });
    navLinks.forEach((a, idx) => a.classList.toggle("is-active", idx === current));

    if (timeline) {
      const r = timeline.getBoundingClientRect();
      const marker = vh * 0.6;
      const p = Math.min(Math.max((marker - r.top) / r.height, 0), 1);
      if (!reduced) fill.style.transform = `scaleY(${p})`;
      roles.forEach((role) => {
        role.classList.toggle("is-lit", reduced || role.getBoundingClientRect().top + 12 < marker);
      });
    }
  };
  const requestTick = () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } };
  window.addEventListener("scroll", requestTick, { passive: true });
  window.addEventListener("resize", requestTick);
  if (reduced && fill) fill.style.transform = "scaleY(1)";
  onScroll();

  /* Mobile nav */
  const toggle = document.getElementById("navToggle");
  const nav = document.getElementById("nav");
  const setNav = (open) => {
    toggle.setAttribute("aria-expanded", String(open));
    nav.classList.toggle("is-open", open);
  };
  toggle.addEventListener("click", () => setNav(toggle.getAttribute("aria-expanded") !== "true"));
  nav.addEventListener("click", (e) => { if (e.target.closest("a")) setNav(false); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && nav.classList.contains("is-open")) { setNav(false); toggle.focus(); }
  });

  /* Magnetic buttons (mouse only) */
  if (finePointer && !reduced) {
    document.querySelectorAll(".magnetic").forEach((btn) => {
      btn.addEventListener("pointermove", (e) => {
        const r = btn.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * 0.25;
        const y = (e.clientY - r.top - r.height / 2) * 0.35;
        btn.style.transform = `translate(${x}px, ${y}px)`;
      });
      btn.addEventListener("pointerleave", () => { btn.style.transform = ""; });
    });
  }

  /* Copy email */
  const copyBtn = document.getElementById("copyEmail");
  const toast = document.getElementById("toast");
  let toastTimer;
  copyBtn?.addEventListener("click", async () => {
    const email = copyBtn.dataset.email;
    let msg = "Email copied to clipboard";
    try { await navigator.clipboard.writeText(email); } catch { msg = email; }
    toast.textContent = msg;
    toast.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("is-on"), 2400);
  });

  /* Footer year */
  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();
})();
