# Last Checkout

[Play Last Checkout on ChatGPT Sites](https://last-checkout-night-shift.workspace-023232.chatgpt.site) · [GitHub Pages mirror](https://kittu181707.github.io/Astra-6.3/last-checkout/)

Midnight at Bell’s Market. The doors lock behind Mara and the empty till prints her name. Every item on her three shopping lists cuts the lights in a department. The Clerk can only catch her in the dark. The red notes on the receipts come from somebody who was shopping here in 1978.

Collect each list and cross the green line at checkout. After the third list you can leave alone with your points or try to free the Clerk. Bring the golden pineapple back through the blackout and both timecards punch out for double the score. Fail and the store keeps your payout.

Midnight UTC brings a new six-digit order. A shared order and night give everyone the same lists in the same store. You can retry immediately, pick a random order, or move on to a harder night. The end screen can copy a link with your order, night and score to beat. Times, best scores and the Clerk’s fate are kept in your browser for each of up to 256 order and night combinations.

## Controls

| Action | Keyboard and mouse | Controller |
| --- | --- | --- |
| Drive and reverse | W / S or up / down | RT / LT |
| Steer | A / D or left / right | Left stick |
| Look | Mouse | Right stick |
| Grab | E, Space or left click | A |
| Drift, release to boost | Shift or right click | B |
| Flash the Clerk | F | X |
| Pause | P or Escape | Start |
| Restart or retry a finished shift | R | Y during a shift |
| Mute | M | Sound button |

Designed for a desktop browser with WebGPU or WebGL 2 and hardware acceleration. If WebGPU is unavailable, refuses a device or times out, the browser automatically loads WebGL 2. Pause with P to see the renderer in use. [Open directly in WebGL 2](https://last-checkout-night-shift.workspace-023232.chatgpt.site/?renderer=webgl) to skip adapter negotiation. Use headphones for directional cues. Settings include a separate Clerk volume control, an intercom switch, softer sudden effects and reduced motion.

## Deployment

Both public links serve the same `dist/` build. Publish updates to the existing Last Checkout site and the `last-checkout/` directory on the `gh-pages` branch. Keep the URLs stable so shared orders keep working. Personal results are stored separately on each domain.

After deployment, verify the full set of hosted assets with `node tools/verify.mjs https://last-checkout-night-shift.workspace-023232.chatgpt.site/` and `node tools/verify.mjs https://kittu181707.github.io/Astra-6.3/last-checkout/`. These checks fetch files without starting a shift.

## Build

Use Node.js 22.18 or newer, npm, Git, tar, the Blood 0.0.23 compiler, Clang and wasm-ld 23.1.7. The production host needs HTTPS or localhost with WebAssembly and either WebGPU or WebGL 2. No server-side game process is required.

1. Install Clang and wasm-ld on PATH. Alternatively put them in the **llvm/bin** directory of the toolchain below.
2. Run `npm ci`. Sharp prepares the assets. Playwright Core supports optional offline audio checks with a locally installed Chrome or Edge.
3. Run `npm run setup` to fetch the pinned engine and Blood compiler and standard library. The default toolchain directory is `../lc-tools`. Set `CHECKOUT_TOOLS` to choose another location. The optional `BLOOD` environment variable can point at an existing compiler.
4. Run `npm run build` and `npm run verify`. Run `npm run preview` and open the printed localhost address in a current desktop browser.

The checked-in scene, textures, fonts and audio are release inputs. Rebuilding the authored meshes is optional. Run `npm run art` after editing the station shell, fixtures, trolley or apparition. For browser-only edits after a full build, `npm run host` refreshes the browser files. The release directory is `dist/`.

## Project map

- `game/sim.blood` owns the order generator, timer, trolley dynamics, grabs, power, pursuit and payout.
- `game/main.blood`, `mesh.blood` and `look.blood` assemble and animate the scene. `bridge/ports.blood` exposes the WebAssembly entry points.
- `shaders/` contains the WGSL for the materials, headlamps, fog, floor and grading. Reflections, bloom and edge smoothing are disabled on Performance. High adds contact shadows. The WebGPU renderer also uses four-sample coverage on High.
- `game/view.blood` sends the same poses, product transforms, headlamp shadows and camera to the WebGL 2 path. `public/webgl-renderer.js` draws the indexed batches and instances. `tools/glsl.mjs` converts the shared WGSL material functions during a build.
- `npm run verify:webgl -- chrome msedge` checks adapter selection, material linking, texture uploads, instancing and all three graphics presets using isolated test triangles. It never loads the game or runs a shift.
- `public/soundscape.js` provides stereo positioning, occlusion by fixtures, motor and wheel pitch, room reflections, cue priority and dynamics.
- `public/store.json` defines departments, fixtures, goods and loose items. `tools/layout.mjs` bakes the pursuit graph. `tools/scenery.mjs` writes the compressed mesh batches and lighting texture.
- `tools/shopper.py` and `tools/atlas.mjs` are optional source-art utilities. They require the original CC0 assets and artwork, which are separate from the prepared game data. The rider mesh in `art/` and all published textures are already prepared.
- `npm run art-preview` makes a separate offscreen still-life renderer in `.engine/gallery`. It shares meshes and shaders and excludes the game simulation and controls. `npm run probe` builds a small shader diagnostic. Neither tool ships in the game.
- `npm run verify` checks the distribution without starting the game. `npm run verify:http` also checks every file against a temporary local server. Pass a base URL ending in a slash to `node tools/verify.mjs` to compare hosted files with the local release.

## Market lighting

The store uses eight height slices of linear RGB lighting and directional information baked from 111 sources. `tools/irradiance.mjs` builds the probe texture alongside the geometry. This lets the cart, shelves, rider, Clerk and wet tiles share area lighting without evaluating a list of lamps on every pixel. The separate moon depth atlas handles the shadows from the arched windows. Each headlamp samples 16 distances to the nearest fixtures. The spotlights, dust and mist share this shadow data. The chase camera uses the same shelf footprints to trace its off-centre boom. Probe lighting scales with local power. The red battery lamps stay on.

`npm run build` and `npm run host` add matching version tags to the module imports, model and image requests. The release check bounds decoded textures and model sections and checks the release tag on the hosted entry point.

Post-processing grades and tone-maps the frame before FXAA, because the dark store has too little contrast in linear light to trigger it. The floor takes five filtered samples of the mirror. Opaque batches draw from the smallest to the largest, so shelves and products hide the building shell before it is shaded. Only the rider material can discard pixels.

The market file uses per-component delta coding with runs of repeated values, then gzip. The packer decodes and compares every value with its source mesh before writing the result. The browser requests the five material maps once, alongside the WebAssembly module and scene, after obtaining a GPU. Sustained slow frames reduce the pixel budget, which rises again when frame times recover.

## Audio verification

Run `npm run verify:sound` after building with Chrome installed. Set `AUDIO_BROWSER=msedge` to use Edge. A blank document loads the mixer in memory, decodes all fourteen assets and checks their loop seams and levels. An offline audio graph measures stereo direction, overlapping transients, master gain, mute, the weather layer, directional service bell, reduced-intensity attack and ceiling intercom at 44.1 and 48 kHz. The check does not open the game, access a microphone, play through speakers or save audio.

[Asset credits](public/credits.txt) · [ThreeBlood](https://github.com/ThreeNativeHQ/threeblood/tree/521727c5d89a6713236122b284017fab78d02db3) · [Blood](https://github.com/anomalyco/blood/releases/tag/v0.0.23)
