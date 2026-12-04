# Fruit Merge

Play it at https://fruit-merge.jsideris.com (also https://jsideris.github.io/fruit-merge/).

A standalone orchard puzzle adapted from Joshua Sideris’s Gearbox2D showcase. Drop matching fruit together and work your way from cherries to a watermelon. A second merge within 1.25 seconds starts a score multiplier. Watermelons stay in the basket. After a brief grace period for incoming fruit, two continuous seconds above the dashed line ends the game.

Drag and release, click, or aim with the arrow keys and drop with Space or Enter. The dotted guide estimates the first contact against the current pile. A red preview means the spawn point is occupied. Escape pauses. The browser keeps the best score and sound preference locally.

![Fruit Merge gameplay](screenshots/gameplay.png)

## Development

Use Node 22.12+ and npm.

```sh
npm ci
npm run dev
npm test
npm run build
npx playwright install chromium
npm run smoke
npm run preview
```

The Node tests step real Gearbox2D WASM worlds. The browser checks serve the production build under a repository subpath and exercise keyboard and touch input, scoring, synthesized notes, menus and persisted settings.

## GitHub Pages

Use this directory as the repository root. Select **Settings → Pages → Source → GitHub Actions**. Push to `main` or run the Pages workflow manually. It tests and uploads `dist/`. Relative asset URLs and single-threaded WASM work on project Pages without custom headers. Serve the build over HTTP or HTTPS.

## Implementation

- DOThtml mounts the responsive game interface. PixiJS draws cached illustrated fruit, the landing guide and merge effects over the orchard artwork.
- Gearbox2D 1.0.0 runs at 60 fixed steps per simulated second. Contact pairs are resolved after each step so a fruit cannot merge twice in one step.
- Tone.js synthesizes the sound effects. No external services or audio downloads are required.
- Fruit illustrations and gameplay are adapted from Gearbox2D under the included ISC license. Fredoka is bundled from Fontsource under the SIL Open Font License.
