const gameScreen = document.getElementById("game");
const pipeTrack = document.getElementById("pipesLayer");
const birdSprite = document.getElementById("bird");
const scoreLabel = document.getElementById("scoreValue");
const bestLabel = document.getElementById("bestValue");
const overlayCard = document.getElementById("overlay");
const overlayText = document.getElementById("overlayMessage");
const startGameButton = document.getElementById("startButton");

const groundHeight = 96;
const pipeWidth = 96;
const pipeGap = 180;
const pipeSpeed = 320;
const spawnEvery = 1.45;
const gravityPull = 1600;
const jumpVelocity = -520;
const birdSize = 48;
const skySpeed = 80;
const groundSpeed = pipeSpeed;
const birdStartXRatio = 0.18;
const birdStartYRatio = 0.42;

const saveKey = "flappy-best-score";

const gameState = {
    screenWidth: window.innerWidth,
    screenHeight: window.innerHeight,
    floorTop: window.innerHeight - groundHeight,
    birdX: window.innerWidth * birdStartXRatio,
    hasStarted: false,
    isPlaying: false,
    isGameOver: false,
    score: 0,
    bestScore: Number(localStorage.getItem(saveKey) || 0),
    backgroundShift: 0,
    groundShift: 0,
    timeSinceLastPipe: 0,
    pipes: [],
    bird: {
        y: window.innerHeight * birdStartYRatio,
        velocityY: 0,
        angle: 0,
        flapFrame: 0,
        flapTimer: 0
    }
};

bestLabel.textContent = String(gameState.bestScore);

function placeBirdAtStart() {
    gameState.bird.y = gameState.screenHeight * birdStartYRatio;
    gameState.bird.velocityY = 0;
    gameState.bird.angle = 0;
    gameState.bird.flapFrame = 0;
    gameState.bird.flapTimer = 0;
}

function updateLayoutValues() {
    gameState.screenWidth = window.innerWidth;
    gameState.screenHeight = window.innerHeight;
    gameState.floorTop = gameState.screenHeight - groundHeight;
    gameState.birdX = gameState.screenWidth * birdStartXRatio;

    if (!gameState.hasStarted) {
        placeBirdAtStart();
        return;
    }

    const maxBirdY = gameState.floorTop - birdSize * 0.45;
    gameState.bird.y = Math.min(gameState.bird.y, maxBirdY);
}

function makePipePiece(isTopPipe) {
    const piece = document.createElement("div");
    piece.className = `pipe ${isTopPipe ? "top" : "bottom"}`;

    const cap = document.createElement("div");
    cap.className = "pipe-cap";

    const body = document.createElement("div");
    body.className = "pipe-body";

    piece.append(cap, body);
    pipeTrack.append(piece);
    return piece;
}

function removeAllPipes() {
    for (const pipe of gameState.pipes) {
        pipe.topNode.remove();
        pipe.bottomNode.remove();
    }

    gameState.pipes = [];
}

function showOverlay(message, buttonLabel) {
    overlayText.textContent = message;
    startGameButton.textContent = buttonLabel;
    overlayCard.classList.add("visible");
}

function hideOverlay() {
    overlayCard.classList.remove("visible");
}

function resetRound(showMenu = true) {
    gameState.hasStarted = false;
    gameState.isPlaying = false;
    gameState.isGameOver = false;
    gameState.score = 0;
    gameState.backgroundShift = 0;
    gameState.groundShift = 0;
    gameState.timeSinceLastPipe = 0;

    removeAllPipes();
    placeBirdAtStart();

    scoreLabel.textContent = "0";

    if (showMenu) {
        showOverlay("Press space to start and flap through the pipes.", "Start Game");
    } else {
        hideOverlay();
    }
}

function startRound() {
    gameState.hasStarted = true;
    gameState.isPlaying = true;
    gameState.isGameOver = false;
    gameState.timeSinceLastPipe = spawnEvery * 0.45;
    hideOverlay();
    flapBird();
}

function finishRound() {
    if (gameState.isGameOver) {
        return;
    }

    gameState.isPlaying = false;
    gameState.isGameOver = true;
    gameState.bestScore = Math.max(gameState.bestScore, gameState.score);

    localStorage.setItem(saveKey, String(gameState.bestScore));
    bestLabel.textContent = String(gameState.bestScore);

    showOverlay(`Game over. You scored ${gameState.score}. Press R or use the button to try again.`, "Play Again");
}

function flapBird() {
    if (gameState.isGameOver) {
        return;
    }

    gameState.bird.velocityY = jumpVelocity;
    gameState.bird.angle = -10;
}

function addPipe() {
    const topSafeZone = 80;
    const bottomSafeZone = groundHeight + 80;
    const smallestGapTop = topSafeZone;
    const largestGapTop = gameState.screenHeight - bottomSafeZone - pipeGap;
    const randomGapTop =
        smallestGapTop + Math.random() * Math.max(1, largestGapTop - smallestGapTop);

    gameState.pipes.push({
        x: gameState.screenWidth + 120,
        gapTop: randomGapTop,
        gapBottom: randomGapTop + pipeGap,
        hasScored: false,
        topNode: makePipePiece(true),
        bottomNode: makePipePiece(false)
    });
}

function getBirdHitbox() {
    return {
        left: gameState.birdX - birdSize * 0.22,
        top: gameState.bird.y - birdSize * 0.16,
        width: birdSize * 0.7,
        height: birdSize * 0.58
    };
}

function updateIdleBird(dt) {
    gameState.bird.flapTimer += dt;
    gameState.bird.flapFrame = Math.floor(gameState.bird.flapTimer * 6) % 4;
    gameState.bird.y = gameState.screenHeight * birdStartYRatio + Math.sin(performance.now() / 220) * 8;
}

function updateBird(dt) {
    if (!gameState.hasStarted) {
        updateIdleBird(dt);
        return;
    }

    if (gameState.isGameOver) {
        return;
    }

    gameState.bird.velocityY += gravityPull * dt;
    gameState.bird.y += gameState.bird.velocityY * dt;
    gameState.bird.angle = Math.min(32, gameState.bird.angle + 95 * dt);
    gameState.bird.flapTimer += dt;
    gameState.bird.flapFrame = Math.floor(gameState.bird.flapTimer * 12) % 4;

    if (gameState.bird.y - birdSize * 0.45 <= 0) {
        gameState.bird.y = birdSize * 0.45;
        finishRound();
        return;
    }

    if (gameState.bird.y + birdSize * 0.45 >= gameState.floorTop) {
        gameState.bird.y = gameState.floorTop - birdSize * 0.45;
        finishRound();
    }
}

function updatePipes(dt) {
    if (!gameState.isPlaying) {
        return;
    }

    gameState.timeSinceLastPipe += dt;
    if (gameState.timeSinceLastPipe >= spawnEvery) {
        gameState.timeSinceLastPipe = 0;
        addPipe();
    }

    const birdBox = getBirdHitbox();

    for (const pipe of gameState.pipes) {
        pipe.x -= pipeSpeed * dt;

        if (!pipe.hasScored && pipe.x + pipeWidth < gameState.birdX) {
            pipe.hasScored = true;
            gameState.score += 1;
            scoreLabel.textContent = String(gameState.score);
        }

        const overlapsHorizontally =
            birdBox.left < pipe.x + pipeWidth &&
            birdBox.left + birdBox.width > pipe.x;

        const hitsUpperPipe = birdBox.top < pipe.gapTop;
        const hitsLowerPipe = birdBox.top + birdBox.height > pipe.gapBottom;

        if (overlapsHorizontally && (hitsUpperPipe || hitsLowerPipe)) {
            finishRound();
            return;
        }
    }

    gameState.pipes = gameState.pipes.filter((pipe) => {
        const isStillVisible = pipe.x + pipeWidth > -120;

        if (!isStillVisible) {
            pipe.topNode.remove();
            pipe.bottomNode.remove();
        }

        return isStillVisible;
    });
}

function updateScrolling(dt) {
    if (!gameState.isPlaying) {
        return;
    }

    gameState.backgroundShift -= skySpeed * dt;
    gameState.groundShift -= groundSpeed * dt;
}

function drawBird() {
    birdSprite.style.left = `${gameState.birdX}px`;
    birdSprite.style.top = `${gameState.bird.y}px`;
    birdSprite.style.transform = `translate(-50%, -50%) rotate(${gameState.bird.angle}deg)`;
    birdSprite.style.backgroundPosition = `${-gameState.bird.flapFrame * birdSize}px 0`;
}

function drawPipes() {
    for (const pipe of gameState.pipes) {
        const topHeight = pipe.gapTop;
        const bottomHeight = gameState.floorTop - pipe.gapBottom;

        pipe.topNode.style.left = `${pipe.x}px`;
        pipe.topNode.style.top = "0px";
        pipe.topNode.style.height = `${topHeight}px`;

        pipe.bottomNode.style.left = `${pipe.x}px`;
        pipe.bottomNode.style.top = `${pipe.gapBottom}px`;
        pipe.bottomNode.style.height = `${bottomHeight}px`;
    }
}

function drawScrollingLayers() {
    gameScreen.style.setProperty("--background-offset", `${gameState.backgroundShift}px`);
    gameScreen.style.setProperty("--ground-offset", `${gameState.groundShift}px`);
}

function drawFrame() {
    drawScrollingLayers();
    drawBird();
    drawPipes();
}

let lastFrameTime = 0;

function runFrame(now) {
    const dt = Math.min(0.025, (now - lastFrameTime) / 1000 || 0);
    lastFrameTime = now;

    updateScrolling(dt);
    updateBird(dt);
    updatePipes(dt);
    drawFrame();

    requestAnimationFrame(runFrame);
}

startGameButton.addEventListener("click", () => {
    if (gameState.isGameOver) {
        resetRound(false);
    }

    startRound();
});

window.addEventListener("keydown", (event) => {
    if (event.code === "Space") {
        event.preventDefault();

        if (gameState.isGameOver) {
            return;
        }

        if (!gameState.hasStarted) {
            startRound();
        } else {
            flapBird();
        }
    }

    if (event.key.toLowerCase() === "r") {
        event.preventDefault();

        if (gameState.isGameOver) {
            resetRound(false);
            startRound();
            return;
        }

        resetRound(true);
    }
});

window.addEventListener("resize", updateLayoutValues);

updateLayoutValues();
resetRound(true);
drawFrame();
requestAnimationFrame(runFrame);
