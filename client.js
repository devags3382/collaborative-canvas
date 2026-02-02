const socket = io();
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');

let isDrawing = false;
let currentAction = null;
let history = [];

// Configuration
const config = {
    color: '#000000',
    width: 5
};

// --- RENDER ENGINE ---
function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Draw Global History
    history.forEach(action => drawPath(action));
    
    // Draw Current local stroke
    if (currentAction) drawPath(currentAction);
}

function drawPath(action) {
    if (action.points.length < 2) return;
    
    ctx.beginPath();
    ctx.strokeStyle = action.color;
    ctx.lineWidth = action.width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.moveTo(action.points[0].x, action.points[0].y);
    
    // Use quadratic curves for smoothness
    for (let i = 1; i < action.points.length - 1; i++) {
        const xc = (action.points[i].x + action.points[i + 1].x) / 2;
        const yc = (action.points[i].y + action.points[i + 1].y) / 2;
        ctx.quadraticCurveTo(action.points[i].x, action.points[i].y, xc, yc);
    }
    ctx.stroke();
}

// --- INPUT HANDLING ---
canvas.addEventListener('mousedown', (e) => {
    isDrawing = true;
    currentAction = {
        points: [{ x: e.offsetX, y: e.offsetY }],
        color: config.color,
        width: config.width
    };
});

window.addEventListener('mousemove', (e) => {
    if (!isDrawing) {
        // Broadcast cursor position for User Indicators
        socket.emit('cursor_move', { x: e.clientX, y: e.clientY });
        return;
    }

    const point = { x: e.offsetX, y: e.offsetY };
    currentAction.points.push(point);
    
    // Emit step for real-time visibility before completion
    socket.emit('draw_step', { point, color: config.color, width: config.width });
    render();
});

window.addEventListener('mouseup', () => {
    if (!isDrawing) return;
    isDrawing = false;
    socket.emit('draw_end', currentAction);
    currentAction = null;
});

// --- SOCKET EVENTS ---
socket.on('update_history', (serverHistory) => {
    history = serverHistory;
    render();
});

socket.on('init_history', (serverHistory) => {
    history = serverHistory;
    render();
});

// Global Undo Trigger
document.getElementById('undoBtn').onclick = () => socket.emit('undo');