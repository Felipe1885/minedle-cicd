const { test, expect } = require('@playwright/test');
const BASE = process.env.FRONTEND_URL || 'http://localhost:3000';
const API = process.env.API_URL || 'http://localhost:8000';

function mulberry32(a) {
  return function() {
    let t = a += 0x6D2B79F5;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
}
function generateBoard(seed, diff) {
  const { rows, cols, mines } = { easy: { rows: 9, cols: 9, mines: 10 }, medium: { rows: 16, cols: 16, mines: 40 }, hard: { rows: 16, cols: 30, mines: 99 } }[diff] || { rows: 9, cols: 9, mines: 10 };
  const r = mulberry32(seed), b = Array.from({ length: rows }, () => Array(cols).fill(0));
  let p = 0;
  while (p < mines) {
    const x = Math.floor(r() * rows), y = Math.floor(r() * cols);
    if (b[x][y] !== 1) { b[x][y] = 1; p++; }
  }
  return b;
}
function countNeighbors(board) {
  const rows = board.length, cols = board[0].length;
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++)
    if (!board[i][j].isMine) {
      let c = 0;
      for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++)
        if (i+x >= 0 && i+x < rows && j+y >= 0 && j+y < cols && board[i+x][j+y].isMine) c++;
      board[i][j].neighborMines = c;
    }
}

// ===== UNIT TESTS (Jest) =====
if (typeof describe === 'function') {
  describe('Unit: generateBoard', () => {
    test('easy 9x9 10 mines', () => { const b = generateBoard(1, 'easy'); expect(b.length).toBe(9); expect(b.flat().filter(x => x === 1).length).toBe(10); });
    test('medium 16x16 40 mines', () => { const b = generateBoard(1, 'medium'); expect(b.length).toBe(16); expect(b.flat().filter(x => x === 1).length).toBe(40); });
    test('hard 16x30 99 mines', () => { const b = generateBoard(1, 'hard'); expect(b.length).toBe(16); expect(b[0].length).toBe(30); expect(b.flat().filter(x => x === 1).length).toBe(99); });
    test('deterministic', () => { expect(generateBoard(5, 'easy')).toEqual(generateBoard(5, 'easy')); });
  });
  describe('Unit: countNeighbors', () => {
    test('calculates correctly', () => {
      const b = [[{ isMine: true }, { isMine: false }], [{ isMine: false }, { isMine: false }]];
      countNeighbors(b);
      expect(b[0][1].neighborMines).toBe(1);
      expect(b[1][0].neighborMines).toBe(1);
      expect(b[1][1].neighborMines).toBe(1);
    });
  });
  describe('Unit: timer format', () => {
    const fmt = s => `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;
    test('formats correctly', () => { expect(fmt(0)).toBe('00:00'); expect(fmt(65)).toBe('01:05'); });
  });
}

// ===== E2E TESTS (Playwright, 2+) =====
test.describe('E2E: Game UI', () => {
  test.beforeEach(async ({ page }) => { await page.goto(BASE); await page.waitForLoadState('networkidle'); });

  test('loads game page', async ({ page }) => {
    await expect(page.locator('#board')).toBeVisible();
    await expect(page.locator('#game-timer')).toBeVisible();
  });

  test('starts easy game', async ({ page }) => {
    await page.click('.easy-button');
    await expect(page.locator('#board .w-8')).toHaveCount(81);
  });

  test('starts medium game', async ({ page }) => {
    await page.click('.medium-button');
    await expect(page.locator('#board .w-8')).toHaveCount(256);
  });

  test('starts hard game', async ({ page }) => {
    await page.click('.hard-button');
    await expect(page.locator('#board .w-8')).toHaveCount(480);
  });

  test('reveals cell on click', async ({ page }) => {
    await page.click('.easy-button');
    await page.locator('#board .w-8').first().click({ button: 'left' });
    await expect(page.locator('#board .w-8').first()).toHaveClass(/bg-green-900\/60/);
  });

  test('flags cell on right click', async ({ page }) => {
    await page.click('.easy-button');
    await page.locator('#board .w-8').first().click({ button: 'right' });
    await expect(page.locator('#board .w-8').first()).toContainText('🚩');
  });

  test('timer runs after first click', async ({ page }) => {
    await page.click('.easy-button');
    await page.locator('#board .w-8').first().click({ button: 'left' });
    await expect(page.locator('#game-timer')).not.toHaveText('00:00');
  });
});

test.describe('E2E: API', () => {
  test('GET /api/board returns board', async ({ request }) => {
    const res = await request.get(`${API}/api/board?difficulty=easy`);
    expect(res.ok()).toBeTruthy();
    const b = await res.json();
    expect(b.length).toBe(9);
  });
  test('POST /api/score submits', async ({ request }) => {
    const res = await request.post(`${API}/api/score`, { data: { nome: 'E2E', tempo_gasto: 50 } });
    expect(res.ok()).toBeTruthy();
    expect((await res.json()).message).toBe('Score submitted successfully');
  });
});