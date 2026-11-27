const params = new URLSearchParams(window.location.search);
const user = params.get('user') || localStorage.getItem('snake_user');

if (!user) {
  window.location.href = 'index.html';
} else {
  document.getElementById('name').textContent = user;
}

const c = document.getElementById('c');
const ctx = c.getContext('2d');
const box = 28;
const gridCount = 15;
const stepDuration = 135; // Скорость ползания (меньше число = быстрее змейка)

let snake, prevSnake, food, dx, dy, nextDx, nextDy, score, started, gameOver;
let lastStepTime = 0;
let animId;
let best = localStorage.getItem('snake_best') || 0;
document.getElementById('best').textContent = best;

document.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  const isMoveKey = ['arrowleft', 'a', 'arrowup', 'w', 'arrowright', 'd', 'arrowdown', 's'].includes(k);
  if (!isMoveKey) return;

  if (!started && !gameOver) {
    started = true;
    lastStepTime = performance.now();
  }

  if ((k === 'arrowleft' || k === 'a') && dx === 0) { nextDx = -box; nextDy = 0; }
  if ((k === 'arrowup' || k === 'w') && dy === 0) { nextDx = 0; nextDy = -box; }
  if ((k === 'arrowright' || k === 'd') && dx === 0) { nextDx = box; nextDy = 0; }
  if ((k === 'arrowdown' || k === 's') && dy === 0) { nextDx = 0; nextDy = box; }
});

function newFood() {
  let pos;
  while (true) {
    pos = {
      x: Math.floor(Math.random() * gridCount) * box,
      y: Math.floor(Math.random() * gridCount) * box
    };
    if (!snake.some(s => s.x === pos.x && s.y === pos.y)) break;
  }
  return pos;
}

function drawBoard() {
  for (let row = 0; row < gridCount; row++) {
    for (let col = 0; col < gridCount; col++) {
      ctx.fillStyle = (row + col) % 2 === 0 ? '#fff0f6' : '#ffe3ee';
      ctx.fillRect(col * box, row * box, box, box);
    }
  }
}

function drawApple() {
  const cx = food.x + box / 2;
  const cy = food.y + box / 2 + 1;

  ctx.fillStyle = '#ff3377';
  ctx.beginPath();
  ctx.arc(cx, cy, box / 2 - 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ff85b3';
  ctx.beginPath();
  ctx.arc(cx - 3, cy - 3, 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#5cd685';
  ctx.beginPath();
  ctx.ellipse(cx + 2, cy - box / 2 + 4, 4, 2.2, -0.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawSnake(progress) {
  // Вычисляем плавные координаты между прошлым и новым шагом
  const points = snake.map((curr, i) => {
    const prev = prevSnake[i] || prevSnake[prevSnake.length - 1];
    return {
      x: prev.x + (curr.x - prev.x) * progress + box / 2,
      y: prev.y + (curr.y - prev.y) * progress + box / 2
    };
  });

  ctx.strokeStyle = '#ff5c99';
  ctx.lineWidth = box - 6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.beginPath();
  points.forEach((p, i) => {
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
  ctx.stroke();

  const hx = points[0].x;
  const hy = points[0].y;

  let eye1, eye2;
  if (dx > 0) {
    eye1 = { x: hx + 4, y: hy - 5 };
    eye2 = { x: hx + 4, y: hy + 5 };
  } else if (dx < 0) {
    eye1 = { x: hx - 4, y: hy - 5 };
    eye2 = { x: hx - 4, y: hy + 5 };
  } else if (dy < 0) {
    eye1 = { x: hx - 5, y: hy - 4 };
    eye2 = { x: hx + 5, y: hy - 4 };
  } else {
    eye1 = { x: hx - 5, y: hy + 4 };
    eye2 = { x: hx + 5, y: hy + 4 };
  }

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(eye1.x, eye1.y, 4, 0, Math.PI * 2);
  ctx.arc(eye2.x, eye2.y, 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#4a2030';
  ctx.beginPath();
  ctx.arc(eye1.x + Math.sign(dx), eye1.y + Math.sign(dy), 2, 0, Math.PI * 2);
  ctx.arc(eye2.x + Math.sign(dx), eye2.y + Math.sign(dy), 2, 0, Math.PI * 2);
  ctx.fill();
}

function step() {
  dx = nextDx;
  dy = nextDy;

  const head = { x: snake[0].x + dx, y: snake[0].y + dy };

  if (
    head.x < 0 || head.x >= c.width ||
    head.y < 0 || head.y >= c.height ||
    snake.some(s => s.x === head.x && s.y === head.y)
  ) {
    gameOver = true;
    document.getElementById('finalScore').textContent = score;
    document.getElementById('gameOver').style.display = 'flex';
    return;
  }

  prevSnake = snake.map(s => ({ ...s }));
  snake.unshift(head);

  if (head.x === food.x && head.y === food.y) {
    score += 1;
    document.getElementById('score').textContent = score;
    if (score > best) {
      best = score;
      localStorage.setItem('snake_best', best);
      document.getElementById('best').textContent = best;
    }
    food = newFood();
  } else {
    snake.pop();
  }
}

function loop(now) {
  animId = requestAnimationFrame(loop);

  drawBoard();
  drawApple();

  if (!started) {
    drawSnake(1);
    return;
  }

  if (gameOver) {
    drawSnake(1);
    return;
  }

  let progress = (now - lastStepTime) / stepDuration;

  if (progress >= 1) {
    step();
    lastStepTime = now;
    progress = gameOver ? 1 : 0;
  }

  drawSnake(Math.min(progress, 1));
}

function start() {
  cancelAnimationFrame(animId);
  document.getElementById('gameOver').style.display = 'none';
  snake = [
    { x: 4 * box, y: 7 * box },
    { x: 3 * box, y: 7 * box },
    { x: 2 * box, y: 7 * box }
  ];
  prevSnake = snake.map(s => ({ ...s }));
  dx = box;
  dy = 0;
  nextDx = box;
  nextDy = 0;
  score = 0;
  started = false;
  gameOver = false;
  document.getElementById('score').textContent = 0;
  food = newFood();
  lastStepTime = performance.now();
  animId = requestAnimationFrame(loop);
}

function out() {
  localStorage.removeItem('snake_user');
  window.location.href = 'index.html';
}

start();
