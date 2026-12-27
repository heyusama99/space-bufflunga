# Store pictures

Every picture is built from the game's own models and real screenshots of the game. Serve the project folder and open these pages at the size shown:

- `heaven.html?v=icon` 1024 x 1024, and `&z=.6` for Android's round and square icon shapes, then `python3 android/icon.py icon.png icon-wide.png`
- `heaven.html?v=feature` 1024 x 500, `?v=wide` 1200 x 628, `?v=square` 1080 x 1080, `?v=story` 1080 x 1920
- `shot.html?k=sky` 1080 x 1920 (also ramp, space, bomb, warp, cars)
- `words.html?t=LINE ONE|LINE TWO` captions for the video

`p/` holds the cut-out characters: load `tools/art.js` in the game's console, then `pieces-sky.js` (ramp, clouds, car) or `pieces-store.js` (bombs, other cars). `s/` holds the game screenshots.
