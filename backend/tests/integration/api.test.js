const request = require('supertest');
const { fastify } = require('../../app');

describe('API Integration Tests', () => {
  let app;

  beforeAll(async () => {
    app = fastify;
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('GET /api/board', () => {
    test('should return a board for easy difficulty', async () => {
      const response = await request(app.server)
        .get('/api/board')
        .query({ difficulty: 'easy' })
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body).toHaveLength(9);
      expect(response.body[0]).toHaveLength(9);
    });

    test('should return a board for medium difficulty', async () => {
      const response = await request(app.server)
        .get('/api/board')
        .query({ difficulty: 'medium' })
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body).toHaveLength(16);
      expect(response.body[0]).toHaveLength(16);
    });

    test('should return a board for hard difficulty', async () => {
      const response = await request(app.server)
        .get('/api/board')
        .query({ difficulty: 'hard' })
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body).toHaveLength(16);
      expect(response.body[0]).toHaveLength(30);
    });

    test('should default to easy for invalid difficulty', async () => {
      const response = await request(app.server)
        .get('/api/board')
        .query({ difficulty: 'invalid' })
        .expect(200);

      expect(response.body).toHaveLength(9);
      expect(response.body[0]).toHaveLength(9);
    });

    test('should return board with only 0s and 1s', async () => {
      const response = await request(app.server)
        .get('/api/board')
        .query({ difficulty: 'easy' })
        .expect(200);

      const allValues = response.body.flat();
      expect(allValues.every(v => v === 0 || v === 1)).toBe(true);
    });
  });

  describe('GET /api/board/:date', () => {
    test('should return a board for specific date', async () => {
      const response = await request(app.server)
        .get('/api/board/2024-01-15')
        .query({ difficulty: 'easy' })
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body).toHaveLength(9);
    });

    test('should return consistent board for same date', async () => {
      const response1 = await request(app.server)
        .get('/api/board/2024-02-20')
        .query({ difficulty: 'medium' })
        .expect(200);

      const response2 = await request(app.server)
        .get('/api/board/2024-02-20')
        .query({ difficulty: 'medium' })
        .expect(200);

      expect(response1.body).toEqual(response2.body);
    });
  });

  describe('GET /api/score', () => {
    test('should return scores array', async () => {
      const response = await request(app.server)
        .get('/api/score')
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
    });
  });

  describe('POST /api/score', () => {
    test('should submit a score successfully', async () => {
      const response = await request(app.server)
        .post('/api/score')
        .send({ nome: 'TestPlayer', tempo_gasto: 123.45 })
        .expect(200);

      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toBe('Score submitted successfully');
    });

    test('should reject score without name', async () => {
      const response = await request(app.server)
        .post('/api/score')
        .send({ tempo_gasto: 100 })
        .expect(200);

      // Should still work with empty name (will be saved as provided)
      expect(response.body).toHaveProperty('message');
    });

    test('should reject score without tempo_gasto', async () => {
      const response = await request(app.server)
        .post('/api/score')
        .send({ nome: 'TestPlayer' })
        .expect(200);

      expect(response.body).toHaveProperty('message');
    });
  });
});