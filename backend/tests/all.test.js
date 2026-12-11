const request = require('supertest');
const { fastify, generateBoard, mulberry32 } = require('../app');
const mysql = require('mysql2/promise');

describe('Backend Tests', () => {
  let app, db;

  beforeAll(async () => {
    app = fastify;
    await app.ready();
    db = await mysql.createConnection({
      host: '127.0.0.1',
      user: 'app_user',
      password: 'senha123',
      database: 'app_db'
    });
  });

  afterAll(async () => {
    await app.close();
    await db.end();
  });

  // ===== UNIT TESTS (7+) =====
  describe('Unit: mulberry32', () => {
    test('deterministic sequence for same seed', () => {
      const r1 = mulberry32(123), r2 = mulberry32(123);
      expect([r1(), r1(), r1()]).toEqual([r2(), r2(), r2()]);
    });
    test('different seeds give different sequences', () => {
      expect([mulberry32(1)(), mulberry32(1)()]).not.toEqual([mulberry32(2)(), mulberry32(2)()]);
    });
    test('values in [0, 1)', () => {
      const r = mulberry32(999);
      for (let i = 0; i < 50; i++) {
        const v = r();
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThan(1);
      }
    });
  });

  describe('Unit: generateBoard', () => {
    test('easy: 9x9 with 10 mines', () => {
      const b = generateBoard(1, 'easy');
      expect(b.length).toBe(9);
      expect(b[0].length).toBe(9);
      expect(b.flat().filter(c => c === 1).length).toBe(10);
    });
    test('medium: 16x16 with 40 mines', () => {
      const b = generateBoard(1, 'medium');
      expect(b.length).toBe(16);
      expect(b[0].length).toBe(16);
      expect(b.flat().filter(c => c === 1).length).toBe(40);
    });
    test('hard: 16x30 with 99 mines', () => {
      const b = generateBoard(1, 'hard');
      expect(b.length).toBe(16);
      expect(b[0].length).toBe(30);
      expect(b.flat().filter(c => c === 1).length).toBe(99);
    });
    test('unknown difficulty defaults to easy', () => {
      const b = generateBoard(1, 'foo');
      expect(b.length).toBe(9);
    });
    test('same seed = same board', () => {
      expect(generateBoard(42, 'easy')).toEqual(generateBoard(42, 'easy'));
    });
    test('only 0s and 1s', () => {
      expect(generateBoard(1, 'medium').flat().every(v => v === 0 || v === 1)).toBe(true);
    });
  });

  // ===== INTEGRATION TESTS (3+) =====
  describe('Integration: API endpoints', () => {
    test('GET /api/board?difficulty=easy returns 9x9 board', async () => {
      const res = await request(app.server).get('/api/board').query({ difficulty: 'easy' }).expect(200);
      expect(res.body.length).toBe(9);
      expect(res.body[0].length).toBe(9);
    });
    test('GET /api/board?difficulty=medium returns 16x16 board', async () => {
      const res = await request(app.server).get('/api/board').query({ difficulty: 'medium' }).expect(200);
      expect(res.body.length).toBe(16);
    });
    test('GET /api/board?difficulty=hard returns 16x30 board', async () => {
      const res = await request(app.server).get('/api/board').query({ difficulty: 'hard' }).expect(200);
      expect(res.body[0].length).toBe(30);
    });
    test('GET /api/score returns array', async () => {
      const res = await request(app.server).get('/api/score').expect(200);
      expect(Array.isArray(res.body)).toBe(true);
    });
    test('POST /api/score submits successfully', async () => {
      const res = await request(app.server).post('/api/score').send({ nome: 'Test', tempo_gasto: 100 }).expect(200);
      expect(res.body.message).toBe('Score submitted successfully');
    });
    test('GET /api/board/:date returns consistent board', async () => {
      const r1 = await request(app.server).get('/api/board/2024-01-01').query({ difficulty: 'easy' }).expect(200);
      const r2 = await request(app.server).get('/api/board/2024-01-01').query({ difficulty: 'easy' }).expect(200);
      expect(r1.body).toEqual(r2.body);
    });
  });

  // ===== DB UNIT TESTS (bonus) =====
  describe('Database schema', () => {
    test('tabuleiros table exists', async () => {
      const [rows] = await db.query('DESCRIBE tabuleiros');
      expect(rows.map(r => r.Field)).toEqual(expect.arrayContaining(['id', 'dia', 'seed']));
    });
    test('placares table exists', async () => {
      const [rows] = await db.query('DESCRIBE placares');
      expect(rows.map(r => r.Field)).toEqual(expect.arrayContaining(['id', 'nome', 'tabuleiros_id', 'tempo_gasto']));
    });
  });
});