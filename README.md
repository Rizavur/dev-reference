# Dev Reference

An interactive quick-reference for developer topics, starting with **JWT, JWS & JWE**.

**Live site:** https://rizavur.github.io/dev-reference/

## What's inside

- **JWT, JWS & JWE**: token anatomy, a live sign-and-verify playground, signing algorithms,
  an animated JWE walkthrough, nested JWTs, JWK/JWKS, real-world token handling,
  a validation checklist, attacks and fixes, and code recipes.

## Tech

- **React 19 + TypeScript** (strict mode), built with **Vite**
- **Vitest** unit tests for the token and search logic
- **ESLint** (typescript-eslint + React Hooks rules), zero warnings allowed
- **GitHub Actions** runs lint, type-check, tests and build on every push and pull request,
  then deploys `main` to GitHub Pages

## Getting started

Requires Node 20.19 or later.

```sh
npm install
npm run dev        # local dev server with hot reload
npm run check      # lint + type-check + tests (what CI runs)
npm run build      # production build into dist/
npm run preview    # serve the production build locally
```

## Project layout

```
src/
  main.tsx                 Entry point
  App.tsx                  App shell: picks the page for the current route
  styles.css               All styling; colours and sizes are named variables at the top
  app/                     Navigation pieces: routing, search, sidebar, tab bar, icons
  pages/                   Library, Search, Topic and Not Found pages
  components/ui/           Shared building blocks (Callout, CodeBlock, DataTable, …)
  components/*.tsx         Interactive widgets, one per file
  lib/jwt.ts               base64url + HS256 helpers (Web Crypto), with tests
  topics/types.ts          The Topic and Section types
  topics/index.ts          The list of topics
  topics/jwt.tsx           The JWT topic
  topics/_template.tsx     Copy this to start a new topic
```

## Adding a topic

1. Copy `src/topics/_template.tsx` to `src/topics/<name>.tsx` and fill it in.
2. Import it in `src/topics/index.ts` and add it to `TOPICS`.

The sidebar, library, search and section links pick it up automatically, and TypeScript
checks that every section has an id, title, summary, keywords and content.

## Design principles

The UI follows Apple's Human Interface Guidelines:

- System font with Dynamic Type support; 17pt body text, nothing below 11pt
- Text contrast of at least 4.5:1 in both light and dark appearance
- 44pt touch targets
- A tab bar on phones that becomes a sidebar on wide screens
- Light and dark follow the system, with no in-app switch
- Respects Reduce Motion, Reduce Transparency and Increase Contrast
- Keyboard accessible: visible focus, a skip link, arrow keys in segmented controls, `/` to search

## Routing

Pages use the URL hash (`#jwt`, `#search`) so every page can be bookmarked and the site works
on GitHub Pages without server-side routing.
