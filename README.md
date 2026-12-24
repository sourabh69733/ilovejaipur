# ilovejaipur.in

A local's guide to Jaipur, the Pink City. Static site with no build step and no dependencies.

## Run it

Serve the folder (links between pages need a server):

```sh
python3 -m http.server 8000   # then visit http://localhost:8000
```

## Deploy

The site runs on the Cloudflare Worker `ilovejaipur`, using static assets only (no Worker script). Config is in `wrangler.jsonc`, and `not_found_handling` shows `404.html` for unknown paths. The GitHub repo is connected to the Worker in the Cloudflare dashboard.

The whole folder is the asset directory, so `.assetsignore` (gitignore syntax) lists what must not be uploaded or served: `.git`, dotfiles, Markdown files, `docs/`, `wrangler.jsonc`. If you add a file or folder that is not part of the site, add it to `.assetsignore`, or it will be public.

To check locally without logging in: `npx wrangler dev`.

## Structure

- `index.html`: the homepage
- `jaipur-monument-timings-tickets/`, `jaipur-itinerary-3-days/`, `best-time-to-visit-jaipur/`, `jaipur-food-guide/`: guide pages
- `jaipur-3d-map/`: the 3D map, a page of its own with its own styles and code. Its data scripts, checks and off switches are in `tools/3d-tiles/README.md`
- `_headers`: caching and security headers for the 3D map only
- `404.html`: not-found page (uses absolute paths)
- `css/styles.css`: design tokens (palette, type), layout, responsive rules, the day/night scene states
- `fonts/`: self-hosted DM Sans, Fraunces and Tiro Devanagari Hindi (woff2, split by Unicode range; `@font-face` rules are at the top of `css/styles.css`), with their SIL OFL licences as `OFL-*.txt`. Files come from fonts.gstatic.com, the same ones Google Fonts serves
- `js/art.js`: every illustration (landmarks, food, craft tiles, hero, scene), generated as inline SVG
- `js/main.js`: nav, scroll reveal, hero parallax, Jaipur clock and sun times, ticket calculator, month guide, share buttons, time-of-day scene, itinerary tabs, newsletter form

## Updating prices and hours

The official source for state monuments is https://obms-tourist.rajasthan.gov.in/ (open a monument, then its Prices and Timings tabs). City Palace is on https://citypalace.org/visit.

Ticket prices live in five places. Change them together:

1. `PRICE` and `COMBO` in `js/main.js` (the calculator)
2. The place cards and FAQ in `index.html` (the FAQ is also in the JSON-LD block)
3. The tables and FAQ in `jaipur-monument-timings-tickets/index.html`
4. "What the tickets cost" in `jaipur-itinerary-3-days/index.html`
5. `jaipur-3d-map/places.json` and the ten sections of `jaipur-3d-map/index.html`. `python3 tools/3d-tiles/check-places.py` finds what does not match

When a page changes, also update its visible date, `dateModified` and the `lastmod` in `sitemap.xml`.

## To do

- The newsletter section stays hidden until `ENDPOINT` is set in `js/main.js` (Formspree, Buttondown, etc.).
- Check the food spots in person.
