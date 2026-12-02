(() => {
  "use strict";

  const canvas = document.querySelector("#game-canvas");
  const context = canvas?.getContext("2d");

  if (!canvas || !context) {
    throw new Error("Unable to initialize the game canvas.");
  }

  const state = {
    width: 0,
    height: 0,
    elapsed: 0,
    previousFrameTime: 0,
  };

  const DESIGN_WIDTH = 1100;
  const DESIGN_HEIGHT = 618;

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
    drawText("CONTAINMENT CHAMBER", 251, 36, 9, "#9bb6ba", { weight: 650, spacing: 1.3 });
    drawText("THERMAL ROUTING EXERCISE", 251, 51, 8, "#61777d", { spacing: 1 });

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

  function drawEquipment() {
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

  function drawThermopile() {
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
    coreGradient.addColorStop(0.12, "#ffc16b");
    coreGradient.addColorStop(0.34, "#ff7347");
    coreGradient.addColorStop(0.68, "#a63c38");
    coreGradient.addColorStop(1, "#2a2029");
    context.shadowColor = "#ff7445";
    context.shadowBlur = 34;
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

  function drawReadouts() {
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
    state.elapsed += deltaTime;
  }

  function render() {
    const { width, height } = state;
    if (!width || !height) return;

    context.clearRect(0, 0, DESIGN_WIDTH, DESIGN_HEIGHT);
    drawBackground();
    drawInterface();
    drawRoom();
    drawEquipment();
    drawThermopile();
    drawReadouts();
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

  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();
  window.requestAnimationFrame(frame);
})();
