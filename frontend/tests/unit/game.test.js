const GAME_STATE = {
  IDLE: 'IDLE',
  RUNNING: 'RUNNING',
  WON: 'WON',
  LOST: 'LOST'
};

function mulberry32(a) {
  return function() {
    let t = a += 0x6D2B79F5;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
}

function generateBoard(seed, difficulty) {
  let rows, cols, mines;
  switch (difficulty) {
    case 'easy':
      rows = 9; cols = 9; mines = 10; break;
    case 'medium':
      rows = 16; cols = 16; mines = 40; break;
    case 'hard':
      rows = 16; cols = 30; mines = 99; break;
    default:
      rows = 9; cols = 9; mines = 10;
  }

  const random = mulberry32(seed);
  const board = Array.from({ length: rows }, () => Array(cols).fill(0));
  let placed = 0;

  while (placed < mines) {
    const row = Math.floor(random() * rows);
    const col = Math.floor(random() * cols);
    if (board[row][col] !== 1) {
      board[row][col] = 1;
      placed++;
    }
  }
  return board;
}

function countNeighborMines(rows, cols, board) {
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      if (!board[i][j].isMine) {
        let mineCount = 0;
        for (let x = -1; x <= 1; x++) {
          for (let y = -1; y <= 1; y++) {
            const row = i + x;
            const col = j + y;
            if (row >= 0 && row < rows && col >= 0 && col < cols) {
              if (board[row][col].isMine) mineCount++;
            }
          }
        }
        board[i][j].neighborMines = mineCount;
      }
    }
  }
}

function revealAdjacentCells(board, i, j, rows, cols) {
  const cell = board[i][j];
  if (cell.neighborMines > 0) return;

  for (let x = -1; x <= 1; x++) {
    for (let y = -1; y <= 1; y++) {
      const row = i + x;
      const col = j + y;
      if (row >= 0 && row < rows && col >= 0 && col < cols) {
        const neighbor = board[row][col];
        if (!neighbor.revealed && !neighbor.isMine && !neighbor.isFlagged) {
          neighbor.revealed = true;
          revealAdjacentCells(board, row, col, rows, cols);
        }
      }
    }
  }
}

describe('Frontend Game Logic Unit Tests', () => {
  describe('generateBoard', () => {
    test('should generate easy board with 9x9 grid', () => {
      const board = generateBoard(12345, 'easy');
      expect(board.length).toBe(9);
      expect(board[0].length).toBe(9);
    });

    test('should generate medium board with 16x16 grid', () => {
      const board = generateBoard(12345, 'medium');
      expect(board.length).toBe(16);
      expect(board[0].length).toBe(16);
    });

    test('should generate hard board with 16x30 grid', () => {
      const board = generateBoard(12345, 'hard');
      expect(board.length).toBe(16);
      expect(board[0].length).toBe(30);
    });

    test('should place 10 mines for easy', () => {
      const board = generateBoard(12345, 'easy');
      const mines = board.flat().filter(c => c === 1).length;
      expect(mines).toBe(10);
    });

    test('should place 40 mines for medium', () => {
      const board = generateBoard(12345, 'medium');
      const mines = board.flat().filter(c => c === 1).length;
      expect(mines).toBe(40);
    });

    test('should place 99 mines for hard', () => {
      const board = generateBoard(12345, 'hard');
      const mines = board.flat().filter(c => c === 1).length;
      expect(mines).toBe(99);
    });

    test('should be deterministic for same seed', () => {
      const board1 = generateBoard(42, 'easy');
      const board2 = generateBoard(42, 'easy');
      expect(board1).toEqual(board2);
    });
  });

  describe('countNeighborMines', () => {
    test('should calculate correct neighbor counts', () => {
      const board = [
        [{isMine: true, revealed: false, neighborMines: 0, isFlagged: false},
         {isMine: false, revealed: false, neighborMines: 0, isFlagged: false}],
        [{isMine: false, revealed: false, neighborMines: 0, isFlagged: false},
         {isMine: false, revealed: false, neighborMines: 0, isFlagged: false}]
      ];

      countNeighborMines(2, 2, board);

      expect(board[0][1].neighborMines).toBe(1);
      expect(board[1][0].neighborMines).toBe(1);
      expect(board[1][1].neighborMines).toBe(1);
    });

    test('should not modify mine cells', () => {
      const board = [
        [{isMine: true, revealed: false, neighborMines: 0, isFlagged: false},
         {isMine: false, revealed: false, neighborMines: 0, isFlagged: false}]
      ];

      countNeighborMines(1, 2, board);
      expect(board[0][0].isMine).toBe(true);
    });
  });

  describe('revealAdjacentCells', () => {
    test('should reveal adjacent cells when neighborMines is 0', () => {
      const board = [
        [{isMine: false, revealed: true, neighborMines: 0, isFlagged: false},
         {isMine: false, revealed: false, neighborMines: 0, isFlagged: false}],
        [{isMine: false, revealed: false, neighborMines: 0, isFlagged: false},
         {isMine: false, revealed: false, neighborMines: 0, isFlagged: false}]
      ];

      revealAdjacentCells(board, 0, 0, 2, 2);

      expect(board[0][1].revealed).toBe(true);
      expect(board[1][0].revealed).toBe(true);
      expect(board[1][1].revealed).toBe(true);
    });

    test('should not reveal cells with neighborMines > 0', () => {
      const board = [
        [{isMine: false, revealed: true, neighborMines: 1, isFlagged: false},
         {isMine: false, revealed: false, neighborMines: 0, isFlagged: false}]
      ];

      revealAdjacentCells(board, 0, 0, 1, 2);
      expect(board[0][1].revealed).toBe(false);
    });

    test('should not reveal flagged cells', () => {
      const board = [
        [{isMine: false, revealed: true, neighborMines: 0, isFlagged: false},
         {isMine: false, revealed: false, neighborMines: 0, isFlagged: true}]
      ];

      revealAdjacentCells(board, 0, 0, 1, 2);
      expect(board[0][1].revealed).toBe(false);
    });

    test('should not reveal mine cells', () => {
      const board = [
        [{isMine: false, revealed: true, neighborMines: 0, isFlagged: false},
         {isMine: true, revealed: false, neighborMines: 0, isFlagged: false}]
      ];

      revealAdjacentCells(board, 0, 0, 1, 2);
      expect(board[0][1].revealed).toBe(false);
    });
  });

  describe('Game State', () => {
    test('should have correct game state constants', () => {
      expect(GAME_STATE.IDLE).toBe('IDLE');
      expect(GAME_STATE.RUNNING).toBe('RUNNING');
      expect(GAME_STATE.WON).toBe('WON');
      expect(GAME_STATE.LOST).toBe('LOST');
    });
  });

  describe('Timer Logic', () => {
    test('should format timer correctly', () => {
      const formatTime = (seconds) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
      };

      expect(formatTime(0)).toBe('00:00');
      expect(formatTime(30)).toBe('00:30');
      expect(formatTime(60)).toBe('01:00');
      expect(formatTime(125)).toBe('02:05');
    });
  });
});