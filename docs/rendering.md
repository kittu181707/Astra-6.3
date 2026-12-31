# Inside the museum

Each room is a playable 3D set. The distant skyline, open water vista and mountains are paintings behind the windows. The floor, cases, locks, thieves and guards are geometry. The game runs a separate 60 Hz simulation so the frame rate, graphics preset and camera never change an echo's timing.

Start The Atrium, press **C** to follow the thief and stand on the blue plate. After the rewind, the cyan footprints show the route the next echo will take. Escape, choose **Watch escape** and scrub through the theft to see the same poses from a second camera. The Sunken Gallery shows the strongest water lighting.

## Lighting and material choices

| Look | Implementation | Source |
| --- | --- | --- |
| HDR environment lighting | A cube camera captures the room's sky, overhead lights and sconces into a synthetic HDR probe. The scene uses half floats when supported. Mip levels approximate rough reflections. | [Radiance](../src/radiance.ts) |
| Soft shadows | A directional depth pass includes actors, plants and display cases. Rotated samples of filtered depth comparisons soften the edges. A separate contact layer anchors moving feet. | [Lighting](../src/lighting.ts), [shaders](../src/surface.ts) |
| Physically based materials | GGX distribution, Smith visibility and Schlick Fresnel terms separate the diffuse response of cloth and ceramic from polished brass. | [Shaders](../src/surface.ts) |
| Normal mapping | XY detail normals, roughness variation and stone veining share one mipmapped texture. | [Floor](../src/floor.ts), [shaders](../src/surface.ts) |
| Procedural noise | Periodic fields at four frequencies drive stone grain, fabric variation and animated mist. | [Shaders](../src/surface.ts) |
| Subsurface scattering | A thin-material approximation uses backlighting and an exponential thickness term for leaves, scarf folds and porcelain. | [Shaders](../src/surface.ts) |
| Global illumination | At room entry, a coarse radiosity solver exchanges two diffuse bounces between static surfaces and gathers them into a 24 × 7 × 14 irradiance volume. Moving characters sample it and cast their own direct shadows. | [Radiance](../src/radiance.ts) |
| Fresnel rim light | The reflection term grows at grazing angles. A cooler edge light separates the thief and echoes from the background. | [Shaders](../src/surface.ts) |

## Geometry, motion and water

| Look | Implementation | Source |
| --- | --- | --- |
| Decals | Projected boot treads mark the previous route on the floor. | [Elements](../src/elements.ts) |
| GPU instancing | Instanced quads share geometry for contacts, glows and tread marks. Static architecture is batched. | [Lights](../src/light.ts), [elements](../src/elements.ts) |
| Vertex wind | Animated palm fronds bend more toward their tips. Two scarf tails deform across six joints in the material and depth passes. | [Actors](../src/actors.ts), [shaders](../src/surface.ts) |
| Gerstner waves | Four directional waves displace the water around the first two rooms. Analytic derivatives give each ripple its reflection normal. | [Elements](../src/elements.ts) |
| Caustics | A perturbed wave field approximates the concentration of light on submerged objects and the gallery floor. | [Shaders](../src/surface.ts) |
| Planar reflections | A second camera mirrors the scene across the marble with an oblique clip plane. Surface roughness selects the reflection mip. | [Lighting](../src/lighting.ts), [floor](../src/floor.ts) |
| GPU particles | A single point draw animates 960 seeds for drifting dust and the room's rain, bubbles or embers. | [Elements](../src/elements.ts) |

## Camera and image processing

| Look | Implementation | Source |
| --- | --- | --- |
| Tone mapping | A fitted ACES response compresses bright fixtures and reflections before display encoding. | [Finish](../src/finish.ts) |
| Color grading | Individual highlight tints, white balance and cool shadow adjustments distinguish the three rooms. | [Finish](../src/finish.ts) |
| Emissive bloom | A soft luminance threshold and three downsampled blur levels spread the light of gems, alarms and lanterns. | [Finish](../src/finish.ts) |
| Volumetric fog | March camera rays through the room up to the opaque depth. Each step uses shadow visibility and animated density. | [Finish](../src/finish.ts) |
| Depth of field | A depth-aware 22-sample lens follows the thief on entry and in the cinematic replay. The lens also pulls in for the victory pose. Play stays sharp so guards and lasers are readable. | [Finish](../src/finish.ts) |
| Camera damping | Exponential smoothing follows the thief. It keeps movement directions aligned to the screen and eases between overview and follow. | [View](../src/view.ts) |

The 20-joint rigs use distance-driven strides. An inverse kinematics solve places the boots during the grounded portion of each step. [Rig tests](../tests/rig.test.ts) check ground penetration and forward foot slip.

## Graphics presets

| Setting | Shadow map | Linear reflection scale | Fog | Extra work |
| --- | --- | --- | --- | --- |
| Eco | 768² | 31% | 5 steps at 1/6 width | Lower pixel count, less frequent reflections, no ambient particles or lens blur |
| Auto | 1280² | 42% | 9 steps at 1/4 width | Adaptive resolution and optional 2× multisampling on pointer devices at native sizes up to 2.1 MP |
| High | 2048² | 63% | 14 steps at 1/3 width | Larger first bloom buffer, up to 4× multisampling where the depth and color formats both support it |

These are real-time approximations for WebGL 2. HDR uses a scene-generated environment, GI uses a static probe volume and the transmission model cannot simulate full volumetric scattering within a solid. Low-precision devices can fall back to 8-bit render targets.

Use **Settings → Performance display** to check the frame time, draw calls, triangle count and pixel scale. The monitor includes shadow and reflection passes. Browser scheduling, screen resolution, battery mode and thermal limits can all change the numbers.

## Reproduce a test

Build first with `npm run build`. Use `npx playwright install chromium` or set `TEST_BROWSER=msedge` for an existing Edge installation. Each command starts a temporary local server. To check a deployed build set `TEST_URL` to the play URL.

```sh
npm test
npm run check:browser
npm run check:camera
npm run check:challenge
npm run check:gold
npm run check:perf
```

The performance scene defaults to a 1920 × 1080 Crown Vault session with four short recordings. Use `PERF_ROOM=job1` for the Sunken Gallery or `QUALITY=high` for the high preset. The script measures requestAnimationFrame intervals during play, checks WebGL errors and reports the graphics adapter. Its 3.5-second sample is a quick regression check. Test on target devices before drawing conclusions about sustained or mobile performance.
