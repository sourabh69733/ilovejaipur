# Tile scripts for the 3D map

These make the files in `jaipur-3d-map/tiles/` and `jaipur-3d-map/vendor/`. They run by hand on a laptop.
The site itself has no build step, and this folder is not deployed (see `.assetsignore`).

Work in a folder outside the repo, as the raw data is about 25 MB.

```bash
export DATA=~/jaipur-3d-data
./fetch.sh                                # building outlines, streets, height raster
"$DATA/venv/bin/python" bake.py "$DATA" ../../jaipur-3d-map/tiles
./vendor-three.sh ../../jaipur-3d-map/vendor
```

## After any change, before a push

```bash
python3 tools/3d-tiles/fingerprint.py
```

```bash
python3 tools/3d-tiles/fingerprint.py --check && python3 tools/3d-tiles/check-places.py && python3 tools/3d-tiles/check-credits.py
```

Run them from the repo root.

- `fingerprint.py` puts the first 8 digits of a file's SHA-256 into its name, because `/_headers` lets browsers keep those files for a
  year. The scripts below write plain names. A plain file replaces the old fingerprinted one. New names go into `files.js` and the pages.
- `check-places.py` compares `places.json` with the guides, and the page's ten sections with `places.json`.
- `check-credits.py` fails if a photo, model, picture, font, library or data file has no entry in `jaipur-3d-map/credits/index.html`.

After a change to the map's code, its buttons or its styles, also run this. It takes about five minutes, or two and a half with `quick`:

```bash
node tools/3d-tiles/check-screen.mjs
```

It opens the map in Chrome and checks three things that broke before, or could, without anybody noticing:

- `screen`: no button, bar or line of text covers another, at every window width from 700 to 1440 and at phone widths, upright and
  sideways, at all five places, from above and on foot. A longer bar at the bottom scrolls. It must not wrap or reach the round buttons.
- `back`: the browser's Back button closes a postcard, a talk, a drive or the kite game first, then goes back through the places, then closes
  the 3D view, then leaves. Closing something by its own button leaves no press of Back that does nothing. The code is `steps.js`.
- `driving`: the buttons of the auto do not cover each other in automatic and in manual, and the pedals are big enough for a thumb.

`off` does both with the switches below turned off. For one part, name it: `node tools/3d-tiles/check-screen.mjs quick back`.
It needs Node 22 and Chrome, serves the repo to this machine only, and also fails on an error on the page or a request to another site.

## Turning things off

On the `<html>` line of `jaipur-3d-map/index.html`:

- `data-3d="off"` turns 3D off for everybody. The page with the ten places stays.
- `data-hide="jal-mahal albert-hall"` hides those places everywhere. Ids are in `places.json`. "Ten" and "five" in the page's text
  are written by hand, so change them too if a place stays hidden.

Deploy that one file. It is checked on every visit, so it works at once. To take back a whole version, use Rollback in the Cloudflare
dashboard: Workers, `ilovejaipur`, Deployments.

## The page's pictures

The five in 3D are screenshots of the map, 640 x 480 WebP at quality 70. The other five come from `js/art.js`:

```bash
node tools/3d-tiles/drawings.mjs && python3 tools/3d-tiles/fingerprint.py
```

## Data

- Outlines and streets: Overture Maps, release 2026-12-16.0 (OpenStreetMap, Google Open Buildings, Microsoft).
  Overture deletes old releases after about 60 days, so keep the raw files.
- Heights: Google Open Buildings 2.5D Temporal, 2023. Estimates, not a survey.
- The height rasters overlap and are zero outside their own area. Merge them with max, never overwrite.

## The detailed stretch

`stretch.py` holds the street walls around Hawa Mahal and Badi Chaupar, measured by hand against the open outlines.
`bake.py` cuts the ordinary outlines away there and writes `real/street.json` beside the tiles folder: one row per shop building,
`[u0, v0, u1, v1, floors, kind, seed]`, in 0.1 m up Hawa Mahal road (u) and to the right of it (v). The page builds the rest in
`jaipur-3d-map/real/street-worker.js`. Most pictures are painted in code by `real/paint.js`.

## The photos

`photos.py` makes the pictures in `jaipur-3d-map/real/photos/` from three CC0 photos, linked in `LICENSE.txt` in that folder. Save them as
`hawa.jpg`, `street1.jpg` and `street3.jpg` in a folder outside the repo, then:

```bash
"$DATA/venv/bin/python" photos.py <folder with the photos> ../../jaipur-3d-map/real/photos
```

It straightens the fronts and covers people, plants, signs and sky. Hawa Mahal's relief is the `DEPTHS` table in
`street-worker.js`: metres the wall and the bays stand out at each height, read from the point cloud of scene 178109 in MegaScenes.
That cloud has no scale of its own. The width of 30.8 m comes from the height raster, so treat it as good to about 2 m.

## Jantar Mantar

`jantar-photos.py` cuts the stone, dial, door and disc pictures in `jaipur-3d-map/places/jantar-mantar/` from the eight Commons photos
listed in `jaipur-3d-map/places/LICENSE.txt`, and prints the mean colours for `MEANS` in `jantar-mantar.js`. Its arguments are the folder
with the photos, the folder for the pictures, and a PNG of the whole sheet to look at. The shapes are built in the browser by
`jaipur-3d-map/places/jantar-mantar-worker.js`.

## Tile format (version 2)

One gzipped little-endian file per 512 m square, named `x_y.bin.gz`. Units are 0.2 m, measured from the tile's
south-west corner. The map origin is 75.805 E, 26.905 N in UTM zone 43N, x east and y north.

```
u16 buildings, u16 streets, u16 buildings over 200 m2, u16 over 80 m2, u16 over 35 m2
building (largest first): u8 rings (bit 7: triangles follow), u8 height,
                          u8 colour (bits 0-3; bit 4: real look only, bit 5: old look only),
                          per ring: u8 points, then i16 dx, i16 dy per point
                          if bit 7: u8 triangles, then 3 x u8 point numbers each
street:                   u8 width in 0.5 m, u8 points, then i16 dx, i16 dy per point
blocks (real look only):  u16 count, u16 i0, u16 j0, then four columns of u8: i offset, j offset,
                          size (wide | deep << 4), height in 0.2 m
```

Outer rings run anticlockwise and courtyards clockwise. Without bit 7 the roof is a fan from the first point.

Blocks fill built-up ground that has no outline, read from the height raster. They sit on a 6 m grid turned to match the old
city's streets: cell (i, j) starts at e = 6i - 1000, g = 6j - 1000, with x = .969e + .246g and y = .969g - .246e.
Their size and place are real, their exact shape is not.

## The overview map

The streets on the small map in the corner come from the finished tiles. Run this again after `bake.py`:

```bash
python3 overview.py ../../jaipur-3d-map/tiles ../../jaipur-3d-map/overview.json
```

## The auto-rickshaw

The model is "Autorikshaw - Indian Tuk Tuk" from Sketchfab (CC BY 4.0, credit in `jaipur-3d-map/real/models/LICENSE.txt`). Downloading
it needs a Sketchfab sign-in. The original is not in the repo. To make the light versions again:

```bash
npm install --prefix <work folder> --ignore-scripts meshoptimizer@0.25.0
```

```bash
python3 tools/3d-tiles/auto/auto.py <unzipped model> <work folder> jaipur-3d-map/real/models
```

It needs Pillow and numpy. Phones get about 1,000 triangles each, laptops about 2,600. They load last, after the photos. Until then, or if
they fail, the map shows plain ones.

## Open it

```bash
python3 tools/3d-tiles/serve.py
```

Then http://localhost:8377/jaipur-3d-map/. The realistic look is the default, and `?look=old` opens the
first, illustrated one. Add `?start` to skip the intro, `?time=night` or `?view=city` to pick a view,
`?debug` for `window.jaipur` in the console, and `?test` for the speed test under "More".

## Places to stand

`STANDS` in `real/stretch.js`, `places/jantar-mantar-worker.js`, `places/ram-niwas-worker.js` and `places/jal-mahal.js` say where the buttons
put a visitor down. The camera is 3.8 m behind, so look at a new one at both sizes for a post or trunk near the camera, not only near the
visitor. Strangers keep out of the way by themselves (`inWay` in `people/crowd.js`), and so does traffic (`dodge` in `real/stretch.js`).
`up` is the tilt on a phone, for a building whose top would be cut off.

## Evening light

There are no real lights after sunset. `real/soft.js` draws the soft dark under everybody and every vehicle, and the vehicles' lamps with their light on
the road, in two draw calls. `real/lamps.js` holds the pools of light under the street lamps, which are worked out in the ground's own materials.

- Move a lamp post, and its pool has to move in `lamps.js` too. The posts of Albert Hall, the garden and Masala Chowk are found by themselves (`ram-niwas.js`).
- A new kind of vehicle needs a row in `LAMPS` in `soft.js` for its lamps. Its dark patch comes by itself if it is among `vehicles` in `real/stretch.js`.
- Strengths are in one line each: `firm.value.set` for the patches, `kind.power * 1.5` for the light on the road.

## The kite game

`jaipur-3d-map/kite/` loads only when somebody presses "Fly a kite" at Jal Mahal. `flight.js` is how the kite flies, `sky.js` draws it, `game.js` is the rest.

- Turn it off: `data-kite="off"` on `<html>` in index.html.
- The festival's date is in one place, `FESTIVAL` at the top of `game.js`. The line goes by itself after the day.
- Start, finish and share are one function each in `game.js`: `begin`, `finish` and `share`.
- After changing `flight.js` run `node tools/3d-tiles/kite-players.mjs`. It plays 200 games each for quick, slow and careless players.

## Talking to people

`jaipur-3d-map/talk/` has the shopkeeper by Hawa Mahal. `who.js` says who you can talk to, where they stand and what they wear, and draws the mark over them.
It comes with the map. The rest loads when somebody starts to talk: `talk.js` is the conversation, for anybody, and `madan.js` is all he says.

- Turn it off: `data-talk="off"` on `<html>` in index.html. His table goes too.
- Change his lines: only `madan.js`. How a scene is written is at the top of that file. Then run `node tools/3d-tiles/talk-script.mjs`: it goes
  through every way the talk can go and finds dead ends, lines that are too long, and scenes nobody can reach. With `--script` it prints the whole script to read.
- Add a person: a row in `who.js` and a file of lines like `madan.js`. A place other than Hawa Mahal also needs its crowd added in `map.js`.
- He, his shop and his prices are made up, and the end card says so. Keep real shops and real prices out.

## Driving an auto

`jaipur-3d-map/drive/` loads only when somebody presses "Drive an auto" at Hawa Mahal or walks up to the auto parked across the road. `route.js` is
the way round (772 m: the Hawa Mahal road, Badi Chaupar, Johari Bazaar and back), `ride.js` is how the auto and the traffic drive, `sway.js` is how it
leans and where the camera looks, `fares.js` is the passengers and what they say, `drive.js` is what you see and do. The lanes of the usual traffic are
in `real/lanes.js`.

A ride starts in manual: gas, brake and wheel are yours, and holding the brake once you stand goes back. The switch at the top changes to automatic, also during
a ride: it drives, you steer. It lasts until the page is closed and is stored nowhere. In manual the passenger sits in the auto from the start
(`SHORT` in `ride.js` is where), and at Hawa Mahal you may stop anywhere from 25 m before the box (`BAY`). In automatic you fetch the passenger first, and it stops
in the box by itself. Change to manual before that and drive past, and the passenger runs after you to wherever you stop. Left alone for a while, it rests until you touch something.

In manual nothing brakes or steers for you, and you can crash. `crash.js` is who is pushed and thrown where (boxes that push each other, no physics engine), `things.js`
the four places where the road is dug up, the loads that fall off vehicles and how things fly, `wreck.js` the sparks, dents and jolts. People step aside and are never touched. If you
are held up for more than about half a second, the others give way, and after two seconds more you slip past them. With reduced motion nothing shakes or slows down.

- What each passenger wants, and when it is won or lost: `wishes.js`. `check-wishes.mjs` drives all five as a careful, a quick and a wild driver.
- `company.js` joins what people say (`../lines/`), what you hear (`../sound/`) and what happens on the street (`../events/`). Each has its own check:
  `check-lines.mjs`, `check-sound.mjs`, `check-events.mjs`. If one of them fails, the ride goes on without it.
- Who gets to speak: `MATTERS`, `STREET` and `SELDOM` in `drive.js`. The street comes before crashes, and bumps speak at most every 14 seconds. `check-drive.mjs 20 lines` checks it.
- The lines are spoken by a voice of the device (`../sound/speech.js`): `company.voice(line)` for the ride, `quarrel.js` for the fight, one at a time. A line that
  nobody can say (muted, no voice, an iPhone on silent) stays 1.2 s longer in its bubble. No check speaks aloud: `browser.mjs` turns every line down to nothing.
- The small map (`../minimap/`) is the first thing in `#drive`, so that what lies beside it makes room. `company.chart()` gives it where you are, where to, and the
  cows, processions, convoys and potholes of `../events/`. Its roads and roofs are read from what is loaded when the ride starts. `check-minimap.mjs` checks it alone.
- After a hard crash with a vehicle its driver gets out (`../fight/`, joined in `quarrel.js`): once a ride, not in its first 8 seconds, and only once the two of you stand.
  While `fight.holds` the ride is not stepped, so the clock and the wish wait, nothing of the ride is on the screen, the street events are not drawn, and Escape leaves
  the fight, not the ride. What it brings or costs goes on the fare. If it throws, it is dropped and the ride goes on. `check-drive.mjs 20 fight` wins one, loses one,
  drives off from one and breaks one. `check-fight.mjs` checks the fight alone.
- The footpath (`footpath/`): `company.js` steps it before the events, which draw its people. The auto reads the ground without its stalls (`walk.bare`), whoever walks
  reads it with them (`walk.room`). What went down is in `company.hits`, `broke` and `bill`, and `smashed()` in `drive.js` shows it. `check-offroad.mjs 8` drives there in Node.
- The divider is solid but for its gaps (`GAPS` in `route.js`). Cross at one with a hop and the way gets shorter: "Shortcut", and a constable may fine you (`FINE`, `UNSEEN`
  in `ride.js`). The distance to the drop never jumps up. `check-offroad.mjs 8` checks both at every step.
- A hard crash (`BIG` and `WALL` at the top of `ride.js`) throws the auto: `tumble.js` is a free body that flips and lands on its corners, `me.wreck` while it lasts.
  The wheel and the gas push it. After about 3 seconds it is put back on its wheels, and nothing throws it again for `RARE` seconds. The first one of a ride is in slow
  motion (`SLOWMO` in `drive.js`). Vehicles that are hit get a dent for the ride and heel over (`wound` and `heel` in `crash.js`), and what breaks off stays on the road
  (`shed` in `things.js`). No new meshes. With reduced motion nothing is thrown.
- Levels: `levels.js`, only sums. The rupees of all rides of a visit are the points, a rank is never lost, and each rank opens a passenger, a kind of street event and
  somebody who fights back. The card at the end shows the rank and how far the next is. Nothing is stored: the level lasts for one visit.
  `drive-rides.mjs 12 levels` adds it up in Node.
- Gaali is on, with a note at every start. The button beside it, "Shareef mode", gives clean lines (`company.clean`).
- Sound begins in the tap on "Ride" itself (`tuneIn` in `map.js`): an iPhone allows it only before the first `await`. Every finger that comes down tries again. It has a button beside Leave. An iPhone on silent plays nothing.
- Points, in rupees: `PAY` at the top of `ride.js`. Near misses in a row count more, up to 5 times. Hitting a vehicle ends the row.
- Something new on the road: give `ride.step()` its boxes, `{ u, v, h, long, wide, kind, soft, wait, wheels, key }`, as `outside.js` does for `events/`. The traffic
  and automatic go round them, or wait. In manual you stop at a soft one and crash into any other.
- Turn crashing off: `data-crash="off"` on `<html>` in index.html. Manual then brakes at the last moment and pushes away from the kerbs.
- How rough it is: `WILD` at the top of `ride.js` (speed, pull, grip), `HARD` and `CLOSE` at the top of `crash.js` (from when it is a crash, how near is a near miss).

- Turn it off: `data-drive="off"` on `<html>` in index.html. The parked auto goes too.
- Speed: `CRUISE` and `FAST` at the top of `ride.js`, in metres a second. How much traffic: `many` at the top of `createDrive`.
- Phones draw the nearest vehicles up to a number of triangles, `left` in `draw`. A busy ride comes to about 162,000 in all and 85 draw calls. The limit is 200,000.
- While you drive, the roads of all tiles are one mesh (`joinStreets` in `map.js`), with only the tiles in view in its index.
- While you drive, `lent.onRoad` tells `real/soft.js` what is on the road, for the dark patches and the lamps.
- After a change to `ride.js`, `route.js` or the road, run both. They drive badly in ten ways in automatic and eleven in manual (`drivers.mjs`) and check
  that the auto never gets stuck, leaves the road, touches anybody on foot or sways. In automatic it may touch no vehicle either. `check-drive.mjs 20 manual` does only manual,
  and `off` after it manual without crashes (`drive-rides.mjs 40 "sensible;gas, zigzag" off` in Node). `drive-rides.mjs 14 "in the way"` is only the boxes from outside, `events` the real street events. The second does it in Chrome, with the real crowd and the camera:

```bash
node tools/3d-tiles/drive-rides.mjs
```

```bash
node tools/3d-tiles/check-drive.mjs
```

## The living street

`jaipur-3d-map/street/` is what makes the street by Hawa Mahal a place where things happen. It loads once the map is up, and moves only while the traffic
does. `notice.js` has the people who turn their head when you come near, and the lines a few of them say. `birds.js` has the pigeons: a few flocks near you
that peck about, fly up and settle again, and are gone at night. `litter.js` has a few leaves and scraps at the kerbs that stir when something drives past.
`company.js` puts the people of the street together in twos and threes, at the shop fronts and round Hawa Mahal, and most groups only when it is busy, so it
is quiet early and full in the evening. The curve is `BUSY` in `real/stretch.js`. It adds nobody. On phones people further off are drawn simpler to pay for it.
`far.js` puts head and tail lamps on the roads beyond where the real vehicles turn round, about 450 m on. They are points in the draw call of the other
vehicle lamps (`real/soft.js`), and their roads are copied from the tiles: change `ROADS` there if the map is baked anew.
Birds and litter are drawn in code, one draw call each, and left out during a ride. With less motion asked for, the birds walk aside and the litter lies still.

- Turn it off: `data-street="off"` on `<html>` in index.html.
- Change what people say: `LINES` at the top of `notice.js`. Keep out prices, real shops, Hindi, and anything a visitor could plan by.
- After a change run the check. It walks about at four hours on three screens and looks for people in walls or stuck, bubbles over a button,
  and birds or litter in walls, vehicles or the camera:

```bash
node tools/3d-tiles/check-street.mjs
```

## The postcard

`jaipur-3d-map/postcard/card.js` loads only when somebody presses "Postcard", on foot at any of the five places or after the kite game.
The picture is made on the visitor's device and sent nowhere. The credits on it are the `CREDITS` at the top of that file. A new CC BY
photo or model goes there as well as on the credits page: `check-credits.py` fails until both name its author.

## Test on a phone over Wi-Fi

```bash
/usr/bin/python3 tools/3d-tiles/serve.py --wifi
```

Use `/usr/bin/python3`: the macOS firewall may block another Python, or ask first. This serves a temporary copy of the files
the site would publish, to anyone on the same Wi-Fi, until you press Ctrl+C.

1. On the phone, turn battery saver off and set the screen to stay on for at least 1 minute.
2. Open the address the command prints, in Chrome, and tap Start. It ends in `?test`, which shows the speed test.
3. Tap "More", then "Run test (1 min)", and leave the phone alone until the result card shows. Take a screenshot.
4. Move around by hand for about 5 minutes, run the test again and take a second screenshot. That shows if heat slows it down.

Wi-Fi is faster than 4G, so the first view time on the card is not a 4G time. Freeze times need Chrome or another
Chromium browser. Plain http over Wi-Fi is not a secure context, so the page must not depend on anything that needs https.
