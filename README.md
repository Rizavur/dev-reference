# Dev Reference

An interactive quick-reference for developer topics, starting with **JWT, JWS & JWE**.

Live site: https://rizavur.github.io/dev-reference/

## What's inside

- **JWT, JWS & JWE**: token anatomy, a live sign-and-verify playground, signing algorithms,
  an animated JWE walkthrough, nested JWTs, JWK/JWKS, real-world token handling,
  a validation checklist, attacks and fixes, and code recipes.

## How it's built

Plain React 18 + [htm](https://github.com/developit/htm) loaded from a CDN. There is **no build step**:
every file in the repo is exactly what the browser runs.

```
index.html              Page shell; loads React, htm and js/app.js
css/styles.css          All styling. Colours and sizes are named variables at the top
js/app.js               Navigation, search and routing (#topic-id in the URL)
js/lib/react.js         Re-exports React hooks and the `html` template tag
js/lib/encoding.js      base64url + HMAC helpers (Web Crypto)
js/components/          One file per widget (ui.js holds the small shared pieces)
js/topics/index.js      The list of topics
js/topics/jwt.js        The JWT topic content
js/topics/_template.js  Copy this to start a new topic
```

## Add a topic

1. Copy `js/topics/_template.js` to `js/topics/<name>.js` and fill it in.
2. Import it in `js/topics/index.js` and add it to `TOPICS`.

The sidebar, library, search and section links pick it up automatically.

## Run locally

ES modules need a web server (opening the file directly won't work):

```sh
python3 -m http.server 8000
# then open http://localhost:8000
```

## Design

Follows Apple's Human Interface Guidelines: system font with Dynamic Type, 17pt body text,
4.5:1 text contrast in light and dark, 44pt touch targets, a tab bar on phones that becomes
a sidebar on wide screens, automatic light/dark, and support for Reduce Motion,
Reduce Transparency and Increase Contrast.
