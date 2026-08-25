const COLS = 10;
const ROWS = 20;
const BLOCK_SIZE = 30;

const COLORS = {
    0: 'transparent',
    1: '#06b6d4', // I
    2: '#3b82f6', // J
    3: '#f59e0b', // L
    4: '#eab308', // O
    5: '#22c55e', // S
    6: '#a855f7', // T
    7: '#ef4444'  // Z
};

const TETROMINOES = [
    [], // 0 is empty
    // I
    [
        [0, 0, 0, 0],
        [1, 1, 1, 1],
        [0, 0, 0, 0],
        [0, 0, 0, 0]
    ],
    // J
    [
        [2, 0, 0],
        [2, 2, 2],
        [0, 0, 0]
    ],
    // L
    [
        [0, 0, 3],
        [3, 3, 3],
        [0, 0, 0]
    ],
    // O
    [
        [4, 4],
        [4, 4]
    ],
    // S
    [
        [0, 5, 5],
        [5, 5, 0],
        [0, 0, 0]
    ],
    // T
    [
        [0, 6, 0],
        [6, 6, 6],
        [0, 0, 0]
    ],
    // Z
    [
        [7, 7, 0],
        [0, 7, 7],
        [0, 0, 0]
    ]
];

class Tetris {
    constructor() {
        this.canvas = document.getElementById('game-board');
        this.ctx = this.canvas.getContext('2d');
        
        this.nextCanvas = document.getElementById('next-block');
        this.nextCtx = this.nextCanvas.getContext('2d');
        
        this.board = [];
        this.score = 0;
        this.level = 1;
        this.lines = 0;
        
        this.isPaused = false;
        this.isGameOver = false;
        
        this.currentPiece = null;
        this.nextPiece = null;
        
        this.dropCounter = 0;
        this.dropInterval = 1000;
        this.lastTime = 0;
        
        this.init();
        this.bindEvents();
        
        // Start game loop
        requestAnimationFrame(this.update.bind(this));
    }

    init() {
        // Create empty board
        this.board = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
        
        this.score = 0;
        this.level = 1;
        this.lines = 0;
        this.updateStats();
        
        this.isGameOver = false;
        this.isPaused = false;
        
        document.getElementById('game-over-screen').classList.add('hidden');
        document.getElementById('pause-screen').classList.add('hidden');
        document.getElementById('pause-btn').textContent = 'Pause';
        
        this.dropInterval = 1000;
        
        this.spawnPiece();
    }

    randomPiece() {
        const typeId = Math.floor(Math.random() * 7) + 1;
        const matrix = TETROMINOES[typeId];
        // Center the piece
        const x = Math.floor(COLS / 2) - Math.floor(matrix[0].length / 2);
        return { matrix, x, y: 0 };
    }

    spawnPiece() {
        if (!this.nextPiece) {
            this.nextPiece = this.randomPiece();
        }
        
        this.currentPiece = this.nextPiece;
        this.nextPiece = this.randomPiece();
        
        this.drawNextPiece();
        
        // Check game over
        if (this.collide(this.currentPiece.matrix, this.currentPiece.x, this.currentPiece.y)) {
            this.isGameOver = true;
            document.getElementById('game-over-screen').classList.remove('hidden');
            document.getElementById('final-score').textContent = this.score;
        }
    }

    drawBlock(ctx, x, y, colorId, isGhost = false) {
        if (colorId === 0) return;
        
        ctx.fillStyle = COLORS[colorId];
        
        if (isGhost) {
            ctx.globalAlpha = 0.3;
        }
        
        ctx.fillRect(x * BLOCK_SIZE, y * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
        
        // Draw slightly lighter border for 3D effect
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.strokeRect(x * BLOCK_SIZE, y * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
        
        // Shadow effect
        ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
        ctx.fillRect(x * BLOCK_SIZE, y * BLOCK_SIZE + BLOCK_SIZE - 4, BLOCK_SIZE, 4);
        ctx.fillRect(x * BLOCK_SIZE + BLOCK_SIZE - 4, y * BLOCK_SIZE, 4, BLOCK_SIZE);
        
        if (isGhost) {
            ctx.globalAlpha = 1.0;
        }
    }

    drawBoard() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw grid background
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
        for (let y = 0; y < ROWS; y++) {
            for (let x = 0; x < COLS; x++) {
                this.ctx.strokeRect(x * BLOCK_SIZE, y * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
            }
        }
        
        // Draw placed blocks
        for (let y = 0; y < ROWS; y++) {
            for (let x = 0; x < COLS; x++) {
                if (this.board[y][x] !== 0) {
                    this.drawBlock(this.ctx, x, y, this.board[y][x]);
                }
            }
        }
        
        if (this.currentPiece) {
            // Calculate and draw ghost piece
            let ghostY = this.currentPiece.y;
            while (!this.collide(this.currentPiece.matrix, this.currentPiece.x, ghostY + 1)) {
                ghostY++;
            }
            
            this.currentPiece.matrix.forEach((row, y) => {
                row.forEach((value, x) => {
                    if (value !== 0) {
                        // Draw ghost
                        this.drawBlock(this.ctx, this.currentPiece.x + x, ghostY + y, value, true);
                        // Draw actual piece
                        this.drawBlock(this.ctx, this.currentPiece.x + x, this.currentPiece.y + y, value);
                    }
                });
            });
        }
    }

    drawNextPiece() {
        this.nextCtx.clearRect(0, 0, this.nextCanvas.width, this.nextCanvas.height);
        
        if (!this.nextPiece) return;
        
        const matrix = this.nextPiece.matrix;
        const bSize = 25; // slightly smaller for preview
        
        // Center in the 120x120 canvas
        const offsetX = (this.nextCanvas.width - matrix[0].length * bSize) / 2;
        const offsetY = (this.nextCanvas.height - matrix.length * bSize) / 2;
        
        matrix.forEach((row, y) => {
            row.forEach((value, x) => {
                if (value !== 0) {
                    this.nextCtx.fillStyle = COLORS[value];
                    this.nextCtx.fillRect(offsetX + x * bSize, offsetY + y * bSize, bSize, bSize);
                    
                    this.nextCtx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
                    this.nextCtx.strokeRect(offsetX + x * bSize, offsetY + y * bSize, bSize, bSize);
                    
                    this.nextCtx.fillStyle = 'rgba(0, 0, 0, 0.2)';
                    this.nextCtx.fillRect(offsetX + x * bSize, offsetY + y * bSize + bSize - 3, bSize, 3);
                    this.nextCtx.fillRect(offsetX + x * bSize + bSize - 3, offsetY + y * bSize, 3, bSize);
                }
            });
        });
    }

    collide(matrix, offsetX, offsetY) {
        for (let y = 0; y < matrix.length; y++) {
            for (let x = 0; x < matrix[y].length; x++) {
                if (matrix[y][x] !== 0) {
                    const boardX = offsetX + x;
                    const boardY = offsetY + y;
                    
                    if (
                        boardX < 0 || 
                        boardX >= COLS || 
                        boardY >= ROWS ||
                        (boardY >= 0 && this.board[boardY][boardX] !== 0)
                    ) {
                        return true;
                    }
                }
            }
        }
        return false;
    }

    merge() {
        this.currentPiece.matrix.forEach((row, y) => {
            row.forEach((value, x) => {
                if (value !== 0) {
                    const boardY = this.currentPiece.y + y;
                    if (boardY >= 0) {
                        this.board[boardY][this.currentPiece.x + x] = value;
                    }
                }
            });
        });
    }

    clearLines() {
        let linesCleared = 0;
        
        outer: for (let y = ROWS - 1; y >= 0; y--) {
            for (let x = 0; x < COLS; x++) {
                if (this.board[y][x] === 0) {
                    continue outer;
                }
            }
            
            // Remove the line
            const row = this.board.splice(y, 1)[0].fill(0);
            this.board.unshift(row);
            y++; // Check the same row index again because lines shifted down
            linesCleared++;
        }
        
        if (linesCleared > 0) {
            this.lines += linesCleared;
            
            // Score calculation based on original tetris
            const lineScores = [0, 40, 100, 300, 1200];
            this.score += lineScores[linesCleared] * this.level;
            
            // Level up every 10 lines
            const oldLevel = this.level;
            this.level = Math.floor(this.lines / 10) + 1;
            
            if (this.level > oldLevel) {
                // Increase speed (decrease drop interval)
                this.dropInterval = Math.max(100, 1000 - (this.level - 1) * 100);
            }
            
            this.updateStats();
        }
    }

    updateStats() {
        document.getElementById('score').textContent = this.score;
        document.getElementById('level').textContent = this.level;
        document.getElementById('lines').textContent = this.lines;
    }

    drop() {
        this.currentPiece.y++;
        if (this.collide(this.currentPiece.matrix, this.currentPiece.x, this.currentPiece.y)) {
            this.currentPiece.y--;
            this.merge();
            this.clearLines();
            this.spawnPiece();
        }
        this.dropCounter = 0;
    }
    
    hardDrop() {
        while (!this.collide(this.currentPiece.matrix, this.currentPiece.x, this.currentPiece.y + 1)) {
            this.currentPiece.y++;
        }
        this.drop();
    }

    move(dir) {
        this.currentPiece.x += dir;
        if (this.collide(this.currentPiece.matrix, this.currentPiece.x, this.currentPiece.y)) {
            this.currentPiece.x -= dir;
        }
    }

    rotate() {
        const matrix = this.currentPiece.matrix;
        const N = matrix.length;
        const result = Array.from({ length: N }, () => Array(N).fill(0));
        
        for (let y = 0; y < N; y++) {
            for (let x = 0; x < N; x++) {
                result[x][N - 1 - y] = matrix[y][x];
            }
        }
        
        const prevMatrix = this.currentPiece.matrix;
        this.currentPiece.matrix = result;
        
        // Wall kick implementation (basic)
        let offset = 1;
        const pos = this.currentPiece.x;
        while (this.collide(this.currentPiece.matrix, this.currentPiece.x, this.currentPiece.y)) {
            this.currentPiece.x += offset;
            offset = -(offset + (offset > 0 ? 1 : -1));
            if (offset > matrix[0].length) {
                // Cannot rotate
                this.currentPiece.matrix = prevMatrix;
                this.currentPiece.x = pos;
                return;
            }
        }
    }

    update(time = 0) {
        if (!this.isPaused && !this.isGameOver) {
            const deltaTime = time - this.lastTime;
            this.lastTime = time;
            
            this.dropCounter += deltaTime;
            if (this.dropCounter > this.dropInterval) {
                this.drop();
            }
            
            this.drawBoard();
        } else {
            this.lastTime = time; // Keep time synced even when paused
        }
        
        requestAnimationFrame(this.update.bind(this));
    }

    togglePause() {
        if (this.isGameOver) return;
        
        this.isPaused = !this.isPaused;
        const pauseScreen = document.getElementById('pause-screen');
        const pauseBtn = document.getElementById('pause-btn');
        
        if (this.isPaused) {
            pauseScreen.classList.remove('hidden');
            pauseBtn.textContent = 'Resume';
        } else {
            pauseScreen.classList.add('hidden');
            pauseBtn.textContent = 'Pause';
        }
    }

    restart() {
        this.init();
    }

    bindEvents() {
        document.addEventListener('keydown', (e) => {
            if (this.isGameOver) return;
            
            // Prevent default scrolling for game keys
            if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
                e.preventDefault();
            }

            if (e.code === 'Escape') {
                this.togglePause();
                return;
            }

            if (this.isPaused) return;

            switch (e.code) {
                case 'ArrowLeft':
                    this.move(-1);
                    break;
                case 'ArrowRight':
                    this.move(1);
                    break;
                case 'ArrowDown':
                    this.drop();
                    break;
                case 'ArrowUp':
                    this.rotate();
                    break;
                case 'Space':
                    this.hardDrop();
                    break;
            }
            
            this.drawBoard();
        });
    }
}

// Initialize game when DOM is loaded
const tetris = new Tetris();
