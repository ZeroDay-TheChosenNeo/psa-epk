// All scroll movement and the live mirror ball. If this file fails, the text, dates and links still work.
(() => {
  const fx = document.documentElement.classList.contains("fx");
  const $ = id => document.getElementById(id);
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = t => t * t * (3 - 2 * t);
  const part = (p, a, b) => ease(clamp((p - a) / (b - a)));
  const mix = (a, b, t) => a + (b - a) * t;
  // 0 when a pinned section reaches the top, 1 when it lets go
  const pinned = el => { const r = el.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - innerHeight)); };
  // 0 when an element enters from below, 1 when it leaves at the top
  const passing = el => { const r = el.getBoundingClientRect(); return clamp((innerHeight - r.top) / (innerHeight + r.height)); };

  // Each scene plays once, on the way down. `best` remembers how far it got, so it never runs backwards.
  const best = {}, done = new Set();
  const latch = (key, v) => (best[key] = Math.max(best[key] || 0, v));

  // --- Mirror ball ---
  // Ball centre and radius in hero-plate.jpg, as fractions of the photo's width and height.
  const SPOT = { x: 0.2785, y: 0.1885, r: 0.0885 };
  const rnd = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
  const ROWS = 22, tiles = [];
  for (let i = 0, k = 0; i < ROWS; i++) {
    const a = (i / ROWS - .5) * Math.PI, b = ((i + 1) / ROWS - .5) * Math.PI;
    const n = Math.max(5, Math.round(Math.cos((a + b) / 2) * ROWS * 2));
    for (let j = 0; j < n; j++, k++) tiles.push({ a, b, l: j / n * 6.2832, w: 6.2832 / n, j1: rnd(k + 1) - .5, j2: rnd(k + 999) - .5 });
  }
  const specks = Array.from({ length: 80 }, (_, i) => ({ l: rnd(i + 5) * 6.2832, y: rnd(i + 70), s: .5 + rnd(i + 300), o: .08 + rnd(i + 500) * .26 }));
  const TILT = .22, ct = Math.cos(TILT), st = Math.sin(TILT);
  const point = (lat, lon) => {
    const c = Math.cos(lat), x = c * Math.sin(lon), y = Math.sin(lat), z = c * Math.cos(lon);
    return [x, y * ct - z * st, y * st + z * ct];
  };

  function fit(cv) {
    const d = Math.min(devicePixelRatio || 1, 1.5), w = cv.clientWidth, h = cv.clientHeight;
    if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
    const c = cv.getContext("2d"); c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h);
    return [c, w, h];
  }
  function drawSpecks(c, w, h, cx, spin, power) {
    c.fillStyle = "#e3ecec";
    for (const s of specks) {
      const a = s.l + spin * .6, f = Math.cos(a);
      if (f < .05) continue;
      const x = cx + Math.sin(a) / (f + .35) * w * .6, k = (5 + 9 * s.s) * (1.5 - f * .6) * clamp(w / 1200, .5, 1);
      if (x < -40 || x > w + 40) continue;
      c.globalAlpha = s.o * power; c.beginPath();
      c.ellipse(x, s.y * h, k * 1.5, k, Math.sin(a) * .5, 0, 6.2832); c.fill();
    }
    c.globalAlpha = 1;
  }
  function drawBall(c, w, h, cx, cy, r, spin, light) {
    c.fillStyle = "#0b1215"; c.beginPath(); c.arc(cx, cy, r, 0, 6.2832); c.fill();
    for (const t of tiles) {
      const lon = t.l + spin, n = point((t.a + t.b) / 2 + t.j1 * .16, lon + t.w / 2 + t.j2 * .16);
      if (n[2] < -.05) continue;
      const g = .07, la = mix(t.a, t.b, g), lb = mix(t.a, t.b, 1 - g), l1 = lon + t.w * g, l2 = lon + t.w * (1 - g);
      const q = [point(la, l1), point(la, l2), point(lb, l2), point(lb, l1)];
      if (q.some(p => p[2] < 0)) continue;
      const xs = q.map(p => cx + p[0] * r), ys = q.map(p => cy + p[1] * r);
      if (Math.max(...xs) < 0 || Math.min(...xs) > w || Math.max(...ys) < 0 || Math.min(...ys) > h) continue;
      // What this mirror reflects: a lamp up left, the white studio floor below, dark blue elsewhere
      const rx = 2 * n[2] * n[0], ry = 2 * n[2] * n[1], rz = 2 * n[2] * n[2] - 1;
      const lamp = Math.pow(clamp(rx * -.5 + ry * -.68 + rz * .53), 14), floor = clamp(ry * 1.5 - .5) * .75;
      let v = clamp(.1 + lamp * 1.3 + floor + (t.j1 + .5) * .24 + (Math.abs(t.j2) > .47 ? .5 : 0));
      v = mix(v, 1, light);
      const warm = t.j1 > .44 ? (1 - light) * .8 : 0;
      const R = mix(mix(18, 227, v), 226, warm), G = mix(mix(40, 236, v), 147, warm), B = mix(mix(50, 236, v), 139, warm);
      c.fillStyle = `rgb(${R | 0},${G | 0},${B | 0})`;
      c.beginPath(); c.moveTo(xs[0], ys[0]); for (let i = 1; i < 4; i++) c.lineTo(xs[i], ys[i]); c.fill();
    }
  }

  const hero = $("hero"), photo = $("hero-photo"), ball = $("ball"), heroText = $("hero-text");
  const booking = $("booking"), lights = $("lights");
  let spin = 0, push = 0, lastY = scrollY, mx = 0;

  function drawHero() {
    const p = fx && !done.has(hero) ? pinned(hero) : 0, [c, w, h] = fit(ball);
    // Where the photo (object-fit: cover, 38% 14%) puts the hand
    const s = Math.max(w / 2000, h / 2668), pw = 2000 * s, ph = 2668 * s;
    const hx = (w - pw) * .38 + SPOT.x * pw, hy = (h - ph) * .14 + SPOT.y * ph, hr = SPOT.r * pw;
    const up = part(p, 0, .4), grow = clamp((p - .12) / .72), big = Math.hypot(w, h) * 1.5;
    const r = hr * Math.pow(big / hr, grow * grow * (2 - grow));
    const bob = fx ? Math.sin(performance.now() / 900) * 4 * (1 - up) : 0;
    drawSpecks(c, w, h, w / 2, spin, .5 + up);
    drawBall(c, w, h, mix(hx, w / 2, up), mix(hy, h / 2, up) + bob - (fx ? 4 : 0), r, spin, part(p, .5, .86));
    const white = part(p, .78, .94);
    if (white) { c.globalAlpha = white; c.fillStyle = "#e3ecec"; c.fillRect(0, 0, w, h); c.globalAlpha = 1; }
    if (fx) {
      photo.style.transform = `scale(${1 + up * .12})`;
      const out = part(p, .04, .3);
      heroText.style.transform = `translateY(${out * 35}vh) rotate(${out * -6}deg)`;
      heroText.style.opacity = 1 - out;
      heroText.style.visibility = out >= 1 ? "hidden" : "";
    }
  }
  function drawLights() { const [c, w, h] = fit(lights); drawSpecks(c, w, h, w / 2, spin, 1.3); }

  if (!fx) { const still = () => { drawHero(); drawLights(); }; still(); addEventListener("resize", still); return; }

  // --- Scroll scenes ---
  const lead = $("lead"), words = lead.textContent.split(" ");
  lead.replaceChildren(...words.flatMap((t, i) => {
    const s = document.createElement("span"); s.textContent = t;
    return i ? [" ", s] : [s];
  }));
  const dates = $("dates"), platter = $("platter"), disc = $("disc"), arm = $("arm");
  const listen = $("listen"), disc2 = $("disc2"), label = $("label");
  // The deck is pinned inside its own tall wrapper, so the credits below it scroll normally
  const deckStage = document.querySelector(".photos .stage"), run = document.createElement("div");
  run.id = "deck-run"; deckStage.before(run); run.append(deckStage);
  const cards = [...$("deck").children], REST = [-6, 5, -3, 2];

  function scenes() {
    const vh = innerHeight, vw = innerWidth;
    const lt = lead.getBoundingClientRect(), lp = latch("lead", clamp((vh * .95 - lt.top) / (vh * .55)));
    [...lead.children].forEach((s, i, all) => {
      const t = ease(clamp(lp * 1.6 - i / all.length * .6));
      s.style.transform = t < 1 ? `translateY(${(1 - t) * 70}%) rotate(${(1 - t) * (i % 2 ? 14 : -14)}deg)` : "";
      s.style.opacity = .25 + .75 * t;
    });

    const dr = dates.getBoundingClientRect();
    const roll = 1 - latch("roll", part((vh - dr.top) / vh, .1, .95)), gone = latch("gone", passing(dates)), dx = -roll * (vw / 2 + 560);
    platter.style.transform = `translateX(${dx}px)`;
    disc.style.transform = `rotate(${dx / 500 * 57.3 + gone * 120 + spin * 9}deg)`;
    arm.style.transform = `rotate(${mix(-16, 17, part(gone, .3, .6))}deg)`;

    const p = latch("listen", pinned(listen)), open = part(p, .05, .75);
    label.style.clipPath = `circle(${mix(Math.min(vw, vh) * .3, Math.hypot(vw, vh) * .52, open)}px at 50% 50%)`;
    label.firstElementChild.style.transform = `translateY(${(1 - open) * 11}vh) scale(${mix(1.28, 1, open)})`;
    disc2.style.transform = `rotate(${p * 300 + spin * 20}deg)`;

    const q = latch("deck", pinned(run)) * cards.length;
    cards.forEach((li, i) => {
      const t = i ? part(q, i - .75, i + .1) : 1, side = i % 2 ? 1 : -1;
      const under = clamp(q - i - .25, 0, 3);
      li.style.transform = `translate(${(1 - t) * side * (vw * .5 + vh * .55) + under * side * vw * .025}px,${(1 - t) * vh * .3}px) rotate(${REST[i] + (1 - t) * side * 95}deg) scale(${mix(1.25, 1, t) - under * .03})`;
      li.style.visibility = t > 0 ? "" : "hidden";
    });
  }

  // A finished scene gives back its extra scroll length, so going up is plain scrolling over finished sections.
  // The hero goes back to its opening picture. Waits for the scroll to rest, and moves the scroll
  // position by the same amount, so nothing jumps on screen.
  function finish() {
    if (hero.getBoundingClientRect().bottom <= 0) done.add(hero);
    if (best.listen >= .999) done.add(listen);
    if (best.deck >= .999) done.add(run);
  }
  function collapse() {
    for (const el of done) {
      if (el.style.height) continue;
      const y = scrollY, before = el.getBoundingClientRect();
      el.style.height = "auto";
      const cut = before.height - el.getBoundingClientRect().height;
      scrollTo({ top: y - clamp(-before.top, 0, cut), behavior: "instant" });
    }
    lastY = scrollY;
  }

  addEventListener("pointermove", e => { mx = e.clientX / innerWidth - .5; }, { passive: true });
  const seen = el => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
  // The logo letters rise into place one after the other
  const sign = document.querySelector(".sign"), born = performance.now();
  let signed = false;
  function write(now) {
    const t = part((now - born) / 2100, .08, 1);
    [...sign.children].forEach((l, i) => {
      const k = 1 - clamp((t - i * .2) / .6);
      l.style.transform = k ? `translateY(${k * k * 105}%)` : "";
    });
    signed = t >= 1;
  }
  let last = performance.now(), rest = last;
  (function frame(now) {
    const dt = clamp((now - last) / 1000, 0, .05); last = now;
    if (scrollY !== lastY) rest = now;
    push = mix(push, clamp((scrollY - lastY) * .06, -4, 4), .12); lastY = scrollY;
    spin += dt * (.35 + mx * .9 + push);
    if (!signed) write(now);
    if (seen(hero)) drawHero();
    if (seen(booking)) drawLights();
    scenes();
    finish();
    if (now - rest > 160) collapse();
    requestAnimationFrame(frame);
  })(last);
})();
