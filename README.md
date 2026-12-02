# FILAMENT THERMOPILE

A lightweight 2D game starter built with HTML5, CSS3, vanilla JavaScript, and
the HTML5 Canvas API. No build step or framework is required.

## Run with VS Code Live Server

1. Open this folder in Visual Studio Code.
2. Install the **Live Server** extension if it is not already installed.
3. Right-click `index.html` and choose **Open with Live Server**.

The game will open in your browser. Live Server reloads the page when you save
changes.

## Project files

- `index.html` — page structure, canvas, and stylesheet/script references.
- `style.css` — responsive layout and canvas presentation.
- `game.js` — canvas setup, resize handling, game state, update/render functions,
  and the `requestAnimationFrame` loop.

## Game loop

The animation loop calculates elapsed time between frames, calls `update()` and
`render()`, then schedules the next frame. The canvas drawing buffer scales with
the display's pixel ratio so the game remains crisp on high-density screens.
Add gameplay state and logic to `game.js`, keeping simulation in `update()` and
drawing in `render()`.
