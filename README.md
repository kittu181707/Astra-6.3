# Rue d’Or

[Play the first version in your browser](https://kittu181707.github.io/Astra-6.3/)

Follow the gold marker to Café Marais. Take the tip, find the indicated shop and crack its safe. Get back to your green coupe and drive through the gold gate before the four minutes run out.

The vault, combination and escape change between runs. The last successful exit is barricaded on the next job. An error costs €2,000, a crash costs €1,500, and each remaining whole second adds €100. The best score and last successful route are stored locally.

## Controls

| Action | Keyboard and mouse |
| --- | --- |
| Move and run | WASD and Shift |
| Look | Mouse, drag or arrow keys |
| Interact | E or click near a target |
| Enter code | Number keys, Backspace and Enter |
| Drive | W for gas, S for reverse, A and D to steer, Space to brake |
| Pause | P or Escape |

Touch controls include a movement stick, drag to look and contextual buttons. Desktop Chrome is the primary test environment. Requires WebGL 2. Performance depends on hardware.

## Development

Use Node.js 22.12+ or Node.js 24. Run `npm ci`, then `npm run dev -- --port 5280`. Use `npm test` for contract, scoring and collision tests. With the server running and Chrome installed, `npm run check` plays a deterministic contract through a wrong guess, success, escape and restart. The URL and BROWSER environment variables override the local server and Chrome channel. Set SHOTS to an existing directory to save gameplay captures.

`npm run build` produces static files in dist with relative paths. GitHub Pages serves the gh-pages branch.

## Artwork and technology

- Original scene geometry, car, interface, procedural effects and sound cues. Cover, façade, shopfront and safe artwork created with OpenAI image generation. The title image is illustrative.
- [Qwantani Sunset Pure Sky](https://polyhaven.com/a/qwantani_sunset_puresky), [Worn Asphalt](https://polyhaven.com/a/worn_asphalt) and [Concrete Pavement](https://polyhaven.com/a/concrete_pavement) from Poly Haven, CC0.
- Three.js and WebGL 2 with a reduced-resolution planar reflection, HDR environment lighting, instanced scenery and adaptive render resolution. Simplified vehicle and obstacle physics.
- [Third-party notices](public/licenses.txt) for Three.js, Lucide, Manrope, Bodoni Moda and IBM Plex Mono.
