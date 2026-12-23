# Dead URL Guard

A Firefox add-on that keeps dead URLs out of your history and address bar autofill, and suggests the working URL you meant.

You mistype a URL once, or follow a link that no longer works. Firefox remembers it, and the address bar keeps autofilling it. Dead URL Guard removes it from your history, remembers it as dead, and next time shows you similar URLs from your history instead.

**To use it, mark a URL as dead.** Click the toolbar button, or right-click a page, and choose **Remember dead URL**. From then on the URL stays out of your history and address bar autofill, and you get similar working URLs from your history if you hit it again.

![Suggestions page](screenshots/suggestions-page.png)

## What it does

- **Removes failed pages from history.** A page that fails to load (HTTP 400 or higher, or a network error) is deleted from your history automatically.
- **Remembers dead URLs.** Click the toolbar button and choose **Remember dead URL**, or right-click a page and choose **Remember dead URL**. The URL is deleted from history and added to your dead URL list.
- **Suggests what you meant.** When you open a listed URL again, a suggestions page shows up to five similar URLs from your history. You can still visit the dead URL once, or remove it from the list.
- **Exports the list.** The options page lists your dead URLs with a Remove button for each and an **Export as JSON** button.

![Right-click menu](screenshots/right-click-menu.png)

## How nearby URLs are found

Each URL in your history is compared with the dead one after removing the scheme, `www.`, the query string and the fragment. The comparison is the [Levenshtein distance](https://en.wikipedia.org/wiki/Levenshtein_distance), a type of [edit distance](https://en.wikipedia.org/wiki/Edit_distance): the number of single-character edits (insertions, deletions, substitutions) needed to turn one URL into the other.

- URLs that differ by more than 40% of their length are dropped.
- The closest five are shown. Ties go to the page you have visited most.
- This is a spelling comparison only. It does not check whether a suggested page works.

## Permissions

| Permission | Why |
|---|---|
| `history` | Read history to find similar URLs, and delete a URL when you mark it dead or a page fails to load. |
| `webRequest`, `webRequestBlocking`, all URLs | Notice when a page fails to load, and redirect a listed URL to the suggestions page. |
| `storage` | Keep your dead URL list on your device. |
| `tabs` | Read the address of the current tab for the toolbar dropdown. |
| `menus` | The right-click **Remember dead URL** item. |
| `notifications` | Confirm that a URL was saved as dead. |

Everything stays in your browser. The add-on makes no network requests and collects no data.

## Install for development

1. Clone this repository.
2. In Firefox, open `about:debugging#/runtime/this-firefox`.
3. Click **Load Temporary Add-on** and choose `manifest.json`.

Temporary add-ons are removed when Firefox restarts. To lint and package it, use [web-ext](https://github.com/mozilla/web-ext):

```
npx web-ext lint
npx web-ext build
```

## Files

| File | Purpose |
|---|---|
| `manifest.json` | Add-on definition and permissions |
| `background.js` | Failed-load detection, the dead URL list, redirects, menu |
| `popup.html`, `popup.js` | Toolbar dropdown |
| `suggest.html`, `suggest.js` | Suggestions page |
| `options.html`, `options.js` | Dead URL list and export |
| `icons/icon.svg` | Icon |

## License

[MIT](LICENSE)

Made by Sriharsha. Find me on [LinkedIn](https://www.linkedin.com/in/sriharshacv/).
