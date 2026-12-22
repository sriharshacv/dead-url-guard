(async () => {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  const button = document.getElementById("remember");
  document.getElementById("url").textContent = tab.url;
  if (!/^https?:/.test(tab.url)) {
    button.disabled = true;
    return;
  }
  const { deadUrls = [] } = await browser.storage.local.get("deadUrls");
  const key = tab.url.split("#")[0];
  if (deadUrls.some((e) => e.url.split("#")[0] === key)) {
    const unlist = document.getElementById("unlist");
    unlist.hidden = false;
    unlist.addEventListener("click", async () => {
      await browser.runtime.sendMessage({ type: "unlist", url: tab.url });
      unlist.hidden = true;
      button.hidden = true;
      const done = document.getElementById("done");
      done.textContent = "Removed from the dead URL list.";
      done.hidden = false;
      setTimeout(() => window.close(), 1200);
    });
  }
  button.addEventListener("click", async () => {
    await browser.runtime.sendMessage({ type: "remember", url: tab.url, tabId: tab.id });
    button.hidden = true;
    document.getElementById("done").hidden = false;
    setTimeout(() => window.close(), 1200);
  });
})();
