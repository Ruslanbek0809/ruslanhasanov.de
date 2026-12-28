# ruslanhasanov.de

Personal portfolio of Ruslan Hasanov. Static site built with [Astro](https://astro.build), plain CSS, no client-side framework. English at `/`, German at `/de/`.

## Run locally

Needs Node 22.23.4 or newer (developed on Node 26).

```sh
npm ci            # install the exact versions from package-lock.json
npm run dev       # dev server at http://localhost:4321
```

## Build

```sh
npm run check        # type and template diagnostics (astro check)
npm run build        # static output in dist/
npm run preview      # serve dist/ locally
npm run check:links  # after a build: every internal link must resolve
npm run check:layout # after a build: no sideways scrolling, header on one row (needs Chrome)
npm run check:browser # after a build: privacy, search tags, header, background scene (needs Chrome)
```

Both Chrome checks serve only the built files on 127.0.0.1. Run the file handler test separately with `node --test scripts/serve-dist.test.mjs`. The browser check derives expected project routes from English Markdown filenames. The build checks that German filenames match.

The npm scripts set `ASTRO_TELEMETRY_DISABLED=1`, so Astro sends no usage data.

## Where the text lives

Editing text never means touching components.

| What | English | German |
| --- | --- | --- |
| Home page (hero, highlights, experience, open source, about, skills, contact, SEO title/description) | `src/data/home.en.ts` | `src/data/home.de.ts` |
| Case studies (one Markdown file per project) | `src/content/projects/en/*.md` | `src/content/projects/de/*.md` |
| Imprint / privacy policy | `src/content/legal/en/*.md` | `src/content/legal/de/*.md` |
| Interface strings (navigation, buttons, labels, 404) | `src/i18n/ui.ts` (`en`) | `src/i18n/ui.ts` (`de`) |
| Email, GitHub, LinkedIn, CV paths | `src/config/site.ts` | (shared) |

Both home files follow the type in `src/data/types.ts`: if a field is missing in one language, `npm run check` fails.

## Add a project (case study)

1. Copy an existing file, e.g. `src/content/projects/en/llm-forecasting.md`, to `src/content/projects/en/<slug>.md`. The file name becomes the URL: `/work/<slug>/`.
2. Create the German version with the **same file name** in `src/content/projects/de/`. The build fails if a project exists in only one language.
3. Fill in the frontmatter (`order` sets the position on the home page; `wide: true` makes the card span both columns and shows `figures`) and write the Problem / Approach / Results sections in Markdown. Optional: `chart` (result bars as a percentage of a reference; on the card only with `wide: true`) and `flow` (steps, shown only on the card).
4. `npm run build`. The home page card, the case-study page, the next-project link and the sitemap update automatically.

## The background scene

`src/scene/` draws the stars, the Earth and the clouds of the day theme on one canvas in plain WebGL2, without a library.

- `scenes.ts`: where the camera is in each section. A section names its shot with `data-shot`. Start here to move the Earth.
- `index.ts`: the loop, the maps, the route and the way out when something fails.
- `shaders.ts`: air, surface, clouds and stars. `globe.ts`: directions, cities, the real position of the sun.
- With reduced motion it shows one still picture. Without WebGL2 or JavaScript the page is shorter. In dark mode it shows `src/assets/sunrise.webp`.
- On portrait screens and at widths up to 1024px the globe sits above the About text. Elsewhere they sit side by side.
- The maps in `src/assets/maps/` come from NASA images: `python3 scripts/make-maps.py <folder>`; the sources are listed in the script. Phones get the `-small` files. NASA asks for credit; it is in the footer.

## Add or replace the CV PDFs

1. Drop the file(s) into `public/cv/`, e.g. `public/cv/ruslan-hasanov-cv-en.pdf` and `public/cv/ruslan-hasanov-lebenslauf-de.pdf`.
2. In `src/config/site.ts` set the paths, without `public`:
   ```ts
   cv: {
     en: '/cv/ruslan-hasanov-cv-en.pdf',
     de: '/cv/ruslan-hasanov-lebenslauf-de.pdf',
   },
   ```
   While a value is `null`, no button for it appears (header, hero, mobile menu, contact). The header and hero link to the CV in the page language and fall back to the other one; the contact section lists every configured CV.
3. `npm run build` to check, then commit and push.

Remember: anything in `public/` is public. Check the PDF for a street address or date of birth before publishing it.

## Images

- Font licence for VT323: `public/VT323-OFL.txt`. The links check compares the built copy with the original.
- Profile photo: `src/assets/profile.jpg`. Astro resizes it to WebP at build time; the greyscale and crop are CSS in `src/components/Photo.astro`.
- Social preview: `public/og.png` (1200x630) is rendered from `scripts/og-image.html` with headless Chrome: `npm run og` (macOS Chrome path by default; set `CHROME=/path/to/chrome` elsewhere). It shows "Available now": regenerate it when that changes.
- Favicon: `public/favicon.svg`.

## Project layout

```
src/
  config/site.ts        site settings (links, CV paths)
  data/                 home page copy per language (typed)
  content/              Markdown collections: projects/, legal/
  content.config.ts     collection schemas
  i18n/                 routes per language, interface strings
  components/           header, footer, hero, sections/, charts, case-study and legal page templates
  scene/                the background scene
  scripts/page.ts       fades sections in and starts the scene
  layouts/BaseLayout    <head> (SEO, hreflang, Open Graph, JSON-LD), header, footer
  styles/               global.css (tokens, base), fonts.css (self-hosted VT323)
  pages/                routes: /, /work/[slug]/, /imprint/, /privacy/, /de/...
scripts/                checks, share image, maps for the globe
```
