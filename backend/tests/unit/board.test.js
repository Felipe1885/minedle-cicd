const { generateBoard, mulberry32 } = require('../../app.js');

describe('Board Generation Unit Tests', () => {
  describe('mulberry32', () => {
    test('should generate deterministic sequence for same seed', () => {
      const random1 = mulberry32(12345);
      const random2 = mulberry32(12345);

      const seq1 = [random1(), random1(), random1(), random1(), random1()];
      const seq2 = [random2(), random2(), random2(), random2(), random2()];

      expect(seq1).toEqual(seq2);
    });

    test('should generate different sequences for different seeds', () => {
      const random1 = mulberry32(12345);
      const random2 = mulberry32(54321);

      const seq1 = [random1(), random1(), random1()];
      const seq2 = [random2(), random2(), random2()];

      expect(seq1).not.toEqual(seq2);
    });

    test('should generate values between 0 and 1', () => {
      const random = mulberry32(99999);

      for (let i = 0; i < 100; i++) {
        const val = random();
        expect(val).toBeGreaterThanOrEqual(0);
        expect(val).toBeLessThan(1);
      }
    });
  });

  describe('generateBoard', () => {
    test('should generate easy board with correct dimensions', () => {
      const board = generateBoard(12345, 'easy');

      expect(board).toHaveLength(9);
      expect(board[0]).toHaveLength(9);
    });

    test('should generate medium board with correct dimensions', () => {
      const board = generateBoard(12345, 'medium');

      expect(board).toHaveLength(16);
      expect(board[0]).toHaveLength(16);
    });

    test('should generate hard board with correct dimensions', () => {
      const board = generateBoard(12345, 'hard');

      expect(board).toHaveLength(16);
      expect(board[0]).toHaveLength(30);
    });

    test('should default to easy for unknown difficulty', () => {
      const board = generateBoard(12345, 'unknown');

      expect(board).toHaveLength(9);
      expect(board[0]).toHaveLength(9);
    });

    test('should place correct number of mines for easy', () => {
      const board = generateBoard(12345, 'easy');
      const mineCount = board.flat().filter(cell => cell === 1).length;

      expect(mineCount).toBe(10);
    });

    test('should place correct number of mines for medium', () => {
      const board = generateBoard(12345, 'medium');
      const mineCount = board.flat().filter(cell => cell === 1).length;

      expect(mineCount).toBe(40);
    });

    test('should place correct number of mines for hard', () => {
      const board = generateBoard(12345, 'hard');
      const mineCount = board.flat().filter(cell => cell === 1).length;

      expect(mineCount).toBe(99);
    });

    test('should generate same board for same seed and difficulty', () => {
      const board1 = generateBoard(42, 'easy');
      const board2 = generateBoard(42, 'easy');

      expect(board1).toEqual(board2);
    });

    test('should generate different boards for different seeds', () => {
      const board1 = generateBoard(100, 'easy');
      const board2 = generateBoard(200, 'easy');

      expect(board1).not.toEqual(board2);
    });

    test('should only contain 0s and 1s', () => {
      const board = generateBoard(12345, 'medium');
      const allValues = board.flat();

      expect(allValues.every(v => v === 0 || v === 1)).toBe(true);
    });
  });
});