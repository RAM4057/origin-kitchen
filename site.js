const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const nearbyGalleries = new IntersectionObserver((entries, observer) => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    for (const image of entry.target.querySelectorAll("img[loading='lazy']")) image.loading = "eager";
    observer.unobserve(entry.target);
  }
}, { rootMargin: "180px 0px" });

for (const rail of document.querySelectorAll("[data-rail]")) {
  const track = rail.querySelector(".rail-track");
  const controls = rail.querySelector(".rail-controls");
  const previous = rail.querySelector("[data-direction='-1']");
  const next = rail.querySelector("[data-direction='1']");
  const status = rail.querySelector(".rail-status");
  const cards = Array.from(track.children);

  function updateRail() {
    const end = track.scrollWidth - track.clientWidth;
    previous.disabled = track.scrollLeft <= 1;
    next.disabled = track.scrollLeft >= end - 1;
    controls.hidden = end <= 1;

    const visible = cards.filter((card) => {
      const left = card.offsetLeft - track.scrollLeft;
      return left >= -2 && left + card.offsetWidth <= track.clientWidth + 2;
    });
    if (!visible.length) return;
    const first = cards.indexOf(visible[0]) + 1;
    const last = cards.indexOf(visible[visible.length - 1]) + 1;
    status.textContent = (first === last ? first : first + "–" + last) + " of " + cards.length;
  }

  for (const button of [previous, next]) {
    button.addEventListener("click", () => {
      const step = cards[1].offsetLeft - cards[0].offsetLeft;
      track.scrollBy({
        left: step * Number(button.dataset.direction),
        behavior: reducedMotion.matches ? "instant" : "smooth",
      });
      updateRail();
    });
  }

  track.addEventListener("scroll", updateRail, { passive: true });
  new ResizeObserver(updateRail).observe(track);
  if (track.querySelector("img")) nearbyGalleries.observe(track);
  updateRail();
}

const menus = document.querySelectorAll(".nav-dropdown");
for (const menu of menus) {
  const summary = menu.querySelector("summary");
  let openedByHover = false;
  menu.addEventListener("pointerenter", (event) => {
    if (event.pointerType !== "mouse" || menu.open) return;
    openedByHover = true;
    menu.open = true;
  });
  menu.addEventListener("pointerleave", (event) => {
    if (event.pointerType === "mouse" && openedByHover && !menu.contains(document.activeElement)) menu.open = false;
  });
  menu.addEventListener("toggle", () => {
    if (!menu.open) openedByHover = false;
  });
  summary.addEventListener("click", (event) => {
    if (!event.detail || !openedByHover || !menu.open) return;
    event.preventDefault();
    openedByHover = false;
  });
  menu.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !menu.open) return;
    menu.open = false;
    summary.focus();
  });
  menu.addEventListener("focusout", (event) => {
    if (!menu.contains(event.relatedTarget) && !menu.matches(":hover")) menu.open = false;
  });
}
document.addEventListener("click", (event) => {
  for (const menu of menus) {
    if (!menu.contains(event.target) || event.target.closest(".nav-menu a")) menu.open = false;
  }
});

const mobileMenu = document.querySelector(".mobile-menu");
const credit = document.querySelector(".credit");
for (const details of [mobileMenu, credit]) {
  document.addEventListener("click", (event) => {
    if (!details.contains(event.target) || event.target.closest(".nav-menu a")) details.open = false;
  });
  details.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && details.open) {
      details.open = false;
      details.querySelector("summary").focus();
    }
  });
}

const filmLink = document.querySelector(".film-launch");
filmLink.addEventListener("click", (event) => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  const frame = filmLink.parentElement;
  const player = document.createElement("video");
  player.controls = true;
  player.playsInline = true;
  player.preload = "none";
  player.tabIndex = 0;
  player.setAttribute("aria-label", "From our kitchen, the Origin Kitchen film");
  player.poster = filmLink.querySelector("img").src;
  const filmPath = matchMedia("(max-width: 740px)").matches ? filmLink.dataset.mobileSrc : filmLink.getAttribute("href");
  const localFilm = new URL(filmPath, document.baseURI).href;
  // GitHub Pages supports byte ranges, so the Codex player can seek as soon as playback starts.
  if (location.hostname === "origin-kitchen.ryan4057.chatgpt.site") {
    player.crossOrigin = "anonymous";
    player.src = new URL(filmPath, "https://ram4057.github.io/origin-kitchen/").href;
  } else {
    player.src = localFilm;
  }

  const track = document.createElement("track");
  track.kind = "captions";
  track.label = "English";
  track.srclang = "en";
  if (location.protocol === "file:") {
    // Local-file browsers restrict external caption tracks. Use the same VTT from this document.
    const vtt = document.querySelector("#local-captions").textContent.trim();
    track.src = URL.createObjectURL(new Blob([vtt + "\n"], { type: "text/vtt" }));
  } else {
    track.src = "media/animated-en.vtt";
  }
  player.append(track);
  const oldError = frame.querySelector(".film-error");
  if (oldError) oldError.remove();
  filmLink.hidden = true;
  frame.append(player);
  player.focus({ preventScroll: true });
  player.addEventListener("error", () => {
    if (player.src !== localFilm) {
      player.src = localFilm;
      player.play().catch(() => {});
      return;
    }
    player.remove();
    filmLink.hidden = false;
    const message = document.createElement("p");
    message.className = "film-error";
    message.setAttribute("role", "status");
    message.append("Playback was interrupted. ");
    const direct = document.createElement("a");
    direct.href = player.src;
    direct.textContent = "Open the film";
    message.append(direct);
    frame.append(message);
    filmLink.focus({ preventScroll: true });
  });
  player.play().catch(() => {
    // Browsers with playback restrictions leave the native Play control available.
  });
});

const shareUrl = ["https:", "http:"].includes(location.protocol) && !["127.0.0.1", "localhost"].includes(location.hostname)
  ? new URL(location.pathname, location.origin).href
  : "https://ram4057.github.io/origin-kitchen/";
const facebookShare = new URL("https://www.facebook.com/sharer/sharer.php");
facebookShare.searchParams.set("u", shareUrl);
document.querySelector("#facebook-share").href = facebookShare.href;
const copyLink = document.querySelector("#copy-link");
const shareResult = document.querySelector(".share-result");
copyLink.hidden = false;
copyLink.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(shareUrl);
    shareResult.textContent = "Link copied.";
  } catch {
    shareResult.textContent = shareUrl;
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(shareResult);
    selection.removeAllRanges();
    selection.addRange(range);
  }
});

for (const menu of menus) {
  const preview = menu.querySelector(".menu-preview");
  const links = menu.querySelectorAll("[data-preview]");
  function show(link) {
    preview.src = link.dataset.preview;
    preview.hidden = false;
  }
  menu.addEventListener("toggle", () => {
    if (menu.open) show(links[0]);
  });
  for (const link of links) {
    link.addEventListener("pointerenter", () => show(link));
    link.addEventListener("focus", () => show(link));
  }
}

const choices = document.querySelector(".story-choices");
const tabs = Array.from(choices.querySelectorAll("button"));
choices.setAttribute("role", "tablist");
choices.setAttribute("aria-orientation", "vertical");
function showChapter(selected) {
  for (const tab of tabs) {
    const active = tab === selected;
    tab.setAttribute("aria-selected", String(active));
    tab.tabIndex = active ? 0 : -1;
    document.getElementById(tab.getAttribute("aria-controls")).hidden = !active;
  }
}
tabs.forEach((tab, index) => {
  tab.setAttribute("role", "tab");
  const panel = document.getElementById(tab.getAttribute("aria-controls"));
  panel.setAttribute("role", "tabpanel");
  panel.setAttribute("aria-labelledby", tab.id);
  panel.tabIndex = 0;
  tab.addEventListener("pointerenter", event => {
    if (event.pointerType === "mouse") showChapter(tab);
  });
  tab.addEventListener("click", () => showChapter(tab));
  tab.addEventListener("focus", () => showChapter(tab));
  tab.addEventListener("keydown", event => {
    const moves = {ArrowDown: (index + 1) % tabs.length, ArrowUp: (index + tabs.length - 1) % tabs.length, Home: 0, End: tabs.length - 1};
    if (!(event.key in moves)) return;
    event.preventDefault();
    tabs[moves[event.key]].focus();
  });
});
function chapterFor(hash) { return hash === "#sourcing" ? tabs[1] : tabs[0]; }
showChapter(chapterFor(location.hash));
choices.hidden = false;
document.addEventListener("click", event => {
  const hash = event.target.closest('a[href="#story"], a[href="#sourcing"]')?.hash;
  if (hash) showChapter(chapterFor(hash));
});
window.addEventListener("hashchange", () => {
  if (["#story", "#sourcing"].includes(location.hash)) showChapter(chapterFor(location.hash));
});

const signup = document.querySelector("#signup");
if (["ram4057.github.io", "origin-kitchen.ryan4057.chatgpt.site"].includes(location.hostname)) {
  signup.hidden = false;
  document.querySelector("#signup-online").hidden = true;
}
signup.addEventListener("submit", async event => {
  event.preventDefault();
  const button = signup.querySelector("button");
  if (button.disabled) return;
  button.disabled = true;
  const status = signup.querySelector(".signup-status");
  status.textContent = "Saving…";
  try {
    const response = await fetch(signup.action, {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify(Object.fromEntries(new FormData(signup))),
      signal: AbortSignal.timeout(15000)
    });
    if (response.ok) {
      signup.reset();
      status.textContent = "Thanks for signing up for Kitchen notes.";
    } else if (response.status === 429) {
      status.textContent = "Please wait a minute and try again.";
    } else {
      throw new Error("Signup unavailable");
    }
  } catch {
    status.textContent = "We couldn’t save your signup. Please try again.";
  } finally {
    button.disabled = false;
  }
});
