const canvas = document.getElementById("court");
const ctx = canvas.getContext("2d");

const overlay = document.getElementById("overlay");
const playBtn = document.getElementById("play-btn");
const statusEl = document.getElementById("status");
const playerScoreEl = document.getElementById("score-player");
const cpuScoreEl = document.getElementById("score-cpu");

const state = {
  running: false,
  serving: true,
  lastScorer: "player",
  playerScore: 0,
  cpuScore: 0,
  message: "Serve to start",
  keys: new Set(),
  spinIntent: 0,
};

const court = {
  w: canvas.width,
  h: canvas.height,
  mid: canvas.height / 2,
};

const paddle = {
  w: 140,
  h: 14,
  speed: 8,
};

const player = {
  x: court.w / 2,
  y: court.h - 70,
  vx: 0,
  targetY: 0,
};

const cpu = {
  x: court.w / 2,
  y: 70,
  vx: 0,
  reaction: 0.08,
};

const ball = {
  x: court.w / 2,
  y: court.h / 2,
  vx: 0,
  vy: 0,
  r: 10,
  speed: 5.8,
  spin: 0,
  squash: 0,
};

function resetBall() {
  ball.x = court.w / 2;
  ball.y = state.lastScorer === "player" ? court.h - 110 : 110;
  ball.vx = 0;
  ball.vy = 0;
  ball.spin = 0;
  state.serving = true;
  state.message = "Press Space to serve";
  updateHud();
}

function updateHud() {
  statusEl.textContent = state.message;
  playerScoreEl.textContent = state.playerScore;
  cpuScoreEl.textContent = state.cpuScore;
}

function startMatch() {
  state.running = true;
  overlay.style.display = "none";
  resetBall();
}

function serveBall() {
  if (!state.serving) return;
  const direction = state.lastScorer === "player" ? -1 : 1;
  ball.vy = direction * ball.speed;
  ball.vx = (Math.random() * 2 - 1) * 3;
  ball.spin = (Math.random() * 2 - 1) * 0.2;
  ball.squash = 0;
  state.serving = false;
  state.message = "Rally!";
  updateHud();
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function handleInput() {
  const left = state.keys.has("ArrowLeft") || state.keys.has("KeyA");
  const right = state.keys.has("ArrowRight") || state.keys.has("KeyD");
  const up = state.keys.has("ArrowUp") || state.keys.has("KeyW");
  const down = state.keys.has("ArrowDown") || state.keys.has("KeyS");
  const sprint = state.keys.has("ShiftLeft") || state.keys.has("ShiftRight");
  const spinLeft = state.keys.has("KeyQ");
  const spinRight = state.keys.has("KeyE");
  state.spinIntent = spinLeft ? -1 : spinRight ? 1 : 0;

  let speed = paddle.speed * (sprint ? 1.3 : 1);
  if (left) player.x -= speed;
  if (right) player.x += speed;

  player.x = clamp(player.x, paddle.w / 2 + 20, court.w - paddle.w / 2 - 20);

  if (up) player.targetY = -1;
  else if (down) player.targetY = 1;
  else player.targetY = 0;
}

function cpuLogic() {
  const target = ball.x + ball.vx * 6;
  cpu.x += (target - cpu.x) * cpu.reaction;
  cpu.x = clamp(cpu.x, paddle.w / 2 + 20, court.w - paddle.w / 2 - 20);
}

function checkPaddleHit(paddleObj, isPlayer) {
  const px = paddleObj.x;
  const py = paddleObj.y;
  const hitX = Math.abs(ball.x - px) < paddle.w / 2;
  const hitY = Math.abs(ball.y - py) < paddle.h / 2 + ball.r;
  if (hitX && hitY) {
    const offset = (ball.x - px) / (paddle.w / 2);
    ball.vx = offset * 6;
    ball.vy = (isPlayer ? -1 : 1) * (ball.speed + Math.abs(offset) * 1.2);
    ball.spin =
      offset * 0.3 +
      (isPlayer ? player.targetY : 0) * 0.25 +
      (isPlayer ? state.spinIntent * 0.35 : 0);
    ball.squash = 1;
    if (isPlayer) {
      state.message = "You returned!";
    } else {
      state.message = "CPU returned!";
    }
    updateHud();
  }
}

function outOfBounds() {
  if (ball.y < -40) {
    scorePoint("player");
  } else if (ball.y > court.h + 40) {
    scorePoint("cpu");
  }
}

function scorePoint(winner) {
  if (winner === "player") {
    state.playerScore += 1;
  } else {
    state.cpuScore += 1;
  }
  state.lastScorer = winner;
  state.message = `${winner === "player" ? "You" : "CPU"} scored!`;
  updateHud();
  checkGameOver();
  resetBall();
}

function checkGameOver() {
  if (state.playerScore >= 7 || state.cpuScore >= 7) {
    state.running = false;
    overlay.style.display = "grid";
    overlay.querySelector("h1").textContent =
      state.playerScore > state.cpuScore ? "You Win!" : "CPU Wins";
    overlay.querySelector("p").textContent = "Press Start Match to play again.";
    playBtn.textContent = "Restart Match";
  }
}

function updateBall() {
  if (state.serving) return;
  ball.x += ball.vx;
  ball.y += ball.vy;
  ball.vx += ball.spin * 0.05;
  ball.vy += ball.spin * 0.02;
  ball.squash = Math.max(0, ball.squash - 0.08);

  if (ball.x < 30 || ball.x > court.w - 30) {
    ball.vx *= -1;
    ball.squash = 0.6;
  }

  const netY = court.mid;
  if (Math.abs(ball.y - netY) < ball.r + 4 && Math.abs(ball.vx) < 12) {
    ball.vy *= -0.6;
    ball.vx *= 0.85;
    ball.squash = 0.8;
    state.message = "Clipped the net!";
    updateHud();
  }

  checkPaddleHit(player, true);
  checkPaddleHit(cpu, false);
  outOfBounds();
}

function drawCourt() {
  ctx.clearRect(0, 0, court.w, court.h);

  ctx.fillStyle = "rgba(255,255,255,0.12)";
  ctx.fillRect(0, court.mid - 4, court.w, 8);

  ctx.strokeStyle = "rgba(255,255,255,0.5)";
  ctx.lineWidth = 4;
  ctx.strokeRect(50, 50, court.w - 100, court.h - 100);

  ctx.lineWidth = 2;
  ctx.strokeRect(50, court.mid - 120, court.w - 100, 240);

  ctx.strokeStyle = "rgba(255,255,255,0.2)";
  ctx.beginPath();
  ctx.moveTo(court.w / 2, 50);
  ctx.lineTo(court.w / 2, court.h - 50);
  ctx.stroke();

  ctx.fillStyle = "rgba(255,255,255,0.35)";
  ctx.fillRect(60, court.mid - 6, court.w - 120, 12);
  for (let x = 70; x < court.w - 70; x += 26) {
    ctx.fillRect(x, court.mid - 18, 6, 12);
  }
}

function drawPaddle(paddleObj, color) {
  ctx.fillStyle = color;
  ctx.fillRect(
    paddleObj.x - paddle.w / 2,
    paddleObj.y - paddle.h / 2,
    paddle.w,
    paddle.h
  );
}

function drawBall() {
  ctx.fillStyle = "#f4c95d";
  ctx.beginPath();
  const squash = 1 - ball.squash * 0.35;
  const stretch = 1 + ball.squash * 0.35;
  ctx.ellipse(ball.x, ball.y, ball.r * stretch, ball.r * squash, 0, 0, Math.PI * 2);
  ctx.fill();
}

function render() {
  drawCourt();
  drawPaddle(player, "#f4c95d");
  drawPaddle(cpu, "#4dd599");
  drawBall();
}

function loop() {
  if (!state.running) {
    render();
    requestAnimationFrame(loop);
    return;
  }
  handleInput();
  cpuLogic();
  updateBall();
  render();
  requestAnimationFrame(loop);
}

window.addEventListener("keydown", (event) => {
  state.keys.add(event.code);
  if (event.code === "Space") {
    if (!state.running) {
      startMatch();
      return;
    }
    serveBall();
  }
});

window.addEventListener("keyup", (event) => {
  state.keys.delete(event.code);
});

playBtn.addEventListener("click", () => {
  state.playerScore = 0;
  state.cpuScore = 0;
  state.lastScorer = "player";
  state.running = true;
  overlay.style.display = "none";
  playBtn.textContent = "Start Match";
  resetBall();
});

updateHud();
loop();
