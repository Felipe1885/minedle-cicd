// E2E tests: browser -> ingress -> frontend pods -> backend -> MySQL.
const { test, expect } = require('@playwright/test');

const cells = (page) => page.locator('#board > div');

test('menu -> START GAME shows the 9x9 board loaded from the API', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /START GAME/ }).click();

  await expect(cells(page)).toHaveCount(81);
  await expect(page.locator('#game-timer')).toHaveText('00:00');
});

test('changing difficulty reloads the board with the right size', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /START GAME/ }).click();
  await expect(cells(page)).toHaveCount(81);

  await page.getByRole('button', { name: /MEDIUM/ }).click();
  await expect(cells(page)).toHaveCount(256);

  await page.getByRole('button', { name: /HARD/ }).click();
  await expect(cells(page)).toHaveCount(480);
});

test('win a full game, save the score and find it on the leaderboard', async ({ page, request }) => {
  // Ask the API for today's board, so the test knows where the mines are.
  const board = await (await request.get('/api/board?difficulty=easy')).json();
  const cols = board[0].length;

  await page.goto('/');
  await page.getByRole('button', { name: /START GAME/ }).click();
  await expect(cells(page)).toHaveCount(81);

  // Reveal every safe cell (the game listens to "mousedown" with the left button).
  for (let i = 0; i < board.length; i++) {
    for (let j = 0; j < cols; j++) {
      if (board[i][j] === 0) {
        await cells(page).nth(i * cols + j).dispatchEvent('mousedown', { button: 0 });
      }
    }
  }
  await expect(page.locator('#game-message')).toContainText('Congratulations');

  const nome = `e2e-${Date.now()}`;
  await page.locator('#player-name').fill(nome);
  await Promise.all([
    page.waitForResponse((r) => r.url().includes('/api/score') && r.request().method() === 'POST'),
    page.getByRole('button', { name: /SAVE/ }).click(),
  ]);

  await page.getByRole('button', { name: /MAIN_MENU/ }).click();
  await page.getByRole('button', { name: /LEADERBOARD/ }).click();
  await expect(page.locator('#leaderboard-container')).toContainText(nome);
});
