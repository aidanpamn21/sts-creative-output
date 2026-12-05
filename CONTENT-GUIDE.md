# Content guide for the team

All the words on the site live in the `content/` folder as `.json` files. To change the site, edit those files. You never need to touch the code.

## The 6 rules

1. **Edit only the text between quote marks.** Keep every `"`, `,`, `[ ]` and `{ }` exactly where it is. One missing comma breaks the whole file. Check your file at [jsonlint.com](https://jsonlint.com) before you save it.
2. **Leave a field empty (`""`) if you don't have it yet.** The site shows a yellow "Content needed from [name]" tag in its place. At launch, empty parts are hidden automatically.
3. **Every fact needs a source.** Add the source to `content/sources.json` once, then use its key wherever you cite it.
4. **Set `status`** on what you write: `"draft"` (still writing), `"review"` (ready for a teammate to check), or `"final"` (checked).
5. **Blue "Draft by the builder" tags** mark text the builder wrote: the profile explanations on the Summary page. Only game 1 is shown (approved); games 2 to 4 stay hidden. **These stay hidden at launch until you review them.** To approve one, read it, fix anything, then change `"status": "draft"` to `"review"` or `"final"`, and delete the line `"draftedBy": "builder"`. Each game file has two of these: one at the top (the whole game) and one inside `"debrief"`.
6. **PDFs go in `assets/docs/`** and images in `assets/img/`. Use lowercase names with hyphens: `m2-group-paper.pdf`. Before adding a PDF, remove grades, teacher comments, and student ID numbers.

## Formatting inside text

- `*italic*` for titles of books and journals
- `**bold**` for strong emphasis (use rarely)
- `[link text](https://example.com)` for a link

## Citation keys

A key is a short name for one source: the first author's surname plus the year, all lowercase, no spaces. Examples: `bijker1995`, `doh2020`. If an author has two sources in one year, add a letter: `doh2020a`, `doh2020b`.

In `content/sources.json`, each source has:

- `key`: the short name
- `cite`: how it appears in the text, for example `Bijker, 1995`
- `apa`: the full APA 7 reference, with titles in `*asterisks*`

The site adds the page number itself when you fill in `page`.

## What good content looks like

**A concept card** explains the idea in 1 to 2 plain sentences, as if to a classmate who missed the lecture. Then give its source and page.

> Term: Technology push
> Definition: When a new invention drives change, and people find uses for it after it exists. The opposite of demand pull, where people's needs come first.

**A real-world example** is one specific case (a place, a year, a decision), told in 3 to 5 sentences. Say who decided what, and what happened. Use an image you made yourself or one you are allowed to use, and credit it in the caption.

**A quote** must be under 15 words, with its source and page.

## How to check your work

Open the site, find your part, and look for yellow tags. A yellow tag means something is still missing. When `SHOW_PLACEHOLDERS` in `js/config.js` is switched to `false` for launch, every yellow tag disappears and its part is hidden.

To preview on your own computer, open a terminal in the project folder and run `python3 -m http.server 8000`, then go to `http://localhost:8000`. Opening `index.html` by double-clicking it will **not** work, because browsers block the content files in that mode.

---

## Copy-paste templates

### `content/modules/mN.json` (one per module)

```json
{
  "id": "m1",
  "number": 1,
  "title": "",
  "theme": "",
  "owner": "",
  "status": "draft",
  "topics": [""],
  "whyItMatters": ["", ""],
  "concepts": [
    { "term": "", "definition": "", "source": "", "page": "" },
    { "term": "", "definition": "", "source": "", "page": "" },
    { "term": "", "definition": "", "source": "", "page": "" }
  ],
  "example": { "title": "", "story": "", "image": "", "imageAlt": "", "caption": "", "source": "", "page": "" },
  "helixLens": { "academia": "", "industry": "", "government": "" },
  "work": [
    { "title": "", "type": "group", "authors": [""], "blurb": "", "file": "assets/docs/" }
  ],
  "game": "game1",
  "rafa": { "title": "Team contribution: Rafa", "items": [ { "title": "", "text": "", "link": "", "linkLabel": "" } ] },
  "bridge": "",
  "blocks": []
}
```

### Extra blocks (add any of these to `"blocks"`)

```json
{ "type": "text", "owner": "", "status": "draft", "data": { "text": ["paragraph", "paragraph"] } }
{ "type": "callout", "owner": "", "status": "draft", "data": { "title": "", "text": "", "source": "", "page": "" } }
{ "type": "quote", "owner": "", "status": "draft", "data": { "text": "", "source": "", "page": "" } }
{ "type": "image", "owner": "", "status": "draft", "data": { "src": "assets/img/", "alt": "", "caption": "", "source": "" } }
{ "type": "pdf", "owner": "", "status": "draft", "data": { "file": "assets/docs/", "title": "", "text": "" } }
{ "type": "video-embed", "owner": "", "status": "draft", "data": { "url": "https://www.youtube-nocookie.com/embed/VIDEO_ID", "title": "", "caption": "" } }
{ "type": "timeline-item", "owner": "", "status": "draft", "data": { "when": "", "title": "", "text": "" } }
{ "type": "concept-card", "owner": "", "status": "draft", "data": { "term": "", "definition": "", "source": "", "page": "" } }
{ "type": "compare", "owner": "", "status": "draft", "data": { "left": { "title": "", "text": "" }, "right": { "title": "", "text": "" } } }
{ "type": "data-chip", "owner": "", "status": "draft", "data": { "value": "", "label": "", "source": "", "page": "" } }
{ "type": "game-embed", "owner": "", "status": "draft", "data": { "game": "game5" } }
{ "type": "link-card", "owner": "", "status": "draft", "data": { "url": "", "title": "", "text": "" } }
```

### `content/sources.json`

```json
{
  "sources": [
    { "key": "", "cite": "", "apa": "", "url": "" }
  ]
}
```

### `content/integration.json`

```json
{
  "threads": [
    { "id": "", "title": "", "question": "", "modules": ["m1", "m3"], "sectors": ["academia"], "note": "", "source": "", "page": "", "owner": "", "status": "draft" }
  ]
}
```

### `content/reflections.json`

```json
{
  "members": [
    { "name": "", "photo": "", "takeaway": "", "paper": "assets/docs/" }
  ]
}
```

### `content/team.json`

```json
{
  "members": [
    { "name": "", "role": "", "contributions": ["", ""] }
  ]
}
```

### `content/calltoaction.json`

```json
{
  "intro": "",
  "actions": [
    { "title": "", "text": "", "link": "", "linkLabel": "" },
    { "title": "", "text": "", "link": "", "linkLabel": "" },
    { "title": "", "text": "", "link": "", "linkLabel": "" }
  ]
}
```

### `content/games/gameN.json` (a new game)

```json
{
  "id": "game5", "module": "m1", "title": "", "status": "draft", "owner": "",
  "intro": { "text": [""], "howToPlay": "", "time": "About 3 minutes" },
  "steps": [
    { "type": "choices", "title": "", "prompt": "", "options": [
      { "id": "a", "label": "", "lean": { "academia": 2 }, "feedback": "", "reactions": [ { "group": "", "text": "" } ] }
    ] },
    { "type": "sliders", "title": "", "prompt": "", "pool": 100, "step": 10,
      "event": { "title": "", "text": "" }, "limits": { "government": { "max": 20 } },
      "results": { "academia": "", "industry": "", "government": "", "balanced": "" } },
    { "type": "ranking", "title": "", "prompt": "", "fund": 2, "items": [ { "id": "", "label": "", "detail": "", "adds": "", "lean": {} } ] }
  ],
  "outcomes": {
    "academia": { "title": "", "text": "" }, "industry": { "title": "", "text": "" },
    "government": { "title": "", "text": "" }, "balanced": { "title": "", "text": "" }
  },
  "debrief": { "status": "draft", "text": [""], "concepts": ["term from this module's concepts"] }
}
```

### A new page in `extras/`

1. Copy `extras/rafa.html` to `extras/your-page.html` and change `data-extra="rafa"` to `data-extra="your-page"`, plus the title and description at the top.
2. Create `content/extras/your-page.json`:

```json
{ "title": "", "owner": "", "intro": "", "blocks": [] }
```

3. To put it in the menu, add `{ "id": "your-page", "label": "", "href": "extras/your-page.html" }` to `"nav"` in `content/site.json`.
