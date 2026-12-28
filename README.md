# Space Bufflunga

A 3D stunt-driving game for phones. Race down a huge ramp, time your launch, and fly over ten giants that get taller and further away. Flip, roll, bomb and rocket your way into space, then spend your coins on upgrades and faster cars.

Built with [three.js](https://threejs.org). It runs in a browser or as an Android app.

## New in 1.1

Bombs you buy with coins, warp holes through another dimension that spit you out 250,000 or 500,000 miles away, and eleven sky worlds you can see from below and climb up to. The big places are in `js/levels.js`, beings, bombs and warp holes in `js/heights.js`, their sounds are built by `tools/scary.py`.

## Play

- **Android:** download the APK from the [latest release](../../releases/latest) (it may be older than this code, from when the game was called Giant Leap) and open it on your phone (allow installs from this source when asked).
- **Browser:** serve this folder with any static web server and open `index.html`, for example `python3 -m http.server` and then `http://localhost:8000`.

## Controls (touch)

| Do this | What happens |
|---|---|
| Drag | Steer |
| Tilt the phone | Steer (Android app) |
| Tap | Launch when the rings meet at the end of the ramp |
| Hold | Nitro |
| Flick up, down, sideways | Flips and barrel rolls |
| Buttons on the right | Nitro and Rocket |

The higher you fall from, the higher you bounce. Falls from 3,000 m and up never wreck the car: it goes back up at twice its top falling speed. Springs and giants' heads bounce you higher still.

## Project layout

- `index.html`: the page, styles and screens
- `js/`: game code (`game.js` loop and screens, `core.js` physics and balance, `world.js` and `land.js` scenery, `models.js` objects, `audio.js` sound, `gestures.js` touch and tilt)
- `models/`: 3D models, packed into `pack1.json` and `pack2.json` by `tools/pack.py`
- `audio/`: sounds and music, built by `tools/sounds.py`
- `android/`: the Android app. `android/build.sh` builds `SpaceBufflunga.apk` and `SpaceBufflunga.aab` with Gradle. Ads (Google AdMob) are only in the Android app: `android/ads.properties` holds the IDs, `Ads.java` loads them and `adBreak` in `js/game.js` decides when one may show
- `tools/`: scripts used to fetch, shrink and pack assets, plus test helpers

## Credits

3D models are CC0 works by Quaternius, Kenney, Kay Lousberg, Isa Lousberg, Polygonal Mind, CreativeTrio, iPoly3D, Exceptional_3D, hat_my_guy and scaranto, from [Poly Pizza](https://poly.pizza), plus:

- "Car Concept" (Phantom) by Eric Chadwick, Darmstadt Graphics Group and Unity Fan, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), trimmed and recoloured, via Khronos
- "80s Car" by Nick Ladd, "Car" by theking1322 and "Convertible" by Poly by Google, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)

Sounds and music:

- Crowd cheering by Gregor Quendel, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- "Pure Raceway" by MintoDog, "Observing the Star" by yd, engine loops by domasx2, and sounds by Kenney, Aeva, EZduzziteh, artisticdude, Almitory, Luke.RUSTLTD and wobbleboxx, all CC0, from [OpenGameArt](https://opengameart.org) and [kenney.nl](https://kenney.nl)

Every asset with its source link and licence is listed in `models/credits.json`.
