# Who Decides? A Journey Through STS 10

Interactive website for the STS 10 Module 5 creative output (Ateneo de Manila University). Team: Aidan (project lead), Jayden, Rafa.

- **Brief and acceptance criteria:** [BRIEF.md](BRIEF.md)
- **How to add or edit content:** [CONTENT-GUIDE.md](CONTENT-GUIDE.md)

## Run it locally

The pages load their text from `content/*.json`, so they must be served, not opened by double-click:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Before launch

1. In `js/config.js`, set `SHOW_PLACEHOLDERS: false` and `DEBUG: false`.
2. Review every builder draft (blue tags): the profile explanations on the Summary page. The site shows one game (game1, approved); games 2 to 4 stay as hidden drafts. Anything still marked `"draftedBy": "builder"` is hidden at launch.
3. If the site moves to a new address, update the `og:image` and `og:url` tags at the top of each page (they hold the full address so link previews work).

## How it is built

Plain HTML, CSS, and JavaScript. No build step, no framework, no backend. All paths are relative, so it works in a GitHub Pages subfolder or on Netlify.

| Folder | What is in it |
|---|---|
| `css/` | `tokens.css` (the whole design system), `base.css`, `components.css`, `pages.css` |
| `js/` | `main.js` (runs on every page), `config.js`, `content-loader.js` (loading + placeholder rules), `progress.js`, `motion.js`, `router-transitions.js`, `helix-canvas.js`, `journey-map.js`, `game-engine.js`, `blocks.js`, `motifs.js`, `dom.js` |
| `js/pages/` | One small script per page type |
| `js/vendor/` | GSAP, ScrollTrigger, SplitText 3.15.1 (local copies, no CDN) |
| `content/` | All site text, games, sources, team |
| `assets/` | `fonts/` (self-hosted), `img/`, `icons/`, `docs/` (team PDFs only) |
| `extras/` | Extra pages (Rafa's page is here) |

## Credits

Fonts under the SIL Open Font License: Newsreader (Production Type), Atkinson Hyperlegible Next (Braille Institute), IBM Plex Mono (IBM), and Hanken Grotesk (digits only). Animation: GSAP by GreenSock, under its standard license.
