const { generateBoard, mulberry32 } = require('../../app.js');

describe('Testes Unitários da Geração do Tabuleiro', () => {
  describe('mulberry32', () => {
    test('deve gerar uma sequência determinística para a mesma seed', () => {
      const random1 = mulberry32(12345);
      const random2 = mulberry32(12345);

      const seq1 = [random1(), random1(), random1(), random1(), random1()];
      const seq2 = [random2(), random2(), random2(), random2(), random2()];

      expect(seq1).toEqual(seq2);
    });

    test('deve gerar sequências diferentes para seeds diferentes', () => {
      const random1 = mulberry32(12345);
      const random2 = mulberry32(54321);

      const seq1 = [random1(), random1(), random1()];
      const seq2 = [random2(), random2(), random2()];

      expect(seq1).not.toEqual(seq2);
    });

    test('deve gerar valores entre 0 e 1', () => {
      const random = mulberry32(99999);

      for (let i = 0; i < 100; i++) {
        const val = random();
        expect(val).toBeGreaterThanOrEqual(0);
        expect(val).toBeLessThan(1);
      }
    });
  });

  describe('generateBoard', () => {
    test('deve gerar um tabuleiro fácil com as dimensões corretas', () => {
      const board = generateBoard(12345, 'easy');

      expect(board).toHaveLength(9);
      expect(board[0]).toHaveLength(9);
    });

    test('deve gerar um tabuleiro médio com as dimensões corretas', () => {
      const board = generateBoard(12345, 'medium');

      expect(board).toHaveLength(16);
      expect(board[0]).toHaveLength(16);
    });

    test('deve gerar um tabuleiro difícil com as dimensões corretas', () => {
      const board = generateBoard(12345, 'hard');

      expect(board).toHaveLength(16);
      expect(board[0]).toHaveLength(30);
    });

    test('deve usar fácil como padrão para dificuldade desconhecida', () => {
      const board = generateBoard(12345, 'unknown');

      expect(board).toHaveLength(9);
      expect(board[0]).toHaveLength(9);
    });

    test('deve posicionar a quantidade correta de minas no modo fácil', () => {
      const board = generateBoard(12345, 'easy');
      const mineCount = board.flat().filter(cell => cell === 1).length;

      expect(mineCount).toBe(10);
    });

    test('deve posicionar a quantidade correta de minas no modo médio', () => {
      const board = generateBoard(12345, 'medium');
      const mineCount = board.flat().filter(cell => cell === 1).length;

      expect(mineCount).toBe(40);
    });

    test('deve posicionar a quantidade correta de minas no modo difícil', () => {
      const board = generateBoard(12345, 'hard');
      const mineCount = board.flat().filter(cell => cell === 1).length;

      expect(mineCount).toBe(99);
    });

    test('deve gerar o mesmo tabuleiro para a mesma seed e dificuldade', () => {
      const board1 = generateBoard(42, 'easy');
      const board2 = generateBoard(42, 'easy');

      expect(board1).toEqual(board2);
    });

    test('deve gerar tabuleiros diferentes para seeds diferentes', () => {
      const board1 = generateBoard(100, 'easy');
      const board2 = generateBoard(200, 'easy');

      expect(board1).not.toEqual(board2);
    });

    test('deve conter apenas 0 e 1', () => {
      const board = generateBoard(12345, 'medium');
      const allValues = board.flat();

      expect(allValues.every(v => v === 0 || v === 1)).toBe(true);
    });
  });
});