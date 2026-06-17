/**
 * ROV SIMULATOR ENGINE - JOYSTICK ANALÓGICO E TELEMETRIA DE ALTA VISIBILIDADE
 */

const canvas = document.getElementById('viewport');
const ctx = canvas.getContext('2d');
const sonarCanvas = document.getElementById('sonar-canvas');
const sCtx = sonarCanvas.getContext('2d');

function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

const FOCAL_LENGTH = 450; 

const rov = {
    x: 0,
    y: 3500, 
    z: 0,
    angle: 0, 
    speed: 0,
    rotSpeed: 0,
    battery: 100,
    bobbing: 0,
    shake: 0
};

const keys = { w: false, s: false, a: false, d: false, e: false };

const OBJ_TYPES = {
    BLACK_BOX: { id: 'BLACK_BOX', name: 'Caixa Preta', color: '#ff6a00', size: 15, isMission: true },
    ANOMALY: { id: 'ANOMALY', name: 'Cápsula de Pesquisa', color: '#00f3ff', size: 20, isMission: true },
    WRECKAGE: { id: 'WRECKAGE', name: 'Destroços do Casco', color: '#5a6b7c', size: 40, isMission: false },
    JELLYFISH: { id: 'JELLYFISH', name: 'Lulinha Bioluminescente', color: '#00f3ff', size: 12, isMission: false },
    SHARK: { id: 'SHARK', name: 'Tubarão Abissal', color: '#4d5660', size: 55, isMission: false },
    SQUID: { id: 'SQUID', name: 'Lula Gigante', color: '#ff0055', size: 45, isMission: false },
    RUINS: { id: 'RUINS', name: 'Ruínas Antigas', color: '#2c3539', size: 70, isMission: false }
};

const worldObjects = [];
const particles = [];
const seabedNodes = []; 
let currentMission = null;

function initWorld() {
    for(let i = 0; i < 130; i++) {
        let typeKeys = Object.keys(OBJ_TYPES);
        let typeKey = typeKeys[Math.floor(Math.random() * typeKeys.length)];
        worldObjects.push({
            id: i,
            type: OBJ_TYPES[typeKey],
            x: (Math.random() - 0.5) * 4500,
            y: 3530 + (Math.random() * 40), 
            z: (Math.random() - 0.5) * 4500,
            seed: Math.random() * 100
        });
    }

    for(let i = 0; i < 300; i++) {
        seabedNodes.push({
            worldX: (Math.random() - 0.5) * 1600,
            worldZ: (Math.random() - 0.5) * 1600,
            y: 3580 + (Math.random() * 10), 
            size: Math.random() * 8 + 2
        });
    }

    for(let i = 0; i < 200; i++) {
        particles.push({
            worldX: (Math.random() - 0.5) * 800,
            worldY: 3450 + Math.random() * 150,
            worldZ: (Math.random() - 0.5) * 800,
            size: Math.random() * 3 + 1
        });
    }
    startNewMission();
}

function showBigAlert(message) {
    let alertEl = document.getElementById('big-alert-overlay');
    if (!alertEl) {
        alertEl = document.createElement('div');
        alertEl.id = 'big-alert-overlay';
        alertEl.style.position = 'absolute';
        alertEl.style.top = '35%';
        alertEl.style.left = '50%';
        alertEl.style.transform = 'translate(-50%, -50%)';
        alertEl.style.color = '#00f3ff';
        alertEl.style.fontSize = '24px';
        alertEl.style.fontFamily = 'monospace';
        alertEl.style.fontWeight = 'bold';
        alertEl.style.textShadow = '0 0 15px rgba(0,243,255,0.9)';
        alertEl.style.backgroundColor = 'rgba(2, 8, 19, 0.95)';
        alertEl.style.padding = '15px 35px';
        alertEl.style.border = '2px solid #00f3ff';
        alertEl.style.borderRadius = '4px';
        alertEl.style.zIndex = '9999';
        alertEl.style.textAlign = 'center';
        document.body.appendChild(alertEl);
    }
    alertEl.innerText = message;
    alertEl.style.display = 'block';
    alertEl.style.opacity = '1';
    
    alertEl.style.transition = 'none';
    setTimeout(() => {
        alertEl.style.transition = 'opacity 0.5s ease';
        alertEl.style.opacity = '0';
    }, 1300);
    setTimeout(() => { alertEl.style.display = 'none'; }, 1900);
}

function startNewMission() {
    const targets = worldObjects.filter(o => o.type.isMission);
    if(targets.length === 0) {
        document.getElementById('mission-desc').innerText = `TODOS OS ARTEFATOS COLETADOS`;
        return;
    }
    currentMission = targets[Math.floor(Math.random() * targets.length)];
    document.getElementById('mission-desc').innerText = `ALVO: ${currentMission.type.name.toUpperCase()}`;
}

// --- CONTROLES DE TECLADO DESKTOP ---
window.addEventListener('keydown', (e) => { if(e.key.toLowerCase() in keys) keys[e.key.toLowerCase()] = true; });
window.addEventListener('keyup',   (e) => { if(e.key.toLowerCase() in keys) keys[e.key.toLowerCase()] = false; });

// --- CÓDIGO DO VIRTUAL JOYSTICK (MOBILE DISPATCHER) ---
const joyBase = document.getElementById('joystick-base');
const joyHandle = document.getElementById('joystick-handle');

if(joyBase && joyHandle) {
    const radius = 45; // Metade do tamanho da base (90px)

    const handleJoystickMove = (e) => {
        e.preventDefault();
        const touch = e.touches[0];
        const rect = joyBase.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;

        let dx = touch.clientX - centerX;
        let dy = touch.clientY - centerY;
        let distance = Math.sqrt(dx * dx + dy * dy);

        if (distance > radius) {
            dx = (dx / distance) * radius;
            dy = (dy / distance) * radius;
        }

        joyHandle.style.transform = `translate(${dx}px, ${dy}px)`;

        // Converte as coordenadas do arrasto para as variáveis booleanas do motor de física
        keys.d = dx > 15;
        keys.a = dx < -15;
        keys.w = dy < -15;
        keys.s = dy > 15;
    };

    const handleJoystickEnd = (e) => {
        e.preventDefault();
        joyHandle.style.transform = 'translate(0px, 0px)';
        keys.w = keys.s = keys.a = keys.d = false; // Zera forças
    };

    joyBase.addEventListener('touchstart', (e) => { handleJoystickMove(e); }, { passive: false });
    joyBase.addEventListener('touchmove', (e) => { handleJoystickMove(e); }, { passive: false });
    joyBase.addEventListener('touchend', handleJoystickEnd, { passive: false });
}

// Botão de Interação Coleta Mobile
const btnInteract = document.getElementById('btn-interact');
if(btnInteract) {
    btnInteract.addEventListener('touchstart', (e) => { e.preventDefault(); keys.e = true; });
    btnInteract.addEventListener('touchend', (e) => { e.preventDefault(); keys.e = false; });
}

function updatePhysics() {
    if (keys.a) rov.rotSpeed -= 0.0025;
    if (keys.d) rov.rotSpeed += 0.0025;
    if (keys.w) rov.speed += 0.25;
    if (keys.s) rov.speed -= 0.15;

    rov.speed *= 0.88;
    rov.rotSpeed *= 0.82;
    rov.angle += rov.rotSpeed;

    rov.x += Math.sin(rov.angle) * rov.speed;
    rov.z += Math.cos(rov.angle) * rov.speed;

    rov.bobbing += 0.03;
    let cameraYOffset = Math.sin(rov.bobbing) * 1.5;

    if(Math.abs(rov.speed) > 0.1) rov.battery -= 0.002;
    
    // Atualização Segura da HUD Dupla (Desktop e Mobile)
    const displayDepth = `${Math.floor(rov.y + cameraYOffset)} m`;
    const displaySpeed = `${(Math.abs(rov.speed) * 3).toFixed(1)} kn`;
    const displayBattery = `${Math.max(0, Math.floor(rov.battery))}%`;

    if(document.getElementById('hud-depth')) document.getElementById('hud-depth').innerText = displayDepth;
    if(document.getElementById('hud-speed')) document.getElementById('hud-speed').innerText = displaySpeed;
    if(document.getElementById('hud-battery')) document.getElementById('hud-battery').innerText = displayBattery;
    
    // Injeção nos nós mobile comprimidos do topo
    if(document.getElementById('hud-depth-mob')) document.getElementById('hud-depth-mob').innerText = displayDepth;
    if(document.getElementById('hud-speed-mob')) document.getElementById('hud-speed-mob').innerText = displaySpeed;
    if(document.getElementById('hud-battery-mob')) document.getElementById('hud-battery-mob').innerText = displayBattery;

    if(document.getElementById('hud-coords')) document.getElementById('hud-coords').innerText = `X: ${rov.x.toFixed(0)} | Z: ${rov.z.toFixed(0)}`;
    if(document.getElementById('bar-speed')) document.getElementById('bar-speed').style.height = `${Math.min(100, (Math.abs(rov.speed) / 2) * 100)}%`;

    if (currentMission) {
        let dx = currentMission.x - rov.x;
        let dz = currentMission.z - rov.z;
        let dist = Math.sqrt(dx*dx + dz*dz);
        document.getElementById('mission-progress').innerText = `DISTÂNCIA: ${dist.toFixed(0)}m`;
        document.getElementById('mission-progress').className = "sub-label " + (dist < 80 ? "text-cyan critical-pulse" : "");
    }
}

function transform3D(worldX, worldY, worldZ) {
    let dx = worldX - rov.x; let dy = worldY - rov.y; let dz = worldZ - rov.z;
    let rx = dx * Math.cos(rov.angle) - dz * Math.sin(rov.angle);
    let rz = dx * Math.sin(rov.angle) + dz * Math.cos(rov.angle);
    return { rx, ry: dy, rz };
}

let activePrompt = false;
let targetedObject = null;

function checkInteractions() {
    activePrompt = false; targetedObject = null;

    for (let obj of worldObjects) {
        if (!obj.type.isMission) continue;
        let local = transform3D(obj.x, obj.y, obj.z);
        let dist = Math.sqrt(local.rx*local.rx + local.rz*local.rz);

        if (dist < 40 && local.rz > 0 && Math.abs(local.rx) < 20) {
            activePrompt = true; targetedObject = obj;
            break;
        }
    }

    const promptEl = document.getElementById('prompt');
    if(promptEl) promptEl.style.display = activePrompt ? 'block' : 'none';
    if (activePrompt && keys.e) triggerInteraction();
}

function triggerInteraction() {
    if (targetedObject) {
        rov.shake = 20; 
        showBigAlert(`${targetedObject.type.name.toUpperCase()} COLETADA!`);

        const index = worldObjects.indexOf(targetedObject);
        if (index > -1) worldObjects.splice(index, 1);

        if (currentMission && targetedObject.id === currentMission.id) {
            currentMission = null;
            setTimeout(startNewMission, 2000);
        }

        activePrompt = false; targetedObject = null; keys.e = false;
    }
}

function renderScene() {
    ctx.fillStyle = "#01040a"; ctx.fillRect(0, 0, canvas.width, canvas.height);
    let cx = canvas.width / 2; let cy = canvas.height / 2;
    let shakeY = (Math.random() - 0.5) * rov.shake; if (rov.shake > 0) rov.shake *= 0.8; 

    // CHÃO
    ctx.fillStyle = "rgba(0, 100, 80, 0.6)";
    for (let node of seabedNodes) {
        let dx = node.worldX - rov.x; let dz = node.worldZ - rov.z;
        if (dx > 800) node.worldX -= 1600; else if (dx < -800) node.worldX += 1600;
        if (dz > 800) node.worldZ -= 1600; else if (dz < -800) node.worldZ += 1600;

        let local = transform3D(node.worldX, node.y, node.worldZ);
        if (local.rz > 5) {
            let scale = FOCAL_LENGTH / local.rz;
            let x2d = cx + (local.rx * scale); let y2d = cy + (local.ry * scale) + shakeY;
            let alpha = 1 - (local.rz / 600); 
            if (alpha > 0 && y2d > 0 && y2d < canvas.height && x2d > 0 && x2d < canvas.width) {
                ctx.globalAlpha = alpha; ctx.fillRect(x2d, y2d, node.size * scale, (node.size * scale) * 0.3);
            }
        }
    }

    // ARTEFATOS E ECOSSISTEMA REUNIDOS
    const renderQueue = [];
    for (let obj of worldObjects) {
        let local = transform3D(obj.x, obj.y, obj.z);
        if (local.rz > 5) renderQueue.push({ obj, local }); 
    }
    renderQueue.sort((a, b) => b.local.rz - a.local.rz); 

    let time = Date.now() / 1000;

    for (let item of renderQueue) {
        let scale = FOCAL_LENGTH / item.local.rz;
        let x2d = cx + (item.local.rx * scale);
        let y2d = cy + (item.local.ry * scale) + shakeY;
        let visibility = 1 - (item.local.rz / 1200);

        if (visibility > 0 && x2d > -200 && x2d < canvas.width + 200) {
            ctx.save(); ctx.translate(x2d, y2d); ctx.scale(scale, scale); ctx.globalAlpha = visibility;
            let type = item.obj.type.id;

            if (type === 'BLACK_BOX') {
                ctx.fillStyle = "#3a1500"; ctx.strokeStyle = "#ff6a00";
                ctx.fillRect(-12, -8, 24, 16); ctx.strokeRect(-12, -8, 24, 16);
                if (Math.sin(time * 10) > 0) { ctx.fillStyle = "#ff0000"; ctx.beginPath(); ctx.arc(6, -4, 2.5, 0, Math.PI*2); ctx.fill(); }
            } else if (type === 'ANOMALY') {
                ctx.fillStyle = "rgba(0, 243, 255, 0.3)"; ctx.strokeStyle = "#00f3ff";
                ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(12, 0); ctx.lineTo(0, 18); ctx.lineTo(-12, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
                ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI*2); ctx.fill();
            } else if (type === 'WRECKAGE') {
                ctx.fillStyle = "#15181c"; ctx.strokeStyle = "#5a6b7c";
                ctx.beginPath(); ctx.moveTo(-30, 20); ctx.lineTo(-15, -25); ctx.lineTo(10, -10); ctx.lineTo(25, 20); ctx.closePath(); ctx.fill(); ctx.stroke();
            } else if (type === 'JELLYFISH') {
                let wave = Math.sin(time * 4 + item.obj.seed);
                ctx.fillStyle = "rgba(0, 243, 255, 0.25)"; ctx.strokeStyle = "#00f3ff";
                ctx.beginPath(); ctx.arc(0, -5, 9, Math.PI, 0); ctx.fill(); ctx.stroke();
                ctx.beginPath(); for(let i = -5; i <= 5; i += 5) { ctx.moveTo(i, -5); ctx.lineTo(i + wave * 3, 12); } ctx.stroke();
            } else if (type === 'SHARK') {
                let swim = Math.sin(time * 5 + item.obj.seed) * 5;
                ctx.fillStyle = "#252d35"; ctx.strokeStyle = "#4d5660";
                ctx.beginPath(); ctx.ellipse(0, 0, 35, 12, 0, 0, Math.PI*2); ctx.fill(); ctx.stroke();
                ctx.beginPath(); ctx.moveTo(-5, -11); ctx.lineTo(-18, -25); ctx.lineTo(-15, -10); ctx.closePath(); ctx.fill(); ctx.stroke();
                ctx.beginPath(); ctx.moveTo(-32, 0); ctx.lineTo(-48 + swim, -15); ctx.lineTo(-44 + swim, 0); ctx.lineTo(-48 + swim, 15); ctx.closePath(); ctx.fill(); ctx.stroke();
            } else if (type === 'SQUID') {
                let wave = Math.sin(time * 3 + item.obj.seed);
                ctx.fillStyle = "rgba(255, 0, 85, 0.4)"; ctx.strokeStyle = "#ff0055";
                ctx.beginPath(); ctx.moveTo(-10, 20); ctx.lineTo(0, -20); ctx.lineTo(10, 20); ctx.closePath(); ctx.fill(); ctx.stroke();
                ctx.beginPath(); for(let i = -6; i <= 6; i += 3) { ctx.moveTo(i, 20); ctx.lineTo(i + wave * 6, 45); } ctx.stroke();
            } else if (type === 'RUINS') {
                ctx.fillStyle = "#181f22"; ctx.strokeStyle = "#38444a";
                ctx.fillRect(-25, -50, 50, 100); ctx.strokeRect(-25, -50, 50, 100);
                ctx.fillRect(-30, -55, 60, 10); ctx.strokeRect(-30, -55, 60, 10);
            }

            if (item.local.rz < 250) {
                ctx.fillStyle = "rgba(0, 243, 255, 0.8)"; ctx.font = "8px monospace"; ctx.textAlign = "center";
                ctx.fillText(`[ ${item.local.rz.toFixed(0)}m ]`, 0, - (item.obj.type.size + 15));
            }
            ctx.restore();
        }
    }

    // PARTÍCULAS
    ctx.fillStyle = "rgba(100, 243, 255, 0.4)";
    for (let p of particles) {
        let dx = p.worldX - rov.x; let dz = p.worldZ - rov.z; let dy = p.worldY - rov.y;
        if (dx > 400) p.worldX -= 800; else if (dx < -400) p.worldX += 800;
        if (dz > 400) p.worldZ -= 800; else if (dz < -400) p.worldZ += 800;
        if (dy > 150) p.worldY -= 300; else if (dy < -150) p.worldY += 300;
        p.worldY -= 0.2; 

        let local = transform3D(p.worldX, p.worldY, p.worldZ);
        if (local.rz > 2) {
            let scale = FOCAL_LENGTH / local.rz;
            let px = cx + (local.rx * scale); let py = cy + (local.ry * scale) + shakeY;
            if (px > 0 && px < canvas.width && py > 0 && py < canvas.height) {
                ctx.globalAlpha = 1 - (local.rz / 400); ctx.fillRect(px, py, p.size * scale, p.size * scale);
            }
        }
    }
}

// --- SONAR COMPACTÁVEL ---
let radarPulse = 0;
function drawSonar() {
    sCtx.clearRect(0, 0, sonarCanvas.width, sonarCanvas.height);
    let cx = sonarCanvas.width / 2, cy = sonarCanvas.height / 2, radius = cx - 4;
    radarPulse += 1.2; if (radarPulse > radius) radarPulse = 0;

    sCtx.strokeStyle = "rgba(0, 255, 102, 0.15)";
    sCtx.beginPath(); sCtx.arc(cx, cy, radius * 0.5, 0, Math.PI*2); sCtx.stroke();
    sCtx.beginPath(); sCtx.arc(cx, cy, radius, 0, Math.PI*2); sCtx.stroke();
    sCtx.strokeStyle = `rgba(0, 255, 102, ${1 - (radarPulse/radius)})`;
    sCtx.beginPath(); sCtx.arc(cx, cy, radarPulse, 0, Math.PI*2); sCtx.stroke();

    let maxRadarDist = 800;
    for (let obj of worldObjects) {
        if (!obj.type.isMission) continue;
        let local = transform3D(obj.x, obj.y, obj.z);
        let dist = Math.sqrt(local.rx*local.rx + local.rz*local.rz);
        if (dist < maxRadarDist) {
            let rX = cx + (local.rx / maxRadarDist) * radius;
            let rY = cy - (local.rz / maxRadarDist) * radius; 
            sCtx.fillStyle = obj === currentMission ? "#ff6a00" : "#00ff66";
            sCtx.beginPath(); sCtx.arc(rX, rY, 2, 0, Math.PI*2); sCtx.fill();
        }
    }
    sCtx.fillStyle = "#00f3ff"; sCtx.beginPath(); sCtx.moveTo(cx, cy-4); sCtx.lineTo(cx-3, cy+3); sCtx.lineTo(cx+3, cy+3); sCtx.fill();
}

function mainLoop() {
    updatePhysics();
    checkInteractions();
    renderScene();
    drawSonar();
    requestAnimationFrame(mainLoop);
}

initWorld();
mainLoop();