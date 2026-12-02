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

## First level: The First Filament

The easy opening mission is a short, guided laboratory run. Move left to the
single A-01 tungsten array and press **Space** to harvest it, then use the cyan
thermal cell to restore energy. Orange E-01 and E-02 embers are optional
additional reserves and use the same **Space** interaction. Continue right to
the only door, press **E** at its panel to spend 8 energy and open it, then walk
through to the extraction portal. Entering the portal completes the level and
unlocks the next sector. The on-screen field guide advances as each objective
is reached. The level starts with 36 energy and a replenished A-01 reserve so
the tutorial can be replayed reliably.

## Thermal engineer controls

- **W / A / S / D** or **Arrow keys** — move the engineer with directional
  collision against room boundaries, the bulkhead, and lab consoles.
- **Output HUD controls** — activate either output chute and shift supply in
  10% increments in later sectors; changing one chute automatically adjusts
  the other so their combined allocation always remains 100%.
- **E** — transfer the displayed energy cost to the nearest closed laboratory
  door, or manually close/reopen a nearby door.
- **Space** — activate or deactivate a nearby cooling ember or tungsten array;
  when neither is in range, activate or deactivate the central thermopile core.
- **R** — restart the current sector and reset the engineer.
- **Esc** — pause or resume the simulation.

The engineer's movement, footsteps, and idle animation are drawn in the Canvas
lab. The pause panel also offers resume, restart, and return-to-menu actions.

## Auxiliary laboratory doors

Approach a door's illuminated access panel and press **E** to transfer its
displayed energy requirement and start its opening animation. Doors block
movement until fully open; open doors allow passage. Press **E** near an open
door to close it, unless the engineer is in the doorway. Door state resets when
restarting a sector. The First Filament has one simple auxiliary door; later
sectors add a second, advanced airlock.

The advanced airlock in sectors two and three draws energy from
the engineer while the engineer remains within supply range. If the supply
stops, the airlock waits for its listed delay before closing; it will not close
on an engineer standing in the doorway.

| Sector | First door | Advanced door | Continuous draw | Close delay |
| --- | ---: | ---: | ---: | ---: |
| The First Filament | 8 units | — | — | — |
| Cryo Crossing | 10 units | 16 units | 3 units/sec | 3 sec |
| Core Cascade | 12 units | 20 units | 4 units/sec | 3.5 sec |

The door panel, opening/closing animation, HUD status, and energy effects show
when a door is sealed, moving, open, or drawing supply power.

## Competing output chutes

Output Chute A and Output Chute B share a single thermal feed. Their HUD
allocation percentages always total 100%; use the **−10% / +10%** buttons to
rebalance the split and **ACTIVATE** each chute to begin transferring energy
from the engineer into its output meter. Each chute stores up to its listed
24-unit requirement. Active chutes with at least 40% supply receive energy at
8 units/sec multiplied by their allocation (for example, 50% receives
4 units/sec). A chute below 40% is marked **UNDERPOWERED** and pauses charging;
its unused share is not consumed. Rebalance to 40/60, 50/50, or 60/40 to charge
both outputs. Deactivate or recharge at the thermal cell if the engineer runs
low.

The HUD shows each chute's stored energy, allocation, and state. Advanced
second doors require both chutes active, balanced, and fully charged before
their normal door energy cost can be transferred. Output charge and allocation
reset when restarting or entering a sector.

## Glass anode overheating

Each output chute routes energy through a glass anode (GA-01 or GA-02). Its
temperature meter shows the current temperature; 70°C triggers a clear warning,
80°C is the safe limit, and 100°C is critical. Flow above 4 units/sec heats the
anode at `18 + (flow - 4) × 20` °C/sec while the glass cools at 8°C/sec. The
balanced 50/50 split supplies 4 units/sec to each chute and stays cool; a
60/40 split overheats the more heavily loaded anode if maintained. This lets
the player avoid overheating by balancing supply, deactivating a chute, or
waiting for its glass to cool.

At 100°C, the anode flashes red and shuts down its output chute. GA-02 also
temporarily disables the nearby A-02 tungsten array. Equipment becomes
available again once the anode cools below 80°C; reactivate a chute manually
after recovery. The temperature, warning state, and cooling response are shown
in both the HUD and the glass-anode visuals in the lab.

## Tungsten thermopile arrays

Approach one of the three glowing floor arrays and press **Space** to activate
it. An active array transfers its stored energy into the engineer only while
the engineer is within its collection range. The array's filament glows and
the energy HUD shows when transfer is charging; leaving range pauses transfer,
and pressing **Space** again deactivates the array. Each array has a different
storage capacity, collection rate, and range:

| Array | Capacity | Collection rate | Range |
| --- | ---: | ---: | ---: |
| A-01 Tungsten Bank | 48 units | 12 units/sec | 58 |
| A-02 Filament Array | 72 units | 20 units/sec | 78 |
| A-03 Furnace Array | 100 units | 30 units/sec | 98 |

The small array gauge shows remaining stored energy. Array reserves persist
through sector restarts for the current page session.

## Cooling embers

Cooling embers are limited thermal reserves that the engineer harvests using
the same **Space** thermopile control. Approach an ember and press **Space** to
activate it; energy transfers only while the engineer remains within range.
Orange particle trails and the energy HUD show harvesting, while the ember's
gauge shows its remaining reserve. An exhausted ember turns to ash and cannot
be harvested while depleted.

| Ember | Capacity | Harvest rate | Range | Recovery |
| --- | ---: | ---: | ---: | --- |
| E-01 Afterglow | 32 units | 16 units/sec | 48 | Does not recharge |
| E-02 Slow Ember | 50 units | 10 units/sec | 55 | 8-second cooldown, then 0.6 units/sec |

E-02 slowly restores its reserve after its cooldown. Ember reserves and their
recharge timers persist through sector restarts for the current page session.

## Thermal energy

The engineer starts each browser session with **60 / 100 energy units**.
Standing at the glowing thermal cell in the lab collects energy at **24 units
per second**, up to capacity. Door transfer requirements vary by sector as
listed above. Starting the thermopile costs **12 units**, then it consumes
**3 units per second** while active. Completing an aligned conduit route
transfers **10 units** to the core.
If the engineer cannot afford a transfer yet, recharge at the thermal cell and
use the transfer control when the route is aligned. Energy never goes below
zero or above capacity.
