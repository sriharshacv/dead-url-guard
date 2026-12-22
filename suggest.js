const MAX_SUGGESTIONS = 5;
const MAX_DISTANCE_RATIO = 0.4;

const deadUrl = new URLSearchParams(location.search).get("url");
document.getElementById("dead-url").textContent = deadUrl;

function distance(a, b) {
  const prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = tmp;
    }
  }
  return prev[b.length];
}

// Compare without scheme, "www.", query string and fragment.
const core = (u) => u.replace(/^https?:\/\/(www\.)?/, "").split(/[?#]/)[0].replace(/\/$/, "").toLowerCase();

(async () => {
  const { deadUrls = [] } = await browser.storage.local.get("deadUrls");
  const dead = new Set(deadUrls.map((e) => core(e.url)));
  const target = core(deadUrl);

  const items = await browser.history.search({ text: "", startTime: 0, maxResults: 100000 });
  const best = new Map(); // core url -> { url, dist, visits }
  for (const item of items) {
    const c = core(item.url);
    if (!c || c === target || dead.has(c)) continue;
    const dist = distance(target, c);
    if (dist / Math.max(target.length, c.length) > MAX_DISTANCE_RATIO) continue;
    const prev = best.get(c);
    if (!prev || item.visitCount > prev.visits) best.set(c, { url: item.url, dist, visits: item.visitCount || 0 });
  }

  const ranked = [...best.values()]
    .sort((x, y) => x.dist - y.dist || y.visits - x.visits)
    .slice(0, MAX_SUGGESTIONS);

  const list = document.getElementById("list");
  for (const r of ranked) {
    const li = document.createElement("li");
    const a = document.createElement("a");
    a.href = r.url;
    a.textContent = r.url;
    const s = document.createElement("div");
    s.className = "score";
    s.textContent = `${r.visits} ${r.visits === 1 ? "visit" : "visits"}, edit distance ${r.dist}`;
    li.append(a, s);
    list.append(li);
  }
  if (!ranked.length) document.getElementById("none").hidden = false;
})();

document.getElementById("anyway").addEventListener("click", async () => {
  await browser.runtime.sendMessage({ type: "bypass", url: deadUrl });
  location.href = deadUrl;
});

document.getElementById("unlist").addEventListener("click", async () => {
  await browser.runtime.sendMessage({ type: "unlist", url: deadUrl });
  document.getElementById("unlist").hidden = true;
  document.getElementById("unlisted").hidden = false;
});

document.getElementById("manage").addEventListener("click", (event) => {
  event.preventDefault();
  browser.runtime.openOptionsPage();
});
