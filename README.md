# HUSH: Echoes Below

A sonar adventure that runs in the browser, on a laptop or a phone, full screen. Created by **jaydheep R (JK)**.

The world is dark. You are **Ekko**, the last spark of an echo. You cannot see until you call out, and everything that hunts you can hear the call too.

## The idea
Most games light the world and hide the danger. HUSH turns that around:
- **Your ping is your light.** A ping sends a sound wave through the cave. It lights up walls, relics, hazards and hunters only as the wave reaches them, so it bends around corners and fills corridors like water.
- **Everything hears you.** The blind *Listeners* follow sound along the real cave paths to where it came from. A ping is loud, a whisper is quieter, footsteps are small, and sneaking is silent. Every light you make costs you some safety.
- **Be quiet, or be fast.** Do you ping once and run, whisper your way through, or leave a flare as bait?

## Game
- **15 levels in 5 zones**, each built from a fixed seed, so a level is the same every time you try it.
- Collect the **relics**, follow the golden arrow to the gate, and in the last cave ring the **Heart Bell**.
- **Whispering Caves**: soft stone, the first Listeners.
- **Glass Grotto**: ice floors you slide on, and your ping reaches further.
- **Drowned Ruins**: river currents push you and the hunters.
- **Ember Veins**: lava and spikes that only appear when your echo touches them.
- **The Hollow**: the Hollow Giant hunts every sound you make.
- Lore shards in hidden nooks tell the story of the Hush.
- After each zone the Deep gives you a **gift** (more echo energy, softer steps, a farther ping, an extra heart, more speed).
- Stars for every level, three difficulties (Calm, Normal, Dread), and a faint map memory option.

## Controls
| Action | Keyboard | Touch |
| --- | --- | --- |
| Move | WASD or arrows | drag on the left side (a gentle push sneaks) |
| Ping | Space (or click) | PING button |
| Whisper | Q (or right click) | WHISPER button |
| Flare | E | FLARE button |
| Sneak | Shift | SNEAK button |
| Pause | Esc or P | pause button |
| Full screen | F | full screen button |

## Works on every screen
- The canvas fills the whole window and renders at the device pixel ratio, so it is sharp on phones, laptops and 4K screens.
- The tile size adapts to the shortest side of the screen, in portrait and landscape.
- Safe areas (notches, gesture bars) are respected.
- On an iPhone, use *Share > Add to Home Screen* to get a true full screen app (iOS Safari has no Fullscreen API).

## Tech
Plain HTML, CSS and JavaScript on a canvas, with no libraries, no build step and no audio files. All sound is generated with the Web Audio API, including the echo.
- `gen.js`: zones, story, and the seeded cave generator (cellular automata, with checks that every relic and the exit are reachable)
- `game.js`: the sound wave flood, the hunters, drawing, input and the HUD
- `ui.js`: menus, settings, save data and the story flow
- `audio.js`: the synthesized sound

Progress and settings are saved in the browser (localStorage).

## Run locally
Run `python -m http.server` and open http://localhost:8000.

## Deploy
Import the repo in Vercel with the **Other** framework preset and an empty build command.
