# Dead Air

An original, short first-person horror game in English. Three chapters, six puzzle rooms, three escapes and two endings.

![Mr. Noon in the Channel 09 studio](art/noon.webp)

On October 31, 1989, Channel 09 broadcasts for the first time in twelve years. The voice coming through belongs to your missing sister, June. As Rae, a broadcast engineer, find her recordings and trace the signal through the abandoned station.

## Play

Select **New Game** to start in Studio A or **Chapters** to play any chapter. Aim at a socket until the reticle changes. Connect the turquoise L socket with your left claw, then the orange R socket with your right. Listen to the cassette under the static-filled TV before leaving each studio. In the service tunnel, sprint through the gaps marked by green arrows.

| Action | Keyboard and mouse |
| --- | --- |
| Move / sprint | WASD / hold Shift |
| Look | Mouse or arrow keys |
| Fire or recall left / right claw | Left / right mouse button, or Q / R |
| Hear the nearby tape | E |
| Toggle flashlight | F |
| Show hint | H |
| Pause | P or Esc |

On touchscreens use the left stick, swipe to aim, and tap L, R or E. Push the stick to its outer edge to sprint. Landscape orientation provides the widest view.

The browser saves checkpoints, heard recordings and settings on that device. **Continue** resumes from a room entrance. Starting a chapter replaces the current checkpoint. **Replay Choice** lets you try the other ending.

The game includes jump scares, flickering lights and sudden sounds. **Settings** includes volume, look speed, brightness and reduced flicker and motion. All cassette dialogue is captioned.

## Build and run

Use Node.js 22 or newer and a browser with WebGL 2. The production build is self-contained and makes no requests to third-party services.

```sh
npm ci
npm run build
npm start
```

The HTTP server serves only the built files in `dist/` and listens on port 3000 by default. Set `PORT` to change the port. Any static host can serve the same directory.

## Verify

`npm test` builds a separate test bundle and runs a deterministic Chromium walkthrough. Set `CHROMIUM_PATH` if Chromium is installed somewhere other than `/usr/bin/chromium`. The test uses real game movement, aiming and collisions, skips redundant draws between checkpoints and checks both endings, including an intentional capture and retry.

## Credits

The 3D sets, puppet, tools, animations, effects and game logic are built in JavaScript with Three.js. Title artwork was generated with OpenAI image generation. June's voice was generated with OpenAI Sound. The interface uses Anton, Barlow Condensed and IBM Plex Mono. Dependency notices accompany the build in `notices.txt`.
