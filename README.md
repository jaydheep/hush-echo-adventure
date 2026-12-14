# OLI: A Sonar Adventure

A sonar adventure with **90 levels in 15 worlds** that runs in the browser, on a laptop or a phone, full screen. Created by **jaydheep R (JK)**.

*Oli* (ஒலி) means **sound** in Tamil. The world is dark. You are **Oli**, the last spark of an echo. You cannot see until you call out, and everything that hunts you can hear the call too.

## How it plays
- **Your ping is your light.** A ping sends a sound wave through the cave. It lights up walls, relics, hazards and creatures only as the wave reaches them, so it bends around corners and fills corridors like water.
- **Everything hears you.** The blind *Hearkers* follow sound along the real cave paths to where it came from. A ping is loud, a whisper is quieter, footsteps are small, and sneaking is silent.
- **Resonant crystals.** Wake one with your echo and it keeps the cave lit around it and gives your energy back. Wake them all and the cave heals you.
- **Danger sense.** A red glow at the edge of the screen shows which way danger is, even when you cannot see it.

## 90 levels, 15 worlds, each with its own rule
Every world has its own colours, particles, living wall decorations and a mechanic of its own. Every level is also built from a fixed seed in one of four cave layouts (normal, open caverns, tight tunnels, chambers) and carries a twist (swift, deaf, rich, dim or wary Hearkers), so no two levels feel the same.

| # | World | What is different |
| --- | --- | --- |
| 1 | Whispering Caves | Glowing mushrooms and the first Hearkers |
| 2 | Glass Grotto | Ice floors you slide on, a farther ping, spikes |
| 3 | Drowned Ruins | River currents push you and the hunters |
| 4 | Moth Gardens | Moths cannot hear, they hunt light: pings, flares and crystals call them |
| 5 | Static Reef | Static storms jam your echo on a rhythm |
| 6 | Portal Warrens | Glowing doors come in pairs and teleport you |
| 7 | Ember Veins | Lava that only shows when your echo touches it |
| 8 | Mire of Murmurs | Mud slows you, your ping is shorter, more crystals |
| 9 | Cathedral of Echoes | A huge ping, and hunters hear just as far |
| 10 | Tidal Vaults | A wall of water chases you through the level |
| 11 | Windfall Peaks | A turning wind and slick stone |
| 12 | Pitch Depths | Even your own light fails |
| 13 | Clockwork Deep | The gate needs crystals as well as relics, plus static |
| 14 | Forge of Echoes | Rising lava chases you |
| 15 | The Hollow | Giants hunt every sound. Level 90 rings the Heart Bell |

After each world the Deep gives you a **gift** (more echo energy, softer steps, a farther ping, an extra heart, more speed, spare flares or deeper resonance). Stars for every level, three difficulties (Calm, Normal, Dread), and a faint map memory option.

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
- **On a phone the game goes full screen and asks for landscape.** Android Chrome locks the orientation; where a browser does not allow that (iPhone), a "rotate your phone" screen pauses the game until you turn it.
- The tile size adapts to the shortest side of the screen. Safe areas (notches, gesture bars) are respected.
- On an iPhone, use *Share > Add to Home Screen* to get a true full screen app (iOS Safari has no Fullscreen API).

## Tech
Plain HTML, CSS and JavaScript on a canvas, with no libraries, no build step and no audio files. All sound is generated with the Web Audio API, including the echo.
- `gen.js`: the 15 worlds, story, and the seeded cave generator (cellular automata in four layouts, with checks that every relic and the exit are reachable and that the tide, portals and hazards never break a level)
- `game.js`: the sound wave flood, the hunters, crystals and every world mechanic
- `render.js`: all drawing: additive glow, parallax particles, wall life per world, creatures, HUD
- `ui.js`: menus, the world picker, settings, save data and the story flow
- `audio.js`: the synthesized sound

Progress and settings are saved in the browser (localStorage).

## Run locally
Run `python -m http.server` and open http://localhost:8000.

## Deploy
Import the repo in Vercel with the **Other** framework preset and an empty build command.
