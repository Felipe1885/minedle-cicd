// Integration tests: backend + MySQL
const request = require('supertest');

const api = request(process.env.BASE_URL || 'http://localhost:8000');

describe('Integração da API (backend <-> MySQL)', () => {
  test('GET /api/board retorna o tamanho correto da grade e a quantidade de minas por dificuldade', async () => {
    const expected = { easy: [9, 9, 10], medium: [16, 16, 40], hard: [16, 30, 99] };

    for (const [difficulty, [rows, cols, mines]] of Object.entries(expected)) {
      const res = await api.get('/api/board').query({ difficulty }).expect(200);
      expect(res.body).toHaveLength(rows);
      expect(res.body[0]).toHaveLength(cols);
      expect(res.body.flat().filter((c) => c === 1)).toHaveLength(mines);
    }
  });

  test('a seed diária é armazenada no MySQL: a mesma data gera o mesmo tabuleiro', async () => {
    const first = await api.get('/api/board/2024-02-20').query({ difficulty: 'medium' }).expect(200);
    const second = await api.get('/api/board/2024-02-20').query({ difficulty: 'medium' }).expect(200);
    expect(first.body).toEqual(second.body);
  });

  test('datas diferentes geram tabuleiros diferentes', async () => {
    const a = await api.get('/api/board/2024-03-01').query({ difficulty: 'easy' }).expect(200);
    const b = await api.get('/api/board/2024-03-02').query({ difficulty: 'easy' }).expect(200);
    expect(a.body).not.toEqual(b.body);
  });

  test('POST /api/score salva uma pontuação e GET /api/score retorna os resultados ordenados pelo tempo', async () => {
    await api.get('/api/board').query({ difficulty: 'easy' }).expect(200); // Garante que o tabuleiro do dia já foi gerado

    const nome = `it-${Date.now()}`;
    const saved = await api.post('/api/score').send({ nome, tempo_gasto: 1.5 }).expect(200);
    expect(saved.body.message).toBe('Score submitted successfully');

    const res = await api.get('/api/score').expect(200);
    expect(res.body.length).toBeLessThanOrEqual(10);

    // MySQL retorna colunas DECIMAL como strings, portanto parseFloat
    const times = res.body.map((s) => parseFloat(s.tempo_gasto));
    expect(times).toEqual([...times].sort((x, y) => x - y));

    // nosso novo score deve estar listado (a menos que o top 10 já esteja cheio de scores iguais/mais rápidos)
    const listed = res.body.some((s) => s.nome === nome);
    expect(listed || (res.body.length === 10 && times.every((t) => t <= 1.5))).toBe(true);
  });
});
