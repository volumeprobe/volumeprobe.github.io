(() => {
  "use strict";

  // A navigation link or shared fragment also opens the requested reference.
  const openLinkedDisclosure = hash => {
    let id;
    try { id = decodeURIComponent(hash.slice(1)); } catch { return; }
    let disclosure = document.getElementById(id)?.closest("details");
    while (disclosure) {
      disclosure.open = true;
      disclosure = disclosure.parentElement?.closest("details");
    }
  };
  openLinkedDisclosure(window.location.hash);
  window.addEventListener("hashchange", () => openLinkedDisclosure(window.location.hash));
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener("click", () => openLinkedDisclosure(link.hash));
  });

  const setupReveals = () => {
    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motionPreference.matches || !("IntersectionObserver" in window)) return;

    const intro = [...document.querySelectorAll(
      ".project-name, .paper-title, .publication-authors, .publication-venue, .publication-links"
    )];
    const sections = [...document.querySelectorAll("main > section:not(.publication-header) > .container")];
    const targets = [...intro, ...sections];
    const reveal = (target, instant = false) => {
      if (instant) target.classList.add("reveal-instant");
      target.classList.add("is-revealed");
      observer.unobserve(target);
    };
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) reveal(entry.target);
      });
    }, { threshold: 0.06, rootMargin: "0px 0px -7% 0px" });

    intro.forEach((target, index) => target.style.setProperty("--reveal-delay", `${index * 70}ms`));
    sections[0]?.style.setProperty("--reveal-delay", "210ms");
    targets.forEach(target => {
      target.classList.add("reveal-on-scroll");
      observer.observe(target);
    });
    document.documentElement.classList.add("motion-ready");

    // Keyboard focus and deep links should never wait for a scroll animation.
    document.addEventListener("focusin", event => {
      const target = event.target.closest(".reveal-on-scroll");
      if (target) reveal(target, true);
    });
    const revealAnchor = () => {
      let id;
      try { id = decodeURIComponent(window.location.hash.slice(1)); } catch { return; }
      const anchor = document.getElementById(id);
      if (!anchor) return;
      targets.filter(target => anchor.contains(target) || target.contains(anchor))
        .forEach(target => reveal(target, true));
    };
    window.addEventListener("hashchange", revealAnchor);
    revealAnchor();

    // Also respect a motion preference changed while this page is open.
    motionPreference.addEventListener("change", event => {
      if (!event.matches) return;
      observer.disconnect();
      targets.forEach(target => reveal(target, true));
      document.documentElement.classList.remove("motion-ready");
    });
  };
  setupReveals();

  const config = window.VOLUMEPROBE_CONFIG || {};
  // Request one badge per published page load. Previews count only in this browser.
  function countPageView() {
    const link = document.querySelector(".visitor-count");
    if (!link || !config.visitors) return;
    const { publicURL, pageId } = config.visitors;
    const page = new URL(location.href);
    page.hash = page.search = "";
    page.pathname = page.pathname.replace(/\/index\.html$/, "/");
    if (page.href !== publicURL) {
      link.querySelector(".visitor-scope").textContent = "Local preview only";
      link.title = "Preview page views in this browser only";
      try {
        const key = pageId + ".preview";
        const views = (Number(localStorage.getItem(key)) || 0) + 1;
        localStorage.setItem(key, String(views));
        link.querySelector(".visitor-value").textContent = views.toLocaleString("en-US");
      } catch {
        link.title = "Local storage is unavailable";
      }
      return;
    }
    const badge = link.querySelector("img");
    const url = new URL("https://visitor-badge.laobi.icu/badge");
    url.search = new URLSearchParams({
      page_id: pageId, left_text: "visitors", left_color: "#454d6c", right_color: "#466caf", radius: "5"
    });
    badge.addEventListener("load", () => { badge.hidden = false; }, { once: true });
    badge.addEventListener("error", () => { link.title = "Page view count unavailable"; }, { once: true });
    badge.src = url.href;
  }
  countPageView();

  for (const key of ["paper", "arxiv", "code"]) {
    const link = document.getElementById(`${key}-link`);
    const href = (config.links?.[key] || "").trim();
    if (!link || !href) continue;
    link.href = href;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.classList.remove("unavailable");
    link.removeAttribute("aria-disabled");
    link.removeAttribute("tabindex");
    link.removeAttribute("title");
  }

  for (const slot of document.querySelectorAll("[data-image]")) {
    const source = config.images?.[slot.dataset.image];
    if (!source) continue;
    const img = new Image();
    img.alt = slot.dataset.alt || "";
    img.loading = slot.dataset.image === "teaser" ? "eager" : "lazy";
    img.decoding = "async";
    img.addEventListener("load", () => {
      slot.querySelector(".media-placeholder")?.remove();
      slot.classList.add("has-media");
    }, { once: true });
    img.addEventListener("error", () => {
      img.remove();
      slot.classList.add("load-error");
    }, { once: true });
    slot.append(img);
    img.src = source;
  }

  for (const slot of document.querySelectorAll("[data-video]")) {
    const source = config.videos?.[slot.dataset.video];
    if (!source) continue;
    const video = document.createElement("video");
    video.controls = true;
    video.playsInline = true;
    video.preload = "metadata";
    video.setAttribute("aria-label", slot.dataset.alt || "Method animation");
    const poster = config.videos?.[`${slot.dataset.video}Poster`];
    if (poster) video.poster = poster;
    video.addEventListener("loadedmetadata", () => {
      slot.querySelector(".media-placeholder")?.remove();
      slot.classList.add("has-media");
    }, { once: true });
    video.addEventListener("error", () => {
      video.remove();
      slot.classList.add("load-error");
    }, { once: true });
    slot.append(video);
    video.src = source;
  }

  const bibtex = (config.bibtex || "").trim();
  const bibtexCode = document.getElementById("bibtex-code");
  bibtexCode.textContent = bibtex;
  const copy = document.getElementById("copy-bibtex");
  const copyIcon = copy.querySelector("[data-copy-icon]");
  const copyStatus = document.getElementById("bibtex-copy-status");
  copy.disabled = !bibtex;
  copy.title = bibtex ? "Copy citation to clipboard" : "BibTeX is not available yet.";
  if (!bibtex) copyStatus.textContent = "BibTeX is not available yet.";
  if (bibtex) {
    let copyResetTimer;
    copy.addEventListener("click", async () => {
      clearTimeout(copyResetTimer);
      try {
        await navigator.clipboard.writeText(bibtex);
        copyIcon.className = "fas fa-check";
        copy.classList.add("is-copied");
        copy.setAttribute("aria-label", "BibTeX copied");
        copy.title = "Copied!";
        copyStatus.textContent = "BibTeX copied to clipboard.";
      } catch {
        const range = document.createRange();
        range.selectNodeContents(document.getElementById("bibtex-code"));
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        copyIcon.className = "fas fa-i-cursor";
        copy.classList.remove("is-copied");
        copy.setAttribute("aria-label", "BibTeX selected");
        copy.title = "Selected. Press Control+C or Command+C to copy.";
        copyStatus.textContent = "BibTeX selected. Press Control+C or Command+C to copy.";
      }
      copyResetTimer = setTimeout(() => {
        copyIcon.className = "fas fa-copy";
        copy.classList.remove("is-copied");
        copy.setAttribute("aria-label", "Copy BibTeX");
        copy.title = "Copy citation to clipboard";
      }, 2000);
    });
  }

  const backToTop = document.querySelector(".back-to-top");
  const syncBackToTop = () => backToTop.classList.toggle("is-inactive", window.scrollY <= 700);
  window.addEventListener("scroll", syncBackToTop, { passive: true });
  syncBackToTop();

  const navigation = document.querySelector(".site-nav");
  const navLinks = [...document.querySelectorAll('.nav-links a[href^="#"]')];
  const sections = navLinks.map(link => document.getElementById(link.hash.slice(1))).filter(Boolean);
  let navigationFrame = 0;
  let activeId;
  const updateNavigation = () => {
    navigationFrame = 0;
    const activationLine = Math.max(
      navigation.getBoundingClientRect().bottom + 16,
      parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0
    );
    let nextId = "";
    // Read current geometry so long sections and late-loading figures stay accurate.
    for (const section of sections) {
      const rect = section.getBoundingClientRect();
      if (rect.height && rect.top <= activationLine + 2) nextId = section.id;
    }
    const scroller = document.scrollingElement || document.documentElement;
    const viewportHeight = document.documentElement.clientHeight;
    const lastSection = sections[sections.length - 1];
    if (scroller.scrollTop > 0 && Math.ceil(scroller.scrollTop + viewportHeight) >= scroller.scrollHeight - 3 &&
        lastSection?.getBoundingClientRect().top < viewportHeight) nextId = lastSection.id;
    if (nextId === activeId) return;
    activeId = nextId;
    navLinks.forEach(link => {
      if (activeId && link.hash === `#${activeId}`) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  };
  const scheduleNavigationUpdate = () => {
    if (!navigationFrame) navigationFrame = requestAnimationFrame(updateNavigation);
  };
  window.addEventListener("scroll", scheduleNavigationUpdate, { passive: true });
  window.addEventListener("resize", scheduleNavigationUpdate, { passive: true });
  window.addEventListener("hashchange", scheduleNavigationUpdate);
  window.addEventListener("pageshow", scheduleNavigationUpdate);
  window.addEventListener("load", scheduleNavigationUpdate);
  document.addEventListener("load", scheduleNavigationUpdate, true);
  if ("ResizeObserver" in window) {
    const observer = new ResizeObserver(scheduleNavigationUpdate);
    [document.body, navigation, ...sections].forEach(element => observer.observe(element));
  }
  document.fonts?.ready.then(scheduleNavigationUpdate);
  scheduleNavigationUpdate();

  const researchDropdown = document.querySelector(".research-dropdown");
  const closeResearch = () => {
    researchDropdown.open = false;
    researchDropdown.querySelector("summary").focus({ preventScroll: true });
  };
  researchDropdown.querySelector(".research-close").addEventListener("click", closeResearch);
  researchDropdown.addEventListener("focusout", event => {
    if (event.relatedTarget && !researchDropdown.contains(event.relatedTarget)) researchDropdown.open = false;
  });
  document.addEventListener("click", event => {
    if (!researchDropdown?.open || !(event.target instanceof Node)) return;
    const selectedLink = event.target instanceof Element && event.target.closest("a[href]");
    if (!researchDropdown.contains(event.target) || selectedLink) researchDropdown.open = false;
  });
  document.addEventListener("keydown", event => {
    if (event.key !== "Escape" || !researchDropdown?.open) return;
    closeResearch();
    event.preventDefault();
  });
})();
