"use strict";

// Smooth cursor and local attraction. Touch, keyboard and reduced motion use native controls.
const fine = matchMedia("(hover:hover) and (pointer:fine)"),
  cursor = $(".cursor");
let pointerX = 0,
  pointerY = 0,
  cursorX = 0,
  cursorY = 0,
  cursorFrame = 0,
  magnet = null,
  lastHover = null,
  tracked = false;
function hideCursor() {
  root.classList.remove("custom");
  if (magnet) magnet.style.translate = "";
  magnet = null;
  tracked = false;
}
function followPointer() {
  const dx = pointerX - cursorX,
    dy = pointerY - cursorY;
  cursorX += dx * 0.44;
  cursorY += dy * 0.44;
  cursor.style.transform = `translate3d(${cursorX}px,${cursorY}px,0)`;
  cursorFrame = Math.abs(dx) + Math.abs(dy) > 0.25 ? requestAnimationFrame(followPointer) : 0;
}
function trackPointer(e) {
  if (e.pointerType === "touch" || !fine.matches || reduced.matches) {
    hideCursor();
    return;
  }
  pointerX = e.clientX;
  pointerY = e.clientY;
  if (!tracked) {
    cursorX = pointerX;
    cursorY = pointerY;
    tracked = true;
    root.classList.add("custom");
  }
  const target = e.target,
    over = target.closest("a,button,summary,[data-pointer]");
  const attract = target.closest("[data-magnet]");
  if (magnet !== attract) {
    if (magnet) magnet.style.translate = "";
    magnet = attract;
  }
  if (magnet) {
    const r = magnet.getBoundingClientRect(),
      x = e.clientX - r.left - r.width / 2,
      y = e.clientY - r.top - r.height / 2;
    magnet.style.translate = `${x * 0.19}px ${y * 0.28}px`;
    pointerX -= x * 0.14;
    pointerY -= y * 0.14;
  }
  if (!cursorFrame) followPointer();
  const disabled = !!target.closest("input,textarea,dialog,video,canvas,#target");
  cursor.classList.toggle("hide", disabled);
  const text = over?.dataset.pointer || "";
  cursor.classList.toggle("named", !!text);
  cursor.classList.toggle("over", !!over && !text);
  if (over !== lastHover) {
    if (over && !disabled) chime(450, 0.08, 0, 1.17, 0.011);
    lastHover = over;
  }
  if (cursor.firstElementChild.textContent !== text) cursor.firstElementChild.textContent = text;
}
window.addEventListener("pointermove", trackPointer, { passive: true });
window.addEventListener("blur", hideCursor);
document.addEventListener("pointerout", (e) => {
  if (!e.relatedTarget) hideCursor();
});
window.addEventListener("keydown", (e) => {
  if (e.key === "Tab") hideCursor();
});
window.addEventListener("pointerdown", (e) => {
  if (e.pointerType === "touch") hideCursor();
  else cursor.classList.add("grip");
});
window.addEventListener("pointerup", () => cursor.classList.remove("grip"));

// The mascot uses a damped spring with velocity from the last part of a drag.
const hero = $(".hero"),
  stage = $("#stage"),
  ball = $("#fuzz"),
  face = $(".face"),
  shadow = $(".cast"),
  wordmark = $(".wordmark"),
  mark = $(".mark");
const eyes = $$(".eye"),
  hint = $(".hint");
let x = 0,
  y = 0,
  vx = 0,
  vy = 0,
  txEye = 0,
  tyEye = 0,
  angle = 0,
  grab = null,
  px = 0,
  py = 0;
let width = 0,
  height = 0,
  radius = 0,
  centerY = 0,
  paused = false,
  heroFrame = 0,
  lastTime = 0,
  blinkAt = 3000;
function geometry() {
  width = hero.clientWidth;
  height = hero.clientHeight;
  radius = stage.offsetWidth * 0.45;
  centerY = stage.offsetTop;
}
function requestHero() {
  if (!heroFrame && !paused) heroFrame = requestAnimationFrame(animateHero);
}
function animateHero(time) {
  heroFrame = 0;
  if (paused) return;
  const dt = clamp((time - lastTime) / 1000, 0.001, 0.035);
  lastTime = time;
  const still = reduced.matches;
  const t = still ? 0 : time / 1000;
  const scroll = still ? 0 : clamp(window.scrollY, 0, height);
  const rangeX = width / 2 - radius * 0.9,
    rangeY = height - centerY - radius * 0.8;
  if (!grab) {
    // Subdivide to keep the return spring stable at lower refresh rates.
    for (let k = 0; k < 3; k++) {
      vx += ((-74 * x - 8.7 * vx) * dt) / 3;
      vy += ((-90 * y - 9.2 * vy) * dt) / 3;
      x += (vx * dt) / 3;
      y += (vy * dt) / 3;
      if (Math.abs(x) > rangeX) {
        x = clamp(x, -rangeX, rangeX);
        vx *= -0.6;
      }
      if (y > rangeY || y < -centerY + radius) {
        y = clamp(y, -centerY + radius, rangeY);
        vy *= -0.55;
      }
    }
    if (still) {
      vx = vy = x = y = 0;
    }
    if (Math.abs(x) + Math.abs(vx) < 0.08) vx = x = 0;
    if (Math.abs(y) + Math.abs(vy) < 0.08) vy = y = 0;
  }
  const look = tracked && !still;
  const a = look ? pointerX - width / 2 - x : 0,
    b = look ? pointerY - (centerY - window.scrollY + scroll * 0.11 + y) : 0;
  const distance = Math.max(radius * 0.8, Math.hypot(a, b));
  txEye += (a / distance - txEye) * 0.13;
  tyEye += (b / distance - tyEye) * 0.13;
  face.style.setProperty("--ex", txEye.toFixed(3));
  face.style.setProperty("--ey", tyEye.toFixed(3));
  const hover = still ? 0 : Math.sin(t * 1.83) * radius * 0.025;
  const squeeze = still ? 0 : clamp(vy * 0.00007, -0.087, 0.087) + Math.sin(t * 2.1) * 0.006;
  angle += (clamp(vx / 125 + x * 0.041, -22, 22) + txEye * 3.6 - angle) * 0.11;
  px += (txEye * 5 - px) * 0.06;
  py += (tyEye * 4 - py) * 0.06;
  ball.style.transform = `translate3d(${x + px}px,${y + hover + py + scroll * 0.11}px,0) rotate(${angle}deg) scale(${1 - squeeze},${1 + squeeze})`;
  shadow.style.transform = `translateX(${x * 0.77}px) scale(${clamp(1 + (y + hover) / height, 0.46, 1.17)})`;
  shadow.style.opacity = clamp(0.9 + (y + hover) * 0.006, 0, 1);
  wordmark.style.transform = `translate3d(${-px}px,${scroll * 0.275 - py}px,0)`;
  if (time > blinkAt && !still && !grab) {
    eyes.forEach((eye) =>
      eye.animate([{ scale: "1 1" }, { scale: "1 .055", offset: 0.5 }, { scale: "1 1" }], {
        duration: 160,
        easing: "ease-in-out",
      }),
    );
    blinkAt = time + 3200 + Math.random() * 5400;
  }
  if (!still || grab) requestHero();
}
new IntersectionObserver(([entry]) => {
  paused = !entry.isIntersecting;
  if (!paused) requestHero();
}).observe(hero);
geometry();
requestHero();
window.addEventListener("resize", geometry);
reduced.addEventListener("change", () => {
  hideCursor();
  requestHero();
});
function bounce() {
  hint.classList.add("used");
  chime(225, 0.32, 0, 2.5);
  if (reduced.matches) {
    face.animate([{ opacity: 0.6 }, { opacity: 1 }], { duration: 180 });
    return;
  }
  vy = -Math.min(radius * 8.4, 1750);
  vx = (Math.random() - 0.5) * radius * 2;
  eyes.forEach((eye) =>
    eye.animate([{ scale: "1 1" }, { scale: "1 .27" }, { scale: "1 1" }], { duration: 280 }),
  );
  requestHero();
}
ball.onpointerdown = (e) => {
  if (e.button !== 0 || !e.isPrimary) return;
  ball.setPointerCapture(e.pointerId);
  hint.classList.add("used");
  grab = { id: e.pointerId, startX: e.clientX - x, startY: e.clientY - y, last: e.timeStamp, moved: 0 };
  vx = vy = 0;
  requestHero();
};
ball.onpointermove = (e) => {
  if (!grab || grab.id !== e.pointerId) return;
  const nextX = clamp(e.clientX - grab.startX, -width / 2 + radius * 0.85, width / 2 - radius * 0.85);
  const nextY = clamp(e.clientY - grab.startY, -centerY + radius, height - centerY - radius * 0.8);
  const dt = Math.max(6, e.timeStamp - grab.last) / 1000;
  vx = clamp(vx * 0.42 + ((nextX - x) / dt) * 0.58, -2600, 2600);
  vy = clamp(vy * 0.42 + ((nextY - y) / dt) * 0.58, -2400, 2400);
  grab.moved += Math.abs(nextX - x) + Math.abs(nextY - y);
  x = nextX;
  y = nextY;
  grab.last = e.timeStamp;
  requestHero();
};
function release(e) {
  if (!grab || e.pointerId !== grab.id) return;
  const tap = grab.moved < 6;
  if (e.timeStamp - grab.last > 80) vx = vy = 0;
  grab = null;
  if (tap) bounce();
  else chime(590, 0.28, 0, 0.51);
  requestHero();
}
ball.onpointerup = release;
ball.onpointercancel = release;
ball.onlostpointercapture = release;
ball.onclick = (e) => {
  if (e.detail === 0) bounce();
};

const mast = $("#mast"),
  progress = $("#progress"),
  sections = $$("main>section"),
  links = $$(".main-links a");
let scrolling = 0;
function onScroll() {
  scrolling = 0;
  const top = window.scrollY;
  // Refresh contextual labels when the page moves under a stationary pointer.
  if (tracked && !grab && !gesture) {
    const target = document.elementFromPoint(pointerX, pointerY);
    if (target) trackPointer({ target, clientX: pointerX, clientY: pointerY, pointerType: "mouse" });
  }
  mast.classList.toggle("scrolled", top > 40);
  progress.style.transform = `scaleX(${clamp(top / (root.scrollHeight - innerHeight), 0, 1)})`;
  const active = sections.findLast((s) => s.offsetTop <= top + innerHeight * 0.38);
  links.forEach((a) => a.classList.toggle("current", a.hash === "#" + active?.id));
  if (!reduced.matches) {
    mark.style.transform = `rotate(${top * 0.22}deg)`;
    const rect = stageWork.getBoundingClientRect();
    if (!stageWork.hidden && rect.top < innerHeight && rect.bottom > 0) {
      const ratio = (rect.top + rect.height * 0.5 - innerHeight * 0.5) / innerHeight;
      rail.style.setProperty("--cy", clamp(ratio * -9, -4, 4) + "%");
    }
  }
}
window.addEventListener(
  "scroll",
  () => {
    if (!scrolling) scrolling = requestAnimationFrame(onScroll);
  },
  { passive: true },
);
onScroll();
if (!reduced.matches) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.remove("wait");
          observer.unobserve(e.target);
        }
      });
    },
    { rootMargin: "0px 0px -3% 0px", threshold: 0.04 },
  );
  $$(".reveal").forEach((el) => {
    el.classList.add("wait");
    observer.observe(el);
  });
}

const pauseTape = $(".marquee button");
pauseTape.onclick = () => {
  const paused = $(".marquee").classList.toggle("paused");
  pauseTape.setAttribute("aria-label", (paused ? "Resume" : "Pause") + " scrolling text");
};
