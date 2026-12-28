# ruslanhasanov.de

[![The website: a sunrise over Europe at night, the route from Ashgabat to Bremerhaven, and the day theme](.github/media/film.webp)](https://ruslanhasanov.de)

This repository contains the English and German versions of my portfolio at [ruslanhasanov.de](https://ruslanhasanov.de).

When you open the site in the night theme, the sun rises over Europe. As you scroll, the camera moves to the daylight side of the Earth and back to Europe. The line on the globe traces my route from Ashgabat through Budapest and Ilmenau to Bremerhaven. You see the sunrise again when you reach the contact section. In the day theme the view is from above the clouds.

| Night | Day |
| --- | --- |
| ![Start page at night](.github/media/hero-night.webp) | ![Start page by day](.github/media/hero-day.webp) |
| ![About section with the route, half of the globe in the dark](.github/media/about-night.webp) | ![About section with the route, by day](.github/media/about-day.webp) |

The sunrise at the top of the page is part of the animation. In the About section of the night theme, the position of the sun depends on when you open the page. I use the date and time to calculate where day ends and night begins. If it is dark in Bremerhaven when you visit the site, you will find Bremerhaven on the dark side of the globe.

I built the site with [Astro](https://astro.build) and plain CSS. I use WebGL2 directly to draw the Earth from NASA maps, without a 3D library. The browser loads everything from the site itself. There are no cookies or analytics.

## Run it

You need Node 22.23.4 or newer. I use Node 26.

```sh
npm ci            # exact versions from package-lock.json
npm run dev       # http://localhost:4321
```

## Build and check

```sh
npm run check         # types and templates
npm run build         # writes the site to dist/
npm run preview       # serves dist/ on your machine
npm run check:links   # every internal link has to lead somewhere
npm run check:layout  # no sideways scrolling, header stays on one row
npm run check:browser # privacy, search tags, header, background scene
```

Run the three `check:` commands after a build. The last two open Chrome and serve the files from the build on 127.0.0.1 only. Both use the same small file server. `check:browser` also tests the server. To run that test on its own, use `node --test scripts/serve-dist.test.mjs`.

The npm scripts turn Astro's telemetry off.

## Change the text

To correct a sentence, edit the file for the language in question. The text is kept separately from the components.

| What | English | German |
| --- | --- | --- |
| Home page | `src/data/home.en.ts` | `src/data/home.de.ts` |
| Case studies | `src/content/projects/en/*.md` | `src/content/projects/de/*.md` |
| Imprint and privacy | `src/content/legal/en/*.md` | `src/content/legal/de/*.md` |
| Buttons, labels, 404 | `src/i18n/ui.ts` (`en`) | `src/i18n/ui.ts` (`de`) |
| Email, profiles, CV paths | `src/config/site.ts` | same file |

If a required home page field is missing in one language, `npm run check` fails. You can miss this if you run only `npm run build`.

## Add a project

1. Copy a file, for example `src/content/projects/en/llm-forecasting.md`, to `src/content/projects/en/<slug>.md`. The file name determines the address `/work/<slug>/`.
2. Write the German version under the same file name in `src/content/projects/de/`. The build stops if one of the two is missing.
3. Fill in the fields at the top and write the Problem, Approach and Results sections. Use `order` to set the position of the card on the home page. With `wide: true` the card spans both columns and displays `figures` and `chart`. Only the card displays `flow`.
4. Run `npm run build`. The build uses these files to generate the card and project page, set the "next project" link and update the sitemap.

## The background scene

The whole scene is drawn on one canvas. The files that draw it are in `src/scene/`.

- To move the Earth in one section, look up the shot named in its `data-shot` attribute. The camera position for that shot is in `scenes.ts`.
- `index.ts` runs the animation loop, loads the maps, draws the route and handles failures.
- `shaders.ts` draws the atmosphere, the ground, the clouds and the stars.
- `globe.ts` gives the positions of the cities and the sun.

If you prefer reduced motion, you see a still image. If WebGL2 or JavaScript is unavailable, the page is shorter and the night theme uses `src/assets/sunrise.webp`.

I use `python3 scripts/make-maps.py <folder>` to make the maps in `src/assets/maps/` from NASA images. The script lists the source images. Phones load the smaller files marked `-small`. The footer contains the credit NASA requests.

## CVs

1. Put the PDFs into `public/cv/`.
2. Set their paths in `src/config/site.ts`, omitting `public` from each path.
   ```ts
   cv: {
     en: '/cv/ruslan-hasanov-cv-en.pdf',
     de: '/cv/ruslan-hasanov-lebenslauf-de.pdf',
   },
   ```
   If a path is `null`, its buttons disappear. If only one CV is there, both languages link to it.
3. Build, check, commit and push.

Anyone can download files in `public/`. Before publishing a PDF, check whether it contains your street address or date of birth.

## Images and font

- The font is VT323. Its licence is in `public/VT323-OFL.txt`.
- Astro generates smaller WebP copies of `src/assets/profile.jpg`. The round shape and grey colour come from CSS.
- The link preview in `public/og.png` includes the words "Available now". If that changes, run `npm run og` again. It uses Chrome to regenerate the image from `scripts/og-image.html`. Outside macOS, set `CHROME=/path/to/chrome`.
- The favicon is `public/favicon.svg`.

## Folders

```
src/
  config/       links and CV paths
  data/         home page text, one file per language
  content/      case studies and legal pages
  i18n/         addresses per language, buttons and labels
  components/   header, footer, sections, charts, page templates
  scene/        the background scene
  scripts/      fades sections in and starts the scene
  layouts/      the frame of every page: head, header, footer
  styles/       colours, base styles, font
  pages/        the addresses
scripts/        checks, share image, maps
```
