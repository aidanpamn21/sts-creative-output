# STS 10 Final Project: Interactive Website Brief

Paste this whole file into Claude Code as the first message, or save it as `BRIEF.md` in the project root and tell Claude Code: "Read BRIEF.md fully, then follow section 14 before writing any code."

---

## 1. Project snapshot

- **What:** An interactive, animated website that serves as the creative output for the STS 10 (Science, Technology, and Society) Module 5 summative at Ateneo de Manila University. A separate 3-page summary essay is written by the team and is not part of this build.
- **Due:** Sat Dec 5, 2026, 11:59 pm (Manila). Target: live and tested by Dec 4.
- **Team:** Aidan (project lead), Jayden, Rafa. Module content is written by the teammates. The builder (a family member working with Claude Code) builds the site and the engine.
- **Audience:** Fellow STS 10 students (people who have taken or are taking the course). Use course vocabulary, but explain each concept in 1 to 2 plain sentences the first time it appears.
- **Core idea:** A scroll-driven **journey map** from Module 1 to Module 4. Each module is a "room" with key concepts, the team's own papers, and one short mini-game. **Triple helix** (academia, industry, government) runs through every module as the connecting thread. A final screen shows which sector the visitor leaned on most across the 4 games and ends with a call to action.
- **Guiding question (shown on the landing page):** *Who decides how science and technology shape society, and where do we fit in?*
- **Working title (placeholder, team can change):** *Who Decides? A Journey Through STS 10*
- **Takeaways the site must deliver:**
  1. Science, technology, and society shape each other; tech doesn't just happen to us.
  2. People, companies, and governments decide how it turns out, so visitors have a say too.
  3. After the journey, the visitor feels a responsibility to raise awareness and act on issues affecting society.

## 2. Grading rubric (treat as acceptance criteria)

Creative output (the site):
- **50 pts, STS content: scope, depth, accuracy.** 10 pts per module (M1, M2, M3, M4) plus 10 pts for cross-cutting and integrative themes. Every module room must show real course concepts, a concrete example, and citations. The integration layer must be visible (triple helix thread, cross-module links, final profile screen).
- **10 pts, concept, innovativeness, coherence** with a personal reflection. Reflections from all 3 members must appear on the site.
- **10 pts, quality of content and medium:** clarity, organization, cohesion, depth, personal integration. The site must be polished, fast, readable, and bug-free.
- **5 pts, appropriateness for the audience:** tone and difficulty suit fellow STS 10 students.

The summary essay (25 pts) and peer evaluation (16 pts) are handled by the team, but the site must make them easy to write: keep a visible **About the Project** page (concept, audience, structure, how modules connect, team contributions, tools and AI-use note).

## 3. Non-negotiable rules for Claude Code

1. **Never invent facts, quotes, statistics, or citations.** All academic content comes from the team through the content files (section 8). If content is missing, show a clearly marked placeholder, never made-up text.
2. **Placeholders must be obvious in development and removable for launch.** Use one flag, `SHOW_PLACEHOLDERS`, in `js/config.js`. When true, empty content shows a visible "Content needed from [owner]" tag. When false, unfinished blocks are hidden and nothing broken shows.
3. **Do not host copyrighted course readings or diagrams.** Link to them or cite them in APA 7. Only host the team's own papers and original graphics. Redraw any diagram (for example a risk framework or the social media honeycomb) as an original illustration and credit the source in the caption.
4. **Ask before guessing** on anything unclear. List open questions at the end of each phase.
5. **Commit to git after each working phase** with a clear message.
6. **Stay within scope.** Build what this brief lists; leave documented extension points for more (section 8.4).

## 4. Site map

```
/ (index.html)                 Landing: hero, guiding question, "Begin the journey"
/journey.html                  Hub: interactive map/timeline of Modules 1 to 4, progress tracker
/module-1.html                 Module room 1
/module-2.html                 Module room 2
/module-3.html                 Module room 3
/module-4.html                 Module room 4
/integration.html              Integration Lab: cross-module threads, triple helix explorer
/profile.html                  Final screen: "Your Helix Profile" + call to action
/reflections.html              Team reflections wall (one card per member)
/sources.html                  Bibliography, APA 7 (entries from content files)
/about.html                    About the Project: concept, audience, contributions, tools, AI-use note
/extras/ (optional)            Slot for pages added later (see 8.4)
```

Global nav: Home, Journey, Integration, Reflections, Sources, About. Persistent mini progress bar showing which of the 4 games are completed (stored in `localStorage`, wrapped in try/catch, with graceful fallback if storage is blocked).

## 5. Design direction

**Overall:** Clean editorial design with modern motion graphics. It should feel like a high-end interactive feature article about science, technology, and society, visually striking but easy to read for long text. Think "interactive magazine," not "dashboard" and not "template."

**Visual language (science, technology, society):**
- Signature motif: an animated **triple helix** (3 intertwined strands, one each for academia, industry, government). It appears in the hero, as the progress thread down the journey map, and in the final profile.
- Supporting motifs, used sparingly: network nodes and connecting lines (society), fine topographic or orbital lines (science and space), circuit-trace accents (technology). Draw all as inline SVG or canvas; no stock clip art.
- Each module has its own accent color and a subtle background motif (M1 knowledge and institutions, M2 networks and signals, M3 climate and terrain, M4 cosmos). All four accents must pass contrast against the page background.

**Palette (starting point, builder may refine but keep restrained):**
- Background: warm off-white paper (around `#F7F4EE`); dark mode optional, off by default.
- Text: deep ink navy (around `#14213D`).
- Triple helix colors: academia (blue), industry (amber), government (green or teal). These three colors must be used consistently everywhere to mean the same thing.
- One accent per module, distinct from the three helix colors.

**Typography:** Pair an expressive editorial serif for headlines with a clean, highly readable sans for body, plus a mono for small data labels. Avoid default-looking fonts and avoid purple gradient "AI look." Self-host the font files (or use a reliable font service with a system fallback). Body text 18 px or larger on desktop, line length about 60 to 75 characters.

**Motion spec (use GSAP with ScrollTrigger, and SplitText for headline reveals; all are free to use):**
- Hero: helix draws in and slowly rotates; headline text reveals line by line.
- Journey map: an SVG path draws as the visitor scrolls; module nodes light up on arrival; a small marker travels along the path.
- Section reveals: fade and rise on scroll, staggered, never more than about 600 ms each.
- Page transitions between rooms (a quick wipe or fade), not a full page flash.
- Micro-interactions: hover and focus states on cards, buttons, and concept chips; animated counters where numbers appear; smooth progress bar updates.
- Mini-games: responsive feedback animations (value changes, outcome reveals).
- **Required:** respect `prefers-reduced-motion`. When reduced motion is on, disable parallax, path drawing, and rotation, and show static final states.
- Keep animation purposeful: it explains something (progress, flow, cause and effect) rather than decorating.

**Accessibility and quality bar:**
- WCAG AA contrast, visible keyboard focus, semantic HTML landmarks, alt text on all images, `aria-live` for game feedback, every game fully playable by keyboard.
- Fully responsive: test at 360, 768, 1280, and 1920 px widths. Phone and laptop must both feel intentional.
- Performance: first load under about 3 seconds on average broadband, total initial JS small, images compressed, no layout shift, no console errors.
- No login, no popups, no autoplay audio. Works in current Chrome, Safari, Firefox, and Edge.

## 6. Page specifications

### 6.1 Landing (`index.html`)
Full-screen hero with the animated helix, working title, the guiding question, a one-line description, and a primary "Begin the journey" button. Below: a short 3-step "How this works" strip (explore the map, play 4 mini-games, get your helix profile) and a team strip (names only). A small "Skip animation" control.

### 6.2 Journey hub (`journey.html`)
Scroll-driven vertical (mobile) or horizontal-feel (desktop) map from Module 1 to Module 4. Each stop shows the module title, 1-sentence theme, a status badge (not started, visited, game completed), and a link into the room. The triple helix thread runs through all four. A fifth stop at the end leads to the Integration Lab and Profile, locked until at least 1 game is completed (not all 4), with a plain explanation of why.

### 6.3 Module room template (`module-N.html`, built from content JSON)
Every room uses the same layout so content can be dropped in without code changes:
1. **Header:** module number, title, theme sentence, accent color, owner tag (dev only).
2. **Why it matters:** 2 to 3 short paragraphs.
3. **Key concepts:** 3 to 5 expandable concept cards (term, plain-language definition, course source, citation).
4. **Real-world example:** one case with a short narrative, an image or simple graphic, and a citation.
5. **Triple helix lens:** how academia, industry, and government each appear in this module (3 short notes, color-coded).
6. **Our work:** the team's papers and submissions for this module, shown as cards with title, author(s), short blurb, and a view or download link (PDF). Individual reflection papers sit here too.
7. **Mini-game:** embedded, with intro, play area, result, and a "what this shows" debrief tied back to concepts above.
8. **Bridge:** one sentence connecting to the next module, with a "Next" button.

### 6.4 Module notes and anchor readings
Anchors come from the course files and must be verified against the actual readings by the teammates. Treat these as suggested starting points, not final content.

- **Module 1: Nature and practice of science; S&T in the Philippines; intellectual property rights; universities and national development; technology and the rise of civilizations.** Game theme: the triple helix budget.
- **Module 2: Social perspectives in understanding S&T (e.g., social shaping of technology, technology push and demand pull, functionalism and conflict views); longevity and modern medicine; ICT and AI, the internet, smartphones, and social media logic.** Game theme: who gets a say in how a technology develops.
- **Module 3: Disaster science, technology, and society; climate change and the Holocene; the good life.** Game theme: responding to a disaster or climate problem. Include the team's Montreal Protocol example as a short case card.
- **Module 4: Evolution; origins of life; biodiversity; cosmology; space exploration.** Game theme: choosing which research frontier gets funded.

### 6.5 Integration Lab (`integration.html`)
A visual map of cross-module connections (6 to 10 "threads" such as *who decides*, *limits and responsibility*, *evidence and uncertainty*, *benefits and who bears the costs*). Each thread links to the 2 or more modules where it appears. Includes a **triple helix explorer**: click academia, industry, or government to highlight where that sector shows up in every module. Threads are data-driven (`content/integration.json`) so teammates can add or edit them.

### 6.6 Helix Profile (`profile.html`)
Reads the choices from all completed games and shows which sector the visitor leaned on most (academia, industry, government, or balanced), with a short, non-judgmental explanation of what that means and why the three sectors need each other. Shows the animated helix reshaped by their choices. Ends with a **call to action** (3 concrete things a student can do to raise awareness or act, written by the team in `content/calltoaction.json`) and a "Replay" button. Must work with partial progress (1 to 3 games done) and say so honestly.

### 6.7 Reflections (`reflections.html`)
One card per team member: name, photo or initial avatar (optional), 3 to 4 sentence takeaway, and a link to their individual reflection paper if available. Data from `content/reflections.json`.

### 6.8 Sources (`sources.html`)
Alphabetical APA 7 reference list built automatically from every citation key used in the content files. Each in-text citation on the site links to its entry. No entry may be added by the builder; entries come only from `content/sources.json`.

### 6.9 About the Project (`about.html`)
Concept, audience, how the 4 modules and the helix thread fit together, a "how to use this site" note, **team contributions** (from `content/team.json`), tools used, and an AI-use note. Keep wording factual and editable by the team.

## 7. Mini-game specifications

**Shared rules:** 3 to 5 minutes each, mobile and keyboard friendly, no timers that punish, no personal data collected. Each game ends with (a) an outcome screen, (b) a plain-language "what this shows" debrief linked to the module's concepts, and (c) a sector-lean score (academia, industry, government) saved for the profile page. Outcomes are a **simplified learning model**, labeled as such, not claims about real-world precision.

**All games are data-driven.** Scenarios, options, outcomes, and debrief text live in `content/games/gameN.json` so teammates can edit them without touching code. One shared game engine renders all four.

- **Game 1, Triple Helix Budget (Module 1):** Visitor splits a limited pool of "research effort" across academia, industry, and government over 3 rounds. Between rounds, an event hits (for example one sector loses funding or access). Visitor adapts. Outcome shows which collaborations carried progress and what happened when one sector was weak. Sector-lean = where they put the most.
- **Game 2, Who Gets a Say (Module 2):** Visitor picks a role (student, company, government, or other relevant social group) and makes 3 to 4 decisions on how a technology such as AI in school should be used or limited. After each choice, other groups react. Outcome shows how different roles lead to different results, tied to the social shaping concepts from the reading. Sector-lean = which group's priorities they favored.
- **Game 3, Respond to the Crisis (Module 3):** Visitor faces a disaster or climate scenario and chooses responses (prevention, preparedness, response, adaptation). Outcome shows trade-offs and who was protected or left out. Includes the Montreal Protocol case card as a "what coordinated action looked like" example. Sector-lean = who they relied on to act.
- **Game 4, Fund the Frontier (Module 4):** Visitor chooses which research projects get funded (for example a space mission, an origins-of-life lab, a biodiversity survey) with limited resources, and sees what knowledge and benefits each adds to a growing "knowledge map." Outcome shows who funds and who benefits. Sector-lean = which funder they chose.

## 8. Content system and extensibility (important)

The site is a **static engine plus content files**. Teammates add or change content by editing JSON and dropping files in folders. No code changes needed.

### 8.1 Folder structure
```
/index.html, /journey.html, /module-1.html ... (page shells)
/css/            tokens.css (colors, type, spacing), base.css, components.css, pages.css
/js/             config.js, main.js, router-transitions.js, content-loader.js,
                 progress.js, game-engine.js, helix-canvas.js, journey-map.js
/js/vendor/      gsap + ScrollTrigger + SplitText (local copies)
/content/        site.json, modules/m1.json ... m4.json, games/game1.json ... game4.json,
                 integration.json, reflections.json, sources.json, team.json, calltoaction.json
/assets/         img/, icons/, fonts/, docs/ (team PDFs only)
/extras/         empty slot for new pages
/BRIEF.md, /CONTENT-GUIDE.md, /README.md
```

### 8.2 Module content schema (`content/modules/mN.json`)
```json
{
  "id": "m1",
  "number": 1,
  "title": "TODO",
  "theme": "TODO one sentence",
  "owner": "Jayden | Rafa | Aidan",
  "status": "draft | review | final",
  "whyItMatters": ["paragraph", "paragraph"],
  "concepts": [
    { "term": "", "definition": "", "source": "citationKey", "page": "" }
  ],
  "example": { "title": "", "story": "", "image": "", "caption": "", "source": "citationKey" },
  "helixLens": { "academia": "", "industry": "", "government": "" },
  "work": [
    { "title": "", "type": "group | individual", "authors": [""], "blurb": "", "file": "assets/docs/..." }
  ],
  "bridge": "",
  "blocks": []
}
```

### 8.3 Content block types (for the optional `blocks` array)
`text`, `callout`, `quote` (under 15 words, with citation), `image`, `pdf`, `video-embed`, `timeline-item`, `concept-card`, `compare` (two-column), `data-chip`, `game-embed`, `link-card`. Each block has `type`, `data`, `owner`, `status`. The renderer must ignore unknown block types safely and log a warning in development.

### 8.4 Extension points (leave these in place)
1. **Add a page:** drop an HTML shell in `/extras/` and add one entry in `content/site.json` `nav` and `pages`. The nav and sitemap build from this file.
2. **Add a module section:** add a block to `blocks`.
3. **Add a game:** add a `gameN.json` and reference it from a module JSON; the engine supports `choices`, `sliders`, and `ranking` mechanics.
4. **Add an integration thread:** add an entry to `integration.json`.
5. **Add more team members, papers, or sources:** append to the relevant JSON.
6. **Reserved slot for Rafa's work:** keep a clearly labeled, empty, theme-consistent area in each module room ("Team contribution: Rafa") and a placeholder page `extras/rafa.html` so his module content, summary material, or extra interactive pieces plug in without redesigning.
7. **Global search or glossary (optional):** if time allows, a glossary page generated from all `concepts` across modules.

### 8.5 Teammate guide
Create `CONTENT-GUIDE.md` (plain language, 1 page) explaining how to fill a module JSON, what a good concept card and example look like, how to name citation keys, and how to mark `status`. It must include a copy-paste empty template for each JSON file.

## 9. Files and assets the team will supply

Ready or arriving: the team's group papers, individual reflection papers (PDF), member names and short takeaways, citation details (author, year, title, source, page), and any original images. Missing files at build time must not block the build: use the placeholder system. Compress images, use WebP or SVG, and name files in lowercase with hyphens.

Before publishing any team PDF, remove grades, instructor comments, and anything with student ID numbers.

## 10. Technical requirements

- Plain HTML, CSS, and JavaScript. No build step, no framework, no backend, no database.
- ES modules where helpful. All third-party libraries (GSAP, ScrollTrigger, SplitText) vendored locally under `/js/vendor/` so the site works offline and never depends on a CDN being up.
- All paths relative so the site works on GitHub Pages in a subfolder or on Netlify.
- Store only non-personal progress in `localStorage`, wrapped in try/catch. The site must still work if storage is unavailable.
- Add a sensible `<title>`, meta description, and social preview tags to every page. Add a tiny, readable 404 page.
- Code quality: small commented modules, CSS custom properties for the whole design system, no inline styles except dynamic values, no console errors or warnings in production.

## 11. Build phases and definition of done

1. **Plan and design system:** read this brief, propose the file structure and a design system (tokens, type scale, components, motion rules). Wait for approval.
2. **Skeleton:** page shells, nav, global styles, content loader, placeholder system, `config.js`.
3. **Hero and journey map:** helix animation, scroll-drawn path, module nodes, progress tracker.
4. **Module room template:** render all 4 rooms from JSON with placeholder content.
5. **Game engine and 4 games:** one at a time, each tested before the next.
6. **Integration Lab, Profile, Reflections, Sources, About.**
7. **Content swap-in:** replace placeholders with teammate content as it arrives; re-test.
8. **Polish and QA:** animation pass, accessibility, performance, responsive checks (section 12).
9. **Deploy:** publish to a public, no-login URL and re-run the checks on the live link.

**Done means:** all 4 rooms and games work end to end; the profile screen works with partial and full progress; no console errors; no visible placeholders when `SHOW_PLACEHOLDERS` is false; every citation resolves to the Sources page; passes the checks in section 12 on desktop and phone.

## 12. QA checklist (run with a real browser and screenshots)

- Use Playwright (or another browser tool) to open the site at 360, 768, 1280, and 1920 px. Take screenshots and fix layout, overflow, and contrast issues.
- Play every game to completion by mouse and by keyboard only.
- Test with `prefers-reduced-motion` on.
- Run Lighthouse (or equivalent): target 90+ for performance, accessibility, best practices, and SEO. Report scores and fixes.
- Test in a private window with storage cleared; test with `localStorage` blocked.
- Click every link and nav item; check every PDF opens.
- Verify no broken images, no 404s, no console errors.
- Verify the live URL loads without login on a phone using mobile data.
- Export a backup: screenshots of each page, and a PDF of key pages if feasible.

## 13. Deployment

Deploy as a static site to GitHub Pages, Netlify, or Cloudflare Pages (free). Use a clean URL. Confirm HTTPS and that the link opens for someone who is not signed in to anything. Keep the repo so teammates can request changes.

## 14. First instructions to Claude Code

Before writing any code:
1. Read this entire brief.
2. Reply with: (a) a short summary of what you will build, (b) the proposed folder structure, (c) the design system proposal (palette values, font pairing, type scale, 5 key components, and the motion rules), (d) the order you will build in, and (e) any questions or risks.
3. Wait for approval, then build phase by phase, committing after each phase and listing open questions at the end of each one.
