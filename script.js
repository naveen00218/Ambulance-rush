
let level = 1;
let score = 0;
let time = 60;
let timerInterval;
let gameOver = false;

let sirenContext;
let sirenOscillator;
let sirenGain;
let sirenInterval;

function startSiren() {
    if (sirenInterval) return;

    sirenContext = new (window.AudioContext || window.webkitAudioContext)();

    sirenOscillator = sirenContext.createOscillator();
    sirenGain = sirenContext.createGain();

    sirenOscillator.type = "sawtooth";
    sirenOscillator.frequency.value = 650;

    sirenGain.gain.value = 0.035;

    sirenOscillator.connect(sirenGain);
    sirenGain.connect(sirenContext.destination);

    sirenOscillator.start();

    let high = false;

    sirenInterval = setInterval(() => {
        high = !high;
        sirenOscillator.frequency.setTargetAtTime(
            high ? 900 : 550,
            sirenContext.currentTime,
            0.1
        );
    }, 450);
}

function stopSiren() {
    if (sirenInterval) {
        clearInterval(sirenInterval);
        sirenInterval = null;
    }

    if (sirenOscillator) {
        sirenOscillator.stop();
        sirenOscillator = null;
    }
}

const levels = {
    1: [
        { time: 3, safe: true },
        { time: 5, safe: true },
        { time: 2, safe: false }
    ],
    2: [
        { time: 4, safe: true },
        { time: 6, safe: true },
        { time: 2, safe: false }
    ]
};

function startTimer() {
    clearInterval(timerInterval);

    timerInterval = setInterval(() => {
        if (gameOver) return;

        time--;
        document.getElementById("timer").textContent = time;

        if (time <= 0) {
            clearInterval(timerInterval);
            gameOver = true;
            document.getElementById("message").textContent =
                "Time is up! Emergency failed. Restart the game.";
            disableRoutes();
        }
    }, 1000);
}

function chooseRoute(routeNumber) {
    if (gameOver) return;

    const route = levels[level][routeNumber - 1];

    if (!route) return;

    if (!route.safe) {
        document.getElementById("message").textContent =
            "⚠️ Dangerous route! Choose a safe road.";
        return;
    }

    // Stop the player selecting multiple routes
    document.querySelectorAll(".routes button").forEach(button => {
        button.disabled = true;
    });

    // Find the ambulance
    const ambulance = document.getElementById("ambulance");

    // Position ambulance on the selected road
    ambulance.style.transition = "none";
    ambulance.style.left = "5px";
    ambulance.style.top = (25 + (routeNumber - 1) * 67) + "px";

    ambulance.classList.add("moving");
    startSiren();

    document.getElementById("message").textContent =
        "🚑 Ambulance is travelling to the hospital!";

    // Start movement animation
    requestAnimationFrame(() => {
        requestAnimationFrame(() => {
            ambulance.style.transition = "left 2s linear, top 0.3s ease";
            ambulance.style.left = "calc(100% - 42px)";
        });
    });

    // Complete the emergency after movement
    setTimeout(() => {
        stopSiren();

        if (gameOver) return;

        score += 100;
        document.getElementById("score").textContent = score;

        document.getElementById("message").textContent =
            "🏥 Success! Ambulance reached the hospital!";

        clearInterval(timerInterval);

        if (level === 1) {
            document.getElementById("nextLevel").hidden = false;
        } else {
            document.getElementById("message").textContent =
                "🎉 Congratulations! You completed Ambulance Rush!";
        }

    }, 2200);
}


function disableRoutes() {
    document.querySelectorAll(".routes button").forEach(button => {
        button.disabled = true;
    });
}

function startNextLevel() {
    level = 2;
    time = 60;
    gameOver = false;

    document.getElementById("level").textContent = level;
    document.getElementById("timer").textContent = time;
    document.getElementById("message").textContent =
        "Level 2: Choose your safest route!";

    document.getElementById("nextLevel").hidden = true;

    document.querySelectorAll(".routes button").forEach((button, index) => {
        const route = levels[2][index];

        button.innerHTML =
            `Route ${String.fromCharCode(65 + index)}<br>
            ${route.time} Minutes<br>
            ${route.safe ? "Safe" : "Dangerous"}`;

        button.disabled = false;
    });

    startTimer();
}

function restartGame() {
    level = 1;
    score = 0;
    time = 60;
    gameOver = false;

    document.getElementById("level").textContent = 1;
    document.getElementById("score").textContent = 0;
    document.getElementById("timer").textContent = 60;
    document.getElementById("message").textContent =
        "Choose a route to begin!";

    document.getElementById("nextLevel").hidden = true;

    document.querySelectorAll(".routes button").forEach((button, index) => {
        const route = levels[1][index];

        button.innerHTML =
            `Route ${String.fromCharCode(65 + index)}<br>
            ${route.time} Minutes<br>
            ${route.safe ? "Safe" : "Dangerous"}`;

        button.disabled = false;
    });

    startTimer();
}
function startGame() {
    document.getElementById("introScreen").style.display = "none";

    document.getElementById("gameScreen").style.display = "block";

    restartGame();
}