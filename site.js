// Enter survey percentages (0–100) here after the fair, then set published to true.
const fairSurvey = {
  published: true,
  responses: 2,
  results: [
    {label: "$90 or more", percent: 0},
    {label: "Fresh in top two", percent: 100},
    {label: "Most-chosen ad", percent: 100}
  ]
};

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

const player = document.querySelector("#kitchen-film");
const playOverlay = document.querySelector(".film-play");
if (location.protocol === "file:") {
  const captions = document.querySelector("#local-captions").textContent.trim();
  player.querySelector("track").src = URL.createObjectURL(new Blob([captions + "\n"], {type: "text/vtt"}));
}
if (location.hostname === "origin-kitchen.ryan4057.chatgpt.site") {
  // Use the range-enabled public copy for immediate seeking.
  const source = player.querySelector(matchMedia("(max-width: 740px)").matches ? "source[media]" : "source:not([media])");
  player.crossOrigin = "anonymous";
  player.src = new URL(source.getAttribute("src"), "https://ram4057.github.io/origin-kitchen/").href;
  player.addEventListener("error", () => { player.src = source.src; }, {once: true});
}
playOverlay.hidden = false;
playOverlay.addEventListener("click", () => {
  player.play().catch(() => { playOverlay.hidden = true; });
});
player.addEventListener("play", () => { playOverlay.hidden = true; });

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
    preview.alt = link.dataset.previewAlt;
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

const resultLabels = fairSurvey.results.map(row => row.label);
const resultValues = fairSurvey.results.map(row => row.percent);
document.querySelector("#results-pending").hidden = fairSurvey.published;
document.querySelector("#chart-values").textContent = fairSurvey.results.map(row => row.label + ": " + row.percent + "%").join(" · ");
document.querySelector("#chart-source").textContent = "Source: Origin Kitchen Marketing Fair survey, " + fairSurvey.responses + " responses so far.";

function drawSurveyChart() {
  new Chart(document.querySelector("#fair-chart"), {
    type: "bar",
    data: {
      labels: resultLabels,
      datasets: [{label: "Share of respondents (%)", data: resultValues, backgroundColor: "#1f3d43"}]
    },
    options: {
      animation: false, responsive: true, maintainAspectRatio: false,
      plugins: {legend: {display: false}, title: {display: true, text: "Share of responses by survey question"}},
      scales: {
        x: {title: {display: true, text: "Survey question"}, ticks: {autoSkip: false}},
        y: {min: 0, max: 100, title: {display: true, text: "Respondents (%)"}}
      }
    }
  });
}
function loadChartScript(src, onError) {
  const script = document.createElement("script");
  script.src = src;
  script.onload = drawSurveyChart;
  script.onerror = onError;
  document.head.append(script);
}
function loadLocalChart() {
  loadChartScript("vendor/chart.umd.min.js", () => {
    document.querySelector(".chart-frame").hidden = true;
  });
}
if (location.protocol === "file:") loadLocalChart();
else loadChartScript("https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.5.0/chart.umd.min.js", loadLocalChart);
