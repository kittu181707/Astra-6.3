# Double Take

**Steal a diamond with your past selves.** Stand on a security plate to record your first route. After time rewinds, your echo holds it down while you take a different path. Even getting caught helps, because the patrols can follow a decoy on the next take.

[Play Double Take](https://kittu181707.github.io/Astra-6.3/) · [Beat the 15,011-point escape](https://kittu181707.github.io/Astra-6.3/#take1=eJxjYGBgZMzZ_4EBFYTAGHCZADQVDIw59mi6GOFq4Loi7J8tmJdWb31mP5RmiEBXw1yBYbsDuskMPTAGXIYVXYQxBENNDYY5rBgiGL4AAKoVIBA) · [Rendering and tests](docs/rendering.md) · [Art and audio notes](docs/art-direction.md) · [Credits and licenses](public/licenses.txt)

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
| Switch between overview and follow | C | Camera button |
| Pause | Esc or P | Pause button |
| Toggle sound | M | Speaker button |

A dash can slip through a guard or cross an active laser. Plan for the cooldown. Every rewind starts a fresh countdown, but your total active time across takes affects your score. Timed-out or intercepted routes reappear as distractions. You can have four active echoes. The oldest spare decoy leaves when the crew fills up, and plate holders stay.

After an escape, select **Watch escape** to review the winning take and its echoes from a moving camera. Pause, scrub to a close call and switch to a wide view to plan your next run.

### Challenge a friend

Choose **Challenge a friend → Copy link** on the results screen. The link contains the room and a compressed recording of your game controls. Your friend can watch the final take or try to beat the score. Their browser simulates every take, including failed attempts, and computes the score from the run. Watching does not count as a win. The [all-gold sample](https://kittu181707.github.io/Astra-6.3/#take1=eJxjYGBgZMzZ_4EBFYTAGHCZADQVDIw59mi6GOFq4Loi7J8tmJdWb31mP5RmiEBXw1yBYbsDuskMPTAGXIYVXYQxBENNDYY5rBgiGL4AAKoVIBA) uses scripted movement and dash inputs in the same simulation.

A challenge link holds up to five minutes of active play and 12,000 encoded characters. Long runs with continuous analog steering can hit the size limit sooner. The recording stays in the URL fragment. Anyone you give the URL can see the run. Copying a link never sends a message.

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

- The renderer batches the museum and shades it with a synthetic HDR environment, two diffuse light bounces, soft shadows and a live planar reflection. The 20-joint character rigs plant their boots with inverse kinematics. See [how the graphics work](docs/rendering.md).
- A fixed 60 Hz simulation runs independently of the display refresh rate. Each take stores positions, orientation, stride and dash state. Guards react to the saved poses using the same cover tests that clip the vision cones.
- Auto graphics follow measured frame times. Eco reduces the pixel count and disables ambient particles. Turn on the performance display in Settings to see frame time, resolution scale and draw calls.

Created for the Astra 6.3 Game Builders Challenge by **kittu181707** with OpenAI Codex. The custom game code and artwork have no additional reuse license. The bundled third-party libraries, fonts and icons retain their respective licenses.
