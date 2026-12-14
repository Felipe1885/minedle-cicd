// testes E2E: browser -> ingress -> pods do frontend -> backend -> MySQL.
const { test, expect } = require('@playwright/test');

const cells = (page) => page.locator('#board > div');

test('menu -> START GAME mostra o tabuleiro 9x9 carregado pela API', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /START GAME/ }).click();

  await expect(cells(page)).toHaveCount(81);
  await expect(page.locator('#game-timer')).toHaveText('00:00');
});

test('alterar a dificuldade recarrega o tabuleiro com o tamanho correto', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /START GAME/ }).click();
  await expect(cells(page)).toHaveCount(81);

  await page.getByRole('button', { name: /MEDIUM/ }).click();
  await expect(cells(page)).toHaveCount(256);

  await page.getByRole('button', { name: /HARD/ }).click();
  await expect(cells(page)).toHaveCount(480);
});

test('vencer uma partida completa, salvar a pontuação e encontrá-la no ranking', async ({ page, request }) => {
  // Pede à API o tabuleiro de hoje, para que o teste saiba onde estão as minas
  const board = await (await request.get('/api/board?difficulty=easy')).json();
  const cols = board[0].length;

  await page.goto('/');
  await page.getByRole('button', { name: /START GAME/ }).click();
  await expect(cells(page)).toHaveCount(81);

  // Clica em todas as células seguras (0) para vencer o jogo
  for (let i = 0; i < board.length; i++) {
    for (let j = 0; j < cols; j++) {
      if (board[i][j] === 0) {
        await cells(page).nth(i * cols + j).dispatchEvent('mousedown', { button: 0 });
      }
    }
  }
  await expect(page.locator('#game-message')).toContainText('Congratulations');

  // Salva a pontuação e verifica se ela aparece no ranking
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
