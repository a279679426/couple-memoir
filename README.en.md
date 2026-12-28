# Couple Memoir

[简体中文](README.md) · **English** · [Project details](https://a279679426.github.io/en/couple-memoir.html)

## How can I build a page-turning photo album organized by year?

Assemble photos, stories and wishes into a digital keepsake for two. Organize chapters by year and connect each story to the photos behind it.

```mermaid
flowchart LR
  A["Stories and photos"] --> B["Shared memory"] --> C["Yearly chapter"] --> D["Album view"]
```

## Check the data model

Test the data layer with Node.js 22.18+. Inspect `client.config.example.json` to see which fields can vary across deployments.

```sh
node --test tests/home-domain.test.mjs
```

Start with the ten domain tests. Follow the cover image through `public/memoir.js` and the management view to understand how stories and albums share photos.

## Usage notes

10 data logic tests passed. The standalone build is incomplete.

The full build also needs `vendor/couple-ludo/gameLogic.ts`, `public/vendor/` and `deploy/node/environment.example`. Restore matching copies and run `pnpm run build:node` before `pnpm run test:memoir`.

## Files and resources

[client.config.example.json](client.config.example.json) · [public/memoir.js](public/memoir.js) · [scripts/build-node.mjs](scripts/build-node.mjs) · [scripts/package-client.mjs](scripts/package-client.mjs) · [License](LICENSE) · [Third-party notices](THIRD_PARTY_NOTICES.md)
