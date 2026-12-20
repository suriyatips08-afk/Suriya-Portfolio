"use strict";

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const root = document.documentElement;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const wrap = (v, n) => ((v % n) + n) % n;
const pad = (n) => String(n).padStart(2, "0");
const uri = (path) => window.portfolioMedia?.[path] || path;
const buttonState = (button, active) => button.setAttribute("aria-pressed", String(active));
const appear = (el) => {
  if (!reduced.matches)
    el.animate(
      [
        { opacity: 0.3, transform: "translateY(14px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 480, easing: "cubic-bezier(.2,.9,.2,1)" },
    );
};
const prefs = {
  get(key) {
    try {
      return localStorage.getItem("suriya-" + key);
    } catch {
      return null;
    }
  },
  set(key, val) {
    try {
      localStorage.setItem("suriya-" + key, val);
    } catch {}
  },
};
const clock = new Intl.DateTimeFormat("en-US", {
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
  timeZone: "Asia/Kolkata",
});
function updateTime() {
  const text = clock.format(new Date());
  if ($("#clock").textContent !== text) $("#clock").textContent = text;
}
updateTime();
setInterval(updateTime, 10000);
function setTheme(mode) {
  root.dataset.theme = mode;
  $("#theme").setAttribute("aria-label", "Switch to " + (mode === "dark" ? "light" : "dark") + " mode");
  $('meta[name="theme-color"]').content = mode === "dark" ? "#111213" : "#f7f7f4";
}
setTheme(root.dataset.theme || "light");
$("#theme").onclick = () => {
  setTheme(root.dataset.theme === "dark" ? "light" : "dark");
  prefs.set("theme", root.dataset.theme);
};

// Optional short synthesized sounds. No audio device is opened before opt-in.
let audioCtx,
  soundOn = false;
function chime(freq = 440, duration = 0.13, delay = 0, slide = 1.12, gain = 0.04) {
  if (!soundOn || !audioCtx || document.hidden) return;
  const now = audioCtx.currentTime + delay,
    osc = audioCtx.createOscillator(),
    amp = audioCtx.createGain();
  osc.frequency.setValueAtTime(freq, now);
  osc.frequency.exponentialRampToValueAtTime(freq * slide, now + duration * 0.65);
  amp.gain.setValueAtTime(0.001, now);
  amp.gain.exponentialRampToValueAtTime(gain, now + 0.01);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(amp).connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + duration);
}
$(".sound").onclick = () => {
  try {
    audioCtx ??= new (window.AudioContext || window.webkitAudioContext)();
    audioCtx.resume();
    soundOn = !soundOn;
    buttonState($(".sound"), soundOn);
    $(".sound-label").textContent = soundOn ? "Sound on" : "Sound off";
    if (soundOn) [392, 523, 784].forEach((n, i) => chime(n, 0.27, i * 0.065, 1));
  } catch {
    $(".sound-label").textContent = "Audio unavailable";
  }
};
document.addEventListener("click", (e) => {
  if (e.target.closest("button:not(.sound),a")) chime(680, 0.085, 0, 0.78, 0.021);
});

const menu = $("#menu"),
  commands = $("#commands"),
  project = $("#project"),
  viewer = $("#viewer");
$("#nav-toggle").onclick = () => menu.showModal();
$$("#menu a").forEach((el) => el.addEventListener("click", () => menu.close()));
document.addEventListener("click", (event) => {
  const close = event.target.closest("[data-close]");
  if (close) close.closest("dialog").close();
  if (event.target.tagName === "DIALOG") {
    const r = event.target.getBoundingClientRect();
    if (
      event.clientX < r.left ||
      event.clientX > r.right ||
      event.clientY < r.top ||
      event.clientY > r.bottom
    )
      event.target.close();
  }
});
const projectOrder = [...projects].sort((a, b) => categoriesRank(a) - categoriesRank(b));
function categoriesRank(p) {
  return ["UI/UX", "GAME DESIGN", "MOTION & CINEMATIC"].indexOf(p.discipline);
}
const bySlug = (slug) => projects.find((p) => p.slug === slug);
const cardCover = (p) =>
  uri(
    { "paypal-redesign": "media/paypal-frame.webp", "sanamahis-blade": "media/sanamahi/world-01.webp" }[
      p.slug
    ] || p.image,
  );
const fullAlt = (p) =>
  ({
    "paypal-redesign": "The PayPal mobile dashboard in the redesign walkthrough",
    "sanamahis-blade": "A misty forest clearing in Sanamahi’s Blade",
  })[p.slug] || p.imageAlt;

// Circular carousel. The current position is continuous, so swiping can interrupt a slide.
const work = $("#work"),
  stageWork = $(".stage-work"),
  rail = $(".rail"),
  track = $(".track"),
  indexList = $("#project-index");
const categoryNames = ["All", "UI/UX", "Game design", "Motion & cinematic"];
const categories = [filters[0], filters[2], filters[1], filters[3]];
let filter = 0,
  showIndex = false,
  selected = [],
  tiles = [],
  pos = 0,
  destination = 0,
  step = 1,
  frame = 0,
  gesture = null,
  skipClick = false;
$(".filters").innerHTML = categoryNames
  .map((name, i) => `<button aria-pressed="${i === 0}">${name}</button>`)
  .join("");
$$(".filters button").forEach(
  (b, i) =>
    (b.onclick = () => {
      filter = i;
      renderWork();
    }),
);
$("#list").onclick = () => {
  showIndex = true;
  renderWork();
};
$("#gallery").onclick = () => {
  showIndex = false;
  renderWork();
};
const projectLabel = (p) => "Open " + p.title + " case study";
function renderWork() {
  cancelAnimationFrame(frame);
  frame = 0;
  pos = destination = 0;
  gesture = null;
  selected = projectOrder.filter((p) => filter === 0 || p.discipline === categories[filter]);
  $$(".filters button").forEach((b, i) => buttonState(b, i === filter));
  buttonState($("#list"), showIndex);
  buttonState($("#gallery"), !showIndex);
  stageWork.hidden = showIndex;
  indexList.hidden = !showIndex;
  track.hidden = $(".pager").hidden = showIndex || selected.length === 1;
  if (showIndex) {
    rail.replaceChildren();
    indexList.innerHTML = selected
      .map(
        (p) =>
          `<button class="row" data-project="${p.slug}" aria-label="${projectLabel(p)}" data-pointer="View"><img src="${cardCover(p)}" alt=""><strong>${p.title}</strong><small>${p.type}</small><span>${p.year}</span></button>`,
      )
      .join("");
    bindProjectTriggers(indexList);
    appear(indexList);
    return;
  }
  const display = selected.length > 1 && selected.length < 4 ? selected.concat(selected) : selected;
  rail.innerHTML = display
    .map((p) => {
      const projectFileCta =
        p.slug === "paypal-redesign" && p.externalUrl
          ? `<a class="card-external project-file-cta" href="${uri(p.externalUrl)}" target="_blank" rel="noopener noreferrer">${p.externalLabel || "Open project file"}</a>`
          : "";
      const caseStudyCta =
        p.slug === "paypal-redesign" && p.cardCtaUrl
          ? `<a class="card-external case-study-cta" href="${p.cardCtaUrl}" target="_blank" rel="noopener noreferrer">${p.cardCtaLabel || "View case study"}</a>`
          : "";
      return `<article class="tile" data-pointer="View">
        <button class="tile-open" type="button" data-project="${p.slug}" aria-label="${projectLabel(p)}">
          <span class="card-img ${p.slug}"><img src="${cardCover(p)}" alt="${fullAlt(p)}" draggable="false"></span>
          <span class="caption"><span><strong>${p.title}</strong><small>${p.type}</small></span><span>${p.year}</span></span>
        </button>
        ${projectFileCta || caseStudyCta ? `<div class="card-actions">${projectFileCta}${caseStudyCta}</div>` : ""}
      </article>`;
    })
    .join("");
  tiles = $$(".tile", rail);
  bindProjectTriggers(rail);
  track.innerHTML = selected.map((p) => `<button aria-label="Show ${p.title}"></button>`).join("");
  $$("button", track).forEach(
    (b, i) =>
      (b.onclick = () => {
        const n = selected.length;
        slide(wrap(i - destination + n / 2, n) - n / 2);
      }),
  );
  tiles.forEach((t) => {
    t.onpointermove = (e) => {
      if (e.pointerType !== "mouse" || gesture || reduced.matches) return;
      const r = t.getBoundingClientRect(),
        x = (e.clientX - r.left) / r.width,
        y = (e.clientY - r.top) / r.height;
      t.style.setProperty("--px", x * 100 + "%");
      t.style.setProperty("--py", y * 100 + "%");
      t.style.setProperty("--rx", (x - 0.5) * 8 + "deg");
      t.style.setProperty("--ry", (0.5 - y) * 7 + "deg");
    };
    t.onpointerleave = () => {
      t.style.setProperty("--rx", "0deg");
      t.style.setProperty("--ry", "0deg");
    };
  });
  sizeRail();
  updatePage();
  appear(rail);
}
function sizeRail() {
  if (showIndex || !tiles.length) return;
  step = tiles[0].offsetWidth + parseFloat(getComputedStyle(rail).columnGap);
  paintRail();
}
function paintRail() {
  tiles.forEach((tile, i) => {
    const delta = tiles.length === 1 ? 0 : wrap(i - pos + 1.25, tiles.length) - 1.25;
    const dx = delta * step - tile.offsetLeft;
    const bank = reduced.matches ? 0 : clamp(destination - pos, -1, 1);
    tile.style.transform = `translate3d(${dx}px,0,0) rotateY(${bank * -5}deg) scale(${1 - Math.abs(bank) * 0.035})`;
    tile.style.setProperty("--cx", (reduced.matches ? 0 : clamp(-delta * 3.5, -4, 4)) + "%");
    const active = delta >= -0.5 && delta < 0.5;
    const openButton = $(".tile-open", tile);
    const projectFileLink = $(".project-file-cta", tile);
    const caseStudyLink = $(".case-study-cta", tile);
    if (openButton) openButton.tabIndex = active ? 0 : -1;
    if (projectFileLink) projectFileLink.tabIndex = active ? 0 : -1;
    if (caseStudyLink) caseStudyLink.tabIndex = active ? 0 : -1;
    tile.setAttribute("aria-hidden", String(delta <= -0.96 || delta > 1.94));
  });
}
function updatePage() {
  const at = wrap(Math.round(destination), selected.length);
  $("#position").innerHTML = `${pad(at + 1)} <span>/ ${pad(selected.length)}</span>`;
  $$("button", track).forEach((b, i) => buttonState(b, i === at));
}
function animateSlide() {
  frame = 0;
  if (gesture) return;
  pos += (destination - pos) * 0.14;
  if (Math.abs(pos - destination) < 0.001 || reduced.matches) pos = destination;
  paintRail();
  if (pos !== destination) frame = requestAnimationFrame(animateSlide);
}
function slide(shift) {
  if (selected.length < 2 || showIndex) return;
  destination += shift;
  updatePage();
  if (!frame) frame = requestAnimationFrame(animateSlide);
}
$(".pager .prev").onclick = () => slide(-1);
$(".pager .next").onclick = () => slide(1);
stageWork.onkeydown = (e) => {
  if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
    e.preventDefault();
    stageWork.focus({ preventScroll: true });
    slide(e.key === "ArrowRight" ? 1 : -1);
  }
};
stageWork.onpointerdown = (e) => {
  if (e.button !== 0 || selected.length === 1 || !e.isPrimary) return;
  gesture = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    last: e.clientX,
    t: e.timeStamp,
    start: pos,
    velocity: 0,
    moved: false,
  };
  skipClick = false;
};
stageWork.onpointermove = (e) => {
  const g = gesture;
  if (!g || g.id !== e.pointerId) return;
  const dist = e.clientX - g.x;
  if (!g.moved) {
    if (Math.abs(dist) < 7) return;
    if (Math.abs(dist) < Math.abs(e.clientY - g.y)) {
      gesture = null;
      animateSlide();
      return;
    }
    g.moved = true;
    stageWork.setPointerCapture(g.id);
    root.classList.add("swiping");
  }
  pos = g.start - dist / step;
  g.velocity = 0.42 * g.velocity + (0.58 * (g.last - e.clientX)) / Math.max(e.timeStamp - g.t, 1);
  g.t = e.timeStamp;
  g.last = e.clientX;
  paintRail();
};
function endGesture(e) {
  const g = gesture;
  if (!g || g.id !== e.pointerId) return;
  gesture = null;
  root.classList.remove("swiping");
  if (g.moved) {
    skipClick = true;
    setTimeout(() => (skipClick = false), 60);
    const velocity = e.timeStamp - g.t < 110 ? g.velocity : 0;
    const d = pos - g.start;
    const target = Math.round(pos + clamp((velocity * 155) / step, -0.85, 0.85));
    const minShift = Math.abs(d) > 0.15 && target === Math.round(g.start) ? Math.sign(d) : 0;
    destination = target + minShift;
  }
  updatePage();
  if (!frame) frame = requestAnimationFrame(animateSlide);
}
window.addEventListener("pointerup", endGesture);
window.addEventListener("pointercancel", endGesture);
// Keep a click or tap on an adjacent card from moving the page horizontally.
rail.addEventListener("dragstart", (event) => event.preventDefault());
let wheelLock = 0;
stageWork.addEventListener(
  "wheel",
  (e) => {
    if (selected.length <= 1 || Math.abs(e.deltaX) < Math.abs(e.deltaY) || Math.abs(e.deltaX) < 2) return;
    e.preventDefault();
    if (performance.now() > wheelLock) {
      slide(Math.sign(e.deltaX));
      wheelLock = performance.now() + 480;
    }
  },
  { passive: false },
);
window.addEventListener("resize", sizeRail);
renderWork();

// Cases, video and full-screen image viewer
let currentProject, pictureIndex;
const closeButton = (label) =>
  `<button class="icon-btn" data-close aria-label="${label}"><svg aria-hidden="true"><use href="#cross"/></svg></button>`;
function bindProjectTriggers(scope) {
  $$("[data-project]", scope).forEach((button) => {
    button.addEventListener("click", (event) => {
      if (skipClick) {
        event.preventDefault();
        return;
      }
      event.preventDefault();
      openCase(button.dataset.project);
    });
  });
}
function openCase(slug) {
  const p = (currentProject = bySlug(slug));
  const i = projectOrder.indexOf(p),
    previous = projectOrder[wrap(i - 1, projectOrder.length)],
    next = projectOrder[wrap(i + 1, projectOrder.length)];
  const art = p.video
    ? `<video controls playsinline preload="none" poster="${uri(p.image)}" aria-label="${p.title} video" src="${uri(p.video)}"></video><button class="play-overlay" aria-label="Play ${p.title} video"></button>`
    : `<img src="${uri(p.image)}" alt="${p.imageAlt}">`;
  const gallery =
    p.gallery
      ?.map(
        (pic, k) =>
          `<button data-pic="${k}" aria-label="Enlarge ${pic.alt}"><img src="${uri(pic.src)}" alt="${pic.alt}" loading="lazy"></button>`,
      )
      .join("") || "";
  project.innerHTML = `<div class="case-top"><span>${p.type}</span><button data-close aria-label="Close case study">Close <svg aria-hidden="true"><use href="#cross"/></svg></button></div>
  <article class="case-main"><h2 id="case-title">${p.title}<em>.</em></h2>
    <p class="case-summary">${p.summary}</p><div class="case-art ${p.slug}">${art}</div>
    <div class="case-info">
      <dl class="facts"><div><dt>Role</dt><dd>${p.role}</dd></div><div><dt>Year</dt><dd>${p.year}</dd></div><div><dt>Tools</dt><dd>${p.tools.join(", ")}</dd></div></dl>
      <div class="narrative"><h3>The challenge</h3><p>${p.challenge}</p><h3>The approach</h3><p>${p.solution}</p>
      ${p.externalUrl ? `<a class="pill" target="_blank" rel="noopener" href="${uri(p.externalUrl)}">${p.externalLabel}</a>` : ""}</div>
    </div><div class="case-pics">${gallery}</div>
    <nav class="case-nav"><button data-project="${previous.slug}"><small>Previous project</small>${previous.title}</button><button data-project="${next.slug}"><small>Next project</small>${next.title}</button></nav>
  </article>`;
  bindProjectTriggers(project);
  if (p.video) {
    const video = $("video", project),
      play = $(".play-overlay", project);
    play.onclick = () => {
      video.play().catch(() => {
        play.hidden = true;
      });
    };
    video.onplay = () => (play.hidden = true);
    video.onerror = () => {
      play.hidden = true;
      const notice = document.createElement("p");
      notice.className = "video-unavailable";
      notice.setAttribute("role", "status");
      notice.textContent = "Video preview is temporarily unavailable. Please check back soon.";
      video.replaceWith(notice);
    };
    video.onended = () => (play.hidden = false);
  }
  if (!project.open) project.showModal();
  project.scrollTop = 0;
  $("[data-close]", project).focus({ preventScroll: true });
  appear($(".case-main", project));
}
project.addEventListener("close", () => {
  if (!project.open) project.replaceChildren();
});
document.addEventListener("click", (event) => {
  const img = event.target.closest("[data-pic]");
  if (img) showPicture(+img.dataset.pic);
});
function showPicture(i) {
  $("video", project)?.pause();
  const pics = currentProject.gallery;
  pictureIndex = wrap(i, pics.length);
  const p = pics[pictureIndex];
  if (!viewer.open) {
    viewer.innerHTML =
      closeButton("Close image") +
      `<img alt=""><div class="inline"><button class="circle prev" aria-label="Previous image"></button><span></span><button class="circle next" aria-label="Next image"></button></div>`;
    $(".prev", viewer).onclick = () => showPicture(pictureIndex - 1);
    $(".next", viewer).onclick = () => showPicture(pictureIndex + 1);
    $(".inline", viewer).hidden = pics.length < 2;
    viewer.showModal();
  }
  $("img", viewer).src = uri(p.src);
  $("img", viewer).alt = p.alt;
  $("span", viewer).textContent = `${pictureIndex + 1} / ${pics.length}`;
  appear($("img", viewer));
}
viewer.onkeydown = (e) => {
  if (e.key === "ArrowRight" || e.key === "ArrowLeft")
    showPicture(pictureIndex + (e.key === "ArrowRight" ? 1 : -1));
};
let swipeStart;
viewer.ontouchstart = (e) => (swipeStart = e.touches[0].clientX);
viewer.ontouchend = (e) => {
  const d = swipeStart - e.changedTouches[0].clientX;
  if (Math.abs(d) > 50) showPicture(pictureIndex + Math.sign(d));
};

$(".bio").textContent = owner.introduction;
$("blockquote").textContent = owner.philosophy;
$("#timeline").innerHTML = experience
  .map((x) => `<li><small>${x.date}</small><h4>${x.title}</h4><p>${x.organization}</p></li>`)
  .join("");
$("#education").innerHTML =
  `<small>${education.status}</small><h4>${education.qualification}</h4><p>${education.institution} · ${education.location}</p>`;
$("#disciplines").innerHTML = disciplines.map((x) => `<button>${x.label}</button>`).join("");
function selectPractice(i) {
  const d = disciplines[i],
    detail = $("#skill-detail");
  $$("#disciplines button").forEach((button, k) => buttonState(button, k === i));
  detail.innerHTML = `<p>${d.description}</p>
    <div class="tags">${d.skills.map((s) => `<span>${s}</span>`).join("")}</div>
    ${d.id !== "tools" ? `<h4>Tools</h4>${d.tools.join(" · ")}` : ""}
    ${d.projectSlugs.length ? `<h4>Related work</h4><div class="related">${d.projectSlugs.map((s) => `<button data-project="${s}">${bySlug(s).title}</button>`).join("")}</div>` : ""}`;
  appear(detail);
}
$$("#disciplines button").forEach((b, i) => (b.onclick = () => selectPractice(i)));
selectPractice(0);
$(".all-skills>div").innerHTML = disciplines
  .map((d) => `<div><h3>${d.label}</h3>${d.skills.map((s) => `<p>${s}</p>`).join("")}</div>`)
  .join("");

// Keyboard search and direct navigation
const search = $("#commands input");
const choices = [
  ...[
    ["Selected work", "work"],
    ["About", "about"],
    ["Skills", "skills"],
    ["Interaction lab", "lab"],
    ["Contact", "contact"],
  ].map(([title, id]) => ({ title, type: "Section", run: () => (location.hash = id) })),
  ...projectOrder.map((p) => ({ title: p.title, type: "Project", run: () => openCase(p.slug) })),
  { title: "Open résumé PDF", type: "Document", run: () => $(".resume").click() },
];
let matchIndex = 0;
function showCommands() {
  menu.close();
  search.value = "";
  refreshResults();
  commands.showModal();
  search.focus();
}
function refreshResults() {
  const visible = choices.filter((c) =>
    (c.title + " " + c.type)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .includes(
        search.value
          .trim()
          .toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, ""),
      ),
  );
  matchIndex = 0;
  $("#results").innerHTML =
    visible
      .map((c, k) => `<button class="${k === 0 ? "active" : ""}">${c.title}<small>${c.type}</small></button>`)
      .join("") || "<p>No matching sections or projects.</p>";
  $$("#results button").forEach(
    (b, k) =>
      (b.onclick = () => {
        commands.close();
        visible[k].run();
      }),
  );
}
$$("[data-command]").forEach((b) => (b.onclick = showCommands));
search.oninput = refreshResults;
search.onkeydown = (e) => {
  const buttons = $$("#results button");
  if (!buttons.length) return;
  if (e.key === "Enter") {
    e.preventDefault();
    buttons[matchIndex].click();
  }
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault();
    matchIndex = wrap(matchIndex + (e.key === "ArrowDown" ? 1 : -1), buttons.length);
    buttons.forEach((b, i) => b.classList.toggle("active", matchIndex === i));
    buttons[matchIndex].scrollIntoView({ block: "nearest" });
  }
};
document.addEventListener("keydown", (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    if (commands.open) commands.close();
    else if (!project.open) showCommands();
  }
});

// Experiments
const tabs = $$(".lab-tabs button"),
  panels = $$(".lab-panel");
tabs.forEach(
  (t, i) =>
    (t.onclick = () => {
      if (i !== 2) resetGame();
      tabs.forEach((b, j) => {
        buttonState(b, i === j);
        panels[j].hidden = i !== j;
      });
      appear(panels[i]);
      if (i === 0) startField();
      else stopField();
    }),
);
const canvas = $("#field"),
  ctx = canvas.getContext("2d"),
  density = $("#density");
let fw = 0,
  fh = 0,
  fx = 0.5,
  fy = 0.5,
  tx = 0.5,
  ty = 0.5,
  fieldLive = false,
  fieldFrame = 0,
  manual = false;
function resizeField() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  fw = canvas.clientWidth;
  fh = canvas.clientHeight;
  canvas.width = fw * dpr;
  canvas.height = fh * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawLines();
}
function drawLines() {
  if (!fw) return;
  const gap = Math.max(4, Math.min(fh, fw) / (density.value * 11));
  const r = Math.min(fw * 0.4, fh * 0.52),
    cx = fw * fx,
    cy = fh * fy;
  ctx.clearRect(0, 0, fw, fh);
  ctx.lineWidth = 1.3;
  ctx.strokeStyle = "#fcfcff";
  ctx.beginPath();
  for (let y = -gap; y <= fh + gap; y += gap) {
    for (let x = -3; x < fw + 6; x += 4) {
      const dx = x - cx,
        dy = y - cy,
        l = Math.hypot(dx, dy) / r;
      const amount = Math.max(0, 1 - l * l);
      const turn = amount * amount * 1.4;
      const mx = cx + (dx * Math.cos(turn) - dy * Math.sin(turn)) * (1 + 0.32 * amount);
      const my = cy + (dy * Math.cos(turn) + dx * Math.sin(turn)) * (1 + 0.32 * amount);
      if (x < 0) ctx.moveTo(mx, my);
      else ctx.lineTo(mx, my);
    }
  }
  ctx.stroke();
}
function animateField(t) {
  fieldFrame = 0;
  if (!fieldLive) return;
  if (!manual && !reduced.matches) {
    tx = 0.5 + 0.19 * Math.sin(t * 0.0008);
    ty = 0.5 + 0.14 * Math.cos(t * 0.0012);
  }
  fx += (tx - fx) * (reduced.matches ? 1 : 0.12);
  fy += (ty - fy) * (reduced.matches ? 1 : 0.12);
  drawLines();
  if (!reduced.matches) fieldFrame = requestAnimationFrame(animateField);
}
function startField() {
  if (!fw || !fh) resizeField();
  fieldLive = true;
  if (!fieldFrame) animateField(performance.now());
}
function stopField() {
  fieldLive = false;
  if (fieldFrame) cancelAnimationFrame(fieldFrame);
  fieldFrame = 0;
}
if ("IntersectionObserver" in window) {
  const fieldObserver = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) startField();
    else stopField();
  });
  fieldObserver.observe(canvas);
} else {
  startField();
}
window.addEventListener("resize", resizeField);
canvas.onpointermove = (e) => {
  if (!fw || !fh) resizeField();
  const r = canvas.getBoundingClientRect();
  tx = clamp((e.clientX - r.left) / Math.max(r.width, 1), 0, 1);
  ty = clamp((e.clientY - r.top) / Math.max(r.height, 1), 0, 1);
  manual = true;
  if (!fieldFrame) animateField(e.timeStamp);
};
canvas.onpointerleave = () => (manual = false);
density.oninput = () => {
  density.nextElementSibling.value = density.value;
  drawLines();
};
$("#reset-field").onclick = () => {
  density.value = 5;
  tx = ty = fx = fy = 0.5;
  manual = false;
  density.oninput();
};
const quiet = $("#quiet"),
  notes = $("#notes"),
  save = $("#save");
function setPrefs(saved = false) {
  $(".studio").classList.toggle("calm", quiet.checked);
  $("#context").hidden = !notes.checked;
  save.textContent = saved ? "Preferences saved" : "Save preferences";
}
quiet.onchange = notes.onchange = () => setPrefs();
save.onclick = () => {
  prefs.set("demo", JSON.stringify([quiet.checked, notes.checked]));
  setPrefs(true);
};
$("#reset-settings").onclick = () => {
  quiet.checked = false;
  notes.checked = true;
  prefs.set("demo", "");
  setPrefs();
};
try {
  if (prefs.get("demo")) {
    [quiet.checked, notes.checked] = JSON.parse(prefs.get("demo"));
    setPrefs(true);
  }
} catch {}
let hits = 0,
  timer = 0,
  deadline;
const target = $("#target"),
  starter = $("#game-start");
function resetGame() {
  clearInterval(timer);
  timer = 0;
  target.hidden = true;
  starter.hidden = false;
  hits = 0;
  $(".score b").textContent = "00";
  $(".timer b").textContent = "12s";
  $("h3", starter).textContent = "A short study in feedback.";
}
function nextHit() {
  target.style.left = 14 + Math.random() * 72 + "%";
  target.style.top = 23 + Math.random() * 63 + "%";
  if (!reduced.matches)
    target.animate(
      [
        { scale: 0.4, opacity: 0 },
        { scale: 1, opacity: 1 },
      ],
      { duration: 185 },
    );
}
function ticker() {
  const left = Math.max(0, Math.ceil((deadline - performance.now()) / 1000));
  $(".timer b").textContent = pad(left) + "s";
  if (!left) {
    clearInterval(timer);
    timer = 0;
    target.hidden = true;
    starter.hidden = false;
    $("h3", starter).textContent = `Round complete · ${hits} hit${hits === 1 ? "" : "s"}`;
    chime(392, 0.32, 0, 0.55);
  }
}
$("button", starter).onclick = () => {
  resetGame();
  deadline = performance.now() + 12000;
  target.hidden = false;
  starter.hidden = true;
  nextHit();
  timer = setInterval(ticker, 100);
  target.focus({ preventScroll: true });
};
target.onclick = () => {
  ticker();
  if (!timer) return;
  $(".score b").textContent = pad(++hits);
  chime(380 * (1 + (hits % 8) / 10), 0.15, 0, 1.3);
  nextHit();
};
$("#reset-game").onclick = resetGame;
const words = $("#words"),
  spacing = $("#spacing");
function specimen() {
  $(".specimen span").textContent = words.value.toUpperCase() || "TYPE SOMETHING";
  $(".specimen span").style.letterSpacing = spacing.value + "px";
  $(".specimen span").style.fontSize = words.value.length > 23 ? ".74em" : "";
  spacing.nextElementSibling.value = spacing.value;
}
words.oninput = spacing.oninput = specimen;
$("#reset-type").onclick = () => {
  words.value = "MAKE IT INTERACTIVE";
  spacing.value = 0;
  specimen();
};

const form = $("form");
form.message.oninput = () =>
  form.message.setCustomValidity(form.message.value.trim() ? "" : "Please enter a message.");
// Let the form's native action/method submit to FormSubmit. Do not redirect to mailto here.
