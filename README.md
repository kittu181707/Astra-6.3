# Double Take

**Steal a diamond with your past selves.** Stand on a security plate to record your first route. After time rewinds, your echo holds it down while you take a different path. Even getting caught helps, because the patrols can follow a decoy on the next take.

[Play Double Take](https://kittu181707.github.io/Astra-6.3/) · [Art and audio notes](docs/art-direction.md) · [Credits and licenses](public/licenses.txt)

![Double Take artwork showing the jewel thief and their echo](public/cover.webp)

## How to play

Use a current WebGL 2 browser on a laptop, desktop or phone. Landscape gives the best view of the room. Play solo without an install or account.

1. Move onto a blue plate and stay there for half a second. Your recorded route starts again on your next move. Each plate needs its own echo.
2. When your echoes hold all the plates at once, walk up to the diamond. Avoid the guards or dash past them. The red triangles show sight lines, and the guards catch you at close range.
3. Run back to the green exit before the timer ends. Pick up the three gold tokens on that last take for an extra medal. Go for a clean escape under the time target to win the third.

| Action | Keyboard | Mouse and touch |
| --- | --- | --- |
| Move | WASD or arrow keys | Click or tap a destination, or drag on a touchscreen |
| Dash | Space | Dash button |
| Record a decoy | R | Rewind button |
| Pause | Esc or P | Pause button |
| Toggle sound | M | Speaker button |

A dash can slip through a guard or cross an active laser. Plan for the cooldown. Every rewind starts a fresh countdown, but your total active time across takes affects your score. Timed-out or intercepted routes reappear as distractions. You can have four active echoes. The oldest spare decoy leaves when the crew fills up, and plate holders stay.

Choose from three contracts or a daily variation that changes at midnight UTC. Progress, best results and preferences are local to the browser. No analytics, sign-in or remote saves.

## Run locally

Use Node.js 24 with npm.

```sh
npm ci
npm run dev
```

```sh
npm test
npm run build
npm run preview
```

`npm run check:browser` tests the production build with Playwright after `npx playwright install chromium`. Set `TEST_BROWSER=msedge` for a local Edge installation or `TEST_URL` for an existing deployment.

## Design

- The renderer batches procedural museum geometry. Fixed-camera reflections, contact shadows and a painted light atlas keep the per-frame cost small. The thief, guards and echoes use animated joint matrices.
- A fixed 60 Hz simulation runs independently of the display refresh rate. Each take stores positions, orientation, stride and dash state. Guards react to the saved poses using the same cover tests that clip the vision cones.
- Auto graphics follow measured frame times. Eco reduces the pixel count and disables ambient particles. Turn on the performance display in Settings to see frame time, resolution scale and draw calls.

Created for the Astra 6.3 Game Builders Challenge by **kittu181707** with OpenAI Codex. The custom game code and artwork have no additional reuse license. The bundled third-party libraries, fonts and icons retain their respective licenses.
