const canvas = document.getElementById('simulationCanvas');
const ctx = canvas.getContext('2d');

const velocitySlider = document.getElementById('velocity');
const angleSlider = document.getElementById('angle');
const gravitySlider = document.getElementById('gravity');
const massSlider = document.getElementById('mass');

const velocityValue = document.getElementById('velocityValue');
const angleValue = document.getElementById('angleValue');
const gravityValue = document.getElementById('gravityValue');
const massValue = document.getElementById('massValue');

const maxRangeDisplay = document.getElementById('maxRange');
const maxHeightDisplay = document.getElementById('maxHeight');
const flightTimeDisplay = document.getElementById('flightTime');

let animationId, isSimulating = false;
let projectile = { x: 0, y: 0, vx: 0, vy: 0, t: 0, path: [] };

const baseScale = 10; // px/meter

// Theme toggle
const themeToggle = document.getElementById('themeToggle');
const sunIcon = document.getElementById('sunIcon');
const moonIcon = document.getElementById('moonIcon');

// Kamera untuk zoom & pan
let camera = { zoom: 1, offsetX: 0, offsetY: 0 };

// Setup canvas agar responsive
function setupCanvas() {
    const container = document.querySelector('.canvas-container');
    const width = container.clientWidth;
    const height = width * 0.5714; // Maintain 700x400 aspect ratio

    canvas.width = width;
    canvas.height = height;

    // Redraw supaya elemen langsung muncul dengan ukuran benar
    draw();
}

window.addEventListener('resize', setupCanvas);

// Theme preference
if (localStorage.getItem('color-theme') === 'dark' ||
    (!('color-theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
    document.documentElement.classList.add('dark');
    sunIcon.classList.add('hidden');
    moonIcon.classList.remove('hidden');
} else {
    document.documentElement.classList.remove('dark');
    sunIcon.classList.remove('hidden');
    moonIcon.classList.add('hidden');
}

themeToggle.addEventListener('click', () => {
    sunIcon.classList.toggle('hidden');
    moonIcon.classList.toggle('hidden');

    if (localStorage.getItem('color-theme')) {
        if (localStorage.getItem('color-theme') === 'light') {
            document.documentElement.classList.add('dark');
            localStorage.setItem('color-theme', 'dark');
        } else {
            document.documentElement.classList.remove('dark');
            localStorage.setItem('color-theme', 'light');
        }
    } else {
        if (document.documentElement.classList.contains('dark')) {
            document.documentElement.classList.remove('dark');
            localStorage.setItem('color-theme', 'light');
        } else {
            document.documentElement.classList.add('dark');
            localStorage.setItem('color-theme', 'dark');
        }
    }
});

// Update UI sliders
velocitySlider.oninput = () => { velocityValue.textContent = `${velocitySlider.value} m/s`; draw(); }
angleSlider.oninput = () => { angleValue.textContent = `${angleSlider.value}°`; draw(); }
gravitySlider.oninput = () => gravityValue.textContent = `${gravitySlider.value} m/s²`;
massSlider.oninput = () => massValue.textContent = `${massSlider.value} kg`;

function updateZoomInfo() {
    document.getElementById('zoomInfo').textContent = `Zoom: ${(camera.zoom * 100).toFixed(0)}%`;
}

// Zoom buttons
document.getElementById('zoomInBtn').onclick = () => { camera.zoom *= 1.1; updateZoomInfo(); draw(); }
document.getElementById('zoomOutBtn').onclick = () => { camera.zoom /= 1.1; if (camera.zoom < 0.1) camera.zoom = 0.1; updateZoomInfo(); draw(); }
document.getElementById('resetViewBtn').onclick = () => { camera.zoom = 1; camera.offsetX = 0; camera.offsetY = 0; updateZoomInfo(); draw(); }

// Panning
let isDragging = false, lastX, lastY;
canvas.onmousedown = e => { isDragging = true; lastX = e.clientX; lastY = e.clientY; }
canvas.onmousemove = e => {
    if (isDragging) {
        camera.offsetX += (e.clientX - lastX);
        camera.offsetY += (e.clientY - lastY);
        lastX = e.clientX; lastY = e.clientY;
        draw();
    }
}
canvas.onmouseup = () => isDragging = false;
canvas.onmouseleave = () => isDragging = false;

// Zoom with wheel
canvas.onwheel = e => {
    e.preventDefault();
    let factor = (e.deltaY < 0) ? 1.1 : 0.9;
    camera.zoom *= factor;
    if (camera.zoom < 0.1) camera.zoom = 0.1;
    updateZoomInfo();
    draw();
}

// Start simulation
document.getElementById('startBtn').onclick = () => {
    if (isSimulating) return;
    const v0 = parseFloat(velocitySlider.value);
    const angleRad = parseFloat(angleSlider.value) * Math.PI / 180;
    const g = parseFloat(gravitySlider.value);

    projectile.x = 0;
    projectile.y = 0;
    projectile.vx = v0 * Math.cos(angleRad);
    projectile.vy = v0 * Math.sin(angleRad);
    projectile.t = 0;
    projectile.path = [];
    isSimulating = true;

    const T = (2 * v0 * Math.sin(angleRad)) / g;
    const R = (v0 ** 2 * Math.sin(2 * angleRad)) / g;
    const H = (v0 ** 2 * Math.sin(angleRad) ** 2) / (2 * g);

    maxRangeDisplay.textContent = R.toFixed(2);
    maxHeightDisplay.textContent = H.toFixed(2);
    flightTimeDisplay.textContent = T.toFixed(2);

    animate();
}

// Reset
document.getElementById('resetBtn').onclick = () => {
    cancelAnimationFrame(animationId);
    isSimulating = false;
    projectile = { x: 0, y: 0, vx: 0, vy: 0, t: 0, path: [] };
    draw();
}

// Animate
function animate() {
    if (!isSimulating) return;
    const g = parseFloat(gravitySlider.value);
    const dt = 0.02;
    projectile.t += dt;
    projectile.x = projectile.vx * projectile.t;
    projectile.y = projectile.vy * projectile.t - 0.5 * g * projectile.t ** 2;

    if (projectile.y < 0) { isSimulating = false; draw(); return; }
    projectile.path.push({ x: projectile.x, y: projectile.y });
    draw();
    animationId = requestAnimationFrame(animate);
}

// World to screen
function toScreen(wx, wy) {
    const sx = wx * baseScale * camera.zoom + camera.offsetX + canvas.width / 2;
    const sy = canvas.height / 2 - wy * baseScale * camera.zoom + camera.offsetY;
    return { x: sx, y: sy };
}

// Draw initial velocity arrow
function drawInitialVelocityArrow() {
    const v0 = parseFloat(velocitySlider.value);
    const angleRad = parseFloat(angleSlider.value) * Math.PI / 180;

    const arrowLengthMeters = v0 * 0.5;
    const endX = arrowLengthMeters * Math.cos(angleRad);
    const endY = arrowLengthMeters * Math.sin(angleRad);

    const start = toScreen(0, 0);
    const end = toScreen(endX, endY);

    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(end.x, end.y);
    ctx.strokeStyle = "#ff6600";
    ctx.lineWidth = 3;
    ctx.stroke();

    const headLength = 10;
    const angle = Math.atan2(end.y - start.y, end.x - start.x);
    ctx.beginPath();
    ctx.moveTo(end.x, end.y);
    ctx.lineTo(end.x - headLength * Math.cos(angle - Math.PI / 6), end.y - headLength * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(end.x - headLength * Math.cos(angle + Math.PI / 6), end.y - headLength * Math.sin(angle + Math.PI / 6));
    ctx.lineTo(end.x, end.y);
    ctx.fillStyle = "#ff6600";
    ctx.fill();
}

// Draw scene
function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#2ecc71";
    let ground = toScreen(-canvas.width, 0);
    ctx.fillRect(0, ground.y, canvas.width, canvas.height - ground.y);

    if (projectile.path.length > 1) {
        ctx.beginPath();
        let p0 = toScreen(projectile.path[0].x, projectile.path[0].y);
        ctx.moveTo(p0.x, p0.y);
        for (let i = 1; i < projectile.path.length; i++) {
            let p = toScreen(projectile.path[i].x, projectile.path[i].y);
            ctx.lineTo(p.x, p.y);
        }
        ctx.strokeStyle = "rgba(52,152,219,0.7)";
        ctx.lineWidth = 2;
        ctx.stroke();
    }

    if (!isSimulating) {
        drawInitialVelocityArrow();
    }

    let p = toScreen(projectile.x, projectile.y);
    ctx.beginPath();
    ctx.arc(p.x, p.y, 8, 0, Math.PI * 2);
    ctx.fillStyle = "#e74c3c";
    ctx.fill();
    ctx.stroke();
}

// Inisialisasi pertama kali
window.addEventListener('load', () => {
    setupCanvas();
    updateZoomInfo();
    draw();
});
