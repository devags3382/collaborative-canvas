const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// The "Source of Truth"
let drawingHistory = []; 

io.on('connection', (socket) => {
    console.log(`User connected: ${socket.id}`);

    // 1. Send existing drawing to new user
    socket.emit('init_history', drawingHistory);

    // 2. Handle incoming drawing chunks (Live preview)
    socket.on('draw_step', (data) => {
        socket.broadcast.emit('remote_draw_step', { ...data, userId: socket.id });
    });

    // 3. Handle finished strokes (Global History)
    socket.on('draw_end', (action) => {
        drawingHistory.push({ ...action, userId: socket.id });
        io.emit('update_history', drawingHistory);
    });

    // 4. Global Undo
    socket.on('undo', () => {
        if (drawingHistory.length > 0) {
            drawingHistory.pop();
            io.emit('update_history', drawingHistory);
        }
    });

    socket.on('disconnect', () => {
        io.emit('user_disconnected', socket.id);
    });
});

server.listen(3000, () => console.log('Server running on port 3000'));