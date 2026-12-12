# Shadewater Labs Web ⚗️

![Licence](https://img.shields.io/badge/licence-all%20rights%20reserved-lightgrey?style=flat-square) ![Live](https://img.shields.io/badge/live-shadewaterlabs.com-brightgreen?style=flat-square) ![Shadewater Labs](https://img.shields.io/badge/Shadewater%20Labs-%E2%9A%97%EF%B8%8F-6b4fa2?style=flat-square)

[Shadewater Labs](https://shadewaterlabs.com/) is Brin Shadewater's studio for games, open-source tools and experiments that occasionally escape the lab.

## Start with something you can try

- [Download an open-source tool](https://shadewaterlabs.com/projects#open-source-tools). Each card links to a versioned ZIP and an offline example you can run without an agent.
- [Send a note by fish](https://shadewaterlabs.com/fishmail). The [Futureproof Festival case study](https://shadewaterlabs.com/projects/futureproof) explains why a scheduling app needed an aquarium.
- [Install BrineSpace on Windows or macOS](https://shadewaterlabs.com/projects/brinespace#brine-download-heading), then [see how a room fits together](https://shadewaterlabs.com/projects/brinespace/asset-pipeline).
- [Build responsive WebP images with `srcset` and `sizes`](https://shadewaterlabs.com/projects/webp-example).
- [Check whether OAI-SearchBot can reach your site](https://shadewaterlabs.com/projects/seo-audit-example#run-this-check).

This repo is both portfolio and operating surface: a small lab bench with clean labels, sharp tools, and a few strange instruments humming in the corner. Every claim on it should be checkable against the repo it points at — no star counts, no download figures, nothing that is stale the day after it ships.

## ✨ What This Site Does

- Presents Shadewater Labs as the umbrella for AI tooling, web, and creative-technical work.
- Lists the **open-source releases** with category filters, GitHub release notes and offline examples. The homepage and projects page share [one catalogue](src/content/openSource.ts). When a tool ships, verify its named ZIP on GitHub, run the example from a fresh extraction and update the version and expected result together.
- Lists the **managed websites**: Brin Shadewater, this site, Data Goblin, InkMaster Studio, Strange Harvest and its merch store, and Lost Hills Online. Each card's date is the repo's last push, fetched at build time.
- Publishes the **toolkit**: third-party tools that survived contact with a deadline, with what each is used *for* and its honest caveat.
- Keeps robots, sitemap, and a pre-render shell aligned with the public site so the pages read correctly to crawlers that do not execute JavaScript.

## 🧰 Stack

- Vite
- React 19
- TypeScript
- Tailwind CSS
- Node.js 24 for development and CI
- Vercel deployment

## 🚦 Repository Status

Active portfolio/lab site. Changes should keep both presentation and proof-of-work quality in mind. An earlier version of this README described product pages for the SEO report, WebP tooling, InkMaster, and a tech-news surface — those routes are gone, and `vercel.json` permanently redirects their old URLs to `/projects`, `/websites`, and `/toolkit`.

## ⚙️ Local Development

```shell
npm ci
npm run dev
```

Production build:

```shell
npm run build
```

Preview a built site:

```shell
npm run preview
```

Run the same checks as [CI](.github/workflows/ci.yml).

```shell
npm run lint
npm test
npx playwright install --only-shell chromium
npm run test:browser
```

`npm test` builds the site and runs the Node tests. The browser suite runs separately.

## 🧭 Routes and source

- [Projects](https://shadewaterlabs.com/projects) brings together playable demos, case studies, open-source releases and prototypes.
- [Websites](https://shadewaterlabs.com/websites), [Toolkit](https://shadewaterlabs.com/toolkit), [Research](https://shadewaterlabs.com/research) and [About](https://shadewaterlabs.com/about) cover the rest of the studio.
- [Route definitions](src/lib/routes.ts) list the site pages and project guides. Look in [src/pages](src/pages) for the views and [src/content](src/content) for the data behind them.

## 🔦 Key Surfaces

- `src/content/openSource.ts` — the public releases. Every field must be checkable against the repo it names.
- `src/content/queue.ts` — what the lab is working on. No ship dates; when an item ships it moves out, it does not sit here marked done.
- `src/content/websites.ts` and `src/content/tools.ts` — the managed sites and the toolkit.
- `src/pages/ShadewaterLabs.tsx` — the primary landing page.
- `src/lib/seo.ts` and `src/lib/routes.ts` — discoverability and routing.
- `index.html` — carries the pre-render shell (`.seo-shell`) that non-JS crawlers read.

## 🛡️ The Pre-render Shell

`tests/prerender-shell.test.mjs` guards the visible text inside `index.html`. GPTBot, ClaudeBot, and PerplexityBot do not execute JavaScript; Googlebot does. Without the shell the site goes invisible to AI crawlers while Search Console and every visual check stay green. This repo is the one the fix pattern was copied *from* — the test is insurance, not a repair. It asserts against `dist/`, so a build step that strips the markup fails too.

## 📚 Documentation

- `docs/PROJECT-BRIEF.md`
- `docs/MAINTENANCE.md`
- `PRODUCT.md` and `DESIGN.md`
- `CONTRIBUTING.md`
- `SECURITY.md`
- `CHANGELOG.md`

## 🧪 Working Style

Keep the site crisp, direct, and useful. It should feel like a working lab with receipts: strong visuals, clear project context, and enough technical detail to trust the work. Say what a tool is used for, not what its marketing says it does.

## ✅ Review Checklist

- Run `npm run lint`.
- Run `npm test` and `npm run test:browser`.
- Review changed pages on desktop and mobile.
- Keep project descriptions specific: what it is, who it is for, and what proof exists.

---

## 📄 Licence

All rights reserved. This repository is public so the work can be read and referenced, not relicensed. The code, copy, and creative assets remain © Brin Shadewater / Shadewater Labs. If you want to use something here, ask.
