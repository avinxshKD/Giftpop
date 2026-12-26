# Giftpop

Wrap a New Year's gift for someone. It stays locked until midnight on January 1, 2027, in their own time zone.

Live: https://gift-pop.pages.dev

Next.js 16 on Cloudflare Workers through OpenNext. D1 stores gifts and inboxes, KV backs the Next cache.

The `giftpop` Worker has no public URL. A Cloudflare Pages project (`front/`) serves the static files and passes every other request to the Worker through a service binding.

## Develop

Node 22.19 or newer.

```sh
npm ci
npm run dev          # http://127.0.0.1:3027
npm test
npm run lint
npm run typecheck
```

`next dev` keeps its data in `.giftpop.sqlite`, built from the same migrations as D1. To run the real Worker locally:

```sh
npm run worker:build
npm run db:local
npx wrangler dev --local --ip 127.0.0.1 --port 8787
```

To run it behind the Pages front instead, build the front and start both from `front/`. The Pages config has to come first:

```sh
npx tsx scripts/pages.ts
cd front
npx wrangler pages dev --config wrangler.jsonc --config ../wrangler.jsonc --persist-to ../.wrangler/state --port 8788
```

## Deploy

```sh
npx wrangler d1 migrations apply giftpop-gifts --remote
npm run deploy
```

This deploys the Worker, then the Pages front. Bindings are in `wrangler.jsonc`: the `GIFTS` database, the `NEXT_INC_CACHE_KV` namespace and two rate limiters. `front/wrangler.jsonc` binds `APP` to the Worker.

## How it works

- A gift goes to a public pile (`/@name`), a private link (`/g/<id>`) or a random person who opted in to receive. Random gifts are anonymous.
- If nobody is receiving, a random gift waits for the next person who opts in. Nobody gets their own gift back; guests are tracked with an HTTP-only marker cookie.
- An inbox is an HTTP-only cookie and the database only keeps its hash. An optional recovery code, shown once, moves the inbox to another browser.
- Wrapped pages and preview cards never include the note, sender or present. The server checks opening time against midnight at the browser's January 1 offset. It's a festive gate, not security: nothing opens before 10:00 UTC on December 31.
- Each send carries a request ID, so a retry after a dropped response returns the first gift instead of sending a second one.
- Writes are rate limited by IP: 20 gifts and 10 inbox changes a minute per Cloudflare location.
- English, Spanish, French and Portuguese strings live in `lib/locales`.

## Artwork

`npm run artwork` regenerates the static part of the preview card.

The homepage shows a still of the 3D scene from `app/collection.css` until WebGL draws its first frame. If the default wraps, lighting or camera change, break at `onFirstFrame()` in `lib/theatre.ts` on a fresh load, run this in DevTools before the buffer clears and replace the rule:

```js
const still = document.createElement("canvas");
still.width = 880;
still.height = 589;
const ctx = still.getContext("2d");
ctx.imageSmoothingQuality = "high";
ctx.drawImage(canvas, 0, 0, still.width, still.height);
copy(`.collection-poster { background: center / contain no-repeat url("${still.toDataURL("image/webp", .78)}") }`);
```
