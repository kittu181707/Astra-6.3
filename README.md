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

Touch controls include a movement stick, drag to orbit, a camera button to change distance and contextual buttons. Desktop Chrome is the primary test environment. Requires WebGL 2. Performance depends on hardware.

## Development

Use Node.js 22.12+ or Node.js 24. Run `npm ci`, then `npm run dev -- --port 5280`. Use `npm test` for contract, scoring, collision and camera tests. With the server running and Chrome installed, `npm run check` plays a deterministic contract through a wrong guess, success, escape and restart. Run `npm run check:touch` to exercise the phone controls in Chrome device emulation. The URL and BROWSER environment variables override the local server and Chrome channel. Set SHOTS to an existing directory to save gameplay captures.

`npm run check:materials` compiles the materials and lighting passes against simple geometry on a blank page in Chrome. This check does not start the game or read pixels.

`npm run build` produces static files in dist with relative paths. GitHub Pages serves the gh-pages branch.

## Artwork and technology

- Original scene geometry, car, interface, procedural effects and sound cues. Cover, façade, shopfront, foliage and safe artwork created with OpenAI image generation. The title image is illustrative.
- [Qwantani Sunset Pure Sky](https://polyhaven.com/a/qwantani_sunset_puresky), [Worn Asphalt](https://polyhaven.com/a/worn_asphalt) and [Concrete Pavement](https://polyhaven.com/a/concrete_pavement) from Poly Haven, CC0.
- The detail maps use [Platanus bark](https://polyhaven.com/a/bark_platanus), [Damaged Plaster](https://polyhaven.com/a/damaged_plaster), [Herringbone wool](https://polyhaven.com/a/poly_wool_herringbone) and [Leather](https://polyhaven.com/a/fabric_leather_02) from Poly Haven, CC0.
- Three.js and WebGL 2 with a reduced-resolution planar reflection, a local reflection probe, HDR environment lighting, light shafts sampled from the sun's shadow map, instanced scenery and adaptive render resolution. Simplified vehicle and obstacle physics.
- The player and pedestrians use a modified [MakeHuman base mesh](https://github.com/makehumancommunity/makehuman/tree/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data/3dobjs) for the head, with MakeHuman morph targets ([CC0](https://github.com/makehumancommunity/makehuman/blob/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/LICENSE.ASSETS.md)). The portrait file contains a little-endian vertex count, signed 16-bit XYZ positions in units of 0.01 mm, then 16-bit triangle indices. The clothing, accessories and motion are procedural.
- [Third-party notices](public/licenses.txt) for Three.js, Lucide, Manrope, Bodoni Moda and IBM Plex Mono.
