const { test, expect } = require('@playwright/test');

const BASE_URL = process.env.FRONTEND_URL || 'http://localhost:3000';
const API_URL = process.env.API_URL || 'http://localhost:8000';

test.describe('Minesweeper E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(BASE_URL);
    await page.waitForLoadState('networkidle');
  });

  test('should load the game page successfully', async ({ page }) => {
    await expect(page.locator('#board')).toBeVisible();
    await expect(page.locator('#game-timer')).toBeVisible();
  });

  test('should start a new game with easy difficulty', async ({ page }) => {
    await page.click('.easy-button');

    await expect(page.locator('#board .w-8')).toHaveCount(81);
  });

  test('should start a new game with medium difficulty', async ({ page }) => {
    await page.click('.medium-button');

    await expect(page.locator('#board .w-8')).toHaveCount(256);
  });

  test('should start a new game with hard difficulty', async ({ page }) => {
    await page.click('.hard-button');

    await expect(page.locator('#board .w-8')).toHaveCount(480);
  });

  test('should reveal cell on left click', async ({ page }) => {
    await page.click('.easy-button');

    const firstCell = page.locator('#board .w-8').first();
    await firstCell.click({ button: 'left' });

    await expect(firstCell).toHaveClass(/bg-green-900\/60/);
  });

  test('should flag cell on right click', async ({ page }) => {
    await page.click('.easy-button');

    const firstCell = page.locator('#board .w-8').first();
    await firstCell.click({ button: 'right' });

    await expect(firstCell).toContainText('🚩');
  });

  test('should show game over when hitting a mine', async ({ page }) => {
    await page.click('.easy-button');

    let foundMine = false;
    for (let i = 0; i < 81 && !foundMine; i++) {
      const cell = page.locator('#board .w-8').nth(i);
      await cell.click({ button: 'left' });

      const isMine = await cell.evaluate(el => el.classList.contains('bg-red-600'));
      if (isMine) {
        foundMine = true;
        await expect(page.locator('#game-message')).toContainText('Game Over');
      }
    }

    expect(foundMine).toBe(true);
  });

  test('should display timer when game is running', async ({ page }) => {
    await page.click('.easy-button');

    const firstCell = page.locator('#board .w-8').first();
    await firstCell.click({ button: 'left' });

    await expect(page.locator('#game-timer')).not.toHaveText('00:00');
  });

  test('should navigate to history page', async ({ page }) => {
    await page.click('text=Histórico');

    await expect(page.locator('#history-container')).toBeVisible();
  });

  test('should load board from history', async ({ page }) => {
    await page.click('text=Histórico');

    const dateButton = page.locator('.history-date-button').first();
    if (await dateButton.count() > 0) {
      await dateButton.click();
      await expect(page.locator('#board')).toBeVisible();
    }
  });
});

test.describe('API E2E Tests', () => {
  test('GET /api/board should return valid board', async ({ request }) => {
    const response = await request.get(`${API_URL}/api/board?difficulty=easy`);
    expect(response.ok()).toBeTruthy();

    const board = await response.json();
    expect(Array.isArray(board)).toBe(true);
    expect(board.length).toBe(9);
    expect(board[0].length).toBe(9);
  });

  test('GET /api/board should return medium board', async ({ request }) => {
    const response = await request.get(`${API_URL}/api/board?difficulty=medium`);
    expect(response.ok()).toBeTruthy();

    const board = await response.json();
    expect(board.length).toBe(16);
    expect(board[0].length).toBe(16);
  });

  test('GET /api/board should return hard board', async ({ request }) => {
    const response = await request.get(`${API_URL}/api/board?difficulty=hard`);
    expect(response.ok()).toBeTruthy();

    const board = await response.json();
    expect(board.length).toBe(16);
    expect(board[0].length).toBe(30);
  });

  test('GET /api/score should return scores array', async ({ request }) => {
    const response = await request.get(`${API_URL}/api/score`);
    expect(response.ok()).toBeTruthy();

    const scores = await response.json();
    expect(Array.isArray(scores)).toBe(true);
  });

  test('POST /api/score should submit score', async ({ request }) => {
    const response = await request.post(`${API_URL}/api/score`, {
      data: { nome: 'E2ETestPlayer', tempo_gasto: 123.45 }
    });
    expect(response.ok()).toBeTruthy();

    const result = await response.json();
    expect(result.message).toBe('Score submitted successfully');
  });
});