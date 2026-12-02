# FILAMENT THERMOPILE

**FILAMENT THERMOPILE** is a complete, browser-native 2D thermal laboratory
puzzle game. Explore three connected sectors as a thermal engineer, harvest
energy, route power through competing systems, manage overheating, and reach
the extraction portal.

The project uses HTML5 Canvas, CSS3, and plain JavaScript. It has no build step,
third-party runtime libraries, paid APIs, or external authentication. All
visuals are drawn locally and sound effects are synthesized with the Web Audio
API.

## Requirements

- A modern browser with HTML5 Canvas, JavaScript, and `localStorage` support.
- Visual Studio Code (recommended for editing).
- The **Live Server** VS Code extension (recommended for local play and
  automatic reloads).

No Node.js, package installation, API keys, or network connection is required
to play.

## Installation and VS Code setup

1. Place the project folder on your computer.
2. In VS Code, choose **File → Open Folder…** and select the project folder.
3. Confirm that these four project files are present in that folder:
   `index.html`, `style.css`, `game.js`, and `README.md`.
4. To play, install the **Live Server** extension by Ritwick Dey from the VS
   Code Extensions view if it is not already installed.
5. In the VS Code Explorer, right-click `index.html` and select **Open with
   Live Server**. Your default browser opens the local game. Save edits to
   reload the page.

You can also open `index.html` directly in a modern browser. Live Server is
recommended because browser storage and audio behavior can vary for `file:`
URLs.

## Project files

- `index.html` — accessible menu, Canvas, HUD, mission panels, and result
  screens.
- `style.css` — responsive interface, laboratory framing, animated menus,
  HUD panels, and transition styling.
- `game.js` — Canvas rendering and animation loop, player and collision
  systems, thermal mechanics, sound, mission progression, and saved settings.
- `README.md` — setup, controls, level walkthroughs, and game-system reference.

## Controls

| Input | Action |
| --- | --- |
| **W / A / S / D** or **Arrow keys** | Move the thermal engineer |
| **E** | Interact with a nearby door |
| **Space** | Activate/deactivate a nearby thermopile array or cooling ember |
| **Output HUD buttons** | Activate chutes and adjust the shared energy split |
| **R** | Restart the current sector |
| **Esc** | Pause or resume |

Use the on-screen controls and objective panels as your in-game guide. Sound is
available after the first keyboard or pointer interaction and can be muted
from the menu or mission HUD.

## Game loop

The `requestAnimationFrame` loop calculates frame time, updates active game
systems, draws the Canvas scene, and schedules the next frame. The canvas
scales with the display's pixel ratio for crisp rendering on high-density
screens. Simulation and rendering are kept in separate `update()` and
`render()` functions.

## Menu, progression, and saved settings

Start the guided first mission or choose any unlocked sector from **Level
Selection**. Complete a sector to unlock the next one; finishing the finale
shows the game-completed screen. Continue, restart, and return-to-menu actions
are available on result screens; a failure screen offers a restart and a return to
the menu. Sector unlocks and the sound preference are saved in the browser's
`localStorage` for that local browser profile.

## Sound and ambience

Game audio is synthesized with the Web Audio API, so no local sound files are
required. The first pointer or keyboard interaction initializes the audio
context and a quiet, filtered laboratory hum. Short synthesized cues cover
footsteps, energy collection and transfer, array activation, doors, output
chutes, anode warnings/overheating, and mission completion. Audio is routed
through a compressor and master gain; the sound toggle is available in both the
menu and active mission HUD and its preference is saved locally. If a browser
does not support audio or blocks startup, the game remains playable and reports
the audio issue without interrupting the simulation.

There is no failure/game-over state in the current levels. A future failure
condition can dispatch `new CustomEvent("filament:gameover", { detail: {
reason: "Failure explanation" } })` on `window` to open the failure screen and
play the descending game-over cue. Current missions remain recoverable, so
ordinary energy depletion or anode overheating does not incorrectly end a run.

## Game states and results

The simulation moves between `main-menu`, `playing`, `paused`,
`level-completed`, `game-completed`, and `game-over`. **Esc** pauses a running
level and resumes from the pause screen; **R** restarts the current level while
playing, paused, or on a result screen. Completing a sector saves its unlock
before showing the result screen. Continue starts the next unlocked sector,
returns to the menu after the finale. Restart Level replays the current sector
or retries after a failure, and Return to Menu opens the main menu without
clearing saved progress.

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

## Second level: Dual Chute Challenge

The medium mission spans three connected rooms: the Intake Bay, Distribution
Lab, and Extraction. Open D-01 with **E** (10 energy) to enter the distribution
room. Two additional arrays and both cooling embers are available as reserves;
the thermal cell in the distribution room can refill the engineer before or
after charging the outputs.

Use the chute HUD to activate both outputs and keep each allocation at or above
40%. The visible split meter highlights the valid 40–60% window; a 50/50 split
charges both 24-unit meters evenly at 4 units/sec each without overheating
their glass anodes. Once both are full, approach D-02 and press **E** to spend
16 energy and open the timed airlock. Its 3-unit/sec supply keeps it open while
nearby; move through promptly, return to the upper lane beyond the lower
service consoles, and reach the extraction portal before it closes.
The objectives panel tracks each phase and unlocks Sector 3 after extraction.

A moving coolant arc sweeps the marked rail through the distribution room.
It blocks the engineer on contact but causes no damage; move below the rail
around y=487 to pass safely. After D-02, move back up to y=458 to pass the
extraction-room service consoles and reach the portal.
The route is solvable with the 100-unit energy capacity: the cell refills
energy, the outputs retain their charge, and the airlock only opens after both
chutes are balanced and full.

## Final level: The Critical Glow

The hard finale uses four connected chambers: Outer Containment, the Filament
Vault, the Anode Gallery, and Final Extraction. The engineer starts with
52/80 energy, three arrays, three cooling embers, and a thermal cell. Replaying
or restarting this mission restores the final-sector sources and reserve.

Open D-01 for 8 energy. Solve the eight-filament conduit and transfer 10 energy
to stabilize core C-09; the route locks once stabilized. Keep both output
chutes active at a 50/50 split while charging them to 24 units each. This
provides 4 units/sec to each glass anode, within the safe-flow limit. D-02
requires the stabilized route and costs 12 energy. D-03 additionally requires
both outputs balanced and full; it costs 14 energy and draws 2.5 energy/sec
while the engineer stays nearby. If supply stops, it closes after 5 seconds.
Cross it and enter the final extraction portal to complete the mission.

The three arrays and three embers provide reserve energy if the engineer needs
to replenish between transfers and output charging. Use the thermal cell in
the Filament Vault to recover energy while the outputs charge. Keep each chute
at or below 4 units/sec to avoid overheating its anode; warning indicators
appear at 70°C, before the 100°C shutdown threshold.

## Animation and visual effects

The Canvas uses the existing `requestAnimationFrame` loop and capped frame
delta to animate ambient thermal motes, active tungsten filaments, ember
sparks, eased door panels, chute flow, glass-anode alerts, portal orbits, and
the engineer's walking cycle. Energy transfers and interactions use short-lived
beam and pulse effects. Transient effects are capped and compacted in place so
their update cost and memory use remain bounded; ambient motes are batched by
color, and reduced-motion preferences lower nonessential particle activity.

## In-game HUD

The mission console sits below the Canvas so it never obscures the laboratory
playfield. Its live status strip shows the current sector, the active objective
or nearby interaction prompt, quick control reminders, and a system warning
indicator. The energy meter shows current and maximum capacity with collection
and consumption rates. In sectors with output systems, each chute card reports
its stored energy, supply allocation, activation state, and associated glass
anode temperature. Tutorial steps and sector objectives remain visible as
separate panels, and the dashboard reflows for narrow screens.

## Tile maps and collision

Each sector is described by a `LEVEL_MAP_LAYOUTS` entry in `game.js`: spawn,
fixture coordinates, exit, and any sector-specific service-panel walls. The
map builder turns those layouts into a 10-pixel tile grid over the 1100×618
Canvas. Tiles distinguish floor, wall, animated door, cooling ember,
thermopile, glass anode, output chute, thermal cell, and exit portal.

The map is also the collision source. The engineer's full movement footprint
is checked against every overlapped tile, room bounds, and the moving coolant
hazard. Walls, closed or moving doors, thermopile arrays, glass anodes, and
output chutes block movement; embers, the thermal cell, and the exit portal
remain walkable. Door tiles become passable only when the door finishes
opening. On sector creation and restart, fixture placement is checked against
floor tiles and a footprint-aware route search verifies that spawn can reach
the extraction portal with doors open. To expand a sector, add or adjust its
layout entry and door definitions; invalid overlaps or disconnected exits
report a specific initialization error.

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

Advanced airlocks draw energy from the engineer while the engineer remains
within supply range. If the supply stops, the airlock waits for its listed
delay before closing; it will not close on an engineer standing in the
doorway. In The Critical Glow, D-03 also requires the stabilized route and
both output chutes full and balanced.

| Sector / door | Opening cost | Continuous draw | Close delay | Unlock condition |
| --- | ---: | ---: | ---: | --- |
| The First Filament · D-01 | 8 units | — | — | — |
| Dual Chute Challenge · D-01 | 10 units | — | — | — |
| Dual Chute Challenge · D-02 | 16 units | 3 units/sec | 3 sec | Both outputs full and balanced |
| The Critical Glow · D-01 | 8 units | — | — | — |
| The Critical Glow · D-02 | 12 units | — | — | Stabilized conduit route |
| The Critical Glow · D-03 | 14 units | 2.5 units/sec | 5 sec | Stable route and full balanced outputs |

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

The HUD shows each chute's stored energy, allocation, and state. The Dual
Chute Challenge airlock requires both chutes active, balanced, and fully
charged. In The Critical Glow, D-03 has the same output requirement and D-02
additionally requires the stabilized conduit route. Output charge and
allocation reset when restarting or entering a sector.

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
through ordinary sector restarts for the current page session; The Critical
Glow replenishes its arrays when the finale is restarted.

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
recharge timers persist through ordinary sector restarts for the current page
session; The Critical Glow replenishes its embers when the finale is restarted.

## Thermal energy

The engineer starts each browser session with **60 / 100 energy units**; The
Critical Glow instead starts with **52 / 80**.
Standing at the glowing thermal cell in the lab collects energy at **24 units
per second**, up to capacity. Door transfer requirements vary by sector as
listed above. Starting the thermopile costs **12 units**, then it consumes
**3 units per second** while active. Completing an aligned conduit route
transfers **10 units** to the core.
If the engineer cannot afford a transfer yet, recharge at the thermal cell and
use the transfer control when the route is aligned. Energy never goes below
zero or above capacity.
