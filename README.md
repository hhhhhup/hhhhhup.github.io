# hhhhhup

Clocks, games and other small things. Everything here is a static web page, with nothing to install.

| Work | Folder |
|---|---|
| Cat Company, a 3D cat that lives in the browser (in written Chinese or Cantonese) | `cat-company/` |
| Rain Window, a clock with no hands or digits | `rain-window/` |
| Block Clock, falling blocks that rebuild the time every minute (in English or written Chinese) | `block-clock/` |
| Bubble Clock, a day as 1440 soap bubbles | `soap-clock/` |
| Snowball Duel, a phone camera game | `snowball-duel/` |
| Sneeze Clock, a pixel face that sneezes the hour, with five small games | `sneeze-clock/` |
| Meridian Voyage, a world geography adventure played with the whole body through a camera (in English, or in written Chinese with Cantonese or Mandarin voices) | `meridian-voyage/` |
| Light-Year Voyage, a space adventure in fourteen stops, played with the whole body through a camera (in English, with Chinese text and Cantonese or Mandarin voices as a backup) | `light-year-voyage/` |
| Journey West, *Journey to the West* in thirteen episodes, played by one or two people with the whole body through a camera (in written Chinese, with Cantonese or Mandarin voices) | `journey-west/` |
| Foxlock Holmes, a detective adventure with felt animals, played with the whole body through a camera (in written Chinese, with Cantonese or Mandarin voices) | `foxlock/` |
| Thousand Fathoms, an ocean detective adventure played with the whole body through a camera, or with a home-made Bluetooth controller (in written Chinese, with Cantonese or Mandarin voices) | `fathom/` |
| Lift Light, a dumbbell coach that checks form and counts reps through a camera (in written Chinese, with Cantonese or Mandarin voices) | `lift-light/` |
| Camera Arcade, nine camera games | its own repository, [camera-game](https://github.com/hhhhhup/camera-game) |
| Micron Voyage, a 3D trip through the body (in Mandarin, Cantonese or English) | `micron-voyage/` |
| Micron Voyage: Body Edition, sixteen levels played with the whole body through a camera (in written Chinese or English) | `micron-body/` |

A Chinese version of the site is in `zh/`, and of four works in their `zh.html`.

## Adding or updating a work

1. Put the work in its own folder, and a 16:9 picture named after it in `assets/`.
2. Add it to `works.json`, or add a new version with its date at the top of its `versions` list. Camera Arcade, Foxlock Holmes, Journey West, Lift Light, Light-Year Voyage, Meridian Voyage, Micron Voyage: Body Edition and Thousand Fathoms have no official release yet, so their numbers stay below 1.0: a feature update adds 0.01 (v0.26), and a small fix adds a third number (v0.25.1). Cat Company, Journey West and Light-Year Voyage (on their grown-ups pages) and Meridian Voyage also show their number in the game, and the two must match. Works are listed newest first; give one a `place` number to fix its position in its category.
   Cat Company (v1.0 since 29 December 2026) opens the home page with its own cover and introduction and is in no category, so its `category` is `null`. Its words are in `INTRO` and its id in `FEATURE`, both in `build.py`; its pictures are `assets/cat-company-*.jpg`, taken from the game itself.
   Links to a work without its own `zh.html` carry `#en` or `#zh`: some works pick their language from it, and the Home button uses it to go back to the right home page.
   Every work needs a Home button (`id="home"`) on its first screen; copy one from `light-year-voyage/index.html`.
3. Run `python3 build.py`. It rebuilds the home and update pages in both languages.

## Loaded from other sites

- Snowball Duel, Camera Arcade and Meridian Voyage load MediaPipe detection from jsDelivr and Google. The camera picture is processed on the device.
- Block Clock, Cat Company, Lift Light, Rain Window, Light-Year Voyage, Meridian Voyage and both Micron Voyage games load a typeface from Google Fonts.
- Cat Company, Journey West, Lift Light, Light-Year Voyage, Meridian Voyage and both Micron Voyage games include three.js (MIT) in their folders.
- Journey West, Micron Voyage: Body Edition and Light-Year Voyage include MediaPipe and its two detection models (Apache 2.0) in their `mp/` folders. The camera picture is processed on the device.
- Lift Light includes MediaPipe and its lite pose model (Apache 2.0) in `lift-light/mp/`. The camera picture is processed on the device. Its coaches (`coach1.bin`, `coach2.bin`) were modelled for it. Cantonese uses the device's own voice; its Mandarin voices were made with Kokoro (Apache 2.0) and are in `lift-light/vox/`, one clip per clause, so a changed line has to be recorded again. After an update, raise the `?v=` number in its `index.html`.
- Light-Year Voyage's English voices were made with Kokoro-82M (Apache 2.0) and are in `light-year-voyage/vo/`. A changed English line has to be recorded again.
- Journey West's Mandarin voices were made with Kokoro (Apache 2.0) and are in `journey-west/vox/`. A changed line has to be recorded again. Its two typefaces (SIL OFL 1.1) are cut down to the characters it uses, so new characters need new font files. After an update, raise the `?v=` number in its `index.html`.
- Cat Company's calls are cut from CC0 recordings on Freesound, taken from the ESC-50 dataset. The recordists are credited at the top of `cat-company/voices.js`.
- Thousand Fathoms includes three.js (MIT), MediaPipe and its two detection models (Apache 2.0), a cut-down typeface (SIL OFL 1.1) and Mandarin voices made with Kokoro (Apache 2.0), all in `fathom/`. After an update, raise the `?v=` number in its `index.html` and match the version on its grown-ups page. Its models were made for it in Blender.
- Foxlock Holmes includes three.js (MIT), MediaPipe and its two detection models (Apache 2.0), a cut-down typeface (SIL OFL 1.1) and Mandarin voices made with Kokoro (Apache 2.0), all in `foxlock/`. After an update, raise the `?v=` number in its `index.html` and match the version on its grown-ups page. Its models and sets were made for it in Blender.
