# Store pictures

Every picture is built from the game's own models and real screenshots of the game. Serve the project folder and open these pages at the size shown:

- `icon.html` 1024 x 1024, and `icon.html?z=.64` for Android's round and square icon shapes, then `python3 android/icon.py icon.png icon-wide.png`
- `promo.html?v=feature` 1024 x 500, `?v=wide` 1200 x 628, `?v=square` 1080 x 1080, `?v=story` 1080 x 1920
- `shot.html?k=gary` 1080 x 1920 (also ramp, bomb, warp, space, weird, ned, cars)
- `words.html?t=LINE ONE|LINE TWO` captions for the video

`p/` holds the cut-out characters: load `tools/art.js` in the game's console, then `pieces-icon.js` or `pieces-store.js`. `s/` holds the game screenshots.
