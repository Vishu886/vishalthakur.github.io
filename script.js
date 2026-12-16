const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Footer year
document.getElementById("year").textContent = new Date().getFullYear();

// Mobile menu
const menuToggle = document.querySelector(".menu-toggle");
const nav = document.getElementById("site-nav");
menuToggle.addEventListener("click", () => {
  const open = nav.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(open));
});
nav.addEventListener("click", (e) => {
  if (e.target.closest("a")) {
    nav.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
  }
});

// Scroll reveal
const revealObs = new IntersectionObserver(
  (entries) => {
    for (const en of entries) {
      if (!en.isIntersecting) continue;
      en.target.classList.add("visible");
      revealObs.unobserve(en.target);
    }
  },
  { threshold: 0.12 }
);
document.querySelectorAll(".reveal").forEach((el) => revealObs.observe(el));

// Active nav indicator
const links = [...document.querySelectorAll("[data-nav]")];
const targets = links
  .map((a) => document.getElementById(a.dataset.nav))
  .filter(Boolean);
const navObs = new IntersectionObserver(
  (entries) => {
    for (const en of entries) {
      if (!en.isIntersecting) continue;
      links.forEach((a) => a.classList.toggle("active", a.dataset.nav === en.target.id));
    }
  },
  { rootMargin: "-45% 0px -50% 0px" }
);
targets.forEach((t) => navObs.observe(t));

// Missing photos -> hide <img> so the placeholder shows through
document.querySelectorAll("img:not(#lightbox-img)").forEach((img) => {
  const hide = () => (img.style.display = "none");
  if (img.complete && img.naturalWidth === 0) hide();
  else img.addEventListener("error", hide);
});

// Hero image parallax (subtle)
const heroImg = document.querySelector(".hero-frame");
if (heroImg && !reduceMotion) {
  window.addEventListener(
    "scroll",
    () => {
      const y = Math.min(window.scrollY, 800);
      heroImg.style.transform = `translateY(${y * 0.06}px)`;
    },
    { passive: true }
  );
}

// Soft drifting particles in the hero
const canvas = document.getElementById("particles");
if (canvas && !reduceMotion) {
  const ctx = canvas.getContext("2d");
  let w, h, dots, raf;
  const init = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.min(70, Math.round((w * h) / 22000));
    dots = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: Math.random() * 1.6 + 0.4,
      vy: -(Math.random() * 0.25 + 0.05),
      vx: (Math.random() - 0.5) * 0.15,
      a: Math.random() * 0.5 + 0.15,
    }));
  };
  const tick = () => {
    ctx.clearRect(0, 0, w, h);
    for (const d of dots) {
      d.x += d.vx;
      d.y += d.vy;
      if (d.y < -4) { d.y = h + 4; d.x = Math.random() * w; }
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(167,184,167,${d.a})`;
      ctx.fill();
    }
    raf = requestAnimationFrame(tick);
  };
  init();
  tick();
  window.addEventListener("resize", init);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) cancelAnimationFrame(raf);
    else tick();
  });
}

// Videos: play only while visible (saves battery/data); show controls if reduced motion
const vids = document.querySelectorAll("video.lazy-vid");
if (reduceMotion) {
  vids.forEach((v) => { v.controls = true; v.preload = "metadata"; });
} else {
  const vidObs = new IntersectionObserver(
    (entries) => {
      for (const en of entries) {
        if (en.isIntersecting) en.target.play().catch(() => {});
        else en.target.pause();
      }
    },
    { threshold: 0.25 }
  );
  vids.forEach((v) => vidObs.observe(v));
}

// Full-screen lightbox preview for graphs, captures & animated demos
const lb = document.getElementById("lightbox");
const lbImg = document.getElementById("lightbox-img");
const lbCap = document.getElementById("lightbox-cap");
const lbZoom = document.getElementById("lightbox-zoom");
const lbPrev = document.getElementById("lightbox-prev");
const lbNext = document.getElementById("lightbox-next");
const lbClose = document.getElementById("lightbox-close");
const lbStage = document.getElementById("lightbox-stage");
const lbItems = [...document.querySelectorAll(".step-img, .step-media, .castle-shot, .castle-fullgraph")];

if (lb && lbItems.length) {
  let current = 0;
  let lastTrigger = null;

  const setZoom = (on) => {
    lb.classList.toggle("zoomed", on);
    lbZoom.classList.toggle("active", on);
    lbZoom.textContent = on ? "Fit Screen" : "1:1 Zoom";
  };

  const show = (index) => {
    current = (index + lbItems.length) % lbItems.length;
    const item = lbItems[current];
    const thumb = item.querySelector("img");
    const stepTitle = item.closest(".step")?.querySelector(".step-text h4")?.textContent;
    const shotTitle = item.querySelector(".castle-shot-cap b")?.textContent;
    const fullTitle = item.querySelector(".castle-fullgraph-bar")?.textContent;
    const caption = shotTitle || stepTitle || fullTitle || thumb?.alt || "";

    setZoom(false);
    lbImg.style.display = "block";
    lbImg.src = item.getAttribute("href");
    lbImg.alt = thumb?.alt || caption;
    lbCap.textContent = `${current + 1} / ${lbItems.length}${caption ? " — " + caption : ""}`;
    lbStage.scrollTo(0, 0);
  };

  const open = (index, trigger) => {
    lastTrigger = trigger;
    show(index);
    lb.hidden = false;
    document.body.style.overflow = "hidden";
    lbClose.focus();
  };

  const close = () => {
    lb.hidden = true;
    lbImg.removeAttribute("src");
    document.body.style.overflow = "";
    setZoom(false);
    if (lastTrigger) lastTrigger.focus();
  };

  lbItems.forEach((item, i) => {
    item.addEventListener("click", (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      open(i, item);
    });
  });

  lbZoom.addEventListener("click", () => setZoom(!lb.classList.contains("zoomed")));
  lbImg.addEventListener("click", (e) => {
    e.stopPropagation();
    setZoom(!lb.classList.contains("zoomed"));
  });
  lbPrev.addEventListener("click", () => show(current - 1));
  lbNext.addEventListener("click", () => show(current + 1));
  lbClose.addEventListener("click", close);
  lbStage.addEventListener("click", (e) => {
    if (e.target === lbStage) close();
  });

  document.addEventListener("keydown", (e) => {
    if (lb.hidden) return;
    if (e.key === "Escape") close();
    else if (e.key === "ArrowLeft") show(current - 1);
    else if (e.key === "ArrowRight") show(current + 1);
  });
}
