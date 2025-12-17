const socket = io();
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const keys = { up: false, down: false, left: false, right: false };
let gameState = { players: {}, bullets: [] };

// Input listeners
window.addEventListener('keydown', e => {
    if (e.key.toLowerCase() === 'w') keys.up = true;
    if (e.key.toLowerCase() === 's') keys.down = true;
    if (e.key.toLowerCase() === 'a') keys.left = true;
    if (e.key.toLowerCase() === 'd') keys.right = true;
    if (e.key.toLowerCase() === 'r') socket.emit('reload');
});

window.addEventListener('keyup', e => {
    if (e.key.toLowerCase() === 'w') keys.up = false;
    if (e.key.toLowerCase() === 's') keys.down = false;
    if (e.key.toLowerCase() === 'a') keys.left = false;
    if (e.key.toLowerCase() === 'd') keys.right = false;
});

canvas.addEventListener('mousedown', e => {
    const rect = canvas.getBoundingClientRect();
    socket.emit('shoot', { x: e.clientX - rect.left, y: e.clientY - rect.top });
});

socket.on('gameState', (serverState) => {
    gameState = serverState;
});

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Update server with our movement
    socket.emit('move', keys);

    // Draw Bullets
    gameState.bullets.forEach(b => {
        ctx.fillStyle = 'black';
        ctx.beginPath();
        ctx.arc(b.x, b.y, 4, 0, Math.PI * 2);
        ctx.fill();
    });

    // Draw Players
    for (let id in gameState.players) {
        const p = gameState.players[id];
        if (p.isDead) continue;

        // Color logic: blue for local, red for others
        ctx.fillStyle = (id === socket.id) ? 'blue' : 'red';
        
        ctx.beginPath();
        ctx.arc(p.x, p.y, 15, 0, Math.PI * 2);
        ctx.fill();

        // Update UI for local player
        if (id === socket.id) {
            document.getElementById('hp-inner').style.width = p.hp + '%';
            document.getElementById('ammo-count').innerText = p.ammo;
            document.getElementById('status').innerText = p.isReloading ? "RELOADING..." : "";
            if(p.hp <= 0) document.getElementById('status').innerText = "RESPAWNING...";
        }
    }

    requestAnimationFrame(draw);
}

draw();