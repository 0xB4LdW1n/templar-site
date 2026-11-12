# templar-site — the templar.red website

The public website of Templar: Templar Wallet (the home page), its documentation, and the lending
protocol (a "coming soon" page, its preview and its documentation). Italian first, English beside it
under `/en/`. Static pages only: no app and no server code live here.

It is an [Astro](https://astro.build) project. The pages are hand-written HTML in `.astro` files; React
components (shadcn/ui, Tailwind v4) mount as islands only where a page uses them.

| Path | What it is |
|---|---|
| `src/pages/` | the pages: `index.astro` (Templar Wallet), `wallet/docs/`, `lend/`, `lend/preview/`, `docs/` (protocol documentation), `404.astro`; the same tree again under `en/` |
| `src/components/` | the drawn Templar marks (`TemplarKnight.astro`, `TemplarCrusaders.astro`) and the React islands in `ui/` |
| `public/` | copied as it is: CSS, JS, fonts, images, `CNAME`, `robots.txt`, `sitemap.xml`, `.nojekyll`, `.well-known/security.txt` |
| `tools/` | `security-headers.mjs` (runs after every build) and helper scripts for screenshots, icons and drawings |
| `soon/` | the holding page, plain files, published instead of the site when the site is closed |
| `site/` | the build output as it was committed before the workflow built the site itself; no longer published, to be removed |

## Run and build locally

Node 22.12 or newer.

```bash
npm ci              # install the exact dependencies of package-lock.json
npm run dev         # http://localhost:4321, live reload
npm run build       # the static site in dist/, exactly what goes online
npm run preview     # serves dist/ (stop it with `npx astro preview stop`)
```

`npm run build` is `astro build` followed by `node tools/security-headers.mjs dist`, which writes
`dist/_headers` (see below) and fails the build on anything the Content-Security-Policy would break:
an inline event handler, a `javascript:` link, an expired `security.txt`.

Keep the Italian and the English page in step: they are two files with the same structure and the
same ids.

## How it goes online

A push to `main` runs `.github/workflows/pages.yml`. Its `PUBLISH_DIR` switch decides what goes online:

- `site` (today): the workflow runs `npm ci && npm run build`, checks that every page and every local
  reference in `dist/` exists, then uploads `dist/`.
- `soon`: the holding page in `soon/` is checked and uploaded as it is, with no build. Set
  `PUBLISH_DIR: soon` and push to close the site; set it back to `site` to open it.

The same folder goes to GitHub Pages (unless the repository variable `GH_PAGES` is `off`) and to
Cloudflare Pages, project `templar-site`, once the variable `CLOUDFLARE_ACCOUNT_ID` and the secret
`CLOUDFLARE_API_TOKEN` exist. Both run side by side until templar.red's DNS points at Cloudflare.
The custom domain **templar.red** is kept in `public/CNAME`, `soon/CNAME` and Settings → Pages.

**Security headers** (Content-Security-Policy, HSTS, X-Frame-Options, …) are in `_headers`, which only
Cloudflare Pages reads; GitHub Pages cannot send headers. The build writes it: every inline script of
the built pages is hashed into the policy, so a script the build did not produce cannot run.
`soon/_headers` is made by hand with `node tools/security-headers.mjs soon`; run it again if the
holding page ever gets an inline script. `public/.well-known/security.txt` tells researchers where to
report a vulnerability, and the build refuses it once its `Expires` date has passed.

## Where the downloads point

The buttons on the wallet page link to the latest release of
[0xB4LdW1n/TemplarWallet](https://github.com/0xB4LdW1n/TemplarWallet), by version-less name:

```
https://github.com/0xB4LdW1n/TemplarWallet/releases/latest/download/TemplarWallet-macos.dmg
                                                                   TemplarWallet-windows-x64-setup.exe
                                                                   TemplarWallet-windows-x64.zip
                                                                   TemplarWallet-linux-x64.tar.gz
                                                                   TemplarWallet-android-arm64.apk
                                                                   SHA256SUMS.txt
```

`/releases/latest` skips drafts and pre-releases, so those links work from the first `vX.Y.Z` tag on
the wallet repository and keep pointing at the newest version after that; until then they answer 404.

## Credits

Self-hosted, no CDN, no tracker. Fonts: Archivo, JetBrains Mono, Nunito, IBM Plex Sans (all OFL).
Icons: Flaticon UIcons (free licence: the footer credit "Icone: UIcons di Flaticon" must stay) and
Simple Icons for the platform marks (CC0; the marks belong to their owners). GSAP 3 in
`public/assets/js/vendor/`.
