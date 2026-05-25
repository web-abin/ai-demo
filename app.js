(function () {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const scoreEl = document.getElementById('score');
  const highScoreEl = document.getElementById('highScore');
  const overlay = document.getElementById('overlay');
  const finalScoreEl = document.getElementById('finalScore');
  const restartBtn = document.getElementById('restartBtn');

  const GRID_SIZE = 20;          // 20x20 grid
  const CELL_SIZE = 24;          // px per cell
  canvas.width = GRID_SIZE * CELL_SIZE;
  canvas.height = GRID_SIZE * CELL_SIZE;

  // ---- Game state ----
  let snake = [];
  let food = {};
  let direction = 'RIGHT';
  let nextDirection = 'RIGHT';
  let score = 0;
  let highScore = parseInt(localStorage.getItem('snakeHighScore') || '0');
  let running = false;
  let gameOver = false;
  let gameLoopId = null;

  // ---- Init / Reset ----
  function reset() {
    snake = [
      { x: 10, y: 10 },
      { x: 9, y: 10 },
      { x: 8, y: 10 },
    ];
    direction = 'RIGHT';
    nextDirection = 'RIGHT';
    score = 0;
    gameOver = false;
    running = true;
    scoreEl.textContent = '0';
    highScoreEl.textContent = highScore;
    overlay.classList.remove('show');
    spawnFood();
    draw();
  }

  // ---- Food ----
  function spawnFood() {
    const occupied = new Set(snake.map(c => `${c.x},${c.y}`));
    let pos;
    do {
      pos = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
    } while (occupied.has(`${pos.x},${pos.y}`));
    food = pos;
  }

  // ---- Update (one tick) ----
  function update() {
    if (!running || gameOver) return;

    direction = nextDirection;

    // compute new head
    const head = snake[0];
    let newHead = { ...head };
    switch (direction) {
      case 'UP':    newHead.y -= 1; break;
      case 'DOWN':  newHead.y += 1; break;
      case 'LEFT':  newHead.x -= 1; break;
      case 'RIGHT': newHead.x += 1; break;
    }

    // wall collision
    if (newHead.x < 0 || newHead.x >= GRID_SIZE || newHead.y < 0 || newHead.y >= GRID_SIZE) {
      endGame();
      return;
    }

    // self collision
    if (snake.some(seg => seg.x === newHead.x && seg.y === newHead.y)) {
      endGame();
      return;
    }

    // move
    snake.unshift(newHead);

    // eat food?
    if (newHead.x === food.x && newHead.y === food.y) {
      score += 10;
      scoreEl.textContent = score;
      spawnFood();
    } else {
      snake.pop();
    }

    draw();
  }

  // ---- Draw ----
  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // draw food
    ctx.shadowColor = '#ff6b6b';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#ff6b6b';
    ctx.beginPath();
    const fx = food.x * CELL_SIZE + CELL_SIZE / 2;
    const fy = food.y * CELL_SIZE + CELL_SIZE / 2;
    ctx.arc(fx, fy, CELL_SIZE / 2 - 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // draw snake
    snake.forEach((seg, i) => {
      const x = seg.x * CELL_SIZE;
      const y = seg.y * CELL_SIZE;
      const padding = 1;
      ctx.shadowBlur = 0;

      if (i === 0) {
        // head
        ctx.fillStyle = '#00d2ff';
        ctx.shadowColor = '#00d2ff';
        ctx.shadowBlur = 8;
      } else {
        const t = i / snake.length;
        const r = Math.round(0 + t * 0);
        const g = Math.round(210 - t * 120);
        const b = Math.round(255 - t * 80);
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.shadowBlur = 0;
      }

      ctx.fillRect(x + padding, y + padding, CELL_SIZE - padding * 2, CELL_SIZE - padding * 2);
      ctx.shadowBlur = 0;

      // eyes on head
      if (i === 0) {
        ctx.fillStyle = '#fff';
        const eyeR = 3;
        let e1x, e1y, e2x, e2y;
        const cx = x + CELL_SIZE / 2;
        const cy = y + CELL_SIZE / 2;
        switch (direction) {
          case 'RIGHT':
            e1x = cx + 4; e1y = cy - 4;
            e2x = cx + 4; e2y = cy + 4;
            break;
          case 'LEFT':
            e1x = cx - 4; e1y = cy - 4;
            e2x = cx - 4; e2y = cy + 4;
            break;
          case 'UP':
            e1x = cx - 4; e1y = cy - 4;
            e2x = cx + 4; e2y = cy - 4;
            break;
          case 'DOWN':
            e1x = cx - 4; e1y = cy + 4;
            e2x = cx + 4; e2y = cy + 4;
            break;
        }
        ctx.beginPath();
        ctx.arc(e1x, e1y, eyeR, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(e2x, e2y, eyeR, 0, Math.PI * 2);
        ctx.fill();

        // pupils
        ctx.fillStyle = '#111';
        ctx.beginPath();
        ctx.arc(e1x, e1y, 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(e2x, e2y, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // grid lines (subtle)
    ctx.strokeStyle = 'rgba(255,255,255,0.03)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= GRID_SIZE; i++) {
      ctx.beginPath();
      ctx.moveTo(i * CELL_SIZE, 0);
      ctx.lineTo(i * CELL_SIZE, canvas.height);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * CELL_SIZE);
      ctx.lineTo(canvas.width, i * CELL_SIZE);
      ctx.stroke();
    }
  }

  // ---- End ----
  function endGame() {
    gameOver = true;
    running = false;
    if (score > highScore) {
      highScore = score;
      localStorage.setItem('snakeHighScore', highScore);
      highScoreEl.textContent = highScore;
    }
    finalScoreEl.textContent = score;
    overlay.classList.add('show');
  }

  // ---- Game loop ----
  function start() {
    reset();
    const SPEED = 130; // ms per tick

    if (gameLoopId) clearInterval(gameLoopId);
    gameLoopId = setInterval(update, SPEED);
  }

  // ---- Keyboard ----
  document.addEventListener('keydown', (e) => {
    if (!running) return;

    const key = e.key;
    const opposites = { 'UP': 'DOWN', 'DOWN': 'UP', 'LEFT': 'RIGHT', 'RIGHT': 'LEFT' };

    let newDir = null;
    if (key === 'ArrowUp')    newDir = 'UP';
    else if (key === 'ArrowDown')  newDir = 'DOWN';
    else if (key === 'ArrowLeft')  newDir = 'LEFT';
    else if (key === 'ArrowRight') newDir = 'RIGHT';

    if (newDir && newDir !== opposites[direction]) {
      e.preventDefault();
      nextDirection = newDir;
    }
  });

  // ---- Restart ----
  restartBtn.addEventListener('click', start);

  // ---- Boot ----
  start();
})();
