# Airlock

**Vent the swarm. Stay inside.** One room, twelve waves and a hatch that can throw everything you see into space.

[**Play Airlock in your browser**](https://charlessolar.github.io/airlock/) or download the repository and double-click **docs/index.html**. No installation, connection or account is needed to play. Click **Start run** or press **Enter**.

![A swarm crossing the open hatch while the pilot holds on](docs/airlock.png)

## Your first pull

1. Steer with **WASD** or the **arrow keys**. Your rifle fires automatically. Grab the blue oxygen bottle and keep the small white centre of your suit clear of the coral shots.
2. Let the next pack crowd the bay. Hold **Shift** to lock your boots, then tap **Space**. Keep holding until the jaws shut. Unlock and get moving before the next fan of shots arrives.
3. When a bottle is just out of reach, try riding the current and locking late. Crossing the open hatch ends the run even with all four suit seals intact.

Each vent costs **18 air** and the hatch takes about six seconds to recharge. Tanks restore **34**. The current can pull a tank into your hands or carry it straight out the door. A patch restores one seal, a shield absorbs a hit and the scatter and rail weapons change how your shots travel.

Later, brace in the marked lane while the door is open so your rifle can break a giant’s grip. Cracks carry over between pulls. When a second grip appears, change sides. In the last four waves, line up with the left chute **before** venting to catch the oxygen it launches. Finish the last giant and live through the closing slam.

- On touch screens, drag to move. Hold the boot button and tap the vent button with another finger.
- **Esc** or **P** pauses and resumes. **M** toggles sound. Camera shake has its own switch on the title and pause screens.
- **Enter** starts a fresh attempt after a result. Use **Back to title** and **Watch last run** to revisit a finish at ×1, ×4 or ×16. The browser keeps your best score, longest chain, settings and most recent finished run locally when storage is available.

## Build and test

Use Node.js 24 and npm. Run these commands in the repository root.

~~~sh
npm ci
npm run dev
~~~

- Run `npm test` for the rules and control tests.
- Run `npm run check` to type-check, measure test coverage and build the game.
- Run `npm run build` to package the game into a self-contained `play.html`. Copy that file to `docs/index.html` to update the GitHub Pages release.

## Credits

The game uses Phaser and Tone.js. See [credits and license notices](docs/CREDITS.md) for the artwork, music, fonts and runtime dependencies.
