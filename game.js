const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");
const statusEl = document.getElementById("status");
const scoreEl = document.getElementById("score");
const extraEl = document.getElementById("extra");
const controlsEl = document.getElementById("controls");
const launcherEl = document.getElementById("launcher");
const startScrollerBtn = document.getElementById("start-scroller");
const startSnakeBtn = document.getElementById("start-snake");
const startBreakoutBtn = document.getElementById("start-breakout");

const MODE = {
    MENU: "menu",
    SNAKE: "snake",
    SCROLLER: "scroller",
    BREAKOUT: "breakout"
};

const SNAKE = {
    cols: 32,
    rows: 18,
    cell: 30,
    step: 0.105
};

const SCROLLER = {
    gravity: 1800,
    moveSpeed: 280,
    jumpSpeed: 700,
    maxFall: 1000,
    worldWidth: 5850,
    groundY: 460,
    floorHeight: 120
};

const BREAKOUT = {
    paddleW: 120,
    paddleH: 16,
    paddleY: 500,
    paddleSpeed: 600,
    ballRadius: 8,
    brickRows: 6,
    brickCols: 12,
    brickW: 70,
    brickH: 22,
    brickGap: 6,
    brickTopOffset: 60,
    initialBallSpeed: 380
};

const keys = new Set();
let jumpQueued = false;
let activeMode = MODE.MENU;
let lastFrame = performance.now();

let snakeState = null;
let scrollerState = null;
let breakoutState = null;

function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}

function intersects(a, b) {
    return (
        a.x < b.x + b.w &&
        a.x + a.w > b.x &&
        a.y < b.y + b.h &&
        a.y + a.h > b.y
    );
}

function setLauncherVisible(visible) {
    launcherEl.style.display = visible ? "flex" : "none";
}

function setMode(nextMode) {
    activeMode = nextMode;
    keys.clear();
    jumpQueued = false;

    if (nextMode === MODE.MENU) {
        setLauncherVisible(true);
        statusEl.textContent = "Status: Choose a game";
        scoreEl.textContent = "Score: 0";
        extraEl.textContent = "Mode: Menu";
        controlsEl.textContent = "Choose a game above, or press 1 for Side Scroller / 2 for Snake / 3 for Breakout.";
        return;
    }

    setLauncherVisible(false);
    if (nextMode === MODE.SNAKE) {
        startSnake();
    } else if (nextMode === MODE.BREAKOUT) {
        startBreakout();
    } else {
        startScroller();
    }
}

function startSnake() {
    snakeState = {
        segments: [
            { x: 10, y: 9 },
            { x: 9, y: 9 },
            { x: 8, y: 9 }
        ],
        dir: { x: 1, y: 0 },
        nextDir: { x: 1, y: 0 },
        food: { x: 20, y: 10 },
        score: 0,
        alive: true,
        accumulator: 0
    };
    placeSnakeFood();
    updateSnakeHud();
    controlsEl.textContent = "Snake: Arrow keys or WASD to move | R restart | Esc menu";
}

function placeSnakeFood() {
    if (!snakeState) return;
    while (true) {
        const food = {
            x: Math.floor(Math.random() * SNAKE.cols),
            y: Math.floor(Math.random() * SNAKE.rows)
        };
        if (!snakeState.segments.some((part) => part.x === food.x && part.y === food.y)) {
            snakeState.food = food;
            return;
        }
    }
}

function setSnakeDirection(code) {
    if (!snakeState || !snakeState.alive) return;

    const candidate = { ...snakeState.nextDir };
    if (code === "ArrowUp" || code === "KeyW") candidate.x = 0, candidate.y = -1;
    if (code === "ArrowDown" || code === "KeyS") candidate.x = 0, candidate.y = 1;
    if (code === "ArrowLeft" || code === "KeyA") candidate.x = -1, candidate.y = 0;
    if (code === "ArrowRight" || code === "KeyD") candidate.x = 1, candidate.y = 0;

    const opposite =
        candidate.x === -snakeState.dir.x &&
        candidate.y === -snakeState.dir.y;

    if (!opposite) {
        snakeState.nextDir = candidate;
    }
}

function updateSnake(dt) {
    if (!snakeState || !snakeState.alive) return;

    snakeState.accumulator += dt;
    while (snakeState.accumulator >= SNAKE.step) {
        snakeState.accumulator -= SNAKE.step;
        snakeState.dir = { ...snakeState.nextDir };

        const head = {
            x: snakeState.segments[0].x + snakeState.dir.x,
            y: snakeState.segments[0].y + snakeState.dir.y
        };

        const hitWall = head.x < 0 || head.x >= SNAKE.cols || head.y < 0 || head.y >= SNAKE.rows;
        const hitSelf = snakeState.segments.some((part) => part.x === head.x && part.y === head.y);
        if (hitWall || hitSelf) {
            snakeState.alive = false;
            updateSnakeHud();
            return;
        }

        snakeState.segments.unshift(head);
        if (head.x === snakeState.food.x && head.y === snakeState.food.y) {
            snakeState.score += 10;
            placeSnakeFood();
        } else {
            snakeState.segments.pop();
        }
    }
    updateSnakeHud();
}

function updateSnakeHud() {
    if (!snakeState) return;
    statusEl.textContent = snakeState.alive ? "Status: Snake Running" : "Status: Snake Game Over";
    scoreEl.textContent = `Score: ${snakeState.score}`;
    extraEl.textContent = `Length: ${snakeState.segments.length}`;
}

function drawSnake() {
    if (!snakeState) return;

    ctx.fillStyle = "#0b132b";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = "rgba(255,255,255,0.06)";
    for (let x = 0; x <= SNAKE.cols; x++) {
        ctx.beginPath();
        ctx.moveTo(x * SNAKE.cell, 0);
        ctx.lineTo(x * SNAKE.cell, canvas.height);
        ctx.stroke();
    }
    for (let y = 0; y <= SNAKE.rows; y++) {
        ctx.beginPath();
        ctx.moveTo(0, y * SNAKE.cell);
        ctx.lineTo(canvas.width, y * SNAKE.cell);
        ctx.stroke();
    }

    ctx.fillStyle = "#ff595e";
    ctx.fillRect(
        snakeState.food.x * SNAKE.cell + 4,
        snakeState.food.y * SNAKE.cell + 4,
        SNAKE.cell - 8,
        SNAKE.cell - 8
    );

    snakeState.segments.forEach((part, index) => {
        ctx.fillStyle = index === 0 ? "#9ef01a" : "#70e000";
        ctx.fillRect(part.x * SNAKE.cell + 2, part.y * SNAKE.cell + 2, SNAKE.cell - 4, SNAKE.cell - 4);
    });

    if (!snakeState.alive) {
        drawOverlay("Snake Game Over", "Press R to restart or Esc for menu");
    }
}

function buildScrollerLevel() {
    const solids = [];

    const groundSegments = [
        { x: 0, w: 920 },
        { x: 1060, w: 860 },
        { x: 2100, w: 780 },
        { x: 3050, w: 920 },
        { x: 4120, w: 790 },
        { x: 5050, w: 800 }
    ];

    groundSegments.forEach((segment) => {
        solids.push({
            x: segment.x,
            y: SCROLLER.groundY,
            w: segment.w,
            h: SCROLLER.floorHeight,
            type: "ground"
        });
    });

    const platforms = [
        { x: 300, y: 365, w: 130, h: 20 },
        { x: 520, y: 310, w: 130, h: 20 },
        { x: 1270, y: 350, w: 140, h: 20 },
        { x: 1610, y: 305, w: 130, h: 20 },
        { x: 2420, y: 350, w: 140, h: 20 },
        { x: 3360, y: 335, w: 160, h: 20 },
        { x: 3610, y: 270, w: 110, h: 20 },
        { x: 4300, y: 320, w: 140, h: 20 },
        { x: 5240, y: 350, w: 140, h: 20 }
    ];

    platforms.forEach((platform) => solids.push({ ...platform, type: "platform" }));

    const coins = [
        [338, 330], [560, 275], [1310, 315], [1650, 270],
        [2160, 420], [2448, 315], [3400, 300], [3650, 235],
        [4350, 285], [4570, 420], [5280, 315], [5530, 420]
    ].map(([x, y]) => ({ x, y, r: 10, taken: false }));

    const enemies = [
        { x: 680, y: SCROLLER.groundY - 34, w: 34, h: 34, vx: -80, vy: 0, minX: 560, maxX: 870, alive: true },
        { x: 1450, y: SCROLLER.groundY - 34, w: 34, h: 34, vx: 70, vy: 0, minX: 1150, maxX: 1820, alive: true },
        { x: 2540, y: SCROLLER.groundY - 34, w: 34, h: 34, vx: 85, vy: 0, minX: 2240, maxX: 2830, alive: true },
        { x: 3460, y: 301, w: 34, h: 34, vx: 75, vy: 0, minX: 3360, maxX: 3520, alive: true },
        { x: 5350, y: SCROLLER.groundY - 34, w: 34, h: 34, vx: -90, vy: 0, minX: 5100, maxX: 5680, alive: true }
    ];

    return { solids, coins, enemies };
}

function startScroller() {
    const level = buildScrollerLevel();
    const spawn = { x: 80, y: SCROLLER.groundY - 46 };
    scrollerState = {
        solids: level.solids,
        coins: level.coins,
        enemies: level.enemies,
        player: {
            x: spawn.x,
            y: spawn.y,
            w: 34,
            h: 46,
            vx: 0,
            vy: 0,
            onGround: false,
            invuln: 0
        },
        spawn,
        cameraX: 0,
        score: 0,
        lives: 3,
        collected: 0,
        running: true,
        won: false,
        flagX: 5680
    };
    updateScrollerHud();
    controlsEl.textContent = "Side Scroller: Left/Right or A/D to move, Space/W/Up to jump | R restart | Esc menu";
}

function resolveEntityX(entity, solids) {
    for (const solid of solids) {
        if (!intersects(entity, solid)) continue;
        if (entity.vx > 0) entity.x = solid.x - entity.w;
        if (entity.vx < 0) entity.x = solid.x + solid.w;
    }
}

function resolveEntityY(entity, solids) {
    entity.onGround = false;
    for (const solid of solids) {
        if (!intersects(entity, solid)) continue;
        if (entity.vy > 0) {
            entity.y = solid.y - entity.h;
            entity.vy = 0;
            entity.onGround = true;
        } else if (entity.vy < 0) {
            entity.y = solid.y + solid.h;
            entity.vy = 0;
        }
    }
}

function damageScrollerPlayer() {
    if (!scrollerState || !scrollerState.running) return;
    const player = scrollerState.player;
    if (player.invuln > 0) return;

    scrollerState.lives -= 1;
    if (scrollerState.lives <= 0) {
        scrollerState.running = false;
        scrollerState.won = false;
        updateScrollerHud();
        return;
    }

    player.x = scrollerState.spawn.x;
    player.y = scrollerState.spawn.y;
    player.vx = 0;
    player.vy = 0;
    player.invuln = 1.2;
    scrollerState.cameraX = clamp(
        player.x - canvas.width * 0.35,
        0,
        SCROLLER.worldWidth - canvas.width
    );
}

function updateScrollerEnemies(dt) {
    if (!scrollerState) return;
    const player = scrollerState.player;

    for (const enemy of scrollerState.enemies) {
        if (!enemy.alive) continue;

        enemy.x += enemy.vx * dt;
        if (enemy.x < enemy.minX) {
            enemy.x = enemy.minX;
            enemy.vx = Math.abs(enemy.vx);
        }
        if (enemy.x + enemy.w > enemy.maxX) {
            enemy.x = enemy.maxX - enemy.w;
            enemy.vx = -Math.abs(enemy.vx);
        }

        enemy.vy = Math.min(SCROLLER.maxFall, enemy.vy + SCROLLER.gravity * dt);
        enemy.y += enemy.vy * dt;
        resolveEntityY(enemy, scrollerState.solids);

        if (!intersects(player, enemy)) continue;

        const stomped = player.vy > 130 && player.y + player.h - enemy.y < 20;
        if (stomped) {
            enemy.alive = false;
            player.vy = -SCROLLER.jumpSpeed * 0.55;
            scrollerState.score += 150;
        } else {
            damageScrollerPlayer();
            if (!scrollerState.running) break;
        }
    }
}

function updateScroller(dt) {
    if (!scrollerState) return;
    const player = scrollerState.player;

    if (scrollerState.running) {
        const moveDir = Number(keys.has("ArrowRight") || keys.has("KeyD")) -
            Number(keys.has("ArrowLeft") || keys.has("KeyA"));
        player.vx = moveDir * SCROLLER.moveSpeed;

        player.x += player.vx * dt;
        resolveEntityX(player, scrollerState.solids);

        if (jumpQueued && player.onGround) {
            player.vy = -SCROLLER.jumpSpeed;
            player.onGround = false;
        }

        player.vy = Math.min(SCROLLER.maxFall, player.vy + SCROLLER.gravity * dt);
        player.y += player.vy * dt;
        resolveEntityY(player, scrollerState.solids);

        if (player.invuln > 0) {
            player.invuln -= dt;
        }

        updateScrollerEnemies(dt);

        for (const coin of scrollerState.coins) {
            if (coin.taken) continue;
            const hitCoin = (
                player.x < coin.x + coin.r &&
                player.x + player.w > coin.x - coin.r &&
                player.y < coin.y + coin.r &&
                player.y + player.h > coin.y - coin.r
            );
            if (hitCoin) {
                coin.taken = true;
                scrollerState.collected += 1;
                scrollerState.score += 50;
            }
        }

        if (player.y > canvas.height + 200) {
            damageScrollerPlayer();
        }

        if (player.x + player.w >= scrollerState.flagX) {
            scrollerState.running = false;
            scrollerState.won = true;
        }
    }

    jumpQueued = false;
    scrollerState.cameraX = clamp(
        player.x - canvas.width * 0.35,
        0,
        SCROLLER.worldWidth - canvas.width
    );
    updateScrollerHud();
}

function updateScrollerHud() {
    if (!scrollerState) return;
    const status = scrollerState.running
        ? "Status: Side Scroller Running"
        : scrollerState.won
            ? "Status: You Won"
            : "Status: Side Scroller Game Over";
    statusEl.textContent = status;
    scoreEl.textContent = `Score: ${scrollerState.score}`;
    extraEl.textContent = `Coins: ${scrollerState.collected}/${scrollerState.coins.length} | Lives: ${scrollerState.lives}`;
}

function drawOverlay(title, subtitle) {
    ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.font = "bold 44px Trebuchet MS";
    ctx.fillText(title, canvas.width / 2, canvas.height / 2 - 12);

    ctx.font = "22px Trebuchet MS";
    ctx.fillText(subtitle, canvas.width / 2, canvas.height / 2 + 30);
}

function drawScrollerBackground(cameraX) {
    const sky = ctx.createLinearGradient(0, 0, 0, canvas.height);
    sky.addColorStop(0, "#76bdf5");
    sky.addColorStop(1, "#d2f4ff");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const cloudShift = cameraX * 0.2;
    ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
    for (let i = 0; i < 7; i++) {
        const x = ((i * 230 - cloudShift) % (canvas.width + 260)) - 120;
        const y = 70 + (i % 3) * 35;
        ctx.beginPath();
        ctx.arc(x, y, 28, 0, Math.PI * 2);
        ctx.arc(x + 26, y + 6, 22, 0, Math.PI * 2);
        ctx.arc(x - 26, y + 8, 20, 0, Math.PI * 2);
        ctx.fill();
    }

    const hillShift = cameraX * 0.45;
    ctx.fillStyle = "#87b56d";
    for (let i = -1; i < 9; i++) {
        const baseX = i * 220 - hillShift;
        ctx.beginPath();
        ctx.moveTo(baseX, SCROLLER.groundY + 40);
        ctx.quadraticCurveTo(baseX + 110, 270, baseX + 220, SCROLLER.groundY + 40);
        ctx.closePath();
        ctx.fill();
    }
}

function drawScroller() {
    if (!scrollerState) return;
    const s = scrollerState;

    drawScrollerBackground(s.cameraX);

    ctx.save();
    ctx.translate(-s.cameraX, 0);

    for (const solid of s.solids) {
        if (solid.type === "ground") {
            ctx.fillStyle = "#8f5c2b";
            ctx.fillRect(solid.x, solid.y, solid.w, solid.h);
            ctx.fillStyle = "#4f9e35";
            ctx.fillRect(solid.x, solid.y, solid.w, 16);
        } else {
            ctx.fillStyle = "#b7793d";
            ctx.fillRect(solid.x, solid.y, solid.w, solid.h);
            ctx.strokeStyle = "#6e4320";
            ctx.strokeRect(solid.x, solid.y, solid.w, solid.h);
        }
    }

    for (const coin of s.coins) {
        if (coin.taken) continue;
        ctx.fillStyle = "#ffe066";
        ctx.beginPath();
        ctx.arc(coin.x, coin.y, coin.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#d4af37";
        ctx.stroke();
    }

    for (const enemy of s.enemies) {
        if (!enemy.alive) continue;
        ctx.fillStyle = "#7b2d26";
        ctx.fillRect(enemy.x, enemy.y, enemy.w, enemy.h);
        ctx.fillStyle = "#f9d2a7";
        ctx.fillRect(enemy.x + 4, enemy.y + 6, enemy.w - 8, 10);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(enemy.x + 7, enemy.y + 13, 5, 5);
        ctx.fillRect(enemy.x + enemy.w - 12, enemy.y + 13, 5, 5);
    }

    ctx.fillStyle = "#d8d8d8";
    ctx.fillRect(s.flagX, 170, 6, SCROLLER.groundY - 170);
    ctx.fillStyle = "#ff3b30";
    ctx.beginPath();
    ctx.moveTo(s.flagX + 6, 190);
    ctx.lineTo(s.flagX + 70, 210);
    ctx.lineTo(s.flagX + 6, 230);
    ctx.closePath();
    ctx.fill();

    const flicker = s.player.invuln > 0 && Math.floor(performance.now() / 100) % 2 === 0;
    if (!flicker) {
        ctx.fillStyle = "#ed6a5a";
        ctx.fillRect(s.player.x, s.player.y, s.player.w, s.player.h);
        ctx.fillStyle = "#1d3557";
        ctx.fillRect(s.player.x, s.player.y + 10, s.player.w, 12);
        ctx.fillStyle = "#f4f1de";
        ctx.fillRect(s.player.x + 7, s.player.y + 5, 8, 7);
        ctx.fillRect(s.player.x + 20, s.player.y + 5, 8, 7);
    }

    ctx.restore();

    if (!s.running) {
        if (s.won) {
            drawOverlay("You Win!", "Press R to run again or Esc for menu");
        } else {
            drawOverlay("Game Over", "Press R to retry or Esc for menu");
        }
    }
}

// ── Breakout ──────────────────────────────────────────────

const BRICK_COLORS = ["#ff595e", "#ff924c", "#ffca3a", "#8ac926", "#1982c4", "#6a4c93"];

function buildBricks() {
    const bricks = [];
    const totalW = BREAKOUT.brickCols * (BREAKOUT.brickW + BREAKOUT.brickGap) - BREAKOUT.brickGap;
    const offsetX = (canvas.width - totalW) / 2;
    for (let row = 0; row < BREAKOUT.brickRows; row++) {
        for (let col = 0; col < BREAKOUT.brickCols; col++) {
            bricks.push({
                x: offsetX + col * (BREAKOUT.brickW + BREAKOUT.brickGap),
                y: BREAKOUT.brickTopOffset + row * (BREAKOUT.brickH + BREAKOUT.brickGap),
                w: BREAKOUT.brickW,
                h: BREAKOUT.brickH,
                color: BRICK_COLORS[row],
                alive: true
            });
        }
    }
    return bricks;
}

function startBreakout() {
    breakoutState = {
        paddle: { x: (canvas.width - BREAKOUT.paddleW) / 2, w: BREAKOUT.paddleW },
        ball: {
            x: canvas.width / 2,
            y: BREAKOUT.paddleY - BREAKOUT.ballRadius - 1,
            vx: BREAKOUT.initialBallSpeed * 0.7,
            vy: -BREAKOUT.initialBallSpeed * 0.7
        },
        bricks: buildBricks(),
        score: 0,
        lives: 3,
        running: true,
        won: false,
        launched: false
    };
    updateBreakoutHud();
    controlsEl.textContent = "Breakout: Left/Right or A/D to move paddle, Space to launch | R restart | Esc menu";
}

function updateBreakoutHud() {
    if (!breakoutState) return;
    const s = breakoutState;
    statusEl.textContent = s.running
        ? "Status: Breakout Running"
        : s.won ? "Status: You Won!" : "Status: Breakout Game Over";
    scoreEl.textContent = `Score: ${s.score}`;
    const remaining = s.bricks.filter(b => b.alive).length;
    extraEl.textContent = `Bricks: ${remaining} | Lives: ${s.lives}`;
}

function launchBreakoutBall() {
    if (!breakoutState || breakoutState.launched) return;
    breakoutState.launched = true;
    const angle = -Math.PI / 4 + Math.random() * (-Math.PI / 2 + Math.PI / 4);
    breakoutState.ball.vx = BREAKOUT.initialBallSpeed * Math.cos(angle);
    breakoutState.ball.vy = -Math.abs(BREAKOUT.initialBallSpeed * Math.sin(angle));
}

function resetBreakoutBall() {
    const s = breakoutState;
    s.ball.x = s.paddle.x + s.paddle.w / 2;
    s.ball.y = BREAKOUT.paddleY - BREAKOUT.ballRadius - 1;
    s.ball.vx = 0;
    s.ball.vy = 0;
    s.launched = false;
}

function updateBreakout(dt) {
    if (!breakoutState || !breakoutState.running) return;
    const s = breakoutState;
    const paddle = s.paddle;
    const ball = s.ball;

    // Move paddle
    const moveDir = Number(keys.has("ArrowRight") || keys.has("KeyD")) -
        Number(keys.has("ArrowLeft") || keys.has("KeyA"));
    paddle.x += moveDir * BREAKOUT.paddleSpeed * dt;
    paddle.x = clamp(paddle.x, 0, canvas.width - paddle.w);

    // If not launched, ball follows paddle
    if (!s.launched) {
        ball.x = paddle.x + paddle.w / 2;
        ball.y = BREAKOUT.paddleY - BREAKOUT.ballRadius - 1;
        updateBreakoutHud();
        return;
    }

    // Move ball
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;

    // Wall collisions
    if (ball.x - BREAKOUT.ballRadius <= 0) {
        ball.x = BREAKOUT.ballRadius;
        ball.vx = Math.abs(ball.vx);
    }
    if (ball.x + BREAKOUT.ballRadius >= canvas.width) {
        ball.x = canvas.width - BREAKOUT.ballRadius;
        ball.vx = -Math.abs(ball.vx);
    }
    if (ball.y - BREAKOUT.ballRadius <= 0) {
        ball.y = BREAKOUT.ballRadius;
        ball.vy = Math.abs(ball.vy);
    }

    // Ball fell below screen
    if (ball.y - BREAKOUT.ballRadius > canvas.height) {
        s.lives -= 1;
        if (s.lives <= 0) {
            s.running = false;
            s.won = false;
        } else {
            resetBreakoutBall();
        }
        updateBreakoutHud();
        return;
    }

    // Paddle collision
    if (
        ball.vy > 0 &&
        ball.y + BREAKOUT.ballRadius >= BREAKOUT.paddleY &&
        ball.y + BREAKOUT.ballRadius <= BREAKOUT.paddleY + BREAKOUT.paddleH + 4 &&
        ball.x >= paddle.x &&
        ball.x <= paddle.x + paddle.w
    ) {
        ball.y = BREAKOUT.paddleY - BREAKOUT.ballRadius;
        // Angle depends on where ball hits paddle
        const hitPos = (ball.x - paddle.x) / paddle.w; // 0..1
        const angle = -Math.PI * 0.15 - hitPos * Math.PI * 0.7; // ~-15deg to ~-165deg
        const speed = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);
        ball.vx = speed * Math.cos(angle);
        ball.vy = speed * Math.sin(angle);
    }

    // Brick collisions
    for (const brick of s.bricks) {
        if (!brick.alive) continue;

        if (
            ball.x + BREAKOUT.ballRadius > brick.x &&
            ball.x - BREAKOUT.ballRadius < brick.x + brick.w &&
            ball.y + BREAKOUT.ballRadius > brick.y &&
            ball.y - BREAKOUT.ballRadius < brick.y + brick.h
        ) {
            brick.alive = false;
            s.score += 10 + (BREAKOUT.brickRows - BRICK_COLORS.indexOf(brick.color)) * 5;

            // Determine bounce direction
            const overlapLeft = (ball.x + BREAKOUT.ballRadius) - brick.x;
            const overlapRight = (brick.x + brick.w) - (ball.x - BREAKOUT.ballRadius);
            const overlapTop = (ball.y + BREAKOUT.ballRadius) - brick.y;
            const overlapBottom = (brick.y + brick.h) - (ball.y - BREAKOUT.ballRadius);
            const minOverlapX = Math.min(overlapLeft, overlapRight);
            const minOverlapY = Math.min(overlapTop, overlapBottom);

            if (minOverlapX < minOverlapY) {
                ball.vx = -ball.vx;
            } else {
                ball.vy = -ball.vy;
            }
            break; // one brick per frame
        }
    }

    // Win check
    if (s.bricks.every(b => !b.alive)) {
        s.running = false;
        s.won = true;
    }

    updateBreakoutHud();
}

function drawBreakout() {
    if (!breakoutState) return;
    const s = breakoutState;

    // Background
    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    grad.addColorStop(0, "#0b0c2a");
    grad.addColorStop(1, "#1a1b4b");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Bricks
    for (const brick of s.bricks) {
        if (!brick.alive) continue;
        ctx.fillStyle = brick.color;
        ctx.fillRect(brick.x, brick.y, brick.w, brick.h);
        ctx.strokeStyle = "rgba(255,255,255,0.2)";
        ctx.strokeRect(brick.x, brick.y, brick.w, brick.h);
    }

    // Paddle
    ctx.fillStyle = "#e0e0e0";
    ctx.fillRect(s.paddle.x, BREAKOUT.paddleY, s.paddle.w, BREAKOUT.paddleH);
    ctx.fillStyle = "#4fc3f7";
    ctx.fillRect(s.paddle.x + 2, BREAKOUT.paddleY + 2, s.paddle.w - 4, BREAKOUT.paddleH - 4);

    // Ball
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(s.ball.x, s.ball.y, BREAKOUT.ballRadius, 0, Math.PI * 2);
    ctx.fill();

    if (!s.running) {
        if (s.won) {
            drawOverlay("You Win!", "Press R to play again or Esc for menu");
        } else {
            drawOverlay("Game Over", "Press R to retry or Esc for menu");
        }
    } else if (!s.launched) {
        ctx.fillStyle = "rgba(255,255,255,0.7)";
        ctx.textAlign = "center";
        ctx.font = "22px Trebuchet MS";
        ctx.fillText("Press Space to launch", canvas.width / 2, canvas.height / 2);
    }
}

function drawMenu() {
    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    grad.addColorStop(0, "#141b3b");
    grad.addColorStop(1, "#273469");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "rgba(255,255,255,0.1)";
    for (let i = 0; i < 90; i++) {
        const x = (i * 97) % canvas.width;
        const y = (i * 53) % canvas.height;
        ctx.fillRect(x, y, 2, 2);
    }

    ctx.textAlign = "center";
    ctx.fillStyle = "#f8f9ff";
    ctx.font = "bold 58px Trebuchet MS";
    ctx.fillText("Browser Arcade", canvas.width / 2, 200);
    ctx.font = "26px Trebuchet MS";
    ctx.fillText("Click a button above", canvas.width / 2, 260);
    ctx.fillText("or press 1 for Side Scroller, 2 for Snake, 3 for Breakout", canvas.width / 2, 300);
}

function restartCurrentMode() {
    if (activeMode === MODE.SNAKE) startSnake();
    if (activeMode === MODE.SCROLLER) startScroller();
    if (activeMode === MODE.BREAKOUT) startBreakout();
}

function frame(time) {
    const dt = Math.min((time - lastFrame) / 1000, 0.033);
    lastFrame = time;

    if (activeMode === MODE.SNAKE) {
        updateSnake(dt);
        drawSnake();
    } else if (activeMode === MODE.SCROLLER) {
        updateScroller(dt);
        drawScroller();
    } else if (activeMode === MODE.BREAKOUT) {
        updateBreakout(dt);
        drawBreakout();
    } else {
        drawMenu();
    }

    requestAnimationFrame(frame);
}

document.addEventListener("keydown", (event) => {
    const code = event.code;
    const preventKeys = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"];
    if (preventKeys.includes(code) && activeMode !== MODE.MENU) {
        event.preventDefault();
    }

    if (activeMode === MODE.MENU) {
        if (code === "Digit1") setMode(MODE.SCROLLER);
        if (code === "Digit2") setMode(MODE.SNAKE);
        if (code === "Digit3") setMode(MODE.BREAKOUT);
        return;
    }

    if (code === "Escape") {
        setMode(MODE.MENU);
        return;
    }
    if (code === "KeyR") {
        restartCurrentMode();
        return;
    }

    keys.add(code);

    if (activeMode === MODE.SNAKE) {
        setSnakeDirection(code);
    }

    if (activeMode === MODE.SCROLLER) {
        if (code === "Space" || code === "ArrowUp" || code === "KeyW") {
            jumpQueued = true;
        }
    }

    if (activeMode === MODE.BREAKOUT) {
        if (code === "Space") {
            launchBreakoutBall();
        }
    }
});

document.addEventListener("keyup", (event) => {
    keys.delete(event.code);
});

startScrollerBtn.addEventListener("click", () => setMode(MODE.SCROLLER));
startSnakeBtn.addEventListener("click", () => setMode(MODE.SNAKE));
startBreakoutBtn.addEventListener("click", () => setMode(MODE.BREAKOUT));

setMode(MODE.MENU);
requestAnimationFrame(frame);
