<div align="center">

# zyper.

**Adaptive typing practice that builds skill you keep.**

Lessons that aim at your slowest keys and letter pairs, a 3D mechanical keyboard that shows which finger to use, and progress that never leaves your browser.

[**Try it live →**](https://ombdj1209.github.io/zyper/)

<br />

<img src=".github/assets/zyper-light.png" alt="Zyper practice screen in light mode with a cream mechanical keyboard" width="860" />

</div>

---

## Contents

- [Why Zyper](#why-zyper)
- [Features](#features)
- [How the adaptive engine works](#how-the-adaptive-engine-works)
- [Privacy](#privacy)
- [Getting started](#getting-started)
- [Scripts](#scripts)
- [Project structure](#project-structure)
- [Testing](#testing)
- [Deployment](#deployment)
- [Tech stack](#tech-stack)
- [Credits](#credits)

## Why Zyper

Most typing trainers reward a single high score on text you have already seen many times. That measures familiarity, not skill. Zyper is built around three ideas:

1. **Practise patterns, not passages.** Fast typists move in chunks: letter pairs and short sequences, not single keys. Zyper finds the transitions that slow *you* down and builds lessons around them.
2. **Check that the skill transfers.** Some words are held back from practice. Typing them later shows whether your speed holds on text you have never drilled.
3. **Give guidance, then take it away.** The keyboard guide and pace underline help early in a lesson, then step back so you don't come to depend on them.

## Features

### Practice modes

| Mode | What it does |
| --- | --- |
| **Adaptive** | Builds each lesson around the key or letter pair that is currently slowest for you, in varied words. |
| **Unfamiliar** | A transfer check on words held back from your practice lessons. |
| **60s sprint** | A fixed one-minute speed test. The timer keeps running through pauses. |
| **Code** | Original JavaScript snippets with full punctuation and syntax. |
| **Your text** | Paste up to 2,000 characters of your own. It stays on your device. |

Letters are introduced in English frequency order (`e n i t r a s o l u …`). You can add letters manually at any time, or unlock all 26.

### Mechanical keyboard guide

<img src=".github/assets/zyper-dark.png" alt="Zyper in dark mode with a navy keyboard" width="860" />

- A 60% ANSI keyboard built in CSS, tilted in 3D as if sitting on a desk, with keys that travel when pressed.
- The **next key glows orange**, and the keys belonging to the finger that should press it are outlined. A ten-dot hand diagram and a caption ("next R · left index") name that finger.
- **12 colourways:**
  - Cream (default), Midnight, Graphite, Sage, Navy, Terracotta;
  - Rose, Lavender, Teal, Mustard, Cherry, Arctic.
- **Layouts:** QWERTY, Colemak, Dvorak and AZERTY.
- An optional mechanical switch sound.

### Pace guide

An orange underline moves through the text at your recent median speed plus 5%, so you have a rhythm to chase. It fades out halfway through each lesson, so you finish on your own. Turn it on or off with one click above the text.

### Results that tell you what to do next

After each session you get:
- **Headline numbers:** words per minute (with the change versus your last five sessions), accuracy, rhythm consistency, mistakes and time.
- **A per-word speed chart:** words with mistakes are highlighted.
- **Slowest keys, slowest letter pairs and mix-ups:** mix-ups show the key you meant and the one you pressed instead.
- **One concrete next step,** chosen by priority: a key you keep mixing up, then a slow letter pair, then a slow key, then the gaps between words.
- **A one-click drill** for any slow key or letter pair.

### Skills map

- **Every letter at a glance:** each one is marked as introduced, developing or retained, with model confidence and upper-tail speed.
- **Your slowest letter pairs,** collected across all sessions, each with a drill button.
- **A delayed transfer check,** suggested once 24 hours have passed.

### Journal and backup

- **Full session history.**
- **JSON export and import.** Imports skip sessions you already have.
- **Persistent browser storage** if you ask for it, so the browser is less likely to clear your data.

### Report card

A 1200 × 630 shareable image of any session: speed, accuracy, rhythm, per-word bars and your slowest letter pair. Download it as a PNG or copy it to the clipboard.

### Friend duels *(server deployment only)*

Create a room, share the code, and race a friend on the same words for 60 seconds. Duels need the server API, so they are hidden in the static GitHub Pages build.

### Comfort and accessibility

- **Light and dark themes,** switched from a toggle in the header.
- **Focus mode:** shows only the text.
- **Your system's reduced-motion setting is respected.**
- **Readable text:** untyped text meets WCAG AA contrast.
- **Responsive down to 320 px wide.** The keyboard guide hides on narrow screens.

## How the adaptive engine works

Every keystroke is recorded with its timing. The model sorts evidence for each **key**, each **transition** (letter pair) and each **word boundary** into three outcomes:

- fast and correct;
- slow but correct;
- wrong on the first attempt.

Each skill's confidence is a Beta-distribution bound computed from those counts. The model's incomplete-beta function is implemented from scratch in [`lib/cadence/model.ts`](lib/cadence/model.ts). A skill counts as **retained** only when the model is confident that its error rate is low *and* that it is usually fast. Repeated identical words carry capped weight, so drilling one word cannot inflate the score.

The lesson generator ([`lib/cadence/generator.ts`](lib/cadence/generator.ts)) uses those estimates to pick a focus. It then builds a passage in which the focus appears in varied words: about one turn in four in normal lessons, and most turns in a drill. Planning runs in a Web Worker, so the typing surface never stutters.

## Privacy

- **No account, no tracking, no analytics.**
- **Your keystrokes stay on your device:** keystroke timing and sessions are stored in your browser (IndexedDB), and settings in `localStorage`.
- **What friend duels send:** a display name, the text you typed and a count of attempts, never keystroke timing. The server scores the result itself and stores room tokens only as hashes.

## Getting started

**Requirements:** Node.js 22.13 or newer.

```bash
git clone https://github.com/ombdj1209/zyper.git
cd zyper
npm install
npm run dev
```

Then open <http://localhost:3000>.

The dev server runs the full app, including the duel API, on a local Cloudflare D1 database (Miniflare). To use duels locally, apply the schema in [`drizzle/`](drizzle/) to the local database first.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server (vinext + Vite) |
| `npm run build` | Production build for Cloudflare Workers |
| `npm run build:pages` | Static build for GitHub Pages, written to `dist-pages/` |
| `npm start` | Serve the Workers build locally with Wrangler |
| `npm test` | Run the unit tests |
| `npm run lint` | Lint with oxlint |
| `npm run format` | Format with oxfmt |

## Project structure

```
app/
  page.tsx            The app shell: modes, views, settings, dialogs
  layout.tsx          Document head and metadata
  cadence.css         Design system and all component styles
  globals.css         Fonts and base tokens
  api/duels/route.ts  Friend-duel API (create, join, ready, finish)
components/cadence/
  surface.tsx         Typing surface: input, caret, pace guide, live stats
  mechanical.tsx      The 3D keyboard, finger map and colourways
  insights.tsx        Results panel, charts and history table
  report-card.tsx     Shareable PNG report card
  duel.tsx            Friend-duel panel
  icons.tsx           Custom icon set
lib/cadence/
  core.ts             Types, settings, scoring and session validation
  model.ts            Bayesian skill model
  generator.ts        Lesson planner
  corpus.ts           Word lists and code snippets
  learning.worker.ts  Off-main-thread lesson planning
  storage.ts          IndexedDB persistence
  duel-db.ts          D1 access for duels
db/schema.ts          Drizzle schema for duel rooms and players
drizzle/              SQL migrations
pages/                Entry point for the static GitHub Pages build
public/fonts/         Self-hosted variable fonts
tests/                Unit and end-to-end tests
```

## Testing

```bash
npm test               # 30 unit tests: scoring, model, generator, storage rules
node tests/e2e.mjs     # 48 browser checks (needs `npm run dev` running and Chrome installed)
```

The end-to-end suite drives headless Chrome through the DevTools Protocol. It covers:
- every practice mode, restarts, wrong keys and focus mode;
- the keyboard guide, the pace guide, results and the report card;
- letter-pair drills and every setting, including the keyboard colours and the theme toggle;
- the Journal, the Skills map, backup import and friend duels.

## Deployment

### GitHub Pages (static)

```bash
npm run build:pages
```

Publish the contents of `dist-pages/` to the `gh-pages` branch, with an empty `.nojekyll` file at its root. The build is served under `/zyper/`; change `base` in [`vite.pages.config.ts`](vite.pages.config.ts) for a different repository name. Friend duels are disabled in this build.

### Cloudflare Workers (full app, with duels)

```bash
npm run build
```

The output in `dist/` is a Cloudflare Worker. Bind a D1 database as `DB` and apply the migrations in [`drizzle/`](drizzle/).

## Tech stack

- **UI:** React 19 and TypeScript.
- **Framework:** [vinext](https://www.npmjs.com/package/vinext), a Next.js-compatible app router running on Vite.
- **Server:** Cloudflare Workers with D1 and Drizzle ORM, used only for duels.
- **Styling:** hand-written CSS with OKLCH colour tokens; Tailwind v4 is used for the base layer.
- **Components:** Base UI primitives (dialog, select, switch) and Lucide icons, plus a custom icon set.

## Credits

- **Design and development:** [@ombdj1209](https://github.com/ombdj1209).
- **Fonts:** [Bricolage Grotesque](https://github.com/ateliertriay/bricolage) and [JetBrains Mono](https://www.jetbrains.com/lp/mono/), both under the SIL Open Font License.
- **Research the design draws on:**
  - chunking in skilled typing (Yamaguchi & Logan);
  - the guidance hypothesis in motor learning, which is behind the fading pace guide;
  - the gap between practice performance and retained, transferable skill.

## License

No open-source license has been chosen yet, so all rights are reserved by the author. Open an issue if you would like to use or contribute to the code.
