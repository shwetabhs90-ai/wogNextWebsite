# WogNext site

The marketing site for WogNext, built to `docs/DIRECTION.md` (v2) in the repository root. Vite, React and plain CSS.

## Run it

```bash
npm install
npm run dev
```

`npm run build` type-checks and writes the static site to `dist/`. `npm run preview` serves that build.

## Deploy on Cloudflare Pages

Connect the repository in the Cloudflare dashboard (Workers & Pages, Create, Pages, Connect to Git) and set:

| Setting | Value |
|---|---|
| Framework preset | None (or Vite) |
| Root directory | `wognext-site` |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Environment variable | `NODE_VERSION` = `22` |

The site is one page with no server code, so it needs no Functions, redirects or headers file. Every push to the production branch deploys; other branches get preview URLs.

## Where things live

- `src/styles/tokens.css` holds every colour, size, type and motion value. Components use only these tokens.
- `src/content.ts` holds the page copy, from DIRECTION.md section 4.
- `src/model.ts` is the savings model (46 working weeks × people × hours saved). The readout and the hour counter both read it.
- `src/sections/` has one file per section; `src/components/` has the shared parts (header, buttons, figures, film).
- The hero film: put `hero-wide` (2:1) and `hero-tall` (4:5), each as `.mp4`, `.webm` and a `.jpg` poster, in `src/assets/film/`. The plate picks one by width on the next build; until then it stays an empty dark plate.
- Every drawing is an anatomy figure in one camera (`src/figures/camera.ts`, azimuth 55°, elevation 30°), inked with the `--hairline-*` tokens. The work line (Fig. 5) and the station views in Services live in `src/figures/` and `figure/workline/`.
- The hour counter (Fig. 6) is drawn with the anatomy kit, copied into `figure/kit/` (MIT, see its LICENSE). Its geometry is `figure/counter/geometry.mjs` (`counterParts`), which the work line imports too. After changing it, run `node figure/counter/build.mjs` to rewrite `src/figures/counter-art.ts`. `--audit` proves the turned parts (it must print `audit passed`); `--page` also writes a check page for the anatomy skill's line check, which must print `line ends: 0`:

  ```bash
  node ~/.claude/skills/anatomy/scripts/lines.mjs figure/counter/counter-light.html
  ```

## Design checks

React Plumber checks the code against the tokens. `plumber.config.ts` points each family at `tokens.css`.

```bash
npx plumber check
```

It must report nothing new and no debt. In dev, press Alt+B on the page for its overlay.

`node scripts/shots.mjs <out-dir>` takes full-page screenshots at 1440, 1024 and 390 wide from the running dev server (port 5481), using the installed Google Chrome.
