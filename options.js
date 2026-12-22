async function render() {
  const { deadUrls = [] } = await browser.storage.local.get("deadUrls");
  const list = document.getElementById("list");
  list.replaceChildren();
  document.getElementById("empty").hidden = deadUrls.length > 0;
  deadUrls.forEach((entry) => {
    const li = document.createElement("li");
    const text = document.createElement("span");
    text.textContent = entry.url;
    const when = document.createElement("span");
    when.className = "when";
    when.textContent = entry.addedAt;
    const remove = document.createElement("button");
    remove.textContent = "Remove";
    remove.addEventListener("click", async () => {
      await browser.storage.local.set({ deadUrls: deadUrls.filter((e) => e !== entry) });
      render();
    });
    li.append(text, when, " ", remove);
    list.append(li);
  });
}

document.getElementById("export").addEventListener("click", async () => {
  const { deadUrls = [] } = await browser.storage.local.get("deadUrls");
  const blob = new Blob([JSON.stringify(deadUrls, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "dead-urls.json";
  a.click();
  URL.revokeObjectURL(a.href);
});

render();
