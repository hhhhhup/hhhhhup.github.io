# hhhhhup

Clocks, games and other small things. Everything here is a static web page, with nothing to install.

| Work | Folder |
|---|---|
| Cat Company, a 3D cat that lives in the browser (in written Chinese or Cantonese) | `cat-company/` |
| Rain Window, a clock with no hands or digits | `rain-window/` |
| Bubble Clock, a day as 1440 soap bubbles | `soap-clock/` |
| Snowball Duel, a phone camera game | `snowball-duel/` |
| Sneeze Clock, a pixel face that sneezes the hour, with five small games | `sneeze-clock/` |
| Camera Arcade, seven camera games (in Cantonese for now) | its own repository, [camera-game](https://github.com/hhhhhup/camera-game) |
| Micron Voyage, a 3D trip through the body (in written Chinese or Cantonese) | `micron-voyage/` |

A Chinese version of the site is in `zh/`, and of three works in their `zh.html`.

## Adding or updating a work

1. Put the work in its own folder, and a 16:9 picture named after it in `assets/`.
2. Add it to `works.json`, or add a new version with its date at the top of its `versions` list.
3. Run `python3 build.py`. It rebuilds the home and update pages in both languages.

## Loaded from other sites

- Snowball Duel and Camera Arcade load MediaPipe detection from jsDelivr and Google. The camera picture is processed on the device.
- Cat Company, Rain Window and Micron Voyage load a typeface from Google Fonts.
- Cat Company and Micron Voyage include three.js (MIT) in their folders.
