const dom = {
    board: document.getElementById("board"),
    boardHeader: document.getElementById("boardHeader"),
    boardTable: document.getElementById("boardTable"),
    boardWinLine: document.getElementById("boardWinLine"),
    boardBlocker: document.getElementById("boardBlocker"),
    boardSnapshots: document.getElementById("boardSnapshots"),
    settingsFirstPlayer: document.getElementById("settingsFirstPlayer"),
    settingsSinglePlayer: document.getElementById("settingsSinglePlayer"),
    scoreText: document.getElementById("scoreText"),
};

let board;
let currentPlayer;
let winner;

let inGameOverCutscene = false;

let totalWins = {
    X: 0,
    O: 0,
    tie: 0
};

function main() {
    resetGame();
    displayBoard();
    addEventListeners();
}
window.addEventListener("load", main);

function addEventListeners() {
    Array.from(dom.boardTable.children).forEach((row, j) => 
        Array.from(row.children).forEach((cell, i) => {
            cell.addEventListener("click", () => handleBoardCellClicked(i, j));
        })
    );

    dom.settingsFirstPlayer.addEventListener("change", () => {
        if (inGameOverCutscene)
            return;

        resetGame();
        displayBoard();
    });

    dom.settingsSinglePlayer.addEventListener("change", () => {
        if (inGameOverCutscene)
            return;

        if (dom.settingsSinglePlayer.checked && currentPlayer == 'O')
            doComputerTurn();
    });
}

function resetGame() {
    board = [['', '', ''], ['', '', ''], ['', '', '']];
    currentPlayer = dom.settingsFirstPlayer.checked ? 'O' : 'X';
    winner = undefined;

    if (dom.settingsSinglePlayer.checked && currentPlayer == 'O')
        doComputerTurn();
}

function displayBoard() {
    if (winner === undefined)
        dom.boardHeader.innerText = `Current player: ${currentPlayer}`;
    else if (winner === true)
        dom.boardHeader.innerText = "Tie!";
    else
        dom.boardHeader.innerText = `Player ${winner} won!`;

    for (let x = 0; x < board.length; x++) {
        for (let y = 0; y < board[x].length; y++) {
            const cell = dom.boardTable.children[y].children[x];
            cell.textContent = board[x][y];
            cell.disabled = board[x][y] != '';
        }
    }

    dom.boardWinLine.style.display =
        winner === undefined || winner === true ? "none" : "";
}

function displayScoreText() {
    dom.scoreText.innerText = `${totalWins.X} : ${totalWins.tie} : ${totalWins.O}`;
}

function handleBoardCellClicked(x, y) {
    board[x][y] = currentPlayer;
    currentPlayer = currentPlayer == 'X' ? 'O' : 'X';

    if (!checkGameOver() && dom.settingsSinglePlayer.checked && currentPlayer == 'O')
        doComputerTurn();

    displayBoard();
}

function doComputerTurn() {
    let possibleMoves = [];
    for (let x = 0; x < board.length; x++)
        for (let y = 0; y < board[x].length; y++)
            if(board[x][y] == '')
                possibleMoves.push({x: x, y: y});

    if (possibleMoves.length == 0)
        return;

    const move = possibleMoves[Math.floor(Math.random() * possibleMoves.length)];
    handleBoardCellClicked(move.x, move.y);
}

function checkGameOver() {
    const checkWinLine = (startX, startY, dx, dy) => {
        let target = board[startX][startY];
        if (target == '')
            return false;
        
        let x = startX + dx, y = startY + dy;
        while (
            x >= 0 && x < board.length &&
            y >= 0 && y < board[0].length &&
            board[x][y] == target
        ) {
            x += dx;
            y += dy;
        }

        if (x == board.length || y == board[0].length) {
            handleWin(target, startX, startY, x - dx, y - dy);
            return true;
        }
        return false;
    };

    for (let x = 0; x < board.length; x++)
        if (checkWinLine(x, 0, 0, 1))
            return true;

    for (let y = 0; y < board[0].length; y++)
        if (checkWinLine(0, y, 1, 0))
            return true;

    if (checkWinLine(0, 0, 1, 1))
        return true;
    if (checkWinLine(board.length - 1, 0, -1, 1))
        return true;

    if (board.every(col => col.every(cell => cell != ''))) {
        handleTie();
        return true;
    }

    return false;
}

function handleWin(player, x1, y1, x2, y2) {
    winner = player;
    totalWins[player]++;

    dom.boardWinLine.style.left = `calc(${x1} * (100% / 3) + (100% / 6))`;
    dom.boardWinLine.style.top = `calc(${y1} * (100% / 3) + (100% / 6))`;
    dom.boardWinLine.style.rotate = `${Math.atan2(y2 - y1, x2 - x1)}rad`;
    dom.boardWinLine.style.width = `calc(${Math.sqrt((x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1))} / 2 * (2 / 3) * 100%)`;

    doGameOver();
}

function handleTie() {
    winner = true;
    totalWins.tie++;

    doGameOver();
}

async function doGameOver() {
    inGameOverCutscene = true;
    dom.boardBlocker.style.display = "block";
    displayScoreText();
    await new Promise(resolve => setTimeout(resolve, 2000));
    createBoardSnapshot();
    resetGame();
    displayBoard();
    dom.boardBlocker.style.display = "none";
    inGameOverCutscene = false;
}

async function createBoardSnapshot() {
    const snapshot = dom.board.cloneNode(true);
    dom.boardSnapshots.appendChild(snapshot);

    snapshot.style.position = "absolute";
    const boardBlocker = snapshot.querySelector(":scope #boardBlocker");
    boardBlocker.style.backgroundColor = "#00000040";

    let x = dom.board.getBoundingClientRect().x / window.innerWidth * 100;
    let y = dom.board.getBoundingClientRect().y / window.innerHeight * 100;
    let r = 0;
    const throwDirection = toRadians(
        winner == 'X' ? lerp(180 - 10, 270 - 40, Math.random()) :
        winner == 'O' ? lerp(360 + 10, 270 + 40, Math.random()) :
                        lerp(270 - 20, 270 + 20, Math.random()));
    const throwSpeed = 90 * Math.random() + 100;
    let dx = throwSpeed * Math.cos(throwDirection);
    let dy = -throwSpeed * Math.sin(throwDirection) * 1.5;
    let dr = 30 * (Math.random() * 2 - 1);
    let drag = 4;

    snapshot.style.left = `${x}%`;
    snapshot.style.top = `${y}%`;
    snapshot.style.rotate = `${r}rad`;

    const fps = 60;
    let lastTime = Date.now() / 1000;
    while (Math.abs(dx) + Math.abs(dy) + Math.abs(dr) > 0.5) {
        await new Promise(resolve => setTimeout(resolve, 1000 / fps));
        const currentTime = Date.now() / 1000;
        const deltaTime = currentTime - lastTime;
        lastTime = currentTime;

        dx *= 1 - (drag * deltaTime);
        dy *= 1 - (drag * deltaTime);
        dr *= 1 - (drag * deltaTime);
        x += dx * deltaTime;
        y += dy * deltaTime;
        r += dr * deltaTime;

        snapshot.style.left = `${x}%`;
        snapshot.style.top = `${y}%`;
        snapshot.style.rotate = `${r}rad`;
    }
}