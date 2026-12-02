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
- `style.css` — responsive layout, animated menu, and puzzle presentation.
- `game.js` — canvas setup, animated lab scene, menu state, puzzle levels,
  progress persistence, and the `requestAnimationFrame` loop.

## Game loop

The animation loop calculates elapsed time between frames, calls `update()` and
`render()`, then schedules the next frame. The canvas drawing buffer scales with
the display's pixel ratio so the game remains crisp on high-density screens.
Add gameplay state and logic to `game.js`, keeping simulation in `update()` and
drawing in `render()`.

## Menu and puzzle

The main menu opens over the animated laboratory. Start a game or choose an
unlocked sector; rotate conduit tiles clockwise to connect the coolant inlet to
the thermal outlet. Completing a sector unlocks the next one. Unlocked sectors
and the sound preference are saved in the browser's `localStorage`. The sound
toggle controls synthesized interface and puzzle sounds.

## Thermal engineer controls

- **W / A / S / D** or **Arrow keys** — move the engineer with directional
  collision against room boundaries, the bulkhead, and lab consoles.
- **E** — open or close the nearby bulkhead.
- **Space** — activate or deactivate the thermopile when in range.
- **R** — restart the current sector and reset the engineer.
- **Esc** — pause or resume the simulation.

The engineer's movement, footsteps, and idle animation are drawn in the Canvas
lab. The pause panel also offers resume, restart, and return-to-menu actions.

## Thermal energy

The engineer starts each browser session with **60 / 100 energy units**.
Standing at the glowing thermal cell in the lab collects energy at **24 units
per second**, up to capacity. Opening the bulkhead costs **8 units**; starting
the thermopile costs **12 units**, then it consumes **3 units per second** while
active. Completing an aligned conduit route transfers **10 units** to the core.
If the engineer cannot afford a transfer yet, recharge at the thermal cell and
use the transfer control when the route is aligned. Energy never goes below
zero or above capacity.
