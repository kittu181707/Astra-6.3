# Rue d’Or

[Play Rue d’Or in your browser](https://kittu181707.github.io/Astra-6.3/)

You have €100, a red scarf and a message from René. He’ll pay €2,000 for the Midnight Watch at Maison Varenne. A double in blue runs ahead. Follow him into the shop, take the watch and get back to the car by Café Marais. Cross the gold gate before the clock expires.

The watch leaves a double of you behind after each successful escape. Your last two doubles can work for you. Send one to get the café tip while you head to the next safe, or keep it to distract patrols. A double follows a scripted route based on the job. No movement recording is involved.

## The career

| Rank | Successful escapes | Primary target | Base value | Time |
| --- | ---: | --- | ---: | ---: |
| Rookie | 0 | The Midnight Watch | €2,000 | 125 s |
| Insider | 1 | The Marais Diamond | €10,500 | 112 s |
| Professional | 3 | The Sun King’s Gold | €54,000 | 101 s |
| Mastermind | 6 | The Imperial Egg | €295,000 | 91 s |
| Legend | 10 | The Lost Crown | €1,550,000 | 80 s |

- Use the **Safehouse** to choose any unlocked job, inspect a prize in 3D, buy equipment, change outfits, upgrade your car or move home. Drag the display to rotate it.
- Each visit to a vault gives you a choice. Head for the car or risk everything in your bag at another shop. Up to four shops are available on a run. Special events increase a target’s value by 50% and raise heat.
- Police block the last successful exit on the next ordinary job. Plan around the red barricade, change your exit or visit the optional courier for 25% extra. Police can arrest you if you stay within reach while moving slowly. A clean, single-target escape reduces heat.
- You only bank loot after you escape. Wrong combinations take 8% off the bag. Hard impacts take 6% each, or 3% with a reinforced case. Deductions are capped at 80%. Remaining time, upgraded homes and the courier can increase the payout. Failure leaves the money at home intact.
- The daily gold job unlocks after the first escape. Its shops, digits and initial route are fixed for the UTC day. The first daily escape pays an extra €54,000. Replays are open.
- The game continues after Legend. The top 20 payouts, inventory, collection, heat, crew and progress are saved in this browser’s local storage. Clearing site data resets them. The records board is local to this device.

## Controls

| Action | Keyboard and mouse |
| --- | --- |
| Move and run | WASD and Shift |
| Orbit | Mouse, drag or arrow keys |
| Camera distance | Scroll or press V |
| Interact, board the coupe or get out when stopped before the chase | E or click near a target |
| Choose a gate and plan a courier detour | M or select the map |
| Send a double for intel or distract police | Q |
| Enter code | Number keys, Backspace and Enter |
| Drive | W for gas, S for reverse, A and D to steer, Space to brake |
| Pause | P or Escape |

Touch controls include a movement stick, drag to orbit, a view button to change distance and contextual buttons. The desktop control reminder fades while you play and returns on resume. The street map is north-up. The yellow diamond marks your objective. During a chase it guides you around corners. Blue marks your double and red marks patrols and barricades.

## Graphics

Requires WebGL 2. Select **Book icon → Graphics** before a run or **Pause → Graphics** during one. Your choice is stored on this device.

| Setting | Render budget | Reflections |
| --- | --- | --- |
| Auto | Up to 2.60 megapixels, adjusted using sustained frame times | Planar reflection while there is enough headroom |
| Quality | Up to 4.21 megapixels | Higher resolution planar reflection and moving shadows |
| Performance | Up to 1.26 megapixels | Local environment probe, reduced effects and no tire spray |

These are pixel ceilings. The actual resolution depends on the screen and device pixel ratio. Quality increases GPU load.

## Development

Use Node.js 22.12+ or Node.js 24. Run `npm ci`, then `npm run dev -- --port 5280`. The older end-to-end play scripts were written for the four-minute gold contract in 0.4.0 and do not cover the current career.

Use the following technical checks independently of a playthrough.

- `npm run check:assets` checks static character, vehicle, prize and market geometry, animation data, renderer budgets and instance culling. It runs in Node.
- `npm run check:materials` compiles the materials and lighting passes against simple geometry on a blank page in Chrome. This check does not start the game or read pixels.

`npm run build` produces static files in dist with relative paths. GitHub Pages serves the gh-pages branch.

## Artwork and technology

- Original scene geometry, car, interface, procedural effects and sound cues. Cover, façade, shopfront, foliage and safe artwork created with OpenAI image generation. The title image is illustrative.
- [Kloofendal 48d Partly Cloudy Pure Sky](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky), [Cobblestone Floor 03](https://polyhaven.com/a/cobblestone_floor_03), [Marble 01](https://polyhaven.com/a/marble_01) and [Concrete Pavement](https://polyhaven.com/a/concrete_pavement) from Poly Haven, CC0.
- The detail maps use [Platanus bark](https://polyhaven.com/a/bark_platanus), [Damaged Plaster](https://polyhaven.com/a/damaged_plaster), [Herringbone wool](https://polyhaven.com/a/poly_wool_herringbone) and [Leather](https://polyhaven.com/a/fabric_leather_02) from Poly Haven, CC0.
- Three.js and WebGL 2 with a reduced-resolution planar reflection, a local reflection probe, HDR environment lighting, light shafts sampled from the sun's shadow map, instanced scenery and adaptive render resolution. The glass arcade, shop displays, flower carts, animated fabric, market birds and safehouse are built from procedural geometry. The coupe uses substepped steering, lateral slip and contact response.
- Character geometry, morph targets and [joint weights](https://github.com/makehumancommunity/makehuman/blob/master/makehuman/data/rigs/default_weights.mhw) adapted from [MakeHuman](https://github.com/makehumancommunity/makehuman/blob/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/LICENSE.ASSETS.md). The [CC0 system asset pack](https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html) supplied skin maps, shoes04, male_elegantsuit01, male_casualsuit01 and 05, female_elegantsuit01, short02 and 04, afro01, bob01 and ponytail01. Clothing has been fitted, weighted to a 13-joint skeleton and shaded with baked vertex occlusion. The glasses, scarf, bag and strap are original geometry.
- The [Carnegie Mellon University Graphics Lab](https://mocap.cs.cmu.edu/) collected the motion data with support from NSF EIA-0196217. The gait curves were adapted from samples 35_01, 35_18 and 09_01, via [Bruce Hahne’s BVH conversion](https://github.com/una-dinosauria/cmu-mocap/blob/master/READMEFIRST.txt). They are retargeted to the fitted skeleton with position, sole height and loop corrections. The rest poses, steering response, scarf and bag movement are procedural.
- [Third-party notices](public/licenses.txt) for Three.js, Lucide, Manrope, Bodoni Moda and IBM Plex Mono.
