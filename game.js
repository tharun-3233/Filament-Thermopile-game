(() => {
  "use strict";

  const canvas = document.querySelector("#game-canvas");
  const context = canvas?.getContext("2d");

  if (!canvas || !context) {
    throw new Error("Unable to initialize the game canvas.");
  }

  const state = {
    gameState: "main-menu",
    width: 0,
    height: 0,
    tileMap: null,
    elapsed: 0,
    previousFrameTime: 0,
    currentLevel: 0,
    currentPuzzle: null,
    unlockedLevels: [1],
    soundOn: true,
    audioContext: null,
    audioMaster: null,
    audioReady: false,
    audioResumePending: false,
    audioResumeFailed: false,
    audioErrorAnnounced: false,
    audioNoiseBuffer: null,
    footstepTimer: 0,
    completed: false,
    paused: false,
    tutorialCompleted: false,
    tutorialPage: 0,
    thermopileActive: false,
    activeArrayId: null,
    nearbyArrayId: null,
    chargingArrayId: null,
    activeEmberId: null,
    nearbyEmberId: null,
    chargingEmberId: null,
    doors: [],
    nearbyDoorId: null,
    outputChutes: [],
    outputEffectTimer: 0,
    missionHudTimer: 0,
    visualEffectsEnabled: !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    anodeHudTimer: 0,
    levelTwoObjectiveTimer: 0,
    levelThreeObjectiveTimer: 0,
    levelThreeRouteComplete: false,
    firstLevelTutorialStage: 0,
    player: {
      x: 298,
      y: 458,
      energy: 60,
      maxEnergy: 100,
      collectionRate: 24,
      consumptionRate: 3,
      velocityX: 0,
      velocityY: 0,
      facingX: 1,
      facingY: 0,
      walking: false,
      stepPhase: 0,
      footstepTimer: 0,
    },
    charging: false,
    energyEffects: [],
    energyEffectTimer: 0,
    arrayEffectTimer: 0,
    arrayTransferSinceEffect: 0,
    emberEffectTimer: 0,
    emberTransferSinceEffect: 0,
  };

  const menuOverlay = document.querySelector("#menu-overlay");
  const gameConsole = document.querySelector("#game-console");
  const puzzleBoard = document.querySelector("#puzzle-board");
  const appStatus = document.querySelector("#app-status");
  const pauseOverlay = document.querySelector("#pause-overlay");
  const resultOverlay = document.querySelector("#result-overlay");
  const resultTitle = document.querySelector("#result-title");
  const resultEyebrow = document.querySelector("#result-eyebrow");
  const resultCopy = document.querySelector("#result-copy");
  const resultLevelLabel = document.querySelector("#result-level-label");
  const resultProgressLabel = document.querySelector("#result-progress-label");
  const resultContinue = document.querySelector("#result-continue");
  const resultHint = document.querySelector("[data-result-hint]");
  const operatorStatus = document.querySelector("#operator-status");
  const energyCurrent = document.querySelector("#energy-current");
  const energyMaximum = document.querySelector("#energy-maximum");
  const energyMeter = document.querySelector("#energy-meter");
  const energyMeterFill = document.querySelector("#energy-meter-fill");
  const energyCollectionRate = document.querySelector("#energy-collection-rate");
  const energyConsumptionRate = document.querySelector("#energy-consumption-rate");
  const energySource = document.querySelector("#energy-source");
  const outputBalanceStatus = document.querySelector("#output-balance-status");
  const outputChuteCards = [...document.querySelectorAll("[data-output-chute]")];
  const missionLevel = document.querySelector("#mission-level");
  const missionPromptCopy = document.querySelector("#mission-prompt-copy");
  const missionAlert = document.querySelector("#mission-alert");
  const missionAlertCopy = document.querySelector("#mission-alert-copy");
  const tutorialOverlay = document.querySelector("#tutorial-overlay");
  const tutorialPagePanel = document.querySelector("#tutorial-page-panel");
  const tutorialPageEyebrow = document.querySelector("#tutorial-page-eyebrow");
  const tutorialPageTitle = document.querySelector("#tutorial-page-title");
  const tutorialPageContent = document.querySelector("#tutorial-page-content");
  const tutorialProgressLabel = document.querySelector("#tutorial-progress-label");
  const tutorialProgressDots = document.querySelector("#tutorial-progress-dots");
  const tutorialPrevious = document.querySelector("#tutorial-previous");
  const tutorialNext = document.querySelector("#tutorial-nav-next");
  const progressStorageKey = "filamentThermopile.progress";
  const soundStorageKey = "filamentThermopile.sound";
  const tutorialStorageKey = "filamentThermopile.tutorialCompleted";
  const DIRECTIONS = ["N", "E", "S", "W"];
  const DIRECTION_STEPS = {
    N: [-1, 0],
    E: [0, 1],
    S: [1, 0],
    W: [0, -1],
  };
  const OPPOSITE_DIRECTION = { N: "S", E: "W", S: "N", W: "E" };
  const FILAMENT_PATH = [[-12, -9], [-7, -13], [-2, 0], [3, -13], [8, 0], [13, -9]];
  const MAX_ENERGY_EFFECTS = 32;
  const SOUND_PRESETS = Object.freeze({
    step: { notes: [[92, 0.055, "triangle", 0.014], [184, 0.035, "sine", 0.006]] },
    collect: { notes: [[520, 0.11, "sine", 0.035], [780, 0.16, "triangle", 0.027, 0.045]] },
    activate: { notes: [[220, 0.2, "sawtooth", 0.03], [440, 0.22, "sine", 0.03, 0.045], [660, 0.28, "triangle", 0.024, 0.09]] },
    door: { notes: [[125, 0.38, "triangle", 0.04], [250, 0.3, "sine", 0.028, 0.11], [500, 0.2, "sine", 0.018, 0.24]] },
    chute: { notes: [[330, 0.16, "triangle", 0.03], [495, 0.19, "sine", 0.027, 0.06], [660, 0.22, "sine", 0.022, 0.13]] },
    transfer: { notes: [[392, 0.16, "sine", 0.024], [587, 0.22, "triangle", 0.03, 0.055], [784, 0.27, "sine", 0.02, 0.13]] },
    warning: { notes: [[720, 0.12, "square", 0.018], [540, 0.16, "triangle", 0.022, 0.13]] },
    overheat: { notes: [[180, 0.42, "sawtooth", 0.045], [95, 0.5, "triangle", 0.035, 0.12]] },
    complete: { notes: [[523, 0.24, "sine", 0.03], [659, 0.26, "sine", 0.03, 0.11], [784, 0.38, "triangle", 0.034, 0.23], [1047, 0.48, "sine", 0.025, 0.34]] },
    gameOver: { notes: [[440, 0.2, "triangle", 0.03], [330, 0.24, "triangle", 0.03, 0.15], [220, 0.38, "sawtooth", 0.027, 0.31]] },
  });
  const LEVELS = [
    {
      title: "The First Filament",
      difficulty: "Easy",
      cells: [
        { row: 1, column: 0, shape: "straight", solution: 1, rotation: 0 },
        { row: 1, column: 1, shape: "straight", solution: 1, rotation: 3 },
        { row: 1, column: 2, shape: "straight", solution: 1, rotation: 2 },
      ],
      goal: { row: 1, column: 2, direction: "E" },
    },
    {
      title: "Dual Chute Challenge",
      cells: [
        { row: 1, column: 0, shape: "elbow", solution: 3, rotation: 0 },
        { row: 0, column: 0, shape: "elbow", solution: 1, rotation: 3 },
        { row: 0, column: 1, shape: "straight", solution: 1, rotation: 2 },
        { row: 0, column: 2, shape: "elbow", solution: 2, rotation: 0 },
        { row: 1, column: 2, shape: "elbow", solution: 0, rotation: 2 },
      ],
      goal: { row: 1, column: 2, direction: "E" },
    },
    {
      title: "The Critical Glow",
      cells: [
        { row: 1, column: 0, shape: "elbow", solution: 2, rotation: 1 },
        { row: 2, column: 0, shape: "elbow", solution: 0, rotation: 2 },
        { row: 2, column: 1, shape: "straight", solution: 1, rotation: 0 },
        { row: 2, column: 2, shape: "elbow", solution: 3, rotation: 1 },
        { row: 1, column: 2, shape: "straight", solution: 0, rotation: 3 },
        { row: 0, column: 2, shape: "elbow", solution: 2, rotation: 0 },
        { row: 0, column: 1, shape: "straight", solution: 1, rotation: 2 },
        { row: 0, column: 0, shape: "elbow", solution: 0, rotation: 3 },
      ],
      goal: { row: 0, column: 0, direction: "N" },
    },
  ];
  const TUTORIAL_PAGES = [
    {
      eyebrow: "01 / THERMAL SYSTEMS ORIENTATION",
      title: "WELCOME TO FILAMENT THERMOPILE",
      content: `
        <div class="tutorial-hero-layout">
          <div class="tutorial-copy">
            <p>You are a thermal engineer trapped inside a futuristic vacuum-tube laboratory.</p>
            <p>Your mission is to collect thermal energy, power laboratory equipment, balance two competing output chutes, avoid dangerous overheating, and reach the extraction portal.</p>
            <p>Every unit of energy matters. Plan carefully, because the wrong energy decision can shut down the laboratory.</p>
            <div class="tutorial-callout"><span aria-hidden="true">✦</span> MISSION STATUS <strong>EXTRACTION REQUIRED</strong></div>
          </div>
          <div class="lab-illustration" aria-label="Illustration of a futuristic thermal laboratory">
            <span class="lab-window"></span><span class="lab-pipe lab-pipe-one"></span><span class="lab-pipe lab-pipe-two"></span>
            <span class="lab-vessel"><i></i><b></b></span><span class="lab-console"><i></i><i></i><i></i></span>
            <span class="lab-door"><i></i></span><span class="lab-floor"></span>
            <span class="lab-caption">THERMAL LAB / CHAMBER 07</span>
          </div>
        </div>`,
    },
    {
      eyebrow: "02 / YOUR OBJECTIVES",
      title: "YOUR MISSION",
      content: `
        <p class="tutorial-lead">Restore the laboratory one system at a time. Your extraction route opens when the level's required systems are online.</p>
        <div class="objective-grid">
          <article><b>01</b><span>◈</span><strong>Collect energy</strong><small>Gather power from cooling embers.</small></article>
          <article><b>02</b><span>⟡</span><strong>Harvest heat</strong><small>Use tungsten-glow thermopile arrays.</small></article>
          <article><b>03</b><span>⌑</span><strong>Open auxiliary doors</strong><small>Transfer energy to door systems.</small></article>
          <article><b>04</b><span>⇄</span><strong>Balance the supply</strong><small>Share power between Chute A and B.</small></article>
          <article><b>05</b><span>◇</span><strong>Protect glass anodes</strong><small>Keep sensitive components cool.</small></article>
          <article><b>06</b><span>▤</span><strong>Activate systems</strong><small>Complete each level's equipment objectives.</small></article>
          <article class="objective-extract"><b>07</b><span>◎</span><strong>Reach extraction</strong><small>Find the portal and escape the lab.</small></article>
        </div>`,
    },
    {
      eyebrow: "03 / OPERATOR INPUT",
      title: "CONTROLS",
      content: `
        <div class="controls-layout">
          <div class="control-grid">
            <div><kbd>W</kbd><span>or</span><kbd>↑</kbd><strong>Move upward</strong></div>
            <div><kbd>S</kbd><span>or</span><kbd>↓</kbd><strong>Move downward</strong></div>
            <div><kbd>A</kbd><span>or</span><kbd>←</kbd><strong>Move left</strong></div>
            <div><kbd>D</kbd><span>or</span><kbd>→</kbd><strong>Move right</strong></div>
            <div><kbd class="wide-key">E</kbd><strong>Interact with nearby equipment</strong></div>
            <div><kbd class="wide-key">SPACE</kbd><strong>Activate thermopile / harvest energy</strong></div>
            <div><kbd>R</kbd><strong>Restart the current level</strong></div>
            <div><kbd>ESC</kbd><strong>Pause or resume the game</strong></div>
          </div>
          <div class="operator-demo" aria-label="Animated thermal engineer movement demonstration">
            <span class="demo-track"><i></i><i></i><i></i></span>
            <span class="demo-ember">✦</span><span class="demo-player"><i></i><b></b></span>
            <span class="demo-label">ENGINEER IN MOTION</span><span class="demo-arrow">↔</span>
          </div>
        </div>
        <p class="tutorial-footnote">Move around the laboratory freely. Equipment responds when you are close enough to interact.</p>`,
    },
    {
      eyebrow: "04 / POWER MANAGEMENT",
      title: "THERMAL ENERGY",
      content: `
        <div class="energy-layout">
          <div class="tutorial-copy">
            <p>Thermal energy is the power you need to operate the laboratory.</p>
            <p>You collect energy from cooling embers using the tungsten-glow thermopile.</p>
            <p>Your energy meter shows how much power you currently have.</p>
            <p>Use energy carefully. If your energy reaches zero, you may be unable to open doors or activate important equipment.</p>
          </div>
          <div class="energy-demo">
            <div class="demo-meter-heading"><span>ENGINEER ENERGY</span><strong>68 <small>/ 100 U</small></strong></div>
            <div class="demo-energy-meter"><i></i></div>
            <div class="demo-energy-labels"><span>COLLECT <b>+24</b></span><span>CONSUME <b>−08</b></span></div>
            <div class="demo-energy-transfer"><span class="demo-thermopile">ϟ</span><i></i><span class="demo-battery">▰</span></div>
            <small class="demo-energy-caption">HEAT IN → USABLE POWER</small>
          </div>
        </div>`,
    },
    {
      eyebrow: "05 / HARVESTING HEAT",
      title: "COOLING EMBERS & THERMOPILES",
      content: `
        <div class="tutorial-copy tutorial-copy-wide">
          <p>Cooling embers are the energy sources inside the laboratory.</p>
          <p>Move near an ember and activate your thermopile to collect energy.</p>
          <p>Some embers may become depleted after harvesting. Wait for them to recharge if the level supports recharge mechanics.</p>
          <p>The thermopile converts a heat difference into usable energy. Activate it near the correct thermal source to harvest energy.</p>
        </div>
        <div class="harvest-demo" aria-label="Animated energy transfer from an ember to the thermopile and player">
          <div class="harvest-node ember-node"><span>✦</span><strong>COOLING EMBER</strong></div>
          <i class="transfer-beam"></i>
          <div class="harvest-node pile-node"><span>ϟ</span><strong>TUNGSTEN ARRAY</strong></div>
          <i class="transfer-beam transfer-beam-two"></i>
          <div class="harvest-node meter-node"><span>▰</span><strong>ENERGY METER</strong></div>
        </div>`,
    },
    {
      eyebrow: "06 / ACCESS SYSTEMS",
      title: "AUXILIARY DOORS",
      content: `
        <div class="tutorial-door-layout">
          <div class="tutorial-copy">
            <p>Auxiliary doors block your path.</p>
            <p>Some doors require a specific amount of energy before they can open.</p>
            <p>Approach the door and press <kbd>E</kbd> to interact.</p>
            <p>If you have enough energy, the door will open and allow you to continue.</p>
          </div>
          <div class="door-demo" aria-label="Animated auxiliary door opening">
            <div class="door-frame"><i class="door-panel door-panel-left"></i><i class="door-panel door-panel-right"></i><span class="door-light"></span></div>
            <span class="door-arrow">→</span>
            <div class="door-frame door-open"><i class="door-panel door-panel-left"></i><i class="door-panel door-panel-right"></i><span class="door-light"></span></div>
            <div class="door-state-labels"><strong>CLOSED</strong><strong>OPEN · ACCESS GRANTED</strong></div>
          </div>
        </div>`,
    },
    {
      eyebrow: "07 / DISTRIBUTION SYSTEMS",
      title: "THE TWO OUTPUT CHUTES",
      content: `
        <div class="tutorial-copy tutorial-copy-wide">
          <p>Output Chute A and Output Chute B compete for the laboratory's energy supply.</p>
          <p>You must balance energy between both chutes. If one chute receives too much energy, the other may become underpowered.</p>
          <p>Watch both output meters and keep them within their required ranges.</p>
          <p>Some levels require both chutes to reach their target output before the exit unlocks.</p>
        </div>
        <div class="chute-demo">
          <div class="chute-meter chute-a"><span><strong>OUTPUT CHUTE A</strong><b>52%</b></span><i><em></em></i><small>STABLE SUPPLY</small></div>
          <div class="balance-hub"><span>⇄</span><small>BALANCE</small></div>
          <div class="chute-meter chute-b"><span><strong>OUTPUT CHUTE B</strong><b>48%</b></span><i><em></em></i><small>STABLE SUPPLY</small></div>
        </div>`,
    },
    {
      eyebrow: "08 / TEMPERATURE SAFETY",
      title: "OVERHEATING GLASS ANODES",
      content: `
        <div class="tutorial-copy tutorial-copy-wide">
          <p>Glass anodes are sensitive laboratory components. Too much energy can cause them to overheat.</p>
          <p>Watch the temperature indicator. If an anode becomes dangerously hot, nearby equipment may shut down temporarily.</p>
          <p>Reduce the energy flow, move away, or wait for the anode to cool. Never ignore the overheating warning.</p>
        </div>
        <div class="temperature-levels">
          <article class="temperature-safe"><span>✓</span><strong>SAFE</strong><b>30–69°C</b><small>Systems nominal</small></article>
          <article class="temperature-warning"><span>!</span><strong>WARNING</strong><b>70–99°C</b><small>Reduce energy flow</small></article>
          <article class="temperature-critical"><span>×</span><strong>CRITICAL</strong><b>100°C</b><small>Equipment may shut down</small></article>
        </div>`,
    },
    {
      eyebrow: "09 / CHAMBER ROADMAP",
      title: "YOUR THREE LEVELS",
      content: `
        <div class="level-preview-grid">
          <article class="level-preview level-preview-one"><span>SECTOR / 01</span><b>01</b><strong>THE FIRST FILAMENT</strong><p>Learn the controls, collect thermal energy, open your first auxiliary door, and reach the extraction portal.</p><i>GUIDED LAB RUN · EASY</i></article>
          <article class="level-preview level-preview-two"><span>SECTOR / 02</span><b>02</b><strong>DUAL CHUTE CHALLENGE</strong><p>Balance two competing output chutes, manage several energy sources, and solve more advanced laboratory puzzles.</p><i>MULTI-ROOM PUZZLE · MEDIUM</i></article>
          <article class="level-preview level-preview-three"><span>SECTOR / 03</span><b>03</b><strong>THE CRITICAL GLOW</strong><p>Use every skill you have learned. Manage limited energy, avoid overheating, activate the final systems, and escape the laboratory.</p><i>FINAL THERMAL GAUNTLET · HARD</i></article>
        </div>`,
    },
    {
      eyebrow: "10 / OPERATOR CLEARANCE GRANTED",
      title: "YOU ARE READY, THERMAL ENGINEER!",
      content: `
        <div class="ready-panel">
          <div class="ready-emblem" aria-hidden="true"><span>ϟ</span><i></i></div>
          <p class="ready-motto">Collect energy. Balance the supply. Control the heat. Escape the laboratory.</p>
          <div class="ready-summary">
            <span><b>MISSION</b> Activate the required systems and reach extraction.</span>
            <span><b>MOVE</b> WASD / ARROW KEYS</span>
            <span><b>INTERACT</b> E · ACTIVATE / HARVEST SPACE · PAUSE ESC · RESTART R</span>
          </div>
          <div class="ready-actions">
            <button type="button" class="tutorial-start-button" data-tutorial-action="start-level">START LEVEL 1 <span aria-hidden="true">↗</span></button>
            <button type="button" class="tutorial-review-button" data-tutorial-action="review">REVIEW TUTORIAL</button>
            <button type="button" class="tutorial-review-button" data-tutorial-action="menu">BACK TO MENU</button>
          </div>
        </div>`,
    },
  ];

  const DESIGN_WIDTH = 1100;
  const DESIGN_HEIGHT = 618;
  const PLAYER_HALF_WIDTH = 11;
  const PLAYER_HALF_HEIGHT = 12;
  const PLAYER_SPEED = 190;
  const ROOM_BOUNDS = { left: 47, right: 1053, top: 430, bottom: 592 };
  const MAP_TILE_SIZE = 10;
  const MAP_COLUMNS = Math.ceil(DESIGN_WIDTH / MAP_TILE_SIZE);
  const MAP_ROWS = Math.ceil(DESIGN_HEIGHT / MAP_TILE_SIZE);
  const MAP_TILE_TYPES = Object.freeze({
    FLOOR: "floor",
    WALL: "wall",
    DOOR: "door",
    COOLING_EMBER: "cooling-ember",
    THERMOPILE: "thermopile",
    GLASS_ANODE: "glass-anode",
    OUTPUT_CHUTE: "output-chute",
    EXIT_PORTAL: "exit-portal",
    THERMAL_CELL: "thermal-cell",
  });
  const SOLID_MAP_TILE_TYPES = new Set([
    MAP_TILE_TYPES.THERMOPILE,
    MAP_TILE_TYPES.GLASS_ANODE,
    MAP_TILE_TYPES.OUTPUT_CHUTE,
  ]);
  const DOOR_LAYOUTS = [
    [
      {
        id: "D-01",
        name: "AUXILIARY DOOR",
        x: 560,
        y: 430,
        width: 36,
        height: 150,
        energyRequirement: 8,
        continuousEnergyRate: 0,
        closeDelay: 0,
      },
    ],
    [
      {
        id: "D-01",
        name: "AUXILIARY BULKHEAD",
        x: 350,
        y: 430,
        width: 36,
        height: 150,
        energyRequirement: 10,
        continuousEnergyRate: 0,
        closeDelay: 0,
      },
      {
        id: "D-02",
        name: "CRYO AIRLOCK",
        x: 810,
        y: 430,
        width: 30,
        height: 150,
        energyRequirement: 16,
        continuousEnergyRate: 3,
        closeDelay: 3,
        requiresOutputBalance: true,
      },
    ],
    [
      {
        id: "D-01",
        name: "OUTER CONTAINMENT BULKHEAD",
        x: 285,
        y: 430,
        width: 36,
        height: 150,
        energyRequirement: 8,
        continuousEnergyRate: 0,
        closeDelay: 0,
      },
      {
        id: "D-02",
        name: "FILAMENT LOCK",
        x: 690,
        y: 430,
        width: 30,
        height: 150,
        energyRequirement: 12,
        continuousEnergyRate: 0,
        closeDelay: 0,
        requiresRouteCompletion: true,
      },
      {
        id: "D-03",
        name: "CRITICAL AIRLOCK",
        x: 870,
        y: 430,
        width: 30,
        height: 150,
        energyRequirement: 14,
        continuousEnergyRate: 2.5,
        closeDelay: 5,
        requiresOutputBalance: true,
        requiresRouteCompletion: true,
      },
    ],
  ];
  const OUTPUT_CHUTE_LAYOUTS = [
    {
      id: "A",
      name: "OUTPUT CHUTE A",
      energyRequirement: 24,
      allocation: 50,
      x: 470,
      y: 458,
      anode: {
        id: "GA-01",
        safeTemperatureLimit: 80,
        warningTemperature: 70,
        dangerLimit: 100,
        coolingRate: 8,
        flowThreshold: 4,
        heatingBaseRate: 18,
        heatingFlowMultiplier: 20,
        affectedArrayIds: [],
      },
    },
    {
      id: "B",
      name: "OUTPUT CHUTE B",
      energyRequirement: 24,
      allocation: 50,
      x: 630,
      y: 458,
      anode: {
        id: "GA-02",
        safeTemperatureLimit: 80,
        warningTemperature: 70,
        dangerLimit: 100,
        coolingRate: 8,
        flowThreshold: 4,
        heatingBaseRate: 18,
        heatingFlowMultiplier: 20,
        affectedArrayIds: ["A-02"],
      },
    },
  ];
  const OUTPUT_CHUTE_MINIMUM_ALLOCATION = 40;
  const OUTPUT_CHUTE_TOTAL_RATE = 8;
  const EXTRACTION_PORTAL = { x: 930, y: 458, radius: 34 };
  const LEVEL_TWO_HAZARD = { minX: 390, maxX: 770, y: 458, radius: 13, speed: 1.15 };
  const FIRST_LEVEL_TUTORIAL = [
    {
      title: "01 / MOVEMENT",
      instruction: "Use W A S D or the arrow keys to walk left toward the glowing tungsten thermopile A-01.",
    },
    {
      title: "02 / THERMOPILE",
      instruction: "Stand near A-01 and press SPACE to activate it. Its stored heat will flow into your energy meter.",
    },
    {
      title: "03 / RECHARGE",
      instruction: "Orange E-01 and E-02 embers are optional reserves: approach one and press SPACE. Then stand on the cyan thermal cell until your energy is at least 90.",
    },
    {
      title: "04 / AUXILIARY DOOR",
      instruction: "Walk to the single illuminated door panel and press E to spend 8 energy and open the passage.",
    },
    {
      title: "05 / EXTRACTION",
      instruction: "Walk through the open door and reach the glowing extraction portal at the far end of the lab.",
    },
  ];
  const THERMAL_CELL = { x: 390, y: 458, radius: 52 };
  const COOLING_EMBERS = [
    {
      id: "E-01",
      name: "AFTERGLOW",
      x: 110,
      y: 449,
      capacity: 32,
      energy: 32,
      collectionRate: 16,
      collectionRange: 48,
      cooldown: 0,
      rechargeRate: 0,
      color: "#ff9b50",
      cooldownRemaining: 0,
      active: false,
      depleted: false,
      recharging: false,
    },
    {
      id: "E-02",
      name: "SLOW EMBER",
      x: 1000,
      y: 449,
      capacity: 50,
      energy: 50,
      collectionRate: 10,
      collectionRange: 55,
      cooldown: 8,
      rechargeRate: 0.6,
      color: "#ff7548",
      cooldownRemaining: 0,
      active: false,
      depleted: false,
      recharging: false,
    },
    {
      id: "E-03",
      name: "CRITICAL AFTERGLOW",
      x: 900,
      y: 449,
      capacity: 42,
      energy: 42,
      collectionRate: 14,
      collectionRange: 52,
      cooldown: 10,
      rechargeRate: 0.5,
      color: "#ff603f",
      cooldownRemaining: 0,
      active: false,
      depleted: false,
      recharging: false,
    },
  ];
  const THERMOPILE_ARRAYS = [
    {
      id: "A-01",
      name: "TUNGSTEN BANK",
      x: 210,
      y: 448,
      capacity: 48,
      energy: 48,
      collectionRate: 12,
      collectionRange: 58,
      color: "#ffc46c",
      active: false,
    },
    {
      id: "A-02",
      name: "FILAMENT ARRAY",
      x: 740,
      y: 448,
      capacity: 72,
      energy: 72,
      collectionRate: 20,
      collectionRange: 78,
      color: "#ff9d58",
      active: false,
    },
    {
      id: "A-03",
      name: "FURNACE ARRAY",
      x: 940,
      y: 448,
      capacity: 100,
      energy: 100,
      collectionRate: 30,
      collectionRange: 98,
      color: "#ff704e",
      active: false,
    },
  ];
  const FIRST_LEVEL_ARRAYS = THERMOPILE_ARRAYS.slice(0, 1);
  const FIRST_LEVEL_EMBERS = COOLING_EMBERS.slice(0, 2);
  const THERMOPILE_STARTUP_COST = 12;
  const ROUTE_TRANSFER_COST = 10;
  const LEVEL_MAP_OBSTACLES = [
    { x: 22, y: 474, width: 260, height: 85 },
    { x: 414, y: 500, width: 272, height: 59 },
    { x: 818, y: 474, width: 260, height: 85 },
  ];
  const LEVEL_MAP_LAYOUTS = [
    {
      spawn: { x: 320, y: 458 },
      arrays: [{ x: 210, y: 448 }, { x: 740, y: 448 }, { x: 940, y: 448 }],
      embers: [{ x: 110, y: 449 }, { x: 760, y: 449 }, { x: 1000, y: 449 }],
      thermalCell: { x: 390, y: 458 },
      portal: { x: 930, y: 458 },
      obstacles: [],
    },
    {
      spawn: { x: 90, y: 458 },
      arrays: [{ x: 300, y: 480 }, { x: 440, y: 448 }, { x: 760, y: 448 }],
      embers: [{ x: 175, y: 449 }, { x: 700, y: 530 }, { x: 900, y: 449 }],
      thermalCell: { x: 545, y: 480 },
      portal: { x: 1000, y: 458 },
      obstacles: LEVEL_MAP_OBSTACLES,
    },
    {
      spawn: { x: 90, y: 458 },
      arrays: [{ x: 375, y: 448 }, { x: 545, y: 448 }, { x: 740, y: 448 }],
      embers: [{ x: 220, y: 449 }, { x: 350, y: 449 }, { x: 900, y: 449 }],
      thermalCell: { x: 420, y: 458 },
      portal: { x: 1000, y: 458 },
      obstacles: LEVEL_MAP_OBSTACLES,
    },
  ];
  const heldKeys = new Set();

  function announce(message) {
    appStatus.textContent = message;
  }

  function applyLevelPlacements(levelNumber) {
    const layout = LEVEL_MAP_LAYOUTS[levelNumber - 1];
    COOLING_EMBERS.forEach((ember, index) => {
      ember.x = layout.embers[index].x;
      ember.y = layout.embers[index].y;
    });
    THERMOPILE_ARRAYS.forEach((array, index) => {
      array.x = layout.arrays[index].x;
      array.y = layout.arrays[index].y;
    });
    THERMAL_CELL.x = layout.thermalCell.x;
    THERMAL_CELL.y = layout.thermalCell.y;
    EXTRACTION_PORTAL.x = layout.portal.x;
    EXTRACTION_PORTAL.y = layout.portal.y;
  }

  function getMapTileCoordinates(x, y) {
    return {
      column: Math.floor(x / MAP_TILE_SIZE),
      row: Math.floor(y / MAP_TILE_SIZE),
    };
  }

  function getMapTile(map, column, row) {
    if (column < 0 || column >= map.columns || row < 0 || row >= map.rows) return null;
    return map.tiles[row * map.columns + column];
  }

  function setMapTileType(map, column, row, type, id = null) {
    const tile = getMapTile(map, column, row);
    if (!tile) return;
    tile.type = type;
    tile.id = id;
  }

  function stampMapRect(map, rect, type, { overwrite = false } = {}) {
    const firstColumn = Math.floor(rect.x / MAP_TILE_SIZE);
    const lastColumn = Math.ceil((rect.x + rect.width) / MAP_TILE_SIZE) - 1;
    const firstRow = Math.floor(rect.y / MAP_TILE_SIZE);
    const lastRow = Math.ceil((rect.y + rect.height) / MAP_TILE_SIZE) - 1;

    for (let row = firstRow; row <= lastRow; row += 1) {
      for (let column = firstColumn; column <= lastColumn; column += 1) {
        const tile = getMapTile(map, column, row);
        if (!tile) continue;
        if (!overwrite && tile.type !== MAP_TILE_TYPES.FLOOR) {
          throw new Error(`Sector ${state.currentLevel} map overlap at tile ${column},${row}.`);
        }
        setMapTileType(map, column, row, type);
      }
    }
  }

  function stampMapFixture(map, type, id, x, y) {
    const { column, row } = getMapTileCoordinates(x, y);
    const tile = getMapTile(map, column, row);
    if (!tile || tile.type !== MAP_TILE_TYPES.FLOOR) {
      throw new Error(`Sector ${state.currentLevel} fixture ${id} is outside free floor at ${x},${y}.`);
    }
    setMapTileType(map, column, row, type, id);
  }

  function isMapTileWalkable(tile, doorsOpen = false) {
    if (!tile || tile.type === MAP_TILE_TYPES.WALL || SOLID_MAP_TILE_TYPES.has(tile.type)) return false;
    if (tile.type !== MAP_TILE_TYPES.DOOR) return true;
    return doorsOpen || state.doors.some((door) => door.id === tile.id && door.state === "open");
  }

  function isMapPositionWalkable(map, x, y, doorsOpen = false) {
    if (x - PLAYER_HALF_WIDTH < ROOM_BOUNDS.left
      || x + PLAYER_HALF_WIDTH > ROOM_BOUNDS.right
      || y - PLAYER_HALF_HEIGHT < ROOM_BOUNDS.top
      || y + PLAYER_HALF_HEIGHT > ROOM_BOUNDS.bottom) {
      return false;
    }

    const firstColumn = Math.floor((x - PLAYER_HALF_WIDTH) / MAP_TILE_SIZE);
    const lastColumn = Math.ceil((x + PLAYER_HALF_WIDTH) / MAP_TILE_SIZE) - 1;
    const firstRow = Math.floor((y - PLAYER_HALF_HEIGHT) / MAP_TILE_SIZE);
    const lastRow = Math.ceil((y + PLAYER_HALF_HEIGHT) / MAP_TILE_SIZE) - 1;
    for (let row = firstRow; row <= lastRow; row += 1) {
      for (let column = firstColumn; column <= lastColumn; column += 1) {
        if (!isMapTileWalkable(getMapTile(map, column, row), doorsOpen)) return false;
      }
    }
    return true;
  }

  function hasTilePath(map, start, destination) {
    const startPoint = { x: start.x, y: start.y };
    const destinationPoint = { x: destination.x, y: destination.y };
    const spawnWalkable = isMapPositionWalkable(map, startPoint.x, startPoint.y, true);
    const exitWalkable = isMapPositionWalkable(map, destinationPoint.x, destinationPoint.y, true);
    if (!spawnWalkable || !exitWalkable) {
      map.lastPathFailure = !spawnWalkable ? "spawn is blocked" : "extraction is blocked";
      return false;
    }
    const queue = [startPoint];
    const visited = new Set([`${startPoint.x},${startPoint.y}`]);
    const directions = [
      [MAP_TILE_SIZE / 2, 0],
      [-MAP_TILE_SIZE / 2, 0],
      [0, MAP_TILE_SIZE / 2],
      [0, -MAP_TILE_SIZE / 2],
    ];

    for (let index = 0; index < queue.length; index += 1) {
      const current = queue[index];
      if (current.x === destinationPoint.x && current.y === destinationPoint.y) return true;

      directions.forEach(([xStep, yStep]) => {
        const x = current.x + xStep;
        const y = current.y + yStep;
        const key = `${x},${y}`;
        if (visited.has(key) || !isMapPositionWalkable(map, x, y, true)) return;
        visited.add(key);
        queue.push({ x, y });
      });
    }
    map.lastPathSearchSize = visited.size;
    map.lastPathFailure = `${visited.size} positions checked`;
    return false;
  }

  function buildLevelMap() {
    const map = {
      columns: MAP_COLUMNS,
      rows: MAP_ROWS,
      tileSize: MAP_TILE_SIZE,
      tiles: Array.from({ length: MAP_COLUMNS * MAP_ROWS }, () => ({
        type: MAP_TILE_TYPES.WALL,
        id: null,
      })),
    };

    for (let row = 0; row < map.rows; row += 1) {
      for (let column = 0; column < map.columns; column += 1) {
        const centerX = (column + 0.5) * MAP_TILE_SIZE;
        const centerY = (row + 0.5) * MAP_TILE_SIZE;
        if (centerX > ROOM_BOUNDS.left && centerX < ROOM_BOUNDS.right
          && centerY >= ROOM_BOUNDS.top && centerY < ROOM_BOUNDS.bottom) {
          setMapTileType(map, column, row, MAP_TILE_TYPES.FLOOR);
        }
      }
    }

    if (state.currentLevel > 1) {
      LEVEL_MAP_LAYOUTS[state.currentLevel - 1].obstacles.forEach((obstacle) => {
        stampMapRect(map, obstacle, MAP_TILE_TYPES.WALL, { overwrite: true });
      });
    }

    state.doors.forEach((door) => {
      stampMapRect(map, door, MAP_TILE_TYPES.DOOR, { overwrite: true });
      const firstColumn = Math.floor(door.x / MAP_TILE_SIZE);
      const lastColumn = Math.ceil((door.x + door.width) / MAP_TILE_SIZE) - 1;
      const firstRow = Math.floor(door.y / MAP_TILE_SIZE);
      const lastRow = Math.ceil((door.y + door.height) / MAP_TILE_SIZE) - 1;
      for (let row = firstRow; row <= lastRow; row += 1) {
        for (let column = firstColumn; column <= lastColumn; column += 1) {
          const tile = getMapTile(map, column, row);
          if (tile) tile.id = door.id;
        }
      }
    });

    getAvailableThermopileArrays().forEach((array) => {
      stampMapFixture(map, MAP_TILE_TYPES.THERMOPILE, array.id, array.x, array.y);
    });
    getAvailableCoolingEmbers().forEach((ember) => {
      stampMapFixture(map, MAP_TILE_TYPES.COOLING_EMBER, ember.id, ember.x, ember.y);
    });
    if (state.currentLevel > 1) {
      state.outputChutes.forEach((chute) => {
        stampMapFixture(map, MAP_TILE_TYPES.OUTPUT_CHUTE, `OUTPUT-${chute.id}`, chute.x, chute.y);
        stampMapFixture(map, MAP_TILE_TYPES.GLASS_ANODE, chute.anode.id, chute.x, 430);
      });
    }
    stampMapFixture(map, MAP_TILE_TYPES.THERMAL_CELL, "THERMAL-CELL", THERMAL_CELL.x, THERMAL_CELL.y);
    stampMapFixture(map, MAP_TILE_TYPES.EXIT_PORTAL, "EXIT-PORTAL", EXTRACTION_PORTAL.x, EXTRACTION_PORTAL.y);

    const spawn = LEVEL_MAP_LAYOUTS[state.currentLevel - 1].spawn;
    if (!hasTilePath(map, spawn, EXTRACTION_PORTAL)) {
      throw new Error(`Sector ${state.currentLevel} map has no walkable route from spawn to extraction (${map.lastPathFailure}).`);
    }
    return map;
  }

  function createLevelDoors(levelNumber) {
    return DOOR_LAYOUTS[levelNumber - 1].map((layout) => ({
      ...layout,
      state: "closed",
      animationProgress: 0,
      closeTimer: 0,
      openingPulse: 0,
    }));
  }

  function getAvailableThermopileArrays() {
    return state.currentLevel === 1 ? FIRST_LEVEL_ARRAYS : THERMOPILE_ARRAYS;
  }

  function getAvailableCoolingEmbers() {
    return state.currentLevel === 1 ? FIRST_LEVEL_EMBERS : COOLING_EMBERS;
  }

  function setFirstLevelTutorialStage(stage) {
    state.firstLevelTutorialStage = stage;
    const tutorial = FIRST_LEVEL_TUTORIAL[stage];
    if (!tutorial) return;
    document.querySelector("#tutorial-step").textContent = tutorial.title;
    document.querySelector("#tutorial-instruction").textContent = tutorial.instruction;
    document.querySelector("#tutorial-progress").textContent = `${stage + 1} / ${FIRST_LEVEL_TUTORIAL.length}`;
    operatorStatus.textContent = tutorial.title;
    playTone(540 + stage * 35, 0.1);
  }

  function updateFirstLevelTutorial() {
    if (!isGameActive() || state.paused || state.completed || state.currentLevel !== 1) return;

    const array = THERMOPILE_ARRAYS[0];
    const door = state.doors[0];
    const distanceToArray = Math.hypot(state.player.x - array.x, state.player.y - array.y);
    const distanceToThermalCell = Math.hypot(
      state.player.x - THERMAL_CELL.x,
      state.player.y - THERMAL_CELL.y,
    );
    const distanceToPortal = Math.hypot(
      state.player.x - EXTRACTION_PORTAL.x,
      state.player.y - EXTRACTION_PORTAL.y,
    );

    if (state.firstLevelTutorialStage === 0 && distanceToArray <= array.collectionRange) {
      setFirstLevelTutorialStage(1);
    } else if (state.firstLevelTutorialStage === 1
      && (state.chargingArrayId === array.id || array.active && array.energy < array.capacity)) {
      setFirstLevelTutorialStage(2);
    } else if (state.firstLevelTutorialStage === 2
      && distanceToThermalCell <= THERMAL_CELL.radius && state.player.energy >= 90) {
      setFirstLevelTutorialStage(3);
    } else if (state.firstLevelTutorialStage === 3
      && door && (door.state === "opening" || door.state === "open")) {
      setFirstLevelTutorialStage(4);
    } else if (state.firstLevelTutorialStage === 4
      && door?.state === "open" && distanceToPortal <= EXTRACTION_PORTAL.radius) {
      completeLevel();
    }
  }

  function createOutputChutes() {
    return OUTPUT_CHUTE_LAYOUTS.map((layout) => ({
      ...layout,
      ...(state.currentLevel >= 2
        ? {
          x: state.currentLevel === 2
            ? layout.id === "A" ? 525 : 680
            : layout.id === "A" ? 500 : 620,
          y: 458,
        }
        : {}),
      anode: {
        ...layout.anode,
        temperature: 30,
        overheated: false,
      },
      energy: 0,
      active: false,
      activationPulse: 0,
    }));
  }

  function isArrayDisabledByAnode(arrayId) {
    return state.outputChutes.some((chute) => (
      chute.anode.overheated && chute.anode.affectedArrayIds.includes(arrayId)
    ));
  }

  function hasBalancedOutputSupply() {
    return state.outputChutes.every((chute) => (
      chute.active
      && chute.energy >= chute.energyRequirement
      && chute.allocation >= OUTPUT_CHUTE_MINIMUM_ALLOCATION
    ));
  }

  function getOutputLockReason() {
    const overheated = state.outputChutes.filter((chute) => chute.anode.overheated);
    if (overheated.length) {
      return `${overheated.map((chute) => `ANODE ${chute.anode.id}`).join(" + ")} OVERHEATED — WAIT BELOW SAFE LIMIT`;
    }

    const underpowered = state.outputChutes.filter(
      (chute) => chute.allocation < OUTPUT_CHUTE_MINIMUM_ALLOCATION,
    );
    if (underpowered.length) {
      return `${underpowered.map((chute) => `CHUTE ${chute.id}`).join(" + ")} UNDERPOWERED — MINIMUM 40% SUPPLY`;
    }

    const inactive = state.outputChutes.filter((chute) => !chute.active);
    if (inactive.length) {
      return `${inactive.map((chute) => `CHUTE ${chute.id}`).join(" + ")} OFFLINE — ACTIVATE BOTH OUTPUTS`;
    }

    const uncharged = state.outputChutes.filter((chute) => chute.energy < chute.energyRequirement);
    if (uncharged.length) {
      return `${uncharged.map((chute) => `CHUTE ${chute.id}`).join(" + ")} NEED ${uncharged.map(
        (chute) => `${Math.ceil(chute.energyRequirement - chute.energy)} MORE ENERGY`,
      ).join(" / ")}`;
    }

    return "";
  }

  function getDoorPrompt(door) {
    if (door.state !== "closed") return `${door.id} ${door.state.toUpperCase()} — PRESS E`;
    if (door.requiresRouteCompletion && !state.levelThreeRouteComplete) {
      return `${door.id} SEALED — STABILIZE THE CONDUIT ROUTE FIRST · PRESS E`;
    }
    if (door.requiresOutputBalance && !hasBalancedOutputSupply()) {
      return `${door.id} SEALED — ${getOutputLockReason()} · PRESS E`;
    }
    return `${door.id} SEALED — ${door.energyRequirement} ENERGY REQUIRED · PRESS E`;
  }

  function updateOutputHud() {
    const underpowered = state.outputChutes.find(
      (chute) => chute.allocation < OUTPUT_CHUTE_MINIMUM_ALLOCATION,
    );
    outputBalanceStatus.textContent = underpowered
      ? `CHUTE ${underpowered.id} UNDERPOWERED`
      : "SUPPLY BALANCED · 40% MIN EACH";
    outputBalanceStatus.classList.toggle("output-warning", Boolean(underpowered));
    const balanceFill = document.querySelector("#balance-meter-fill");
    const balanceValue = document.querySelector("#balance-meter-value");
    if (balanceFill && balanceValue) {
      const allocationA = state.outputChutes.find((chute) => chute.id === "A")?.allocation ?? 50;
      balanceFill.style.width = `${allocationA}%`;
      balanceValue.textContent = `A ${allocationA}%  /  B ${100 - allocationA}%`;
      balanceFill.classList.toggle("balance-outside-target", allocationA < 40 || allocationA > 60);
    }

    state.outputChutes.forEach((chute) => {
      const card = outputChuteCards.find((element) => element.dataset.outputChute === chute.id);
      if (!card) throw new Error(`Missing output chute HUD for chute ${chute.id}.`);
      const meter = card.querySelector("[data-output-meter]");
      const fill = card.querySelector("[data-output-fill]");
      const energyValue = card.querySelector("[data-output-energy]");
      const allocationValue = card.querySelector("[data-output-allocation]");
      const stateLabel = card.querySelector("[data-output-state]");
      const toggleButton = card.querySelector("[data-output-toggle]");
      const anode = chute.anode;
      const anodeMeter = card.querySelector("[data-anode-meter]");
      const anodeFill = card.querySelector("[data-anode-fill]");
      const anodeTemperature = card.querySelector("[data-anode-temperature]");
      const anodeStatus = card.querySelector("[data-anode-status]");
      const isUnderpowered = chute.allocation < OUTPUT_CHUTE_MINIMUM_ALLOCATION;
      const isFull = chute.energy >= chute.energyRequirement;
      const status = anode.overheated
        ? "ANODE OVERHEAT · DISABLED"
        : isUnderpowered
        ? "UNDERPOWERED"
        : isFull
          ? chute.active ? "ACTIVE · CHARGED" : "CHARGED · STANDBY"
          : chute.active
            ? state.player.energy > 0 ? "ACTIVE · SUPPLYING" : "ACTIVE · NO FEED"
            : "STANDBY";

      meter.setAttribute("aria-valuenow", String(Math.floor(chute.energy)));
      fill.style.width = `${(chute.energy / chute.energyRequirement) * 100}%`;
      anodeMeter.setAttribute("aria-valuenow", String(Math.floor(anode.temperature)));
      anodeFill.style.width = `${(anode.temperature / anode.dangerLimit) * 100}%`;
      anodeTemperature.textContent = `${Math.floor(anode.temperature)}°C`;
      anodeStatus.textContent = anode.overheated
        ? `OVERHEATED · ${[`CHUTE ${chute.id}`, ...anode.affectedArrayIds.map((id) => `ARRAY ${id}`)].join(" + ")} OFFLINE`
        : anode.temperature >= anode.safeTemperatureLimit
          ? "HOT · REDUCE ENERGY FLOW"
          : anode.temperature >= anode.warningTemperature
            ? "WARNING · REDUCE ENERGY FLOW"
            : chute.active && !isUnderpowered && !isFull
              ? "GLASS STABLE · FLOW ACTIVE"
              : "GLASS STABLE";
      energyValue.textContent = `${Math.floor(chute.energy)} / ${chute.energyRequirement}`;
      allocationValue.textContent = `${chute.allocation}%`;
      stateLabel.textContent = status;
      card.classList.toggle("output-underpowered", isUnderpowered);
      card.classList.toggle("output-active", chute.active && !isUnderpowered && !anode.overheated);
      card.classList.toggle("anode-warning", !anode.overheated && anode.temperature >= anode.warningTemperature);
      card.classList.toggle("anode-critical", anode.overheated);
      toggleButton.disabled = anode.overheated;
      toggleButton.textContent = anode.overheated ? "COOLING" : chute.active ? "DEACTIVATE" : "ACTIVATE";
      toggleButton.setAttribute("aria-pressed", String(chute.active));
    });
  }

  function adjustOutputAllocation(chuteId, delta) {
    const chute = state.outputChutes.find((output) => output.id === chuteId);
    if (!chute || !Number.isInteger(delta) || Math.abs(delta) !== 10) {
      throw new RangeError("Output allocation changes must adjust a chute by 10 percent.");
    }
    const otherChute = state.outputChutes.find((output) => output.id !== chuteId);
    const nextAllocation = chute.allocation + delta;
    if (nextAllocation < 0 || nextAllocation > 100) return;

    chute.allocation = nextAllocation;
    otherChute.allocation = 100 - nextAllocation;
    updateOutputHud();
    const underpowered = state.outputChutes.find(
      (output) => output.allocation < OUTPUT_CHUTE_MINIMUM_ALLOCATION,
    );
    operatorStatus.textContent = underpowered
      ? `CHUTE ${underpowered.id} UNDERPOWERED AT ${underpowered.allocation}% — REBALANCE TO AT LEAST 40%`
      : `OUTPUT SPLIT SET — CHUTE A ${state.outputChutes[0].allocation}% / CHUTE B ${state.outputChutes[1].allocation}%`;
    updateMissionHud();
  }

  function toggleOutputChute(chuteId) {
    const chute = state.outputChutes.find((output) => output.id === chuteId);
    if (!chute) throw new Error(`Unknown output chute: ${chuteId}`);
    if (chute.anode.overheated) {
      operatorStatus.textContent = `ANODE ${chute.anode.id} OVERHEATED — WAIT BELOW ${chute.anode.safeTemperatureLimit}°C`;
      return;
    }
    chute.active = !chute.active;
    chute.activationPulse = 1;
    updateOutputHud();
    operatorStatus.textContent = chute.active
      ? `OUTPUT CHUTE ${chute.id} ACTIVE — ${chute.allocation}% ALLOCATION`
      : `OUTPUT CHUTE ${chute.id} STANDBY`;
    playSound("chute");
  }

  function updateOutputChutes(deltaTime) {
    if (!isGameActive() || state.paused || state.currentLevel === 1) return;

    let transferredTotal = 0;
    let anodeStateChanged = false;
    state.outputChutes.forEach((chute) => {
      const anode = chute.anode;
      const previousTemperature = anode.temperature;
      let transferred = 0;

      if (!anode.overheated && chute.active
        && chute.allocation >= OUTPUT_CHUTE_MINIMUM_ALLOCATION
        && state.player.energy > 0 && chute.energy < chute.energyRequirement) {
        const previousEnergy = chute.energy;
        transferred = Math.min(
          state.player.energy,
          chute.energyRequirement - chute.energy,
          OUTPUT_CHUTE_TOTAL_RATE * (chute.allocation / 100) * deltaTime,
        );
        if (transferred > 0) {
          chute.energy = Math.min(chute.energyRequirement, chute.energy + transferred);
          state.player.energy = Math.max(0, state.player.energy - transferred);
          transferredTotal += transferred;
          if (previousEnergy < chute.energyRequirement && chute.energy >= chute.energyRequirement) {
            chute.activationPulse = 1;
          }
        }
      }

      const flowRate = deltaTime > 0 ? transferred / deltaTime : 0;
      const heatRate = flowRate > anode.flowThreshold
        ? anode.heatingBaseRate + (flowRate - anode.flowThreshold) * anode.heatingFlowMultiplier
        : 0;
      anode.temperature = Math.max(
        30,
        anode.temperature + (heatRate - anode.coolingRate) * deltaTime,
      );

      if (!anode.overheated && previousTemperature < anode.warningTemperature
        && anode.temperature >= anode.warningTemperature) {
        operatorStatus.textContent = `WARNING — ANODE ${anode.id} AT ${Math.floor(anode.temperature)}°C · REDUCE OUTPUT FLOW`;
        playSound("warning");
      }

      if (!anode.overheated && anode.temperature >= anode.dangerLimit) {
        anode.temperature = anode.dangerLimit;
        anode.overheated = true;
        chute.active = false;
        anodeStateChanged = true;
        anode.affectedArrayIds.forEach((arrayId) => {
          const array = THERMOPILE_ARRAYS.find((source) => source.id === arrayId);
          if (array) array.active = false;
          if (state.activeArrayId === arrayId) {
            state.activeArrayId = null;
            state.chargingArrayId = null;
          }
        });
        const disabledEquipment = anode.affectedArrayIds.length
          ? ` AND ARRAY ${anode.affectedArrayIds.join(" / ")}`
          : "";
        operatorStatus.textContent = `CRITICAL — ANODE ${anode.id} OVERHEATED · CHUTE ${chute.id}${disabledEquipment} OFFLINE`;
        playSound("overheat");
      } else if (anode.overheated && anode.temperature <= anode.safeTemperatureLimit) {
        anode.overheated = false;
        anodeStateChanged = true;
        operatorStatus.textContent = `ANODE ${anode.id} COOLED — OUTPUT CHUTE ${chute.id} READY TO REACTIVATE`;
        playSound("warning");
      }
    });

    if (transferredTotal > 0) {
      state.outputEffectTimer += deltaTime;
      if (state.outputEffectTimer >= 0.3) {
        state.outputEffectTimer %= 0.3;
        state.outputChutes.forEach((chute) => {
          if (!chute.active || chute.allocation < OUTPUT_CHUTE_MINIMUM_ALLOCATION
            || chute.energy <= 0) return;
          addEnergyEffect("transfer", transferredTotal * (chute.allocation / 100), chute.x, chute.y);
        });
      }
      updateEnergyHud();
    }

    state.anodeHudTimer += deltaTime;
    if (anodeStateChanged || state.anodeHudTimer >= 0.12) {
      state.anodeHudTimer = 0;
      updateOutputHud();
    }
  }

  function findNearbyDoor() {
    const player = state.player;
    return state.doors
      .map((door) => {
        const nearestX = Math.max(door.x, Math.min(player.x, door.x + door.width));
        const nearestY = Math.max(door.y, Math.min(player.y, door.y + door.height));
        return { door, distance: Math.hypot(player.x - nearestX, player.y - nearestY) };
      })
      .filter(({ distance }) => distance <= 64)
      .sort((first, second) => first.distance - second.distance)[0]?.door ?? null;
  }

  function isPlayerInsideDoor(door) {
    const player = state.player;
    return player.x + PLAYER_HALF_WIDTH > door.x
      && player.x - PLAYER_HALF_WIDTH < door.x + door.width
      && player.y + PLAYER_HALF_HEIGHT > door.y
      && player.y - PLAYER_HALF_HEIGHT < door.y + door.height;
  }

  function updateDoors(deltaTime) {
    if (!isGameActive() || state.paused) return;

    const previousNearbyDoorId = state.nearbyDoorId;
    const nearbyDoor = findNearbyDoor();
    state.nearbyDoorId = nearbyDoor?.id ?? null;
    let energyChanged = false;
    let stateChanged = false;

    state.doors.forEach((door) => {
      if (door.state === "opening") {
        door.animationProgress = Math.min(1, door.animationProgress + deltaTime / 0.65);
        if (door.animationProgress >= 1) {
          door.state = "open";
          door.openingPulse = 1;
          stateChanged = true;
          if (state.nearbyDoorId === door.id) {
            operatorStatus.textContent = `${door.id} OPEN — ${door.name}`;
          }

        }
      } else if (door.state === "closing") {
        if (isPlayerInsideDoor(door)) {
          door.animationProgress = 1;
          door.state = "open";
        } else {
          door.animationProgress = Math.max(0, door.animationProgress - deltaTime / 0.65);
          if (door.animationProgress <= 0) {
            door.state = "closed";
            door.closeTimer = 0;
            stateChanged = true;
            if (state.nearbyDoorId === door.id) {
              operatorStatus.textContent = getDoorPrompt(door);
            }
          }
        }
      } else if (door.state === "open" && door.continuousEnergyRate > 0) {
        const supplyConnected = Math.hypot(
          state.player.x - (door.x + door.width / 2),
          state.player.y - (door.y + door.height / 2),
        ) <= 76 && state.player.energy > 0;

        if (supplyConnected) {
          const consumed = Math.min(state.player.energy, door.continuousEnergyRate * deltaTime);
          if (consumed > 0) {
            state.player.energy = Math.max(0, state.player.energy - consumed);
            energyChanged = true;
            door.closeTimer = 0;
            if (state.nearbyDoorId === door.id) {
              state.energyEffectTimer += deltaTime;
              if (state.energyEffectTimer >= 0.35) {
                state.energyEffectTimer %= 0.35;
                addEnergyEffect("consume", door.continuousEnergyRate * 0.35, door.x + door.width / 2, door.y + door.height / 2);
              }
            }
          }
        } else {
          door.closeTimer += deltaTime;
          if (door.closeTimer >= door.closeDelay) {
            if (isPlayerInsideDoor(door)) {
              door.closeTimer = door.closeDelay;
            } else {
              door.state = "closing";
              stateChanged = true;
              if (state.nearbyDoorId === door.id) {
                operatorStatus.textContent = `${door.id} SUPPLY LOST — CLOSING`;
              }
            }
          }
        }
      }
    });

    if (nearbyDoor && nearbyDoor.id !== previousNearbyDoorId) {
      operatorStatus.textContent = nearbyDoor.state === "closed"
        ? getDoorPrompt(nearbyDoor)
        : nearbyDoor.continuousEnergyRate > 0 && nearbyDoor.state === "open"
          ? `${nearbyDoor.id} OPEN — SUPPLY ${nearbyDoor.continuousEnergyRate}/SEC · PRESS E`
          : `${nearbyDoor.id} ${nearbyDoor.state.toUpperCase()} — PRESS E`;
    }

    if (energyChanged || stateChanged || state.nearbyDoorId !== previousNearbyDoorId) {
      updateEnergyHud();
    }
  }

  function getLevelThreeDoorLockReason(door) {
    if (door.requiresRouteCompletion && !state.levelThreeRouteComplete) {
      return "CONDUIT ROUTE UNSTABLE — TRANSFER 10 ENERGY AT THE ROUTE CONSOLE";
    }
    if (door.requiresOutputBalance && !hasBalancedOutputSupply()) {
      return getOutputLockReason();
    }
    return "";
  }

  function getLevelTwoHazardPosition() {
    const progress = (Math.sin(state.elapsed * LEVEL_TWO_HAZARD.speed) + 1) / 2;
    return {
      x: LEVEL_TWO_HAZARD.minX + progress * (LEVEL_TWO_HAZARD.maxX - LEVEL_TWO_HAZARD.minX),
      y: LEVEL_TWO_HAZARD.y,
    };
  }

  function updateLevelTwoObjectives() {
    const objectives = document.querySelector("#level-two-objectives");
    if (!objectives) return;
    objectives.hidden = state.currentLevel !== 2;
    if (state.currentLevel !== 2) return;

    const firstDoorOpen = state.doors[0]?.state === "open";
    const outputsReady = hasBalancedOutputSupply();
    const exitDoorOpen = state.doors[1]?.state === "open";
    const atPortal = Math.hypot(
      state.player.x - EXTRACTION_PORTAL.x,
      state.player.y - EXTRACTION_PORTAL.y,
    ) <= EXTRACTION_PORTAL.radius;
    const complete = state.completed;
    const steps = [
      firstDoorOpen,
      outputsReady,
      exitDoorOpen,
      complete || (exitDoorOpen && atPortal),
    ];
    const messages = [
      "Open D-01 to enter the distribution lab",
      "Harvest energy, activate both outputs, keep each at 40–60%, and charge to 24 units",
      "Open D-02 after both outputs are charged",
      "Cross D-02, return to the upper lane, and reach extraction",
    ];

    objectives.querySelectorAll("[data-level-objective]").forEach((item, index) => {
      const done = steps[index];
      item.classList.toggle("objective-complete", done);
      item.querySelector("[data-objective-state]").textContent = done ? "COMPLETE" : "PENDING";
      item.querySelector("[data-objective-copy]").textContent = messages[index];
    });

    const status = objectives.querySelector("#level-two-objective-status");
    status.textContent = complete
      ? "EXTRACTION COMPLETE · SECTOR 03 UNLOCKED"
      : !firstDoorOpen
        ? "PHASE 1 · ENTER THE DISTRIBUTION LAB"
        : !outputsReady
          ? "PHASE 2 · BALANCE SUPPLY AND CHARGE BOTH CHUTES"
          : !exitDoorOpen
            ? "PHASE 3 · OUTPUTS STABLE · OPEN D-02"
            : "PHASE 4 · EXIT AIRLOCK · REACH EXTRACTION";
  }

  function updateLevelTwoMission() {
    if (state.currentLevel !== 2 || state.completed || !isGameActive() || state.paused) return;
    const atPortal = Math.hypot(
      state.player.x - EXTRACTION_PORTAL.x,
      state.player.y - EXTRACTION_PORTAL.y,
    ) <= EXTRACTION_PORTAL.radius;
    if (atPortal && state.doors[1]?.state === "open" && hasBalancedOutputSupply()) {
      completeLevel();
    }
    state.levelTwoObjectiveTimer += 1;
    if (state.levelTwoObjectiveTimer >= 6) {
      state.levelTwoObjectiveTimer = 0;
      updateLevelTwoObjectives();
    }
  }

  function updateLevelThreeObjectives() {
    const objectives = document.querySelector("#level-three-objectives");
    if (!objectives) return;
    objectives.hidden = state.currentLevel !== 3;
    if (state.currentLevel !== 3) return;

    const outerOpen = state.doors[0]?.state === "open";
    const outputsReady = hasBalancedOutputSupply();
    const secondOpen = state.doors[1]?.state === "open";
    const finalOpen = state.doors[2]?.state === "open";
    const atPortal = Math.hypot(
      state.player.x - EXTRACTION_PORTAL.x,
      state.player.y - EXTRACTION_PORTAL.y,
    ) <= EXTRACTION_PORTAL.radius;
    const complete = state.completed;
    const steps = [
      outerOpen,
      state.levelThreeRouteComplete,
      outputsReady,
      secondOpen && finalOpen,
      complete || (finalOpen && atPortal),
    ];
    const messages = [
      "Open D-01 and enter containment",
      "Route and transfer 10 energy to stabilize the core",
      "Balance and charge both outputs without overheating",
      "Open D-02 and D-03 using the stabilized systems",
      "Cross the critical airlock and reach extraction",
    ];

    objectives.querySelectorAll("[data-final-objective]").forEach((item, index) => {
      const done = steps[index];
      item.classList.toggle("objective-complete", done);
      item.querySelector("[data-final-state]").textContent = done ? "COMPLETE" : "PENDING";
      item.querySelector("[data-final-copy]").textContent = messages[index];
    });

    const status = objectives.querySelector("#level-three-objective-status");
    status.textContent = complete
      ? "CRITICAL GLOW STABILIZED · FINAL SECTOR COMPLETE"
      : !outerOpen
        ? "PHASE 1 · ENTER CONTAINMENT"
        : !state.levelThreeRouteComplete
          ? "PHASE 2 · SOLVE THE EIGHT-FILAMENT ROUTE"
          : !outputsReady
            ? "PHASE 3 · BALANCE SUPPLY · WATCH GLASS TEMPERATURE"
            : !secondOpen
              ? "PHASE 4 · OUTPUTS STABLE · OPEN D-02 THEN D-03"
              : !finalOpen
                ? "PHASE 4 · USE THE FINAL AIRLOCK PANEL"
                : "PHASE 5 · CROSS THE AIRLOCK · REACH EXTRACTION";
  }

  function updateLevelThreeMission() {
    if (state.currentLevel !== 3 || state.completed || !isGameActive() || state.paused) return;
    const atPortal = Math.hypot(
      state.player.x - EXTRACTION_PORTAL.x,
      state.player.y - EXTRACTION_PORTAL.y,
    ) <= EXTRACTION_PORTAL.radius;
    if (atPortal && state.doors[2]?.state === "open"
      && state.levelThreeRouteComplete && hasBalancedOutputSupply()) {
      completeLevel();
    }

    state.levelThreeObjectiveTimer += 1;
    if (state.levelThreeObjectiveTimer >= 6) {
      state.levelThreeObjectiveTimer = 0;
      updateLevelThreeObjectives();
    }
  }

  function replenishLevelThreeSources() {
    THERMOPILE_ARRAYS.forEach((array) => {
      array.energy = array.capacity;
    });
    COOLING_EMBERS.forEach((ember) => {
      ember.energy = ember.capacity;
      ember.cooldownRemaining = 0;
      ember.depleted = false;
      ember.recharging = false;
    });
  }

  function updateEnergyHud() {
    const player = state.player;
    const percentage = (player.energy / player.maxEnergy) * 100;
    const outputConsumptionRate = state.outputChutes.reduce((total, chute) => (
      chute.active && chute.allocation >= OUTPUT_CHUTE_MINIMUM_ALLOCATION
        && chute.energy < chute.energyRequirement && player.energy > 0
        ? total + OUTPUT_CHUTE_TOTAL_RATE * (chute.allocation / 100)
        : total
    ), 0);
    const activeArray = getAvailableThermopileArrays().find((array) => array.id === state.activeArrayId);
    const nearbyArray = getAvailableThermopileArrays().find((array) => array.id === state.nearbyArrayId);
    const activeEmber = getAvailableCoolingEmbers().find((ember) => ember.id === state.activeEmberId);
    const nearbyEmber = getAvailableCoolingEmbers().find((ember) => ember.id === state.nearbyEmberId);
    const nearbyDoor = state.doors.find((door) => door.id === state.nearbyDoorId);
    const suppliedDoor = state.doors.find((door) => door.state === "open" && door.continuousEnergyRate > 0 && player.energy > 0
      && Math.hypot(player.x - (door.x + door.width / 2), player.y - (door.y + door.height / 2)) <= 76);
    const nearbySource = nearbyEmber || nearbyArray;
    const displayedSource = activeArray
      || activeEmber
      || (nearbyDoor || state.thermopileActive ? null : nearbySource);
    energyCurrent.textContent = String(Math.floor(player.energy));
    energyMaximum.textContent = String(player.maxEnergy);
    energyMeter.setAttribute("aria-valuemax", String(player.maxEnergy));
    energyMeter.setAttribute("aria-valuenow", String(Math.floor(player.energy)));
    energyMeterFill.style.width = `${percentage}%`;
    energyMeter.classList.toggle("energy-low", percentage <= 20);
    const collectionRate = nearbyDoor
      ? 0
      : displayedSource
      && (displayedSource.energy <= 0 || displayedSource.depleted)
      ? 0
      : displayedSource?.collectionRate ?? player.collectionRate;
    energyCollectionRate.textContent = `+${collectionRate}`;
    const totalConsumptionRate = (suppliedDoor?.continuousEnergyRate ?? 0)
      + (state.thermopileActive ? player.consumptionRate : 0)
      + outputConsumptionRate;
    energyConsumptionRate.textContent = `−${totalConsumptionRate.toFixed(totalConsumptionRate % 1 ? 1 : 0)}`;
    let sourceLabel = state.charging
      ? "SOURCE: THERMAL CELL · COLLECTING"
      : "SOURCE: THERMAL CELL";
    if (nearbySource && !state.charging) {
      sourceLabel = nearbySource.id.startsWith("A-")
        ? `ARRAY ${nearbySource.id} · ${nearbySource.energy > 0 ? "INACTIVE" : "DEPLETED"}`
        : `EMBER ${nearbySource.id} · ${nearbySource.recharging ? "RECHARGING" : nearbySource.depleted ? nearbySource.cooldownRemaining > 0 ? "COOLING" : "DEPLETED" : "INACTIVE"}`;
    }
    if (state.thermopileActive) sourceLabel = "LOAD: THERMOPILE · ACTIVE";
    if (activeEmber) sourceLabel = `EMBER ${activeEmber.id} · ACTIVE`;
    if (activeArray) sourceLabel = `ARRAY ${activeArray.id} · ACTIVE`;
    if (nearbyDoor) sourceLabel = `DOOR ${nearbyDoor.id} · ${nearbyDoor.state.toUpperCase()}`;
    if (suppliedDoor) sourceLabel = `DOOR ${suppliedDoor.id} · SUPPLY ACTIVE`;
    if (state.chargingEmberId) sourceLabel = `SOURCE: ${state.chargingEmberId} · HARVESTING`;
    if (state.chargingArrayId) sourceLabel = `SOURCE: ${state.chargingArrayId} · CHARGING`;
    energySource.textContent = sourceLabel;
  }

  function updateMissionHud() {
    if (!missionLevel || !missionPromptCopy || !missionAlert || !missionAlertCopy) return;
    if (state.currentLevel < 1 || !state.currentPuzzle) return;

    const levelTitle = gameConsole.querySelector(".puzzle-title").textContent;
    const sector = String(state.currentLevel).padStart(2, "0");
    const nextLevelLabel = `SECTOR ${sector} · ${levelTitle}`;
    if (missionLevel.textContent !== nextLevelLabel) missionLevel.textContent = nextLevelLabel;

    const prompt = operatorStatus.textContent.trim();
    if (prompt && missionPromptCopy.textContent !== prompt) missionPromptCopy.textContent = prompt;

    const overheated = state.outputChutes.find((chute) => chute.anode.overheated);
    const hotAnode = state.outputChutes.find((chute) => (
      chute.anode.temperature >= chute.anode.warningTemperature
    ));
    const underpowered = state.outputChutes.find(
      (chute) => chute.allocation < OUTPUT_CHUTE_MINIMUM_ALLOCATION,
    );
    const lowEnergy = state.player.energy <= state.player.maxEnergy * 0.2;
    let alert = { state: "nominal", text: "SYSTEMS NOMINAL" };

    if (overheated) {
      alert = { state: "critical", text: `CRITICAL · ANODE ${overheated.anode.id} OVERHEATED` };
    } else if (hotAnode) {
      alert = {
        state: "warning",
        text: `WARNING · ANODE ${hotAnode.anode.id} AT ${Math.floor(hotAnode.anode.temperature)}°C`,
      };
    } else if (underpowered) {
      alert = { state: "warning", text: `WARNING · CHUTE ${underpowered.id} UNDERPOWERED` };
    } else if (lowEnergy && isGameActive()) {
      alert = { state: "warning", text: "LOW ENERGY · RECHARGE AT A THERMAL CELL" };
    } else if (/INSUFFICIENT|DEPLETED|SUPPLY LOST|WARNING|CRITICAL|AUDIO|UNAVAILABLE/i.test(prompt)) {
      alert = { state: "warning", text: prompt };
    }

    if (missionAlert.dataset.state !== alert.state) {
      missionAlert.dataset.state = alert.state;
      missionAlert.classList.toggle("mission-alert--warning", alert.state === "warning");
      missionAlert.classList.toggle("mission-alert--critical", alert.state === "critical");
    }
    if (missionAlertCopy.textContent !== alert.text) missionAlertCopy.textContent = alert.text;
  }

  function addEnergyEffect(
    type,
    amount,
    x = state.player.x,
    y = state.player.y,
    targetX = 550,
    targetY = 285,
  ) {
    if (state.energyEffects.length >= MAX_ENERGY_EFFECTS) {
      state.energyEffects.shift();
    }
    state.energyEffects.push({
      type,
      amount,
      x,
      y,
      age: 0,
      targetX,
      targetY,
    });
  }

  function spendEnergy(amount, purpose, effectType = "consume") {
    const player = state.player;
    if (!Number.isFinite(amount) || amount < 0) {
      throw new RangeError("Energy costs must be finite, non-negative values.");
    }
    if (player.energy < amount) {
      operatorStatus.textContent = `INSUFFICIENT ENERGY — ${purpose.toUpperCase()} NEEDS ${amount} UNITS`;
      updateEnergyHud();
      return false;
    }

    player.energy = Math.max(0, player.energy - amount);
    updateEnergyHud();
    addEnergyEffect(effectType, amount);
    playSound(effectType === "transfer" ? "transfer" : "ui", {
      frequency: effectType === "transfer" ? 780 : 360,
      duration: effectType === "transfer" ? 0.18 : 0.1,
    });
    return true;
  }

  function updateThermalEnergy(deltaTime) {
    if (!isGameActive() || state.paused) return;

    const player = state.player;
    const nearCell = Math.hypot(player.x - THERMAL_CELL.x, player.y - THERMAL_CELL.y) <= THERMAL_CELL.radius;
    let energyChanged = false;

    if (state.thermopileActive) {
      const consumed = Math.min(player.energy, player.consumptionRate * deltaTime);
      if (consumed > 0) {
        player.energy -= consumed;
        energyChanged = true;
      }
      if (player.energy <= 0) {
        player.energy = 0;
        state.thermopileActive = false;
        operatorStatus.textContent = "ENERGY DEPLETED — THERMOPILE AUTOMATICALLY SHUT DOWN";
      }
    }

    const charging = nearCell && player.energy < player.maxEnergy;
    if (charging) {
      const collected = Math.min(player.maxEnergy, player.energy + player.collectionRate * deltaTime) - player.energy;
      if (collected > 0) {
        player.energy += collected;
        energyChanged = true;
      }
    }

    const wasCharging = state.charging;
    const chargingChanged = charging !== wasCharging;
    if (chargingChanged) {
      state.charging = charging;
      if (charging) {
        operatorStatus.textContent = "THERMAL CELL LINKED — COLLECTING ENERGY";
        playSound("collect");
      } else if (nearCell && player.energy >= player.maxEnergy) {
        operatorStatus.textContent = "ENERGY CAPACITY REACHED — THERMAL CELL STANDBY";
      } else if (wasCharging) {
        operatorStatus.textContent = "THERMAL CELL DISCONNECTED";
      }
    }

    if (charging || state.thermopileActive) {
      state.energyEffectTimer += deltaTime;
      if (state.energyEffectTimer >= 0.3) {
        state.energyEffectTimer %= 0.3;
        if (charging) addEnergyEffect("collect", player.collectionRate * 0.3, THERMAL_CELL.x, THERMAL_CELL.y);
        if (state.thermopileActive) {
          addEnergyEffect("consume", player.consumptionRate * 0.3);
        }
      }
    } else {
      state.energyEffectTimer = 0;
    }

    if (energyChanged || chargingChanged) updateEnergyHud();
  }

  function findNearbyThermopileArray() {
    const player = state.player;
    return getAvailableThermopileArrays()
      .map((array) => ({
        array,
        distance: Math.hypot(player.x - array.x, player.y - array.y),
      }))
      .filter(({ array, distance }) => distance <= array.collectionRange)
      .sort((first, second) => first.distance - second.distance)[0]?.array ?? null;
  }

  function findNearbyCoolingEmber() {
    const player = state.player;
    return getAvailableCoolingEmbers()
      .map((ember) => ({
        ember,
        distance: Math.hypot(player.x - ember.x, player.y - ember.y),
      }))
      .filter(({ ember, distance }) => distance <= ember.collectionRange)
      .sort((first, second) => first.distance - second.distance)[0]?.ember ?? null;
  }

  function updateThermopileArrays(deltaTime) {
    if (!isGameActive() || state.paused) return;

    const player = state.player;
    const previousNearbyArrayId = state.nearbyArrayId;
    const previousChargingArrayId = state.chargingArrayId;
    const nearbyArray = findNearbyThermopileArray();
    const activeArray = getAvailableThermopileArrays().find((array) => array.id === state.activeArrayId);
    let energyChanged = false;
    let chargingArray = null;

    state.nearbyArrayId = nearbyArray?.id ?? null;

    if (activeArray && isArrayDisabledByAnode(activeArray.id)) {
      activeArray.active = false;
      state.activeArrayId = null;
      state.chargingArrayId = null;
      operatorStatus.textContent = `ARRAY ${activeArray.id} DISABLED — GLASS ANODE COOLING`;
    } else if (activeArray && activeArray.energy > 0) {
      const distance = Math.hypot(player.x - activeArray.x, player.y - activeArray.y);
      if (distance <= activeArray.collectionRange && player.energy < player.maxEnergy) {
        const transferred = Math.min(
          activeArray.energy,
          player.maxEnergy - player.energy,
          activeArray.collectionRate * deltaTime,
        );
        if (transferred > 0) {
          activeArray.energy = Math.max(0, activeArray.energy - transferred);
          player.energy = Math.min(player.maxEnergy, player.energy + transferred);
          state.arrayTransferSinceEffect += transferred;
          energyChanged = true;
          chargingArray = activeArray;
        }
      }
    } else if (activeArray) {
      activeArray.energy = 0;
      activeArray.active = false;
      state.activeArrayId = null;
      operatorStatus.textContent = `ARRAY ${activeArray.id} DEPLETED — NO STORED ENERGY`;
    }

    state.chargingArrayId = chargingArray?.id ?? null;

    if (state.chargingArrayId !== previousChargingArrayId) {
      if (chargingArray) {
        operatorStatus.textContent = `ARRAY ${chargingArray.id} CHARGING — +${chargingArray.collectionRate} ENERGY / SEC`;
        playSound("collect");
      } else if (previousChargingArrayId) {
        const stoppedArray = getAvailableThermopileArrays().find((array) => array.id === previousChargingArrayId);
        operatorStatus.textContent = stoppedArray?.energy === 0
          ? `ARRAY ${previousChargingArrayId} DEPLETED — NO STORED ENERGY`
          : player.energy >= player.maxEnergy
            ? `ENERGY CAPACITY REACHED — ARRAY ${previousChargingArrayId} PAUSED`
            : `ARRAY ${previousChargingArrayId} OUT OF RANGE — TRANSFER PAUSED`;
      }
    } else if (state.nearbyArrayId !== previousNearbyArrayId && nearbyArray && !chargingArray) {
      operatorStatus.textContent = nearbyArray.energy > 0
        ? `ARRAY ${nearbyArray.id} IN RANGE — ${nearbyArray.capacity} CAP, +${nearbyArray.collectionRate}/SEC, RANGE ${nearbyArray.collectionRange} — PRESS SPACE`
        : `ARRAY ${nearbyArray.id} DEPLETED — NO STORED ENERGY`;
    }

    if (chargingArray) {
      state.arrayEffectTimer += deltaTime;
      if (state.arrayEffectTimer >= 0.3) {
        state.arrayEffectTimer %= 0.3;
        addEnergyEffect(
          "array",
          state.arrayTransferSinceEffect,
          chargingArray.x,
          chargingArray.y,
          player.x,
          player.y,
        );
        state.arrayTransferSinceEffect = 0;
      }
    } else {
      state.arrayEffectTimer = 0;
      state.arrayTransferSinceEffect = 0;
    }

    if (energyChanged || state.nearbyArrayId !== previousNearbyArrayId
      || state.chargingArrayId !== previousChargingArrayId) {
      updateEnergyHud();
    }
  }

  function updateCoolingEmbers(deltaTime) {
    if (!isGameActive() || state.paused) return;

    const player = state.player;
    const previousNearbyEmberId = state.nearbyEmberId;
    const previousChargingEmberId = state.chargingEmberId;
    const nearbyEmber = findNearbyCoolingEmber();
    const activeEmber = getAvailableCoolingEmbers().find((ember) => ember.id === state.activeEmberId);
    let energyChanged = false;
    let chargingEmber = null;
    let stateChanged = false;

    state.nearbyEmberId = nearbyEmber?.id ?? null;

    getAvailableCoolingEmbers().forEach((ember) => {
      if (!ember.depleted) return;

      if (ember.cooldownRemaining > 0) {
        ember.cooldownRemaining = Math.max(0, ember.cooldownRemaining - deltaTime);
        if (ember.cooldownRemaining === 0 && ember.rechargeRate > 0) {
          ember.recharging = true;
          if (state.nearbyEmberId === ember.id) {
            operatorStatus.textContent = `EMBER ${ember.id} RECHARGING — +${ember.rechargeRate}/SEC`;
          }
          stateChanged = true;
        }
        return;
      }

      if (ember.recharging && ember.rechargeRate > 0) {
        ember.energy = Math.min(ember.capacity, ember.energy + ember.rechargeRate * deltaTime);
        energyChanged = true;
        if (ember.energy >= ember.capacity) {
          ember.energy = ember.capacity;
          ember.depleted = false;
          ember.recharging = false;
          ember.cooldownRemaining = 0;
          stateChanged = true;
          if (state.nearbyEmberId === ember.id) {
            operatorStatus.textContent = `EMBER ${ember.id} RECHARGED — PRESS SPACE TO HARVEST`;
          }
        }
      }
    });

    if (activeEmber && activeEmber.energy > 0) {
      const distance = Math.hypot(player.x - activeEmber.x, player.y - activeEmber.y);
      if (distance <= activeEmber.collectionRange && player.energy < player.maxEnergy) {
        const transferred = Math.min(
          activeEmber.energy,
          player.maxEnergy - player.energy,
          activeEmber.collectionRate * deltaTime,
        );
        if (transferred > 0) {
          activeEmber.energy = Math.max(0, activeEmber.energy - transferred);
          player.energy = Math.min(player.maxEnergy, player.energy + transferred);
          state.emberTransferSinceEffect += transferred;
          energyChanged = true;
          chargingEmber = activeEmber;
        }

        if (activeEmber.energy <= 0) {
          activeEmber.energy = 0;
          activeEmber.active = false;
          activeEmber.depleted = true;
          activeEmber.recharging = false;
          activeEmber.cooldownRemaining = activeEmber.cooldown;
          state.activeEmberId = null;
          chargingEmber = null;
          stateChanged = true;
          operatorStatus.textContent = activeEmber.cooldown > 0
            ? `EMBER ${activeEmber.id} DEPLETED — RECHARGE IN ${activeEmber.cooldown} SEC`
            : `EMBER ${activeEmber.id} DEPLETED — NO ENERGY REMAINS`;
        }
      }
    } else if (activeEmber) {
      activeEmber.energy = 0;
      activeEmber.active = false;
      activeEmber.depleted = true;
      activeEmber.cooldownRemaining = activeEmber.cooldown;
      state.activeEmberId = null;
      stateChanged = true;
    }

    state.chargingEmberId = chargingEmber?.id ?? null;
    if (state.chargingEmberId !== previousChargingEmberId) {
      if (chargingEmber) {
        operatorStatus.textContent = `EMBER ${chargingEmber.id} HARVESTING — +${chargingEmber.collectionRate} ENERGY / SEC`;
        playSound("collect");
      } else if (previousChargingEmberId && !stateChanged) {
        const stoppedEmber = getAvailableCoolingEmbers().find((ember) => ember.id === previousChargingEmberId);
        operatorStatus.textContent = player.energy >= player.maxEnergy
          ? `ENERGY CAPACITY REACHED — EMBER ${previousChargingEmberId} PAUSED`
          : stoppedEmber?.depleted
            ? `EMBER ${previousChargingEmberId} DEPLETED`
            : `EMBER ${previousChargingEmberId} OUT OF RANGE — HARVEST PAUSED`;
      }
    } else if (state.nearbyEmberId !== previousNearbyEmberId && nearbyEmber && !chargingEmber) {
      operatorStatus.textContent = nearbyEmber.depleted
        ? nearbyEmber.recharging
          ? `EMBER ${nearbyEmber.id} RECHARGING — ${nearbyEmber.energy.toFixed(0)} / ${nearbyEmber.capacity} ENERGY`
          : `EMBER ${nearbyEmber.id} DEPLETED — ${nearbyEmber.cooldownRemaining.toFixed(0)} SEC COOLDOWN`
        : `EMBER ${nearbyEmber.id} IN RANGE — ${nearbyEmber.capacity} CAP, +${nearbyEmber.collectionRate}/SEC — PRESS SPACE`;
    }

    if (chargingEmber) {
      state.emberEffectTimer += deltaTime;
      if (state.emberEffectTimer >= 0.3) {
        state.emberEffectTimer %= 0.3;
        addEnergyEffect(
          "ember",
          state.emberTransferSinceEffect,
          chargingEmber.x,
          chargingEmber.y,
          player.x,
          player.y,
        );
        state.emberTransferSinceEffect = 0;
      }
    } else {
      state.emberEffectTimer = 0;
      state.emberTransferSinceEffect = 0;
    }

    if (
      energyChanged
      || stateChanged
      || state.nearbyEmberId !== previousNearbyEmberId
      || state.chargingEmberId !== previousChargingEmberId
    ) {
      updateEnergyHud();
    }
  }

  function updateEnergyEffects(deltaTime) {
    if (state.paused) return;
    let activeEffects = 0;
    for (let index = 0; index < state.energyEffects.length; index += 1) {
      const effect = state.energyEffects[index];
      effect.age += deltaTime;
      if (effect.age < 0.85) {
        state.energyEffects[activeEffects] = effect;
        activeEffects += 1;
      }
    }
    state.energyEffects.length = activeEffects;
    state.doors.forEach((door) => {
      door.openingPulse = Math.max(0, door.openingPulse - deltaTime * 2.8);
    });
    state.outputChutes.forEach((chute) => {
      chute.activationPulse = Math.max(0, chute.activationPulse - deltaTime * 2.4);
    });
  }

  function loadSavedSettings() {
    try {
      const savedProgress = localStorage.getItem(progressStorageKey);
      if (savedProgress) {
        const parsedProgress = JSON.parse(savedProgress);
        if (!Array.isArray(parsedProgress.unlockedLevels)) {
          throw new Error("Saved level progress has an invalid format.");
        }
        const savedLevels = new Set(parsedProgress.unlockedLevels);
        for (let level = 2; level <= LEVELS.length; level += 1) {
          if (!savedLevels.has(level)) break;
          state.unlockedLevels.push(level);
        }
      }

      const savedSound = localStorage.getItem(soundStorageKey);
      if (savedSound !== null) {
        state.soundOn = savedSound === "on";
      }
      state.tutorialCompleted = localStorage.getItem(tutorialStorageKey) === "complete";
    } catch (error) {
      console.error("Unable to load saved game settings.", error);
      announce("Saved settings could not be read. You can still play this session.");
    }
  }

  function saveProgress() {
    try {
      localStorage.setItem(
        progressStorageKey,
        JSON.stringify({ unlockedLevels: state.unlockedLevels }),
      );
    } catch (error) {
      console.error("Unable to save unlocked level progress.", error);
      announce("Progress could not be saved in this browser.");
    }
  }

  function saveTutorialCompletion() {
    if (state.tutorialCompleted) return;
    state.tutorialCompleted = true;
    try {
      localStorage.setItem(tutorialStorageKey, "complete");
    } catch (error) {
      console.error("Unable to save tutorial completion.", error);
      announce("Tutorial completion could not be saved in this browser.");
    }
  }

  function saveSoundSetting() {
    try {
      localStorage.setItem(soundStorageKey, state.soundOn ? "on" : "off");
    } catch (error) {
      console.error("Unable to save the sound setting.", error);
      announce("The sound setting could not be saved in this browser.");
    }
  }

  function updateSoundButton() {
    document.querySelectorAll("[data-action='toggle-sound']").forEach((soundButton) => {
      const label = soundButton.querySelector("[data-sound-label]");
      if (label) label.textContent = state.soundOn ? "SOUND ON" : "SOUND OFF";
      soundButton.setAttribute("aria-pressed", String(state.soundOn));
      soundButton.setAttribute(
        "aria-label",
        state.soundOn ? "Turn sound off" : "Turn sound on",
      );
    });
  }

  function updateLevelButtons() {
    menuOverlay.querySelectorAll(".level-card").forEach((button) => {
      const level = Number(button.dataset.level);
      const unlocked = state.unlockedLevels.includes(level);
      button.disabled = !unlocked;
      button.setAttribute(
        "aria-label",
        unlocked
          ? `Start level ${level}: ${LEVELS[level - 1].title}`
          : `Level ${level} locked. Complete the previous sector to unlock.`,
      );
      button.querySelector(".level-access").textContent = unlocked ? "ACCESS GRANTED" : "LOCKED";
    });
  }

  function showMenuScreen(name) {
    menuOverlay.hidden = false;
    tutorialOverlay.hidden = true;
    tutorialOverlay.closest(".canvas-stage").classList.remove("tutorial-active");
    gameConsole.hidden = true;
    resultOverlay.hidden = true;
    state.gameState = "main-menu";
    state.paused = false;
    pauseOverlay.hidden = true;
    heldKeys.clear();
    menuOverlay.querySelectorAll("[data-screen]").forEach((screen) => {
      screen.hidden = screen.dataset.screen !== name;
    });
    if (name === "levels") updateLevelButtons();
  }

  function reportAudioError(message, error) {
    if (error) console.error(message, error);
    const notice = "AUDIO UNAVAILABLE — CONTINUE PLAYING WITHOUT SOUND";
    if (state.audioErrorAnnounced) {
      if (isGameActive()) {
        operatorStatus.textContent = notice;
        updateMissionHud();
      }
      return;
    }
    state.audioErrorAnnounced = true;
    announce("Game audio is unavailable. You can continue playing without sound.");
    if (isGameActive()) {
      operatorStatus.textContent = notice;
      updateMissionHud();
    }
  }

  function ensureAudio() {
    if (!state.soundOn) return false;
    if (state.audioReady && state.audioContext) {
      resumeAudioContext();
      return true;
    }

    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) {
      reportAudioError("Web Audio API is not supported by this browser.");
      return false;
    }

    try {
      const audio = new AudioContext();
      const master = audio.createGain();
      const limiter = audio.createDynamicsCompressor();
      limiter.threshold.value = -18;
      limiter.knee.value = 12;
      limiter.ratio.value = 5;
      limiter.attack.value = 0.008;
      limiter.release.value = 0.16;
      master.gain.value = 0;
      master.connect(limiter);
      limiter.connect(audio.destination);

      state.audioContext = audio;
      state.audioMaster = master;
      state.audioNoiseBuffer = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
      const noise = state.audioNoiseBuffer.getChannelData(0);
      for (let index = 0; index < noise.length; index += 1) {
        noise[index] = (Math.random() * 2 - 1) * 0.35;
      }

      const ambience = audio.createGain();
      ambience.gain.value = 0.055;
      ambience.connect(master);
      const lowOscillator = audio.createOscillator();
      lowOscillator.type = "sine";
      lowOscillator.frequency.value = 54;
      const lowGain = audio.createGain();
      lowGain.gain.value = 0.36;
      lowOscillator.connect(lowGain);
      lowGain.connect(ambience);
      lowOscillator.start();

      const harmonic = audio.createOscillator();
      harmonic.type = "triangle";
      harmonic.frequency.value = 81;
      const harmonicGain = audio.createGain();
      harmonicGain.gain.value = 0.12;
      harmonic.connect(harmonicGain);
      harmonicGain.connect(ambience);
      harmonic.start();

      const slowLfo = audio.createOscillator();
      slowLfo.type = "sine";
      slowLfo.frequency.value = 0.12;
      const lfoGain = audio.createGain();
      lfoGain.gain.value = 0.012;
      slowLfo.connect(lfoGain);
      lfoGain.connect(ambience.gain);
      slowLfo.start();

      const air = audio.createBufferSource();
      air.buffer = state.audioNoiseBuffer;
      air.loop = true;
      const airFilter = audio.createBiquadFilter();
      airFilter.type = "lowpass";
      airFilter.frequency.value = 320;
      const airGain = audio.createGain();
      airGain.gain.value = 0.012;
      air.connect(airFilter);
      airFilter.connect(airGain);
      airGain.connect(ambience);
      air.start();

      state.audioReady = true;
      master.gain.setTargetAtTime(0.68, audio.currentTime, 0.08);
      resumeAudioContext();
      return true;
    } catch (error) {
      reportAudioError("Unable to initialize the game audio system.", error);
      return false;
    }
  }

  function resumeAudioContext() {
    const audio = state.audioContext;
    if (!audio || audio.state !== "suspended" || state.audioResumePending || state.audioResumeFailed) return;
    state.audioResumePending = true;
    audio.resume().catch((error) => {
      state.audioResumeFailed = true;
      reportAudioError("Unable to start game audio.", error);
    }).finally(() => {
      state.audioResumePending = false;
    });
  }

  function playSound(name, options = {}) {
    if (!state.soundOn || !ensureAudio()) return;

    const notes = name === "ui"
      ? [[options.frequency ?? 480, options.duration ?? 0.075, "sine", 0.018]]
      : SOUND_PRESETS[name]?.notes;
    if (!notes) {
      console.error(`Unknown game sound: ${name}`);
      return;
    }

    const audio = state.audioContext;
    const now = audio.currentTime;
    try {
      notes.forEach(([frequency, duration, waveform, volume, delay = 0]) => {
        const oscillator = audio.createOscillator();
        const gain = audio.createGain();
        const start = now + delay;
        oscillator.type = waveform;
        oscillator.frequency.setValueAtTime(frequency, start);
        if (name === "door" && delay === 0) {
          oscillator.frequency.exponentialRampToValueAtTime(68, start + duration);
        } else if (name === "overheat" && delay === 0) {
          oscillator.frequency.exponentialRampToValueAtTime(70, start + duration);
        } else if (name === "gameOver") {
          oscillator.frequency.exponentialRampToValueAtTime(frequency * 0.72, start + duration);
        }
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(volume, start + Math.min(0.025, duration * 0.25));
        gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
        oscillator.connect(gain);
        gain.connect(state.audioMaster);
        oscillator.start(start);
        oscillator.stop(start + duration + 0.015);
      });
    } catch (error) {
      reportAudioError("Unable to play a game sound.", error);
    }
  }

  function playTone(frequency = 480, duration = 0.075) {
    playSound("ui", { frequency, duration });
  }

  function setSoundEnabled(enabled) {
    state.soundOn = enabled;
    if (enabled) {
      state.audioResumeFailed = false;
      ensureAudio();
    }
    if (state.audioReady && state.audioContext && state.audioMaster) {
      state.audioMaster.gain.setTargetAtTime(
        enabled ? 0.68 : 0,
        state.audioContext.currentTime,
        0.035,
      );
    }
    updateSoundButton();
    saveSoundSetting();
    if (enabled) playSound("ui", { frequency: 520, duration: 0.09 });
  }

  function setMenuVisibility(visible) {
    menuOverlay.hidden = !visible;
    gameConsole.hidden = visible;
  }

  function showResultOverlay(result, reason = "") {
    resultOverlay.dataset.result = result;
    resultOverlay.hidden = false;
    resultContinue.hidden = result === "game-over";
    pauseOverlay.hidden = true;
    const levelName = state.currentPuzzle?.title ?? "FILAMENT THERMOPILE";
    resultLevelLabel.textContent = `SECTOR ${String(state.currentLevel).padStart(2, "0")} · ${levelName.toUpperCase()}`;
    resultHint.textContent = "R · RESTART LEVEL";

    if (result === "game-over") {
      resultEyebrow.innerHTML = '<span class="result-alert-dot"></span> CONTAINMENT FAILURE / SIMULATION HALTED';
      resultTitle.innerHTML = 'MISSION <span>FAILED</span>';
      resultCopy.textContent = reason || "Thermal systems fell outside safe operating limits. Restart the level to try again.";
      resultProgressLabel.textContent = "LEVEL PROGRESS RETAINED";
      resultContinue.querySelector("span:nth-child(2)").textContent = "RESTART LEVEL";
      resultHint.textContent = "R · RESTART LEVEL";
      return;
    }

    if (result === "game-completed") {
      resultEyebrow.innerHTML = '<span class="live-dot"></span> ALL SYSTEMS STABLE / FINAL EXTRACTION';
      resultTitle.innerHTML = 'GAME <span>COMPLETE</span>';
      resultCopy.textContent = "The Critical Glow is stabilized. Every sector is secure, and the laboratory is back online.";
      resultProgressLabel.textContent = "ALL 3 SECTORS COMPLETE";
      resultContinue.querySelector("span:nth-child(2)").textContent = "CONTINUE";
      resultHint.textContent = "R · REPLAY FINAL LEVEL";
      return;
    }

    resultEyebrow.innerHTML = '<span class="live-dot"></span> EXTRACTION CONFIRMED / SECTOR CLEAR';
    resultTitle.innerHTML = 'MISSION <span>COMPLETE</span>';
    resultCopy.textContent = `Thermal systems stabilized. ${state.currentLevel < LEVELS.length ? "The next sector is now available." : "All sectors are secure."}`;
    resultProgressLabel.textContent = state.currentLevel < LEVELS.length
      ? `SECTOR ${String(state.currentLevel + 1).padStart(2, "0")} UNLOCKED`
      : "ALL SECTORS COMPLETE";
    resultContinue.querySelector("span:nth-child(2)").textContent = "CONTINUE";
  }

  function triggerGameOver(reason = "") {
    if (!isGameActive() || state.gameState === "game-over" || state.gameState === "level-completed"
      || state.gameState === "game-completed") return;
    state.gameState = "game-over";
    state.paused = true;
    state.player.velocityX = 0;
    state.player.velocityY = 0;
    state.player.walking = false;
    heldKeys.clear();
    showResultOverlay("game-over", reason);
    operatorStatus.textContent = "MISSION FAILED — RESTART THIS LEVEL OR RETURN TO MENU";
    updateMissionHud();
    playSound("gameOver");
  }

  function rotatePorts(cell) {
    const ports = cell.shape === "straight" ? ["N", "S"] : ["N", "E"];
    return ports.map((port) => DIRECTIONS[(DIRECTIONS.indexOf(port) + cell.rotation) % 4]);
  }

  function traceRoute() {
    const cells = state.currentPuzzle.cells;
    const grid = new Map(cells.map((cell) => [`${cell.row},${cell.column}`, cell]));
    const visited = new Set();
    let current = cells[0];
    let incoming = "W";

    if (!rotatePorts(current).includes(incoming)) {
      return { complete: false, visited };
    }

    for (let count = 0; count <= cells.length; count += 1) {
      const key = `${current.row},${current.column}`;
      if (visited.has(key)) return { complete: false, visited };
      visited.add(key);

      const ports = rotatePorts(current);
      if (!ports.includes(incoming)) return { complete: false, visited };
      const outgoing = ports.find((port) => port !== incoming);
      if (!outgoing) return { complete: false, visited };

      if (
        current.row === state.currentPuzzle.goal.row
        && current.column === state.currentPuzzle.goal.column
        && outgoing === state.currentPuzzle.goal.direction
      ) {
        return { complete: visited.size === cells.length, visited };
      }

      const [rowStep, columnStep] = DIRECTION_STEPS[outgoing];
      const next = grid.get(`${current.row + rowStep},${current.column + columnStep}`);
      if (!next || !rotatePorts(next).includes(OPPOSITE_DIRECTION[outgoing])) {
        return { complete: false, visited };
      }

      incoming = OPPOSITE_DIRECTION[outgoing];
      current = next;
    }

    return { complete: false, visited };
  }

  function renderTilePath(svg, cell) {
    const ports = rotatePorts(cell);
    const endpoints = {
      N: [24, 4],
      E: [44, 24],
      S: [24, 44],
      W: [4, 24],
    };
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    const commands = ports.map((port) => `M 24 24 L ${endpoints[port][0]} ${endpoints[port][1]}`);
    path.setAttribute("d", commands.join(" "));
    svg.replaceChildren(path);
  }

  function drawPuzzle() {
    const grid = new Map(
      state.currentPuzzle.cells.map((cell, index) => [`${cell.row},${cell.column}`, { cell, index }]),
    );
    const route = traceRoute();
    const connectedTiles = new Set();
    route.visited.forEach((key) => {
      const entry = grid.get(key);
      if (entry) connectedTiles.add(entry.index);
    });

    puzzleBoard.replaceChildren();
    for (let row = 0; row < 3; row += 1) {
      for (let column = 0; column < 3; column += 1) {
        const entry = grid.get(`${row},${column}`);
        if (!entry) {
          const empty = document.createElement("span");
          empty.className = "puzzle-empty";
          empty.setAttribute("aria-hidden", "true");
          puzzleBoard.append(empty);
          continue;
        }

        const { cell, index } = entry;
        const tile = document.createElement("button");
        const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        tile.className = "puzzle-tile";
        tile.type = "button";
        tile.dataset.tile = String(index);
        tile.dataset.goal = String(
          cell.row === state.currentPuzzle.goal.row
          && cell.column === state.currentPuzzle.goal.column,
        );
        tile.dataset.connected = String(connectedTiles.has(index));
        tile.setAttribute(
          "aria-label",
          `Rotate conduit ${index + 1}, ${rotatePorts(cell).join(" and ")}`,
        );
        tile.disabled = state.currentLevel === 3 && state.levelThreeRouteComplete;
        tile.title = tile.disabled
          ? "Core route stabilized"
          : `Rotate conduit ${index + 1} clockwise`;
        svg.setAttribute("viewBox", "0 0 48 48");
        svg.setAttribute("aria-hidden", "true");
        renderTilePath(svg, cell);
        tile.append(svg);
        puzzleBoard.append(tile);
      }
    }

    const result = gameConsole.querySelector(".puzzle-result");
    result.dataset.complete = String(state.completed);
    gameConsole.querySelector(".transfer-button").hidden = !route.complete
      || state.completed
      || state.currentLevel === 3 && state.levelThreeRouteComplete;
    result.querySelector(".result-message").textContent = route.complete
      ? state.completed
        ? "THERMAL ROUTE STABLE — SECTOR COMPLETE"
        : state.currentLevel === 3 && state.levelThreeRouteComplete
          ? "CORE STABLE — OUTPUT BALANCE AND D-02 RELEASED"
        : "ROUTE ALIGNED — TRANSFER ENERGY TO STABILIZE"
      : "ROUTE INCOMPLETE — ROTATE THE FILAMENTS";
  }

  function completeLevel() {
    if (state.completed || state.gameState !== "playing") return;
    if (state.currentLevel === 3 && !state.levelThreeRouteComplete) {
      if (!traceRoute().complete) return;
      if (!spendEnergy(ROUTE_TRANSFER_COST, "critical core stabilization", "transfer")) {
        gameConsole.querySelector(".transfer-button").hidden = false;
        operatorStatus.textContent = `ROUTE ALIGNED — COLLECT ${ROUTE_TRANSFER_COST} ENERGY TO STABILIZE THE CORE`;
        return;
      }
      state.levelThreeRouteComplete = true;
      gameConsole.querySelector(".transfer-button").hidden = true;
      puzzleBoard.querySelectorAll(".puzzle-tile").forEach((tile) => {
        tile.disabled = true;
      });
      gameConsole.querySelector(".puzzle-result").dataset.complete = "true";
      gameConsole.querySelector(".result-message").textContent = "CORE STABLE — OUTPUT BALANCE AND D-02 RELEASED";
      operatorStatus.textContent = "CORE STABILIZED — BALANCE BOTH OUTPUTS TO RELEASE THE FINAL AIRLOCK";
      updateLevelThreeObjectives();
      updateMissionHud();
      playSound("transfer");
      return;
    }

    if (state.currentLevel === 1) {
      const doorOpen = state.doors[0]?.state === "open";
      const atPortal = Math.hypot(
        state.player.x - EXTRACTION_PORTAL.x,
        state.player.y - EXTRACTION_PORTAL.y,
      ) <= EXTRACTION_PORTAL.radius;
      if (!doorOpen || !atPortal) return;
    } else if (state.currentLevel === 2) {
      const exitDoorOpen = state.doors[1]?.state === "open";
      const atPortal = Math.hypot(
        state.player.x - EXTRACTION_PORTAL.x,
        state.player.y - EXTRACTION_PORTAL.y,
      ) <= EXTRACTION_PORTAL.radius;
      if (!exitDoorOpen || !hasBalancedOutputSupply() || !atPortal) return;
    } else if (state.currentLevel === 3) {
      const finalDoorOpen = state.doors[2]?.state === "open";
      const atPortal = Math.hypot(
        state.player.x - EXTRACTION_PORTAL.x,
        state.player.y - EXTRACTION_PORTAL.y,
      ) <= EXTRACTION_PORTAL.radius;
      if (!finalDoorOpen || !state.levelThreeRouteComplete
        || !hasBalancedOutputSupply() || !atPortal) return;
    } else if (!spendEnergy(ROUTE_TRANSFER_COST, "core transfer", "transfer")) {
      gameConsole.querySelector(".transfer-button").hidden = false;
      operatorStatus.textContent = `ROUTE ALIGNED — COLLECT ${ROUTE_TRANSFER_COST} ENERGY TO TRANSFER`;
      return;
    }

    state.completed = true;
    state.gameState = state.currentLevel === LEVELS.length ? "game-completed" : "level-completed";
    gameConsole.querySelector(".transfer-button").hidden = true;
    gameConsole.querySelector(".puzzle-result").dataset.complete = "true";
    const completionMessage = state.currentLevel === 1
      ? "EXTRACTION SUCCESSFUL — THE FIRST FILAMENT IS RESTORED"
      : state.currentLevel === 2
        ? "DUAL CHUTE BALANCED — EXTRACTION SUCCESSFUL"
        : state.currentLevel === 3
          ? "THE CRITICAL GLOW IS STABLE — FINAL EXTRACTION SUCCESSFUL"
        : "THERMAL ROUTE STABLE — SECTOR COMPLETE";
    gameConsole.querySelector(".result-message").textContent = completionMessage;
    operatorStatus.textContent = state.currentLevel === 1
      ? "MISSION COMPLETE — EXTRACTION PORTAL REACHED"
      : state.currentLevel === 2
        ? "MISSION COMPLETE — BOTH CHUTES STABLE · EXTRACTION REACHED"
        : state.currentLevel === 3
          ? "FINAL MISSION COMPLETE — CORE STABLE · ALL SYSTEMS SECURED"
        : `${ROUTE_TRANSFER_COST} ENERGY TRANSFERRED TO THE CORE`;
    updateMissionHud();
    if (state.currentLevel === 1) {
      document.querySelector("#tutorial-step").textContent = "MISSION COMPLETE";
      document.querySelector("#tutorial-instruction").textContent = "Extraction successful. The First Filament is restored and the next sector is now available.";
      document.querySelector("#tutorial-progress").textContent = "COMPLETE";
      document.querySelector("#tutorial-next").hidden = false;
    } else if (state.currentLevel === 2) {
      document.querySelector("#level-two-next").hidden = false;
    } else if (state.currentLevel === 3) {
      document.querySelector("#level-three-next").hidden = false;
    }
    updateLevelTwoObjectives();
    updateLevelThreeObjectives();

    const nextLevel = state.currentLevel + 1;
    if (nextLevel <= LEVELS.length && !state.unlockedLevels.includes(nextLevel)) {
      state.unlockedLevels.push(nextLevel);
      state.unlockedLevels.sort((a, b) => a - b);
      saveProgress();
    }
    updateLevelButtons();
    gameConsole.querySelector(".next-level-button").hidden = nextLevel > LEVELS.length;
    showResultOverlay(state.gameState);
    playSound("complete");
  }

  function startLevel(levelNumber) {
    if (!state.unlockedLevels.includes(levelNumber)) {
      announce("That sector is locked. Complete the previous sector first.");
      showMenuScreen("levels");
      return;
    }

    state.currentLevel = levelNumber;
    state.gameState = "playing";
    state.currentPuzzle = JSON.parse(JSON.stringify(LEVELS[levelNumber - 1]));
    applyLevelPlacements(levelNumber);
    state.player.maxEnergy = levelNumber === 3 ? 80 : 100;
    if (levelNumber === 3) {
      state.player.energy = 52;
      replenishLevelThreeSources();
    }
    if (levelNumber === 1) {
      state.player.energy = 36;
      THERMOPILE_ARRAYS[0].energy = THERMOPILE_ARRAYS[0].capacity;
    }
    state.completed = false;
    state.paused = false;
    tutorialOverlay.hidden = true;
    tutorialOverlay.closest(".canvas-stage").classList.remove("tutorial-active");
    resultOverlay.hidden = true;
    pauseOverlay.hidden = true;
    heldKeys.clear();
    resetOperator();
    const firstLevel = levelNumber === 1;
    gameConsole.classList.toggle("first-level-mission", firstLevel);
    gameConsole.querySelector(".output-chutes").hidden = firstLevel;
    gameConsole.querySelector(".puzzle-board-wrap").hidden = firstLevel || levelNumber === 2;
    gameConsole.querySelector(".puzzle-result").hidden = firstLevel || levelNumber === 2;
    gameConsole.querySelector(".transfer-button").hidden = firstLevel || levelNumber === 2;
    document.querySelector("#tutorial-card").hidden = !firstLevel;
    document.querySelector("#level-two-objectives").hidden = levelNumber !== 2;
    document.querySelector("#level-three-objectives").hidden = levelNumber !== 3;
    document.querySelector("#tutorial-next").hidden = true;
    document.querySelector("#level-two-next").hidden = true;
    document.querySelector("#level-three-next").hidden = true;
    gameConsole.querySelector(".transfer-button").hidden = true;
    updateEnergyHud();
    operatorStatus.textContent = firstLevel
      ? "TUTORIAL 1 / 5 · MOVE LEFT TO THE TUNGSTEN ARRAY"
      : levelNumber === 2
        ? "OBJECTIVE 1 / 4 · OPEN D-01 · AVOID THE MOVING ARC · RETURN TO THE UPPER EXIT LANE"
        : levelNumber === 3
          ? "FINAL MISSION · STABILIZE THE ROUTE · BALANCE OUTPUTS · OPEN ALL THREE DOORS"
          : "WASD / ARROWS MOVE · BALANCE OUTPUTS IN HUD · E DOOR PANEL · SPACE ARRAY / EMBER / CORE · R RESTART · ESC PAUSE";
    gameConsole.querySelector(".puzzle-sector").textContent = `/ SECTOR ${String(levelNumber).padStart(2, "0")}`;
    gameConsole.querySelector(".puzzle-title").textContent = firstLevel
      ? `${state.currentPuzzle.title.toUpperCase()} · EASY`
      : levelNumber === 2
        ? `${state.currentPuzzle.title.toUpperCase()} · MEDIUM`
        : levelNumber === 3
          ? `${state.currentPuzzle.title.toUpperCase()} · HARD`
        : state.currentPuzzle.title.toUpperCase();
    gameConsole.querySelector(".puzzle-instruction").textContent = firstLevel
      ? "A guided lab run: collect heat, power the auxiliary door, and reach extraction."
      : levelNumber === 2
        ? "Enter the distribution lab, balance both outputs, power the airlock, and extract."
        : levelNumber === 3
          ? "Solve the eight-filament route, keep both glass anodes stable, and reach final extraction."
        : "Rotate conduits and guide the thermal engineer through the lab.";
    gameConsole.querySelector("[data-action='reset']").textContent = firstLevel
      ? "RESTART MISSION"
      : levelNumber === 2
        ? "RESTART CHALLENGE"
        : levelNumber === 3 ? "RESTART FINAL MISSION" : "RESET ROUTE";
    gameConsole.querySelector(".next-level-button").hidden = true;
    document.querySelector("#level-two-next").hidden = true;
    updateMissionHud();
    setMenuVisibility(false);
    drawPuzzle();
    if (firstLevel) setFirstLevelTutorialStage(0);
    state.levelTwoObjectiveTimer = 0;
    updateLevelTwoObjectives();
    updateLevelThreeObjectives();
    announce("");
  }

  function showTutorialPage(pageNumber) {
    const page = TUTORIAL_PAGES[pageNumber];
    if (!page) return;

    state.tutorialPage = pageNumber;
    state.gameState = "tutorial";
    state.paused = true;
    heldKeys.clear();
    menuOverlay.hidden = true;
    gameConsole.hidden = true;
    pauseOverlay.hidden = true;
    resultOverlay.hidden = true;
    tutorialOverlay.hidden = false;
    tutorialOverlay.closest(".canvas-stage").classList.add("tutorial-active");

    tutorialPageEyebrow.textContent = page.eyebrow;
    tutorialPageTitle.textContent = page.title;
    tutorialPageContent.innerHTML = page.content;
    tutorialPagePanel.scrollTop = 0;
    tutorialProgressLabel.textContent = `PAGE ${pageNumber + 1} / ${TUTORIAL_PAGES.length}`;
    tutorialProgressDots.innerHTML = TUTORIAL_PAGES.map((_, index) =>
      `<i class="${index <= pageNumber ? "is-complete" : ""}"></i>`).join("");
    tutorialPrevious.disabled = pageNumber === 0;
    tutorialNext.hidden = pageNumber === TUTORIAL_PAGES.length - 1;
    document.querySelector(".tutorial-skip").hidden = pageNumber === TUTORIAL_PAGES.length - 1;
    document.querySelector(".tutorial-menu-link").hidden = pageNumber === TUTORIAL_PAGES.length - 1;
    tutorialPagePanel.classList.remove("tutorial-page-enter");
    void tutorialPagePanel.offsetWidth;
    tutorialPagePanel.classList.add("tutorial-page-enter");

    if (pageNumber === TUTORIAL_PAGES.length - 1) {
      saveTutorialCompletion();
      window.requestAnimationFrame(() => {
        tutorialPageContent.querySelector("[data-tutorial-action='start-level']")?.focus();
      });
    }
  }

  function openTutorial() {
    showTutorialPage(0);
    window.requestAnimationFrame(() => tutorialNext.focus());
  }

  function handleTutorialAction(action) {
    switch (action) {
      case "next":
        showTutorialPage(Math.min(state.tutorialPage + 1, TUTORIAL_PAGES.length - 1));
        break;
      case "previous":
        showTutorialPage(Math.max(state.tutorialPage - 1, 0));
        break;
      case "skip":
        saveTutorialCompletion();
        showTutorialPage(TUTORIAL_PAGES.length - 1);
        break;
      case "start-level":
        saveTutorialCompletion();
        startLevel(1);
        break;
      case "review":
        showTutorialPage(0);
        window.requestAnimationFrame(() => tutorialNext.focus());
        break;
      case "menu":
        showMenuScreen("home");
        break;
      default:
        console.error(`Unknown tutorial action: ${action}`);
    }
  }

  function handleMenuAction(action) {
    switch (action) {
      case "start":
        if (state.tutorialCompleted) startLevel(1);
        else openTutorial();
        break;
      case "levels":
        showMenuScreen("levels");
        break;
      case "how-to":
        openTutorial();
        break;
      case "credits":
        showMenuScreen(action);
        break;
      case "home":
        showMenuScreen("home");
        break;
      case "toggle-sound":
        setSoundEnabled(!state.soundOn);
        break;
      case "reset":
        if (state.currentPuzzle) {
          if (state.currentLevel <= 3) {
            restartCurrentLevel();
            break;
          }
          state.currentPuzzle.cells.forEach((cell, index) => {
            cell.rotation = LEVELS[state.currentLevel - 1].cells[index].rotation;
          });
          state.completed = false;
          gameConsole.querySelector(".next-level-button").hidden = true;
          drawPuzzle();
        }
        break;
      case "next":
        if (state.completed && state.currentLevel < LEVELS.length) {
          startLevel(state.currentLevel + 1);
        }
        break;
      default:
        console.error(`Unknown game menu action: ${action}`);
    }
  }

  function resetOperator() {
    const levelLayout = LEVEL_MAP_LAYOUTS[state.currentLevel - 1];
    state.player.x = levelLayout.spawn.x;
    state.player.y = levelLayout.spawn.y;
    state.player.velocityX = 0;
    state.player.velocityY = 0;
    state.player.facingX = 1;
    state.player.facingY = 0;
    state.player.walking = false;
    state.player.stepPhase = 0;
    state.player.footstepTimer = 0;
    state.doors = createLevelDoors(state.currentLevel);
    state.outputChutes = createOutputChutes();
    state.tileMap = buildLevelMap();
    state.nearbyDoorId = null;
    state.outputEffectTimer = 0;
    state.anodeHudTimer = 0;
    state.levelTwoObjectiveTimer = 0;
    state.levelThreeObjectiveTimer = 0;
    state.levelThreeRouteComplete = false;
    state.firstLevelTutorialStage = 0;
    state.thermopileActive = false;
    state.charging = false;
    THERMOPILE_ARRAYS.forEach((array) => {
      array.active = false;
    });
    COOLING_EMBERS.forEach((ember) => {
      ember.active = false;
    });
    state.activeArrayId = null;
    state.nearbyArrayId = null;
    state.chargingArrayId = null;
    state.activeEmberId = null;
    state.nearbyEmberId = null;
    state.chargingEmberId = null;
    state.energyEffectTimer = 0;
    state.arrayEffectTimer = 0;
    state.arrayTransferSinceEffect = 0;
    state.emberEffectTimer = 0;
    state.emberTransferSinceEffect = 0;
    state.energyEffects = [];
    updateOutputHud();
    updateEnergyHud();
    updateLevelThreeObjectives();
  }

  function restartCurrentLevel() {
    if (!state.currentPuzzle) return;
    state.gameState = "playing";
    resultOverlay.hidden = true;
    heldKeys.clear();
    if (state.currentLevel === 1) {
      state.player.energy = 36;
      THERMOPILE_ARRAYS[0].energy = THERMOPILE_ARRAYS[0].capacity;
    } else if (state.currentLevel === 3) {
      state.player.maxEnergy = 80;
      state.player.energy = 52;
      replenishLevelThreeSources();
    } else {
      state.player.maxEnergy = 100;
    }
    state.currentPuzzle.cells.forEach((cell, index) => {
      cell.rotation = LEVELS[state.currentLevel - 1].cells[index].rotation;
    });
    state.completed = false;
    state.paused = false;
    pauseOverlay.hidden = true;
    gameConsole.querySelector(".next-level-button").hidden = true;
    document.querySelector("#level-two-next").hidden = true;
    document.querySelector("#level-three-next").hidden = true;
    document.querySelector("#tutorial-next").hidden = true;
    gameConsole.querySelector(".transfer-button").hidden = true;
    resetOperator();
    if (state.currentLevel === 1) setFirstLevelTutorialStage(0);
    updateLevelTwoObjectives();
    updateLevelThreeObjectives();
    operatorStatus.textContent = "SECTOR RESTARTED — THERMAL ENGINEER READY";
    drawPuzzle();
  }

  function isGameActive() {
    return Boolean(state.currentPuzzle) && !gameConsole.hidden;
  }

  function isPositionBlocked(x, y) {
    if (!state.tileMap || !isMapPositionWalkable(state.tileMap, x, y)) return true;
    if (state.currentLevel === 2) {
      const hazard = getLevelTwoHazardPosition();
      return Math.hypot(x - hazard.x, y - hazard.y)
        <= LEVEL_TWO_HAZARD.radius + Math.max(PLAYER_HALF_WIDTH, PLAYER_HALF_HEIGHT);
    }
    return false;
  }

  function interactWithNearbySystem() {
    const player = state.player;
    const door = findNearbyDoor();

    if (door) {
      if (door.state === "closed") {
        const levelThreeLockReason = state.currentLevel === 3
          ? getLevelThreeDoorLockReason(door)
          : "";
        if (levelThreeLockReason) {
          operatorStatus.textContent = levelThreeLockReason;
          return;
        }
        if (door.requiresOutputBalance && !hasBalancedOutputSupply()) {
          operatorStatus.textContent = getOutputLockReason();
          return;
        }
        if (!spendEnergy(door.energyRequirement, `${door.id} door`, "consume")) return;
        door.state = "opening";
        door.animationProgress = 0;
        door.closeTimer = 0;
        door.openingPulse = 1;
        operatorStatus.textContent = `${door.id} UNLOCKED — ${door.energyRequirement} ENERGY TRANSFERRED · OPENING`;
        playSound("door");
      } else if (door.state === "open") {
        if (isPlayerInsideDoor(door)) {
          operatorStatus.textContent = `${door.id} CANNOT CLOSE WHILE THE ENGINEER IS IN THE DOORWAY`;
          return;
        }
        door.state = "closing";
        door.closeTimer = 0;
        operatorStatus.textContent = `${door.id} CLOSING`;
        playSound("door");
      } else if (door.state === "closing") {
        door.state = "opening";
        door.openingPulse = 1;
        door.closeTimer = 0;
        operatorStatus.textContent = `${door.id} REOPENING`;
        playSound("door");
      } else {
        operatorStatus.textContent = `${door.id} OPENING — PLEASE WAIT`;
      }
      updateEnergyHud();
      return;
    }

    operatorStatus.textContent = "MOVE CLOSE TO A DOOR PANEL TO INTERACT";
  }

  function activateThermopile() {
    const nearbyEmber = findNearbyCoolingEmber();
    if (nearbyEmber) {
      if (nearbyEmber.depleted || nearbyEmber.energy <= 0) {
        operatorStatus.textContent = nearbyEmber.recharging
          ? `EMBER ${nearbyEmber.id} RECHARGING — HARVEST AVAILABLE WHEN RESTORED`
          : nearbyEmber.cooldownRemaining > 0
            ? `EMBER ${nearbyEmber.id} DEPLETED — ${nearbyEmber.cooldownRemaining.toFixed(0)} SEC COOLDOWN`
            : `EMBER ${nearbyEmber.id} DEPLETED — NO ENERGY REMAINS`;
        updateEnergyHud();
        return;
      }

      if (nearbyEmber.active) {
        nearbyEmber.active = false;
        state.activeEmberId = null;
        state.chargingEmberId = null;
        operatorStatus.textContent = `EMBER ${nearbyEmber.id} INACTIVE — PRESS SPACE TO REACTIVATE`;
        playSound("ui", { frequency: 300, duration: 0.16 });
      } else {
        THERMOPILE_ARRAYS.forEach((array) => {
          array.active = false;
        });
        COOLING_EMBERS.forEach((ember) => {
          ember.active = false;
        });
        state.activeArrayId = null;
        state.chargingArrayId = null;
        state.thermopileActive = false;
        nearbyEmber.active = true;
        state.activeEmberId = nearbyEmber.id;
        state.chargingEmberId = null;
        operatorStatus.textContent = `EMBER ${nearbyEmber.id} ACTIVE — WITHIN ${nearbyEmber.collectionRange} RANGE TO HARVEST`;
        playSound("activate");
      }
      updateEnergyHud();
      return;
    }

    const nearbyArray = findNearbyThermopileArray();
    if (nearbyArray) {
      if (isArrayDisabledByAnode(nearbyArray.id)) {
        const lockingAnode = state.outputChutes.find(
          (chute) => chute.anode.overheated && chute.anode.affectedArrayIds.includes(nearbyArray.id),
        )?.anode;
        operatorStatus.textContent = `ARRAY ${nearbyArray.id} OFFLINE — ANODE ${lockingAnode?.id ?? "UNKNOWN"} MUST COOL`;
        return;
      }

      if (nearbyArray.energy <= 0) {
        operatorStatus.textContent = `ARRAY ${nearbyArray.id} DEPLETED — NO STORED ENERGY`;
        return;
      }

      if (nearbyArray.active) {
        nearbyArray.active = false;
        state.activeArrayId = null;
        state.chargingArrayId = null;
        operatorStatus.textContent = `ARRAY ${nearbyArray.id} INACTIVE — PRESS SPACE TO REACTIVATE`;
        playSound("ui", { frequency: 300, duration: 0.16 });
      } else {
        THERMOPILE_ARRAYS.forEach((array) => {
          array.active = false;
        });
        COOLING_EMBERS.forEach((ember) => {
          ember.active = false;
        });
        state.activeEmberId = null;
        state.chargingEmberId = null;
        state.thermopileActive = false;
        nearbyArray.active = true;
        state.activeArrayId = nearbyArray.id;
        state.chargingArrayId = null;
        operatorStatus.textContent = `ARRAY ${nearbyArray.id} ACTIVE — STAY WITHIN ${nearbyArray.collectionRange} RANGE TO CHARGE`;
        playSound("activate");
      }
      updateEnergyHud();
      return;
    }

    const distance = Math.hypot(state.player.x - 550, state.player.y - 285);
    if (distance > 235) {
      operatorStatus.textContent = "THERMOPILE OUT OF RANGE — APPROACH THE CORE";
      return;
    }

    if (!state.thermopileActive && !spendEnergy(THERMOPILE_STARTUP_COST, "thermopile startup", "consume")) {
      return;
    }
    THERMOPILE_ARRAYS.forEach((array) => {
      array.active = false;
    });
    COOLING_EMBERS.forEach((ember) => {
      ember.active = false;
    });
    state.activeArrayId = null;
    state.chargingArrayId = null;
    state.activeEmberId = null;
    state.chargingEmberId = null;
    state.thermopileActive = !state.thermopileActive;
    updateEnergyHud();
    operatorStatus.textContent = state.thermopileActive
      ? `THERMOPILE ACTIVATED — ${THERMOPILE_STARTUP_COST} ENERGY STARTUP`
      : "THERMOPILE STANDBY — CORE STABILIZED";
    playSound(state.thermopileActive ? "activate" : "ui", {
      frequency: 300,
      duration: 0.2,
    });
  }

  function setPaused(paused) {
    if (!isGameActive()) return;
    if (state.gameState !== "playing" && state.gameState !== "paused") return;
    state.paused = paused;
    state.gameState = paused ? "paused" : "playing";
    pauseOverlay.hidden = !paused;
    if (paused) {
      heldKeys.clear();
      state.player.velocityX = 0;
      state.player.velocityY = 0;
      state.player.walking = false;
    }
  }

  function handleKeyboardDown(event) {
    if (!isGameActive()) return;

    const movementCode = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(event.code);
    if (movementCode) event.preventDefault();

    if (event.code === "Escape") {
      event.preventDefault();
      if (state.gameState === "playing") setPaused(true);
      else if (state.gameState === "paused") setPaused(false);
      return;
    }

    if (event.code === "KeyR") {
      if (!event.repeat) restartCurrentLevel();
      return;
    }
    if (state.gameState !== "playing") return;

    const actionKeys = ["KeyE", "Space"];
    if (actionKeys.includes(event.code) && event.repeat) return;

    if (event.code === "KeyE") {
      interactWithNearbySystem();
    } else if (event.code === "Space") {
      activateThermopile();
    } else if (["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowLeft", "ArrowDown", "ArrowRight"].includes(event.code)) {
      heldKeys.add(event.code);
    }
  }

  function handleKeyboardUp(event) {
    heldKeys.delete(event.code);
  }

  function updateOperator(deltaTime) {
    if (!isGameActive() || state.paused) return;

    const player = state.player;
    const up = heldKeys.has("KeyW") || heldKeys.has("ArrowUp");
    const down = heldKeys.has("KeyS") || heldKeys.has("ArrowDown");
    const left = heldKeys.has("KeyA") || heldKeys.has("ArrowLeft");
    const right = heldKeys.has("KeyD") || heldKeys.has("ArrowRight");
    let inputX = Number(right) - Number(left);
    let inputY = Number(down) - Number(up);
    const inputLength = Math.hypot(inputX, inputY);

    if (inputLength) {
      inputX /= inputLength;
      inputY /= inputLength;
      player.facingX = inputX;
      player.facingY = inputY;
    }

    const response = Math.min(1, deltaTime * 13);
    player.velocityX += (inputX * PLAYER_SPEED - player.velocityX) * response;
    player.velocityY += (inputY * PLAYER_SPEED - player.velocityY) * response;
    if (!inputLength && Math.abs(player.velocityX) < 1) player.velocityX = 0;
    if (!inputLength && Math.abs(player.velocityY) < 1) player.velocityY = 0;

    const moveX = player.velocityX * deltaTime;
    const moveY = player.velocityY * deltaTime;
    if (!isPositionBlocked(player.x + moveX, player.y)) {
      player.x += moveX;
    } else {
      player.velocityX = 0;
    }
    if (!isPositionBlocked(player.x, player.y + moveY)) {
      player.y += moveY;
    } else {
      player.velocityY = 0;
    }

    player.walking = Math.hypot(player.velocityX, player.velocityY) > 12;
    if (player.walking) {
      player.stepPhase += deltaTime * 11;
      player.footstepTimer -= deltaTime;
      if (player.footstepTimer <= 0) {
        playSound("step");
        player.footstepTimer = 0.38;
      }
    } else {
      player.footstepTimer = Math.min(player.footstepTimer, 0.1);
    }
  }

  function roundedRect(x, y, width, height, radius, fill, stroke) {
    context.beginPath();
    context.roundRect(x, y, width, height, radius);
    if (fill) {
      context.fillStyle = fill;
      context.fill();
    }
    if (stroke) {
      context.strokeStyle = stroke;
      context.stroke();
    }
  }

  function drawText(text, x, y, size, color, options = {}) {
    context.save();
    context.font = `${options.weight || 500} ${size}px "Segoe UI", sans-serif`;
    context.fillStyle = color;
    context.textAlign = options.align || "left";
    context.textBaseline = options.baseline || "middle";
    if (options.spacing && "letterSpacing" in context) {
      context.letterSpacing = `${options.spacing}px`;
    }
    context.fillText(text, x, y);
    context.restore();
  }

  function drawGlowLine(points, color, width = 2, blur = 14) {
    context.save();
    context.beginPath();
    context.moveTo(points[0][0], points[0][1]);
    for (let index = 1; index < points.length; index += 1) {
      context.lineTo(points[index][0], points[index][1]);
    }
    context.lineCap = "round";
    context.lineJoin = "round";
    context.strokeStyle = color;
    context.lineWidth = width;
    context.shadowColor = color;
    context.shadowBlur = blur;
    context.stroke();
    context.restore();
  }

  function drawPanel(x, y, width, height, label, accent = "#53dce8") {
    roundedRect(x, y, width, height, 8, "#101d25", "#29424a");
    context.fillStyle = accent;
    context.fillRect(x + 13, y + 13, 3, 12);
    drawText(label, x + 24, y + 19, 9, "#a9c2c5", { weight: 650, spacing: 1.2 });
  }

  function drawBackground() {
    const background = context.createLinearGradient(0, 0, 0, DESIGN_HEIGHT);
    background.addColorStop(0, "#101e27");
    background.addColorStop(0.55, "#0b151c");
    background.addColorStop(1, "#080e13");
    context.fillStyle = background;
    context.fillRect(0, 0, DESIGN_WIDTH, DESIGN_HEIGHT);

    const atmosphere = context.createRadialGradient(550, 310, 35, 550, 310, 500);
    atmosphere.addColorStop(0, "rgb(24 92 103 / 22%)");
    atmosphere.addColorStop(1, "rgb(5 12 17 / 0%)");
    context.fillStyle = atmosphere;
    context.fillRect(0, 0, DESIGN_WIDTH, DESIGN_HEIGHT);

    context.strokeStyle = "rgb(87 142 151 / 7%)";
    context.lineWidth = 1;
    for (let x = 25; x < DESIGN_WIDTH; x += 38) {
      context.beginPath();
      context.moveTo(x, 82);
      context.lineTo(x, 523);
      context.stroke();
    }
    for (let y = 100; y < 523; y += 38) {
      context.beginPath();
      context.moveTo(20, y);
      context.lineTo(DESIGN_WIDTH - 20, y);
      context.stroke();
    }
  }

  function drawInterface() {
    roundedRect(18, 15, 1064, 54, 7, "#0b151b", "#29424a");
    context.fillStyle = "#69e7ef";
    context.shadowColor = "#48dce8";
    context.shadowBlur = 12;
    context.fillRect(34, 31, 3, 22);
    context.shadowBlur = 0;
    drawText("THERMOPILE", 49, 36, 11, "#dcebed", { weight: 700, spacing: 1.8 });
    drawText("RESEARCH LAB  /  07", 49, 51, 8, "#637e84", { spacing: 1.3 });

    context.strokeStyle = "#263a41";
    context.beginPath();
    context.moveTo(228, 27);
    context.lineTo(228, 57);
    context.stroke();
    const sectorLabel = state.currentLevel === 1
      ? ["TRAINING LAB  /  EASY", "AUXILIARY EXIT EXERCISE"]
      : state.currentLevel === 2
        ? ["DUAL CHUTE CHALLENGE  /  MEDIUM", "MULTI-ROOM DISTRIBUTION EXERCISE"]
        : state.currentLevel === 3
          ? ["THE CRITICAL GLOW  /  HARD", "FINAL THERMAL CONTAINMENT"]
          : ["CONTAINMENT CHAMBER", "THERMAL ROUTING EXERCISE"];
    drawText(sectorLabel[0], 251, 36, 9, "#9bb6ba", { weight: 650, spacing: 1.3 });
    drawText(sectorLabel[1], 251, 51, 8, "#61777d", { spacing: 1 });

    roundedRect(903, 27, 154, 28, 4, "#10241f", "#285046");
    context.fillStyle = "#5ef0b6";
    context.shadowColor = "#5ef0b6";
    context.shadowBlur = 9;
    context.beginPath();
    context.arc(918, 41, 3, 0, Math.PI * 2);
    context.fill();
    context.shadowBlur = 0;
    drawText("SYSTEMS NOMINAL", 929, 41, 8, "#a2d9c3", { weight: 650, spacing: 0.7 });
  }

  function drawRoom() {
    if (state.currentLevel === 2) {
      drawDualChuteRooms();
      return;
    }
    if (state.currentLevel === 3) {
      drawCriticalGlowRooms();
      return;
    }

    context.fillStyle = "#101b21";
    context.beginPath();
    context.moveTo(34, 105);
    context.lineTo(1066, 105);
    context.lineTo(1066, 446);
    context.lineTo(34, 446);
    context.closePath();
    context.fill();
    context.strokeStyle = "#243941";
    context.stroke();

    const windowGradient = context.createLinearGradient(370, 120, 730, 390);
    windowGradient.addColorStop(0, "#142b33");
    windowGradient.addColorStop(0.58, "#10262d");
    windowGradient.addColorStop(1, "#111b22");
    roundedRect(365, 121, 370, 268, 5, windowGradient, "#36545a");
    context.save();
    context.beginPath();
    context.roundRect(366, 122, 368, 266, 4);
    context.clip();

    const glow = context.createRadialGradient(550, 270, 8, 550, 270, 175);
    glow.addColorStop(0, "rgb(42 174 181 / 20%)");
    glow.addColorStop(1, "rgb(10 25 31 / 0%)");
    context.fillStyle = glow;
    context.fillRect(365, 121, 370, 268);

    context.strokeStyle = "rgb(100 191 195 / 13%)";
    context.lineWidth = 1;
    for (let i = 0; i < 7; i += 1) {
      context.beginPath();
      context.moveTo(378 + i * 58, 130);
      context.lineTo(378 + i * 58, 382);
      context.stroke();
    }
    context.beginPath();
    context.moveTo(370, 245);
    context.lineTo(730, 245);
    context.stroke();

    for (let i = 0; i < 8; i += 1) {
      const x = 398 + ((i * 83) % 310);
      const y = 155 + ((i * 47) % 190);
      context.fillStyle = i % 3 === 0 ? "#ff8c53" : "#62dbe2";
      context.globalAlpha = 0.42 + Math.sin(state.elapsed * 1.5 + i) * 0.18;
      context.beginPath();
      context.arc(x, y, i % 3 === 0 ? 2 : 1.3, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
    context.restore();

    for (let x = 51; x < 1050; x += 65) {
      roundedRect(x, 113, 42, 4, 2, x % 2 ? "#38737a" : "#9c603b");
      context.save();
      context.shadowColor = x % 2 ? "#3bd6e3" : "#fb8152";
      context.shadowBlur = 10;
      context.fillStyle = x % 2 ? "#4bcbd4" : "#ea8353";
      context.fillRect(x, 113, 42, 2);
      context.restore();
    }

    function drawCriticalGlowRooms() {
      const atmosphere = context.createRadialGradient(575, 280, 20, 575, 280, 520);
      atmosphere.addColorStop(0, "rgb(135 32 35 / 29%)");
      atmosphere.addColorStop(0.55, "rgb(91 28 31 / 14%)");
      atmosphere.addColorStop(1, "rgb(7 11 15 / 0%)");
      context.fillStyle = atmosphere;
      context.fillRect(0, 0, DESIGN_WIDTH, DESIGN_HEIGHT);

      context.fillStyle = "#15191e";
      context.fillRect(34, 105, 1032, 341);
      context.strokeStyle = "#59363a";
      context.strokeRect(34, 105, 1032, 341);

      const rooms = [
        { x: 45, width: 225, label: "01 · OUTER CONTAINMENT", accent: "#56d9df" },
        { x: 300, width: 360, label: "02 · FILAMENT VAULT", accent: "#ff9f59" },
        { x: 690, width: 165, label: "03 · ANODE GALLERY", accent: "#ff5960" },
        { x: 885, width: 170, label: "04 · FINAL EXTRACTION", accent: "#7ce8c9" },
      ];
      rooms.forEach((room, index) => {
        const gradient = context.createLinearGradient(room.x, 120, room.x, 411);
        gradient.addColorStop(0, index === 1 ? "#281c20" : "#182025");
        gradient.addColorStop(0.58, "#11191e");
        gradient.addColorStop(1, "#0b1217");
        roundedRect(room.x, 121, room.width, 290, 4, gradient, "#49363b");
        context.save();
        context.globalAlpha = 0.21;
        context.strokeStyle = room.accent;
        for (let x = room.x + 12; x < room.x + room.width; x += 34) {
          context.beginPath();
          context.moveTo(x, 167);
          context.lineTo(x, 403);
          context.stroke();
        }
        for (let y = 184; y < 400; y += 52) {
          context.beginPath();
          context.moveTo(room.x + 5, y);
          context.lineTo(room.x + room.width - 5, y);
          context.stroke();
        }
        context.restore();
        drawPanel(room.x + 9, 133, room.width - 18, 27, room.label, room.accent);
      });

      const hazardFlash = Math.sin(state.elapsed * 2.4) > 0.2;
      [285, 690, 870].forEach((x, index) => {
        context.fillStyle = "#251c20";
        context.fillRect(x - 9, 105, 18, 326);
        context.fillStyle = index === 2 && hazardFlash ? "#b84349" : "#594047";
        context.fillRect(x - 2, 105, 4, 326);
        context.save();
        context.shadowColor = index === 2 && hazardFlash ? "#ff4f59" : "#d67e55";
        context.shadowBlur = index === 2 ? 14 : 8;
        context.fillStyle = index === 2 && hazardFlash ? "#ff5a62" : "#db9060";
        context.fillRect(x - 7, 414, 14, 4);
        context.restore();
      });

      context.fillStyle = "#0a1015";
      context.beginPath();
      context.moveTo(35, 430);
      context.lineTo(1065, 430);
      context.lineTo(1090, 594);
      context.lineTo(10, 594);
      context.closePath();
      context.fill();
      context.strokeStyle = "#55363b";
      context.stroke();
      for (let x = -100; x < 1250; x += 90) {
        context.strokeStyle = "rgb(184 95 76 / 18%)";
        context.beginPath();
        context.moveTo(550, 430);
        context.lineTo(x, 594);
        context.stroke();
      }
      for (let y = 466; y < 594; y += 32) {
        context.strokeStyle = "rgb(112 115 119 / 16%)";
        context.beginPath();
        context.moveTo(14, y);
        context.lineTo(1086, y);
        context.stroke();
      }

      const corePulse = 0.7 + (Math.sin(state.elapsed * 3.8) + 1) * 0.13;
      context.save();
      context.globalAlpha = corePulse;
      context.fillStyle = "rgb(255 60 59 / 12%)";
      context.shadowColor = "#ff3037";
      context.shadowBlur = 32;
      context.beginPath();
      context.ellipse(552, 285, 220, 110, 0, 0, Math.PI * 2);
      context.fill();
      context.restore();
      drawGlowLine([[282, 286], [398, 286], [455, 251], [500, 251]], "#ff794c", 2, 17);
      drawGlowLine([[600, 251], [650, 251], [705, 286], [874, 286]], "#fc625b", 2, 18);
      drawGlowLine([[711, 310], [832, 310], [874, 286]], "#66dce2", 1.5, 13);

      for (let index = 0; index < 14; index += 1) {
        const x = 340 + ((index * 71 + state.elapsed * (index % 2 ? 10 : -7)) % 420);
        const y = 177 + (index * 37) % 192;
        const color = index % 3 === 0 ? "#ff594f" : "#ffbc72";
        context.save();
        context.globalAlpha = 0.3 + (Math.sin(state.elapsed * 2.5 + index) + 1) * 0.2;
        context.fillStyle = color;
        context.shadowColor = color;
        context.shadowBlur = 9;
        context.beginPath();
        context.arc(x, y, index % 4 === 0 ? 2 : 1.2, 0, Math.PI * 2);
        context.fill();
        context.restore();
      }

      drawText("ANODE WARNING · KEEP EACH FEED AT OR BELOW 4 U/S", 770, 398, 5.5, "#ff8c70", {
        weight: 700,
        align: "center",
        spacing: 0.35,
      });
      for (let x = 51; x < 1050; x += 65) {
        const isRed = x > 630 && x < 920 && hazardFlash;
        roundedRect(x, 113, 42, 4, 2, isRed ? "#a94343" : x % 2 ? "#38737a" : "#9c603b");
        context.save();
        context.shadowColor = isRed ? "#ff454b" : x % 2 ? "#3bd6e3" : "#fb8152";
        context.shadowBlur = isRed ? 16 : 9;
        context.fillStyle = isRed ? "#ff5c60" : x % 2 ? "#4bcbd4" : "#ea8353";
        context.fillRect(x, 113, 42, 2);
        context.restore();
      }
    }

    context.fillStyle = "#0b1318";
    context.beginPath();
    context.moveTo(35, 430);
    context.lineTo(1065, 430);
    context.lineTo(1090, 594);
    context.lineTo(10, 594);
    context.closePath();
    context.fill();
    context.strokeStyle = "#22373e";
    context.stroke();
    context.strokeStyle = "rgb(63 119 126 / 18%)";
    for (let x = -100; x < 1250; x += 100) {
      context.beginPath();
      context.moveTo(550, 430);
      context.lineTo(x, 594);
      context.stroke();
    }
    for (let y = 466; y < 594; y += 32) {
      context.beginPath();
      context.moveTo(14, y);
      context.lineTo(1086, y);
      context.stroke();
    }

    drawPanel(40, 128, 203, 29, "COOLANT INTAKE", "#58dce8");
    drawPanel(857, 128, 203, 29, "THERMAL CONTROL", "#ff8a50");
  }

  function drawDualChuteRooms() {
    context.fillStyle = "#101b21";
    context.fillRect(34, 105, 1032, 341);
    context.strokeStyle = "#243941";
    context.strokeRect(34, 105, 1032, 341);

    const rooms = [
      { x: 45, width: 295, label: "01 · INTAKE BAY", color: "#51d5df" },
      { x: 365, width: 425, label: "02 · DISTRIBUTION LAB", color: "#ffb36b" },
      { x: 825, width: 230, label: "03 · EXTRACTION", color: "#69eccd" },
    ];
    rooms.forEach((room, index) => {
      const gradient = context.createLinearGradient(room.x, 122, room.x, 408);
      gradient.addColorStop(0, index === 1 ? "#14262c" : "#122128");
      gradient.addColorStop(1, "#0b161c");
      roundedRect(room.x, 122, room.width, 286, 4, gradient, "#2d454c");
      context.save();
      context.globalAlpha = 0.18;
      context.strokeStyle = room.color;
      for (let x = room.x + 14; x < room.x + room.width; x += 38) {
        context.beginPath();
        context.moveTo(x, 164);
        context.lineTo(x, 394);
        context.stroke();
      }
      context.restore();
      drawPanel(room.x + 12, 135, room.width - 24, 28, room.label, room.color);
    });

    [350, 810].forEach((x) => {
      context.fillStyle = "#192a30";
      context.fillRect(x - 9, 105, 18, 326);
      context.fillStyle = "#39535a";
      context.fillRect(x - 2, 105, 4, 326);
      context.fillStyle = "rgb(80 215 222 / 36%)";
      context.fillRect(x - 8, 412, 16, 5);
    });

    context.fillStyle = "#0b1318";
    context.beginPath();
    context.moveTo(35, 430);
    context.lineTo(1065, 430);
    context.lineTo(1090, 594);
    context.lineTo(10, 594);
    context.closePath();
    context.fill();
    context.strokeStyle = "#22373e";
    context.stroke();
    for (let y = 466; y < 594; y += 32) {
      context.strokeStyle = "rgb(63 119 126 / 18%)";
      context.beginPath();
      context.moveTo(14, y);
      context.lineTo(1086, y);
      context.stroke();
    }
    [350, 810].forEach((x) => {
      context.strokeStyle = "rgb(90 160 166 / 28%)";
      context.beginPath();
      context.moveTo(x, 430);
      context.lineTo(x, 594);
      context.stroke();
    });
    drawText("THERMAL TRANSFER LANE", 570, 481, 6, "#58777d", {
      weight: 650,
      align: "center",
      spacing: 1.1,
    });
    const hazard = getLevelTwoHazardPosition();
    drawGlowLine(
      [[LEVEL_TWO_HAZARD.minX, LEVEL_TWO_HAZARD.y], [LEVEL_TWO_HAZARD.maxX, LEVEL_TWO_HAZARD.y]],
      "rgb(255 100 74 / 22%)",
      2,
      8,
    );
    drawText("MOVING COOLANT ARC · CROSS BELOW THE MARKED RAIL", 580, 532, 5.5, "#a85d52", {
      weight: 650,
      align: "center",
      spacing: 0.45,
    });
    context.save();
    context.globalAlpha = 0.28;
    context.fillStyle = "#ff745c";
    context.beginPath();
    context.arc(hazard.x, hazard.y, 27, 0, Math.PI * 2);
    context.fill();
    context.restore();

    for (let x = 51; x < 1050; x += 65) {
      roundedRect(x, 113, 42, 4, 2, x % 2 ? "#38737a" : "#9c603b");
      context.save();
      context.shadowColor = x % 2 ? "#3bd6e3" : "#fb8152";
      context.shadowBlur = 10;
      context.fillStyle = x % 2 ? "#4bcbd4" : "#ea8353";
      context.fillRect(x, 113, 42, 2);
      context.restore();
    }
  }

  function drawThermalParticles() {
    const particleCount = state.visualEffectsEnabled ? 34 : 8;
    for (let group = 0; group < 4; group += 1) {
      const color = group === 0 ? "#ff9a5c" : "#62dfe4";
      context.save();
      context.globalAlpha = 0.5;
      context.fillStyle = color;
      context.shadowColor = color;
      context.shadowBlur = 8;
      context.beginPath();
      for (let index = group; index < particleCount; index += 4) {
        const speed = 5 + (index % 5) * 2;
        const x = 35 + ((index * 97 + state.elapsed * speed) % 1030);
        const y = 132 + ((index * 61 + Math.sin(state.elapsed * 0.7 + index) * 15) % 282);
        context.moveTo(x + (group === 0 ? 1.7 : 1.2), y);
        context.arc(x, y, group === 0 ? 1.7 : 1.2, 0, Math.PI * 2);
      }
      context.fill();
      context.restore();
    }
  }

  function drawEquipment() {
    if (state.currentLevel === 2) {
      drawDualChuteEquipment();
      return;
    }
    if (state.currentLevel === 3) {
      drawCriticalGlowEquipment();
      return;
    }

    drawPanel(68, 195, 205, 184, "CRYO-COIL  /  A-01");
    roundedRect(83, 231, 175, 117, 5, "#0a141a", "#243d45");
    const coil = context.createLinearGradient(90, 240, 250, 338);
    coil.addColorStop(0, "#173841");
    coil.addColorStop(0.5, "#10252d");
    coil.addColorStop(1, "#0a171e");
    roundedRect(91, 240, 159, 99, 4, coil, "#31525a");

    for (let i = 0; i < 5; i += 1) {
      context.beginPath();
      context.ellipse(111 + i * 28, 289, 10, 35, 0, 0, Math.PI * 2);
      context.strokeStyle = i % 2 ? "#4bcbd5" : "#82eff1";
      context.lineWidth = 2;
      context.shadowColor = "#43d7e2";
      context.shadowBlur = 12;
      context.stroke();
      context.shadowBlur = 0;
    }
    drawText("−196°", 169, 247, 10, "#d8f8f6", { weight: 650, align: "center" });
    drawText("LIQUID NITROGEN", 169, 333, 7, "#67979c", { weight: 650, align: "center", spacing: 1.2 });

    drawPanel(827, 195, 205, 184, "ENERGY MATRIX  /  B-04", "#ff8951");
    roundedRect(842, 231, 175, 117, 5, "#0a141a", "#243d45");
    roundedRect(853, 241, 153, 85, 3, "#0d2026", "#23434a");
    const graph = [[861, 302], [879, 286], [896, 292], [914, 266], [932, 275], [949, 255], [968, 263], [996, 248]];
    drawGlowLine(graph, "#ff9452", 2, 10);
    context.fillStyle = "rgb(255 138 77 / 10%)";
    context.beginPath();
    context.moveTo(861, 303);
    graph.forEach(([x, y]) => context.lineTo(x, y));
    context.lineTo(996, 317);
    context.lineTo(861, 317);
    context.closePath();
    context.fill();
    drawText("THERMAL OUTPUT", 861, 336, 7, "#719096", { weight: 650, spacing: 1 });

    for (let i = 0; i < 3; i += 1) {
      roundedRect(96 + i * 58, 363, 42, 5, 2, "#223b42");
      roundedRect(96 + i * 58, 363, 25 + i * 5, 5, 2, i === 2 ? "#f6874c" : "#42c5d0");
    }
    drawText("POWER", 96, 357, 7, "#718a8e", { spacing: 1 });
    drawText("STABILITY", 154, 357, 7, "#718a8e", { spacing: 1 });
    drawText("LOAD", 212, 357, 7, "#718a8e", { spacing: 1 });
  }

  function drawDualChuteEquipment() {
    drawPanel(60, 190, 245, 188, "INTAKE ARRAY  /  A-01");
    roundedRect(77, 228, 211, 112, 5, "#0a141a", "#243d45");
    for (let index = 0; index < 6; index += 1) {
      const x = 96 + index * 34;
      context.save();
      context.shadowColor = "#53dce5";
      context.shadowBlur = 12;
      context.strokeStyle = index % 2 ? "#4bcbd5" : "#82eff1";
      context.lineWidth = 2;
      context.beginPath();
      context.ellipse(x, 281, 10, 37, 0, 0, Math.PI * 2);
      context.stroke();
      context.restore();
    }
    drawText("THERMAL RESERVE", 182, 324, 7, "#67979c", { weight: 650, align: "center", spacing: 1.1 });

    drawPanel(387, 190, 390, 188, "DUAL OUTPUT DISTRIBUTOR", "#ffad62");
    roundedRect(404, 228, 356, 112, 5, "#0a141a", "#243d45");
    drawGlowLine([[428, 286], [503, 286], [548, 254]], "#ffad62", 3, 12);
    drawGlowLine([[548, 254], [628, 254], [676, 286], [736, 286]], "#62dbe2", 3, 12);
    context.save();
    context.shadowColor = "#ffd394";
    context.shadowBlur = 22;
    context.fillStyle = "#ffd394";
    context.beginPath();
    context.arc(548, 254, 7, 0, Math.PI * 2);
    context.fill();
    context.restore();
    drawText("A", 511, 307, 10, "#ffb76d", { weight: 750, align: "center" });
    drawText("B", 678, 307, 10, "#76e5ec", { weight: 750, align: "center" });
    drawText("50 / 50 TARGET", 583, 328, 7, "#b8c9c3", { weight: 700, align: "center", spacing: 0.8 });

    drawPanel(850, 190, 190, 188, "EXTRACTION AIRLOCK", "#68e9ca");
    roundedRect(870, 233, 150, 100, 4, "#0a141a", "#243d45");
    for (let index = 0; index < 5; index += 1) {
      const color = index < 3 ? "#57d9d7" : "#ff9d5a";
      roundedRect(884 + index * 25, 251, 12, 64, 3, "#14272c", color);
      roundedRect(888 + index * 25, 257, 4, 52, 2, color);
    }
    drawText("D-02 / PORTAL", 945, 350, 7, "#86d9c8", { weight: 650, align: "center", spacing: 0.8 });
  }

  function drawCriticalGlowEquipment() {
    drawPanel(62, 187, 190, 186, "RESERVE BANK  /  A-01");
    roundedRect(77, 225, 160, 115, 5, "#10171b", "#593f3d");
    for (let index = 0; index < 5; index += 1) {
      const x = 95 + index * 30;
      context.save();
      context.shadowColor = "#65dce4";
      context.shadowBlur = 12;
      context.strokeStyle = index % 2 ? "#50cbd5" : "#b2f6ec";
      context.lineWidth = 2;
      context.beginPath();
      context.ellipse(x, 281, 9, 36, 0, 0, Math.PI * 2);
      context.stroke();
      context.restore();
    }
    drawText("LIMITED RESERVE", 157, 326, 7, "#93a5a0", { weight: 700, align: "center", spacing: 0.8 });

    drawPanel(312, 187, 335, 186, "CRITICAL CORE  /  C-09", "#ff6559");
    roundedRect(330, 225, 299, 112, 5, "#0d1418", "#70403b");
    const corePulse = 0.8 + (Math.sin(state.elapsed * 4.2) + 1) * 0.12;
    context.save();
    context.translate(480, 281);
    context.scale(corePulse, corePulse);
    context.shadowColor = "#ff473f";
    context.shadowBlur = 26;
    const core = context.createRadialGradient(0, -4, 2, 0, 0, 43);
    core.addColorStop(0, "#fff3c8");
    core.addColorStop(0.18, "#ffbd68");
    core.addColorStop(0.55, "#ff513d");
    core.addColorStop(1, "rgb(143 37 42 / 10%)");
    context.fillStyle = core;
    context.beginPath();
    context.arc(0, 0, 42, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = "#ffb56f";
    context.lineWidth = 1.5;
    context.beginPath();
    context.arc(0, 0, 52 + Math.sin(state.elapsed * 6) * 4, 0, Math.PI * 2);
    context.stroke();
    context.restore();
    drawText("C-09", 480, 284, 8, "#fff0cf", { weight: 800, align: "center", spacing: 1.4 });
    drawGlowLine([[392, 285], [433, 285]], "#ffad62", 2, 10);
    drawGlowLine([[528, 285], [591, 285]], "#ff665e", 2, 12);
    drawText("TRANSFER ROUTE / 10 U", 480, 326, 6, "#e5a078", { weight: 700, align: "center", spacing: 0.7 });

    drawPanel(706, 187, 330, 186, "GLASS ANODE GALLERY  /  GA-01 · GA-02", "#ff575b");
    roundedRect(723, 225, 296, 112, 5, "#101416", "#59383b");
    state.outputChutes.forEach((chute, index) => {
      const x = 805 + index * 135;
      const temperature = chute.anode.temperature;
      const red = chute.anode.overheated || temperature >= chute.anode.warningTemperature;
      const color = red ? "#ff4b52" : index === 0 ? "#ffae67" : "#66dce5";
      const glow = 8 + Math.max(0, temperature - 30) * 0.18 + (red ? Math.sin(state.elapsed * 10) * 6 : 0);
      context.save();
      context.shadowColor = color;
      context.shadowBlur = glow;
      roundedRect(x - 15, 244, 30, 72, 10, "rgb(137 188 186 / 14%)", color);
      context.fillStyle = color;
      context.globalAlpha = 0.28 + Math.min(0.6, (temperature - 30) / 100);
      roundedRect(x - 7, 302 - Math.min(42, (temperature - 30) * 0.6), 14, Math.min(42, 8 + (temperature - 30) * 0.6), 5, color);
      context.restore();
      drawText(`${chute.anode.id}  ${Math.floor(temperature)}°C`, x, 326, 6, color, {
        weight: 750,
        align: "center",
        spacing: 0.45,
      });
    });
  }

  function drawThermopile() {
    if (state.currentLevel === 3) {
      drawCriticalGlowCore();
      return;
    }
    if (state.currentLevel === 2) return;
    const centerX = 550;
    const centerY = 285;
    const pulse = 1 + Math.sin(state.elapsed * 2.4) * 0.025;

    drawGlowLine([[273, 292], [367, 292], [411, 250], [465, 250]], "#42d5df", 2, 16);
    drawGlowLine([[635, 250], [690, 250], [734, 292], [827, 292]], "#ff8950", 2, 16);
    drawGlowLine([[550, 157], [550, 193]], "#f5a34f", 2, 13);
    drawGlowLine([[550, 377], [550, 420]], "#50dce4", 2, 13);

    context.save();
    context.translate(centerX, centerY);
    context.scale(pulse, pulse);
    context.shadowColor = "#47dce5";
    context.shadowBlur = 24;
    context.strokeStyle = "rgb(73 218 229 / 50%)";
    context.lineWidth = 1;
    context.beginPath();
    context.arc(0, 0, 104, 0, Math.PI * 2);
    context.stroke();
    context.shadowBlur = 0;
    context.strokeStyle = "#3e7880";
    context.setLineDash([3, 7]);
    context.beginPath();
    context.arc(0, 0, 95, 0, Math.PI * 2);
    context.stroke();
    context.setLineDash([]);

    const coreGradient = context.createRadialGradient(0, -6, 4, 0, 0, 76);
    coreGradient.addColorStop(0, "#fff1bd");
    coreGradient.addColorStop(0.12, state.thermopileActive ? "#fff08a" : "#ffc16b");
    coreGradient.addColorStop(0.34, state.thermopileActive ? "#ffb13f" : "#ff7347");
    coreGradient.addColorStop(0.68, state.thermopileActive ? "#db4a31" : "#a63c38");
    coreGradient.addColorStop(1, "#2a2029");
    context.shadowColor = state.thermopileActive ? "#ffc747" : "#ff7445";
    context.shadowBlur = state.thermopileActive ? 48 : 34;
    context.fillStyle = coreGradient;
    context.beginPath();
    context.arc(0, 0, 71, 0, Math.PI * 2);
    context.fill();
    context.shadowBlur = 0;

    context.strokeStyle = "rgb(255 219 152 / 70%)";
    context.lineWidth = 1;
    context.beginPath();
    context.arc(0, 0, 80, 0, Math.PI * 2);
    context.stroke();
    if (state.thermopileActive) {
      context.strokeStyle = "rgb(255 201 95 / 72%)";
      context.lineWidth = 2;
      context.beginPath();
      context.arc(0, 0, 88 + Math.sin(state.elapsed * 5) * 3, 0, Math.PI * 2);
      context.stroke();
    }

    const filamentColor = "#ffe6b0";
    context.save();
    context.shadowColor = "#fff3c6";
    context.shadowBlur = 13;
    context.strokeStyle = filamentColor;
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(-44, 0);
    context.lineTo(-17, -30);
    context.lineTo(15, 28);
    context.lineTo(44, -3);
    context.stroke();
    context.restore();
    context.restore();

    const nodes = [
      [412, 250, "#54e2ea"],
      [690, 250, "#ff9456"],
      [367, 292, "#55dce4"],
      [734, 292, "#ff8850"],
    ];
    nodes.forEach(([x, y, color]) => {
      context.save();
      context.fillStyle = "#0b151a";
      context.strokeStyle = color;
      context.lineWidth = 2;
      context.shadowColor = color;
      context.shadowBlur = 12;
      context.beginPath();
      context.arc(x, y, 6, 0, Math.PI * 2);
      context.fill();
      context.stroke();
      context.restore();
    });

    drawText("FILAMENT CORE", centerX, 178, 8, "#d1a878", { weight: 650, align: "center", spacing: 1.5 });
    drawText("THERMAL TRANSFER", centerX, 402, 8, "#70969a", { weight: 600, align: "center", spacing: 1.5 });
    drawText("01", 550, 441, 7, "#91afb0", { weight: 700, align: "center", spacing: 1 });

    roundedRect(444, 423, 212, 31, 4, "#101c21", "#30494d");
    context.fillStyle = "#ff944e";
    context.shadowColor = "#ff7445";
    context.shadowBlur = 10;
    context.beginPath();
    context.arc(460, 438, 3, 0, Math.PI * 2);
    context.fill();
    context.shadowBlur = 0;
    drawText("CORE TEMP", 471, 438, 7, "#809a9c", { weight: 650, spacing: 0.8 });
    drawText("842 K", 637, 438, 10, "#ffd2a0", { weight: 700, align: "right", spacing: 0.8 });
  }

  function drawCriticalGlowCore() {
    const pulse = 1 + Math.sin(state.elapsed * 2.8) * 0.035;
    context.save();
    context.translate(550, 282);
    context.rotate(state.elapsed * 0.08);
    context.scale(pulse, pulse);
    context.strokeStyle = "rgb(255 104 83 / 48%)";
    context.lineWidth = 1.5;
    context.shadowColor = "#ff4c42";
    context.shadowBlur = 24;
    context.beginPath();
    context.ellipse(0, 0, 136, 71, 0, 0, Math.PI * 2);
    context.stroke();
    context.rotate(-state.elapsed * 0.18);
    context.setLineDash([6, 9]);
    context.strokeStyle = "rgb(255 190 120 / 48%)";
    context.beginPath();
    context.ellipse(0, 0, 114, 94, 0, 0, Math.PI * 2);
    context.stroke();
    context.setLineDash([]);
    context.restore();

    const core = context.createRadialGradient(550, 278, 3, 550, 282, 91);
    core.addColorStop(0, "#fff5d5");
    core.addColorStop(0.09, "#ffe09b");
    core.addColorStop(0.28, state.levelThreeRouteComplete ? "#ffe065" : "#ffad55");
    core.addColorStop(0.57, "#ec4d3e");
    core.addColorStop(1, "rgb(111 32 41 / 0%)");
    context.save();
    context.shadowColor = state.levelThreeRouteComplete ? "#ffd45b" : "#ff413c";
    context.shadowBlur = state.levelThreeRouteComplete ? 54 : 38;
    context.fillStyle = core;
    context.beginPath();
    context.arc(550, 282, 88, 0, Math.PI * 2);
    context.fill();
    context.restore();
    drawGlowLine([[444, 282], [484, 282], [514, 249], [550, 282], [585, 312], [650, 312]], "#ffe0a2", 2, 17);
    drawText(state.levelThreeRouteComplete ? "CORE STABLE" : "CRITICAL GLOW", 550, 170, 8, "#ffcf9c", {
      weight: 750,
      align: "center",
      spacing: 1.5,
    });
    drawText("C-09  /  FINAL THERMOPILE", 550, 395, 6, "#a87e6d", {
      weight: 650,
      align: "center",
      spacing: 0.8,
    });
  }

  function drawReadouts() {
    if (state.currentLevel === 2) {
      drawDualChuteReadouts();
      return;
    }
    if (state.currentLevel === 3) {
      drawCriticalGlowReadouts();
      return;
    }

    roundedRect(22, 474, 260, 85, 6, "#0d171d", "#293f46");
    drawText("THERMAL PROFILE", 39, 494, 8, "#89a7aa", { weight: 650, spacing: 1.2 });
    const bars = [40, 58, 47, 76, 63, 91, 72, 100, 82, 67, 87, 56, 68, 42, 54, 38];
    bars.forEach((value, index) => {
      const x = 40 + index * 13;
      const height = value * 0.35;
      const gradient = context.createLinearGradient(x, 548 - height, x, 548);
      gradient.addColorStop(0, index > 8 ? "#ff9654" : "#56dae2");
      gradient.addColorStop(1, index > 8 ? "rgb(255 130 74 / 15%)" : "rgb(71 204 216 / 15%)");
      context.fillStyle = gradient;
      context.fillRect(x, 548 - height, 6, height);
    });
    drawText("−196 K", 39, 562, 7, "#5d8f96");
    drawText("842 K", 254, 562, 7, "#d58c60", { align: "right" });

    roundedRect(818, 474, 260, 85, 6, "#0d171d", "#293f46");
    drawText("CHAMBER INTEGRITY", 836, 494, 8, "#89a7aa", { weight: 650, spacing: 1.2 });
    roundedRect(836, 514, 222, 7, 3, "#1a2b31");
    const integrity = context.createLinearGradient(836, 514, 1058, 514);
    integrity.addColorStop(0, "#4bd7d1");
    integrity.addColorStop(0.72, "#6de5c3");
    integrity.addColorStop(1, "#dfaa61");
    roundedRect(836, 514, 190, 7, 3, integrity);
    drawText("STABLE", 836, 541, 8, "#8bc9b7", { weight: 650, spacing: 1 });
    drawText("86%", 1058, 541, 10, "#d0e0d9", { weight: 700, align: "right" });

    roundedRect(414, 500, 272, 59, 5, "#0d171d", "#293f46");
    drawText("ROUTE ENERGY THROUGH THE FILAMENT ARRAY", 550, 518, 8, "#9db4b6", { weight: 600, align: "center", spacing: 0.6 });
    drawText("SYSTEM READY", 550, 539, 7, "#58d2b7", { weight: 650, align: "center", spacing: 1.6 });

    context.fillStyle = "#17272d";
    context.fillRect(0, 579, DESIGN_WIDTH, 39);
    context.fillStyle = "#29434a";
    context.fillRect(0, 579, DESIGN_WIDTH, 1);
    drawText("FILAMENT THERMOPILE", 24, 599, 7, "#58777d", { weight: 650, spacing: 1.4 });
    drawText("LAB 07  ·  THERMAL ROUTING SYSTEM", 550, 599, 7, "#58777d", { align: "center", spacing: 1.1 });
    drawText("SIMULATION  00:0" + Math.floor(state.elapsed % 10), 1075, 599, 7, "#718f91", { align: "right", spacing: 1 });
  }

  function drawDualChuteReadouts() {
    roundedRect(22, 474, 260, 85, 6, "#0d171d", "#293f46");
    drawText("INTAKE BAY / RESERVES", 39, 494, 8, "#89a7aa", { weight: 650, spacing: 1.2 });
    drawText("A-01 ARRAY  ·  E-01 EMBER", 39, 520, 7, "#70d7d2", { weight: 650, spacing: 0.6 });
    drawText("E-02 RESERVE IN DISTRIBUTION LAB", 39, 541, 6, "#9b8374", { weight: 600, spacing: 0.35 });

    roundedRect(414, 500, 272, 59, 5, "#0d171d", "#704b3f");
    drawText("MOVING COOLANT ARC", 550, 518, 8, "#ff9c78", {
      weight: 700,
      align: "center",
      spacing: 0.8,
    });
    drawText("BLOCKS ON CONTACT · CROSS BELOW · RETURN UP AFTER D-02", 550, 539, 5.7, "#bd9080", {
      weight: 600,
      align: "center",
      spacing: 0.4,
    });

    roundedRect(818, 474, 260, 85, 6, "#0d171d", "#293f46");
    drawText("EXTRACTION AIRLOCK / D-02", 836, 494, 8, "#89a7aa", { weight: 650, spacing: 0.8 });
    const doorReady = hasBalancedOutputSupply();
    roundedRect(836, 514, 222, 7, 3, "#1a2b31");
    roundedRect(836, 514, doorReady ? 222 : 88, 7, 3, doorReady ? "#68e9ca" : "#ff9b61");
    drawText(doorReady ? "OUTPUTS BALANCED · AIRLOCK READY" : "CHARGE BOTH OUTPUTS TO UNLOCK", 836, 541, 6.5, doorReady ? "#8bc9b7" : "#d5976c", {
      weight: 650,
      spacing: 0.35,
    });

    context.fillStyle = "#17272d";
    context.fillRect(0, 579, DESIGN_WIDTH, 39);
    context.fillStyle = "#29434a";
    context.fillRect(0, 579, DESIGN_WIDTH, 1);
    drawText("FILAMENT THERMOPILE", 24, 599, 7, "#58777d", { weight: 650, spacing: 1.4 });
    drawText("SECTOR 02  ·  DUAL CHUTE CHALLENGE", 550, 599, 7, "#58777d", { align: "center", spacing: 1.1 });
    drawText("SIMULATION  00:0" + Math.floor(state.elapsed % 10), 1075, 599, 7, "#718f91", { align: "right", spacing: 1 });
  }

  function drawCriticalGlowReadouts() {
    roundedRect(22, 474, 260, 85, 6, "#100f13", "#56363a");
    drawText("LIMITED RESERVE / 80U CAP", 39, 494, 8, "#d29b7f", { weight: 700, spacing: 0.9 });
    drawText("A-01 · A-02 · A-03", 39, 520, 7, "#70d7d2", { weight: 650, spacing: 0.6 });
    drawText("E-01 · E-02 · E-03", 39, 541, 7, "#f29b66", { weight: 650, spacing: 0.6 });

    roundedRect(414, 500, 272, 59, 5, "#170f12", "#a74342");
    const criticalFlash = Math.sin(state.elapsed * 7) > 0;
    drawText("CRITICAL CORE / C-09", 550, 518, 8, criticalFlash ? "#ff8b6a" : "#ffd08b", {
      weight: 750,
      align: "center",
      spacing: 0.75,
    });
    drawText(state.levelThreeRouteComplete ? "ROUTE STABLE · CORE SYNCHRONIZED" : "8 FILAMENTS · TRANSFER 10 ENERGY", 550, 539, 5.8, "#c58d78", {
      weight: 650,
      align: "center",
      spacing: 0.35,
    });

    roundedRect(818, 474, 260, 85, 6, "#100f13", "#56363a");
    drawText("ANODE SAFE-FLOW LIMIT", 836, 494, 8, "#d29b7f", { weight: 700, spacing: 0.9 });
    roundedRect(836, 514, 222, 7, 3, "#292024");
    roundedRect(836, 514, 133, 7, 3, "#78d9bd");
    drawText("50/50 = 4U/S EACH · GLASS STAYS COOL", 836, 541, 5.8, "#9ec8b8", { weight: 650, spacing: 0.2 });

    context.fillStyle = "#23191d";
    context.fillRect(0, 579, DESIGN_WIDTH, 39);
    context.fillStyle = "#59363a";
    context.fillRect(0, 579, DESIGN_WIDTH, 1);
    drawText("FILAMENT THERMOPILE", 24, 599, 7, "#916762", { weight: 650, spacing: 1.4 });
    drawText("FINAL SECTOR  ·  THE CRITICAL GLOW", 550, 599, 7, "#b4867a", { align: "center", spacing: 1.1 });
    drawText("SIMULATION  00:0" + Math.floor(state.elapsed % 10), 1075, 599, 7, "#9f7770", { align: "right", spacing: 1 });
  }

  function drawOutputChutes() {
    if (state.currentLevel === 1) return;

    state.outputChutes.forEach((chute) => {
      const color = chute.id === "A" ? "#ffae67" : "#68dce5";
      const underpowered = chute.allocation < OUTPUT_CHUTE_MINIMUM_ALLOCATION;
      const anode = chute.anode;
      const flashing = anode.overheated && Math.floor(state.elapsed * 9) % 2 === 0;
      const indicatorColor = flashing
        ? "#ff3038"
        : anode.overheated
          ? "#a73540"
          : underpowered ? "#ff765f" : chute.active ? color : "#4e686b";
      const x = chute.x - 39;
      const y = chute.y - 20;

      context.save();
      if (chute.activationPulse > 0) {
        const progress = 1 - chute.activationPulse;
        context.globalAlpha = chute.activationPulse * 0.8;
        context.strokeStyle = color;
        context.lineWidth = 2 - progress;
        context.shadowColor = color;
        context.shadowBlur = 18;
        context.beginPath();
        context.arc(chute.x, chute.y, 13 + progress * 31, 0, Math.PI * 2);
        context.stroke();
        context.globalAlpha = 1;
      }
      const glassTop = chute.y - 45;
      const glassHeight = 20;
      const glassFillHeight = glassHeight * Math.min(1, anode.temperature / anode.dangerLimit);
      const glassGradient = context.createLinearGradient(chute.x - 8, glassTop, chute.x + 8, glassTop);
      glassGradient.addColorStop(0, "rgb(79 171 181 / 24%)");
      glassGradient.addColorStop(0.45, "rgb(226 255 246 / 44%)");
      glassGradient.addColorStop(1, "rgb(54 111 126 / 35%)");
      context.shadowColor = indicatorColor;
      context.shadowBlur = anode.overheated || anode.temperature >= anode.warningTemperature ? 14 : 8;
      roundedRect(chute.x - 8, glassTop, 16, glassHeight, 7, glassGradient, indicatorColor);
      context.shadowBlur = 0;
      roundedRect(
        chute.x - 4,
        glassTop + glassHeight - glassFillHeight,
        8,
        glassFillHeight,
        3,
        indicatorColor,
      );
      context.fillStyle = "rgb(235 255 252 / 68%)";
      context.fillRect(chute.x - 5, glassTop + 3, 1, 8);
      drawText(`${anode.id} ${Math.floor(anode.temperature)}°`, chute.x, glassTop - 4, 5, indicatorColor, {
        weight: 700,
        align: "center",
        spacing: 0.3,
      });

      roundedRect(x, y, 78, 40, 4, "#101c21", "#344d51");
      context.shadowColor = indicatorColor;
      context.shadowBlur = chute.active && !underpowered ? 10 : 4;
      roundedRect(x + 5, y + 5, 5, 5, 2, indicatorColor, indicatorColor);
      context.shadowBlur = 0;
      drawText(`OUTPUT ${chute.id}`, chute.x, y + 11, 6, "#b8ceca", {
        weight: 700,
        align: "center",
        spacing: 0.6,
      });
      roundedRect(x + 8, y + 19, 62, 5, 2, "#1c3035");
      roundedRect(x + 8, y + 19, 62 * (chute.energy / chute.energyRequirement), 5, 2, color);
      if (chute.active && !underpowered && !anode.overheated
        && chute.energy < chute.energyRequirement && state.player.energy > 0) {
        const flowPosition = (state.elapsed * 42 + (chute.id === "A" ? 0 : 31)) % 62;
        context.globalAlpha = 0.5 + Math.sin(state.elapsed * 8) * 0.2;
        context.strokeStyle = "#fff4d8";
        context.shadowColor = color;
        context.shadowBlur = 8;
        context.lineWidth = 1.5;
        context.beginPath();
        context.moveTo(x + 8 + flowPosition, y + 17);
        context.lineTo(x + 8 + flowPosition, y + 26);
        context.stroke();
        context.globalAlpha = 1;
      }
      drawText(`${chute.allocation}% · ${Math.floor(chute.energy)}/${chute.energyRequirement}`, chute.x, y + 34, 6, indicatorColor, {
        weight: 650,
        align: "center",
        spacing: 0.3,
      });
      context.restore();
    });
  }

  function drawDoors() {
    state.doors.forEach((door) => {
      const rawProgress = door.animationProgress;
      const progress = rawProgress * rawProgress * (3 - 2 * rawProgress);
      const centerX = door.x + door.width / 2;
      const centerY = door.y + door.height / 2;
      const panelWidth = door.width / 2;
      const panelOffset = progress * panelWidth;
      const nearby = state.nearbyDoorId === door.id;
      const supplied = door.state === "open" && door.continuousEnergyRate > 0
        && Math.hypot(
          state.player.x - centerX,
          state.player.y - centerY,
        ) <= 76 && state.player.energy > 0;
      const indicatorColor = door.state === "open"
        ? supplied ? "#71f0bc" : "#65d9c9"
        : door.state === "opening" || door.state === "closing"
          ? "#ffc56e"
          : "#ff765f";
      const slabGradient = context.createLinearGradient(door.x, 0, door.x + door.width, 0);
      slabGradient.addColorStop(0, "#172a31");
      slabGradient.addColorStop(0.5, "#304750");
      slabGradient.addColorStop(1, "#172a31");

      context.save();
      context.fillStyle = "#102028";
      context.fillRect(door.x - 4, door.y, 5, door.height);
      context.fillRect(door.x + door.width - 1, door.y, 5, door.height);
      context.fillStyle = "#44616a";
      context.fillRect(door.x - 5, door.y, 2, door.height);
      context.fillRect(door.x + door.width + 3, door.y, 2, door.height);

      const remainingPanelHeight = door.height * (1 - progress);
      if (remainingPanelHeight > 0) {
        const topHeight = remainingPanelHeight / 2;
        const bottomY = door.y + door.height - topHeight;
        roundedRect(
          door.x + panelOffset,
          door.y + 2,
          panelWidth - 1,
          topHeight,
          2,
          slabGradient,
          "#4b6870",
        );
        roundedRect(
          door.x + panelWidth + 1 - panelOffset,
          door.y + 2,
          panelWidth - 1,
          topHeight,
          2,
          slabGradient,
          "#4b6870",
        );
        roundedRect(
          door.x + panelOffset,
          bottomY,
          panelWidth - 1,
          topHeight - 2,
          2,
          slabGradient,
          "#4b6870",
        );
        roundedRect(
          door.x + panelWidth + 1 - panelOffset,
          bottomY,
          panelWidth - 1,
          topHeight - 2,
          2,
          slabGradient,
          "#4b6870",
        );
      }

      context.fillStyle = indicatorColor;
      context.shadowColor = indicatorColor;
      context.shadowBlur = nearby || supplied ? 12 : 6;
      context.fillRect(centerX - 1, door.y + 7, 2, 7);
      context.fillRect(centerX - 1, door.y + door.height - 14, 2, 7);
      context.shadowBlur = 0;
      if (door.openingPulse > 0) {
        context.globalAlpha = door.openingPulse * 0.75;
        context.strokeStyle = "#fff0bc";
        context.lineWidth = 1.5;
        context.setLineDash([5, 4]);
        context.lineDashOffset = -state.elapsed * 24;
        context.beginPath();
        context.moveTo(door.x + 3, centerY);
        context.lineTo(door.x + door.width - 3, centerY);
        context.stroke();
        context.setLineDash([]);
        context.globalAlpha = 1;
      }

      const panelX = door.x < 550 ? door.x - 12 : door.x + door.width + 3;
      roundedRect(panelX, door.y + 61, 9, 29, 2, "#0b151a", "#425d63");
      roundedRect(panelX + 2, door.y + 65, 5, 12, 1, indicatorColor, indicatorColor);
      context.save();
      context.shadowColor = indicatorColor;
      context.shadowBlur = 9;
      context.fillStyle = indicatorColor;
      context.fillRect(panelX + 3, door.y + 67, 3, 8);
      context.restore();
      context.restore();

      const label = door.state === "open" && door.continuousEnergyRate > 0
        ? supplied
          ? `OPEN · SUPPLY ${door.continuousEnergyRate}/S`
          : `OPEN · ${Math.max(0, door.closeDelay - door.closeTimer).toFixed(1)}S TO CLOSE`
        : door.state.toUpperCase();
      drawText(`${door.id} · ${door.name}`, centerX, door.y + 10, 5.5, "#a9c1bd", {
        weight: 700,
        align: "center",
        spacing: 0.25,
      });
      drawText(label, centerX, door.y + door.height - 9, 5.5, indicatorColor, {
        weight: 700,
        align: "center",
        spacing: 0.4,
      });
      if (nearby && door.state === "closed") {
        drawText(`E · ${door.energyRequirement} ENERGY`, centerX, door.y + door.height + 5, 5.5, "#ffd08a", {
          weight: 700,
          align: "center",
          spacing: 0.35,
        });
      }
    });
  }

  function drawExtractionPortal() {
    if (state.currentLevel < 1 || state.currentLevel > 3) return;

    const exitDoorIndex = state.currentLevel === 1 ? 0 : state.currentLevel === 2 ? 1 : 2;
    const doorOpen = state.doors[exitDoorIndex]?.state === "open";
    const pulse = 0.88 + (Math.sin(state.elapsed * 3.2) + 1) * 0.08;
    const color = doorOpen ? "#65f0d7" : "#547d80";
    const nearby = Math.hypot(
      state.player.x - EXTRACTION_PORTAL.x,
      state.player.y - EXTRACTION_PORTAL.y,
    ) <= EXTRACTION_PORTAL.radius;

    context.save();
    context.translate(EXTRACTION_PORTAL.x, EXTRACTION_PORTAL.y);
    context.strokeStyle = color;
    context.lineWidth = 2;
    context.shadowColor = color;
    context.shadowBlur = doorOpen ? 18 : 6;
    context.beginPath();
    context.ellipse(0, 0, 24 * pulse, 9 * pulse, 0, 0, Math.PI * 2);
    context.stroke();
    context.beginPath();
    context.ellipse(0, 0, 15, 5, 0, 0, Math.PI * 2);
    context.stroke();
    context.shadowBlur = 0;
    if (doorOpen) {
      const orbitCount = state.visualEffectsEnabled ? 4 : 2;
      context.fillStyle = "#c5fff3";
      context.shadowColor = color;
      context.shadowBlur = 11;
      for (let index = 0; index < orbitCount; index += 1) {
        const angle = state.elapsed * (state.visualEffectsEnabled ? 1.4 : 0.25)
          + index * Math.PI * 2 / orbitCount;
        const orbitX = Math.cos(angle) * 20;
        const orbitY = -18 + Math.sin(angle) * 13;
        context.beginPath();
        context.arc(orbitX, orbitY, index % 2 ? 1.5 : 2, 0, Math.PI * 2);
        context.fill();
      }
      context.shadowBlur = 0;
      context.strokeStyle = "rgb(123 255 232 / 38%)";
      context.lineWidth = 1;
      context.beginPath();
      context.ellipse(0, -18, 12 + Math.sin(state.elapsed * 2) * 2, 16, 0, 0, Math.PI * 2);
      context.stroke();
    }
    roundedRect(-19, -36, 4, 33, 2, color);
    roundedRect(15, -36, 4, 33, 2, color);
    roundedRect(-18, -38, 36, 3, 1.5, color);
    context.globalAlpha = doorOpen ? 0.62 + Math.sin(state.elapsed * 5) * 0.12 : 0.18;
    const portalGlow = context.createRadialGradient(0, -18, 2, 0, -18, 22);
    portalGlow.addColorStop(0, doorOpen ? "rgb(100 255 227 / 62%)" : "rgb(78 130 133 / 28%)");
    portalGlow.addColorStop(1, "rgb(50 100 108 / 0%)");
    context.fillStyle = portalGlow;
    context.fillRect(-18, -36, 36, 34);
    context.restore();

    const portalTitle = state.currentLevel === 1
      ? "EXTRACTION PORTAL"
      : state.currentLevel === 3 ? "FINAL EXTRACTION" : "SECTOR EXTRACTION";
    drawText(portalTitle, EXTRACTION_PORTAL.x, EXTRACTION_PORTAL.y - 48, 6, color, {
      weight: 750,
      align: "center",
      spacing: 0.8,
    });
    drawText(
      doorOpen
        ? nearby ? "ENTER TO EXTRACT" : "PORTAL ONLINE"
        : state.currentLevel === 1
          ? "LOCKED · OPEN D-01"
          : `LOCKED · OPEN D-${String(exitDoorIndex + 1).padStart(2, "0")}`,
      EXTRACTION_PORTAL.x,
      EXTRACTION_PORTAL.y + 20,
      5.5,
      doorOpen ? "#8ef1db" : "#8a9b97",
      { weight: 700, align: "center", spacing: 0.45 },
    );
  }

  function drawThermalCell() {
    const pulse = 1 + Math.sin(state.elapsed * 3) * 0.08;
    const active = state.charging;
    context.save();
    context.translate(THERMAL_CELL.x, THERMAL_CELL.y);
    context.scale(pulse, pulse);
    context.strokeStyle = active ? "rgb(80 235 220 / 84%)" : "rgb(73 174 179 / 48%)";
    context.lineWidth = 1.5;
    context.shadowColor = "#48e4dc";
    context.shadowBlur = active ? 18 : 8;
    context.beginPath();
    context.ellipse(0, 0, 20, 7, 0, 0, Math.PI * 2);
    context.stroke();
    context.shadowBlur = 0;
    context.fillStyle = active ? "rgb(81 231 216 / 25%)" : "rgb(59 147 154 / 12%)";
    context.beginPath();
    context.ellipse(0, 0, 15, 5, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = active ? "#b3fff0" : "#62cbd0";
    context.shadowColor = "#57eee0";
    context.shadowBlur = active ? 13 : 6;
    context.beginPath();
    context.arc(0, -2, 2.5, 0, Math.PI * 2);
    context.fill();
    context.restore();
    drawText("THERMAL CELL", THERMAL_CELL.x, THERMAL_CELL.y + 14, 6, active ? "#79e9d8" : "#5c9ca1", {
      weight: 700,
      align: "center",
      spacing: 0.6,
    });
  }

  function drawThermopileArrays() {
    getAvailableThermopileArrays().forEach((array, index) => {
      const distance = Math.hypot(state.player.x - array.x, state.player.y - array.y);
      const inRange = isGameActive() && distance <= array.collectionRange;
      const isCharging = state.chargingArrayId === array.id;
      const anodeLocked = isArrayDisabledByAnode(array.id);
      const active = array.active && !anodeLocked;
      const pulse = 0.82 + (Math.sin(state.elapsed * (active ? 8 : 2) + index) + 1) * 0.09;
      const filamentGlow = active ? (isCharging ? 26 : 17) : 5;
      const labelColor = anodeLocked ? "#ff6570" : array.energy <= 0 ? "#738589" : isCharging ? "#ffd78c" : active ? "#ffb36b" : "#8a9b97";
      const status = anodeLocked
        ? "ANODE LOCKOUT"
        : array.energy <= 0
        ? "DEPLETED"
        : isCharging
          ? "CHARGING"
          : active
            ? "ACTIVE"
            : "INACTIVE";
      const level = Math.max(0, array.energy / array.capacity);

      context.save();
      context.translate(array.x, array.y);

      context.fillStyle = "rgb(0 0 0 / 45%)";
      context.beginPath();
      context.ellipse(0, 15, 29, 6, 0, 0, Math.PI * 2);
      context.fill();
      roundedRect(-27, 7, 54, 9, 3, "#14232a", "#526268");
      roundedRect(-21, 4, 42, 4, 2, "#33454a", "#71817d");

      context.strokeStyle = active ? array.color : "#63706c";
      context.lineWidth = 2;
      context.shadowColor = array.color;
      context.shadowBlur = filamentGlow;
      context.beginPath();
      context.moveTo(-17, 3);
      context.lineTo(-14, -12);
      context.lineTo(-8, -16);
      context.lineTo(-3, 3);
      context.lineTo(3, -16);
      context.lineTo(8, 3);
      context.lineTo(14, -12);
      context.lineTo(17, 3);
      context.stroke();

      context.strokeStyle = "#fff1bd";
      context.globalAlpha = active ? pulse : 0.58;
      context.lineWidth = active ? 2 : 1.2;
      context.shadowColor = "#fff0bc";
      context.shadowBlur = active ? filamentGlow : 4;
      context.beginPath();
      context.moveTo(FILAMENT_PATH[0][0], FILAMENT_PATH[0][1]);
      for (let pointIndex = 1; pointIndex < FILAMENT_PATH.length; pointIndex += 1) {
        context.lineTo(FILAMENT_PATH[pointIndex][0], FILAMENT_PATH[pointIndex][1]);
      }
      context.stroke();
      context.globalAlpha = 1;
      context.shadowBlur = 0;

      if (active && state.visualEffectsEnabled) {
        const sparkProgress = (state.elapsed * 0.62 + index * 0.23) % 1;
        const sparkSegment = Math.min(
          FILAMENT_PATH.length - 2,
          Math.floor(sparkProgress * (FILAMENT_PATH.length - 1)),
        );
        const segmentProgress = sparkProgress * (FILAMENT_PATH.length - 1) - sparkSegment;
        const sparkX = FILAMENT_PATH[sparkSegment][0]
          + (FILAMENT_PATH[sparkSegment + 1][0] - FILAMENT_PATH[sparkSegment][0]) * segmentProgress;
        const sparkY = FILAMENT_PATH[sparkSegment][1]
          + (FILAMENT_PATH[sparkSegment + 1][1] - FILAMENT_PATH[sparkSegment][1]) * segmentProgress;
        context.fillStyle = "#fff8d8";
        context.shadowColor = array.color;
        context.shadowBlur = isCharging ? 17 : 11;
        context.beginPath();
        context.arc(sparkX, sparkY, isCharging ? 2.3 : 1.7, 0, Math.PI * 2);
        context.fill();
        context.shadowBlur = 0;

        context.strokeStyle = isCharging ? "rgb(255 218 143 / 84%)" : `${array.color}99`;
        context.lineWidth = 1.4;
        context.beginPath();
        context.ellipse(0, 1, 25 + pulse * 3, 7 + pulse, 0, 0, Math.PI * 2);
        context.stroke();
      }

      context.fillStyle = "#263a3f";
      context.fillRect(-21, 19, 42, 3);
      context.fillStyle = array.energy <= 0 ? "#536268" : array.color;
      context.shadowColor = array.color;
      context.shadowBlur = active ? 8 : 3;
      context.fillRect(-21, 19, 42 * level, 3);
      context.restore();

      const compactFinalLabel = state.currentLevel === 3;
      drawText(
        compactFinalLabel ? `${array.id} · ${Math.ceil(array.energy)}U` : `${array.id}  /  ${array.name}`,
        array.x,
        array.y - 35,
        compactFinalLabel ? 6 : 6.5,
        "#bbcbbe",
        {
          weight: 700,
          align: "center",
          spacing: 0.45,
        },
      );
      drawText(
        compactFinalLabel && inRange && !active && array.energy > 0 ? "SPACE TO ACTIVATE" : status,
        array.x,
        array.y - 25,
        compactFinalLabel ? 5.5 : 6,
        labelColor,
        {
          weight: 700,
          align: "center",
          spacing: 0.8,
        },
      );
      if (!compactFinalLabel) {
        if (anodeLocked) {
          drawText("GLASS ANODE COOLING", array.x, array.y + 39, 5.5, "#ff6972", {
            weight: 700,
            align: "center",
            spacing: 0.5,
          });
        } else if (inRange && !active && array.energy > 0) {
          drawText("SPACE TO ACTIVATE", array.x, array.y + 39, 5.5, "#ffe0a2", {
            weight: 700,
            align: "center",
            spacing: 0.5,
          });
        }
      }
    });
  }

  function drawCoolingEmbers() {
    getAvailableCoolingEmbers().forEach((ember, index) => {
      const nearby = isGameActive()
        && Math.hypot(state.player.x - ember.x, state.player.y - ember.y) <= ember.collectionRange;
      const harvesting = state.chargingEmberId === ember.id;
      const active = ember.active;
      const depleted = ember.depleted;
      const pulse = 0.85 + (Math.sin(state.elapsed * (active ? 9 : 2.8) + index * 2) + 1) * 0.11;
      const emberColor = depleted ? "#765347" : ember.color || "#ff873f";
      const reserve = Math.max(0, ember.energy / ember.capacity);

      context.save();
      context.translate(ember.x, ember.y);
      context.fillStyle = "rgb(0 0 0 / 48%)";
      context.beginPath();
      context.ellipse(0, 11, 23, 5, 0, 0, Math.PI * 2);
      context.fill();
      roundedRect(-21, 5, 42, 8, 3, "#201d1b", "#62524a");
      context.fillStyle = depleted ? "#57423b" : emberColor;
      context.shadowColor = depleted ? "#7a5141" : emberColor;
      context.shadowBlur = depleted ? 3 : active ? 21 : 10;
      context.beginPath();
      context.moveTo(-14, 5);
      context.lineTo(-9, -3);
      context.lineTo(-5, 2);
      context.lineTo(0, -13 * (active ? pulse : 0.85));
      context.lineTo(5, 2);
      context.lineTo(10, -5);
      context.lineTo(15, 5);
      context.closePath();
      context.fill();

      if (!depleted) {
        context.fillStyle = "#fff0bc";
        context.shadowColor = "#ffd176";
        context.shadowBlur = harvesting ? 20 : 10;
        context.globalAlpha = active ? pulse : 0.78;
        context.beginPath();
        context.ellipse(0, 0, 3.2, 7 * pulse, 0, 0, Math.PI * 2);
        context.fill();
        context.globalAlpha = 1;
      } else {
        context.strokeStyle = "#9c6a51";
        context.lineWidth = 1;
        context.shadowBlur = 0;
        context.beginPath();
        context.moveTo(-6, -2);
        context.lineTo(0, 3);
        context.lineTo(6, -3);
        context.stroke();
      }

      for (let particle = 0; particle < 5; particle += 1) {
        const phase = state.elapsed * (active ? 2.3 : 0.7) + particle * 1.31 + index;
        const particleX = Math.cos(phase) * (8 + particle * 2);
        const particleY = -7 - ((state.elapsed * (active ? 18 : 6) + particle * 9 + index * 5) % 20);
        context.globalAlpha = depleted ? 0.12 : (0.32 + (Math.sin(phase) + 1) * 0.24);
        context.fillStyle = particle % 2 ? "#ffb46a" : "#fff0ba";
        context.shadowColor = "#ff8a43";
        context.shadowBlur = active ? 11 : 6;
        context.beginPath();
        context.arc(particleX, particleY, particle % 3 === 0 ? 1.5 : 1, 0, Math.PI * 2);
        context.fill();
      }
      context.globalAlpha = 1;

      if (active) {
        context.strokeStyle = harvesting ? "rgb(255 190 112 / 88%)" : "rgb(255 137 67 / 60%)";
        context.lineWidth = 1.2;
        context.shadowColor = "#ff9a4f";
        context.shadowBlur = 12;
        context.beginPath();
        context.ellipse(0, 2, 25 + pulse * 3, 8, 0, 0, Math.PI * 2);
        context.stroke();
      }

      context.shadowBlur = 0;
      context.fillStyle = "#332822";
      context.fillRect(-18, 17, 36, 3);
      context.fillStyle = depleted ? "#735447" : "#ff9a54";
      context.shadowColor = "#ff8746";
      context.shadowBlur = depleted ? 0 : 6;
      context.fillRect(-18, 17, 36 * reserve, 3);
      context.restore();

      const status = depleted
        ? ember.recharging
          ? `RECHARGING +${ember.rechargeRate}/S`
          : ember.cooldownRemaining > 0
            ? `COOLING ${ember.cooldownRemaining.toFixed(0)}S`
            : "DEPLETED"
        : harvesting
          ? "HARVESTING"
          : active
            ? "ACTIVE"
            : "INACTIVE";
      const statusColor = depleted
        ? ember.recharging ? "#d29a6c" : "#9b7769"
        : harvesting ? "#ffd28c" : active ? "#ffb36b" : "#c2845f";

      const compactFinalLabel = state.currentLevel === 3;
      drawText(
        compactFinalLabel ? `${ember.id} · ${Math.ceil(ember.energy)}U` : `${ember.id}  /  ${ember.name}`,
        ember.x,
        ember.y - 33,
        compactFinalLabel ? 6 : 6,
        "#d5b29a",
        {
          weight: 700,
          align: "center",
          spacing: 0.4,
        },
      );
      drawText(
        compactFinalLabel && nearby && !active && !depleted ? "SPACE TO HARVEST" : status,
        ember.x,
        ember.y - 24,
        compactFinalLabel ? 5.5 : 5.5,
        statusColor,
        {
          weight: 700,
          align: "center",
          spacing: 0.55,
        },
      );
      if (!compactFinalLabel) {
        drawText(
          `${Math.ceil(ember.energy)} / ${ember.capacity}U  ·  +${ember.collectionRate}/S  ·  RANGE ${ember.collectionRange}`,
          ember.x,
          ember.y + 28,
          5,
          "#9b8275",
          { weight: 600, align: "center", spacing: 0.1 },
        );
        if (nearby && !active && !depleted) {
          drawText("SPACE TO HARVEST", ember.x, ember.y + 37, 5, "#ffd39c", {
            weight: 700,
            align: "center",
            spacing: 0.4,
          });
        }
      }
    });
  }

  function drawLevelTwoHazard() {
    if (state.currentLevel !== 2) return;
    const hazard = getLevelTwoHazardPosition();
    const pulse = 0.86 + (Math.sin(state.elapsed * 8) + 1) * 0.12;

    context.save();
    context.translate(hazard.x, hazard.y);
    context.strokeStyle = "rgb(255 116 89 / 72%)";
    context.lineWidth = 2;
    context.shadowColor = "#ff684f";
    context.shadowBlur = 18;
    context.beginPath();
    context.arc(0, 0, LEVEL_TWO_HAZARD.radius + 5, 0, Math.PI * 2);
    context.stroke();
    const core = context.createRadialGradient(-3, -4, 1, 0, 0, LEVEL_TWO_HAZARD.radius);
    core.addColorStop(0, "#ffe3bb");
    core.addColorStop(0.35, "#ff9c62");
    core.addColorStop(1, "#be3d40");
    context.fillStyle = core;
    context.beginPath();
    context.arc(0, 0, LEVEL_TWO_HAZARD.radius * pulse, 0, Math.PI * 2);
    context.fill();
    context.shadowBlur = 0;
    context.fillStyle = "#fff2dd";
    context.beginPath();
    context.arc(0, 0, 2, 0, Math.PI * 2);
    context.fill();
    context.restore();

    drawText("MOVING ARC", hazard.x, hazard.y - 27, 5.5, "#ffab82", {
      weight: 750,
      align: "center",
      spacing: 0.6,
    });
  }

  function drawOperator() {
    if (!isGameActive()) return;

    const player = state.player;
    const walk = player.walking ? Math.sin(player.stepPhase) : 0;
    const bob = player.walking ? Math.abs(Math.sin(player.stepPhase)) * 1.4 : Math.sin(state.elapsed * 2.2) * 1.1;
    const x = player.x;
    const y = player.y + bob;
    const visualScale = Math.min(1.4, Math.max(1, 410 / state.width));
    const visor = player.facingX > 0.35
      ? { x: 2, y: -25, width: 7, height: 7 }
      : player.facingX < -0.35
        ? { x: -9, y: -25, width: 7, height: 7 }
        : player.facingY < 0
          ? { x: -5, y: -30, width: 10, height: 5 }
          : { x: -5, y: -19, width: 10, height: 5 };

    context.save();
    context.translate(x, y);
    context.scale(visualScale, visualScale);

    context.fillStyle = "rgb(0 0 0 / 44%)";
    context.beginPath();
    context.ellipse(0, 12, 14, 4.5, 0, 0, Math.PI * 2);
    context.fill();

    const step = walk * 3;
    drawGlowLine([[-5, 4], [-6 + step, 11], [-6 + step, 13]], "#9ce5df", 3.2, 5);
    drawGlowLine([[5, 4], [6 - step, 11], [6 - step, 13]], "#9ce5df", 3.2, 5);
    roundedRect(-10 + step, 11, 8, 3, 1.5, "#d4e5db", "#5a9c9b");
    roundedRect(2 - step, 11, 8, 3, 1.5, "#d4e5db", "#5a9c9b");

    const backpack = context.createLinearGradient(-14, -18, -9, -4);
    backpack.addColorStop(0, "#53969a");
    backpack.addColorStop(1, "#1c343b");
    roundedRect(-14, -19, 6, 18, 2, backpack, "#75d7d2");
    context.fillStyle = "#ff9a57";
    context.shadowColor = "#ff8751";
    context.shadowBlur = 7;
    context.fillRect(-13, -16, 2, 4);
    context.shadowBlur = 0;

    const armor = context.createLinearGradient(-9, -18, 9, 5);
    armor.addColorStop(0, "#e1eee0");
    armor.addColorStop(0.38, "#8db9b5");
    armor.addColorStop(1, "#345b62");
    roundedRect(-9, -19, 18, 23, 5, armor, "#b4e8dd");
    roundedRect(-5, -12, 10, 7, 2, "#15383f", "#5cd0d0");
    context.fillStyle = state.thermopileActive ? "#ff9a55" : "#6ce9e2";
    context.shadowColor = context.fillStyle;
    context.shadowBlur = 8;
    context.beginPath();
    context.arc(0, -8.5, 1.7, 0, Math.PI * 2);
    context.fill();
    context.shadowBlur = 0;

    const armColor = "#91c4bf";
    drawGlowLine([[-8, -15], [-12, -9 + walk * 2], [-10, -5 + walk * 2]], armColor, 3.4, 4);
    drawGlowLine([[8, -15], [12, -9 - walk * 2], [10, -5 - walk * 2]], armColor, 3.4, 4);
    context.fillStyle = "#d1e6db";
    context.beginPath();
    context.arc(-10, -4 + walk * 2, 2.3, 0, Math.PI * 2);
    context.arc(10, -4 - walk * 2, 2.3, 0, Math.PI * 2);
    context.fill();

    const helmet = context.createLinearGradient(-8, -35, 8, -19);
    helmet.addColorStop(0, "#f0f3dc");
    helmet.addColorStop(0.48, "#9ec8bf");
    helmet.addColorStop(1, "#456b70");
    roundedRect(-8, -34, 16, 15, 5, helmet, "#c8f2e7");
    roundedRect(visor.x, visor.y, visor.width, visor.height, 2, "#0b2932", "#67e6e5");
    context.save();
    context.shadowColor = "#5ceaf0";
    context.shadowBlur = 9;
    context.fillStyle = "#86ffff";
    context.fillRect(visor.x + 1.5, visor.y + 1.5, Math.max(1, visor.width - 3), Math.max(1, visor.height - 3));
    context.restore();

    context.strokeStyle = "#b5ece0";
    context.lineWidth = 1.3;
    context.beginPath();
    context.moveTo(-2, -34);
    context.lineTo(-4, -39);
    context.stroke();
    context.fillStyle = "#ff9b5c";
    context.shadowColor = "#ff8154";
    context.shadowBlur = 7;
    context.beginPath();
    context.arc(-4, -40, 2, 0, Math.PI * 2);
    context.fill();

    context.restore();
  }

  function drawEnergyEffects() {
    state.energyEffects.forEach((effect) => {
      const progress = effect.age / 0.85;
      const alpha = Math.max(0, 1 - progress);
      const color = effect.type === "collect"
        ? "#6dfff0"
        : effect.type === "ember"
          ? "#ff9b50"
          : effect.type === "array"
            ? "#ffd27a"
            : effect.type === "transfer"
              ? "#ffd078"
              : "#ff925c";

      context.save();
      context.globalAlpha = alpha;
      if (effect.type === "array" || effect.type === "ember") {
        const midpointX = (effect.x + effect.targetX) / 2;
        const midpointY = (effect.y + effect.targetY) / 2 - 28;
        drawGlowLine(
          [[effect.x, effect.y - 10], [midpointX, midpointY], [effect.targetX, effect.targetY - 18]],
          color,
          2,
          15,
        );
        const beamProgress = (progress * 1.8) % 1;
        const particleX = effect.x + (effect.targetX - effect.x) * beamProgress;
        const particleY = effect.y - 10 + (effect.targetY - 18 - (effect.y - 10)) * beamProgress;
        context.fillStyle = color;
        context.shadowColor = color;
        context.shadowBlur = 16;
        context.beginPath();
        context.arc(particleX, particleY, 3, 0, Math.PI * 2);
        context.fill();
        drawText(`+${Math.max(1, Math.round(effect.amount))}`, effect.targetX, effect.targetY - 36, 8, color, {
          weight: 700,
          align: "center",
        });
      } else if (effect.type === "transfer") {
        drawGlowLine(
          [[effect.x, effect.y - 12], [effect.x + 55, effect.y - 70], [effect.targetX, effect.targetY + 75]],
          color,
          2,
          16,
        );
        context.save();
        context.globalAlpha = alpha * 0.75;
        context.strokeStyle = "#fff2c7";
        context.lineWidth = 1;
        context.shadowColor = color;
        context.shadowBlur = 10;
        context.setLineDash([6, 9]);
        context.lineDashOffset = -state.elapsed * 34;
        context.beginPath();
        context.moveTo(effect.x, effect.y - 12);
        context.quadraticCurveTo(
          effect.x + 55,
          effect.y - 70,
          effect.targetX,
          effect.targetY + 75,
        );
        context.stroke();
        context.restore();
        const beamProgress = (progress * 1.8) % 1;
        const inverseProgress = 1 - beamProgress;
        const particleX = inverseProgress * inverseProgress * effect.x
          + 2 * inverseProgress * beamProgress * (effect.x + 55)
          + beamProgress * beamProgress * effect.targetX;
        const particleY = inverseProgress * inverseProgress * (effect.y - 12)
          + 2 * inverseProgress * beamProgress * (effect.y - 70)
          + beamProgress * beamProgress * (effect.targetY + 75);
        context.fillStyle = color;
        context.shadowColor = color;
        context.shadowBlur = 16;
        context.beginPath();
        context.arc(particleX, particleY, 3, 0, Math.PI * 2);
        context.fill();
      } else {
        const radius = 5 + progress * 18;
        context.strokeStyle = color;
        context.lineWidth = 2 - progress;
        context.shadowColor = color;
        context.shadowBlur = 12;
        context.beginPath();
        context.arc(effect.x, effect.y - 13, radius, 0, Math.PI * 2);
        context.stroke();
        drawText(
          `${effect.type === "collect" ? "+" : "−"}${Math.max(1, Math.round(effect.amount))}`,
          effect.x,
          effect.y - 34 - progress * 13,
          9,
          color,
          { weight: 700, align: "center" },
        );
      }
      context.restore();
    });
  }

  function resizeCanvas() {
    const bounds = canvas.getBoundingClientRect();
    const pixelRatio = window.devicePixelRatio || 1;

    state.width = bounds.width;
    state.height = bounds.height;
    canvas.width = Math.round(bounds.width * pixelRatio);
    canvas.height = Math.round(bounds.height * pixelRatio);
    context.setTransform(
      (bounds.width / DESIGN_WIDTH) * pixelRatio,
      0,
      0,
      (bounds.height / DESIGN_HEIGHT) * pixelRatio,
      0,
      0,
    );

    render();
  }

  function update(deltaTime) {
    if (!state.paused) {
      state.elapsed += deltaTime;
      state.missionHudTimer += deltaTime;
    }
    if (state.gameState !== "playing") return;
    updateOperator(deltaTime);
    updateThermalEnergy(deltaTime);
    updateThermopileArrays(deltaTime);
    updateCoolingEmbers(deltaTime);
    updateOutputChutes(deltaTime);
    updateDoors(deltaTime);
    updateFirstLevelTutorial();
    updateLevelTwoMission();
    updateLevelThreeMission();
    updateEnergyEffects(deltaTime);
    if (state.missionHudTimer >= 0.1) {
      state.missionHudTimer %= 0.1;
      updateMissionHud();
    }
  }

  function render() {
    const { width, height } = state;
    if (!width || !height) return;

    context.clearRect(0, 0, DESIGN_WIDTH, DESIGN_HEIGHT);
    drawBackground();
    drawInterface();
    drawRoom();
    drawThermalParticles();
    drawEquipment();
    drawThermopile();
    drawReadouts();
    drawOutputChutes();
    drawDoors();
    drawExtractionPortal();
    drawThermalCell();
    drawThermopileArrays();
    drawCoolingEmbers();
    drawLevelTwoHazard();
    drawOperator();
    drawEnergyEffects();
  }

  function frame(timestamp) {
    const deltaTime = state.previousFrameTime
      ? Math.min((timestamp - state.previousFrameTime) / 1000, 0.1)
      : 0;

    state.previousFrameTime = timestamp;
    update(deltaTime);
    render();
    window.requestAnimationFrame(frame);
  }

  menuOverlay.addEventListener("click", (event) => {
    const target = event.target.closest("button");
    if (!target || target.disabled) return;

    if (target.dataset.level) {
      startLevel(Number(target.dataset.level));
      playTone();
      return;
    }
    if (target.dataset.action) {
      handleMenuAction(target.dataset.action);
      if (target.dataset.action !== "toggle-sound") playTone();
    }
  });

  tutorialOverlay.addEventListener("click", (event) => {
    const target = event.target.closest("[data-tutorial-action]");
    if (!target || target.disabled) return;
    handleTutorialAction(target.dataset.tutorialAction);
    playTone();
  });

  function unlockAudioFromInteraction() {
    if (!state.soundOn) return;
    state.audioResumeFailed = false;
    ensureAudio();
  }

  window.addEventListener("pointerdown", unlockAudioFromInteraction);
  window.addEventListener("keydown", unlockAudioFromInteraction);
  window.addEventListener("filament:gameover", (event) => {
    triggerGameOver(typeof event.detail === "string" ? event.detail : event.detail?.reason ?? "");
  });

  gameConsole.addEventListener("click", (event) => {
    const target = event.target.closest("button");
    if (!target) return;
    if (state.completed && !target.dataset.action) return;

    if (target.dataset.outputToggle) {
      toggleOutputChute(target.dataset.outputToggle);
      return;
    }

    if (target.dataset.outputAdjust) {
      adjustOutputAllocation(target.dataset.outputAdjust, Number(target.dataset.outputDelta));
      return;
    }

    if (target.dataset.tile !== undefined && state.currentPuzzle && !state.completed
      && !(state.currentLevel === 3 && state.levelThreeRouteComplete)) {
      const cell = state.currentPuzzle.cells[Number(target.dataset.tile)];
      cell.rotation = (cell.rotation + 1) % 4;
      playTone(380 + cell.rotation * 65, 0.06);
      drawPuzzle();
      if (traceRoute().complete) completeLevel();
      return;
    }

    if (target.dataset.action) {
      if (target.dataset.action === "transfer") {
        if (traceRoute().complete) completeLevel();
        return;
      }
      handleMenuAction(target.dataset.action);
      if (target.dataset.action !== "toggle-sound") playTone();
    }
  });

  pauseOverlay.addEventListener("click", (event) => {
    const target = event.target.closest("[data-pause-action]");
    if (!target) return;

    switch (target.dataset.pauseAction) {
      case "resume":
        setPaused(false);
        break;
      case "restart":
        restartCurrentLevel();
        break;
      case "menu":
        showMenuScreen("home");
        break;
      default:
        console.error(`Unknown pause menu action: ${target.dataset.pauseAction}`);
    }
  });

  resultOverlay.addEventListener("click", (event) => {
    const target = event.target.closest("[data-result-action]");
    if (!target) return;

    switch (target.dataset.resultAction) {
      case "continue":
        if (state.gameState === "game-over") {
          restartCurrentLevel();
        } else if (state.currentLevel < LEVELS.length) {
          startLevel(state.currentLevel + 1);
        } else {
          showMenuScreen("home");
        }
        break;
      case "restart":
        restartCurrentLevel();
        break;
      case "menu":
        showMenuScreen("home");
        break;
      default:
        console.error(`Unknown result action: ${target.dataset.resultAction}`);
    }
  });

  window.addEventListener("keydown", handleKeyboardDown);
  window.addEventListener("keyup", handleKeyboardUp);
  window.addEventListener("blur", () => {
    heldKeys.clear();
    state.player.velocityX = 0;
    state.player.velocityY = 0;
  });
  loadSavedSettings();
  updateEnergyHud();
  updateSoundButton();
  updateLevelButtons();
  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();
  window.requestAnimationFrame(frame);
})();
