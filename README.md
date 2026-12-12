# Open Files Directly

*Written for [Chemistry Lab Notebook for Obsidian](https://github.com/Paivel/chemistry-lab-notebook-for-obsidian), a vault for organic-chemistry lab notebooks. To start a notebook, download the whole vault: besides this plugin it brings the templates, the other plugins and their settings. The plugin then updates from the Community Plugins directory. Install it on its own only if you do not need the rest of the notebook.*

Since Obsidian 1.15, a click on a link to a file that Obsidian cannot show itself (a `.cdxml` or `.cdx` reaction, a `.mnova` spectrum) first asks *"Open file in another app? This file will open outside of Obsidian…"*, and the file opens only after a second click on **Open this file**. With this plugin, links to the file types you list open in their program with one click, as Obsidian's own **Open in default app** menu item does, but only for files in one folder (**Files** and its subfolders, by default). For the same types anywhere else in the vault Obsidian keeps asking.

It works for every way of opening such a file: a link or an embed (`![[A_437.cdxml]]`) in Reading view or Live Preview, the file explorer, the quick switcher, buttons and commands that open a vault file.

![Without the plugin, a click on a link to IM_1.cdxml shows Obsidian's question "This file will open outside of Obsidian…" and the file opens only after a second click on Open this file. With the plugin, one click opens the file in its program, as Open in default app does. Settings: file types (default cdx, cdxml, mnova, pdf) and the folder they must be in (default Files, with its subfolders); programs, scripts, web pages, SVG, Office files with macros and disk images are never opened directly](docs/before-after.png)

## Settings
- **File types**, separated by commas (default `cdx, cdxml, mnova, pdf`). Dots, `*.` and capital letters are ignored (`.CDXML` = `cdxml`).
- **Folder** (default `Files`): only files in this folder and its subfolders open with one click. Empty = the whole vault. Paths with `.` or `..` parts never count as inside.
- Files that Obsidian shows itself (notes, images, PDF, audio, video) still open inside Obsidian; listing `pdf` changes nothing for them.
- Programs, scripts, installers, web pages, SVG, Office files with macros and disk images are never opened directly, even when listed (the settings name them). Obsidian also still asks before it runs anything executable, and before it opens a file on a network share.

## How it works
Obsidian opens a vault file in another app with `app.openWithDefaultApp(path, direct)`. Links call it with `direct` off, which makes Obsidian ask for file types it does not know. The **Open in default app** menu item calls it with `direct` on, which skips that question. The plugin wraps `app.openWithDefaultApp` and turns `direct` on for the listed types only. When the plugin is turned off, the original method is put back. `openWithDefaultApp` is not part of Obsidian's published API; if a later Obsidian version drops it, the plugin writes a warning to the console and links open as without it.

## Network, files and accounts
None: no network requests, no account. The plugin changes no files; its only setting is stored in its `data.json`. Desktop only.

## Building and releasing
`node build.mjs` copies `src/main.js` — the source, one readable file — to `main.js` (Node.js 18 or later, no `npm install`). `main.js` is not kept in this repository. A release is made by pushing a tag equal to the version in `manifest.json` (for example `git tag 1.2.3 && git push origin 1.2.3`), or on the repository page with *Releases → Draft a new release* and a new tag `1.2.3` (without a `v`): the workflow `.github/workflows/release.yml` builds `main.js` and attaches `main.js`, `manifest.json` and `styles.css` to the GitHub release, from which Obsidian installs and updates the plugin. Before tagging, set the version in `manifest.json` and `versions.json` and add a `CHANGELOG.md` entry (its text becomes the release notes).

Tests, after `node build.mjs`: `node tests/<name>.test.js` (each prints PASS/FAIL per check). The full test suite, which uses the example notebook's files, is run before each release; it is not part of this repository.

## License
MIT (see `LICENSE`).
