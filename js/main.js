// ==========================================================================
// NEON WALL — Plasma Defense
// A canvas arcade game: aim glowing plasma pulses from an energy wall on the
// left and stop geometric neon enemies before they tear the barrier down.
// ==========================================================================

import {
    FACTORY_CONFIG,
    STAR_SYSTEMS,
    COMPONENT_SHAPES,
    FACTORY_MACHINES,
    FACTORY_TEMPLATES,
    findSystem,
    findTemplate,
    componentKey,
    getComponentDef,
    machineSpeedMultiplier,
    machineUpgradeCost,
    factoryTierUpgradeCost,
    magazineUpgradeCost,
    maxInventoryPerComponent,
    maxBlueprintCount,
    maxMagazineCapacity,
    adjacentTappedCount,
    systemHarvestRate,
    computeBlueprintStats,
    defaultFactoryState,
    sanitizeFactoryState,
    totalMagazineStock,
    canAssembleBlueprint,
    stepFactorySimulation,
    consumeNextFactoryShot
} from './factory.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

const els = {
    wallFill: document.getElementById('wall-fill'),
    wallText: document.getElementById('wall-text'),
    waveText: document.getElementById('wave-text'),
    enemiesText: document.getElementById('enemies-text'),
    killsText: document.getElementById('kills-text'),
    coresText: document.getElementById('cores-text'),
    ammoText: document.getElementById('ammo-text'),
    hint: document.getElementById('hint'),
    menu: document.getElementById('menu-overlay'),
    menuCores: document.getElementById('menu-cores'),
    toggleTesting: document.getElementById('toggle-testing'),
    shop: document.getElementById('shop-overlay'),
    shopCores: document.getElementById('shop-cores'),
    shopGrid: document.getElementById('shop-grid'),
    buyModeBtns: Array.from(document.querySelectorAll('.buy-mode-btn[data-buy-mode]')),
    infoOverlay: document.getElementById('upgrade-info-overlay'),
    infoIcon: document.getElementById('info-icon'),
    infoTitle: document.getElementById('info-title'),
    infoDesc: document.getElementById('info-desc'),
    infoIncrement: document.getElementById('info-increment'),
    infoCurrent: document.getElementById('info-current'),
    infoMax: document.getElementById('info-max'),
    infoCapEffect: document.getElementById('info-cap-effect'),
    btnInfoClose: document.getElementById('btn-info-close'),
    btnInfoOk: document.getElementById('btn-info-ok'),
    pause: document.getElementById('pause-overlay'),
    gameover: document.getElementById('gameover-overlay'),
    gameoverTitle: document.getElementById('gameover-title'),
    gameoverSub: document.getElementById('gameover-sub'),
    statTime: document.getElementById('stat-time'),
    statWaves: document.getElementById('stat-waves'),
    statCores: document.getElementById('stat-cores'),
    statKills: document.getElementById('stat-kills'),
    statKpm: document.getElementById('stat-kpm'),
    statCpm: document.getElementById('stat-cpm'),
    statTotalDmg: document.getElementById('stat-total-dmg'),
    statDps: document.getElementById('stat-dps'),
    statPeakHit: document.getElementById('stat-peak-hit'),
    damagePieSvg: document.getElementById('damage-pie-svg'),
    damageLegend: document.getElementById('damage-legend'),
    versionTag: document.getElementById('version-tag'),
    btnBattlefield: document.getElementById('btn-battlefield'),
    btnUpgrades: document.getElementById('btn-upgrades'),
    btnShopBack: document.getElementById('btn-shop-back'),
    btnRestart: document.getElementById('btn-restart'),
    btnGameoverMenu: document.getElementById('btn-gameover-menu'),
    btnTowers: document.getElementById('btn-towers'),
    towersOverlay: document.getElementById('towers-overlay'),
    btnTowersBack: document.getElementById('btn-towers-back'),
    towersCores: document.getElementById('towers-cores'),
    towerSlotsGrid: document.getElementById('tower-slots-grid'),
    towerSkillsGrid: document.getElementById('tower-skills-grid'),
    btnFactory: document.getElementById('btn-factory'),
    factoryOverlay: document.getElementById('factory-overlay'),
    btnFactoryBack: document.getElementById('btn-factory-back'),
    factoryMagText: document.getElementById('factory-mag-text'),
    factoryCores: document.getElementById('factory-cores'),
    factoryTierLabel: document.getElementById('factory-tier-label'),
    btnFactoryTierUp: document.getElementById('btn-factory-tier-up'),
    btnFactoryMagUp: document.getElementById('btn-factory-mag-up'),
    factoryBody: document.getElementById('factory-body'),
    factoryTabs: Array.from(document.querySelectorAll('[data-factory-tab]')),
    btnSettings: document.getElementById('btn-settings'),
    settingsOverlay: document.getElementById('settings-overlay'),
    btnSettingsBack: document.getElementById('btn-settings-back'),
    settingsHeading: document.getElementById('settings-heading'),
    btnSettingsTabMain: document.getElementById('btn-settings-tab-main'),
    btnSettingsTabInfo: document.getElementById('btn-settings-tab-info'),
    settingsMainView: document.getElementById('settings-main-view'),
    settingsInfoView: document.getElementById('settings-info-view'),
    toggleTestingSettings: document.getElementById('toggle-testing-settings'),
    toggleShake: document.getElementById('toggle-shake'),
    toggleAimGuide: document.getElementById('toggle-aim-guide'),
    btnOpenInfoEnemies: document.getElementById('btn-open-info-enemies'),
    btnOpenInfoSkills: document.getElementById('btn-open-info-skills'),
    btnOpenInfoFeatures: document.getElementById('btn-open-info-features'),
    btnResetProfile: document.getElementById('btn-reset-profile'),
    settingsResetStatus: document.getElementById('settings-reset-status'),
    infoSubtabs: Array.from(document.querySelectorAll('[data-info-tab]')),
    infoGuideContent: document.getElementById('info-guide-content'),
    btnPause: document.getElementById('btn-pause'),
    btnResume: document.getElementById('btn-resume'),
    btnPauseEnd: document.getElementById('btn-pause-end')
};

// ---------- Tunable constants ----------
const START_WALL_HP = 1000;
const BASE_FIRE_INTERVAL = 0.65;   // seconds between bursts (starts slow; upgradeable)
const BASE_PULSE_SPEED = 800;      // px / second
const BASE_DAMAGE = 12;            // base plasma pulse damage (starts low; upgradeable)
const PULSE_LIFETIME = 2.6;
// Enemies stop this far in front of the wall face to attack it. The gap keeps
// them in front of the emitter so they remain hittable.
const ATTACK_GAP = 26;

const ENEMY_TYPES = {
    grunt: {
        name: 'Assault Drone',
        role: 'Standard Melee',
        introWave: 'Wave 1+',
        desc: 'Balanced triangular attacker that rushes the wall and slices it at close range.',
        shape: 3, color: '#ff2d95', hp: 42, shield: 0, speed: 100, radius: 16, damage: 8, attackInterval: 1.0, points: 10, cores: 1, spread: 0.08
    },
    runner: {
        name: 'Swift Striker',
        role: 'Fast Flanker',
        introWave: 'Wave 2+',
        desc: 'High-speed diamond unit with low health that closes the distance quickly.',
        shape: 4, color: '#ffe14d', hp: 24, shield: 0, speed: 185, radius: 12, damage: 5, attackInterval: 0.8, points: 15, cores: 1, spread: 0.18
    },
    bomber: {
        name: 'Breach Bomb',
        role: 'Wall Detonator',
        introWave: 'Wave 2+',
        desc: 'Volatile crimson charger that detonates on contact with the wall for massive burst damage. Destroy it before impact.',
        shape: 8, color: '#ff4d3d', hp: 34, shield: 0, speed: 138, radius: 15, damage: 48, attackInterval: 1.0, points: 25, cores: 2, spread: 0.14, explodesOnWall: true
    },
    shooter: {
        name: 'Plasma Marksman',
        role: 'Ranged Shooter',
        introWave: 'Wave 3+',
        desc: 'Halts at mid-range and fires emerald plasma bolts from afar toward the barrier.',
        shape: 5, color: '#00ffa3', hp: 48, shield: 0, speed: 88, radius: 17, damage: 11, attackInterval: 1.65, points: 25, cores: 2, spread: 0.12, ranged: true
    },
    tank: {
        name: 'Heavy Bastion',
        role: 'Armored Siege',
        introWave: 'Wave 3+',
        desc: 'Slow hexagonal juggernaut with high hull integrity and heavy melee strikes.',
        shape: 6, color: '#a06bff', hp: 135, shield: 0, speed: 58, radius: 24, damage: 18, attackInterval: 1.3, points: 35, cores: 3, spread: 0.22
    },
    shielded: {
        name: 'Aegis Sentinel',
        role: 'Shielded Unit',
        introWave: 'Wave 4+',
        desc: 'Protected by an absorbing energy barrier that must be depleted before its core hull takes damage.',
        shape: 8, color: '#4dd2ff', hp: 75, shield: 95, speed: 68, radius: 21, damage: 15, attackInterval: 1.2, points: 45, cores: 3, spread: 0.15
    },
    boss: {
        name: 'Dreadnought',
        role: 'Wave Boss',
        introWave: 'Every 5 Waves',
        desc: 'Colossal siege engine that appears on boss waves with immense health, crushing damage, and rich core drops.',
        shape: 5, color: '#ff8b3d', hp: 760, shield: 0, speed: 36, radius: 42, damage: 55, attackInterval: 1.7, points: 220, cores: 12, spread: 0.10
    }
};

// ---------- Runtime dimensions ----------
let W = 0;
let H = 0;
let DPR = 1;
let wallW = 72;
const origin = { x: 84, y: 0 };

// ---------- Game state ----------
const STATE = { MENU: 'menu', PLAYING: 'playing', PAUSED: 'paused', GAMEOVER: 'gameover', SHOP: 'shop', TOWERS: 'towers', FACTORY: 'factory', SETTINGS: 'settings' };
let state = STATE.MENU;

let wall = { max: START_WALL_HP, health: START_WALL_HP };
let wave = 0;
let kills = 0;
let runCores = 0;
let runTime = 0;
let coreCarry = 0;
let runDamage = { total: 0, peakHit: 0, sources: { plasma: 0 } };

let enemies = [];
let pulses = [];
let enemyProjectiles = [];
let particles = [];
let coreDrops = [];
let floatingTexts = [];
let towerProjectiles = [];
let explosions = [];
let lightningBolts = [];
let slowZones = [];
let laserBeams = [];
const towerRuntime = [
    { cooldowns: [0.5, 0.75], angle: 0 },
    { cooldowns: [0.9, 1.15], angle: 0 },
    { cooldowns: [1.3, 1.55], angle: 0 }
];

let spawnQueue = [];
let spawnIndex = 0;
let waveTimer = 0;
let waveClearTimer = 0;

let shake = 0;
let flash = 0;
let bannerTimer = 0;
let bannerText = '';
let bannerSubText = '';
let hudClock = 0;

const player = {
    damage: BASE_DAMAGE,
    fireInterval: BASE_FIRE_INTERVAL,
    pulseSpeed: BASE_PULSE_SPEED,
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

function escapeHtml(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

// Distance from a point to a line segment (used for plasma pulse collisions).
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
const TEST_META_KEY = 'neonWall.meta.test.v1';
const TESTING_MODE_KEY = 'neonWall.testingMode.v1';
const TESTING_START_CORES = 1000000;

function loadTestingMode() {
    try {
        const stored = localStorage.getItem(TESTING_MODE_KEY);
        if (stored === 'false') return false;
    } catch (e) {
        // Storage unavailable: default to true.
    }
    return true;
}

let testingMode = loadTestingMode();

function activeMetaKey(isTesting = testingMode) {
    return isTesting ? TEST_META_KEY : META_KEY;
}

const META_UPGRADES = [
    {
        id: 'damage',
        icon: '▲',
        name: 'Plasma Output',
        max: 1000,
        baseCost: 5,
        stepCost: 1,
        costGrowth: 1.008,
        blurb: '+2% pulse damage per level',
        stat: (lvl) => `Damage: ${(BASE_DAMAGE * (1 + 0.02 * lvl)).toFixed(1)} (+${lvl * 2}%)`,
        details: 'Increases the base energy damage dealt by every plasma pulse you fire, helping you break down armored hexagons and bosses in fewer shots.',
        increment: `+2% base damage (+${(BASE_DAMAGE * 0.02).toFixed(2)} dmg) / level`
    },
    {
        id: 'firerate',
        icon: '⚡',
        name: 'Pulse Capacitor',
        max: 1000,
        baseCost: 5,
        stepCost: 1,
        costGrowth: 1.008,
        blurb: '+1% fire rate per level',
        stat: (lvl) => `Rate: ${((1 + 0.01 * lvl) / BASE_FIRE_INTERVAL).toFixed(2)}/s (+${lvl}%)`,
        details: 'Accelerates how rapidly your emitter cycles and fires plasma bursts, steadily reducing the delay between shots.',
        increment: `+1% fire rate (+${(0.01 / BASE_FIRE_INTERVAL).toFixed(3)}/s) / level`
    },
    {
        id: 'wall',
        icon: '▮',
        name: 'Energy Barrier',
        max: 1000,
        baseCost: 5,
        stepCost: 1,
        costGrowth: 1.007,
        blurb: '+2% max wall integrity per level',
        stat: (lvl) => `Wall HP: ${Math.round(START_WALL_HP * (1 + 0.02 * lvl)).toLocaleString()} (+${lvl * 2}%)`,
        details: 'Reinforces the neon containment barrier so your wall starts every run with higher maximum integrity and survives heavier sieges.',
        increment: `+2% max wall integrity (+${Math.round(START_WALL_HP * 0.02)} HP) / level`
    },
    {
        id: 'regen',
        icon: '↻',
        name: 'Auto-Repair',
        max: 1000,
        baseCost: 8,
        stepCost: 1.2,
        costGrowth: 1.007,
        blurb: '+0.25 HP/sec wall regen per level',
        stat: (lvl) => `Regen: ${(lvl * 0.25).toFixed(2)} HP/s`,
        details: 'Installs self-healing energy conduits in the wall that continuously restore lost Wall Integrity every second.',
        increment: '+0.25 HP/sec wall regeneration / level'
    },
    {
        id: 'arrows',
        icon: '»',
        name: 'Plasma Velocity',
        max: 1000,
        baseCost: 6,
        stepCost: 0.8,
        costGrowth: 1.006,
        blurb: '+0.5% pulse speed per level',
        stat: (lvl) => `Speed: ${Math.round(BASE_PULSE_SPEED * (1 + 0.005 * lvl))} px/s (+${(lvl * 0.5).toFixed(1)}%)`,
        details: 'Boosts plasma pulse velocity so energy bolts cross the battlefield faster and intercept speedy yellow runners with less lead time.',
        increment: `+0.5% pulse speed (+${Math.round(BASE_PULSE_SPEED * 0.005)} px/s) / level`
    },
    {
        id: 'scavenger',
        icon: '◈',
        name: 'Scavenger',
        max: 1000,
        baseCost: 10,
        stepCost: 1.5,
        costGrowth: 1.008,
        blurb: '+1% cores earned per level',
        stat: (lvl) => `Bonus: +${lvl}% cores`,
        details: 'Increases the number of cores dropped by defeated enemies and earned from wave-clear bonuses.',
        increment: '+1% cores gained from drops & clears / level'
    },
    {
        id: 'pierce',
        icon: '➤',
        name: 'Phase Piercing',
        max: 6,
        baseCost: 35,
        costMult: 3.2,
        blurb: '+1 enemy pierced per pulse',
        stat: (lvl) => `Pierce: ${lvl} ${lvl === 1 ? 'enemy' : 'enemies'}`,
        details: 'Stabilizes plasma coherence so each energy pulse punches straight through a target and continues on to strike enemies behind it. Capped with steep cost scaling.',
        increment: '+1 additional enemy pierced / level'
    },
    {
        id: 'multishot',
        icon: '⋔',
        name: 'Multishot',
        max: 4,
        baseCost: 50,
        costMult: 4.5,
        blurb: '+1 pulse per burst',
        stat: (lvl) => `Burst: ${1 + lvl} ${1 + lvl === 1 ? 'pulse' : 'pulses'}`,
        details: 'Fires an extra plasma pulse in a spread fan on every burst, dramatically multiplying crowd control. Capped at 5 pulses with very steep cost scaling.',
        increment: '+1 plasma pulse fired per burst / level'
    }
];

const TOWER_SLOTS = [
    { id: 0, name: 'North Bastion', posLabel: 'Upper Wall', yFrac: 0.22, unlockCost: 20, secondSlotCost: 500 },
    { id: 1, name: 'Center Bastion', posLabel: 'Mid Wall', yFrac: 0.50, unlockCost: 60, secondSlotCost: 1200 },
    { id: 2, name: 'South Bastion', posLabel: 'Lower Wall', yFrac: 0.78, unlockCost: 150, secondSlotCost: 2500 }
];

const TOWER_SKILLS = [
    {
        id: 'concussion',
        icon: '✸',
        name: 'Concussion Pulses',
        color: '#a06bff',
        unlockCost: 25,
        max: 1000,
        baseCost: 10,
        stepCost: 2,
        costGrowth: 1.008,
        blurb: 'Fires exploding energy pulses with area damage and knockback.',
        details: 'Equippable on any unlocked wall tower. Launches unstable concussion spheres at the closest threat, detonating in a shockwave that damages and pushes back all enemies in the blast radius.',
        increment: '+5% pulse damage & +0.8% blast radius / level',
        damage: (lvl) => 18 * (1 + 0.05 * Math.max(0, lvl - 1)),
        radius: (lvl) => Math.min(260, 86 * (1 + 0.008 * Math.max(0, lvl - 1))),
        cooldown: (lvl) => Math.max(0.75, 2.0 / (1 + 0.005 * Math.max(0, lvl - 1))),
        knockback: 16,
        stat: (lvl) => {
            const l = Math.max(1, lvl);
            const dmg = (18 * (1 + 0.05 * (l - 1))).toFixed(1);
            const rad = Math.round(Math.min(260, 86 * (1 + 0.008 * (l - 1))));
            const cd = Math.max(0.75, 2.0 / (1 + 0.005 * (l - 1))).toFixed(2);
            return `DMG ${dmg} · Radius ${rad}px · Every ${cd}s`;
        }
    },
    {
        id: 'lightning',
        icon: '⚡',
        name: 'Chain Lightning',
        color: '#ffe14d',
        unlockCost: 40,
        max: 1000,
        baseCost: 12,
        stepCost: 2.2,
        costGrowth: 1.008,
        blurb: 'Strikes with high-voltage lightning that arcs across nearby enemies.',
        details: 'Discharges an instant electrical arc into the nearest threat and jumps between nearby targets, dealing damage to every enemy in the chain.',
        increment: '+4.5% arc damage & extra chain target every 30 levels',
        damage: (lvl) => 14 * (1 + 0.045 * Math.max(0, lvl - 1)),
        chains: (lvl) => 3 + Math.min(9, Math.floor(Math.max(0, lvl - 1) / 30)),
        chainRange: 190,
        cooldown: (lvl) => Math.max(0.65, 1.8 / (1 + 0.005 * Math.max(0, lvl - 1))),
        stat: (lvl) => {
            const l = Math.max(1, lvl);
            const dmg = (14 * (1 + 0.045 * (l - 1))).toFixed(1);
            const ch = 3 + Math.min(9, Math.floor((l - 1) / 30));
            const cd = Math.max(0.65, 1.8 / (1 + 0.005 * (l - 1))).toFixed(2);
            return `DMG ${dmg} · ${ch} targets · Every ${cd}s`;
        }
    },
    {
        id: 'bounty',
        icon: '◈',
        name: 'Core Siphon',
        color: '#7dff5a',
        unlockCost: 60,
        max: 1000,
        baseCost: 14,
        stepCost: 2.5,
        costGrowth: 1.008,
        blurb: 'Marks enemies so they drop bonus cores when destroyed.',
        details: 'Fires a tracking siphon bolt that prioritizes unmarked threats, dealing pulse damage and amplifying the cores dropped when that enemy is killed.',
        increment: '+2% bonus core yield & +3.5% bolt damage / level',
        damage: (lvl) => 9 * (1 + 0.035 * Math.max(0, lvl - 1)),
        coreBonus: (lvl) => 0.50 + 0.02 * Math.max(0, lvl - 1),
        cooldown: (lvl) => Math.max(0.55, 1.65 / (1 + 0.005 * Math.max(0, lvl - 1))),
        stat: (lvl) => {
            const l = Math.max(1, lvl);
            const bonusPct = Math.round((0.50 + 0.02 * (l - 1)) * 100);
            const dmg = (9 * (1 + 0.035 * (l - 1))).toFixed(1);
            const cd = Math.max(0.55, 1.65 / (1 + 0.005 * (l - 1))).toFixed(2);
            return `+${bonusPct}% Cores · DMG ${dmg} · Every ${cd}s`;
        }
    },
    {
        id: 'frost',
        icon: '❄',
        name: 'Cryo Surge',
        color: '#3898ff',
        unlockCost: 50,
        max: 1000,
        baseCost: 12,
        stepCost: 2,
        costGrowth: 1.008,
        blurb: 'Creates lingering cryo splash zones that slow and damage enemies.',
        details: 'Launches a cryogenic canister that bursts into a persistent freezing field, damaging enemies on impact and slowing all invaders moving or attacking inside the zone.',
        increment: '+4% burst damage, stronger slow (up to 75%) & wider field / level',
        damage: (lvl) => 11 * (1 + 0.04 * Math.max(0, lvl - 1)),
        radius: (lvl) => Math.min(240, 92 * (1 + 0.007 * Math.max(0, lvl - 1))),
        slow: (lvl) => Math.min(0.75, 0.35 + 0.003 * Math.max(0, lvl - 1)),
        duration: (lvl) => Math.min(6.0, 3.2 + 0.015 * Math.max(0, lvl - 1)),
        cooldown: (lvl) => Math.max(0.95, 2.5 / (1 + 0.004 * Math.max(0, lvl - 1))),
        stat: (lvl) => {
            const l = Math.max(1, lvl);
            const slowPct = Math.round(Math.min(0.75, 0.35 + 0.003 * (l - 1)) * 100);
            const dur = Math.min(6.0, 3.2 + 0.015 * (l - 1)).toFixed(1);
            const rad = Math.round(Math.min(240, 92 * (1 + 0.007 * (l - 1))));
            return `Slow ${slowPct}% (${dur}s) · ${rad}px`;
        }
    },
    {
        id: 'laser',
        icon: '⌖',
        name: 'Piercing Laser',
        color: '#ff2d95',
        unlockCost: 85,
        max: 1000,
        baseCost: 16,
        stepCost: 3,
        costGrowth: 1.008,
        blurb: 'Fires an intense energy laser that pierces every enemy in its path.',
        details: 'Charges and unleashes a full-field hyper-laser straight through the nearest threat, piercing unlimited targets across the entire battlefield.',
        increment: '+5.5% laser damage & faster recharge / level',
        damage: (lvl) => 26 * (1 + 0.055 * Math.max(0, lvl - 1)),
        beamWidth: 11,
        cooldown: (lvl) => Math.max(0.85, 2.35 / (1 + 0.005 * Math.max(0, lvl - 1))),
        stat: (lvl) => {
            const l = Math.max(1, lvl);
            const dmg = (26 * (1 + 0.055 * (l - 1))).toFixed(1);
            const cd = Math.max(0.85, 2.35 / (1 + 0.005 * (l - 1))).toFixed(2);
            return `DMG ${dmg} · ∞ Pierce · Every ${cd}s`;
        }
    }
];

function findTowerSkill(id) {
    return TOWER_SKILLS.find(s => s.id === id) || null;
}

let buyMode = '1';

function defaultMeta(isTesting = testingMode) {
    const upgrades = {};
    for (const u of META_UPGRADES) upgrades[u.id] = 0;
    const skills = {};
    for (const s of TOWER_SKILLS) skills[s.id] = { unlocked: false, level: 0 };
    return {
        cores: isTesting ? TESTING_START_CORES : 0,
        upgrades,
        towers: {
            slots: TOWER_SLOTS.map(() => ({
                unlocked: false,
                secondSlotUnlocked: false,
                skills: [null, null]
            })),
            skills
        },
        factory: defaultFactoryState()
    };
}

function loadMeta(isTesting = testingMode) {
    const fresh = defaultMeta(isTesting);
    try {
        const raw = localStorage.getItem(activeMetaKey(isTesting));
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
        if (data && data.towers) {
            if (Array.isArray(data.towers.slots)) {
                const usedSkills = new Set();
                for (let i = 0; i < TOWER_SLOTS.length; i++) {
                    const savedSlot = data.towers.slots[i];
                    if (savedSlot && typeof savedSlot === 'object') {
                        const unlocked = Boolean(savedSlot.unlocked);
                        const secondUnlocked = unlocked && Boolean(savedSlot.secondSlotUnlocked);
                        fresh.towers.slots[i].unlocked = unlocked;
                        fresh.towers.slots[i].secondSlotUnlocked = secondUnlocked;
                        const rawSkills = Array.isArray(savedSlot.skills)
                            ? savedSlot.skills
                            : (typeof savedSlot.skill === 'string' ? [savedSlot.skill, null] : [null, null]);
                        for (let k = 0; k < 2; k++) {
                            if (!unlocked || (k === 1 && !secondUnlocked)) continue;
                            const sid = rawSkills[k];
                            if (typeof sid === 'string' && findTowerSkill(sid) && !usedSkills.has(sid)) {
                                fresh.towers.slots[i].skills[k] = sid;
                                usedSkills.add(sid);
                            }
                        }
                    }
                }
            }
            if (data.towers.skills && typeof data.towers.skills === 'object') {
                for (const s of TOWER_SKILLS) {
                    const savedSkill = data.towers.skills[s.id];
                    if (savedSkill && typeof savedSkill === 'object') {
                        const unlocked = Boolean(savedSkill.unlocked);
                        const lvl = Number.isFinite(savedSkill.level)
                            ? clamp(Math.floor(savedSkill.level), unlocked ? 1 : 0, s.max)
                            : (unlocked ? 1 : 0);
                        fresh.towers.skills[s.id] = { unlocked, level: lvl };
                    }
                }
            }
        }
        if (data && data.factory) {
            fresh.factory = sanitizeFactoryState(data.factory);
        }
    } catch (e) {
        // Storage unavailable or corrupted: fall back to a fresh profile.
    }
    return fresh;
}

function saveMeta() {
    try {
        localStorage.setItem(activeMetaKey(testingMode), JSON.stringify(meta));
    } catch (e) {
        // Storage unavailable (private mode, etc.). Progress stays in memory.
    }
}

const PREFS_KEY = 'neonWall.prefs.v1';

function loadPrefs() {
    const defaults = { screenShake: true, aimGuide: true };
    try {
        const raw = localStorage.getItem(PREFS_KEY);
        if (!raw) return defaults;
        const parsed = JSON.parse(raw);
        return {
            screenShake: parsed.screenShake !== false,
            aimGuide: parsed.aimGuide !== false
        };
    } catch (e) {
        return defaults;
    }
}

let prefs = loadPrefs();

function savePrefs() {
    try {
        localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch (e) {
        // Ignore storage errors.
    }
}

function syncPreferenceToggles() {
    if (els.toggleTesting) els.toggleTesting.checked = testingMode;
    if (els.toggleTestingSettings) els.toggleTestingSettings.checked = testingMode;
    if (els.toggleShake) els.toggleShake.checked = prefs.screenShake;
    if (els.toggleAimGuide) els.toggleAimGuide.checked = prefs.aimGuide;
}

let meta = loadMeta(testingMode);

function setTestingMode(enabled) {
    testingMode = Boolean(enabled);
    try {
        localStorage.setItem(TESTING_MODE_KEY, String(testingMode));
    } catch (e) {
        // Ignore storage errors.
    }
    activeTowerPicker = null;
    resetConfirmArmed = false;
    resetFactoryDraft();
    meta = loadMeta(testingMode);
    syncPreferenceToggles();
    applyBaseStats();
    updateHUD();
    refreshCores();
    if (state === STATE.SHOP) renderShop();
    if (state === STATE.TOWERS) renderTowers();
    if (state === STATE.FACTORY) renderFactory();
    if (state === STATE.SETTINGS) renderSettingsView();
}

function metaLevel(id) {
    return meta.upgrades[id] || 0;
}

function metaCostAt(upgrade, level) {
    if (upgrade.costMult) {
        return Math.round(upgrade.baseCost * Math.pow(upgrade.costMult, level));
    }
    const growth = upgrade.costGrowth || 1;
    const step = upgrade.stepCost || 0;
    return Math.round(upgrade.baseCost * Math.pow(growth, level) + step * level);
}

function bulkPurchaseInfo(upgrade, mode) {
    const level = metaLevel(upgrade.id);
    const remaining = upgrade.max - level;
    if (remaining <= 0) {
        return { count: 0, cost: 0, maxed: true, affordable: false };
    }

    if (mode === 'max') {
        let count = 0;
        let total = 0;
        for (let i = 0; i < remaining; i++) {
            const c = metaCostAt(upgrade, level + i);
            if (total + c <= meta.cores) {
                total += c;
                count += 1;
            } else {
                break;
            }
        }
        if (count === 0) {
            return { count: 1, cost: metaCostAt(upgrade, level), maxed: false, affordable: false };
        }
        return { count, cost: total, maxed: false, affordable: true };
    }

    const target = mode === '10' ? Math.min(10, remaining) : 1;
    let total = 0;
    for (let i = 0; i < target; i++) {
        total += metaCostAt(upgrade, level + i);
    }
    return { count: target, cost: total, maxed: false, affordable: meta.cores >= total };
}

function refreshCores() {
    if (els.menuCores) els.menuCores.textContent = meta.cores.toLocaleString();
    if (els.shopCores) els.shopCores.textContent = meta.cores.toLocaleString();
    if (els.towersCores) els.towersCores.textContent = meta.cores.toLocaleString();
    if (els.factoryCores) els.factoryCores.textContent = meta.cores.toLocaleString();
    if (els.coresText) els.coresText.textContent = `◈ ${meta.cores.toLocaleString()}`;
    refreshFactoryHeader();
}

function grantWaveCores() {
    const bounty = 1 + 0.01 * metaLevel('scavenger');
    const earned = Math.round((2 + Math.floor(wave * 0.5)) * bounty);
    meta.cores += earned;
    runCores += earned;
    saveMeta();
    refreshCores();
    return earned;
}

function applyBaseStats() {
    player.damage = BASE_DAMAGE * (1 + 0.02 * metaLevel('damage'));
    player.fireInterval = BASE_FIRE_INTERVAL / (1 + 0.01 * metaLevel('firerate'));
    player.pulseSpeed = BASE_PULSE_SPEED * (1 + 0.005 * metaLevel('arrows'));
    player.pierce = metaLevel('pierce');
    player.multishot = 1 + metaLevel('multishot');
    player.spread = 0.07;
    player.regen = 0.25 * metaLevel('regen');
    player.cooldown = Math.min(0.3, player.fireInterval);

    wall.max = Math.round(START_WALL_HP * (1 + 0.02 * metaLevel('wall')));
    wall.health = wall.max;
}

function renderShop() {
    refreshCores();
    els.shopGrid.innerHTML = '';

    for (const btn of els.buyModeBtns) {
        btn.classList.toggle('active', btn.dataset.buyMode === buyMode);
    }

    for (const upgrade of META_UPGRADES) {
        const level = metaLevel(upgrade.id);
        const info = bulkPurchaseInfo(upgrade, buyMode);
        const pct = Math.min(100, (level / upgrade.max) * 100);
        const disabled = info.maxed || !info.affordable;

        const card = document.createElement('div');
        card.className = 'shop-card';
        card.dataset.id = upgrade.id;
        card.setAttribute('role', 'button');
        card.tabIndex = disabled ? -1 : 0;
        if (info.maxed) card.classList.add('maxed');
        else if (!info.affordable) card.classList.add('is-poor');
        if (disabled) card.classList.add('is-disabled');

        const costLabel = info.maxed
            ? 'MAX'
            : `${info.count > 1 ? `+${info.count} · ` : ''}◈ ${info.cost.toLocaleString()}`;

        card.innerHTML = `
            <span class="shop-card-top">
                <span class="shop-icon">${upgrade.icon}</span>
                <span class="shop-card-right">
                    <span class="shop-lvl">LVL ${level.toLocaleString()} / ${upgrade.max.toLocaleString()}</span>
                    <button type="button" class="shop-info-btn" aria-label="Details for ${upgrade.name}" title="Upgrade info">i</button>
                </span>
            </span>
            <span class="shop-name">${upgrade.name}</span>
            <span class="shop-desc">${upgrade.blurb}</span>
            <span class="shop-stat">${upgrade.stat(level)}</span>
            <span class="shop-meta">
                <span class="shop-progress" aria-label="Level ${level} of ${upgrade.max}">
                    <span class="shop-progress-fill" style="width: ${pct}%"></span>
                </span>
                <span class="shop-cost">${costLabel}</span>
            </span>
        `;
        card.setAttribute('aria-label', info.maxed
            ? `${upgrade.name}, maxed`
            : `Buy ${info.count} level${info.count > 1 ? 's' : ''} of ${upgrade.name} for ${info.cost} cores`);
        card.setAttribute('aria-disabled', String(disabled));

        const infoBtn = card.querySelector('.shop-info-btn');
        infoBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            openUpgradeInfo(upgrade);
        });

        if (!disabled) {
            card.addEventListener('click', () => buyMetaUpgrade(upgrade));
            card.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    buyMetaUpgrade(upgrade);
                }
            });
        }
        els.shopGrid.appendChild(card);
    }
}

function openUpgradeInfo(upgrade) {
    const level = metaLevel(upgrade.id);
    els.infoIcon.textContent = upgrade.icon;
    els.infoTitle.textContent = upgrade.name.toUpperCase();
    els.infoDesc.textContent = upgrade.details;
    els.infoIncrement.textContent = upgrade.increment;
    els.infoCurrent.textContent = `LVL ${level.toLocaleString()} — ${upgrade.stat(level)}`;
    els.infoMax.textContent = upgrade.max.toLocaleString();
    els.infoCapEffect.textContent = upgrade.stat(upgrade.max);
    showOverlay(els.infoOverlay);
}

function closeUpgradeInfo() {
    els.infoOverlay.classList.add('hidden');
}

function buyMetaUpgrade(upgrade) {
    const info = bulkPurchaseInfo(upgrade, buyMode);
    if (info.maxed || !info.affordable || info.count <= 0) return;

    meta.cores -= info.cost;
    meta.upgrades[upgrade.id] = metaLevel(upgrade.id) + info.count;
    saveMeta();

    renderShop();
    const card = els.shopGrid.querySelector(`[data-id="${upgrade.id}"]`);
    if (card) card.classList.add('bought');
}

// ---------- Skill Towers Hub ----------
function towerSkillUpgradeCost(skill, level) {
    return Math.round(skill.baseCost * Math.pow(skill.costGrowth, level) + skill.stepCost * level);
}

function towerSkillBulkPurchaseInfo(skill, mode) {
    const skState = meta.towers.skills[skill.id];
    const level = skState && skState.unlocked ? skState.level : 0;
    const remaining = skill.max - level;
    if (remaining <= 0) {
        return { count: 0, cost: 0, maxed: true, affordable: false };
    }

    if (mode === 'max') {
        let count = 0;
        let total = 0;
        for (let i = 0; i < remaining; i++) {
            const c = towerSkillUpgradeCost(skill, level + i);
            if (total + c <= meta.cores) {
                total += c;
                count += 1;
            } else {
                break;
            }
        }
        if (count === 0) {
            return { count: 1, cost: towerSkillUpgradeCost(skill, level), maxed: false, affordable: false };
        }
        return { count, cost: total, maxed: false, affordable: true };
    }

    const target = mode === '10' ? Math.min(10, remaining) : 1;
    let total = 0;
    for (let i = 0; i < target; i++) {
        total += towerSkillUpgradeCost(skill, level + i);
    }
    return { count: target, cost: total, maxed: false, affordable: meta.cores >= total };
}

let activeTowerPicker = null;

function findSkillEquipment(skillId) {
    for (let i = 0; i < meta.towers.slots.length; i++) {
        const slot = meta.towers.slots[i];
        if (!slot.unlocked) continue;
        for (let k = 0; k < 2; k++) {
            if (k === 1 && !slot.secondSlotUnlocked) continue;
            if (slot.skills[k] === skillId) {
                return { towerIndex: i, socketIndex: k };
            }
        }
    }
    return null;
}

function renderTowers() {
    refreshCores();
    els.towerSlotsGrid.innerHTML = '';
    els.towerSkillsGrid.innerHTML = '';

    for (const btn of els.buyModeBtns) {
        btn.classList.toggle('active', btn.dataset.buyMode === buyMode);
    }

    if (activeTowerPicker) {
        const pickedSlot = meta.towers.slots[activeTowerPicker.towerIndex];
        const socketValid = activeTowerPicker.socketIndex === 0 || (pickedSlot && pickedSlot.secondSlotUnlocked);
        if (!pickedSlot || !pickedSlot.unlocked || !socketValid) {
            activeTowerPicker = null;
        }
    }

    const unlockedSkills = TOWER_SKILLS.filter(s => meta.towers.skills[s.id]?.unlocked);

    // 1. Render the 3 wall tower spots
    for (const slotDef of TOWER_SLOTS) {
        const slotState = meta.towers.slots[slotDef.id];
        const equippedSkills = [
            slotState.skills[0] ? findTowerSkill(slotState.skills[0]) : null,
            (slotState.secondSlotUnlocked && slotState.skills[1]) ? findTowerSkill(slotState.skills[1]) : null
        ];
        const equippedCount = equippedSkills.filter(Boolean).length;
        const maxSlots = slotState.secondSlotUnlocked ? 2 : 1;

        const card = document.createElement('div');
        card.className = 'tower-slot-card';
        if (slotState.unlocked) card.classList.add('unlocked');
        if (equippedCount > 0) card.classList.add('equipped');

        const badgeText = !slotState.unlocked
            ? 'Locked'
            : (equippedCount > 0 ? `Armed ${equippedCount}/${maxSlots}` : `Empty 0/${maxSlots}`);

        const descText = !slotState.unlocked
            ? `Unlock this wall mount with 1 skill slot at the ${slotDef.posLabel.toLowerCase()}.`
            : (equippedCount > 0
                ? 'Tap an equipped skill icon to unequip, or tap an empty slot to assign a skill.'
                : 'Tap a skill slot icon below to equip an unlocked power.');

        card.innerHTML = `
            <div class="tower-slot-header">
                <span class="tower-slot-pos">SPOT ${slotDef.id + 1} · ${slotDef.posLabel.toUpperCase()}</span>
                <span class="tower-slot-badge ${slotState.unlocked ? 'active' : ''}">${badgeText}</span>
            </div>
            <div class="tower-slot-name">${slotDef.name}</div>
            <div class="tower-slot-desc">${descText}</div>
            <div class="tower-equip-row"></div>
        `;

        const actionRow = card.querySelector('.tower-equip-row');

        if (!slotState.unlocked) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'tower-action-btn';
            btn.textContent = `Unlock Tower · ◈ ${slotDef.unlockCost.toLocaleString()}`;
            btn.disabled = meta.cores < slotDef.unlockCost;
            btn.addEventListener('click', () => unlockTowerSlot(slotDef));
            actionRow.appendChild(btn);
        } else {
            const socketsRow = document.createElement('div');
            socketsRow.className = 'tower-sockets';

            for (let socketIdx = 0; socketIdx < 2; socketIdx++) {
                const socketUnlocked = socketIdx === 0 || slotState.secondSlotUnlocked;
                const skill = equippedSkills[socketIdx];

                if (!socketUnlocked) {
                    const lockBtn = document.createElement('button');
                    lockBtn.type = 'button';
                    lockBtn.className = 'tower-socket is-locked';
                    lockBtn.disabled = meta.cores < slotDef.secondSlotCost;
                    lockBtn.innerHTML = `
                        <span class="tower-socket-icon" aria-hidden="true">🔒</span>
                        <span class="tower-socket-name">Slot 2 Locked</span>
                        <span class="tower-socket-hint">Unlock · ◈ ${slotDef.secondSlotCost.toLocaleString()}</span>
                    `;
                    lockBtn.addEventListener('click', () => unlockTowerSecondSlot(slotDef));
                    socketsRow.appendChild(lockBtn);
                } else if (skill) {
                    const eqBtn = document.createElement('button');
                    eqBtn.type = 'button';
                    eqBtn.className = 'tower-socket is-equipped';
                    eqBtn.style.setProperty('--skill-color', skill.color);
                    eqBtn.setAttribute('aria-label', `Unequip ${skill.name} from ${slotDef.name} Slot ${socketIdx + 1}`);
                    eqBtn.innerHTML = `
                        <span class="tower-socket-icon">${skill.icon}</span>
                        <span class="tower-socket-name">${skill.name}</span>
                        <span class="tower-socket-hint">Tap to unequip</span>
                    `;
                    eqBtn.addEventListener('click', () => unequipTowerSocket(slotDef.id, socketIdx));
                    socketsRow.appendChild(eqBtn);
                } else {
                    const isPicking = Boolean(
                        activeTowerPicker &&
                        activeTowerPicker.towerIndex === slotDef.id &&
                        activeTowerPicker.socketIndex === socketIdx
                    );
                    const emptyBtn = document.createElement('button');
                    emptyBtn.type = 'button';
                    emptyBtn.className = `tower-socket is-empty${isPicking ? ' is-picking' : ''}`;
                    emptyBtn.disabled = unlockedSkills.length === 0;
                    emptyBtn.setAttribute('aria-label', `Equip skill in ${slotDef.name} Slot ${socketIdx + 1}`);
                    emptyBtn.innerHTML = `
                        <span class="tower-socket-icon">+</span>
                        <span class="tower-socket-name">Slot ${socketIdx + 1} Empty</span>
                        <span class="tower-socket-hint">${unlockedSkills.length > 0 ? (isPicking ? 'Choose below' : 'Tap to equip') : 'Unlock skill below'}</span>
                    `;
                    emptyBtn.addEventListener('click', () => {
                        if (isPicking) {
                            activeTowerPicker = null;
                        } else {
                            activeTowerPicker = { towerIndex: slotDef.id, socketIndex: socketIdx };
                        }
                        renderTowers();
                    });
                    socketsRow.appendChild(emptyBtn);
                }
            }

            actionRow.appendChild(socketsRow);

            if (activeTowerPicker && activeTowerPicker.towerIndex === slotDef.id) {
                const targetSocket = activeTowerPicker.socketIndex;
                const picker = document.createElement('div');
                picker.className = 'tower-skill-picker';
                picker.innerHTML = `
                    <div class="tower-picker-header">
                        <span class="tower-picker-title">Equip to Slot ${targetSocket + 1}</span>
                        <button type="button" class="tower-picker-close" aria-label="Close skill picker">✕</button>
                    </div>
                    <div class="tower-picker-grid"></div>
                `;
                picker.querySelector('.tower-picker-close').addEventListener('click', () => {
                    activeTowerPicker = null;
                    renderTowers();
                });

                const pickerGrid = picker.querySelector('.tower-picker-grid');
                for (const skill of unlockedSkills) {
                    const eq = findSkillEquipment(skill.id);
                    const chip = document.createElement('button');
                    chip.type = 'button';
                    chip.className = 'tower-picker-chip';
                    chip.style.setProperty('--skill-color', skill.color);
                    const locationNote = eq
                        ? `Move from ${TOWER_SLOTS[eq.towerIndex].name}`
                        : 'Available';
                    chip.innerHTML = `
                        <span class="tower-picker-chip-icon">${skill.icon}</span>
                        <span class="tower-picker-chip-name">${skill.name}</span>
                        <span class="tower-picker-chip-note">${locationNote}</span>
                    `;
                    chip.addEventListener('click', () => equipTowerSocket(slotDef.id, targetSocket, skill.id));
                    pickerGrid.appendChild(chip);
                }

                actionRow.appendChild(picker);
            }
        }

        els.towerSlotsGrid.appendChild(card);
    }

    // 2. Render tower skills
    for (const skill of TOWER_SKILLS) {
        const skState = meta.towers.skills[skill.id];
        const unlocked = skState && skState.unlocked;
        const level = unlocked ? skState.level : 0;
        const info = unlocked ? towerSkillBulkPurchaseInfo(skill, buyMode) : null;
        const maxed = unlocked && info.maxed;
        const eq = unlocked ? findSkillEquipment(skill.id) : null;

        const card = document.createElement('div');
        card.className = 'tower-skill-card';
        if (unlocked) card.classList.add('unlocked');

        const lvlText = unlocked
            ? `LVL ${level.toLocaleString()} / ${skill.max.toLocaleString()}`
            : 'LOCKED';

        const ownerHtml = eq
            ? `<div class="tower-skill-owner">Equipped: ${TOWER_SLOTS[eq.towerIndex].name} · Slot ${eq.socketIndex + 1}</div>`
            : '';

        card.innerHTML = `
            <span class="shop-card-top">
                <span class="skill-emblem" style="color:${skill.color}; border-color:${skill.color}; text-shadow: 0 0 12px ${skill.color};">${skill.icon}</span>
                <span class="shop-card-right">
                    <span class="shop-lvl">${lvlText}</span>
                    <button type="button" class="shop-info-btn" aria-label="Details for ${skill.name}" title="Skill info">i</button>
                </span>
            </span>
            <div class="shop-name">${skill.name}</div>
            ${ownerHtml}
            <div class="shop-desc">${skill.blurb}</div>
            <div class="shop-stat">${skill.stat(unlocked ? level : 1)}</div>
            <div class="tower-skill-footer"></div>
        `;

        card.querySelector('.shop-info-btn').addEventListener('click', () => openSkillInfo(skill));

        const footer = card.querySelector('.tower-skill-footer');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tower-action-btn';

        if (!unlocked) {
            btn.textContent = `Unlock Skill · ◈ ${skill.unlockCost.toLocaleString()}`;
            btn.disabled = meta.cores < skill.unlockCost;
            btn.addEventListener('click', () => unlockTowerSkill(skill));
        } else if (maxed) {
            btn.textContent = 'MAX LEVEL';
            btn.classList.add('is-maxed');
            btn.disabled = true;
        } else {
            btn.textContent = `Upgrade${info.count > 1 ? ` +${info.count}` : ''} · ◈ ${info.cost.toLocaleString()}`;
            btn.disabled = !info.affordable;
            btn.addEventListener('click', () => upgradeTowerSkill(skill));
        }
        footer.appendChild(btn);
        els.towerSkillsGrid.appendChild(card);
    }

    // Subtle preview card for future skills
    const soonCard = document.createElement('div');
    soonCard.className = 'tower-skill-card is-soon';
    soonCard.innerHTML = `
        <span class="shop-card-top">
            <span class="skill-emblem">✧</span>
            <span class="shop-lvl">COMING SOON</span>
        </span>
        <div class="shop-name">More Skill Powers</div>
        <div class="shop-desc">Additional elemental and tactical tower skills will be added here in future updates.</div>
    `;
    els.towerSkillsGrid.appendChild(soonCard);
}

function unlockTowerSlot(slotDef) {
    const slotState = meta.towers.slots[slotDef.id];
    if (!slotState || slotState.unlocked || meta.cores < slotDef.unlockCost) return;

    meta.cores -= slotDef.unlockCost;
    slotState.unlocked = true;
    // Auto-equip an unlocked skill into Slot 1 only if it isn't already assigned to another tower.
    const firstAvailable = TOWER_SKILLS.find(
        s => meta.towers.skills[s.id]?.unlocked && !findSkillEquipment(s.id)
    );
    if (firstAvailable && !slotState.skills[0]) {
        slotState.skills[0] = firstAvailable.id;
    }
    saveMeta();
    renderTowers();
}

function unlockTowerSecondSlot(slotDef) {
    const slotState = meta.towers.slots[slotDef.id];
    if (!slotState || !slotState.unlocked || slotState.secondSlotUnlocked || meta.cores < slotDef.secondSlotCost) return;

    meta.cores -= slotDef.secondSlotCost;
    slotState.secondSlotUnlocked = true;
    saveMeta();
    renderTowers();
}

function equipTowerSocket(towerIndex, socketIndex, skillId) {
    const slotState = meta.towers.slots[towerIndex];
    if (!slotState || !slotState.unlocked) return;
    if (socketIndex !== 0 && (socketIndex !== 1 || !slotState.secondSlotUnlocked)) return;
    if (!meta.towers.skills[skillId]?.unlocked) return;

    // Each skill can only be equipped on one skill tower at a time.
    for (let i = 0; i < meta.towers.slots.length; i++) {
        for (let k = 0; k < 2; k++) {
            if (meta.towers.slots[i].skills[k] === skillId) {
                meta.towers.slots[i].skills[k] = null;
            }
        }
    }
    slotState.skills[socketIndex] = skillId;
    activeTowerPicker = null;
    saveMeta();
    renderTowers();
}

function unequipTowerSocket(towerIndex, socketIndex) {
    const slotState = meta.towers.slots[towerIndex];
    if (!slotState || !slotState.unlocked) return;
    if (socketIndex !== 0 && socketIndex !== 1) return;

    slotState.skills[socketIndex] = null;
    activeTowerPicker = null;
    saveMeta();
    renderTowers();
}

function unlockTowerSkill(skill) {
    const skState = meta.towers.skills[skill.id];
    if (!skState || skState.unlocked || meta.cores < skill.unlockCost) return;

    meta.cores -= skill.unlockCost;
    skState.unlocked = true;
    skState.level = 1;
    // Auto-equip onto the first unlocked empty socket so the skill is immediately active.
    if (!findSkillEquipment(skill.id)) {
        for (const slot of meta.towers.slots) {
            if (!slot.unlocked) continue;
            if (!slot.skills[0]) {
                slot.skills[0] = skill.id;
                break;
            }
            if (slot.secondSlotUnlocked && !slot.skills[1]) {
                slot.skills[1] = skill.id;
                break;
            }
        }
    }
    saveMeta();
    renderTowers();
}

function upgradeTowerSkill(skill) {
    const skState = meta.towers.skills[skill.id];
    if (!skState || !skState.unlocked) return;
    const info = towerSkillBulkPurchaseInfo(skill, buyMode);
    if (info.maxed || !info.affordable || info.count <= 0) return;

    meta.cores -= info.cost;
    skState.level += info.count;
    saveMeta();
    renderTowers();
}

function openSkillInfo(skill) {
    const skState = meta.towers.skills[skill.id];
    const unlocked = skState && skState.unlocked;
    const lvl = unlocked ? skState.level : 0;
    els.infoIcon.textContent = skill.icon;
    els.infoTitle.textContent = skill.name.toUpperCase();
    els.infoDesc.textContent = skill.details;
    els.infoIncrement.textContent = skill.increment;
    els.infoCurrent.textContent = unlocked
        ? `LVL ${lvl.toLocaleString()} — ${skill.stat(lvl)}`
        : `Locked — Base: ${skill.stat(1)}`;
    els.infoMax.textContent = skill.max.toLocaleString();
    els.infoCapEffect.textContent = skill.stat(skill.max);
    showOverlay(els.infoOverlay);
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

function fireBurst() {
    const shot = consumeNextFactoryShot(meta.factory);
    const n = player.multishot;
    const start = aimAngle - player.spread * (n - 1) / 2;

    let shotDamage = player.damage;
    let shotPierce = player.pierce;
    let nextInterval = player.fireInterval;
    let shotSource = 'plasma';
    let shotColor = null;
    let areaRadius = 0;
    let areaDamage = 0;
    let controlSlow = 0;
    let signatures = null;

    if (shot) {
        const { totals, signatures: sigs, dominantSystem } = shot.computed;
        const domSys = findSystem(dominantSystem) || STAR_SYSTEMS[0];
        const damageMult = 1 + 0.14 * totals.damage + 0.12 * (sigs.power || 0);
        const rateMult = 1 + 0.11 * totals.rate;
        shotDamage = player.damage * damageMult;
        nextInterval = Math.max(0.09, player.fireInterval / rateMult);
        shotPierce = player.pierce + Math.floor(totals.pierce * 0.65);
        areaRadius = totals.area > 0 ? 34 + totals.area * 12 : 0;
        areaDamage = areaRadius > 0 ? shotDamage * Math.min(0.85, 0.35 + totals.area * 0.08) : 0;
        controlSlow = totals.control > 0 ? Math.min(0.65, 0.18 + totals.control * 0.09) : 0;
        shotSource = 'factory';
        shotColor = domSys.id === 'black' ? '#c084fc' : domSys.color;
        signatures = sigs;
    }

    for (let i = 0; i < n; i++) {
        const a = start + player.spread * i;
        const sx = origin.x + Math.cos(a) * 20;
        const sy = origin.y + Math.sin(a) * 20;
        pulses.push({
            x: sx,
            y: sy,
            px: sx,
            py: sy,
            vx: Math.cos(a) * player.pulseSpeed,
            vy: Math.sin(a) * player.pulseSpeed,
            damage: shotDamage,
            pierce: shotPierce,
            source: shotSource,
            color: shotColor,
            areaRadius,
            areaDamage,
            controlSlow,
            signatures,
            isFragment: false,
            hit: new Set(),
            life: PULSE_LIFETIME,
            dead: false
        });
    }

    // Muzzle sparks
    const sparkColor = shotColor || '#8ff8ff';
    for (let i = 0; i < 3; i++) {
        spawnParticle(
            origin.x + Math.cos(aimAngle) * 16,
            origin.y + Math.sin(aimAngle) * 16,
            sparkColor,
            90,
            2 + Math.random() * 2
        );
    }

    if (shot) updateHUD();
    return nextInterval;
}

// ---------- Enemies ----------
function makeEnemy(typeKey, waveNum) {
    const t = ENEMY_TYPES[typeKey];
    const hpScale = 1 + 0.20 * (waveNum - 1);
    const speedScale = Math.min(1.9, 1 + 0.035 * (waveNum - 1));
    const dmgScale = 1 + 0.12 * (waveNum - 1);
    const shieldVal = (t.shield || 0) * hpScale;
    const minStop = Math.max(wallW + 185, W * 0.34);
    const maxStop = Math.max(minStop + 50, Math.min(W - 95, W * 0.56));
    const stopX = t.ranged ? rand(minStop, maxStop) : (wallW + ATTACK_GAP + t.radius);

    return {
        type: typeKey,
        shape: t.shape,
        color: t.color,
        x: W + t.radius + rand(20, 140),
        y: rand(96, Math.max(110, H - 60)),
        radius: t.radius,
        hp: t.hp * hpScale,
        maxHp: t.hp * hpScale,
        shield: shieldVal,
        maxShield: shieldVal,
        speed: t.speed * speedScale,
        damage: t.damage * dmgScale,
        attackInterval: t.attackInterval,
        attackTimer: t.ranged ? 0.65 : 0.45,
        ranged: Boolean(t.ranged),
        explodesOnWall: Boolean(t.explodesOnWall),
        stopX,
        points: t.points,
        cores: t.cores,
        rot: rand(0, Math.PI * 2),
        spin: rand(-0.5, 0.5),
        wobble: rand(0, Math.PI * 2),
        hitFlash: 0,
        coreBonus: 0,
        slowed: 0,
        burnTime: 0,
        burnDps: 0,
        burnTick: 0,
        armorBreak: 0,
        armorBreakTime: 0,
        factorySlow: 0,
        factorySlowTime: 0,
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
        if (n >= 4 && r < 0.16) {
            type = 'shielded';
        } else if (n >= 3 && r < 0.32) {
            type = 'shooter';
        } else if (n >= 3 && r < 0.45) {
            type = 'tank';
        } else if (n >= 2 && r < 0.61) {
            type = 'bomber';
        } else if (n >= 2 && r < 0.84) {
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

function spawnCoreDrop(enemy) {
    const bounty = 1 + 0.01 * metaLevel('scavenger');
    const markMult = 1 + (enemy.coreBonus || 0);
    const waveScale = 1 + 0.04 * (wave - 1);
    const exact = enemy.cores * waveScale * bounty * markMult + coreCarry;
    const total = Math.max(1, Math.floor(exact));
    coreCarry = Math.max(0, exact - total);

    const crystalCount = total <= 2 ? 1 : Math.min(6, Math.ceil(total / 2));
    let remaining = total;

    for (let i = 0; i < crystalCount; i++) {
        const left = crystalCount - i;
        const val = i === crystalCount - 1 ? remaining : Math.max(1, Math.round(remaining / left));
        remaining -= val;
        if (val <= 0) continue;

        coreDrops.push({
            x: enemy.x,
            y: enemy.y,
            vx: rand(-95, 95),
            vy: rand(-115, 65),
            value: val,
            age: 0,
            collectDelay: rand(0.32, 0.55),
            magnetized: false,
            collected: false,
            pulse: rand(0, Math.PI * 2)
        });
    }
}

function collectCoreDrop(drop, showAtDrop = false) {
    if (drop.collected) return;
    drop.collected = true;
    meta.cores += drop.value;
    runCores += drop.value;
    saveMeta();
    refreshCores();

    floatingTexts.push({
        x: showAtDrop ? drop.x : origin.x + 22,
        y: showAtDrop ? drop.y - 8 : origin.y - 16 + rand(-10, 10),
        text: `+${drop.value} ◈`,
        life: 0.75,
        maxLife: 0.75
    });
}

function collectAllCoreDrops() {
    for (const d of coreDrops) {
        if (!d.collected) collectCoreDrop(d, true);
    }
    coreDrops = [];
}

function updateCoreDrops(dt) {
    for (const d of coreDrops) {
        if (d.collected) continue;
        d.age += dt;
        d.pulse += dt * 6;

        const cursorDist = mouse.active ? Math.hypot(mouse.x - d.x, mouse.y - d.y) : Infinity;
        if (d.age >= d.collectDelay || cursorDist < 90) {
            d.magnetized = true;
        }

        if (d.magnetized) {
            const dx = origin.x - d.x;
            const dy = origin.y - d.y;
            const dist = Math.hypot(dx, dy) || 1;
            const speed = 640 + d.age * 420;
            d.x += (dx / dist) * speed * dt;
            d.y += (dy / dist) * speed * dt;

            if (dist <= 22) {
                collectCoreDrop(d, false);
            }
        } else {
            d.x = clamp(d.x + d.vx * dt, wallW + 24, W - 24);
            d.y = clamp(d.y + d.vy * dt, 80, H - 36);
            d.vx *= 0.91;
            d.vy *= 0.91;
        }
    }
    coreDrops = coreDrops.filter(d => !d.collected);

    for (const ft of floatingTexts) {
        ft.y -= 38 * dt;
        ft.life -= dt;
    }
    floatingTexts = floatingTexts.filter(ft => ft.life > 0);
}

function hitEnemy(enemy, damage, source = 'plasma', shieldMult = 1) {
    if (enemy.dead || damage <= 0) return;
    const boostedDamage = damage * (1 + (enemy.armorBreak || 0));
    let actualDealt = 0;

    let rem = boostedDamage;
    if (enemy.shield > 0) {
        const shieldHit = boostedDamage * shieldMult;
        const absorbed = Math.min(enemy.shield, shieldHit);
        enemy.shield -= absorbed;
        actualDealt += absorbed;
        rem = Math.max(0, boostedDamage - absorbed / shieldMult);
        if (enemy.shield <= 0) {
            spawnParticleBurst(enemy.x, enemy.y, '#4dd2ff', 14, 190);
        } else {
            spawnParticleBurst(enemy.x, enemy.y, '#4dd2ff', 3, 110);
        }
    }
    if (rem > 0) {
        actualDealt += Math.min(Math.max(0, enemy.hp), rem);
        enemy.hp -= rem;
    }

    if (actualDealt > 0) {
        runDamage.total += actualDealt;
        runDamage.peakHit = Math.max(runDamage.peakHit, actualDealt);
        runDamage.sources[source] = (runDamage.sources[source] || 0) + actualDealt;
    }

    enemy.hitFlash = 0.12;

    if (enemy.hp <= 0) {
        enemy.dead = true;
        kills += 1;
        spawnParticleBurst(enemy.x, enemy.y, enemy.color, enemy.type === 'boss' ? 40 : 16, 230);
        spawnCoreDrop(enemy);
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
function startNextWave(subText = '') {
    wave += 1;
    spawnQueue = buildWave(wave);
    spawnIndex = 0;
    waveTimer = 0;
    waveClearTimer = 0;
    showBanner(`WAVE ${wave}`, subText);
    updateHUD();
}

function completeWave() {
    const clearedWave = wave;
    collectAllCoreDrops();
    const waveBonus = grantWaveCores();
    startNextWave(`WAVE ${clearedWave} CLEARED · +${waveBonus} ◈ BONUS`);
}

function beginGame() {
    wave = 0;
    kills = 0;
    runCores = 0;
    runTime = 0;
    coreCarry = 0;
    runDamage = { total: 0, peakHit: 0, sources: { plasma: 0 } };
    enemies = [];
    pulses = [];
    enemyProjectiles = [];
    particles = [];
    coreDrops = [];
    floatingTexts = [];
    towerProjectiles = [];
    explosions = [];
    lightningBolts = [];
    slowZones = [];
    laserBeams = [];
    for (let i = 0; i < towerRuntime.length; i++) {
        towerRuntime[i].cooldowns = [0.4 + i * 0.25, 0.65 + i * 0.25];
        towerRuntime[i].angle = 0;
    }
    shake = 0;
    flash = 0;
    bannerTimer = 0;
    bannerSubText = '';
    hudClock = 0;

    applyBaseStats();

    document.body.classList.remove('in-menu');
    hideOverlays();
    els.hint.style.display = 'block';
    state = STATE.PLAYING;
    startNextWave();
}

function formatDuration(seconds) {
    const total = Math.max(0, Math.floor(seconds));
    const hrs = Math.floor(total / 3600);
    const mins = Math.floor((total % 3600) / 60);
    const secs = total % 60;
    const mm = String(mins).padStart(2, '0');
    const ss = String(secs).padStart(2, '0');
    return hrs > 0 ? `${hrs}:${mm}:${ss}` : `${mm}:${ss}`;
}

function formatRate(val) {
    if (!Number.isFinite(val) || val <= 0) return '0.0';
    if (val >= 1000) return Math.round(val).toLocaleString();
    if (val >= 100) return val.toFixed(0);
    return val.toFixed(1);
}

function damageSourceMeta(key) {
    if (key === 'plasma') {
        return { name: 'Plasma Pulses', color: '#00f0ff' };
    }
    if (key === 'factory') {
        return { name: 'Factory Rounds', color: '#ff9f43' };
    }
    const skill = findTowerSkill(key);
    if (skill) {
        return { name: skill.name, color: skill.color };
    }
    return { name: key, color: '#ff8b3d' };
}

function renderDamagePie() {
    const keys = new Set(['plasma', ...Object.keys(runDamage.sources)]);
    if ((runDamage.sources.factory || 0) > 0 || totalMagazineStock(meta.factory) > 0 || meta.factory.blueprints.length > 0) {
        keys.add('factory');
    }
    for (const slot of meta.towers.slots) {
        if (!slot.unlocked) continue;
        if (slot.skills[0]) keys.add(slot.skills[0]);
        if (slot.secondSlotUnlocked && slot.skills[1]) keys.add(slot.skills[1]);
    }

    const entries = Array.from(keys)
        .map((key) => {
            const info = damageSourceMeta(key);
            const dmg = runDamage.sources[key] || 0;
            return { key, name: info.name, color: info.color, dmg };
        })
        .sort((a, b) => b.dmg - a.dmg);

    const total = runDamage.total;
    const positive = entries.filter(e => e.dmg > 0);
    const cx = 80;
    const cy = 80;
    const r = 68;

    let svgMarkup = '';
    if (total <= 0 || positive.length === 0) {
        svgMarkup = `
            <circle cx="${cx}" cy="${cy}" r="${r}" fill="rgba(0, 240, 255, 0.06)" stroke="rgba(0, 240, 255, 0.28)" stroke-width="2" stroke-dasharray="5 5"></circle>
            <text x="${cx}" y="${cy + 4}" text-anchor="middle" fill="#6f8aa6" font-family="Orbitron, sans-serif" font-size="11" letter-spacing="1.2">NO DAMAGE</text>
        `;
    } else if (positive.length === 1) {
        svgMarkup = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${positive[0].color}" stroke="#090f1a" stroke-width="2"></circle>`;
    } else {
        let angle = -Math.PI / 2;
        for (const entry of positive) {
            const sliceAngle = (entry.dmg / total) * Math.PI * 2;
            const endAngle = angle + sliceAngle;
            const x1 = cx + r * Math.cos(angle);
            const y1 = cy + r * Math.sin(angle);
            const x2 = cx + r * Math.cos(endAngle);
            const y2 = cy + r * Math.sin(endAngle);
            const largeArc = sliceAngle > Math.PI ? 1 : 0;
            svgMarkup += `<path d="M ${cx} ${cy} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z" fill="${entry.color}" stroke="#090f1a" stroke-width="2"></path>`;
            angle = endAngle;
        }
    }
    els.damagePieSvg.innerHTML = svgMarkup;

    els.damageLegend.innerHTML = '';
    for (const entry of entries) {
        const pct = total > 0 ? (entry.dmg / total) * 100 : 0;
        const row = document.createElement('div');
        row.className = 'damage-legend-row';
        row.innerHTML = `
            <span class="damage-legend-left">
                <span class="damage-swatch" style="background:${entry.color}; box-shadow: 0 0 8px ${entry.color};"></span>
                <span class="damage-source-name">${entry.name}</span>
            </span>
            <span class="damage-source-val">${Math.round(entry.dmg).toLocaleString()} (${pct.toFixed(1)}%)</span>
        `;
        els.damageLegend.appendChild(row);
    }
}

function endRound(endedFromPause = false) {
    if (state !== STATE.PLAYING && state !== STATE.PAUSED) return;
    hideOverlays();
    state = STATE.GAMEOVER;
    collectAllCoreDrops();

    if (endedFromPause) {
        els.gameoverTitle.textContent = 'ROUND ENDED';
        els.gameoverTitle.classList.remove('danger');
        els.gameoverSub.textContent = `Defense concluded on wave ${wave}.`;
    } else {
        els.gameoverTitle.textContent = 'WALL BREACHED';
        els.gameoverTitle.classList.add('danger');
        els.gameoverSub.textContent = `The horde broke through on wave ${wave}.`;
    }

    const minutes = runTime > 0 ? runTime / 60 : 0;
    const kpm = minutes > 0 ? kills / minutes : 0;
    const cpm = minutes > 0 ? runCores / minutes : 0;
    const dps = runTime > 0 ? runDamage.total / runTime : 0;

    els.statTime.textContent = formatDuration(runTime);
    els.statWaves.textContent = wave.toLocaleString();
    els.statCores.textContent = `+${runCores.toLocaleString()}`;
    els.statKills.textContent = kills.toLocaleString();
    els.statKpm.textContent = formatRate(kpm);
    els.statCpm.textContent = formatRate(cpm);
    els.statTotalDmg.textContent = Math.round(runDamage.total).toLocaleString();
    els.statDps.textContent = formatRate(dps);
    els.statPeakHit.textContent = Math.round(runDamage.peakHit).toLocaleString();

    renderDamagePie();
    showOverlay(els.gameover);
}

function gameOver() {
    endRound(false);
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
    collectAllCoreDrops();
    hideOverlays();

    state = STATE.MENU;
    enemies = [];
    pulses = [];
    enemyProjectiles = [];
    particles = [];
    coreDrops = [];
    floatingTexts = [];
    towerProjectiles = [];
    explosions = [];
    lightningBolts = [];
    slowZones = [];
    laserBeams = [];
    spawnQueue = [];
    spawnIndex = 0;
    waveClearTimer = 0;
    wave = 0;
    kills = 0;
    runCores = 0;
    runTime = 0;
    coreCarry = 0;
    runDamage = { total: 0, peakHit: 0, sources: { plasma: 0 } };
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
    closeUpgradeInfo();
    state = STATE.MENU;
    els.shop.classList.add('hidden');
    showOverlay(els.menu);
    refreshCores();
}

function openTowers() {
    if (state !== STATE.MENU) return;
    activeTowerPicker = null;
    state = STATE.TOWERS;
    els.menu.classList.add('hidden');
    showOverlay(els.towersOverlay);
    renderTowers();
}

function closeTowers() {
    if (state !== STATE.TOWERS) return;
    activeTowerPicker = null;
    closeUpgradeInfo();
    state = STATE.MENU;
    els.towersOverlay.classList.add('hidden');
    showOverlay(els.menu);
    refreshCores();
}

// ---------- Plasma Factory Hub ----------
let activeFactoryTab = 'systems';
let factorySaveClock = 0;
let factoryUiClock = 0;
const factoryDraft = {
    editingId: null,
    templateId: 'triad',
    selectedSystem: 'red',
    name: '',
    slots: ['red', 'red', 'red']
};

function resetFactoryDraft() {
    factoryDraft.editingId = null;
    factoryDraft.templateId = 'triad';
    factoryDraft.selectedSystem = 'red';
    factoryDraft.name = '';
    factoryDraft.slots = ['red', 'red', 'red'];
}

function refreshFactoryHeader() {
    const f = meta.factory;
    if (!f) return;
    const stock = totalMagazineStock(f);
    const cap = maxMagazineCapacity(f);

    if (els.factoryMagText) {
        els.factoryMagText.textContent = `${stock} / ${cap}`;
    }
    if (els.factoryTierLabel) {
        els.factoryTierLabel.textContent = `FACTORY T${f.tier} · HOME TIER ${FACTORY_CONFIG.homeStarTier}`;
    }
    if (els.btnFactoryTierUp) {
        const cost = factoryTierUpgradeCost(f.tier);
        if (f.tier >= FACTORY_CONFIG.maxFactoryTier) {
            els.btnFactoryTierUp.textContent = `Factory T${f.tier} MAX`;
            els.btnFactoryTierUp.disabled = true;
            els.btnFactoryTierUp.classList.add('is-maxed');
        } else {
            els.btnFactoryTierUp.textContent = `Factory T${f.tier + 1} · ◈ ${cost.toLocaleString()}`;
            els.btnFactoryTierUp.disabled = meta.cores < cost;
            els.btnFactoryTierUp.classList.remove('is-maxed');
        }
    }
    if (els.btnFactoryMagUp) {
        const magCost = magazineUpgradeCost(f.magLevel || 0);
        els.btnFactoryMagUp.textContent = `+${FACTORY_CONFIG.magazineCapStep} Mag · ◈ ${magCost.toLocaleString()}`;
        els.btnFactoryMagUp.disabled = meta.cores < magCost;
    }
}

function upgradeFactoryTier() {
    const f = meta.factory;
    if (f.tier >= FACTORY_CONFIG.maxFactoryTier) return;
    const cost = factoryTierUpgradeCost(f.tier);
    if (meta.cores < cost) return;
    meta.cores -= cost;
    f.tier += 1;
    saveMeta();
    refreshCores();
    updateHUD();
    renderFactory();
}

function upgradeFactoryMagazine() {
    const f = meta.factory;
    const cost = magazineUpgradeCost(f.magLevel || 0);
    if (meta.cores < cost) return;
    meta.cores -= cost;
    f.magLevel = (f.magLevel || 0) + 1;
    saveMeta();
    refreshCores();
    updateHUD();
    renderFactory();
}

function machineCycleProgress(machineId) {
    const f = meta.factory;
    if (machineId === 'collector') {
        const anyTapped = STAR_SYSTEMS.some(s => f.systems[s.id]?.tapped);
        if (!anyTapped) return 0;
        const speed = machineSpeedMultiplier(f.machines.collector || 1);
        return ((performance.now() * 0.08 * Math.min(8, speed)) % 100);
    }
    const def = FACTORY_MACHINES.find(m => m.id === machineId);
    if (!def) return 0;
    const interval = def.baseTime / machineSpeedMultiplier(f.machines[machineId] || 1);
    const t = f.timers[machineId] || 0;
    return clamp((t / Math.max(0.01, interval)) * 100, 0, 100);
}

function updateFactoryLiveUI() {
    if (!els.factoryBody || state !== STATE.FACTORY) return;
    refreshFactoryHeader();
    const f = meta.factory;
    const invCap = maxInventoryPerComponent(f.tier);

    for (let i = 0; i < STAR_SYSTEMS.length; i++) {
        const sys = STAR_SYSTEMS[i];
        const rawEl = els.factoryBody.querySelector(`[data-live-raw="${sys.id}"]`);
        const gasEl = els.factoryBody.querySelector(`[data-live-gas="${sys.id}"]`);
        const denseEl = els.factoryBody.querySelector(`[data-live-dense="${sys.id}"]`);
        const rateEl = els.factoryBody.querySelector(`[data-live-rate="${sys.id}"]`);
        if (rawEl) rawEl.textContent = `RAW ${Math.floor(f.raw[sys.id] || 0)}`;
        if (gasEl) gasEl.textContent = `GAS ${Math.floor(f.gas[sys.id] || 0)}`;
        if (denseEl) denseEl.textContent = `DENSE ${Number((f.dense[sys.id] || 0).toFixed(1))}`;
        if (rateEl) {
            const rate = systemHarvestRate(f, i);
            rateEl.textContent = rate > 0 ? `${rate.toFixed(1)}/s` : 'IDLE';
        }
    }

    for (const m of FACTORY_MACHINES) {
        const bar = els.factoryBody.querySelector(`[data-live-mbar="${m.id}"]`);
        if (bar) bar.style.width = `${machineCycleProgress(m.id).toFixed(1)}%`;
    }

    for (const bp of f.blueprints) {
        const stockEl = els.factoryBody.querySelector(`[data-live-bp-stock="${bp.id}"]`);
        const craftEl = els.factoryBody.querySelector(`[data-live-bp-craft="${bp.id}"]`);
        if (stockEl) stockEl.textContent = `Stock: ${bp.stock || 0}`;
        if (craftEl) craftEl.textContent = canAssembleBlueprint(f, bp) ? 'Assembler: Ready' : 'Assembler: Waiting parts';
    }

    for (const sys of STAR_SYSTEMS) {
        for (const sh of COMPONENT_SHAPES) {
            const k = componentKey(sh.id, sys.id);
            const cEl = els.factoryBody.querySelector(`[data-live-comp="${k}"]`);
            if (cEl) cEl.textContent = `${f.components[k] || 0} / ${invCap}`;
        }
    }

    const qEl = els.factoryBody.querySelector('[data-live-queue]');
    if (qEl) {
        qEl.textContent = `Queue: ${f.manualCraftQueue.length} · Max/Comp: ${invCap}`;
    }
}

function renderFactorySystemsTab() {
    const f = meta.factory;
    const center = 135;
    const ringR = 96;
    const coords = STAR_SYSTEMS.map((_, i) => {
        const a = -Math.PI / 2 + (i * Math.PI) / 3;
        return {
            x: center + Math.cos(a) * ringR,
            y: center + Math.sin(a) * ringR
        };
    });

    const svgLines = [];
    for (let i = 0; i < STAR_SYSTEMS.length; i++) {
        const sys = STAR_SYSTEMS[i];
        const nextIdx = (i + 1) % STAR_SYSTEMS.length;
        const nextSys = STAR_SYSTEMS[nextIdx];
        const p1 = coords[i];
        const p2 = coords[nextIdx];
        const tapped = Boolean(f.systems[sys.id]?.tapped);
        const bothTapped = tapped && Boolean(f.systems[nextSys.id]?.tapped);

        svgLines.push(`<line x1="${center}" y1="${center}" x2="${p1.x.toFixed(1)}" y2="${p1.y.toFixed(1)}" stroke="${tapped ? sys.color : 'rgba(120,160,190,0.22)'}" stroke-width="${tapped ? 2.2 : 1.2}" ${tapped ? '' : 'stroke-dasharray="4 4"'} />`);
        svgLines.push(`<line x1="${p1.x.toFixed(1)}" y1="${p1.y.toFixed(1)}" x2="${p2.x.toFixed(1)}" y2="${p2.y.toFixed(1)}" stroke="${bothTapped ? '#7dff5a' : 'rgba(120,160,190,0.18)'}" stroke-width="${bothTapped ? 2.4 : 1}" ${bothTapped ? '' : 'stroke-dasharray="3 4"'} />`);
    }

    const hexNodesHtml = STAR_SYSTEMS.map((sys, i) => {
        const st = f.systems[sys.id];
        const pos = coords[i];
        const cls = !st.unlocked ? 'is-locked' : (st.tapped ? 'is-tapped' : '');
        const status = !st.unlocked ? `◈ ${sys.unlockCost}` : (st.tapped ? 'TAPPED' : 'OFF');
        const fillStyle = sys.fillHex ? `--sys-fill:${sys.fillHex};` : '';
        return `
            <button type="button" class="hex-sys-node ${cls}" data-hex-sys="${sys.id}"
                style="left:${pos.x.toFixed(1)}px;top:${pos.y.toFixed(1)}px;--sys-color:${sys.color};--sys-glow:${sys.glow};${fillStyle}">
                <span class="hex-sys-dot"></span>
                <span class="hex-sys-name">${sys.name}</span>
                <span class="hex-sys-status">${status}</span>
            </button>
        `;
    }).join('');

    const systemCardsHtml = STAR_SYSTEMS.map((sys, i) => {
        const st = f.systems[sys.id];
        const adj = st.tapped ? adjacentTappedCount(f, i) : 0;
        const rate = systemHarvestRate(f, i);
        const adjBadge = adj > 0 ? `<span class="guide-stat-chip" style="color:#7dff5a;border-color:rgba(125,255,90,0.4);">+${adj * 15}% Adj</span>` : '';
        const statusTxt = !st.unlocked
            ? `Locked (◈ ${sys.unlockCost})`
            : (st.tapped ? `${rate.toFixed(1)}/s` : 'IDLE');
        return `
            <div class="sys-stock-card" style="border-color:${hexToRgba(sys.color, st.tapped ? 0.5 : 0.2)};">
                <div class="sys-stock-top">
                    <span class="sys-stock-name" style="color:${sys.id === 'black' ? '#d8b4fe' : sys.color};">${sys.name} (${sys.colorName})</span>
                    <div style="display:flex;align-items:center;gap:6px;">
                        ${adjBadge}
                        <span class="shop-lvl" data-live-rate="${sys.id}">${statusTxt}</span>
                    </div>
                </div>
                <div class="sys-stock-sig">+${sys.bonus} ${sys.boostedStat.toUpperCase()} · ${sys.signatureName}: ${sys.signatureDesc}</div>
                <div class="sys-stock-nums">
                    <span data-live-raw="${sys.id}">RAW ${Math.floor(f.raw[sys.id] || 0)}</span>
                    <span data-live-gas="${sys.id}">GAS ${Math.floor(f.gas[sys.id] || 0)}</span>
                    <span data-live-dense="${sys.id}">DENSE ${Number((f.dense[sys.id] || 0).toFixed(1))}</span>
                </div>
            </div>
        `;
    }).join('');

    const machinesHtml = FACTORY_MACHINES.map((m) => {
        const tier = f.machines[m.id] || 1;
        const speed = machineSpeedMultiplier(tier);
        const cost = machineUpgradeCost(m, tier);
        const maxed = tier >= FACTORY_CONFIG.maxMachineTier;
        const pct = machineCycleProgress(m.id);
        return `
            <div class="machine-card">
                <div class="machine-head">
                    <span class="machine-stage">${m.stage.toUpperCase()}</span>
                    <span class="machine-tier">TIER ${tier} / ${FACTORY_CONFIG.maxMachineTier}</span>
                </div>
                <div class="machine-name">${m.name}</div>
                <div class="machine-desc">${m.desc}</div>
                <div class="machine-speed">${speed.toLocaleString()}× Speed (2^${tier - 1})</div>
                <div class="machine-bar"><div class="machine-bar-fill" data-live-mbar="${m.id}" style="width:${pct.toFixed(1)}%"></div></div>
                <button type="button" class="tower-action-btn ${maxed ? 'is-maxed' : ''}" data-upgrade-machine="${m.id}" ${maxed || meta.cores < cost ? 'disabled' : ''}>
                    ${maxed ? 'MAX TIER' : `Upgrade · ◈ ${cost.toLocaleString()}`}
                </button>
            </div>
        `;
    }).join('');

    els.factoryBody.innerHTML = `
        <section class="factory-section">
            <div class="towers-section-header">
                <h3 class="towers-section-title">OUTER STAR HEX MAP (CLICK TO UNLOCK OR TAP SYSTEMS)</h3>
                <label class="testing-toggle settings-inline-toggle" title="Automatically forge components needed for saved blueprints">
                    <input id="factory-auto-craft" type="checkbox" ${f.autoCraft ? 'checked' : ''}>
                    <span class="toggle-track" aria-hidden="true"><span class="toggle-thumb"></span></span>
                    <span class="toggle-text">AUTO-CRAFT</span>
                </label>
            </div>
            <div class="hex-layout">
                <div class="hex-map-card">
                    <div class="hex-stage">
                        <svg class="hex-lines-svg" viewBox="0 0 270 270" aria-hidden="true">${svgLines.join('')}</svg>
                        <div class="hex-home-node">
                            <span class="hex-home-title">HOME</span>
                            <span class="hex-home-sub">TIER ${FACTORY_CONFIG.homeStarTier}</span>
                        </div>
                        ${hexNodesHtml}
                    </div>
                </div>
                <div class="hex-systems-list">${systemCardsHtml}</div>
            </div>
        </section>

        <section class="factory-section">
            <div class="towers-section-header">
                <h3 class="towers-section-title">4-STAGE REFINING &amp; SHAPING CHAIN</h3>
                <span class="shop-sub">Runs continuously in battle &amp; menus to fill your Wall Magazine (${totalMagazineStock(f)} / ${maxMagazineCapacity(f)})</span>
            </div>
            <div class="machine-grid">${machinesHtml}</div>
        </section>
    `;

    const autoCraftToggle = els.factoryBody.querySelector('#factory-auto-craft');
    if (autoCraftToggle) {
        autoCraftToggle.addEventListener('change', () => {
            meta.factory.autoCraft = autoCraftToggle.checked;
            saveMeta();
        });
    }

    for (const btn of els.factoryBody.querySelectorAll('[data-hex-sys]')) {
        btn.addEventListener('click', () => {
            const sysId = btn.dataset.hexSys;
            const sys = findSystem(sysId);
            const st = sys ? meta.factory.systems[sysId] : null;
            if (!sys || !st) return;
            if (!st.unlocked) {
                if (meta.cores < sys.unlockCost) return;
                meta.cores -= sys.unlockCost;
                st.unlocked = true;
                st.tapped = true;
            } else {
                st.tapped = !st.tapped;
            }
            saveMeta();
            refreshCores();
            renderFactory();
        });
    }

    for (const btn of els.factoryBody.querySelectorAll('[data-upgrade-machine]')) {
        btn.addEventListener('click', () => {
            const id = btn.dataset.upgradeMachine;
            const m = FACTORY_MACHINES.find(item => item.id === id);
            if (!m) return;
            const cur = meta.factory.machines[id] || 1;
            const cost = machineUpgradeCost(m, cur);
            if (cur >= FACTORY_CONFIG.maxMachineTier || meta.cores < cost) return;
            meta.cores -= cost;
            meta.factory.machines[id] = cur + 1;
            saveMeta();
            refreshCores();
            renderFactory();
        });
    }
}

function renderFactoryBlueprintsTab() {
    const f = meta.factory;
    const tpl = findTemplate(factoryDraft.templateId);
    while (factoryDraft.slots.length < tpl.slots.length) factoryDraft.slots.push(null);
    if (factoryDraft.slots.length > tpl.slots.length) factoryDraft.slots.length = tpl.slots.length;

    const slotObjs = tpl.slots.map((shapeId, idx) => {
        const sysId = factoryDraft.slots[idx];
        return sysId ? { shape: shapeId, system: sysId } : null;
    });
    const preview = computeBlueprintStats(slotObjs);
    const maxBps = maxBlueprintCount(f.tier);
    const canAddNew = factoryDraft.editingId || f.blueprints.length < maxBps;

    const tplButtonsHtml = FACTORY_TEMPLATES.map((t) => {
        const locked = t.minFactoryTier > f.tier;
        const active = t.id === tpl.id;
        return `
            <button type="button" class="palette-btn ${active ? 'active' : ''}" data-bp-tpl="${t.id}" ${locked ? 'disabled' : ''}>
                ${t.name} (${t.slots.length})${locked ? ` · T${t.minFactoryTier}` : ''}
            </button>
        `;
    }).join('');

    const paletteHtml = STAR_SYSTEMS.map((sys) => {
        const unlocked = Boolean(f.systems[sys.id]?.unlocked);
        const active = factoryDraft.selectedSystem === sys.id;
        return `
            <button type="button" class="palette-btn ${active ? 'active' : ''}" data-bp-palette="${sys.id}" ${unlocked ? '' : 'disabled'}>
                <span class="palette-swatch" style="background:${sys.color};box-shadow:0 0 8px ${sys.color};"></span>
                ${sys.colorName}${unlocked ? '' : ' 🔒'}
            </button>
        `;
    }).join('') + `
        <button type="button" class="palette-btn ${factoryDraft.selectedSystem === null ? 'active' : ''}" data-bp-palette="clear">
            Clear Slot
        </button>
    `;

    const slotsHtml = tpl.slots.map((shapeId, idx) => {
        const sh = COMPONENT_SHAPES.find(s => s.id === shapeId);
        const sysId = factoryDraft.slots[idx];
        const sys = sysId ? findSystem(sysId) : null;
        const styleAttr = sys ? `style="--slot-color:${sys.color};--slot-glow:${sys.glow};"` : '';
        return `
            <button type="button" class="bp-slot-btn ${sys ? 'is-filled' : ''}" data-bp-slot="${idx}" ${styleAttr}>
                <span class="bp-slot-glyph" style="color:${sys ? (sys.id === 'black' ? '#d8b4fe' : sys.color) : '#6f8aa6'};">${sh.symbol}</span>
                <span class="bp-slot-label">${sys ? `${sys.colorName} ${sh.name}` : `Empty ${sh.name}`}</span>
            </button>
        `;
    }).join('');

    const sigChips = Object.keys(preview.signatures).map((sigKey) => {
        const sys = STAR_SYSTEMS.find(s => s.signature === sigKey);
        return sys
            ? `<span class="guide-stat-chip" style="border-color:${hexToRgba(sys.color, 0.5)};color:${sys.id === 'black' ? '#d8b4fe' : sys.color};">${sys.signatureName}</span>`
            : '';
    }).join('');

    const savedHtml = f.blueprints.length === 0
        ? `<p class="shop-sub">No blueprints saved yet. Fill template slots on the left and click Save Blueprint to start loading your Wall Magazine.</p>`
        : f.blueprints.map((bp, idx) => {
            const st = computeBlueprintStats(bp.slots);
            const glyphs = bp.slots.map((s, sIdx) => {
                const reqShape = findTemplate(bp.templateId).slots[sIdx];
                const sh = COMPONENT_SHAPES.find(c => c.id === reqShape);
                const sys = s ? findSystem(s.system) : null;
                return `<span style="color:${sys ? (sys.id === 'black' ? '#d8b4fe' : sys.color) : '#51657a'};">${sh ? sh.symbol : '·'}</span>`;
            }).join(' ');
            const ready = canAssembleBlueprint(f, bp);
            return `
                <div class="bp-saved-card">
                    <div class="bp-saved-head">
                        <span class="bp-saved-title">#${idx + 1} ${escapeHtml(bp.name)} · <span style="font-size:0.95rem;">${glyphs}</span></span>
                        <span class="bp-saved-stock" data-live-bp-stock="${bp.id}">Stock: ${bp.stock || 0}</span>
                    </div>
                    <div class="shop-desc">
                        DMG +${st.totals.damage.toFixed(1)} · RATE +${st.totals.rate.toFixed(1)} · PRC +${st.totals.pierce.toFixed(1)} · AREA +${st.totals.area.toFixed(1)} · CTRL +${st.totals.control.toFixed(1)}
                    </div>
                    <div class="shop-stat" data-live-bp-craft="${bp.id}">${ready ? 'Assembler: Ready' : 'Assembler: Waiting parts'}</div>
                    <div class="bp-saved-actions">
                        <button type="button" class="bp-mini-btn" data-bp-up="${bp.id}" ${idx === 0 ? 'disabled' : ''}>▲ Priority</button>
                        <button type="button" class="bp-mini-btn" data-bp-down="${bp.id}" ${idx === f.blueprints.length - 1 ? 'disabled' : ''}>▼ Priority</button>
                        <button type="button" class="bp-mini-btn" data-bp-edit="${bp.id}">Edit</button>
                        <button type="button" class="bp-mini-btn danger" data-bp-del="${bp.id}">Delete</button>
                    </div>
                </div>
            `;
        }).join('');

    els.factoryBody.innerHTML = `
        <div class="bp-layout">
            <div class="bp-panel">
                <h3 class="towers-section-title">${factoryDraft.editingId ? 'EDIT BLUEPRINT' : 'BLUEPRINT DESIGNER'}</h3>
                <div class="bp-template-tabs">${tplButtonsHtml}</div>
                <div class="bp-palette">${paletteHtml}</div>
                <div class="bp-slots-grid">${slotsHtml}</div>
                <div class="bp-name-row">
                    <input id="bp-name-input" class="bp-name-input" type="text" maxlength="24" placeholder="${tpl.name} Round" value="${escapeHtml(factoryDraft.name)}">
                    <button id="btn-bp-save" type="button" class="tower-action-btn factory-mini-btn" ${preview.filledCount === 0 || !canAddNew ? 'disabled' : ''}>
                        ${factoryDraft.editingId ? 'Update Blueprint' : (canAddNew ? 'Save Blueprint' : `Max ${maxBps} Reached`)}
                    </button>
                    ${factoryDraft.editingId ? `<button id="btn-bp-cancel" type="button" class="bp-mini-btn">New</button>` : ''}
                </div>
                <div class="bp-preview-stats">
                    <div class="bp-stat-box"><label>DAMAGE</label><span>+${preview.totals.damage.toFixed(1)}</span></div>
                    <div class="bp-stat-box"><label>RATE</label><span>+${preview.totals.rate.toFixed(1)}</span></div>
                    <div class="bp-stat-box"><label>PIERCE</label><span>+${preview.totals.pierce.toFixed(1)}</span></div>
                    <div class="bp-stat-box"><label>AREA</label><span>+${preview.totals.area.toFixed(1)}</span></div>
                    <div class="bp-stat-box"><label>CONTROL</label><span>+${preview.totals.control.toFixed(1)}</span></div>
                    <div class="bp-stat-box"><label>DENSE / SHOT</label><span>${preview.costPerProjectile}</span></div>
                </div>
                <div class="guide-stat-chips">
                    <span class="guide-stat-chip">Scaling: count^${FACTORY_CONFIG.diminishingExponent}</span>
                    <span class="guide-stat-chip">Yields ${FACTORY_CONFIG.roundsPerAssembly} rounds / assembly</span>
                    ${sigChips}
                </div>
            </div>

            <div class="bp-panel">
                <div class="towers-section-header">
                    <h3 class="towers-section-title">MAGAZINE PRIORITY QUEUE (${f.blueprints.length} / ${maxBps})</h3>
                    <span class="shop-lvl">${f.autoCraft ? 'Auto-Craft ON' : 'Auto-Craft OFF'}</span>
                </div>
                <div class="bp-saved-list">${savedHtml}</div>
            </div>
        </div>
    `;

    const nameInput = els.factoryBody.querySelector('#bp-name-input');
    if (nameInput) {
        nameInput.addEventListener('input', () => {
            factoryDraft.name = nameInput.value;
        });
    }

    for (const btn of els.factoryBody.querySelectorAll('[data-bp-tpl]')) {
        btn.addEventListener('click', () => {
            const newId = btn.dataset.bpTpl;
            const nextTpl = findTemplate(newId);
            if (nextTpl.minFactoryTier > meta.factory.tier) return;
            factoryDraft.templateId = nextTpl.id;
            const old = factoryDraft.slots.slice();
            factoryDraft.slots = nextTpl.slots.map((_, idx) => old[idx] || null);
            renderFactory();
        });
    }

    for (const btn of els.factoryBody.querySelectorAll('[data-bp-palette]')) {
        btn.addEventListener('click', () => {
            const val = btn.dataset.bpPalette;
            factoryDraft.selectedSystem = val === 'clear' ? null : val;
            renderFactory();
        });
    }

    for (const btn of els.factoryBody.querySelectorAll('[data-bp-slot]')) {
        btn.addEventListener('click', () => {
            const idx = Number(btn.dataset.bpSlot);
            if (!Number.isFinite(idx)) return;
            factoryDraft.slots[idx] = factoryDraft.selectedSystem;
            renderFactory();
        });
    }

    const saveBtn = els.factoryBody.querySelector('#btn-bp-save');
    if (saveBtn) {
        saveBtn.addEventListener('click', () => {
            const activeTpl = findTemplate(factoryDraft.templateId);
            const cleanSlots = activeTpl.slots.map((shapeId, idx) => (
                factoryDraft.slots[idx] ? { shape: shapeId, system: factoryDraft.slots[idx] } : null
            ));
            if (cleanSlots.every(s => !s)) return;
            const cleanName = (factoryDraft.name || '').trim().slice(0, 24)
                || `${activeTpl.name} #${meta.factory.nextBpSeq}`;

            if (factoryDraft.editingId) {
                const existing = meta.factory.blueprints.find(b => b.id === factoryDraft.editingId);
                if (existing) {
                    existing.name = cleanName;
                    existing.templateId = activeTpl.id;
                    existing.slots = cleanSlots;
                }
                factoryDraft.editingId = null;
            } else {
                if (meta.factory.blueprints.length >= maxBlueprintCount(meta.factory.tier)) return;
                meta.factory.blueprints.push({
                    id: `bp_${meta.factory.nextBpSeq++}`,
                    name: cleanName,
                    templateId: activeTpl.id,
                    slots: cleanSlots,
                    stock: 0
                });
            }
            factoryDraft.name = '';
            saveMeta();
            renderFactory();
        });
    }

    const cancelBtn = els.factoryBody.querySelector('#btn-bp-cancel');
    if (cancelBtn) {
        cancelBtn.addEventListener('click', () => {
            resetFactoryDraft();
            renderFactory();
        });
    }

    for (const btn of els.factoryBody.querySelectorAll('[data-bp-up]')) {
        btn.addEventListener('click', () => {
            const idx = meta.factory.blueprints.findIndex(b => b.id === btn.dataset.bpUp);
            if (idx > 0) {
                const tmp = meta.factory.blueprints[idx - 1];
                meta.factory.blueprints[idx - 1] = meta.factory.blueprints[idx];
                meta.factory.blueprints[idx] = tmp;
                saveMeta();
                renderFactory();
            }
        });
    }

    for (const btn of els.factoryBody.querySelectorAll('[data-bp-down]')) {
        btn.addEventListener('click', () => {
            const idx = meta.factory.blueprints.findIndex(b => b.id === btn.dataset.bpDown);
            if (idx >= 0 && idx < meta.factory.blueprints.length - 1) {
                const tmp = meta.factory.blueprints[idx + 1];
                meta.factory.blueprints[idx + 1] = meta.factory.blueprints[idx];
                meta.factory.blueprints[idx] = tmp;
                saveMeta();
                renderFactory();
            }
        });
    }

    for (const btn of els.factoryBody.querySelectorAll('[data-bp-edit]')) {
        btn.addEventListener('click', () => {
            const bp = meta.factory.blueprints.find(b => b.id === btn.dataset.bpEdit);
            if (!bp) return;
            factoryDraft.editingId = bp.id;
            factoryDraft.templateId = bp.templateId;
            factoryDraft.name = bp.name;
            factoryDraft.slots = bp.slots.map(s => (s ? s.system : null));
            renderFactory();
        });
    }

    for (const btn of els.factoryBody.querySelectorAll('[data-bp-del]')) {
        btn.addEventListener('click', () => {
            meta.factory.blueprints = meta.factory.blueprints.filter(b => b.id !== btn.dataset.bpDel);
            if (factoryDraft.editingId === btn.dataset.bpDel) {
                resetFactoryDraft();
            }
            saveMeta();
            refreshCores();
            updateHUD();
            renderFactory();
        });
    }
}

function renderFactoryComponentsTab() {
    const f = meta.factory;
    const invCap = maxInventoryPerComponent(f.tier);
    const cards = [];

    for (const sys of STAR_SYSTEMS) {
        const unlocked = Boolean(f.systems[sys.id]?.unlocked);
        for (const sh of COMPONENT_SHAPES) {
            const def = getComponentDef(sh.id, sys.id);
            const have = f.components[def.key] || 0;
            const statParts = [];
            if (def.stats.damage) statParts.push(`DMG +${def.stats.damage}`);
            if (def.stats.rate) statParts.push(`RATE +${def.stats.rate}`);
            if (def.stats.pierce) statParts.push(`PRC +${def.stats.pierce}`);
            if (def.stats.area) statParts.push(`AREA +${def.stats.area}`);
            if (def.stats.control) statParts.push(`CTRL +${def.stats.control}`);
            const textColor = sys.id === 'black' ? '#d8b4fe' : sys.color;
            const canQueue = unlocked && have < invCap && f.manualCraftQueue.length < 20;

            cards.push(`
                <div class="comp-card" style="border-color:${hexToRgba(sys.color, unlocked ? 0.36 : 0.16)};">
                    <div class="comp-head">
                        <div class="comp-title-row">
                            <span class="comp-glyph" style="color:${textColor};border-color:${sys.color};background:${hexToRgba(sys.color, 0.12)};">${sh.symbol}</span>
                            <div>
                                <div class="sys-stock-name">${def.name}</div>
                                <div class="shop-lvl" data-live-comp="${def.key}">${have} / ${invCap}</div>
                            </div>
                        </div>
                        <span class="shop-lvl">${def.cost} Dense</span>
                    </div>
                    <div class="shop-stat">${statParts.join(' · ')}</div>
                    <div class="shop-desc">${sys.signatureName} (${sys.name})</div>
                    <button type="button" class="bp-mini-btn" data-craft-comp="${def.key}" ${canQueue ? '' : 'disabled'}>
                        ${unlocked ? (have >= invCap ? 'Inventory Full' : 'Queue Shaper +1') : `Unlock ${sys.name}`}
                    </button>
                </div>
            `);
        }
    }

    els.factoryBody.innerHTML = `
        <section class="factory-section">
            <div class="towers-section-header">
                <h3 class="towers-section-title">18 COMPUTED COMPONENTS (6 SYSTEMS × 3 SHAPES)</h3>
                <span class="shop-lvl" data-live-queue>Queue: ${f.manualCraftQueue.length} · Max/Comp: ${invCap}</span>
            </div>
            <div class="comp-grid">${cards.join('')}</div>
        </section>
    `;

    for (const btn of els.factoryBody.querySelectorAll('[data-craft-comp]')) {
        btn.addEventListener('click', () => {
            const key = btn.dataset.craftComp;
            const [system, shape] = key.split('_');
            if (!meta.factory.systems[system]?.unlocked) return;
            if (meta.factory.manualCraftQueue.length >= 20) return;
            meta.factory.manualCraftQueue.push({ shape, system });
            saveMeta();
            renderFactory();
        });
    }
}

function renderFactory() {
    refreshCores();
    for (const tabBtn of els.factoryTabs) {
        const isActive = tabBtn.dataset.factoryTab === activeFactoryTab;
        tabBtn.classList.toggle('active', isActive);
        tabBtn.setAttribute('aria-selected', String(isActive));
    }
    if (!els.factoryBody) return;

    if (activeFactoryTab === 'blueprints') {
        renderFactoryBlueprintsTab();
    } else if (activeFactoryTab === 'components') {
        renderFactoryComponentsTab();
    } else {
        renderFactorySystemsTab();
    }
}

function openFactory() {
    if (state !== STATE.MENU) return;
    state = STATE.FACTORY;
    els.menu.classList.add('hidden');
    showOverlay(els.factoryOverlay);
    renderFactory();
}

function closeFactory() {
    if (state !== STATE.FACTORY) return;
    state = STATE.MENU;
    els.factoryOverlay.classList.add('hidden');
    showOverlay(els.menu);
    refreshCores();
}

let settingsPage = 'main';
let activeInfoTab = 'enemies';
let resetConfirmArmed = false;

function enemyGuideSvg(typeKey, def) {
    const c = def.color;
    const sides = def.shape;
    const pts = [];
    const r = 13;
    for (let i = 0; i < sides; i++) {
        const a = (i / sides) * Math.PI * 2 - Math.PI / 2;
        pts.push(`${(20 + Math.cos(a) * r).toFixed(1)},${(20 + Math.sin(a) * r).toFixed(1)}`);
    }
    let extra = '';
    if (def.shield > 0) {
        extra = `<circle cx="20" cy="20" r="17" fill="none" stroke="#7fe9ff" stroke-width="2" stroke-dasharray="6 4"/>`;
    } else if (def.ranged) {
        extra = `<line x1="20" y1="20" x2="4" y2="20" stroke="${c}" stroke-width="3" stroke-linecap="round"/><circle cx="20" cy="20" r="4" fill="#ffffff"/>`;
    } else if (def.explodesOnWall) {
        extra = `<circle cx="20" cy="20" r="6" fill="#ffe14d"/><circle cx="20" cy="20" r="17" fill="none" stroke="${c}" stroke-width="1.5" stroke-dasharray="3 3"/>`;
    }
    return `<svg viewBox="0 0 40 40" aria-hidden="true"><polygon points="${pts.join(' ')}" fill="${hexToRgba(c, 0.22)}" stroke="${c}" stroke-width="2.2"/>${extra}</svg>`;
}

function renderInfoGuide() {
    if (!els.infoGuideContent) return;
    for (const btn of els.infoSubtabs) {
        btn.classList.toggle('active', btn.dataset.infoTab === activeInfoTab);
    }

    if (activeInfoTab === 'enemies') {
        const order = ['grunt', 'runner', 'bomber', 'shooter', 'tank', 'shielded', 'boss'];
        const cards = order.map((key) => {
            const def = ENEMY_TYPES[key];
            const chips = [
                `<span class="guide-stat-chip">HP ${def.hp}</span>`,
                def.shield > 0 ? `<span class="guide-stat-chip">SHIELD ${def.shield}</span>` : '',
                `<span class="guide-stat-chip">SPD ${def.speed}</span>`,
                `<span class="guide-stat-chip">${def.explodesOnWall ? 'BOOM' : 'DMG'} ${def.damage}</span>`,
                `<span class="guide-stat-chip">◈ ${def.cores}</span>`
            ].filter(Boolean).join('');

            return `
                <article class="guide-card" style="border-color:${hexToRgba(def.color, 0.45)};">
                    <div class="guide-card-head">
                        <span class="guide-emblem" style="border-color:${hexToRgba(def.color, 0.55)};">${enemyGuideSvg(key, def)}</span>
                        <div class="guide-card-titles">
                            <span class="guide-card-tag" style="color:${def.color};">${def.introWave} · ${def.role}</span>
                            <h4 class="guide-card-name">${def.name}</h4>
                        </div>
                    </div>
                    <p class="guide-card-desc">${def.desc}</p>
                    <div class="guide-stat-chips">${chips}</div>
                </article>
            `;
        }).join('');
        els.infoGuideContent.innerHTML = `<div class="guide-grid">${cards}</div>`;
        return;
    }

    if (activeInfoTab === 'skills') {
        const plasmaCard = `
            <article class="guide-card" style="border-color:rgba(0, 240, 255, 0.48);">
                <div class="guide-card-head">
                    <span class="guide-emblem" style="color:#00f0ff; border-color:#00f0ff; text-shadow:0 0 12px #00f0ff;">◈</span>
                    <div class="guide-card-titles">
                        <span class="guide-card-tag" style="color:#00f0ff;">MAIN WALL EMITTER</span>
                        <h4 class="guide-card-name">Plasma Pulses</h4>
                    </div>
                </div>
                <p class="guide-card-desc">Your central barrier weapon. Aims automatically toward your pointer and fires continuous plasma bursts that can be upgraded with Multishot and Phase Piercing.</p>
                <div class="guide-stat-chips">
                    <span class="guide-stat-chip">DMG ${player.damage.toFixed(1)}</span>
                    <span class="guide-stat-chip">Burst ${player.multishot}</span>
                    <span class="guide-stat-chip">Pierce ${player.pierce}</span>
                </div>
            </article>
        `;
        const skillCards = TOWER_SKILLS.map((skill) => {
            const skState = meta.towers.skills[skill.id];
            const unlocked = Boolean(skState && skState.unlocked);
            const lvl = unlocked ? skState.level : 1;
            const eq = unlocked ? findSkillEquipment(skill.id) : null;
            const statusText = unlocked
                ? (eq ? `Equipped (${TOWER_SLOTS[eq.towerIndex].name})` : `Unlocked · LVL ${lvl.toLocaleString()}`)
                : `Locked · Unlock ◈ ${skill.unlockCost.toLocaleString()}`;
            return `
                <article class="guide-card" style="border-color:${hexToRgba(skill.color, 0.48)};">
                    <div class="guide-card-head">
                        <span class="guide-emblem" style="color:${skill.color}; border-color:${skill.color}; text-shadow:0 0 12px ${skill.color};">${skill.icon}</span>
                        <div class="guide-card-titles">
                            <span class="guide-card-tag" style="color:${skill.color};">${statusText}</span>
                            <h4 class="guide-card-name">${skill.name}</h4>
                        </div>
                    </div>
                    <p class="guide-card-desc">${skill.details}</p>
                    <div class="guide-stat-chips">
                        <span class="guide-stat-chip">${skill.stat(lvl)}</span>
                        <span class="guide-stat-chip">Max LVL ${skill.max.toLocaleString()}</span>
                    </div>
                </article>
            `;
        }).join('');
        els.infoGuideContent.innerHTML = `<div class="guide-grid">${plasmaCard}${skillCards}</div>`;
        return;
    }

    const features = [
        {
            icon: '◈', color: '#ffe14d', tag: 'ECONOMY',
            name: 'Core Drops & Magnet Pickup',
            desc: 'Defeated enemies drop glowing cores across the battlefield. Hover your cursor nearby to magnetize them early, or wait briefly for automatic collection.'
        },
        {
            icon: '▲', color: '#00f0ff', tag: 'PROGRESSION',
            name: 'Permanent Meta Upgrades',
            desc: 'Spend cores between runs to permanently boost Plasma Output, Pulse Capacitor, Energy Barrier, Auto-Repair, Velocity, Scavenger, Pierce, and Multishot using 1×, 10×, or MAX multipliers.'
        },
        {
            icon: '♜', color: '#a06bff', tag: 'WALL DEFENSE',
            name: 'Skill Towers & Dual Sockets',
            desc: 'Unlock up to three bastions along the wall. Each tower starts with one skill socket and can unlock a second socket. Each skill equips to one tower at a time.'
        },
        {
            icon: '⚙', color: '#7dff5a', tag: 'SANDBOX',
            name: 'Testing Mode Profile',
            desc: 'Toggle Test Mode on the menu or in Settings to switch to an isolated sandbox profile starting with 1,000,000 cores without overwriting your normal save.'
        },
        {
            icon: '◔', color: '#ff2d95', tag: 'ANALYTICS',
            name: 'Round Stats & Damage Breakdown',
            desc: 'Every completed or ended run summarizes survival time, waves, kills/min, cores/min, DPS, peak hit, and a pie chart comparing plasma vs. each tower skill.'
        },
        {
            icon: '⬡', color: '#ff9f43', tag: 'PRODUCTION',
            name: 'Plasma Factory & Star Map',
            desc: 'Tap six outer star systems on the hex map for +15% adjacent neighbor bonuses, run the 4-stage Collector-to-Shaper chain, design diminishing-return blueprints, and load finished rounds into the Wall Magazine (falls back to basic Home Tier 1 shots when empty).'
        },
        {
            icon: '⌨', color: '#4dd2ff', tag: 'CONTROLS',
            name: 'Targeting & Pause Shortcuts',
            desc: 'Move your pointer to aim the central plasma emitter. Press Esc or P during battle to pause, resume, or end a round early and inspect your run stats.'
        }
    ];
    const featureCards = features.map((f) => `
        <article class="guide-card" style="border-color:${hexToRgba(f.color, 0.42)};">
            <div class="guide-card-head">
                <span class="guide-emblem" style="color:${f.color}; border-color:${f.color}; text-shadow:0 0 10px ${f.color};">${f.icon}</span>
                <div class="guide-card-titles">
                    <span class="guide-card-tag" style="color:${f.color};">${f.tag}</span>
                    <h4 class="guide-card-name">${f.name}</h4>
                </div>
            </div>
            <p class="guide-card-desc">${f.desc}</p>
        </article>
    `).join('');
    els.infoGuideContent.innerHTML = `<div class="guide-grid">${featureCards}</div>`;
}

function renderSettingsView() {
    syncPreferenceToggles();
    const isInfo = settingsPage === 'info';
    if (els.settingsMainView) els.settingsMainView.classList.toggle('hidden', isInfo);
    if (els.settingsInfoView) els.settingsInfoView.classList.toggle('hidden', !isInfo);
    if (els.btnSettingsTabMain) {
        els.btnSettingsTabMain.classList.toggle('active', !isInfo);
        els.btnSettingsTabMain.setAttribute('aria-selected', String(!isInfo));
    }
    if (els.btnSettingsTabInfo) {
        els.btnSettingsTabInfo.classList.toggle('active', isInfo);
        els.btnSettingsTabInfo.setAttribute('aria-selected', String(isInfo));
    }
    if (els.settingsHeading) {
        els.settingsHeading.textContent = isInfo ? 'GAME INFO' : 'SETTINGS';
    }
    if (els.btnResetProfile) {
        els.btnResetProfile.textContent = resetConfirmArmed ? 'Click Again to Confirm' : 'Reset Profile';
    }
    if (els.settingsResetStatus) {
        const modeLabel = testingMode ? 'Testing Mode (1,000,000 ◈)' : 'Normal Mode (0 ◈)';
        els.settingsResetStatus.textContent = resetConfirmArmed
            ? `Are you sure? This will reset ${modeLabel} progress.`
            : `Active profile: ${modeLabel}. Clears upgrades, towers, and skills for this mode.`;
    }
    if (isInfo) {
        renderInfoGuide();
    }
}

function openSettings(page = 'main', infoTab = activeInfoTab) {
    if (state !== STATE.MENU && state !== STATE.SETTINGS) return;
    settingsPage = page;
    activeInfoTab = infoTab;
    resetConfirmArmed = false;
    state = STATE.SETTINGS;
    els.menu.classList.add('hidden');
    showOverlay(els.settingsOverlay);
    renderSettingsView();
}

function closeSettings() {
    if (state !== STATE.SETTINGS) return;
    resetConfirmArmed = false;
    state = STATE.MENU;
    els.settingsOverlay.classList.add('hidden');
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

    els.killsText.textContent = kills;
    if (els.coresText) els.coresText.textContent = `◈ ${meta.cores.toLocaleString()}`;
    if (els.ammoText) {
        const totalStock = totalMagazineStock(meta.factory);
        if (totalStock > 0) {
            const nextBp = meta.factory.blueprints.find(bp => (bp.stock || 0) > 0);
            const bpLabel = nextBp ? nextBp.name.slice(0, 12).toUpperCase() : 'LOADED';
            els.ammoText.textContent = `${bpLabel} · ${totalStock}`;
            els.ammoText.classList.add('is-loaded');
        } else {
            els.ammoText.textContent = `BASIC · T${FACTORY_CONFIG.homeStarTier}`;
            els.ammoText.classList.remove('is-loaded');
        }
    }
}

function showOverlay(el) {
    el.classList.remove('hidden');
}

function hideOverlays() {
    els.menu.classList.add('hidden');
    els.shop.classList.add('hidden');
    els.towersOverlay.classList.add('hidden');
    if (els.factoryOverlay) els.factoryOverlay.classList.add('hidden');
    els.settingsOverlay.classList.add('hidden');
    els.infoOverlay.classList.add('hidden');
    els.pause.classList.add('hidden');
    els.gameover.classList.add('hidden');
}

function showBanner(text, subText = '') {
    bannerText = text;
    bannerSubText = subText;
    bannerTimer = subText ? 2.0 : 1.6;
}

// ---------- Update ----------
function update(dt) {
    if (state !== STATE.PAUSED) {
        const factoryChanged = stepFactorySimulation(meta.factory, dt);
        factorySaveClock += dt;
        if (factoryChanged && factorySaveClock >= 1.5) {
            factorySaveClock = 0;
            saveMeta();
        }
        if (state === STATE.FACTORY) {
            factoryUiClock += dt;
            if (factoryUiClock >= 0.15) {
                factoryUiClock = 0;
                updateFactoryLiveUI();
            }
        }
    }

    if (state !== STATE.PLAYING) {
        updateAim();
        return;
    }

    runTime += dt;
    updateParticles(dt);
    updateCoreDrops(dt);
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

    // Update lingering slowing splash zones before moving enemies
    for (const z of slowZones) {
        z.life -= dt;
    }
    slowZones = slowZones.filter(z => z.life > 0);

    // Move / attack
    for (const e of enemies) {
        if (e.armorBreakTime > 0) {
            e.armorBreakTime -= dt;
            if (e.armorBreakTime <= 0) e.armorBreak = 0;
        }
        if (e.factorySlowTime > 0) {
            e.factorySlowTime -= dt;
            if (e.factorySlowTime <= 0) e.factorySlow = 0;
        }
        if (e.burnTime > 0 && !e.dead) {
            e.burnTime -= dt;
            e.burnTick += dt;
            if (e.burnTick >= 0.25) {
                e.burnTick -= 0.25;
                hitEnemy(e, e.burnDps * 0.25, 'factory');
                spawnParticle(e.x, e.y, '#ff4252', 45, 2.2);
                if (e.dead) continue;
            }
        }

        let slowMult = e.factorySlowTime > 0 ? (e.factorySlow || 0) : 0;
        for (const z of slowZones) {
            if (Math.hypot(e.x - z.x, e.y - z.y) <= z.radius + e.radius) {
                if (z.slowFactor > slowMult) slowMult = z.slowFactor;
            }
        }
        e.slowed = slowMult;
        const speedMult = 1 - slowMult;

        if (e.attacking) {
            e.attackTimer -= dt * (1 - slowMult * 0.5);
            if (e.attackTimer <= 0) {
                e.attackTimer = e.attackInterval;
                if (e.ranged) {
                    const sx = e.x - e.radius - 6;
                    enemyProjectiles.push({
                        x: sx,
                        y: e.y,
                        px: sx,
                        py: e.y,
                        vx: -360,
                        damage: e.damage,
                        color: e.color,
                        dead: false
                    });
                    spawnParticleBurst(sx, e.y, e.color, 4, 80);
                } else {
                    damageWall(e.damage, wallW + 6, e.y);
                }
            }
        } else {
            e.x -= e.speed * speedMult * dt;
            e.wobble += dt * 2.4 * speedMult;
            e.y += Math.sin(e.wobble) * 8 * speedMult * dt;
            e.y = clamp(e.y, 92, Math.max(100, H - 52));

            if (e.ranged && e.x <= e.stopX) {
                e.x = e.stopX;
                e.attacking = true;
                e.attackTimer = 0.55;
            } else if (!e.ranged && e.x - e.radius <= wallW + ATTACK_GAP) {
                if (e.explodesOnWall) {
                    e.dead = true;
                    explosions.push({
                        x: wallW + 10,
                        y: e.y,
                        maxRadius: 74,
                        life: 0.4,
                        maxLife: 0.4,
                        color: '#ff4d3d'
                    });
                    spawnParticleBurst(wallW + 8, e.y, '#ff4d3d', 24, 240);
                    spawnParticleBurst(wallW + 8, e.y, '#ffe14d', 10, 180);
                    shake = Math.min(18, shake + 6);
                    damageWall(e.damage, wallW + 6, e.y);
                    if (state !== STATE.PLAYING) break;
                    continue;
                }
                e.x = wallW + ATTACK_GAP + e.radius;
                e.attacking = true;
                e.attackTimer = 0.4;
            }
        }

        e.rot += e.spin * speedMult * dt;
        if (e.hitFlash > 0) e.hitFlash -= dt;
    }

    // Ranged enemy projectiles
    if (state === STATE.PLAYING) {
        for (const ep of enemyProjectiles) {
            ep.px = ep.x;
            ep.py = ep.y;
            ep.x += ep.vx * dt;
            if (ep.x <= wallW + 4) {
                ep.dead = true;
                damageWall(ep.damage, wallW + 4, ep.y);
                if (state !== STATE.PLAYING) break;
            }
        }
        enemyProjectiles = enemyProjectiles.filter(ep => !ep.dead);
    }

    // The wall may have fallen during the enemy pass; stop the frame here.
    if (state !== STATE.PLAYING) {
        updateHUD();
        return;
    }

    // Plasma pulses
    for (const p of pulses) {
        p.px = p.x;
        p.py = p.y;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;

        if (p.x > W + 80 || p.y < -80 || p.y > H + 80 || p.life <= 0) {
            p.dead = true;
            continue;
        }

        for (const e of enemies) {
            if (e.dead || p.hit.has(e)) continue;
            const d = pointSegmentDistance(e.x, e.y, p.px, p.py, p.x, p.y);
            if (d <= e.radius + 4) {
                p.hit.add(e);
                const sigs = p.signatures || {};
                const shieldMult = sigs.armorBreak ? 2 : 1;
                hitEnemy(e, p.damage, p.source || 'plasma', shieldMult);
                spawnParticleBurst(p.x, p.y, p.color || e.color, 4, 130);

                if (sigs.armorBreak && !e.dead) {
                    e.armorBreak = Math.max(e.armorBreak || 0, Math.min(0.6, 0.14 + 0.08 * sigs.armorBreak));
                    e.armorBreakTime = Math.max(e.armorBreakTime || 0, 3.5);
                }
                if (sigs.burn && !e.dead) {
                    e.burnDps = Math.max(e.burnDps || 0, p.damage * (0.22 + 0.09 * sigs.burn));
                    e.burnTime = Math.max(e.burnTime || 0, 3.0);
                }

                const slowVal = Math.max(p.controlSlow || 0, sigs.gravity ? Math.min(0.65, 0.25 + 0.1 * sigs.gravity) : 0);
                if (!e.dead && slowVal > 0) {
                    e.factorySlow = Math.max(e.factorySlow || 0, slowVal);
                    e.factorySlowTime = Math.max(e.factorySlowTime || 0, 2.2);
                }

                if (sigs.gravity && !p.isFragment) {
                    const pullRange = 110 + 18 * sigs.gravity;
                    explosions.push({ x: p.x, y: p.y, maxRadius: pullRange * 0.72, life: 0.26, maxLife: 0.26, color: '#a855f7' });
                    for (const oe of enemies) {
                        if (oe.dead) continue;
                        const distToImpact = Math.hypot(oe.x - p.x, oe.y - p.y);
                        if (distToImpact > 4 && distToImpact <= pullRange) {
                            const pullStrength = oe.type === 'boss' ? 0.12 : 0.32;
                            oe.x = Math.max(wallW + ATTACK_GAP + oe.radius, oe.x + (p.x - oe.x) * pullStrength);
                            oe.y = clamp(oe.y + (p.y - oe.y) * pullStrength, 92, Math.max(100, H - 52));
                        }
                    }
                }

                if (p.areaRadius > 0 && !p.isFragment) {
                    explosions.push({ x: p.x, y: p.y, maxRadius: p.areaRadius, life: 0.28, maxLife: 0.28, color: p.color || '#00f0ff' });
                    for (const oe of enemies) {
                        if (oe.dead || oe === e) continue;
                        if (Math.hypot(oe.x - p.x, oe.y - p.y) <= p.areaRadius + oe.radius) {
                            hitEnemy(oe, p.areaDamage, 'factory');
                        }
                    }
                }

                if (sigs.chain && !p.isFragment && Math.random() < Math.min(0.75, 0.25 + 0.1 * sigs.chain)) {
                    const maxArcs = 1 + Math.floor(sigs.chain * 0.7);
                    const arced = new Set([e]);
                    let fromX = p.x;
                    let fromY = p.y;
                    for (let aIdx = 0; aIdx < maxArcs; aIdx++) {
                        let best = null;
                        let bestD = 175;
                        for (const oe of enemies) {
                            if (oe.dead || arced.has(oe)) continue;
                            const distArc = Math.hypot(oe.x - fromX, oe.y - fromY);
                            if (distArc <= bestD) {
                                bestD = distArc;
                                best = oe;
                            }
                        }
                        if (!best) break;
                        arced.add(best);
                        lightningBolts.push({
                            points: buildJaggedSegmentPoints(fromX, fromY, best.x, best.y, 4, 10),
                            life: 0.18,
                            maxLife: 0.18,
                            color: '#ffe14d'
                        });
                        fromX = best.x;
                        fromY = best.y;
                        hitEnemy(best, p.damage * 0.45, 'factory');
                    }
                }

                if (sigs.spread && !p.isFragment && pulses.length < 240) {
                    const fragCount = Math.min(5, 1 + Math.floor(sigs.spread));
                    const baseAngle = Math.atan2(p.vy, p.vx);
                    const speed = Math.hypot(p.vx, p.vy) || BASE_PULSE_SPEED;
                    for (let fIdx = 0; fIdx < fragCount; fIdx++) {
                        const offset = (fIdx - (fragCount - 1) / 2) * 0.24;
                        const fa = baseAngle + offset;
                        pulses.push({
                            x: p.x,
                            y: p.y,
                            px: p.x,
                            py: p.y,
                            vx: Math.cos(fa) * speed * 0.92,
                            vy: Math.sin(fa) * speed * 0.92,
                            damage: p.damage * 0.42,
                            pierce: 0,
                            source: 'factory',
                            color: '#b86bff',
                            areaRadius: 0,
                            areaDamage: 0,
                            controlSlow: 0,
                            signatures: null,
                            isFragment: true,
                            hit: new Set([e]),
                            life: 0.45,
                            dead: false
                        });
                    }
                }

                if (p.pierce > 0) {
                    p.pierce -= 1;
                } else {
                    p.dead = true;
                    break;
                }
            }
        }
    }

    pulses = pulses.filter(p => !p.dead);

    // Defensive skill towers
    updateTowers(dt);

    enemies = enemies.filter(e => !e.dead);

    // Auto-fire
    player.cooldown -= dt;
    if (player.cooldown <= 0 && enemies.length > 0) {
        player.cooldown = fireBurst();
    }

    // Wall regeneration
    if (player.regen > 0 && wall.health > 0 && wall.health < wall.max) {
        wall.health = Math.min(wall.max, wall.health + player.regen * dt);
    }

    // Wave complete
    if (spawnIndex >= spawnQueue.length && enemies.length === 0) {
        waveClearTimer += dt;
        if (waveClearTimer > 0.7) {
            completeWave();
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

// ---------- Defensive towers & skills ----------
function towerPosition(slotIndex) {
    const slotDef = TOWER_SLOTS[slotIndex];
    const y = clamp(H * slotDef.yFrac, 108, Math.max(118, H - 68));
    return { x: wallW * 0.54, y };
}

function detonateConcussion(x, y, damage, radius, knockback, skillId = 'concussion') {
    explosions.push({
        x,
        y,
        maxRadius: radius,
        life: 0.34,
        maxLife: 0.34,
        color: '#a06bff'
    });
    spawnParticleBurst(x, y, '#a06bff', 18, 220);
    spawnParticleBurst(x, y, '#ff2d95', 8, 160);
    shake = Math.min(12, shake + 1.2);

    for (const e of enemies) {
        if (e.dead) continue;
        const d = Math.hypot(e.x - x, e.y - y);
        if (d <= radius + e.radius) {
            hitEnemy(e, damage, skillId);
            if (!e.dead && knockback > 0) {
                const push = e.type === 'boss' ? knockback * 0.3 : knockback;
                e.x += push;
                if (e.x - e.radius > wallW + ATTACK_GAP) {
                    e.attacking = false;
                }
            }
        }
    }
}

function detonateFrostSplash(x, y, damage, radius, slowFactor, duration, skillId = 'frost') {
    slowZones.push({
        x,
        y,
        radius,
        slowFactor,
        life: duration,
        maxLife: duration,
        color: '#3898ff'
    });
    explosions.push({
        x,
        y,
        maxRadius: radius,
        life: 0.36,
        maxLife: 0.36,
        color: '#3898ff'
    });
    spawnParticleBurst(x, y, '#3898ff', 18, 200);
    spawnParticleBurst(x, y, '#b8e8ff', 8, 140);

    for (const e of enemies) {
        if (e.dead) continue;
        if (Math.hypot(e.x - x, e.y - y) <= radius + e.radius) {
            hitEnemy(e, damage, skillId);
        }
    }
}

function buildJaggedSegmentPoints(x1, y1, x2, y2, segments = 5, jitter = 12) {
    const pts = [{ x: x1, y: y1 }];
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    for (let i = 1; i < segments; i++) {
        const t = i / segments;
        const offset = rand(-jitter, jitter);
        pts.push({
            x: x1 + dx * t + nx * offset,
            y: y1 + dy * t + ny * offset
        });
    }
    pts.push({ x: x2, y: y2 });
    return pts;
}

function fireChainLightning(pos, primaryTarget, skill, lvl) {
    const maxTargets = skill.chains(lvl);
    const dmg = skill.damage(lvl);
    const hitSet = new Set();
    let current = primaryTarget;
    let prevX = pos.x;
    let prevY = pos.y;

    for (let step = 0; step < maxTargets && current; step++) {
        hitSet.add(current);

        const segs = buildJaggedSegmentPoints(prevX, prevY, current.x, current.y, step === 0 ? 6 : 4, 13);
        lightningBolts.push({
            points: segs,
            life: 0.22,
            maxLife: 0.22,
            color: skill.color
        });
        spawnParticleBurst(current.x, current.y, skill.color, 6, 150);

        const nextOriginX = current.x;
        const nextOriginY = current.y;
        hitEnemy(current, dmg, skill.id);

        prevX = nextOriginX;
        prevY = nextOriginY;

        let nextTarget = null;
        let bestDist = skill.chainRange;
        for (const candidate of enemies) {
            if (candidate.dead || hitSet.has(candidate)) continue;
            const d = Math.hypot(candidate.x - nextOriginX, candidate.y - nextOriginY);
            if (d <= bestDist) {
                bestDist = d;
                nextTarget = candidate;
            }
        }
        current = nextTarget;
    }
}

function firePiercingLaser(pos, target, skill, lvl) {
    const angle = Math.atan2(target.y - pos.y, target.x - pos.x);
    const sx = pos.x + Math.cos(angle) * 14;
    const sy = pos.y + Math.sin(angle) * 14;
    const reach = Math.hypot(W, H) + 120;
    const ex = pos.x + Math.cos(angle) * reach;
    const ey = pos.y + Math.sin(angle) * reach;
    const dmg = skill.damage(lvl);
    const halfWidth = skill.beamWidth;

    laserBeams.push({
        x1: sx,
        y1: sy,
        x2: ex,
        y2: ey,
        life: 0.28,
        maxLife: 0.28,
        width: halfWidth * 2,
        color: skill.color
    });
    spawnParticleBurst(sx, sy, skill.color, 8, 130);
    shake = Math.min(10, shake + 0.9);

    for (const e of enemies) {
        if (e.dead) continue;
        const dist = pointSegmentDistance(e.x, e.y, sx, sy, ex, ey);
        if (dist <= e.radius + halfWidth) {
            spawnParticleBurst(e.x, e.y, skill.color, 5, 160);
            hitEnemy(e, dmg, skill.id);
        }
    }
}

function findBountyTarget(living) {
    let bestUnmarked = null;
    let bestUnmarkedX = Infinity;
    let fallback = null;
    let fallbackX = Infinity;

    for (const e of living) {
        if (e.x < fallbackX) {
            fallbackX = e.x;
            fallback = e;
        }
        if ((e.coreBonus || 0) <= 0 && e.x < bestUnmarkedX) {
            bestUnmarkedX = e.x;
            bestUnmarked = e;
        }
    }
    return bestUnmarked || fallback;
}

function updateTowers(dt) {
    const living = enemies.filter(e => !e.dead);

    for (let i = 0; i < TOWER_SLOTS.length; i++) {
        const slotState = meta.towers.slots[i];
        const rt = towerRuntime[i];
        if (!slotState.unlocked) continue;

        let target = null;
        let bestX = Infinity;
        for (const e of living) {
            if (e.x < bestX) {
                bestX = e.x;
                target = e;
            }
        }

        const pos = towerPosition(i);
        if (target) {
            rt.angle = Math.atan2(target.y - pos.y, target.x - pos.x);
        }

        for (let k = 0; k < 2; k++) {
            if (k === 1 && !slotState.secondSlotUnlocked) continue;
            const skillId = slotState.skills[k];
            if (!skillId) continue;

            const skill = findTowerSkill(skillId);
            const skState = skill ? meta.towers.skills[skill.id] : null;
            if (!skill || !skState || !skState.unlocked) continue;

            rt.cooldowns[k] = Math.max(0, rt.cooldowns[k] - dt);

            const activeLiving = enemies.filter(e => !e.dead);
            if (activeLiving.length > 0 && rt.cooldowns[k] <= 0) {
                const lvl = skState.level;
                let shotTarget = target && !target.dead ? target : activeLiving[0];
                if (skill.id === 'bounty') {
                    shotTarget = findBountyTarget(activeLiving) || shotTarget;
                }

                const dx = shotTarget.x - pos.x;
                const dy = shotTarget.y - pos.y;
                const dist = Math.hypot(dx, dy) || 1;
                const angle = Math.atan2(dy, dx);
                rt.angle = angle;
                const sx = pos.x + Math.cos(angle) * 14;
                const sy = pos.y + Math.sin(angle) * 14;

                if (skill.id === 'lightning') {
                    fireChainLightning({ x: sx, y: sy }, shotTarget, skill, lvl);
                } else if (skill.id === 'laser') {
                    firePiercingLaser(pos, shotTarget, skill, lvl);
                } else if (skill.id === 'frost') {
                    const speed = 500;
                    towerProjectiles.push({
                        skillId: skill.id,
                        kind: 'frost',
                        x: sx,
                        y: sy,
                        vx: (dx / dist) * speed,
                        vy: (dy / dist) * speed,
                        distLeft: Math.max(20, dist - 14),
                        speed,
                        damage: skill.damage(lvl),
                        blastRadius: skill.radius(lvl),
                        slowFactor: skill.slow(lvl),
                        slowDuration: skill.duration(lvl),
                        color: skill.color,
                        dead: false
                    });
                    spawnParticleBurst(sx, sy, skill.color, 4, 90);
                } else if (skill.id === 'bounty') {
                    const speed = 680;
                    towerProjectiles.push({
                        skillId: skill.id,
                        kind: 'bounty',
                        target: shotTarget,
                        x: sx,
                        y: sy,
                        vx: (dx / dist) * speed,
                        vy: (dy / dist) * speed,
                        distLeft: Math.max(20, dist - 14),
                        speed,
                        damage: skill.damage(lvl),
                        coreBonus: skill.coreBonus(lvl),
                        color: skill.color,
                        dead: false
                    });
                    spawnParticleBurst(sx, sy, skill.color, 4, 90);
                } else {
                    const speed = 560;
                    towerProjectiles.push({
                        skillId: skill.id,
                        kind: 'concussion',
                        x: sx,
                        y: sy,
                        vx: (dx / dist) * speed,
                        vy: (dy / dist) * speed,
                        distLeft: Math.max(20, dist - 14),
                        speed,
                        damage: skill.damage(lvl),
                        blastRadius: skill.radius(lvl),
                        knockback: skill.knockback,
                        color: skill.color,
                        dead: false
                    });
                    spawnParticleBurst(sx, sy, skill.color, 4, 90);
                }

                rt.cooldowns[k] = skill.cooldown(lvl);
            }
        }
    }

    for (const p of towerProjectiles) {
        if (p.kind === 'bounty' && p.target && !p.target.dead) {
            const dx = p.target.x - p.x;
            const dy = p.target.y - p.y;
            const d = Math.hypot(dx, dy) || 1;
            p.vx = (dx / d) * p.speed;
            p.vy = (dy / d) * p.speed;
        }

        const step = p.speed * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.distLeft -= step;

        let hitEnemyObj = null;
        for (const e of enemies) {
            if (e.dead) continue;
            if (Math.hypot(e.x - p.x, e.y - p.y) <= e.radius + 9) {
                hitEnemyObj = e;
                break;
            }
        }

        const outOfBounds = p.x > W + 80 || p.y < -80 || p.y > H + 80;
        if (hitEnemyObj || (p.kind !== 'bounty' && p.distLeft <= 0) || outOfBounds) {
            p.dead = true;
            if (p.kind === 'frost') {
                detonateFrostSplash(p.x, p.y, p.damage, p.blastRadius, p.slowFactor, p.slowDuration, p.skillId);
            } else if (p.kind === 'bounty') {
                const marked = hitEnemyObj || (p.target && !p.target.dead ? p.target : null);
                if (marked && !marked.dead) {
                    marked.coreBonus = Math.max(marked.coreBonus || 0, p.coreBonus);
                    spawnParticleBurst(marked.x, marked.y, p.color, 10, 150);
                    hitEnemy(marked, p.damage, p.skillId);
                }
            } else {
                detonateConcussion(p.x, p.y, p.damage, p.blastRadius, p.knockback, p.skillId);
            }
        }
    }
    towerProjectiles = towerProjectiles.filter(p => !p.dead);

    for (const ex of explosions) {
        ex.life -= dt;
    }
    explosions = explosions.filter(ex => ex.life > 0);

    for (const lb of lightningBolts) {
        lb.life -= dt;
    }
    lightningBolts = lightningBolts.filter(lb => lb.life > 0);

    for (const beam of laserBeams) {
        beam.life -= dt;
    }
    laserBeams = laserBeams.filter(beam => beam.life > 0);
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

function drawTowers() {
    for (let i = 0; i < TOWER_SLOTS.length; i++) {
        const slotState = meta.towers.slots[i];
        const pos = towerPosition(i);
        const rt = towerRuntime[i];
        const armedSkills = [];
        if (slotState.unlocked) {
            for (let k = 0; k < 2; k++) {
                if (k === 1 && !slotState.secondSlotUnlocked) continue;
                const sk = slotState.skills[k] ? findTowerSkill(slotState.skills[k]) : null;
                if (sk && meta.towers.skills[sk.id]?.unlocked) {
                    armedSkills.push({ socketIdx: k, skill: sk, skState: meta.towers.skills[sk.id] });
                }
            }
        }
        const primarySkill = armedSkills[0] ? armedSkills[0].skill : null;
        const armed = armedSkills.length > 0;

        ctx.save();
        ctx.translate(pos.x, pos.y);

        if (!slotState.unlocked) {
            ctx.setLineDash([3, 3]);
            ctx.strokeStyle = 'rgba(0, 240, 255, 0.22)';
            ctx.lineWidth = 1.2;
            polygonPath(0, 0, 11, 6, 0);
            ctx.stroke();
            ctx.restore();
            continue;
        }

        const accent = armed ? primarySkill.color : '#00f0ff';
        ctx.shadowColor = accent;
        ctx.shadowBlur = armed ? 16 : 8;
        ctx.fillStyle = armed ? hexToRgba(accent, 0.22) : 'rgba(0, 240, 255, 0.08)';
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2;
        polygonPath(0, 0, 13, 8, Math.PI / 8);
        ctx.fill();
        ctx.stroke();

        if (slotState.secondSlotUnlocked) {
            ctx.shadowBlur = 0;
            ctx.strokeStyle = 'rgba(255, 225, 77, 0.55)';
            ctx.lineWidth = 1.2;
            polygonPath(0, 0, 16.5, 8, Math.PI / 8);
            ctx.stroke();
        }

        if (armed) {
            // Cooldown readiness ring(s)
            for (let idx = 0; idx < armedSkills.length; idx++) {
                const entry = armedSkills[idx];
                const totalCd = entry.skill.cooldown(entry.skState.level);
                const readyFrac = clamp(1 - rt.cooldowns[entry.socketIdx] / totalCd, 0, 1);
                ctx.shadowBlur = 0;
                ctx.strokeStyle = idx === 0 ? 'rgba(255, 255, 255, 0.5)' : entry.skill.color;
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                const ringR = idx === 0 ? 8.5 : 5.5;
                ctx.arc(0, 0, ringR, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * readyFrac);
                ctx.stroke();
            }

            // Turret barrel
            ctx.rotate(rt.angle);
            ctx.strokeStyle = '#eaf9ff';
            ctx.shadowColor = accent;
            ctx.shadowBlur = 10;
            ctx.lineWidth = 3;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(2, 0);
            ctx.lineTo(15, 0);
            ctx.stroke();

            ctx.fillStyle = '#ff2d95';
            ctx.beginPath();
            ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.restore();
    }
}

function drawSlowZones() {
    const pulse = performance.now() * 0.004;
    for (const z of slowZones) {
        const fade = clamp(z.life / Math.min(0.6, z.maxLife), 0, 1);
        ctx.save();
        ctx.globalAlpha = fade;
        const grad = ctx.createRadialGradient(z.x, z.y, 4, z.x, z.y, z.radius);
        grad.addColorStop(0, 'rgba(56, 152, 255, 0.24)');
        grad.addColorStop(0.7, 'rgba(56, 152, 255, 0.14)');
        grad.addColorStop(1, 'rgba(56, 152, 255, 0.02)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(130, 210, 255, 0.55)';
        ctx.shadowColor = '#3898ff';
        ctx.shadowBlur = 12;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([8, 6]);
        ctx.lineDashOffset = -pulse * 10;
        ctx.beginPath();
        ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.setLineDash([]);
        ctx.strokeStyle = 'rgba(190, 238, 255, 0.25)';
        ctx.lineWidth = 1;
        polygonPath(z.x, z.y, z.radius * 0.55, 6, pulse * 0.25);
        ctx.stroke();
        ctx.restore();
    }
}

function drawLightningBolts() {
    for (const lb of lightningBolts) {
        if (lb.points.length < 2) continue;
        const alpha = clamp(lb.life / lb.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        ctx.strokeStyle = lb.color;
        ctx.shadowColor = lb.color;
        ctx.shadowBlur = 18;
        ctx.lineWidth = 4.2 * alpha + 1;
        ctx.beginPath();
        ctx.moveTo(lb.points[0].x, lb.points[0].y);
        for (let i = 1; i < lb.points.length; i++) {
            ctx.lineTo(lb.points[i].x, lb.points[i].y);
        }
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.shadowBlur = 6;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(lb.points[0].x, lb.points[0].y);
        for (let i = 1; i < lb.points.length; i++) {
            ctx.lineTo(lb.points[i].x, lb.points[i].y);
        }
        ctx.stroke();
        ctx.restore();
    }
}

function drawLaserBeams() {
    for (const b of laserBeams) {
        const alpha = clamp(b.life / b.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.lineCap = 'round';

        ctx.strokeStyle = 'rgba(255, 45, 149, 0.45)';
        ctx.shadowColor = b.color;
        ctx.shadowBlur = 26;
        ctx.lineWidth = b.width * (0.65 + 0.65 * alpha);
        ctx.beginPath();
        ctx.moveTo(b.x1, b.y1);
        ctx.lineTo(b.x2, b.y2);
        ctx.stroke();

        ctx.strokeStyle = b.color;
        ctx.shadowBlur = 14;
        ctx.lineWidth = b.width * 0.45 * alpha + 2;
        ctx.beginPath();
        ctx.moveTo(b.x1, b.y1);
        ctx.lineTo(b.x2, b.y2);
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.shadowBlur = 6;
        ctx.lineWidth = 2.4 * alpha + 0.8;
        ctx.beginPath();
        ctx.moveTo(b.x1, b.y1);
        ctx.lineTo(b.x2, b.y2);
        ctx.stroke();
        ctx.restore();
    }
}

function drawTowerProjectiles() {
    for (const p of towerProjectiles) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 18;
        ctx.fillStyle = hexToRgba(p.color, 0.42);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2;

        if (p.kind === 'bounty') {
            const r = 7;
            ctx.beginPath();
            ctx.moveTo(0, -r);
            ctx.lineTo(r * 0.8, 0);
            ctx.lineTo(0, r);
            ctx.lineTo(-r * 0.8, 0);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
        } else {
            const rad = p.kind === 'frost' ? 6.5 : 7;
            ctx.beginPath();
            ctx.arc(0, 0, rad, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
        }

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

function drawExplosions() {
    for (const ex of explosions) {
        const progress = 1 - clamp(ex.life / ex.maxLife, 0, 1);
        const alpha = clamp(ex.life / ex.maxLife, 0, 1);
        const r = Math.max(8, ex.maxRadius * (0.2 + 0.8 * progress));

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = hexToRgba(ex.color, 0.16 * alpha);
        ctx.beginPath();
        ctx.arc(ex.x, ex.y, r, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = ex.color;
        ctx.shadowColor = ex.color;
        ctx.shadowBlur = 18;
        ctx.lineWidth = 3 * alpha + 1;
        ctx.beginPath();
        ctx.arc(ex.x, ex.y, r, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = '#ff8bd0';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(ex.x, ex.y, r * 0.65, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
    }
}

function drawEnemies() {
    const nowPulse = performance.now() * 0.012;
    for (const e of enemies) {
        const flashOn = e.hitFlash > 0;

        // Attack beam (melee enemies only)
        if (e.attacking && !e.ranged) {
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

        // Core Siphon mark aura
        if (e.coreBonus > 0) {
            ctx.save();
            ctx.translate(e.x, e.y);
            ctx.strokeStyle = '#7dff5a';
            ctx.shadowColor = '#7dff5a';
            ctx.shadowBlur = 10;
            ctx.lineWidth = 1.6;
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.arc(0, 0, e.radius + 6, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }

        // Body
        ctx.save();
        ctx.translate(e.x, e.y);
        ctx.rotate(e.ranged ? -Math.PI / 2 : e.rot);
        ctx.shadowColor = e.slowed > 0 ? '#3898ff' : e.color;
        ctx.shadowBlur = flashOn ? 30 : 16;
        ctx.strokeStyle = flashOn ? '#ffffff' : (e.slowed > 0 ? '#7ad1ff' : e.color);
        ctx.fillStyle = hexToRgba(e.slowed > 0 ? '#3898ff' : e.color, flashOn ? 0.45 : 0.16);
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

        // Ranged shooter forward emitter barrel
        if (e.ranged) {
            ctx.save();
            ctx.translate(e.x, e.y);
            ctx.strokeStyle = e.color;
            ctx.shadowColor = e.color;
            ctx.shadowBlur = 10;
            ctx.lineWidth = 3;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-4, 0);
            ctx.lineTo(-e.radius - 7, 0);
            ctx.stroke();

            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        // Breach Bomb pulsing unstable core
        if (e.explodesOnWall) {
            const coreR = 4.5 + Math.sin(nowPulse + e.wobble) * 1.8;
            ctx.save();
            ctx.translate(e.x, e.y);
            ctx.fillStyle = '#ffe14d';
            ctx.shadowColor = '#ff4d3d';
            ctx.shadowBlur = 14;
            ctx.beginPath();
            ctx.arc(0, 0, Math.max(2.5, coreR), 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        // Shielded Sentinel energy barrier dome
        if (e.shield > 0) {
            const shieldAlpha = 0.45 + 0.45 * clamp(e.shield / Math.max(1, e.maxShield), 0, 1);
            ctx.save();
            ctx.translate(e.x, e.y);
            ctx.strokeStyle = `rgba(127, 233, 255, ${shieldAlpha})`;
            ctx.fillStyle = 'rgba(77, 210, 255, 0.10)';
            ctx.shadowColor = '#4dd2ff';
            ctx.shadowBlur = 14;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(0, 0, e.radius + 7, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Reinforced front shield arc facing the wall
            ctx.strokeStyle = '#d4f6ff';
            ctx.lineWidth = 3.2;
            ctx.beginPath();
            ctx.arc(0, 0, e.radius + 7, Math.PI * 0.62, Math.PI * 1.38);
            ctx.stroke();
            ctx.restore();
        }

        // Shield + Health bars
        const hasShieldBar = e.maxShield > 0 && e.shield > 0;
        const hasHpBar = e.hp < e.maxHp || hasShieldBar;
        if (hasHpBar) {
            const bw = e.radius * 2;
            const bx = e.x - bw / 2;
            const by = e.y - e.radius - (hasShieldBar ? 14 : 10);
            if (hasShieldBar) {
                ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
                ctx.fillRect(bx, by - 6, bw, 4);
                ctx.fillStyle = '#7fe9ff';
                ctx.fillRect(bx, by - 6, bw * clamp(e.shield / e.maxShield, 0, 1), 4);
            }
            ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
            ctx.fillRect(bx, by, bw, 4);
            ctx.fillStyle = e.color;
            ctx.fillRect(bx, by, bw * clamp(e.hp / e.maxHp, 0, 1), 4);
        }
    }
}

function drawEnemyProjectiles() {
    for (const ep of enemyProjectiles) {
        ctx.save();
        ctx.strokeStyle = hexToRgba(ep.color, 0.6);
        ctx.shadowColor = ep.color;
        ctx.shadowBlur = 14;
        ctx.lineWidth = 4.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(ep.x + 14, ep.y);
        ctx.lineTo(ep.x, ep.y);
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ep.x, ep.y, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

function drawPulses() {
    for (const p of pulses) {
        const mag = Math.hypot(p.vx, p.vy) || 1;
        const ux = p.vx / mag;
        const uy = p.vy / mag;
        const tailLen = p.isFragment ? 14 : 22;
        const tailX = p.x - ux * tailLen;
        const tailY = p.y - uy * tailLen;
        const col = p.color || '#00f0ff';

        ctx.save();
        // Outer energy wake
        ctx.strokeStyle = hexToRgba(col, p.isFragment ? 0.45 : 0.55);
        ctx.shadowColor = col;
        ctx.shadowBlur = p.isFragment ? 12 : 18;
        ctx.lineWidth = p.isFragment ? 4 : 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();

        // Inner plasma core beam
        ctx.strokeStyle = p.color ? '#ffffff' : '#c8fbff';
        ctx.shadowBlur = 10;
        ctx.lineWidth = p.isFragment ? 1.8 : 2.4;
        ctx.beginPath();
        ctx.moveTo(p.x - ux * (p.isFragment ? 9 : 14), p.y - uy * (p.isFragment ? 9 : 14));
        ctx.lineTo(p.x, p.y);
        ctx.stroke();

        // Glowing plasma head
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = col;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.isFragment ? 2.5 : 3.6, 0, Math.PI * 2);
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

function drawCoreDrops() {
    for (const d of coreDrops) {
        const scale = 1 + Math.sin(d.pulse) * 0.14;
        const r = (d.value > 1 ? 8 : 6.5) * scale;
        ctx.save();
        ctx.translate(d.x, d.y);
        ctx.shadowColor = '#ffe14d';
        ctx.shadowBlur = 14;
        ctx.fillStyle = 'rgba(255, 225, 77, 0.28)';
        ctx.strokeStyle = '#ffe14d';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.lineTo(r * 0.78, 0);
        ctx.lineTo(0, r);
        ctx.lineTo(-r * 0.78, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#ff2d95';
        ctx.shadowBlur = 6;
        ctx.beginPath();
        ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

function drawFloatingTexts() {
    for (const ft of floatingTexts) {
        const alpha = clamp(ft.life / ft.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = '700 13px Orbitron, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ffe14d';
        ctx.shadowColor = '#ffe14d';
        ctx.shadowBlur = 10;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
    }
}

function drawEmitterAndAim() {
    const showAim = state === STATE.PLAYING && prefs.aimGuide;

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

    // Plasma emitter node
    ctx.save();
    ctx.translate(origin.x, origin.y);
    ctx.rotate(aimAngle);
    ctx.shadowColor = '#00f0ff';
    ctx.shadowBlur = 22;

    // Containment ring
    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 2.2;
    ctx.fillStyle = 'rgba(0, 240, 255, 0.16)';
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Twin emitter prongs
    ctx.strokeStyle = '#9ff8ff';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(4, -6);
    ctx.lineTo(16, -3);
    ctx.moveTo(4, 6);
    ctx.lineTo(16, 3);
    ctx.stroke();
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

    if (bannerSubText) {
        ctx.font = '700 18px Orbitron, sans-serif';
        ctx.fillStyle = '#ffe14d';
        ctx.shadowColor = '#ffe14d';
        ctx.shadowBlur = 16;
        ctx.fillText(bannerSubText, W * 0.56, H * 0.32 + 44);
    }
    ctx.restore();
}

// ---------- Render ----------
function render() {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

    drawBackground();

    ctx.save();
    if (shake > 0 && prefs.screenShake) {
        ctx.translate(rand(-shake, shake) * 0.5, rand(-shake, shake) * 0.5);
    }

    drawWall();
    drawSlowZones();
    drawTowers();
    drawEnemies();
    drawEnemyProjectiles();
    drawPulses();
    drawTowerProjectiles();
    drawLaserBeams();
    drawLightningBolts();
    drawExplosions();
    drawParticles();
    drawCoreDrops();
    drawFloatingTexts();
    drawEmitterAndAim();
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
if (els.toggleTesting) {
    els.toggleTesting.addEventListener('change', () => {
        setTestingMode(els.toggleTesting.checked);
    });
}
els.btnUpgrades.addEventListener('click', openShop);
els.btnShopBack.addEventListener('click', closeShop);
els.btnTowers.addEventListener('click', openTowers);
els.btnTowersBack.addEventListener('click', closeTowers);
if (els.btnFactory) els.btnFactory.addEventListener('click', openFactory);
if (els.btnFactoryBack) els.btnFactoryBack.addEventListener('click', closeFactory);
if (els.btnFactoryTierUp) els.btnFactoryTierUp.addEventListener('click', upgradeFactoryTier);
if (els.btnFactoryMagUp) els.btnFactoryMagUp.addEventListener('click', upgradeFactoryMagazine);
for (const tabBtn of els.factoryTabs) {
    tabBtn.addEventListener('click', () => {
        activeFactoryTab = tabBtn.dataset.factoryTab || 'systems';
        renderFactory();
    });
}
if (els.btnSettings) els.btnSettings.addEventListener('click', () => openSettings('main'));
if (els.btnSettingsBack) {
    els.btnSettingsBack.addEventListener('click', () => {
        if (settingsPage === 'info') {
            settingsPage = 'main';
            resetConfirmArmed = false;
            renderSettingsView();
        } else {
            closeSettings();
        }
    });
}
if (els.btnSettingsTabMain) {
    els.btnSettingsTabMain.addEventListener('click', () => {
        settingsPage = 'main';
        resetConfirmArmed = false;
        renderSettingsView();
    });
}
if (els.btnSettingsTabInfo) {
    els.btnSettingsTabInfo.addEventListener('click', () => {
        settingsPage = 'info';
        resetConfirmArmed = false;
        renderSettingsView();
    });
}
if (els.toggleTestingSettings) {
    els.toggleTestingSettings.addEventListener('change', () => {
        setTestingMode(els.toggleTestingSettings.checked);
    });
}
if (els.toggleShake) {
    els.toggleShake.addEventListener('change', () => {
        prefs.screenShake = els.toggleShake.checked;
        savePrefs();
    });
}
if (els.toggleAimGuide) {
    els.toggleAimGuide.addEventListener('change', () => {
        prefs.aimGuide = els.toggleAimGuide.checked;
        savePrefs();
    });
}
if (els.btnOpenInfoEnemies) {
    els.btnOpenInfoEnemies.addEventListener('click', () => openSettings('info', 'enemies'));
}
if (els.btnOpenInfoSkills) {
    els.btnOpenInfoSkills.addEventListener('click', () => openSettings('info', 'skills'));
}
if (els.btnOpenInfoFeatures) {
    els.btnOpenInfoFeatures.addEventListener('click', () => openSettings('info', 'features'));
}
for (const tabBtn of els.infoSubtabs) {
    tabBtn.addEventListener('click', () => {
        activeInfoTab = tabBtn.dataset.infoTab || 'enemies';
        renderInfoGuide();
    });
}
if (els.btnResetProfile) {
    els.btnResetProfile.addEventListener('click', () => {
        if (!resetConfirmArmed) {
            resetConfirmArmed = true;
            renderSettingsView();
            return;
        }
        const fresh = defaultMeta(testingMode);
        meta.cores = fresh.cores;
        meta.upgrades = fresh.upgrades;
        meta.towers = fresh.towers;
        meta.factory = fresh.factory;
        resetFactoryDraft();
        saveMeta();
        applyBaseStats();
        updateHUD();
        refreshCores();
        resetConfirmArmed = false;
        renderSettingsView();
        if (els.settingsResetStatus) {
            els.settingsResetStatus.textContent = 'Profile reset to defaults.';
        }
    });
}
els.btnRestart.addEventListener('click', beginGame);
els.btnGameoverMenu.addEventListener('click', returnToMenu);
els.btnPause.addEventListener('click', pauseGame);
els.btnResume.addEventListener('click', resumeGame);
els.btnPauseEnd.addEventListener('click', () => endRound(true));
els.btnInfoClose.addEventListener('click', closeUpgradeInfo);
els.btnInfoOk.addEventListener('click', closeUpgradeInfo);
els.infoOverlay.addEventListener('click', (e) => {
    if (e.target === els.infoOverlay) closeUpgradeInfo();
});

for (const btn of els.buyModeBtns) {
    btn.addEventListener('click', () => {
        buyMode = btn.dataset.buyMode || '1';
        if (state === STATE.TOWERS) renderTowers();
        else renderShop();
    });
}

window.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();
    const typingInInput = document.activeElement && document.activeElement.tagName === 'INPUT';
    if (key === 'escape' || (key === 'p' && !typingInInput)) {
        if (els.infoOverlay && !els.infoOverlay.classList.contains('hidden')) {
            if (key === 'escape') {
                e.preventDefault();
                closeUpgradeInfo();
            }
            return;
        }
        if (state === STATE.PLAYING) {
            e.preventDefault();
            pauseGame();
        } else if (state === STATE.PAUSED) {
            e.preventDefault();
            resumeGame();
        } else if (state === STATE.SHOP) {
            e.preventDefault();
            closeShop();
        } else if (state === STATE.TOWERS) {
            e.preventDefault();
            closeTowers();
        } else if (state === STATE.FACTORY) {
            e.preventDefault();
            closeFactory();
        } else if (state === STATE.SETTINGS) {
            e.preventDefault();
            closeSettings();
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
                state, wave, kills, runTime, runCores,
                runDamage: JSON.parse(JSON.stringify(runDamage)),
                testingMode,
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
                pulses: pulses.length,
                spawnRemaining: Math.max(0, spawnQueue.length - spawnIndex)
            };
        },
        listEnemies() {
            return enemies.map(e => ({
                type: e.type, x: Math.round(e.x), y: Math.round(e.y),
                hp: Math.round(e.hp), shield: Math.round(e.shield || 0), attacking: e.attacking
            }));
        },
        aimAt(x, y) { updatePointer(x, y); },
        clearEnemies() { enemies = []; },
        forceWaveClear() { enemies = []; spawnQueue = []; spawnIndex = 0; waveClearTimer = 0.69; },
        damageWall(n) { damageWall(n, wallW + 6, H / 2); },
        healWall() { wall.health = wall.max; updateHUD(); },
        beginGame() { beginGame(); },
        pause() { pauseGame(); },
        resume() { resumeGame(); },
        continueWave() { completeWave(); },
        menu() { returnToMenu(); },
        openShop() { openShop(); },
        closeShop() { closeShop(); },
        openTowers() { openTowers(); },
        closeTowers() { closeTowers(); },
        openFactory() { openFactory(); },
        closeFactory() { closeFactory(); },
        openSettings(page, tab) { openSettings(page, tab); },
        closeSettings() { closeSettings(); },
        setTestingMode(enabled) { setTestingMode(enabled); },
        addCores(n) { meta.cores += Math.max(0, Math.floor(n)); saveMeta(); refreshCores(); if (state === STATE.SHOP) renderShop(); if (state === STATE.TOWERS) renderTowers(); if (state === STATE.FACTORY) renderFactory(); },
        resetMeta() { const d = defaultMeta(testingMode); meta.cores = d.cores; Object.assign(meta.upgrades, d.upgrades); meta.towers = d.towers; meta.factory = d.factory; resetFactoryDraft(); saveMeta(); refreshCores(); if (state === STATE.SHOP) renderShop(); if (state === STATE.TOWERS) renderTowers(); if (state === STATE.FACTORY) renderFactory(); }
    };
}

// ---------- Boot ----------
function init() {
    resize();
    syncPreferenceToggles();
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
