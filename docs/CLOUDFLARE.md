# Cloudflare Pages — BBTK

Project: `bbtk-web`, production branch `main`. Static game: no Pages Functions, D1, R2 or paid service is needed. The deployed game does not call a game server.

## Automatic updates

The GitHub workflow builds and tests every push to `main`, including headless PC/mobile and original Lua story checks. Deployment runs only after those checks pass. One-time repository configuration is needed for Cloudflare authorization:

- `CLOUDFLARE_ACCOUNT_ID`: the Cloudflare account owning `bbtk-web`.
- `CLOUDFLARE_API_TOKEN`: a scoped API token with Account / Cloudflare Pages / Edit for that account.

Add them as GitHub Actions repository secrets in Settings → Secrets and variables → Actions. Do not put a token in source code or send it in chat. An existing Wrangler OAuth login works for manual deploys on this machine; it is not copied into GitHub secrets.

Until these secrets exist, the workflow reports that automatic deployment is not configured; build/test artifacts still work. A successful build alone does not prove the website updated. Check the deploy step and its returned URL.

An alternative is a new Cloudflare Pages project using Git integration with this repo; that connection also needs a one-time owner action in Cloudflare. The current project uses Direct Upload, consistent with the owner's other games.

## Manual build/deploy

```sh
npm test
npm ci
npx playwright install chromium
npm run test:browser
npx wrangler pages deploy dist --project-name bbtk-web --branch main
```

Use the existing authenticated Cloudflare account. This project uses only static assets. No paid plan, custom domain or extra product is required. Every built asset is checked against the Pages 25 MiB file limit.

## Updates and offline saves

Data files use content hashes. Code-only changes retain the same sprite/map filenames. The page asks for fresh HTML; hashed assets may be cached. The offline button installs the complete current bundle through a service worker. A new offline bundle activates after old tabs are closed; export a JSON save before clearing browser storage. Keep localStorage key `pokebbtk-standalone-v001` and save schema v1 across updates.

Cloudflare limits: https://developers.cloudflare.com/pages/platform/limits/
CI deployment: https://developers.cloudflare.com/pages/how-to/use-direct-upload-with-continuous-integration/
