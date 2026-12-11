const mysql = require('mysql2/promise');

describe('Database Unit Tests', () => {
  let connection;

  beforeAll(async () => {
    connection = await mysql.createConnection({
      host: '127.0.0.1',
      user: 'app_user',
      password: 'senha123',
      database: 'app_db'
    });
  });

  afterAll(async () => {
    if (connection) await connection.end();
  });

  describe('Schema Validation', () => {
    test('tabuleiros table should exist with correct columns', async () => {
      const [rows] = await connection.query('DESCRIBE tabuleiros');

      const columns = rows.map(r => r.Field);
      expect(columns).toContain('id');
      expect(columns).toContain('dia');
      expect(columns).toContain('seed');
    });

    test('placares table should exist with correct columns', async () => {
      const [rows] = await connection.query('DESCRIBE placares');

      const columns = rows.map(r => r.Field);
      expect(columns).toContain('id');
      expect(columns).toContain('nome');
      expect(columns).toContain('tabuleiros_id');
      expect(columns).toContain('tempo_gasto');
    });

    test('tabuleiros.id should be primary key and auto increment', async () => {
      const [rows] = await connection.query('DESCRIBE tabuleiros');
      const idCol = rows.find(r => r.Field === 'id');

      expect(idCol.Key).toBe('PRI');
      expect(idCol.Extra).toContain('auto_increment');
    });

    test('placares.tabuleiros_id should have foreign key constraint', async () => {
      const [rows] = await connection.query(`
        SELECT COLUMN_NAME, REFERENCED_TABLE_NAME, REFERENCED_COLUMN_NAME
        FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
        WHERE TABLE_SCHEMA = 'app_db'
        AND TABLE_NAME = 'placares'
        AND REFERENCED_TABLE_NAME IS NOT NULL
      `);

      expect(rows.length).toBeGreaterThan(0);
      const fk = rows[0];
      expect(fk.REFERENCED_TABLE_NAME).toBe('tabuleiros');
      expect(fk.REFERENCED_COLUMN_NAME).toBe('id');
    });
  });

  describe('Data Operations', () => {
    test('should insert and retrieve seed for a date', async () => {
      const testDate = '2025-12-25';
      const testSeed = 999999;

      await connection.query('DELETE FROM tabuleiros WHERE dia = ?', [testDate]);

      await connection.query('INSERT INTO tabuleiros (dia, seed) VALUES (?, ?)', [testDate, testSeed]);

      const [rows] = await connection.query('SELECT seed FROM tabuleiros WHERE dia = ?', [testDate]);

      expect(rows).toHaveLength(1);
      expect(rows[0].seed).toBe(testSeed);
    });

    test('should insert and retrieve score', async () => {
      const testDate = '2025-12-26';
      const testSeed = 888888;

      await connection.query('DELETE FROM tabuleiros WHERE dia = ?', [testDate]);
      await connection.query('DELETE FROM placares WHERE tabuleiros_id IN (SELECT id FROM tabuleiros WHERE dia = ?)', [testDate]);

      await connection.query('INSERT INTO tabuleiros (dia, seed) VALUES (?, ?)', [testDate, testSeed]);
      const [boardRows] = await connection.query('SELECT id FROM tabuleiros WHERE dia = ?', [testDate]);
      const boardId = boardRows[0].id;

      await connection.query('INSERT INTO placares (nome, tempo_gasto, tabuleiros_id) VALUES (?, ?, ?)',
        ['TestUser', 45.5, boardId]);

      const [scoreRows] = await connection.query('SELECT * FROM placares WHERE tabuleiros_id = ?', [boardId]);

      expect(scoreRows).toHaveLength(1);
      expect(scoreRows[0].nome).toBe('TestUser');
      expect(scoreRows[0].tempo_gasto).toBe(45.5);
    });

    test('should order scores by tempo_gasto ASC', async () => {
      const testDate = '2025-12-27';
      const testSeed = 777777;

      await connection.query('DELETE FROM tabuleiros WHERE dia = ?', [testDate]);
      await connection.query('DELETE FROM placares WHERE tabuleiros_id IN (SELECT id FROM tabuleiros WHERE dia = ?)', [testDate]);

      await connection.query('INSERT INTO tabuleiros (dia, seed) VALUES (?, ?)', [testDate, testSeed]);
      const [boardRows] = await connection.query('SELECT id FROM tabuleiros WHERE dia = ?', [testDate]);
      const boardId = boardRows[0].id;

      await connection.query('INSERT INTO placares (nome, tempo_gasto, tabuleiros_id) VALUES (?, ?, ?)',
        ['SlowPlayer', 100.0, boardId]);
      await connection.query('INSERT INTO placares (nome, tempo_gasto, tabuleiros_id) VALUES (?, ?, ?)',
        ['FastPlayer', 30.0, boardId]);
      await connection.query('INSERT INTO placares (nome, tempo_gasto, tabuleiros_id) VALUES (?, ?, ?)',
        ['MediumPlayer', 60.0, boardId]);

      const [scoreRows] = await connection.query(
        'SELECT * FROM placares WHERE tabuleiros_id = ? ORDER BY tempo_gasto ASC LIMIT 10',
        [boardId]
      );

      expect(scoreRows).toHaveLength(3);
      expect(scoreRows[0].nome).toBe('FastPlayer');
      expect(scoreRows[1].nome).toBe('MediumPlayer');
      expect(scoreRows[2].nome).toBe('SlowPlayer');
    });

    test('should cascade delete scores when board is deleted', async () => {
      const testDate = '2025-12-28';
      const testSeed = 666666;

      await connection.query('DELETE FROM tabuleiros WHERE dia = ?', [testDate]);
      await connection.query('DELETE FROM placares WHERE tabuleiros_id IN (SELECT id FROM tabuleiros WHERE dia = ?)', [testDate]);

      await connection.query('INSERT INTO tabuleiros (dia, seed) VALUES (?, ?)', [testDate, testSeed]);
      const [boardRows] = await connection.query('SELECT id FROM tabuleiros WHERE dia = ?', [testDate]);
      const boardId = boardRows[0].id;

      await connection.query('INSERT INTO placares (nome, tempo_gasto, tabuleiros_id) VALUES (?, ?, ?)',
        ['TestUser', 50.0, boardId]);

      await connection.query('DELETE FROM tabuleiros WHERE id = ?', [boardId]);

      const [scoreRows] = await connection.query('SELECT * FROM placares WHERE tabuleiros_id = ?', [boardId]);
      expect(scoreRows).toHaveLength(0);
    });
  });
});