// ==========================================================================
// NEON WALL — Arrow Defense
// A canvas arcade game: aim glowing arrows from a wall on the left and
// stop geometric neon enemies before they tear the wall down.
// ==========================================================================

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

const els = {
    wallFill: document.getElementById('wall-fill'),
    wallText: document.getElementById('wall-text'),
    waveText: document.getElementById('wave-text'),
    enemiesText: document.getElementById('enemies-text'),
    scoreText: document.getElementById('score-text'),
    killsText: document.getElementById('kills-text'),
    hint: document.getElementById('hint'),
    menu: document.getElementById('menu-overlay'),
    menuCores: document.getElementById('menu-cores'),
    shop: document.getElementById('shop-overlay'),
    shopCores: document.getElementById('shop-cores'),
    shopGrid: document.getElementById('shop-grid'),
    upgrade: document.getElementById('upgrade-overlay'),
    upgradeTitle: document.getElementById('upgrade-title'),
    upgradeHint: document.getElementById('upgrade-hint'),
    upgradeCores: document.getElementById('upgrade-cores'),
    upgradeCards: document.getElementById('upgrade-cards'),
    pause: document.getElementById('pause-overlay'),
    gameover: document.getElementById('gameover-overlay'),
    finalWave: document.getElementById('final-wave'),
    finalScore: document.getElementById('final-score'),
    finalKills: document.getElementById('final-kills'),
    finalCores: document.getElementById('final-cores'),
    versionTag: document.getElementById('version-tag'),
    btnBattlefield: document.getElementById('btn-battlefield'),
    btnUpgrades: document.getElementById('btn-upgrades'),
    btnShopBack: document.getElementById('btn-shop-back'),
    btnRestart: document.getElementById('btn-restart'),
    btnPause: document.getElementById('btn-pause'),
    btnResume: document.getElementById('btn-resume'),
    btnPauseMenu: document.getElementById('btn-pause-menu'),
    btnWaveMenu: document.getElementById('btn-wave-menu'),
    btnWaveContinue: document.getElementById('btn-wave-continue')
};

// ---------- Tunable constants ----------
const START_WALL_HP = 1000;
const BASE_FIRE_INTERVAL = 0.22;   // seconds between volleys
const BASE_ARROW_SPEED = 1150;     // px / second
const BASE_DAMAGE = 20;
const ARROW_LIFETIME = 2.6;
const MAX_MULTISHOT = 5;
// Enemies stop this far in front of the wall face to attack it. The gap keeps
// them in front of the archer so they remain hittable.
const ATTACK_GAP = 26;

const ENEMY_TYPES = {
    grunt:  { shape: 3, color: '#ff2d95', hp: 42,  speed: 100, radius: 16, damage: 8,  attackInterval: 1.0, points: 10,  spread: 0.08 },
    runner: { shape: 4, color: '#ffe14d', hp: 24,  speed: 185, radius: 12, damage: 5,  attackInterval: 0.8, points: 15,  spread: 0.18 },
    tank:   { shape: 6, color: '#a06bff', hp: 135, speed: 58,  radius: 24, damage: 18, attackInterval: 1.3, points: 35,  spread: 0.22 },
    boss:   { shape: 5, color: '#ff8b3d', hp: 760, speed: 36,  radius: 42, damage: 55, attackInterval: 1.7, points: 220, spread: 0.10 }
};

// ---------- Runtime dimensions ----------
let W = 0;
let H = 0;
let DPR = 1;
let wallW = 72;
const origin = { x: 84, y: 0 };

// ---------- Game state ----------
const STATE = { MENU: 'menu', PLAYING: 'playing', UPGRADE: 'upgrade', PAUSED: 'paused', GAMEOVER: 'gameover', SHOP: 'shop' };
let state = STATE.MENU;

let wall = { max: START_WALL_HP, health: START_WALL_HP };
let wave = 0;
let score = 0;
let kills = 0;

let enemies = [];
let arrows = [];
let particles = [];

let spawnQueue = [];
let spawnIndex = 0;
let waveTimer = 0;
let waveClearTimer = 0;

let shake = 0;
let flash = 0;
let bannerTimer = 0;
let bannerText = '';
let hudClock = 0;

const player = {
    damage: BASE_DAMAGE,
    fireInterval: BASE_FIRE_INTERVAL,
    arrowSpeed: BASE_ARROW_SPEED,
    pierce: 0,
    multishot: 1,
    spread: 0.07,
    regen: 0,
    cooldown: 0.3
};

const mouse = { x: 0, y: 0, active: false };
let aimAngle = 0;

// ---------- Small helpers ----------
const rand = (min, max) => min + Math.random() * (max - min);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function hexToRgba(hex, alpha) {
    const h = hex.replace('#', '');
    const r = parseInt(h.substring(0, 2), 16);
    const g = parseInt(h.substring(2, 4), 16);
    const b = parseInt(h.substring(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// Distance from a point to a line segment (used for arrow collisions).
function pointSegmentDistance(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    let t = 0;
    if (lenSq > 0) {
        t = clamp(((px - x1) * dx + (py - y1) * dy) / lenSq, 0, 1);
    }
    const cx = x1 + t * dx;
    const cy = y1 + t * dy;
    return Math.hypot(px - cx, py - cy);
}

// ---------- Permanent (meta) progression ----------
const META_KEY = 'neonWall.meta.v1';

const META_UPGRADES = [
    { id: 'damage', icon: '▲', name: 'Sharpened Heads', max: 5, baseCost: 20, stepCost: 10,
      blurb: '+8% arrow damage per level' },
    { id: 'firerate', icon: '⚡', name: 'Quick Draw', max: 5, baseCost: 25, stepCost: 12,
      blurb: '-4% time between volleys per level' },
    { id: 'wall', icon: '▮', name: 'Stonework', max: 5, baseCost: 20, stepCost: 10,
      blurb: '+8% wall integrity per level' },
    { id: 'multishot', icon: '⋔', name: 'Twin Shot', max: 2, baseCost: 70, stepCost: 70,
      blurb: '+1 starting arrow per volley per level' },
    { id: 'pierce', icon: '➤', name: 'Bodkin Points', max: 2, baseCost: 55, stepCost: 55,
      blurb: '+1 starting pierce per level' },
    { id: 'scavenger', icon: '◈', name: 'Scavenger', max: 4, baseCost: 30, stepCost: 15,
      blurb: '+10% cores earned per level' }
];

function defaultMeta() {
    const upgrades = {};
    for (const u of META_UPGRADES) upgrades[u.id] = 0;
    return { cores: 0, upgrades };
}

function loadMeta() {
    const fresh = defaultMeta();
    try {
        const raw = localStorage.getItem(META_KEY);
        if (!raw) return fresh;
        const data = JSON.parse(raw);
        if (data && Number.isFinite(data.cores)) {
            fresh.cores = Math.max(0, Math.floor(data.cores));
        }
        for (const u of META_UPGRADES) {
            const level = data && data.upgrades ? data.upgrades[u.id] : 0;
            if (Number.isFinite(level)) {
                fresh.upgrades[u.id] = clamp(Math.floor(level), 0, u.max);
            }
        }
    } catch (e) {
        // Storage unavailable or corrupted: fall back to a fresh profile.
    }
    return fresh;
}

function saveMeta() {
    try {
        localStorage.setItem(META_KEY, JSON.stringify(meta));
    } catch (e) {
        // Storage unavailable (private mode, etc.). Progress stays in memory.
    }
}

const meta = loadMeta();

function metaLevel(id) {
    return meta.upgrades[id] || 0;
}

function metaCost(upgrade) {
    return upgrade.baseCost + upgrade.stepCost * metaLevel(upgrade.id);
}

function refreshCores() {
    if (els.menuCores) els.menuCores.textContent = meta.cores;
    if (els.shopCores) els.shopCores.textContent = meta.cores;
}

function grantWaveCores() {
    const bounty = 1 + 0.1 * metaLevel('scavenger');
    const earned = Math.round((4 + wave) * bounty);
    meta.cores += earned;
    saveMeta();
    refreshCores();
    return earned;
}

function grantRunCores() {
    const bounty = 1 + 0.1 * metaLevel('scavenger');
    const earned = Math.max(2, Math.round((wave * 2 + score / 300) * bounty));
    meta.cores += earned;
    saveMeta();
    refreshCores();
    return earned;
}

function applyBaseStats() {
    player.damage = BASE_DAMAGE * (1 + 0.08 * metaLevel('damage'));
    player.fireInterval = BASE_FIRE_INTERVAL * Math.pow(0.96, metaLevel('firerate'));
    player.arrowSpeed = BASE_ARROW_SPEED;
    player.pierce = metaLevel('pierce');
    player.multishot = 1 + metaLevel('multishot');
    player.spread = 0.07;
    player.regen = 0;
    player.cooldown = 0.3;

    wall.max = Math.round(START_WALL_HP * (1 + 0.08 * metaLevel('wall')));
    wall.health = wall.max;
}

function renderShop() {
    refreshCores();
    els.shopGrid.innerHTML = '';

    for (const upgrade of META_UPGRADES) {
        const level = metaLevel(upgrade.id);
        const maxed = level >= upgrade.max;
        const cost = metaCost(upgrade);
        const affordable = meta.cores >= cost;

        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'shop-card';
        card.dataset.id = upgrade.id;
        if (maxed) card.classList.add('maxed');
        else if (!affordable) card.classList.add('is-poor');

        const pips = Array.from({ length: upgrade.max }, (_, i) =>
            `<span class="pip${i < level ? ' on' : ''}"></span>`).join('');

        card.innerHTML = `
            <span class="shop-icon">${upgrade.icon}</span>
            <span class="shop-name">${upgrade.name}</span>
            <span class="shop-desc">${upgrade.blurb}</span>
            <span class="shop-meta">
                <span class="shop-pips" aria-label="Level ${level} of ${upgrade.max}">${pips}</span>
                <span class="shop-cost">${maxed ? 'MAX' : `◈ ${cost}`}</span>
            </span>
        `;
        card.setAttribute('aria-label', maxed
            ? `${upgrade.name}, maxed`
            : `Buy ${upgrade.name} for ${cost} cores`);
        card.disabled = maxed || !affordable;
        if (!maxed) {
            card.addEventListener('click', () => buyMetaUpgrade(upgrade));
        }
        els.shopGrid.appendChild(card);
    }
}

function buyMetaUpgrade(upgrade) {
    const level = metaLevel(upgrade.id);
    if (level >= upgrade.max) return;

    const cost = metaCost(upgrade);
    if (meta.cores < cost) return;

    meta.cores -= cost;
    meta.upgrades[upgrade.id] = level + 1;
    saveMeta();

    renderShop();
    const card = els.shopGrid.querySelector(`[data-id="${upgrade.id}"]`);
    if (card) card.classList.add('bought');
}

// ---------- Setup / resize ----------
function resize() {
    DPR = Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth;
    H = window.innerHeight;

    canvas.width = Math.floor(W * DPR);
    canvas.height = Math.floor(H * DPR);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';

    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

    wallW = clamp(W * 0.06, 48, 88);
    origin.x = wallW + 14;
    origin.y = H * 0.5;

    if (!mouse.active) {
        mouse.x = W * 0.72;
        mouse.y = H * 0.5;
    }
}

// ---------- Aim / firing ----------
function updateAim() {
    const dx = mouse.x - origin.x;
    const dy = mouse.y - origin.y;
    const maxAngle = Math.PI * 0.49; // never fire backwards into the wall
    let angle = Math.atan2(dy, dx);

    if (dx < 0) {
        angle = dy >= 0 ? maxAngle : -maxAngle;
    } else {
        angle = clamp(angle, -maxAngle, maxAngle);
    }
    aimAngle = angle;
}

function fireVolley() {
    const n = player.multishot;
    const start = aimAngle - player.spread * (n - 1) / 2;

    for (let i = 0; i < n; i++) {
        const a = start + player.spread * i;
        const sx = origin.x + Math.cos(a) * 20;
        const sy = origin.y + Math.sin(a) * 20;
        arrows.push({
            x: sx,
            y: sy,
            px: sx,
            py: sy,
            vx: Math.cos(a) * player.arrowSpeed,
            vy: Math.sin(a) * player.arrowSpeed,
            damage: player.damage,
            pierce: player.pierce,
            hit: new Set(),
            life: ARROW_LIFETIME,
            dead: false
        });
    }

    // Muzzle sparks
    for (let i = 0; i < 3; i++) {
        spawnParticle(
            origin.x + Math.cos(aimAngle) * 16,
            origin.y + Math.sin(aimAngle) * 16,
            '#8ff8ff',
            90,
            2 + Math.random() * 2
        );
    }
}

// ---------- Enemies ----------
function makeEnemy(typeKey, waveNum) {
    const t = ENEMY_TYPES[typeKey];
    const hpScale = 1 + 0.20 * (waveNum - 1);
    const speedScale = Math.min(1.9, 1 + 0.035 * (waveNum - 1));
    const dmgScale = 1 + 0.12 * (waveNum - 1);

    return {
        type: typeKey,
        shape: t.shape,
        color: t.color,
        x: W + t.radius + rand(20, 140),
        y: rand(96, Math.max(110, H - 60)),
        radius: t.radius,
        hp: t.hp * hpScale,
        maxHp: t.hp * hpScale,
        speed: t.speed * speedScale,
        damage: t.damage * dmgScale,
        attackInterval: t.attackInterval,
        attackTimer: 0.45,
        points: t.points,
        rot: rand(0, Math.PI * 2),
        spin: rand(-0.5, 0.5),
        wobble: rand(0, Math.PI * 2),
        hitFlash: 0,
        attacking: false,
        dead: false
    };
}

function buildWave(n) {
    const count = 4 + Math.round(n * 1.7);
    const queue = [];
    const interval = Math.max(0.32, 1.0 - n * 0.02);
    let t = 0.35;

    for (let i = 0; i < count; i++) {
        const r = Math.random();
        let type = 'grunt';
        if (n >= 3 && r < 0.16) {
            type = 'tank';
        } else if (n >= 2 && r < 0.45) {
            type = 'runner';
        }
        queue.push({ type, t });
        t += interval;
    }

    if (n % 5 === 0) {
        queue.push({ type: 'boss', t: t + 0.8 });
    }

    return queue;
}

function hitEnemy(enemy, damage) {
    enemy.hp -= damage;
    enemy.hitFlash = 0.12;

    if (enemy.hp <= 0) {
        enemy.dead = true;
        kills += 1;
        score += enemy.points;
        spawnParticleBurst(enemy.x, enemy.y, enemy.color, enemy.type === 'boss' ? 40 : 16, 230);
        shake = Math.min(12, shake + (enemy.type === 'boss' ? 8 : 1.4));
        updateHUD();
    }
}

// ---------- Wall damage ----------
function damageWall(amount, hitX, hitY) {
    wall.health = Math.max(0, wall.health - amount);
    shake = Math.min(16, shake + 2.5 + amount * 0.05);
    flash = Math.min(1, flash + 0.3);
    spawnParticleBurst(hitX, hitY, '#ff3b5c', 5, 120);
    updateHUD();

    if (wall.health <= 0) {
        gameOver();
    }
}

// ---------- Particles ----------
function spawnParticle(x, y, color, speed, size) {
    const a = rand(0, Math.PI * 2);
    const s = rand(speed * 0.3, speed);
    particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        life: rand(0.35, 0.8),
        maxLife: 0.8,
        color,
        size: size || 2
    });
}

function spawnParticleBurst(x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
        spawnParticle(x, y, color, speed, rand(1.5, 3.5));
    }
}

function updateParticles(dt) {
    for (const p of particles) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.96;
        p.vy *= 0.96;
        p.life -= dt;
    }
    particles = particles.filter(p => p.life > 0);
}

// ---------- Wave flow ----------
function startNextWave() {
    wave += 1;
    spawnQueue = buildWave(wave);
    spawnIndex = 0;
    waveTimer = 0;
    waveClearTimer = 0;
    showBanner(`WAVE ${wave}`);
    updateHUD();
}

function beginGame() {
    wave = 0;
    score = 0;
    kills = 0;
    enemies = [];
    arrows = [];
    particles = [];
    shake = 0;
    flash = 0;
    bannerTimer = 0;
    hudClock = 0;

    applyBaseStats();

    document.body.classList.remove('in-menu');
    hideOverlays();
    els.hint.style.display = 'block';
    state = STATE.PLAYING;
    startNextWave();
}

function gameOver() {
    if (state !== STATE.PLAYING) return;
    state = STATE.GAMEOVER;
    els.finalWave.textContent = wave;
    els.finalScore.textContent = score;
    els.finalKills.textContent = kills;
    els.finalCores.textContent = `+${grantRunCores()}`;
    showOverlay(els.gameover);
}

// ---------- Upgrades ----------
const UPGRADE_POOL = [
    {
        id: 'damage',
        icon: '▲',
        name: 'Sharpened Arrows',
        desc: '+35% arrow damage',
        apply() { player.damage *= 1.35; }
    },
    {
        id: 'firerate',
        icon: '⚡',
        name: 'Rapid Fire',
        desc: '-16% time between volleys',
        apply() { player.fireInterval = Math.max(0.07, player.fireInterval * 0.84); }
    },
    {
        id: 'pierce',
        icon: '➤',
        name: 'Piercing Shot',
        desc: 'Arrows pass through +1 enemy',
        apply() { player.pierce += 1; }
    },
    {
        id: 'multishot',
        icon: '⋔',
        name: 'Multishot',
        desc: '+1 arrow per volley',
        available() { return player.multishot < MAX_MULTISHOT; },
        apply() { player.multishot += 1; }
    },
    {
        id: 'arrows',
        icon: '»',
        name: 'Fleet Arrows',
        desc: '+18% arrow speed',
        apply() { player.arrowSpeed *= 1.18; }
    },
    {
        id: 'wall',
        icon: '▮',
        name: 'Reinforced Wall',
        desc: '+20% max HP & repair 25%',
        apply() {
            const before = wall.max;
            wall.max = Math.round(wall.max * 1.2);
            wall.health = Math.min(wall.max, wall.health + (wall.max - before) + wall.max * 0.25);
        }
    },
    {
        id: 'repair',
        icon: '✚',
        name: 'Field Repair',
        desc: 'Restore 40% wall HP',
        available() { return wall.health < wall.max * 0.98; },
        apply() { wall.health = Math.min(wall.max, wall.health + wall.max * 0.4); }
    },
    {
        id: 'regen',
        icon: '↻',
        name: 'Auto-Repair',
        desc: 'Regenerate 0.6% wall HP/sec',
        apply() { player.regen += wall.max * 0.006; }
    }
];

function pickUpgrades(count) {
    const available = UPGRADE_POOL.filter(u => !u.available || u.available());
    const pool = available.slice();
    const chosen = [];
    while (chosen.length < count && pool.length > 0) {
        const i = Math.floor(Math.random() * pool.length);
        chosen.push(pool.splice(i, 1)[0]);
    }
    return chosen;
}

let upgradeChosen = false;

function openUpgrade() {
    state = STATE.UPGRADE;
    upgradeChosen = false;
    const choices = pickUpgrades(3);
    const coresEarned = grantWaveCores();

    els.upgradeTitle.textContent = `WAVE ${wave} CLEARED`;
    els.upgradeHint.textContent = 'Choose an upgrade, then head to the next wave — or return to the main menu.';
    els.upgradeCores.textContent = `+${coresEarned} ◈ cores earned`;
    els.upgradeCards.innerHTML = '';

    for (const upgrade of choices) {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'card';
        card.innerHTML = `
            <span class="card-icon">${upgrade.icon}</span>
            <span class="card-name">${upgrade.name}</span>
            <span class="card-desc">${upgrade.desc}</span>
        `;
        card.addEventListener('click', () => {
            if (upgradeChosen) return;
            upgradeChosen = true;
            upgrade.apply();
            updateHUD();

            card.classList.add('selected');
            Array.from(els.upgradeCards.children).forEach(child => {
                if (child !== card) child.classList.add('dimmed');
            });
            els.upgradeHint.textContent = `${upgrade.name} installed. Continue when you're ready.`;
        });
        els.upgradeCards.appendChild(card);
    }

    showOverlay(els.upgrade);
}

function continueFromWave() {
    if (state !== STATE.UPGRADE) return;
    hideOverlays();
    state = STATE.PLAYING;
    startNextWave();
}

// ---------- Pause / menu ----------
function pauseGame() {
    if (state !== STATE.PLAYING) return;
    state = STATE.PAUSED;
    showOverlay(els.pause);
}

function resumeGame() {
    if (state !== STATE.PAUSED) return;
    hideOverlays();
    state = STATE.PLAYING;
    lastTime = performance.now();
}

function returnToMenu() {
    hideOverlays();

    state = STATE.MENU;
    enemies = [];
    arrows = [];
    particles = [];
    spawnQueue = [];
    spawnIndex = 0;
    waveClearTimer = 0;
    wave = 0;
    score = 0;
    kills = 0;
    bannerTimer = 0;
    shake = 0;
    flash = 0;

    applyBaseStats();

    updateHUD();
    refreshCores();
    document.body.classList.add('in-menu');
    showOverlay(els.menu);
}

function openShop() {
    if (state !== STATE.MENU) return;
    state = STATE.SHOP;
    els.menu.classList.add('hidden');
    showOverlay(els.shop);
    renderShop();
}

function closeShop() {
    if (state !== STATE.SHOP) return;
    state = STATE.MENU;
    els.shop.classList.add('hidden');
    showOverlay(els.menu);
    refreshCores();
}

// ---------- HUD / overlays ----------
function updateHUD() {
    const frac = wall.max > 0 ? clamp(wall.health / wall.max, 0, 1) : 0;
    const pct = frac * 100;

    els.wallFill.style.width = pct + '%';
    if (pct > 50) {
        els.wallFill.style.background = 'linear-gradient(90deg, #00ffa3, #00f0ff)';
        els.wallFill.style.boxShadow = '0 0 12px rgba(0, 240, 255, 0.8)';
    } else if (pct > 25) {
        els.wallFill.style.background = 'linear-gradient(90deg, #ffe14d, #ff8b3d)';
        els.wallFill.style.boxShadow = '0 0 12px rgba(255, 160, 60, 0.8)';
    } else {
        els.wallFill.style.background = 'linear-gradient(90deg, #ff2d95, #ff3b5c)';
        els.wallFill.style.boxShadow = '0 0 12px rgba(255, 59, 92, 0.9)';
    }

    els.wallText.textContent = `${Math.ceil(wall.health)} / ${wall.max}`;
    els.waveText.textContent = wave;

    const pending = Math.max(0, spawnQueue.length - spawnIndex);
    const remaining = enemies.length + pending;
    els.enemiesText.textContent = `${remaining} ${remaining === 1 ? 'enemy' : 'enemies'} left`;

    els.scoreText.textContent = score;
    els.killsText.textContent = kills;
}

function showOverlay(el) {
    el.classList.remove('hidden');
}

function hideOverlays() {
    els.menu.classList.add('hidden');
    els.shop.classList.add('hidden');
    els.upgrade.classList.add('hidden');
    els.pause.classList.add('hidden');
    els.gameover.classList.add('hidden');
}

function showBanner(text) {
    bannerText = text;
    bannerTimer = 1.6;
}

// ---------- Update ----------
function update(dt) {
    if (state !== STATE.PLAYING) {
        updateAim();
        return;
    }

    updateParticles(dt);
    shake = Math.max(0, shake - dt * 55);
    flash = Math.max(0, flash - dt * 2.6);
    if (bannerTimer > 0) bannerTimer -= dt;

    updateAim();

    // Spawn queued enemies
    waveTimer += dt;
    while (spawnIndex < spawnQueue.length && spawnQueue[spawnIndex].t <= waveTimer) {
        enemies.push(makeEnemy(spawnQueue[spawnIndex].type, wave));
        spawnIndex += 1;
    }

    // Move / attack
    for (const e of enemies) {
        if (e.attacking) {
            e.attackTimer -= dt;
            if (e.attackTimer <= 0) {
                e.attackTimer = e.attackInterval;
                damageWall(e.damage, wallW + 6, e.y);
            }
        } else {
            e.x -= e.speed * dt;
            e.wobble += dt * 2.4;
            e.y += Math.sin(e.wobble) * 8 * dt;
            e.y = clamp(e.y, 92, Math.max(100, H - 52));

            if (e.x - e.radius <= wallW + ATTACK_GAP) {
                e.x = wallW + ATTACK_GAP + e.radius;
                e.attacking = true;
                e.attackTimer = 0.4;
            }
        }

        e.rot += e.spin * dt;
        if (e.hitFlash > 0) e.hitFlash -= dt;
    }

    // The wall may have fallen during the enemy pass; stop the frame here.
    if (state !== STATE.PLAYING) {
        updateHUD();
        return;
    }

    // Arrows
    for (const a of arrows) {
        a.px = a.x;
        a.py = a.y;
        a.x += a.vx * dt;
        a.y += a.vy * dt;
        a.life -= dt;

        if (a.x > W + 80 || a.y < -80 || a.y > H + 80 || a.life <= 0) {
            a.dead = true;
            continue;
        }

        for (const e of enemies) {
            if (e.dead || a.hit.has(e)) continue;
            const d = pointSegmentDistance(e.x, e.y, a.px, a.py, a.x, a.y);
            if (d <= e.radius + 3) {
                a.hit.add(e);
                hitEnemy(e, a.damage);
                spawnParticleBurst(a.x, a.y, e.color, 4, 130);
                if (a.pierce > 0) {
                    a.pierce -= 1;
                } else {
                    a.dead = true;
                    break;
                }
            }
        }
    }

    arrows = arrows.filter(a => !a.dead);
    enemies = enemies.filter(e => !e.dead);

    // Auto-fire
    player.cooldown -= dt;
    if (player.cooldown <= 0 && enemies.length > 0) {
        fireVolley();
        player.cooldown = player.fireInterval;
    }

    // Wall regeneration
    if (player.regen > 0 && wall.health > 0 && wall.health < wall.max) {
        wall.health = Math.min(wall.max, wall.health + player.regen * dt);
    }

    // Wave complete
    if (spawnIndex >= spawnQueue.length && enemies.length === 0) {
        waveClearTimer += dt;
        if (waveClearTimer > 0.9) {
            openUpgrade();
        }
    } else {
        waveClearTimer = 0;
    }

    hudClock += dt;
    if (hudClock > 0.1) {
        hudClock = 0;
        updateHUD();
    }
}

// ---------- Drawing helpers ----------
function polygonPath(x, y, radius, sides, rotation) {
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
        const a = (rotation || 0) + (i / sides) * Math.PI * 2 - Math.PI / 2;
        const px = x + Math.cos(a) * radius;
        const py = y + Math.sin(a) * radius;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
    }
    ctx.closePath();
}

function drawBackground() {
    ctx.fillStyle = '#05070d';
    ctx.fillRect(0, 0, W, H);

    // Subtle neon grid
    ctx.save();
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.045)';
    ctx.lineWidth = 1;
    const step = 64;
    const drift = (performance.now() * 0.008) % step;
    for (let x = -drift; x < W; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
        ctx.stroke();
    }
    for (let y = -drift; y < H; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
    }
    ctx.restore();

    // Glow bleeding off the wall
    const g = ctx.createLinearGradient(0, 0, wallW * 5, 0);
    g.addColorStop(0, 'rgba(0, 240, 255, 0.10)');
    g.addColorStop(1, 'rgba(0, 240, 255, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, wallW * 5, H);

    // Vignette
    const v = ctx.createRadialGradient(W * 0.55, H * 0.5, Math.min(W, H) * 0.25, W * 0.55, H * 0.5, Math.max(W, H) * 0.78);
    v.addColorStop(0, 'rgba(0, 0, 0, 0)');
    v.addColorStop(1, 'rgba(0, 0, 0, 0.55)');
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, W, H);
}

function drawWall() {
    const frac = wall.max > 0 ? clamp(wall.health / wall.max, 0, 1) : 0;
    const hue = Math.round(frac * 150); // green when healthy, red when nearly dead

    ctx.save();

    // Wall body
    const body = ctx.createLinearGradient(0, 0, wallW, 0);
    body.addColorStop(0, '#070d16');
    body.addColorStop(0.6, '#0b1624');
    body.addColorStop(1, '#0e1d2e');
    ctx.fillStyle = body;
    ctx.fillRect(0, 0, wallW, H);

    // Energy core rising with remaining integrity
    const coreH = H * frac;
    if (coreH > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, H - coreH, wallW, coreH);
        ctx.clip();
        const core = ctx.createLinearGradient(0, H, 0, H - coreH);
        core.addColorStop(0, `hsla(${hue}, 100%, 55%, 0.55)`);
        core.addColorStop(1, `hsla(${hue + 25}, 100%, 62%, 0.16)`);
        ctx.fillStyle = core;
        ctx.fillRect(0, 0, wallW, H);

        // Moving scan line inside the core
        const scanY = H - ((performance.now() * 0.12) % Math.max(1, coreH));
        ctx.strokeStyle = `hsla(${hue}, 100%, 80%, 0.5)`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, scanY);
        ctx.lineTo(wallW, scanY);
        ctx.stroke();
        ctx.restore();
    }

    // Brick seams
    ctx.strokeStyle = 'rgba(120, 200, 255, 0.10)';
    ctx.lineWidth = 1;
    for (let y = 0; y < H; y += 42) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(wallW, y);
        ctx.stroke();
    }

    // Neon outline
    const neon = `hsl(${hue}, 100%, 62%)`;
    ctx.shadowColor = neon;
    ctx.shadowBlur = frac < 0.25 ? 26 : 16;
    ctx.strokeStyle = neon;
    ctx.lineWidth = 3;
    ctx.strokeRect(1.5, 1.5, wallW - 3, H - 3);

    // Glowing right face
    ctx.beginPath();
    ctx.moveTo(wallW - 2, 0);
    ctx.lineTo(wallW - 2, H);
    ctx.lineWidth = 4;
    ctx.strokeStyle = neon;
    ctx.stroke();

    ctx.restore();
}

function drawEnemies() {
    for (const e of enemies) {
        const flashOn = e.hitFlash > 0;

        // Attack beam
        if (e.attacking) {
            ctx.save();
            ctx.strokeStyle = hexToRgba(e.color, 0.45);
            ctx.shadowColor = e.color;
            ctx.shadowBlur = 10;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(e.x - e.radius, e.y);
            ctx.lineTo(wallW, e.y);
            ctx.stroke();
            ctx.restore();
        }

        // Body
        ctx.save();
        ctx.translate(e.x, e.y);
        ctx.rotate(e.rot);
        ctx.shadowColor = e.color;
        ctx.shadowBlur = flashOn ? 30 : 16;
        ctx.strokeStyle = flashOn ? '#ffffff' : e.color;
        ctx.fillStyle = hexToRgba(e.color, flashOn ? 0.45 : 0.14);
        ctx.lineWidth = 2.5;
        polygonPath(0, 0, e.radius, e.shape, 0);
        ctx.fill();
        ctx.stroke();

        // Inner sigil
        ctx.shadowBlur = 0;
        ctx.strokeStyle = hexToRgba(e.color, 0.55);
        ctx.lineWidth = 1;
        polygonPath(0, 0, e.radius * 0.52, e.shape, Math.PI / e.shape);
        ctx.stroke();
        ctx.restore();

        // Health bar
        if (e.hp < e.maxHp) {
            const bw = e.radius * 2;
            const bx = e.x - bw / 2;
            const by = e.y - e.radius - 10;
            ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
            ctx.fillRect(bx, by, bw, 4);
            ctx.fillStyle = e.color;
            ctx.fillRect(bx, by, bw * clamp(e.hp / e.maxHp, 0, 1), 4);
        }
    }
}

function drawArrows() {
    for (const a of arrows) {
        const mag = Math.hypot(a.vx, a.vy) || 1;
        const ux = a.vx / mag;
        const uy = a.vy / mag;
        const tailX = a.x - ux * 24;
        const tailY = a.y - uy * 24;

        ctx.save();
        ctx.strokeStyle = '#a9f6ff';
        ctx.shadowColor = '#00f0ff';
        ctx.shadowBlur = 14;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.lineTo(a.x, a.y);
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(a.x, a.y, 2.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

function drawParticles() {
    for (const p of particles) {
        const alpha = clamp(p.life / p.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 8;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
        ctx.restore();
    }
}

function drawArcherAndAim() {
    const showAim = state === STATE.PLAYING || state === STATE.UPGRADE;

    if (showAim) {
        // Faint aim guide
        const far = Math.hypot(W, H) + 80;
        ctx.save();
        ctx.setLineDash([6, 12]);
        ctx.lineDashOffset = -(performance.now() * 0.03);
        ctx.strokeStyle = 'rgba(0, 240, 255, 0.20)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(origin.x, origin.y);
        ctx.lineTo(origin.x + Math.cos(aimAngle) * far, origin.y + Math.sin(aimAngle) * far);
        ctx.stroke();
        ctx.restore();
    }

    // Archer / bow node
    ctx.save();
    ctx.translate(origin.x, origin.y);
    ctx.rotate(aimAngle);
    ctx.shadowColor = '#00f0ff';
    ctx.shadowBlur = 22;
    ctx.fillStyle = '#00f0ff';
    ctx.beginPath();
    ctx.moveTo(-11, -10);
    ctx.lineTo(15, 0);
    ctx.lineTo(-11, 10);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Core orb
    ctx.save();
    ctx.fillStyle = '#eaffff';
    ctx.shadowColor = '#00f0ff';
    ctx.shadowBlur = 20;
    ctx.beginPath();
    ctx.arc(origin.x, origin.y, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Crosshair reticle
    if (state === STATE.PLAYING) {
        ctx.save();
        ctx.translate(mouse.x, mouse.y);
        ctx.strokeStyle = 'rgba(0, 240, 255, 0.8)';
        ctx.shadowColor = '#00f0ff';
        ctx.shadowBlur = 8;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, 11, 0, Math.PI * 2);
        ctx.stroke();

        ctx.beginPath();
        for (let i = 0; i < 4; i++) {
            const a = (i / 4) * Math.PI * 2;
            ctx.moveTo(Math.cos(a) * 6, Math.sin(a) * 6);
            ctx.lineTo(Math.cos(a) * 15, Math.sin(a) * 15);
        }
        ctx.stroke();

        ctx.fillStyle = '#eaffff';
        ctx.beginPath();
        ctx.arc(0, 0, 1.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

function drawBanner() {
    if (bannerTimer <= 0) return;
    const alpha = clamp(bannerTimer / 0.5, 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 46px Orbitron, sans-serif';
    ctx.fillStyle = '#eaffff';
    ctx.shadowColor = '#00f0ff';
    ctx.shadowBlur = 28;
    ctx.fillText(bannerText, W * 0.56, H * 0.32);
    ctx.restore();
}

// ---------- Render ----------
function render() {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

    drawBackground();

    ctx.save();
    if (shake > 0) {
        ctx.translate(rand(-shake, shake) * 0.5, rand(-shake, shake) * 0.5);
    }

    drawWall();
    drawEnemies();
    drawArrows();
    drawParticles();
    drawArcherAndAim();
    drawBanner();

    ctx.restore();

    if (flash > 0) {
        ctx.fillStyle = `rgba(255, 59, 92, ${flash * 0.18})`;
        ctx.fillRect(0, 0, W, H);
    }
}

// ---------- Main loop ----------
let lastTime = performance.now();

function frame(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    update(dt);
    render();
    requestAnimationFrame(frame);
}

// ---------- Input ----------
function updatePointer(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = clientX - rect.left;
    mouse.y = clientY - rect.top;
    mouse.active = true;
}

window.addEventListener('pointermove', (e) => updatePointer(e.clientX, e.clientY), { passive: true });
window.addEventListener('pointerdown', (e) => updatePointer(e.clientX, e.clientY), { passive: true });

window.addEventListener('resize', resize);

document.addEventListener('visibilitychange', () => {
    // Avoid a huge delta jump when returning to the tab.
    lastTime = performance.now();
});

els.btnBattlefield.addEventListener('click', beginGame);
els.btnUpgrades.addEventListener('click', openShop);
els.btnShopBack.addEventListener('click', closeShop);
els.btnRestart.addEventListener('click', beginGame);
els.btnPause.addEventListener('click', pauseGame);
els.btnResume.addEventListener('click', resumeGame);
els.btnPauseMenu.addEventListener('click', returnToMenu);
els.btnWaveMenu.addEventListener('click', returnToMenu);
els.btnWaveContinue.addEventListener('click', continueFromWave);

window.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();
    if (key === 'escape' || key === 'p') {
        if (state === STATE.PLAYING) {
            e.preventDefault();
            pauseGame();
        } else if (state === STATE.PAUSED) {
            e.preventDefault();
            resumeGame();
        } else if (state === STATE.SHOP) {
            e.preventDefault();
            closeShop();
        }
    }
});

// ---------- Version tag ----------
async function updateVersionTag() {
    const version = 'v2.2.1';
    let sha = 'unknown';
    try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 8000);
        const response = await fetch('https://api.github.com/repos/jacdavwill/inc-web-game/commits/main', { signal: controller.signal });
        clearTimeout(timeoutId);
        if (!response.ok) throw new Error('GitHub API error');
        const data = await response.json();
        sha = data.sha ? data.sha.substring(0, 8) : 'unknown';
    } catch (e) {
        sha = 'offline';
    }
    if (els.versionTag) {
        els.versionTag.textContent = `${version} • ${sha}`;
    }
}

// ---------- Debug helpers (only active with ?debug in the URL) ----------
if (new URLSearchParams(location.search).has('debug')) {
    window.__neonWall = {
        snapshot() {
            return {
                state, wave, score, kills,
                cores: meta.cores,
                meta: JSON.parse(JSON.stringify(meta.upgrades)),
                wall: { health: Math.round(wall.health), max: wall.max },
                player: {
                    damage: Math.round(player.damage),
                    fireInterval: Number(player.fireInterval.toFixed(3)),
                    multishot: player.multishot,
                    pierce: player.pierce
                },
                enemies: enemies.length,
                arrows: arrows.length,
                spawnRemaining: Math.max(0, spawnQueue.length - spawnIndex)
            };
        },
        listEnemies() {
            return enemies.map(e => ({
                type: e.type, x: Math.round(e.x), y: Math.round(e.y),
                hp: Math.round(e.hp), attacking: e.attacking
            }));
        },
        aimAt(x, y) { updatePointer(x, y); },
        clearEnemies() { enemies = []; },
        forceWaveClear() { enemies = []; spawnQueue = []; spawnIndex = 0; waveClearTimer = 0.89; },
        damageWall(n) { damageWall(n, wallW + 6, H / 2); },
        healWall() { wall.health = wall.max; updateHUD(); },
        beginGame() { beginGame(); },
        pause() { pauseGame(); },
        resume() { resumeGame(); },
        continueWave() { continueFromWave(); },
        menu() { returnToMenu(); },
        openShop() { openShop(); },
        closeShop() { closeShop(); },
        addCores(n) { meta.cores += Math.max(0, Math.floor(n)); saveMeta(); refreshCores(); if (state === STATE.SHOP) renderShop(); },
        resetMeta() { const d = defaultMeta(); meta.cores = d.cores; Object.assign(meta.upgrades, d.upgrades); saveMeta(); refreshCores(); if (state === STATE.SHOP) renderShop(); }
    };
}

// ---------- Boot ----------
function init() {
    resize();
    applyBaseStats();
    updateHUD();
    refreshCores();
    document.body.classList.add('in-menu');
    updateVersionTag();
    requestAnimationFrame((t) => {
        lastTime = t;
        requestAnimationFrame(frame);
    });
}

init();
