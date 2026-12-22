// Dead URL Guard: background logic.
//  1. Failed top-level loads (HTTP >= 400 or network error) are deleted from history automatically.
//  2. "Remember dead URL" (toolbar dropdown or right-click menu) deletes the current URL from history and adds it
//     to a stored list of dead URLs, exportable from the options page.
//  3. Navigating to a listed URL redirects to suggest.html, which proposes similar working URLs.

const RETRY_DELAYS_MS = [1000, 4000];
const BYPASS_MS = 60000;

let deadUrls = new Map(); // normalized url -> { url, addedAt }
const bypass = new Map();  // normalized url -> expiry timestamp

const normalize = (url) => url.split("#")[0];

// One-time move of the list saved under the old storage key and field name.
async function migrateLegacyList() {
  const { offendingUrls } = await browser.storage.local.get("offendingUrls");
  if (!offendingUrls) return;
  const { deadUrls: existing = [] } = await browser.storage.local.get("deadUrls");
  const moved = offendingUrls.map((e) => ({ url: e.url, addedAt: e.addedAt || e.reportedAt }));
  await browser.storage.local.set({ deadUrls: existing.concat(moved) });
  await browser.storage.local.remove("offendingUrls");
}

async function loadDeadUrls() {
  const { deadUrls: list = [] } = await browser.storage.local.get("deadUrls");
  deadUrls = new Map(list.map((e) => [normalize(e.url), e]));
}
const ready = migrateLegacyList().then(loadDeadUrls);

browser.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.deadUrls) loadDeadUrls();
});

function removeFromHistory(url) {
  for (const delay of RETRY_DELAYS_MS) {
    setTimeout(() => browser.history.deleteUrl({ url }).catch(() => {}), delay);
  }
  browser.history.deleteUrl({ url }).catch(() => {});
}

async function remember(url, tabId) {
  if (!/^https?:/.test(url)) return;
  await ready;
  const key = normalize(url);
  if (!deadUrls.has(key)) {
    const { deadUrls: list = [] } = await browser.storage.local.get("deadUrls");
    list.push({ url: key, addedAt: new Date().toISOString() });
    await browser.storage.local.set({ deadUrls: list });
  }
  removeFromHistory(url);
  confirm(url, tabId);
}

function confirm(url, tabId) {
  browser.notifications.create({
    type: "basic",
    iconUrl: browser.runtime.getURL("icons/icon.svg"),
    title: "Dead URL remembered",
    message: url
  });
  if (tabId !== undefined) {
    browser.browserAction.setBadgeBackgroundColor({ color: "#d70022", tabId });
    browser.browserAction.setBadgeText({ text: "\u2713", tabId });
    setTimeout(() => browser.browserAction.setBadgeText({ text: "", tabId }).catch(() => {}), 4000);
  }
}

async function unlist(url) {
  await ready;
  const key = normalize(url);
  const { deadUrls: list = [] } = await browser.storage.local.get("deadUrls");
  await browser.storage.local.set({ deadUrls: list.filter((e) => normalize(e.url) !== key) });
}

// Automatic removal of failed loads from history.
browser.webRequest.onCompleted.addListener(
  (d) => { if (d.statusCode >= 400) removeFromHistory(d.url); },
  { urls: ["<all_urls>"], types: ["main_frame"] }
);
browser.webRequest.onErrorOccurred.addListener(
  (d) => { if (d.error !== "NS_BINDING_ABORTED") removeFromHistory(d.url); },
  { urls: ["<all_urls>"], types: ["main_frame"] }
);

// Intercept listed URLs and show suggestions instead.
browser.webRequest.onBeforeRequest.addListener(
  async (d) => {
    await ready;
    const key = normalize(d.url);
    if (!deadUrls.has(key)) return {};
    if ((bypass.get(key) || 0) > Date.now()) {
      bypass.delete(key); // single use: the next visit shows suggestions again
      return {};
    }
    return { redirectUrl: browser.runtime.getURL("suggest.html") + "?url=" + encodeURIComponent(d.url) };
  },
  { urls: ["<all_urls>"], types: ["main_frame"] },
  ["blocking"]
);

// "Visit anyway" from the suggestion page.
browser.runtime.onMessage.addListener((msg) => {
  if (!msg) return;
  if (msg.type === "bypass") bypass.set(normalize(msg.url), Date.now() + BYPASS_MS);
  if (msg.type === "remember") return remember(msg.url, msg.tabId);
  if (msg.type === "unlist") return unlist(msg.url);
});

// Remember triggers.
browser.menus.create({
  id: "remember-dead-url",
  title: "Remember dead URL",
  contexts: ["page", "tab"]
});
browser.menus.onClicked.addListener((info, tab) => remember((tab && tab.url) || info.pageUrl, tab && tab.id));
