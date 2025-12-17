const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(__dirname));

const players = {};
const bullets = [];
const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 600;

io.on('connection', (socket) => {
    console.log(`Player connected: ${socket.id}`);

    // Initialize player state
    players[socket.id] = {
        x: Math.random() * CANVAS_WIDTH,
        y: Math.random() * CANVAS_HEIGHT,
        color: 'red', 
        hp: 100,
        ammo: 10,
        isReloading: false,
        isDead: false
    };

    socket.on('move', (data) => {
        const player = players[socket.id];
        if (!player || player.isDead) return;
        
        const speed = 4;
        if (data.up) player.y -= speed;
        if (data.down) player.y += speed;
        if (data.left) player.x -= speed;
        if (data.right) player.x += speed;
    });

    socket.on('shoot', (target) => {
        const player = players[socket.id];
        if (!player || player.isDead || player.isReloading || player.ammo <= 0) return;

        player.ammo--;
        const angle = Math.atan2(target.y - player.y, target.x - player.x);
        bullets.push({
            id: socket.id,
            x: player.x,
            y: player.y,
            vx: Math.cos(angle) * 10,
            vy: Math.sin(angle) * 10
        });
    });

    socket.on('reload', () => {
        const player = players[socket.id];
        if (!player || player.isReloading || player.ammo === 10) return;
        
        player.isReloading = true;
        setTimeout(() => {
            player.ammo = 10;
            player.isReloading = false;
        }, 2000);
    });

    socket.on('disconnect', () => {
        delete players[socket.id];
    });
});

// Game Logic Loop (60fps)
setInterval(() => {
    // Update bullets
    for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i];
        b.x += b.vx;
        b.y += b.vy;

        // Hit detection
        for (let id in players) {
            const p = players[id];
            if (id !== b.id && !p.isDead) {
                const dist = Math.hypot(p.x - b.x, p.y - b.y);
                if (dist < 20) { // Player radius is roughly 15-20
                    p.hp -= 20;
                    bullets.splice(i, 1);
                    if (p.hp <= 0) handleDeath(id);
                    break;
                }
            }
        }

        // Remove out-of-bounds bullets
        if (b.x < 0 || b.x > CANVAS_WIDTH || b.y < 0 || b.y > CANVAS_HEIGHT) {
            bullets.splice(i, 1);
        }
    }
    io.emit('gameState', { players, bullets });
}, 1000 / 60);

function handleDeath(id) {
    const p = players[id];
    p.isDead = true;
    p.hp = 0;
    setTimeout(() => {
        p.x = Math.random() * CANVAS_WIDTH;
        p.y = Math.random() * CANVAS_HEIGHT;
        p.hp = 100;
        p.ammo = 10;
        p.isDead = false;
    }, 3000);
}

server.listen(3000, () => console.log('Server running on http://localhost:3000'));