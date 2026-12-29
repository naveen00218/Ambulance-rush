
"use strict";

// Get HTML elements
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const levelEl = document.getElementById("level");
const scoreEl = document.getElementById("score");
const timeEl = document.getElementById("time");
const statusEl = document.getElementById("status");
const messageEl = document.getElementById("message");

const overlay = document.getElementById("overlay");
const panelTitle = document.getElementById("panelTitle");
const panelText = document.getElementById("panelText");
const panelButton = document.getElementById("panelButton");

// Game variables
let level = 1;
let score = 0;
let timeLeft = 60;

let gameState = "intro";

let ambulance = {
    x: 90,
    y: 250,
    angle: 0
};

let route = [];
let routeName = "";
let routeProgress = 0;

let lastTime = 0;
let timerAccumulator = 0;

let sirenOn = false;
let audioContext = null;
let sirenOscillator = null;
let sirenGain = null;

let hazards = [];

// Route coordinates
const routes = {
    A: [
        {x:90,y:250},
        {x:220,y:250},
        {x:340,y:250},
        {x:460,y:250},
        {x:590,y:250},
        {x:720,y:250},
        {x:810,y:250}
    ],

    B: [
        {x:90,y:250},
        {x:170,y:130},
        {x:320,y:105},
        {x:480,y:110},
        {x:640,y:135},
        {x:750,y:180},
        {x:810,y:250}
    ]
};

// Display game messages
function setMessage(text) {
    messageEl.textContent = text;
}

// Update score, level and timer
function updateHUD() {
    levelEl.textContent = level;
    scoreEl.textContent = score;
    timeEl.textContent = Math.max(0, Math.ceil(timeLeft));

    statusEl.textContent =
        gameState === "playing" ? "Rescue" :
        gameState === "won" ? "Won" :
        gameState === "lost" ? "Lost" : "Ready";
}

// Create obstacles
function resetHazards() {

    hazards = level === 1
        ? [
            {
                x: 420,
                y: 250,
                r: 24,
                type: "block"
            }
        ]
        : [
            {
                x: 350,
                y: 250,
                r: 22,
                type: "traffic",
                baseY: 250,
                phase: 0
            },
            {
                x: 570,
                y: 250,
                r: 22,
                type: "traffic",
                baseY: 250,
                phase: 2.2
            },
            {
                x: 520,
                y: 110,
                r: 18,
                type: "block"
            }
        ];
}

// Start a level
function startLevel() {

    gameState = "playing";

    timeLeft = 60;

    ambulance = {
        x: 90,
        y: 250,
        angle: 0
    };

    route = [];
    routeName = "";
    routeProgress = 0;
    timerAccumulator = 0;

    resetHazards();

    overlay.classList.add("hidden");

    document.getElementById("routeA").disabled = false;
    document.getElementById("routeB").disabled = false;

    setMessage(
        level === 1
        ? "Level 1: Tutorial. Choose a route to reach the hospital."
        : "Level 2: Moving hazards are active. Choose carefully!"
    );

    updateHUD();
}

// Select route
function chooseRoute(which) {

    if (gameState !== "playing" || route.length) {
        return;
    }

    route = routes[which].map(point => ({...point}));

    routeName = which;
    routeProgress = 0;

    document.getElementById("routeA").disabled = true;
    document.getElementById("routeB").disabled = true;

    setMessage(
        "Route " + which +
        " selected. Ambulance is moving to the hospital!"
    );
}

// Calculate distance
function distance(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
}

// Lose condition
function lose(reason) {

    if (gameState !== "playing") return;

    gameState = "lost";

    updateHUD();

    panelTitle.textContent = "Mission Failed";

    panelText.textContent =
        reason + " Press restart to try again.";

    panelButton.textContent = "Try Again";

    overlay.classList.remove("hidden");

    setMessage("The rescue mission was unsuccessful.");
}

// Win condition
function win() {

    if (gameState !== "playing") return;

    gameState = "won";

    score += Math.max(10, Math.ceil(timeLeft));

    updateHUD();

    panelTitle.textContent =
        level === 1
        ? "Level 1 Complete!"
        : "🎉 Rescue Successful!";

    panelText.textContent =
        level === 1
        ? "Great work! You completed the tutorial. Continue to Level 2 to face moving hazards."
        : "You safely reached the hospital and completed Ambulance Rush. Final score: " + score + ".";

    panelButton.textContent =
        level === 1 ? "Start Level 2" : "Play Again";

    overlay.classList.remove("hidden");

    setMessage("Successful rescue! You earned points.");
}

// Restart game
function restartGame() {

    level = 1;
    score = 0;

    startLevel();
}

// Handle start and next-level buttons
function panelAction() {

    if (gameState === "intro" || gameState === "lost") {
        restartGame();
        return;
    }

    if (gameState === "won" && level === 1) {
        level = 2;
        startLevel();
        return;
    }

    if (gameState === "won" && level === 2) {
        restartGame();
        return;
    }
}

// Update game
function update(dt) {

    if (gameState !== "playing") return;

    // Countdown timer
    timerAccumulator += dt;

    if (timerAccumulator >= 1) {

        const seconds = Math.floor(timerAccumulator);

        timeLeft -= seconds;
        timerAccumulator -= seconds;

        if (timeLeft <= 0) {

            timeLeft = 0;

            lose("Time ran out.");
        }

        updateHUD();
    }

    // Moving hazards in Level 2
    if (level === 2) {

        hazards.forEach((h, i) => {

            if (h.type === "traffic") {

                h.phase += dt * (i === 0 ? 1.8 : 1.35);

                h.y = h.baseY + Math.sin(h.phase) * 65;
            }
        });
    }

    // Ambulance movement
    if (route.length) {

        const speed = 165;

        const target =
            route[Math.min(routeProgress + 1, route.length - 1)];

        const dx = target.x - ambulance.x;
        const dy = target.y - ambulance.y;

        const dist = Math.hypot(dx, dy);

        ambulance.angle = Math.atan2(dy, dx);

        if (dist < speed * dt + 2) {

            ambulance.x = target.x;
            ambulance.y = target.y;

            routeProgress++;

            if (routeProgress >= route.length - 1) {
                win();
                return;
            }

        } else {

            ambulance.x += dx / dist * speed * dt;
            ambulance.y += dy / dist * speed * dt;
        }

        // Collision detection
        for (const h of hazards) {

            if (distance(ambulance, h) < h.r + 14) {

                lose("The ambulance collided with a road hazard.");

                return;
            }
        }
    }
}

// Draw road and buildings
function drawRoad() {

    ctx.fillStyle = "#9fbd91";
    ctx.fillRect(0, 0, 900, 500);

    // Buildings
    const buildings = [
        [30,35,115,75],
        [190,30,105,65],
        [360,25,95,70],
        [690,25,150,75],
        [25,365,130,90],
        [205,385,110,65],
        [680,370,165,85]
    ];

    buildings.forEach((b, i) => {

        ctx.fillStyle = i % 2 ? "#d7b99b" : "#d5dce0";

        ctx.fillRect(...b);

        ctx.strokeStyle = "#718493";
        ctx.lineWidth = 3;

        ctx.strokeRect(...b);

        ctx.fillStyle = "#8bb6ce";

        for (let x = b[0] + 15; x < b[0] + b[2] - 12; x += 32) {

            for (let y = b[1] + 12; y < b[1] + b[3] - 10; y += 28) {

                ctx.fillRect(x, y, 13, 12);
            }
        }
    });

    // Main road
    ctx.fillStyle = "#414c55";

    ctx.fillRect(0, 205, 900, 90);

    ctx.strokeStyle = "#f5df7b";
    ctx.lineWidth = 4;
    ctx.setLineDash([22, 18]);

    ctx.beginPath();
    ctx.moveTo(0, 250);
    ctx.lineTo(900, 250);
    ctx.stroke();

    ctx.setLineDash([]);

    // Curved road for Route B
    ctx.strokeStyle = "#414c55";
    ctx.lineWidth = 72;
    ctx.lineCap = "round";

    ctx.beginPath();

    ctx.moveTo(90,250);
    ctx.lineTo(170,130);
    ctx.lineTo(320,105);
    ctx.lineTo(480,110);
    ctx.lineTo(640,135);
    ctx.lineTo(750,180);
    ctx.lineTo(810,250);

    ctx.stroke();

    // Road markings
    ctx.strokeStyle = "#f5df7b";
    ctx.lineWidth = 3;
    ctx.setLineDash([18, 16]);

    ctx.beginPath();

    ctx.moveTo(90,250);
    ctx.lineTo(170,130);
    ctx.lineTo(320,105);
    ctx.lineTo(480,110);
    ctx.lineTo(640,135);
    ctx.lineTo(750,180);
    ctx.lineTo(810,250);

    ctx.stroke();

    ctx.setLineDash([]);

    // Hospital
    ctx.fillStyle = "#fff";
    ctx.fillRect(790, 205, 85, 90);

    ctx.strokeStyle = "#c43d45";
    ctx.lineWidth = 5;

    ctx.strokeRect(790, 205, 85, 90);

    ctx.fillStyle = "#c43d45";

    ctx.fillRect(825, 218, 15, 50);
    ctx.fillRect(807, 235, 50, 15);

    ctx.fillStyle = "#15364c";
    ctx.font = "bold 15px Arial";
    ctx.textAlign = "center";

    ctx.fillText("HOSPITAL", 832, 315);

    ctx.textAlign = "left";

    ctx.fillStyle = "#fff";
    ctx.font = "bold 16px Arial";

    ctx.fillText("START", 45, 320);

// Route A label - Straight road
ctx.fillStyle = "#ffffff";
ctx.font = "bold 18px Arial";
ctx.textAlign = "center";

ctx.fillText("ROUTE A", 300, 235);

// Route B label - Upper curved road
ctx.fillStyle = "#ffffff";
ctx.fillText("ROUTE B", 450, 85);

// Route descriptions
ctx.font = "bold 12px Arial";
ctx.fillStyle = "#ffeb3b";

ctx.fillText("SHORT ROUTE", 300, 275);
ctx.fillText("SAFER ROUTE", 450, 155);

ctx.textAlign = "left";

}

// Draw ambulance
function drawAmbulance() {

    ctx.save();

    ctx.translate(ambulance.x, ambulance.y);
    ctx.rotate(ambulance.angle);

    ctx.fillStyle = "#f8f8f8";
    ctx.strokeStyle = "#16374c";
    ctx.lineWidth = 3;

    ctx.fillRect(-23, -13, 46, 26);
    ctx.strokeRect(-23, -13, 46, 26);

    // Red medical cross
    ctx.fillStyle = "#c83e48";

    ctx.fillRect(-5, -11, 10, 22);
    ctx.fillRect(-11, -5, 22, 10);

    // Window
    ctx.fillStyle = "#9ed8f1";
    ctx.fillRect(10, -9, 9, 18);

    // Wheels
    ctx.fillStyle = "#222";

    ctx.fillRect(-16, -16, 9, 4);
    ctx.fillRect(8, -16, 9, 4);
    ctx.fillRect(-16, 12, 9, 4);
    ctx.fillRect(8, 12, 9, 4);

    // Siren light
    ctx.fillStyle = "#e23c45";
    ctx.fillRect(-12, -18, 12, 5);

    ctx.restore();
}

// Draw obstacles
function drawHazards() {

    hazards.forEach(h => {

        ctx.beginPath();

        ctx.fillStyle =
            h.type === "block" ? "#e6a13b" : "#316b91";

        ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2);

        ctx.fill();

        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 3;

        ctx.stroke();

        ctx.fillStyle = "#fff";
        ctx.font = "bold 13px Arial";
        ctx.textAlign = "center";

        ctx.fillText(
            h.type === "block" ? "!" : "🚗",
            h.x,
            h.y + 5
        );
    });

    ctx.textAlign = "left";
}

// Draw selected route
function drawRoute() {

    if (!route.length) return;

    ctx.strokeStyle = "#49e0a1";
    ctx.lineWidth = 5;
    ctx.setLineDash([10, 8]);

    ctx.beginPath();

    ctx.moveTo(route[0].x, route[0].y);

    route.slice(1).forEach(p => {
        ctx.lineTo(p.x, p.y);
    });

    ctx.stroke();

    ctx.setLineDash([]);
}

// Draw complete game scene
function render() {

    drawRoad();
    drawRoute();
    drawHazards();
    drawAmbulance();

    ctx.fillStyle = "#18374c";
    ctx.font = "bold 15px Arial";

    ctx.fillText("Choose a route below", 18, 480);

    if (routeName) {

        ctx.fillText(
            "Selected: Route " + routeName,
            720,
            480
        );
    }
}

// Main animation loop
function loop(timestamp) {

    if (!lastTime) {
        lastTime = timestamp;
    }

    const dt = Math.min((timestamp - lastTime) / 1000, 0.05);

    lastTime = timestamp;

    update(dt);
    render();
    updateHUD();

    requestAnimationFrame(loop);
}

// Button events
document.getElementById("routeA")
    .addEventListener("click", () => chooseRoute("A"));

document.getElementById("routeB")
    .addEventListener("click", () => chooseRoute("B"));

document.getElementById("restart")
    .addEventListener("click", restartGame);

panelButton.addEventListener("click", panelAction);

// Ambulance siren
function toggleSiren() {

    sirenOn = !sirenOn;

    const button = document.getElementById("siren");

    if (sirenOn) {

        const AudioCtx =
            window.AudioContext || window.webkitAudioContext;

        if (AudioCtx) {

            audioContext = audioContext || new AudioCtx();

            sirenOscillator = audioContext.createOscillator();

            sirenGain = audioContext.createGain();

            sirenOscillator.type = "sawtooth";

            sirenOscillator.frequency.value = 650;

            sirenGain.gain.value = 0.025;

            sirenOscillator.connect(sirenGain);

            sirenGain.connect(audioContext.destination);

            sirenOscillator.start();

            let high = true;

            sirenOscillator._toneTimer = setInterval(() => {

                if (!sirenOn) return;

                sirenOscillator.frequency.setTargetAtTime(
                    high ? 900 : 550,
                    audioContext.currentTime,
                    0.08
                );

                high = !high;

            }, 450);
        }

        button.textContent = "🔊 Siren: On";

    } else {

        if (sirenOscillator) {

            clearInterval(sirenOscillator._toneTimer);

            try {
                sirenOscillator.stop();
            } catch (e) {}

            sirenOscillator = null;
        }

        button.textContent = "🔇 Siren: Off";
    }
}

document.getElementById("siren")
    .addEventListener("click", toggleSiren);

// Initial display
updateHUD();
render();

requestAnimationFrame(loop);
(() => {
  "use strict";

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const timerElement = document.getElementById("timer");
  const scoreElement = document.getElementById("score");
  const safetyElement = document.getElementById("safety");
  const levelElement = document.getElementById("levelLabel");
  const missionElement = document.getElementById("mission");
  const messageElement = document.getElementById("message");
  const startButton = document.getElementById("startButton");
  const restartButton = document.getElementById("restartButton");

  const CELL = 64;
  const COLUMNS = 13;
  const ROWS = 9;
  const OFFSET_X = (canvas.width - CELL * COLUMNS) / 2;
  const OFFSET_Y = (canvas.height - CELL * ROWS) / 2;
  const MOVE_DELAY = 145;
  const MAX_SAFETY = 3;
  const DIRECTIONS = {
    ArrowUp: { x: 0, y: -1 },
    w: { x: 0, y: -1 },
    ArrowDown: { x: 0, y: 1 },
    s: { x: 0, y: 1 },
    ArrowLeft: { x: -1, y: 0 },
    a: { x: -1, y: 0 },
    ArrowRight: { x: 1, y: 0 },
    d: { x: 1, y: 0 }
  };

  const levels = [
    {
      name: "Tutorial route",
      time: 45,
      start: { col: 0, row: 8 },
      goal: { col: 12, row: 0 },
      roadblocks: [{ col: 6, row: 4 }, { col: 4, row: 2 }],
      hazards: [],
      instruction: "Level 1: reach the hospital. Find a way around the roadblocks."
    },
    {
      name: "Rush-hour response",
      time: 55,
      start: { col: 0, row: 8 },
      goal: { col: 12, row: 0 },
      roadblocks: [{ col: 6, row: 4 }],
      hazards: [
        { col: 4, row: 4, group: 0 },
        { col: 8, row: 2, group: 0 },
        { col: 8, row: 4, group: 1 },
        { col: 6, row: 6, group: 1 }
      ],
      instruction: "Level 2: rush-hour hazards switch every 4 seconds. Time your crossing."
    }
  ];

  let levelIndex = 0;
  let level = levels[levelIndex];
  let ambulance = { ...level.start };
  let status = "ready";
  let timeLeft = level.time;
  let score = 0;
  let safety = MAX_SAFETY;
  let elapsed = 0;
  let lastMoveAt = 0;
  let hazardHitCooldown = 0;
  let currentDirection = null;
  let message = "Ready for dispatch. Choose your route.";
  let previousFrame = 0;

  function isRoad(col, row) {
    return col % 2 === 0 || row % 2 === 0;
  }

  function hasObjectAt(objects, col, row) {
    return objects.some((object) => object.col === col && object.row === row);
  }

  function activeHazardAt(col, row) {
    const activeGroup = Math.floor(elapsed / 4) % 2;
    return level.hazards.some((hazard) =>
      hazard.col === col && hazard.row === row && hazard.group === activeGroup
    );
  }

  function setMessage(text) {
    message = text;
    messageElement.textContent = text;
  }

  function updateHud() {
    timerElement.textContent = String(Math.max(0, Math.ceil(timeLeft)));
    scoreElement.textContent = String(score);
    safetyElement.textContent = `${"♥ ".repeat(safety)}${"♡ ".repeat(MAX_SAFETY - safety)}`.trim();
    safetyElement.setAttribute("aria-label", `${safety} safety points`);
    levelElement.textContent = `LEVEL ${levelIndex + 1} / ${levels.length}`;
    missionElement.textContent = level.name;

    if (status === "ready") {
      startButton.textContent = `Start Level ${levelIndex + 1}`;
    } else if (status === "won" && levelIndex === 0) {
      startButton.textContent = "Next Level";
    } else if (status === "won" || status === "lost") {
      startButton.textContent = "Play Again";
    } else {
      startButton.textContent = "In Progress";
    }
    startButton.disabled = status === "playing";
  }

  function drawBackground() {
    ctx.fillStyle = "#18332f";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (let row = 0; row < ROWS; row += 1) {
      for (let col = 0; col < COLUMNS; col += 1) {
        const x = OFFSET_X + col * CELL;
        const y = OFFSET_Y + row * CELL;

        if (isRoad(col, row)) {
          ctx.fillStyle = (col + row) % 4 === 0 ? "#344356" : "#39495c";
          ctx.fillRect(x, y, CELL, CELL);
          drawRoadMarkings(x, y, col, row);
        } else {
          ctx.fillStyle = "#24423a";
          ctx.fillRect(x + 4, y + 4, CELL - 8, CELL - 8);
          ctx.fillStyle = "#2c4b40";
          ctx.fillRect(x + 9, y + 9, CELL - 18, CELL - 18);
          ctx.fillStyle = "rgba(142, 177, 133, 0.2)";
          ctx.beginPath();
          ctx.arc(x + 20, y + 21, 5, 0, Math.PI * 2);
          ctx.arc(x + 42, y + 40, 6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  function drawRoadMarkings(x, y, col, row) {
    ctx.save();
    ctx.strokeStyle = "rgba(224, 204, 139, 0.42)";
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 7]);
    ctx.beginPath();
    if (row % 2 === 0 && col % 2 !== 0) {
      ctx.moveTo(x, y + CELL / 2);
      ctx.lineTo(x + CELL, y + CELL / 2);
    } else if (col % 2 === 0 && row % 2 !== 0) {
      ctx.moveTo(x + CELL / 2, y);
      ctx.lineTo(x + CELL / 2, y + CELL);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawRoadblock(block) {
    const x = OFFSET_X + block.col * CELL;
    const y = OFFSET_Y + block.row * CELL;
    ctx.save();
    ctx.translate(x + CELL / 2, y + CELL / 2);
    ctx.fillStyle = "#f3a343";
    ctx.fillRect(-21, -8, 42, 16);
    ctx.fillStyle = "#253247";
    for (let stripe = -15; stripe <= 15; stripe += 15) {
      ctx.save();
      ctx.translate(stripe, 0);
      ctx.rotate(-0.65);
      ctx.fillRect(-3, -11, 6, 22);
      ctx.restore();
    }
    ctx.fillStyle = "#e7a24f";
    ctx.fillRect(-15, 8, 5, 8);
    ctx.fillRect(10, 8, 5, 8);
    ctx.restore();
  }

  function drawHazard(hazard, active) {
    const x = OFFSET_X + hazard.col * CELL + CELL / 2;
    const y = OFFSET_Y + hazard.row * CELL + CELL / 2;
    ctx.save();
    ctx.globalAlpha = active ? 1 : 0.35;
    ctx.fillStyle = active ? "rgba(255, 113, 69, 0.22)" : "rgba(231, 183, 92, 0.15)";
    ctx.beginPath();
    ctx.arc(x, y, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = active ? "#ff754a" : "#e4bd70";
    ctx.beginPath();
    ctx.moveTo(x, y - 16);
    ctx.lineTo(x + 15, y + 12);
    ctx.lineTo(x - 15, y + 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#382d29";
    ctx.font = "bold 15px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("!", x, y + 3);
    ctx.restore();
  }

  function drawHospital() {
    const x = OFFSET_X + level.goal.col * CELL;
    const y = OFFSET_Y + level.goal.row * CELL;
    ctx.save();
    ctx.fillStyle = "#237a65";
    ctx.beginPath();
    ctx.arc(x + CELL / 2, y + CELL / 2, 25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#effff8";
    ctx.fillRect(x + 27, y + 20, 10, 26);
    ctx.fillRect(x + 19, y + 28, 26, 10);
    ctx.strokeStyle = "rgba(226, 255, 243, 0.75)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x + CELL / 2, y + CELL / 2, 29, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawAmbulance() {
    const x = OFFSET_X + ambulance.col * CELL;
    const y = OFFSET_Y + ambulance.row * CELL;
    const centerX = x + CELL / 2;
    const centerY = y + CELL / 2;
    const flash = Math.floor(performance.now() / 180) % 2 === 0;

    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.shadowColor = "rgba(0, 0, 0, 0.35)";
    ctx.shadowBlur = 8;
    ctx.fillStyle = "#f2f4f6";
    roundedRect(-21, -14, 42, 28, 7);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#c8d4df";
    ctx.fillRect(-17, -10, 12, 20);
    ctx.fillStyle = "#f7fbff";
    ctx.fillRect(-3, -11, 17, 22);
    ctx.fillStyle = "#e85a60";
    ctx.fillRect(4, -10, 5, 20);
    ctx.fillRect(-3, -3, 19, 5);
    ctx.fillStyle = flash ? "#67c8ff" : "#f76c71";
    roundedRect(-12, -18, 12, 5, 2);
    ctx.fill();
    ctx.fillStyle = flash ? "#f76c71" : "#67c8ff";
    roundedRect(2, -18, 12, 5, 2);
    ctx.fill();
    ctx.fillStyle = "#273342";
    ctx.fillRect(-13, 12, 8, 4);
    ctx.fillRect(7, 12, 8, 4);
    ctx.restore();
  }

  function roundedRect(x, y, width, height, radius) {
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
  }

  function drawOverlay() {
    if (status === "playing") return;

    const title = status === "ready"
      ? "EMERGENCY CALL"
      : status === "won"
        ? (levelIndex === levels.length - 1 ? "MISSION COMPLETE" : "ROUTE CLEARED")
        : "CALL OUT OF TIME";
    const subtitle = status === "ready"
      ? level.instruction
      : status === "won"
        ? (levelIndex === levels.length - 1
          ? `Both emergencies answered. Final score: ${score}.`
          : `Great driving! ${Math.ceil(timeLeft)} seconds left. Continue to rush hour.`)
        : message;

    ctx.fillStyle = "rgba(9, 17, 28, 0.62)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#f4f8ff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "800 27px system-ui, sans-serif";
    ctx.fillText(title, canvas.width / 2, canvas.height / 2 - 22);
    ctx.fillStyle = "#cfdaea";
    ctx.font = "14px system-ui, sans-serif";
    ctx.fillText(subtitle, canvas.width / 2, canvas.height / 2 + 17, canvas.width - 80);
  }

  function draw() {
    drawBackground();
    level.roadblocks.forEach(drawRoadblock);
    level.hazards.forEach((hazard) => drawHazard(hazard, activeHazardAt(hazard.col, hazard.row)));
    drawHospital();
    drawAmbulance();
    drawOverlay();
  }

  function beginLevel(index) {
    levelIndex = index;
    level = levels[levelIndex];
    ambulance = { ...level.start };
    timeLeft = level.time;
    elapsed = 0;
    hazardHitCooldown = 0;
    currentDirection = null;
    lastMoveAt = performance.now();
    status = "playing";
    setMessage(level.instruction);
    updateHud();
  }

  function resetGame() {
    levelIndex = 0;
    level = levels[levelIndex];
    ambulance = { ...level.start };
    timeLeft = level.time;
    score = 0;
    safety = MAX_SAFETY;
    elapsed = 0;
    hazardHitCooldown = 0;
    currentDirection = null;
    status = "ready";
    setMessage("Ready for dispatch. Choose your route.");
    updateHud();
    draw();
  }

  function finishLevel() {
    if (status !== "playing") return;
    status = "won";
    score += 250 + Math.ceil(timeLeft) * 10 + safety * 100;
    currentDirection = null;
    setMessage("Emergency reached. Excellent route choice!");
    updateHud();
  }

  function loseGame(reason) {
    if (status !== "playing") return;
    status = "lost";
    currentDirection = null;
    setMessage(reason);
    updateHud();
  }

  function tryMove() {
    if (!currentDirection || status !== "playing") return;
    const delta = DIRECTIONS[currentDirection];
    if (!delta) return;

    const nextCol = ambulance.col + delta.x;
    const nextRow = ambulance.row + delta.y;
    if (nextCol < 0 || nextCol >= COLUMNS || nextRow < 0 || nextRow >= ROWS) return;
    if (!isRoad(nextCol, nextRow) || hasObjectAt(level.roadblocks, nextCol, nextRow)) return;

    if (activeHazardAt(nextCol, nextRow)) {
      if (hazardHitCooldown <= 0) {
        safety -= 1;
        hazardHitCooldown = 1.25;
        setMessage(`Hazard in the way! ${safety} safety point${safety === 1 ? "" : "s"} left.`);
        if (safety <= 0) {
          loseGame("The ambulance is too damaged to continue. Try another route.");
        }
        updateHud();
      }
      return;
    }

    ambulance.col = nextCol;
    ambulance.row = nextRow;
    if (ambulance.col === level.goal.col && ambulance.row === level.goal.row) {
      finishLevel();
    }
  }

  function handleKeyDown(event) {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (!DIRECTIONS[key]) return;
    event.preventDefault();
    currentDirection = key;
    if (status === "ready") {
      status = "playing";
      lastMoveAt = performance.now();
      setMessage(level.instruction);
      updateHud();
    }
  }

  function handleKeyUp(event) {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (key === currentDirection) currentDirection = null;
  }

  function handleStart() {
    if (status === "playing") return;
    if (status === "ready") {
      status = "playing";
      setMessage(level.instruction);
    } else if (status === "won" && levelIndex < levels.length - 1) {
      beginLevel(levelIndex + 1);
      return;
    } else {
      resetGame();
      status = "playing";
      setMessage(level.instruction);
    }
    lastMoveAt = performance.now();
    updateHud();
  }

  function update(deltaSeconds, now) {
    if (status !== "playing") return;
    elapsed += deltaSeconds;
    timeLeft -= deltaSeconds;
    hazardHitCooldown = Math.max(0, hazardHitCooldown - deltaSeconds);

    if (timeLeft <= 0) {
      timeLeft = 0;
      loseGame("Time ran out before the ambulance reached the hospital.");
      return;
    }

    if (now - lastMoveAt >= MOVE_DELAY) {
      tryMove();
      lastMoveAt = now;
    }
    updateHud();
  }

  function frame(now) {
    const deltaSeconds = previousFrame === 0 ? 0 : Math.min((now - previousFrame) / 1000, 0.05);
    previousFrame = now;
    update(deltaSeconds, now);
    draw();
    requestAnimationFrame(frame);
  }

  window.addEventListener("keydown", handleKeyDown);
  window.addEventListener("keyup", handleKeyUp);
  window.addEventListener("blur", () => {
    currentDirection = null;
  });
  startButton.addEventListener("click", handleStart);
  restartButton.addEventListener("click", resetGame);
  canvas.addEventListener("pointerdown", () => canvas.focus());

  updateHud();
  draw();
  requestAnimationFrame(frame);
})();
