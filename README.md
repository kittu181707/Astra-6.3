# Rue d’Or

[Play Rue d’Or in your browser](https://kittu181707.github.io/Astra-6.3/)

Control a suited thief in third person. Orbit freely, scroll to zoom, or switch between close, follow and wide views. The camera pulls in near walls and lifts above the thief in tight spaces.

Follow the gold marker to Café Marais. Take the tip, find the indicated shop and crack its safe. Get back to your green coupe and drive through the gold gate before the four minutes run out.

The vault, combination and escape change between runs. The last successful exit is barricaded on the next job. An error costs €2,000, a crash costs €1,500, and each remaining whole second adds €100. The best score and last successful route are stored locally.

## Controls

| Action | Keyboard and mouse |
| --- | --- |
| Move and run | WASD and Shift |
| Orbit | Mouse, drag or arrow keys |
| Camera distance | Scroll or press V |
| Interact | E or click near a target |
| Enter code | Number keys, Backspace and Enter |
| Drive | W for gas, S for reverse, A and D to steer, Space to brake |
| Pause | P or Escape |

Touch controls include a movement stick, drag to orbit, a view button to change distance and contextual buttons. The desktop control reminder fades while you play and returns on resume. The street map is north-up. The yellow diamond marks your current objective.

## Graphics

Requires WebGL 2. Select **How to play → Graphics** before a run or **Pause → Graphics** during one. Your choice is stored on this device.

| Setting | Render budget | Reflections |
| --- | --- | --- |
| Auto | Up to 2.60 megapixels, adjusted using sustained frame times | Planar reflection while there is enough headroom |
| Quality | Up to 4.21 megapixels | Higher resolution planar reflection and moving shadows |
| Performance | Up to 1.26 megapixels | Local environment probe, reduced effects and no tire spray |

These are pixel ceilings. The actual resolution depends on the screen and device pixel ratio. Quality increases GPU load.

## Development

Use Node.js 22.12+ or Node.js 24. Run `npm ci`, then `npm run dev -- --port 5280`. Use `npm test` for contract, scoring, collision and camera tests. With the server running and Chrome installed, `npm run check` plays a deterministic contract through a wrong guess, success, escape and restart. Run `npm run check:touch` to exercise the phone controls in Chrome device emulation. The URL and BROWSER environment variables override the local server and Chrome channel.

Use the following technical checks independently of a playthrough.

- `npm run check:assets` verifies the character and vehicle meshes, animation data, renderer budgets and instance culling. It runs in Node.
- `npm run check:materials` compiles the materials and lighting passes against simple geometry on a blank page in Chrome. This check does not start the game or read pixels.

`npm run build` produces static files in dist with relative paths. GitHub Pages serves the gh-pages branch.

## Artwork and technology

- Original scene geometry, car, interface, procedural effects and sound cues. Cover, façade, shopfront, foliage and safe artwork created with OpenAI image generation. The title image is illustrative.
- [Kloofendal 48d Partly Cloudy Pure Sky](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky), [Cobblestone Floor 03](https://polyhaven.com/a/cobblestone_floor_03), [Marble 01](https://polyhaven.com/a/marble_01) and [Concrete Pavement](https://polyhaven.com/a/concrete_pavement) from Poly Haven, CC0.
- The detail maps use [Platanus bark](https://polyhaven.com/a/bark_platanus), [Damaged Plaster](https://polyhaven.com/a/damaged_plaster), [Herringbone wool](https://polyhaven.com/a/poly_wool_herringbone) and [Leather](https://polyhaven.com/a/fabric_leather_02) from Poly Haven, CC0.
- Three.js and WebGL 2 with a reduced-resolution planar reflection, a local reflection probe, HDR environment lighting, light shafts sampled from the sun's shadow map, instanced scenery and adaptive render resolution. Simplified vehicle and obstacle physics.
- Character geometry, morph targets and [joint weights](https://github.com/makehumancommunity/makehuman/blob/master/makehuman/data/rigs/default_weights.mhw) adapted from [MakeHuman](https://github.com/makehumancommunity/makehuman/blob/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/LICENSE.ASSETS.md). The [CC0 system asset pack](https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html) supplied skin maps, shoes04, male_elegantsuit01, male_casualsuit01 and 05, female_elegantsuit01, short02 and 04, afro01, bob01 and ponytail01. Clothing has been fitted, weighted to a 13-joint skeleton and shaded with baked vertex occlusion. The glasses, scarf, bag and strap are original geometry.
- The [Carnegie Mellon University Graphics Lab](https://mocap.cs.cmu.edu/) collected the motion data with support from NSF EIA-0196217. The gait curves were adapted from samples 35_01, 35_18 and 09_01, via [Bruce Hahne’s BVH conversion](https://github.com/una-dinosauria/cmu-mocap/blob/master/READMEFIRST.txt). They are retargeted to the fitted skeleton with position, sole height and loop corrections. The rest poses, steering response, scarf and bag movement are procedural.
- [Third-party notices](public/licenses.txt) for Three.js, Lucide, Manrope, Bodoni Moda and IBM Plex Mono.
