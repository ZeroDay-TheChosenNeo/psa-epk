// Dates: show today and later, judged by the date in Thessaloniki.
(function () {
  const list = document.getElementById("date-list");
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Athens" }).format(new Date());
  const dates = (window.PSA_DATES || []).filter(d => d.date >= today).sort((a, b) => a.date.localeCompare(b.date));
  const fmt = (d, o) => new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...o }).format(new Date(d + "T00:00:00Z"));
  const cell = (cls, text) => Object.assign(document.createElement("span"), { className: cls, textContent: text });

  for (const d of dates) {
    const li = document.createElement("li");
    li.append(
      cell("when", (d.date === today ? "Tonight, " : "") + fmt(d.date, { weekday: "long" }) + " " + fmt(d.date, { day: "numeric", month: "long" })),
      cell("title", d.title),
      cell("venue", d.venue + ", " + d.city)
    );
    list.append(li);
  }
  if (!dates.length) {
    const li = document.createElement("p");
    li.innerHTML = 'New dates are announced on <a href="https://www.instagram.com/its_psa/">Instagram</a>.';
    list.replaceWith(li);
  }
})();

// SoundCloud loads only after a click, so no third-party cookies before that.
document.getElementById("play").addEventListener("click", e => {
  if (e.metaKey || e.ctrlKey) return;
  e.preventDefault();
  const f = document.createElement("iframe");
  f.title = "HOH.CLVT Mix 001 by PSA on SoundCloud";
  f.allow = "autoplay; encrypted-media";
  f.src = "https://w.soundcloud.com/player/?url=https%3A//soundcloud.com/hoh-clvt/hoh-clvt-mix-001-psa&visual=true&auto_play=true&color=%23e2938b";
  document.getElementById("player").replaceChildren(f);
  f.focus();
});

document.getElementById("copy-bio").addEventListener("click", async e => {
  const text = [...document.querySelectorAll("#bio-text p")].map(p => p.textContent.trim()).join("\n\n");
  const btn = e.currentTarget;
  try { await navigator.clipboard.writeText(text); btn.textContent = "Bio copied"; }
  catch { btn.textContent = "Select the text to copy it"; }
  setTimeout(() => (btn.textContent = "Copy bio"), 2500);
});

document.getElementById("year").textContent = new Date().getFullYear();
