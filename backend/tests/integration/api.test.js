// Integration tests: backend + MySQL
const request = require('supertest');

const api = request(process.env.BASE_URL || 'http://localhost:8000');

describe('API integration (backend <-> MySQL)', () => {
  test('GET /api/board returns the right grid size and mine count per difficulty', async () => {
    const expected = { easy: [9, 9, 10], medium: [16, 16, 40], hard: [16, 30, 99] };

    for (const [difficulty, [rows, cols, mines]] of Object.entries(expected)) {
      const res = await api.get('/api/board').query({ difficulty }).expect(200);
      expect(res.body).toHaveLength(rows);
      expect(res.body[0]).toHaveLength(cols);
      expect(res.body.flat().filter((c) => c === 1)).toHaveLength(mines);
    }
  });

  test('the daily seed is stored in MySQL: same date gives the same board', async () => {
    const first = await api.get('/api/board/2024-02-20').query({ difficulty: 'medium' }).expect(200);
    const second = await api.get('/api/board/2024-02-20').query({ difficulty: 'medium' }).expect(200);
    expect(first.body).toEqual(second.body);
  });

  test('different dates give different boards', async () => {
    const a = await api.get('/api/board/2024-03-01').query({ difficulty: 'easy' }).expect(200);
    const b = await api.get('/api/board/2024-03-02').query({ difficulty: 'easy' }).expect(200);
    expect(a.body).not.toEqual(b.body);
  });

  test('POST /api/score saves a score and GET /api/score returns them ordered by time', async () => {
    await api.get('/api/board').query({ difficulty: 'easy' }).expect(200); // makes sure today's board exists

    const nome = `it-${Date.now()}`;
    const saved = await api.post('/api/score').send({ nome, tempo_gasto: 1.5 }).expect(200);
    expect(saved.body.message).toBe('Score submitted successfully');

    const res = await api.get('/api/score').expect(200);
    expect(res.body.length).toBeLessThanOrEqual(10);

    // MySQL returns DECIMAL columns as strings, hence parseFloat
    const times = res.body.map((s) => parseFloat(s.tempo_gasto));
    expect(times).toEqual([...times].sort((x, y) => x - y));

    // our score is listed (unless the top 10 is already full of equal/faster scores)
    const listed = res.body.some((s) => s.nome === nome);
    expect(listed || (res.body.length === 10 && times.every((t) => t <= 1.5))).toBe(true);
  });
});
