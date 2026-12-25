# Dead Air · Extended Cut

An original first-person horror game in English. Explore three chapters of a deserted TV station, repair twelve wings, solve six studio puzzles and find one of three endings.

![Mr. Noon in the Channel 09 studio](art/noon.webp)

On October 31, 1989, Channel 09 broadcasts for the first time in twelve years. The voice coming through belongs to your missing sister, June. As Rae, a broadcast engineer, find her recordings and trace the signal through the abandoned station.

## Your first shift

1. Select **New Game** to start empty-handed in Studio A. Look for the west entrance to the Prop Workshop. Follow the gold arrows to a service manual. Its last line tells you where to search for the **twin cable launchers**.
2. Move close and tap the tools on the rack. With a mouse or keyboard, aim and click or press **E**. The two launchers are required for repairs and for operating studio equipment.
3. Find the green terminal in each wing. Read the wing’s yellow manual to recover its missing instructions. Repair both terminals to restore power. Each prints half of a clue for the studio. There is no time limit on a repair.
4. Tap **Map** or press **M**. It shows which way you’re facing, the manuals, terminals, cassette and your recovered clues. A dotted line marks the way out of each repaired wing. Combine both slips to operate the studio equipment and open the next shutter.
5. Listen to the tape under the TV with static in the first studio of each chapter. Keep track of the labels. They unlock a third possibility at the master feed.

The six pairs of terminal puzzles cover signal routing, schedule deduction, sliding racks, linked lights, tank transfers and coupled dials. Each puzzle type has a harder second version. **Undo**, **Reset** and optional hints are available at every terminal.

## Controls

### iPad and touchscreens

Open the game in Safari. Touch controls appear automatically. Landscape gives you a wider view, and portrait keeps the controls within reach of both thumbs. Rotate the tablet at any time. Turning the screen or switching apps stops movement.

| Action | Touch gesture |
| --- | --- |
| Walk with one finger | Tap a clear patch of floor. You walk straight to the green ring and stop at obstacles. |
| Steer / sprint | Drag the left stick. Push to the rim to sprint. |
| Look around | Swipe the scene, including while using the stick. |
| Turn around | Tap **Turn** to face the other way and level the camera. |
| Collect tools, open a manual or repair a terminal | Move close and tap the object, or point at it and tap the large action button. |
| Use a cable | Tap a socket, reel or chime. The launcher is selected automatically. Tap a connected socket again to release it. |
| Light, hints, map and pause | Use the four buttons at the top right. |
| Escape | Keep one finger on the scene until you reach the exit. |

If a panel is taller than the screen in Split View, swipe up inside it to see the remaining controls. You can adjust **Look speed** in Settings.

### Keyboard and mouse

| Action | Keyboard and mouse |
| --- | --- |
| Walk forward | Hold W, Space or the middle mouse button |
| Move / sprint while exploring | WASD / hold Shift |
| Look | Mouse or arrow keys |
| Pick up, read, play a tape or use a terminal | Aim and click or press E |
| Fire or recall the left / right claw | Left / right mouse button, or Q / R |
| Map and field notes | M |
| Toggle flashlight | F |
| Get help with the current objective | H |
| Pause / close a panel | P to pause, Esc to pause or close a panel |
| Escape | Hold left click, W, Space or Up |

### Escapes

Each chapter ends with one short run. Wait for the prompt. Hold **one** button or keep a finger on the screen for about 2.5 seconds of game time. The game handles steering and sprinting. A brief release is safe, but once the run starts, stopping too long lets Mr. Noon catch you. Retry starts at the tunnel entrance.

Use **Controls → Practice Escape** on the title screen to try the run with no pursuer. It leaves your story checkpoint untouched.

## Saves and accessibility

**Continue** loads the last checkpoint in the same browser. Picking up the launchers, reading a manual, making a terminal move, completing a circuit, entering a sequence and passing a shutter save progress. Changing chapters or starting a new game replaces the story checkpoint. Selecting Chapter 2 or 3 directly assumes you collected the launchers earlier. Recordings and settings carry over. **Replay Choice** lets you try a different ending.

The game includes jump scares, flickering lights and sudden sounds. **Settings** includes volume, look speed, brightness and reduced flicker and motion. All cassette dialogue is captioned. The station pauses while you read a note, look at the map or work on a repair.

## Build and run

Use Node.js 22 or newer and a browser with WebGL 2. The production build is self-contained and makes no requests to third-party services.

```sh
npm ci
npm run build
npm start
```

The HTTP server serves only the built files in `dist/` and listens on port 3000 by default. Set `PORT` to change the port. Any static host can serve the same directory.

## Verify

`npm test` builds a separate test bundle and runs a deterministic Chromium walkthrough. Set `CHROMIUM_PATH` if Chromium is installed somewhere other than `/usr/bin/chromium`. The walkthrough uses in-game movement, collision checks, aiming and terminal buttons. It tests the launcher pickup, mid-repair reload, maps, all puzzles, wrong inputs, practice, capture and retry, short escapes and all three endings. It skips redundant draws between checkpoints.

Run `npm run test:ipad` for a separate Chromium walkthrough with iPad Mini touch emulation in both orientations. It checks simultaneous movement and look, tap-to-walk, touch targeting, rotation, interrupted gestures, repair controls and a one-finger escape.

## Credits

The 3D sets, puppet, tools, animations, effects and game logic are built in JavaScript with Three.js. Title artwork was generated with OpenAI image generation. June's voice was generated with OpenAI Sound. The interface uses Anton, Barlow Condensed and IBM Plex Mono. Dependency notices accompany the build in `notices.txt`.
