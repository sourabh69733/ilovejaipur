# ilovejaipur.in

A local's guide to Jaipur, the Pink City. Static site with no build step and no dependencies.

## Run it

Open `index.html`, or serve the folder:

```sh
python3 -m http.server 8000   # then visit http://localhost:8000
```

## Structure

- `index.html`: all content and markup
- `css/styles.css`: design tokens (palette, type), layout, responsive rules, the day/night scene states
- `js/art.js`: every illustration (landmarks, food, craft tiles, hero, scene), generated as inline SVG
- `js/main.js`: nav, scroll reveal, hero parallax, time-of-day scene, itinerary tabs, newsletter form

## To do before launch

- Newsletter form has no backend. Set `ENDPOINT` in `js/main.js` (Formspree, Buttondown, etc.).
- Check the food spots and place details (hours change).
- Add an `og:image` for link previews.
