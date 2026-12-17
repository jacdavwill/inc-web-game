// ==========================================================================
// NEON WALL — Plasma Defense
// A canvas arcade game: aim glowing plasma pulses from an energy wall on the
// left and stop geometric neon enemies before they tear the barrier down.
// ==========================================================================

import {
    FACTORY_CONFIG,
    STAR_SYSTEMS,
    ORE_TIERS,
    GALAXY_PLANETS,
    MATERIAL_STAGES,
    COMPONENT_SHAPES,
    FACTORY_MACHINES,
    MACHINE_BLUEPRINTS,
    COMPONENT_BLUEPRINTS,
    findSystem,
    findOre,
    findPlanet,
    findMachine,
    componentKey,
    getComponentDef,
    workbenchSlotCount,
    workbenchSlotUpgradeCost,
    machineSpeedMultiplier,
    machineCycleTime,
    machineJobSnapshot,
    canAcceptWorkbenchItem,
    isMachineItem,
    normalizeMaterialTier,
    canMachineItemUpgrade,
    applyMachineItemToMachine,
    applyOverflowMachineItemToMachine,
    loadWorkbenchSlotIntoMachine,
    loadOverflowItemIntoMachine,
    moveWorkbenchSlotItems,
    moveOverflowItemToSlot,
    flushWorkbenchOverflow,
    cancelMachineJob,
    getAllBlueprints,
    getBlueprintByKey,
    getMachineBlueprint,
    getMachineBlueprintForTier,
    getComponentBlueprintForTier,
    getTierColor,
    blueprintCenteredOffset,
    pasteBlueprintGhost,
    clearCraftGhost,
    canPlaceOnCraftCell,
    placeInventoryItemOnWorkbench,
    placeOverflowItemOnWorkbench,
    moveCraftingGridItem,
    removeCraftingGridItem,
    clearCraftingGridToInventory,
    pullGhostCellFromInventory,
    matchCraftingWorkbench,
    produceFromCraftingWorkbench,
    planetMineRate,
    planetShipSpeed,
    planetCargoCap,
    planetRoundTripTime,
    planetShippedPerSec,
    planetBufferCap,
    planetTotalBuffer,
    planetShipCargoTotal,
    planetStatCostAt,
    planetBulkUpgradeInfo,
    syncUnlockedFamiliesFromPlanets,
    defaultFactoryState,
    sanitizeFactoryState,
    unlockedPlanetCount,
    nextLockedPlanet,
    isPlanetUnlockable,
    stepFactorySimulation
} from './factory.js';

// Denomination suffixes: M million, B billion, T trillion, then single letters
// (skipping b/m/t to avoid clashing with the larger suffixes).
const NUMBER_SUFFIXES = ['', '', 'M', 'B', 'T', 'a', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l', 'n', 'o', 'p', 'q', 'r', 's', 'u', 'v', 'w', 'x', 'y', 'z'];

// Formats any displayed number: values under one million use grouped digits
// (e.g. 12,345), larger values use a compact denomination (e.g. 1.234 M).
function formatNumber(value) {
    const n = Number(value);
    if (!Number.isFinite(n)) return '0';
    const sign = n < 0 ? '-' : '';
    const abs = Math.abs(n);
    if (abs < 999999.5) {
        return sign + Math.round(abs).toLocaleString();
    }
    let tier = Math.floor(Math.log10(abs) / 3);
    let scaled = abs / Math.pow(1000, tier);
    // Rounding can push the mantissa to 1000; promote to the next suffix.
    if (scaled >= 999.9995) {
        tier += 1;
        scaled = 1;
    }
    tier = Math.min(tier, NUMBER_SUFFIXES.length - 1);
    let mantissa = scaled.toFixed(3).replace(/\.?0+$/, '');
    if (!mantissa) mantissa = '0';
    return `${sign}${mantissa} ${NUMBER_SUFFIXES[tier]}`;
}

function formatCompactCount(n) {
    return formatNumber(n);
}

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

const els = {
    wallFill: document.getElementById('wall-fill'),
    wallText: document.getElementById('wall-text'),
    waveText: document.getElementById('wave-text'),
    enemiesText: document.getElementById('enemies-text'),
    killsText: document.getElementById('kills-text'),
    coresText: document.getElementById('cores-text'),
    hint: document.getElementById('hint'),
    menu: document.getElementById('menu-overlay'),
    menuCores: document.getElementById('menu-cores'),
    toggleTesting: document.getElementById('toggle-testing'),
    btnMenuReset: document.getElementById('btn-menu-reset'),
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
    machineInfoOverlay: document.getElementById('machine-info-overlay'),
    machineInfoIcon: document.getElementById('machine-info-icon'),
    machineInfoStage: document.getElementById('machine-info-stage'),
    machineInfoTitle: document.getElementById('machine-info-title'),
    machineInfoSpeed: document.getElementById('machine-info-speed'),
    machineInfoDesc: document.getElementById('machine-info-desc'),
    machineInfoRecipes: document.getElementById('machine-info-recipes'),
    btnMachineInfoClose: document.getElementById('btn-machine-info-close'),
    btnMachineInfoOk: document.getElementById('btn-machine-info-ok'),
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
    factoryCores: document.getElementById('factory-cores'),
    factoryTierLabel: document.getElementById('factory-tier-label'),
    factoryBody: document.getElementById('factory-body'),
    factoryTabs: Array.from(document.querySelectorAll('[data-factory-tab]')),
    btnMine: document.getElementById('btn-mine'),
    mineOverlay: document.getElementById('mine-overlay'),
    btnMineBack: document.getElementById('btn-mine-back'),
    mineShipsText: document.getElementById('mine-ships-text'),
    mineCores: document.getElementById('mine-cores'),
    galaxyCanvas: document.getElementById('galaxy-canvas'),
    btnGalaxyCenter: document.getElementById('btn-galaxy-center'),
    btnGalaxyFit: document.getElementById('btn-galaxy-fit'),
    btnGalaxyNext: document.getElementById('btn-galaxy-next'),
    btnGalaxyZoomOut: document.getElementById('btn-galaxy-zoom-out'),
    btnGalaxyZoomIn: document.getElementById('btn-galaxy-zoom-in'),
    mineTabs: Array.from(document.querySelectorAll('[data-mine-tab]')),
    mineSidebarBody: document.getElementById('mine-sidebar-body'),
    mineFilterFamily: document.getElementById('mine-filter-family'),
    mineSortBy: document.getElementById('mine-sort-by'),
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
const STATE = { MENU: 'menu', PLAYING: 'playing', PAUSED: 'paused', GAMEOVER: 'gameover', SHOP: 'shop', TOWERS: 'towers', FACTORY: 'factory', MINE: 'mine', SETTINGS: 'settings' };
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
const TESTING_START_CORES = 1000000000;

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

function metaDamageMult(lvl) {
    return 1 + 0.045 * Math.pow(Math.max(0, lvl), 0.70);
}
function metaFireRateMult(lvl) {
    return 1 + 0.03 * Math.pow(Math.max(0, lvl), 0.68);
}
function metaWallMult(lvl) {
    return 1 + 0.045 * Math.pow(Math.max(0, lvl), 0.70);
}
function metaRegenValue(lvl) {
    return 0.35 * Math.pow(Math.max(0, lvl), 0.68);
}
function metaVelocityMult(lvl) {
    return 1 + 0.02 * Math.pow(Math.max(0, lvl), 0.65);
}
function metaScavengerMult(lvl) {
    return 1 + 0.03 * Math.pow(Math.max(0, lvl), 0.68);
}

const META_UPGRADES = [
    {
        id: 'damage',
        icon: '▲',
        name: 'Plasma Output',
        max: Infinity,
        baseCost: 10,
        stepCost: 2,
        costGrowth: 1.14,
        blurb: 'Boosts pulse damage (unlimited, diminishing returns)',
        stat: (lvl) => `Damage: ${(BASE_DAMAGE * metaDamageMult(lvl)).toFixed(1)} (+${((metaDamageMult(lvl) - 1) * 100).toFixed(1)}%)`,
        details: 'Increases the base energy damage dealt by every plasma pulse you fire. Unlimited levels with diminishing returns as upgrade costs scale faster than output.',
        increment: (lvl) => {
            const cur = BASE_DAMAGE * metaDamageMult(lvl);
            const next = BASE_DAMAGE * metaDamageMult(lvl + 1);
            return `+${(next - cur).toFixed(2)} damage next level (diminishing)`;
        }
    },
    {
        id: 'firerate',
        icon: '⚡',
        name: 'Pulse Capacitor',
        max: Infinity,
        baseCost: 12,
        stepCost: 2,
        costGrowth: 1.15,
        blurb: 'Boosts emitter fire rate (unlimited, diminishing returns)',
        stat: (lvl) => `Rate: ${(metaFireRateMult(lvl) / BASE_FIRE_INTERVAL).toFixed(2)}/s (+${((metaFireRateMult(lvl) - 1) * 100).toFixed(1)}%)`,
        details: 'Accelerates how rapidly your emitter cycles and fires plasma bursts. Unlimited levels with diminishing marginal speed gains.',
        increment: (lvl) => {
            const cur = metaFireRateMult(lvl) / BASE_FIRE_INTERVAL;
            const next = metaFireRateMult(lvl + 1) / BASE_FIRE_INTERVAL;
            return `+${(next - cur).toFixed(3)}/s fire rate next level (diminishing)`;
        }
    },
    {
        id: 'wall',
        icon: '▮',
        name: 'Energy Barrier',
        max: Infinity,
        baseCost: 10,
        stepCost: 2,
        costGrowth: 1.13,
        blurb: 'Boosts max wall integrity (unlimited, diminishing returns)',
        stat: (lvl) => `Wall HP: ${formatNumber(START_WALL_HP * metaWallMult(lvl))} (+${((metaWallMult(lvl) - 1) * 100).toFixed(1)}%)`,
        details: 'Reinforces the neon containment barrier so your wall starts every run with higher maximum integrity. Unlimited levels with diminishing returns.',
        increment: (lvl) => {
            const cur = Math.round(START_WALL_HP * metaWallMult(lvl));
            const next = Math.round(START_WALL_HP * metaWallMult(lvl + 1));
            return `+${formatNumber(next - cur)} max HP next level (diminishing)`;
        }
    },
    {
        id: 'regen',
        icon: '↻',
        name: 'Auto-Repair',
        max: Infinity,
        baseCost: 16,
        stepCost: 3,
        costGrowth: 1.16,
        blurb: 'Restores wall HP/sec (unlimited, diminishing returns)',
        stat: (lvl) => `Regen: ${metaRegenValue(lvl).toFixed(2)} HP/s`,
        details: 'Installs self-healing energy conduits in the wall that restore Wall Integrity every second. Unlimited levels with diminishing returns.',
        increment: (lvl) => {
            const delta = metaRegenValue(lvl + 1) - metaRegenValue(lvl);
            return `+${delta.toFixed(2)} HP/s next level (diminishing)`;
        }
    },
    {
        id: 'arrows',
        icon: '»',
        name: 'Plasma Velocity',
        max: Infinity,
        baseCost: 10,
        stepCost: 1.5,
        costGrowth: 1.13,
        blurb: 'Boosts pulse speed (unlimited, diminishing returns)',
        stat: (lvl) => `Speed: ${Math.round(BASE_PULSE_SPEED * metaVelocityMult(lvl))} px/s (+${((metaVelocityMult(lvl) - 1) * 100).toFixed(1)}%)`,
        details: 'Boosts plasma pulse velocity so energy bolts cross the battlefield faster. Unlimited levels with diminishing returns.',
        increment: (lvl) => {
            const delta = Math.round(BASE_PULSE_SPEED * (metaVelocityMult(lvl + 1) - metaVelocityMult(lvl)));
            return `+${delta} px/s next level (diminishing)`;
        }
    },
    {
        id: 'scavenger',
        icon: '◈',
        name: 'Scavenger',
        max: Infinity,
        baseCost: 18,
        stepCost: 3,
        costGrowth: 1.17,
        blurb: 'Boosts core yields (unlimited, diminishing returns)',
        stat: (lvl) => `Bonus: +${((metaScavengerMult(lvl) - 1) * 100).toFixed(1)}% cores`,
        details: 'Increases the cores dropped by defeated enemies and earned from wave-clear bonuses. Unlimited levels with diminishing returns.',
        increment: (lvl) => {
            const delta = (metaScavengerMult(lvl + 1) - metaScavengerMult(lvl)) * 100;
            return `+${delta.toFixed(2)}% cores next level (diminishing)`;
        }
    },
    {
        id: 'pierce',
        icon: '➤',
        name: 'Phase Piercing',
        max: Infinity,
        baseCost: 75,
        costMult: 3.4,
        blurb: '+1 enemy pierced per pulse (steep cost scaling)',
        stat: (lvl) => `Pierce: ${lvl} ${lvl === 1 ? 'enemy' : 'enemies'}`,
        details: 'Stabilizes plasma coherence so each energy pulse punches straight through additional targets. Unlimited levels with steep exponential cost scaling.',
        increment: '+1 additional enemy pierced / level (3.4× cost per level)'
    },
    {
        id: 'multishot',
        icon: '⋔',
        name: 'Multishot',
        max: Infinity,
        baseCost: 120,
        costMult: 4.8,
        blurb: '+1 pulse per burst (steep cost scaling)',
        stat: (lvl) => `Burst: ${1 + lvl} ${1 + lvl === 1 ? 'pulse' : 'pulses'}`,
        details: 'Fires an extra plasma pulse in a forward spread fan on every burst. Unlimited levels with very steep exponential cost scaling.',
        increment: '+1 plasma pulse fired per burst / level (4.8× cost per level)'
    }
];

const TOWER_SLOTS = [
    { id: 0, name: 'North Bastion', posLabel: 'Upper Wall', yFrac: 0.22, unlockCost: 45, secondSlotCost: 850 },
    { id: 1, name: 'Center Bastion', posLabel: 'Mid Wall', yFrac: 0.50, unlockCost: 160, secondSlotCost: 2200 },
    { id: 2, name: 'South Bastion', posLabel: 'Lower Wall', yFrac: 0.78, unlockCost: 420, secondSlotCost: 5200 }
];

const TOWER_SKILLS = [
    {
        id: 'concussion',
        icon: '✸',
        name: 'Concussion Pulses',
        color: '#a06bff',
        unlockCost: 50,
        max: Infinity,
        baseCost: 18,
        stepCost: 4,
        costGrowth: 1.18,
        blurb: 'Fires exploding energy pulses with area damage and knockback.',
        details: 'Equippable on any unlocked wall tower. Launches unstable concussion spheres that detonate in a shockwave with diminishing returns across unlimited levels.',
        increment: 'Scaling damage, radius & recharge (diminishing returns)',
        damage: (lvl) => 18 * (1 + 0.08 * Math.pow(Math.max(0, lvl - 1), 0.68)),
        radius: (lvl) => 86 * (1 + 0.025 * Math.pow(Math.max(0, lvl - 1), 0.55)),
        cooldown: (lvl) => 2.0 / (1 + 0.02 * Math.pow(Math.max(0, lvl - 1), 0.55)),
        knockback: 16,
        stat: (lvl) => {
            const l = Math.max(1, lvl);
            const dmg = (18 * (1 + 0.08 * Math.pow(l - 1, 0.68))).toFixed(1);
            const rad = Math.round(86 * (1 + 0.025 * Math.pow(l - 1, 0.55)));
            const cd = (2.0 / (1 + 0.02 * Math.pow(l - 1, 0.55))).toFixed(2);
            return `DMG ${dmg} · Radius ${rad}px · Every ${cd}s`;
        }
    },
    {
        id: 'lightning',
        icon: '⚡',
        name: 'Chain Lightning',
        color: '#ffe14d',
        unlockCost: 110,
        max: Infinity,
        baseCost: 22,
        stepCost: 5,
        costGrowth: 1.19,
        blurb: 'Strikes with high-voltage lightning that arcs across nearby enemies.',
        details: 'Discharges an electrical arc that jumps between nearby targets with diminishing returns across unlimited levels.',
        increment: 'Scaling arc damage, chain targets & recharge (diminishing returns)',
        damage: (lvl) => 14 * (1 + 0.075 * Math.pow(Math.max(0, lvl - 1), 0.68)),
        chains: (lvl) => 3 + Math.floor(Math.pow(Math.max(0, lvl - 1), 0.42) * 0.55),
        chainRange: 190,
        cooldown: (lvl) => 1.8 / (1 + 0.02 * Math.pow(Math.max(0, lvl - 1), 0.55)),
        stat: (lvl) => {
            const l = Math.max(1, lvl);
            const dmg = (14 * (1 + 0.075 * Math.pow(l - 1, 0.68))).toFixed(1);
            const ch = 3 + Math.floor(Math.pow(l - 1, 0.42) * 0.55);
            const cd = (1.8 / (1 + 0.02 * Math.pow(l - 1, 0.55))).toFixed(2);
            return `DMG ${dmg} · ${ch} targets · Every ${cd}s`;
        }
    },
    {
        id: 'bounty',
        icon: '◈',
        name: 'Core Siphon',
        color: '#7dff5a',
        unlockCost: 145,
        max: Infinity,
        baseCost: 24,
        stepCost: 5,
        costGrowth: 1.20,
        blurb: 'Marks enemies so they drop bonus cores when destroyed.',
        details: 'Fires a tracking siphon bolt that amplifies cores dropped when that enemy is killed, scaling with diminishing returns across unlimited levels.',
        increment: 'Scaling core yield, damage & recharge (diminishing returns)',
        damage: (lvl) => 9 * (1 + 0.065 * Math.pow(Math.max(0, lvl - 1), 0.68)),
        coreBonus: (lvl) => 0.40 + 0.04 * Math.pow(Math.max(0, lvl - 1), 0.62),
        cooldown: (lvl) => 1.65 / (1 + 0.02 * Math.pow(Math.max(0, lvl - 1), 0.55)),
        stat: (lvl) => {
            const l = Math.max(1, lvl);
            const bonusPct = Math.round((0.40 + 0.04 * Math.pow(l - 1, 0.62)) * 100);
            const dmg = (9 * (1 + 0.065 * Math.pow(l - 1, 0.68))).toFixed(1);
            const cd = (1.65 / (1 + 0.02 * Math.pow(l - 1, 0.55))).toFixed(2);
            return `+${bonusPct}% Cores · DMG ${dmg} · Every ${cd}s`;
        }
    },
    {
        id: 'frost',
        icon: '❄',
        name: 'Cryo Surge',
        color: '#3898ff',
        unlockCost: 95,
        max: Infinity,
        baseCost: 20,
        stepCost: 4,
        costGrowth: 1.18,
        blurb: 'Creates lingering cryo splash zones that slow and damage enemies.',
        details: 'Launches a cryogenic canister that bursts into a persistent freezing field with diminishing returns across unlimited levels.',
        increment: 'Scaling damage, slow, duration & radius (diminishing returns)',
        damage: (lvl) => 11 * (1 + 0.07 * Math.pow(Math.max(0, lvl - 1), 0.68)),
        radius: (lvl) => 92 * (1 + 0.024 * Math.pow(Math.max(0, lvl - 1), 0.55)),
        slow: (lvl) => 0.85 - 0.50 / (1 + 0.03 * Math.pow(Math.max(0, lvl - 1), 0.58)),
        duration: (lvl) => 3.2 * (1 + 0.018 * Math.pow(Math.max(0, lvl - 1), 0.55)),
        cooldown: (lvl) => 2.5 / (1 + 0.018 * Math.pow(Math.max(0, lvl - 1), 0.55)),
        stat: (lvl) => {
            const l = Math.max(1, lvl);
            const slowPct = ((0.85 - 0.50 / (1 + 0.03 * Math.pow(l - 1, 0.58))) * 100).toFixed(1);
            const dur = (3.2 * (1 + 0.018 * Math.pow(l - 1, 0.55))).toFixed(1);
            const rad = Math.round(92 * (1 + 0.024 * Math.pow(l - 1, 0.55)));
            return `Slow ${slowPct}% (${dur}s) · ${rad}px`;
        }
    },
    {
        id: 'laser',
        icon: '⌖',
        name: 'Piercing Laser',
        color: '#ff2d95',
        unlockCost: 190,
        max: Infinity,
        baseCost: 28,
        stepCost: 6,
        costGrowth: 1.20,
        blurb: 'Fires an intense energy laser that pierces every enemy in its path.',
        details: 'Charges and unleashes a full-field hyper-laser piercing unlimited targets, scaling with diminishing returns across unlimited levels.',
        increment: 'Scaling laser damage & faster recharge (diminishing returns)',
        damage: (lvl) => 26 * (1 + 0.085 * Math.pow(Math.max(0, lvl - 1), 0.68)),
        beamWidth: 11,
        cooldown: (lvl) => 2.35 / (1 + 0.02 * Math.pow(Math.max(0, lvl - 1), 0.55)),
        stat: (lvl) => {
            const l = Math.max(1, lvl);
            const dmg = (26 * (1 + 0.085 * Math.pow(l - 1, 0.68))).toFixed(1);
            const cd = (2.35 / (1 + 0.02 * Math.pow(l - 1, 0.55))).toFixed(2);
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
                fresh.upgrades[u.id] = Math.max(0, Math.floor(level));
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
                            ? Math.max(unlocked ? 1 : 0, Math.floor(savedSkill.level))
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
    // Testing mode is a sandbox: keep the balance at the full starting grant.
    if (isTesting && fresh.cores < TESTING_START_CORES) {
        fresh.cores = TESTING_START_CORES;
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

let menuResetArmed = false;
let menuResetTimer = null;

function clearMenuResetState() {
    menuResetArmed = false;
    if (menuResetTimer) {
        clearTimeout(menuResetTimer);
        menuResetTimer = null;
    }
    if (els.btnMenuReset) {
        els.btnMenuReset.classList.remove('is-armed', 'is-done');
        els.btnMenuReset.textContent = 'RESET';
    }
}

function resetCurrentProfile() {
    const fresh = defaultMeta(testingMode);
    meta.cores = fresh.cores;
    meta.upgrades = fresh.upgrades;
    meta.towers = fresh.towers;
    // A reset starts with a clean slate: keep machine/system defaults but empty inventory.
    meta.factory = defaultFactoryState({ seedInventory: false });
    activeTowerPicker = null;
    selectedPlanetId = 'p1';
    activeFactoryTab = 'machines';
    activeMineTab = 'planet';
    activeCraftBlueprintKey = 'machine:crusher:2';
    bpSearchQuery = '';
    bpTypeFilter = 'all';
    bpTierFilter = 'all';
    saveMeta();
    applyBaseStats();
    updateHUD();
    refreshCores();
    if (state === STATE.SHOP) renderShop();
    if (state === STATE.TOWERS) renderTowers();
    if (state === STATE.FACTORY) renderFactory();
    if (state === STATE.MINE) renderMine();
}

function setTestingMode(enabled) {
    testingMode = Boolean(enabled);
    try {
        localStorage.setItem(TESTING_MODE_KEY, String(testingMode));
    } catch (e) {
        // Ignore storage errors.
    }
    activeTowerPicker = null;
    resetConfirmArmed = false;
    clearMenuResetState();
    activeCraftBlueprintKey = 'machine:crusher:2';
    bpSearchQuery = '';
    bpTypeFilter = 'all';
    bpTierFilter = 'all';
    meta = loadMeta(testingMode);
    syncPreferenceToggles();
    applyBaseStats();
    updateHUD();
    refreshCores();
    if (state === STATE.SHOP) renderShop();
    if (state === STATE.TOWERS) renderTowers();
    if (state === STATE.FACTORY) renderFactory();
    if (state === STATE.MINE) renderMine();
    if (state === STATE.SETTINGS) renderSettingsView();
}

function metaLevel(id) {
    return meta.upgrades[id] || 0;
}

function metaCostAt(upgrade, level) {
    if (upgrade.costMult) {
        const raw = upgrade.baseCost * Math.pow(upgrade.costMult, level);
        return Number.isFinite(raw) ? Math.round(raw) : Infinity;
    }
    const growth = upgrade.costGrowth || 1;
    const step = upgrade.stepCost || 0;
    const raw = upgrade.baseCost * Math.pow(growth, level) + step * level;
    return Number.isFinite(raw) ? Math.round(raw) : Infinity;
}

function bulkPurchaseInfo(upgrade, mode) {
    const level = metaLevel(upgrade.id);

    if (mode === 'max') {
        let count = 0;
        let total = 0;
        for (let i = 0; i < 10000; i++) {
            const c = metaCostAt(upgrade, level + i);
            if (!Number.isFinite(c) || total + c > meta.cores) break;
            total += c;
            count += 1;
        }
        if (count === 0) {
            return { count: 1, cost: metaCostAt(upgrade, level), maxed: false, affordable: false };
        }
        return { count, cost: total, maxed: false, affordable: true };
    }

    const target = mode === '10' ? 10 : 1;
    let total = 0;
    for (let i = 0; i < target; i++) {
        const c = metaCostAt(upgrade, level + i);
        if (!Number.isFinite(c)) {
            total = Infinity;
            break;
        }
        total += c;
    }
    return { count: target, cost: total, maxed: false, affordable: Number.isFinite(total) && meta.cores >= total };
}

function refreshCores() {
    if (els.menuCores) els.menuCores.textContent = formatNumber(meta.cores);
    if (els.shopCores) els.shopCores.textContent = formatNumber(meta.cores);
    if (els.towersCores) els.towersCores.textContent = formatNumber(meta.cores);
    if (els.factoryCores) els.factoryCores.textContent = formatNumber(meta.cores);
    if (els.mineCores) els.mineCores.textContent = formatNumber(meta.cores);
    if (els.coresText) els.coresText.textContent = `◈ ${formatNumber(meta.cores)}`;
    refreshFactoryHeader();
    refreshMineHeader();
}

function grantWaveCores() {
    const bounty = metaScavengerMult(metaLevel('scavenger'));
    const earned = Math.round((2 + Math.floor(wave * 0.5)) * bounty);
    meta.cores += earned;
    runCores += earned;
    saveMeta();
    refreshCores();
    return earned;
}

function applyBaseStats() {
    player.damage = BASE_DAMAGE * metaDamageMult(metaLevel('damage'));
    player.fireInterval = BASE_FIRE_INTERVAL / metaFireRateMult(metaLevel('firerate'));
    player.pulseSpeed = BASE_PULSE_SPEED * metaVelocityMult(metaLevel('arrows'));
    player.pierce = metaLevel('pierce');
    player.multishot = 1 + metaLevel('multishot');
    player.spread = 0.07;
    player.regen = metaRegenValue(metaLevel('regen'));
    player.cooldown = Math.min(0.3, player.fireInterval);

    wall.max = Math.round(START_WALL_HP * metaWallMult(metaLevel('wall')));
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
        const pct = Math.min(100, (1 - 1 / (1 + level * 0.08)) * 100);
        const disabled = !info.affordable;

        const card = document.createElement('div');
        card.className = 'shop-card';
        card.dataset.id = upgrade.id;
        card.setAttribute('role', 'button');
        card.tabIndex = disabled ? -1 : 0;
        if (!info.affordable) card.classList.add('is-poor');
        if (disabled) card.classList.add('is-disabled');

        const costLabel = `${info.count > 1 ? `+${info.count} · ` : ''}◈ ${formatNumber(info.cost)}`;

        card.innerHTML = `
            <span class="shop-card-top">
                <span class="shop-icon">${upgrade.icon}</span>
                <span class="shop-card-right">
                    <span class="shop-lvl">LVL ${formatNumber(level)}</span>
                    <button type="button" class="shop-info-btn" aria-label="Details for ${upgrade.name}" title="Upgrade info">i</button>
                </span>
            </span>
            <span class="shop-name">${upgrade.name}</span>
            <span class="shop-desc">${upgrade.blurb}</span>
            <span class="shop-stat">${upgrade.stat(level)}</span>
            <span class="shop-meta">
                <span class="shop-progress" aria-label="Level ${level}, unlimited">
                    <span class="shop-progress-fill" style="width: ${pct.toFixed(1)}%"></span>
                </span>
                <span class="shop-cost">${costLabel}</span>
            </span>
        `;
        card.setAttribute('aria-label', `Buy ${info.count} level${info.count > 1 ? 's' : ''} of ${upgrade.name} for ${formatNumber(info.cost)} cores`);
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
    const milestone = Math.max(10, Math.ceil((level + 1) / 10) * 10);
    els.infoIcon.textContent = upgrade.icon;
    els.infoTitle.textContent = upgrade.name.toUpperCase();
    els.infoDesc.textContent = upgrade.details;
    els.infoIncrement.textContent = typeof upgrade.increment === 'function' ? upgrade.increment(level) : upgrade.increment;
    els.infoCurrent.textContent = `LVL ${formatNumber(level)} — ${upgrade.stat(level)}`;
    els.infoMax.textContent = 'Unlimited (Diminishing Returns)';
    els.infoCapEffect.textContent = `At LVL ${formatNumber(milestone)}: ${upgrade.stat(milestone)}`;
    showOverlay(els.infoOverlay);
}

function closeUpgradeInfo() {
    els.infoOverlay.classList.add('hidden');
}

function buyMetaUpgrade(upgrade) {
    const info = bulkPurchaseInfo(upgrade, buyMode);
    if (!info.affordable || info.count <= 0) return;

    meta.cores -= info.cost;
    meta.upgrades[upgrade.id] = metaLevel(upgrade.id) + info.count;
    saveMeta();

    renderShop();
    const card = els.shopGrid.querySelector(`[data-id="${upgrade.id}"]`);
    if (card) card.classList.add('bought');
}

// ---------- Skill Towers Hub ----------
function towerSkillUpgradeCost(skill, level) {
    const raw = skill.baseCost * Math.pow(skill.costGrowth, level) + skill.stepCost * level;
    return Number.isFinite(raw) ? Math.round(raw) : Infinity;
}

function towerSkillBulkPurchaseInfo(skill, mode) {
    const skState = meta.towers.skills[skill.id];
    const level = skState && skState.unlocked ? skState.level : 0;

    if (mode === 'max') {
        let count = 0;
        let total = 0;
        for (let i = 0; i < 10000; i++) {
            const c = towerSkillUpgradeCost(skill, level + i);
            if (!Number.isFinite(c) || total + c > meta.cores) break;
            total += c;
            count += 1;
        }
        if (count === 0) {
            return { count: 1, cost: towerSkillUpgradeCost(skill, level), maxed: false, affordable: false };
        }
        return { count, cost: total, maxed: false, affordable: true };
    }

    const target = mode === '10' ? 10 : 1;
    let total = 0;
    for (let i = 0; i < target; i++) {
        const c = towerSkillUpgradeCost(skill, level + i);
        if (!Number.isFinite(c)) {
            total = Infinity;
            break;
        }
        total += c;
    }
    return { count: target, cost: total, maxed: false, affordable: Number.isFinite(total) && meta.cores >= total };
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
            btn.textContent = `Unlock Tower · ◈ ${formatNumber(slotDef.unlockCost)}`;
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
                        <span class="tower-socket-hint">Unlock · ◈ ${formatNumber(slotDef.secondSlotCost)}</span>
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
            ? `LVL ${formatNumber(level)}`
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
            btn.textContent = `Unlock Skill · ◈ ${formatNumber(skill.unlockCost)}`;
            btn.disabled = meta.cores < skill.unlockCost;
            btn.addEventListener('click', () => unlockTowerSkill(skill));
        } else {
            btn.textContent = `Upgrade${info.count > 1 ? ` +${info.count}` : ''} · ◈ ${formatNumber(info.cost)}`;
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
    const milestone = Math.max(10, Math.ceil((lvl + 1) / 10) * 10);
    els.infoIcon.textContent = skill.icon;
    els.infoTitle.textContent = skill.name.toUpperCase();
    els.infoDesc.textContent = skill.details;
    els.infoIncrement.textContent = skill.increment;
    els.infoCurrent.textContent = unlocked
        ? `LVL ${formatNumber(lvl)} — ${skill.stat(lvl)}`
        : `Locked — Base: ${skill.stat(1)}`;
    els.infoMax.textContent = 'Unlimited (Diminishing Returns)';
    els.infoCapEffect.textContent = `At LVL ${formatNumber(milestone)}: ${skill.stat(milestone)}`;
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
    const n = player.multishot;
    const totalFan = Math.min(Math.PI * 0.68, player.spread * (n - 1));
    const step = n > 1 ? totalFan / (n - 1) : 0;
    const start = aimAngle - totalFan / 2;

    const shotDamage = player.damage;
    const shotPierce = player.pierce;
    const nextInterval = player.fireInterval;

    for (let i = 0; i < n; i++) {
        const a = start + step * i;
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
            source: 'plasma',
            color: null,
            areaRadius: 0,
            areaDamage: 0,
            controlSlow: 0,
            signatures: null,
            isFragment: false,
            hit: new Set(),
            life: PULSE_LIFETIME,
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
    const bounty = metaScavengerMult(metaLevel('scavenger'));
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
        text: `+${formatNumber(drop.value)} ◈`,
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
    showBanner(`WAVE ${formatNumber(wave)}`, subText);
    updateHUD();
}

function completeWave() {
    const clearedWave = wave;
    collectAllCoreDrops();
    const waveBonus = grantWaveCores();
    startNextWave(`WAVE ${formatNumber(clearedWave)} CLEARED · +${formatNumber(waveBonus)} ◈ BONUS`);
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

function formatMachineDuration(seconds, subMinuteDecimals = 1) {
    if (!Number.isFinite(seconds) || seconds <= 0) {
        return `${(0).toFixed(subMinuteDecimals)}s`;
    }
    const scale = Math.pow(10, subMinuteDecimals);
    if (Math.round(seconds * scale) < 60 * scale) {
        return `${seconds.toFixed(subMinuteDecimals)}s`;
    }
    const total = Math.floor(seconds);
    const days = Math.floor(total / 86400);
    const hrs = Math.floor((total % 86400) / 3600);
    const mins = Math.floor((total % 3600) / 60);
    const secs = total % 60;
    if (days > 0) {
        const dStr = days >= 1000 ? formatCompactCount(days) : String(days);
        return `${dStr}d ${hrs}h ${mins}m`;
    }
    if (hrs > 0) {
        return `${hrs}h ${mins}m ${secs}s`;
    }
    return `${mins}m ${secs}s`;
}

function formatRate(val) {
    if (!Number.isFinite(val) || val <= 0) return '0.0';
    if (val >= 1000) return formatNumber(val);
    if (val >= 100) return val.toFixed(0);
    return val.toFixed(1);
}

function damageSourceMeta(key) {
    if (key === 'plasma') {
        return { name: 'Plasma Pulses', color: '#00f0ff' };
    }
    if (key === 'factory') {
        return { name: 'Forge Rounds', color: '#ff9f43' };
    }
    const skill = findTowerSkill(key);
    if (skill) {
        return { name: skill.name, color: skill.color };
    }
    return { name: key, color: '#ff8b3d' };
}

function renderDamagePie() {
    const keys = new Set(['plasma', ...Object.keys(runDamage.sources)]);
    if ((runDamage.sources.factory || 0) > 0) {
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
            <span class="damage-source-val">${formatNumber(entry.dmg)} (${pct.toFixed(1)}%)</span>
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
        els.gameoverSub.textContent = `Defense concluded on wave ${formatNumber(wave)}.`;
    } else {
        els.gameoverTitle.textContent = 'WALL BREACHED';
        els.gameoverTitle.classList.add('danger');
        els.gameoverSub.textContent = `The horde broke through on wave ${formatNumber(wave)}.`;
    }

    const minutes = runTime > 0 ? runTime / 60 : 0;
    const kpm = minutes > 0 ? kills / minutes : 0;
    const cpm = minutes > 0 ? runCores / minutes : 0;
    const dps = runTime > 0 ? runDamage.total / runTime : 0;

    els.statTime.textContent = formatDuration(runTime);
    els.statWaves.textContent = formatNumber(wave);
    els.statCores.textContent = `+${formatNumber(runCores)}`;
    els.statKills.textContent = formatNumber(kills);
    els.statKpm.textContent = formatRate(kpm);
    els.statCpm.textContent = formatRate(cpm);
    els.statTotalDmg.textContent = formatNumber(runDamage.total);
    els.statDps.textContent = formatRate(dps);
    els.statPeakHit.textContent = formatNumber(runDamage.peakHit);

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

// ---------- 50-Planet Galaxy Mine Hub ----------
let selectedPlanetId = 'p1';
let activeMineTab = 'planet';
let mineBuyMode = '1';
const galaxyCam = { x: 0, y: 0, zoom: 1.15 };
const galaxyDrag = { active: false, moved: false, startX: 0, startY: 0, camX: 0, camY: 0 };

const galaxyBgStars = Array.from({ length: 160 }, (_, i) => {
    const a = i * 2.3999632;
    const r = 40 + ((i * 73) % 860);
    return {
        x: Math.cos(a) * r,
        y: Math.sin(a) * r,
        size: 0.9 + (i % 3) * 0.55,
        alpha: 0.16 + ((i * 19) % 50) / 100
    };
});

function refreshMineHeader() {
    const f = meta.factory;
    if (!f) return;
    if (els.mineShipsText) {
        els.mineShipsText.textContent = `${unlockedPlanetCount(f)} / ${GALAXY_PLANETS.length}`;
    }
}

function centerGalaxyOn(x = 0, y = 0, zoom = galaxyCam.zoom) {
    galaxyCam.x = x;
    galaxyCam.y = y;
    galaxyCam.zoom = clamp(zoom, 0.35, 2.4);
}

function fitAllGalaxy() {
    const c = els.galaxyCanvas;
    if (!c) {
        centerGalaxyOn(0, 0, 0.42);
        return;
    }
    const vw = c.clientWidth || 640;
    const vh = c.clientHeight || 480;
    const fitZoom = clamp(Math.min(vw, vh) / 1540, 0.35, 1.3);
    centerGalaxyOn(0, 0, fitZoom);
}

function focusNextLockedPlanet() {
    const f = meta.factory;
    const nextLocked = nextLockedPlanet(f);
    const target = nextLocked || GALAXY_PLANETS[GALAXY_PLANETS.length - 1];
    selectedPlanetId = target.id;
    activeMineTab = 'planet';
    centerGalaxyOn(target.x, target.y, Math.max(0.85, galaxyCam.zoom));
    renderMineSidebar();
}

function formatShuttleStatus(pDef, pState) {
    const pct = Math.round((pState.shipDir === 1 ? pState.shipProgress : 1 - pState.shipProgress) * 100);
    const cargoCap = planetCargoCap(pDef, pState);
    if (pState.shipDir === -1) {
        const cargo = Math.round(planetShipCargoTotal(pState));
        return `Returning · ${pct}% · ${cargo}/${cargoCap}`;
    }
    return `Outbound · ${pct}%`;
}

function drawGalaxyMap() {
    const c = els.galaxyCanvas;
    if (!c || state !== STATE.MINE) return;
    const vw = c.clientWidth;
    const vh = c.clientHeight;
    if (!vw || !vh) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(vw * dpr);
    const targetH = Math.round(vh * dpr);
    if (c.width !== targetW || c.height !== targetH) {
        c.width = targetW;
        c.height = targetH;
    }

    const gctx = c.getContext('2d');
    if (!gctx) return;

    gctx.save();
    gctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    gctx.clearRect(0, 0, vw, vh);

    gctx.translate(vw / 2, vh / 2);
    gctx.scale(galaxyCam.zoom, galaxyCam.zoom);
    gctx.translate(-galaxyCam.x, -galaxyCam.y);

    // Background stars
    for (const st of galaxyBgStars) {
        gctx.fillStyle = `rgba(180, 228, 255, ${st.alpha})`;
        gctx.fillRect(st.x, st.y, st.size, st.size);
    }

    // Concentric sector rings
    const ringRadii = [150, 300, 450, 600, 740];
    gctx.lineWidth = 1 / galaxyCam.zoom;
    for (const rr of ringRadii) {
        gctx.strokeStyle = 'rgba(0, 240, 255, 0.09)';
        gctx.beginPath();
        gctx.arc(0, 0, rr, 0, Math.PI * 2);
        gctx.stroke();
    }

    const f = meta.factory;
    const nowSec = performance.now() * 0.001;
    const nextPlanet = nextLockedPlanet(f);

    // Route lines from Mothership to unlocked planets (plus selected locked planet preview)
    for (const pDef of GALAXY_PLANETS) {
        const pState = f.planets[pDef.id];
        const isSelected = pDef.id === selectedPlanetId;
        if (!pState.unlocked && !isSelected) continue;

        gctx.save();
        gctx.strokeStyle = pState.unlocked
            ? hexToRgba(pDef.ores[0].color, isSelected ? 0.52 : 0.24)
            : 'rgba(130, 170, 210, 0.22)';
        gctx.lineWidth = (isSelected ? 1.8 : 1.1) / galaxyCam.zoom;
        if (!pState.unlocked) {
            gctx.setLineDash([6 / galaxyCam.zoom, 6 / galaxyCam.zoom]);
        }
        gctx.beginPath();
        gctx.moveTo(0, 0);
        gctx.lineTo(pDef.x, pDef.y);
        gctx.stroke();
        gctx.restore();
    }

    // 50 Planets (locked planets conceal resource colors until unlocked)
    for (const pDef of GALAXY_PLANETS) {
        const pState = f.planets[pDef.id];
        const isSelected = pDef.id === selectedPlanetId;
        const isNext = Boolean(nextPlanet && nextPlanet.id === pDef.id);
        const r = pDef.visualRadius;

        gctx.save();
        gctx.translate(pDef.x, pDef.y);

        if (isSelected) {
            const pulse = 1 + Math.sin(nowSec * 4.5) * 0.08;
            gctx.strokeStyle = '#00f0ff';
            gctx.lineWidth = 2.2 / galaxyCam.zoom;
            gctx.beginPath();
            gctx.arc(0, 0, (r + 7) * pulse, 0, Math.PI * 2);
            gctx.stroke();
        }

        if (pState.unlocked) {
            const primaryColor = pDef.ores[0].color;
            // Planet body
            gctx.shadowColor = primaryColor;
            gctx.shadowBlur = isSelected ? 18 : 10;
            gctx.fillStyle = hexToRgba(primaryColor, 0.26);
            gctx.beginPath();
            gctx.arc(0, 0, r, 0, Math.PI * 2);
            gctx.fill();

            // Multi-ore composition ring (1 to 3 ore arcs)
            let startAng = -Math.PI / 2;
            gctx.shadowBlur = 0;
            gctx.lineWidth = 2.6;
            for (const o of pDef.ores) {
                const span = (o.weight / 100) * Math.PI * 2;
                gctx.strokeStyle = o.color;
                gctx.beginPath();
                gctx.arc(0, 0, r, startAng, startAng + span);
                gctx.stroke();
                startAng += span;
            }

            // Surface stockpile fill arc outside ring if ore is waiting
            const bufFill = clamp(planetTotalBuffer(pState) / Math.max(1, planetBufferCap(pDef, pState)), 0, 1);
            if (bufFill > 0.02) {
                gctx.strokeStyle = '#7dff5a';
                gctx.lineWidth = 1.8;
                gctx.beginPath();
                gctx.arc(0, 0, r + 3.5, -Math.PI / 2, -Math.PI / 2 + bufFill * Math.PI * 2);
                gctx.stroke();
            }
        } else {
            const canUnlockNow = isNext && meta.cores >= pDef.unlockCost;
            gctx.fillStyle = 'rgba(10, 18, 34, 0.90)';
            gctx.strokeStyle = canUnlockNow
                ? 'rgba(255, 225, 77, 0.90)'
                : (isNext ? 'rgba(140, 195, 235, 0.72)' : 'rgba(95, 128, 162, 0.34)');
            gctx.lineWidth = (canUnlockNow || isNext ? 1.8 : 1.1) / galaxyCam.zoom;
            gctx.setLineDash([4 / galaxyCam.zoom, 3 / galaxyCam.zoom]);
            gctx.beginPath();
            gctx.arc(0, 0, r, 0, Math.PI * 2);
            gctx.fill();
            gctx.stroke();

            if (galaxyCam.zoom >= 0.75 || isSelected || isNext) {
                gctx.setLineDash([]);
                gctx.font = `700 ${Math.max(8, Math.round(r * 1.05))}px Orbitron, sans-serif`;
                gctx.textAlign = 'center';
                gctx.textBaseline = 'middle';
                gctx.fillStyle = canUnlockNow ? '#ffe14d' : 'rgba(145, 182, 214, 0.65)';
                gctx.fillText('?', 0, 0.5);
            }
        }

        // Planet label
        if (galaxyCam.zoom >= 0.72 || isSelected || pState.unlocked || isNext) {
            const fontSize = Math.max(9.5, 11 / Math.max(0.65, galaxyCam.zoom));
            gctx.font = `700 ${fontSize.toFixed(1)}px Orbitron, sans-serif`;
            gctx.textAlign = 'center';
            gctx.textBaseline = 'top';
            gctx.fillStyle = pState.unlocked
                ? '#eaf9ff'
                : (isNext ? 'rgba(220, 240, 255, 0.88)' : 'rgba(145, 178, 206, 0.55)');
            const label = galaxyCam.zoom >= 0.9 || isSelected || isNext ? `#${pDef.number} ${pDef.name}` : `#${pDef.number}`;
            gctx.fillText(label, 0, r + 6);
        }

        gctx.restore();
    }

    // Resource shuttles flying back and forth between unlocked planets and Mothership
    for (const pDef of GALAXY_PLANETS) {
        const pState = f.planets[pDef.id];
        if (!pState.unlocked) continue;

        const sx = pDef.x * pState.shipProgress;
        const sy = pDef.y * pState.shipProgress;
        const heading = pState.shipDir === 1
            ? Math.atan2(pDef.y, pDef.x)
            : Math.atan2(-pDef.y, -pDef.x);
        const hasCargo = pState.shipDir === -1 && planetShipCargoTotal(pState) > 0.2;
        const shipColor = hasCargo ? '#7dff5a' : '#00f0ff';

        gctx.save();
        gctx.translate(sx, sy);
        gctx.rotate(heading);

        // Thruster exhaust tail
        gctx.strokeStyle = hexToRgba(shipColor, 0.65);
        gctx.lineWidth = 2;
        gctx.beginPath();
        gctx.moveTo(-6, 0);
        gctx.lineTo(-13, 0);
        gctx.stroke();

        // Shuttle hull
        gctx.fillStyle = shipColor;
        gctx.shadowColor = shipColor;
        gctx.shadowBlur = hasCargo ? 10 : 6;
        gctx.beginPath();
        gctx.moveTo(7, 0);
        gctx.lineTo(-5, -4.2);
        gctx.lineTo(-3, 0);
        gctx.lineTo(-5, 4.2);
        gctx.closePath();
        gctx.fill();
        gctx.restore();
    }

    // Mothership at Galaxy Center (0, 0)
    gctx.save();
    const beaconPulse = 1 + Math.sin(nowSec * 3.0) * 0.08;
    gctx.strokeStyle = 'rgba(0, 240, 255, 0.32)';
    gctx.lineWidth = 1.5;
    gctx.beginPath();
    gctx.arc(0, 0, 32 * beaconPulse, 0, Math.PI * 2);
    gctx.stroke();

    gctx.shadowColor = '#00f0ff';
    gctx.shadowBlur = 18;
    gctx.fillStyle = 'rgba(10, 28, 48, 0.96)';
    gctx.strokeStyle = '#00f0ff';
    gctx.lineWidth = 2.4;
    gctx.beginPath();
    for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 - Math.PI / 6;
        const px = Math.cos(a) * 22;
        const py = Math.sin(a) * 22;
        if (i === 0) gctx.moveTo(px, py);
        else gctx.lineTo(px, py);
    }
    gctx.closePath();
    gctx.fill();
    gctx.stroke();

    gctx.fillStyle = '#ffe14d';
    gctx.shadowColor = '#ffe14d';
    gctx.shadowBlur = 12;
    gctx.beginPath();
    gctx.arc(0, 0, 6.5, 0, Math.PI * 2);
    gctx.fill();

    gctx.shadowBlur = 0;
    gctx.font = '700 10px Orbitron, sans-serif';
    gctx.textAlign = 'center';
    gctx.textBaseline = 'top';
    gctx.fillStyle = '#eaf9ff';
    gctx.fillText('MOTHERSHIP', 0, 26);
    gctx.restore();

    gctx.restore();
}

function updateMineLiveUI() {
    if (!els.mineSidebarBody || state !== STATE.MINE) return;
    refreshMineHeader();
    const f = meta.factory;

    if (activeMineTab === 'planet') {
        const pDef = findPlanet(selectedPlanetId) || GALAXY_PLANETS[0];
        const pState = f.planets[pDef.id];
        if (pState.unlocked) {
            const bufCap = planetBufferCap(pDef, pState);
            for (const o of pDef.ores) {
                const el = els.mineSidebarBody.querySelector(`[data-live-pbuf="${o.id}"]`);
                if (el) el.textContent = `${(pState.buffer[o.id] || 0).toFixed(1)} waiting`;
            }
            const totalEl = els.mineSidebarBody.querySelector('[data-live-pbuf-total]');
            if (totalEl) {
                totalEl.textContent = `${planetTotalBuffer(pState).toFixed(1)} / ${bufCap}`;
            }
            const shipEl = els.mineSidebarBody.querySelector('[data-live-ship-status]');
            if (shipEl) {
                shipEl.textContent = formatShuttleStatus(pDef, pState);
            }
        }
    } else if (activeMineTab === 'ores') {
        for (const ore of ORE_TIERS) {
            const el = els.mineSidebarBody.querySelector(`[data-live-vault="${ore.id}"]`);
            if (el) el.textContent = formatNumber(f.ores[ore.id] || 0);
        }
    }
}

function unlockSelectedPlanet(planetId) {
    const pDef = findPlanet(planetId);
    const pState = pDef ? meta.factory.planets[planetId] : null;
    if (!pDef || !pState || pState.unlocked) return;
    if (!isPlanetUnlockable(meta.factory, planetId)) return;
    if (meta.cores < pDef.unlockCost) return;

    meta.cores -= pDef.unlockCost;
    pState.unlocked = true;
    pState.shipProgress = 0.06;
    pState.shipDir = 1;
    syncUnlockedFamiliesFromPlanets(meta.factory);
    saveMeta();
    refreshCores();
    updateHUD();
    renderMineSidebar();
}

function upgradePlanetStat(planetId, statKey) {
    const pDef = findPlanet(planetId);
    const pState = pDef ? meta.factory.planets[planetId] : null;
    if (!pDef || !pState || !pState.unlocked) return;

    const info = planetBulkUpgradeInfo(pDef, pState, statKey, mineBuyMode, meta.cores);
    if (!info.affordable || info.count <= 0) return;

    meta.cores -= info.cost;
    pState[statKey] = (pState[statKey] || 1) + info.count;
    saveMeta();
    refreshCores();
    updateHUD();
    renderMineSidebar();
}

function renderMineSidebar() {
    refreshCores();
    for (const tabBtn of els.mineTabs) {
        const isActive = tabBtn.dataset.mineTab === activeMineTab;
        tabBtn.classList.toggle('active', isActive);
        tabBtn.setAttribute('aria-selected', String(isActive));
    }
    if (!els.mineSidebarBody) return;

    const f = meta.factory;
    const nextPlanet = nextLockedPlanet(f);

    if (activeMineTab === 'roster') {
        const rows = GALAXY_PLANETS.map((pDef) => {
            const pState = f.planets[pDef.id];
            const isSelected = pDef.id === selectedPlanetId;
            const isNext = Boolean(nextPlanet && nextPlanet.id === pDef.id);
            const subText = pState.unlocked
                ? `${pDef.distanceAU} AU · ${pDef.ores.map(o => `T${o.tier} ${o.weight}%`).join(' · ')}`
                : `${pDef.distanceAU} AU · Uncharted resources${isNext ? ' · Next' : ''}`;
            const rightText = pState.unlocked
                ? `M${pState.mineLv} · S${pState.speedLv} · C${pState.cargoLv}`
                : (isNext ? `◈ ${formatNumber(pDef.unlockCost)}` : `Req #${pDef.number - 1}`);
            return `
                <button type="button" class="planet-roster-row ${isSelected ? 'is-selected' : ''} ${pState.unlocked ? '' : 'is-locked'}" data-select-planet="${pDef.id}">
                    <span class="planet-roster-main">
                        <span class="planet-roster-title">#${pDef.number} ${pDef.name}</span>
                        <span class="planet-roster-sub">${subText}</span>
                    </span>
                    <span class="planet-roster-right">${rightText}</span>
                </button>
            `;
        }).join('');

        els.mineSidebarBody.innerHTML = `<div class="planet-roster-list">${rows}</div>`;
        for (const btn of els.mineSidebarBody.querySelectorAll('[data-select-planet]')) {
            btn.addEventListener('click', () => {
                selectedPlanetId = btn.dataset.selectPlanet;
                const pDef = findPlanet(selectedPlanetId);
                if (pDef) {
                    centerGalaxyOn(pDef.x, pDef.y, Math.max(0.85, galaxyCam.zoom));
                }
                activeMineTab = 'planet';
                renderMineSidebar();
            });
        }
        return;
    }

    if (activeMineTab === 'ores') {
        // Get filter and sort values
        const filterFamily = els.mineFilterFamily?.value || 'all';
        const sortBy = els.mineSortBy?.value || 'tier-asc';

        // Filter by family
        let filteredOres = ORE_TIERS;
        if (filterFamily !== 'all') {
            filteredOres = ORE_TIERS.filter(o => o.family === filterFamily);
        }

        // Sort
        let sortedOres = [...filteredOres];
        if (sortBy === 'tier-asc') {
            sortedOres.sort((a, b) => a.tier - b.tier);
        } else if (sortBy === 'tier-desc') {
            sortedOres.sort((a, b) => b.tier - a.tier);
        } else if (sortBy === 'name') {
            sortedOres.sort((a, b) => a.name.localeCompare(b.name));
        }

        // Render
        const rows = sortedOres.map((ore) => {
            const sys = findSystem(ore.family);
            const stock = Math.floor(f.ores[ore.id] || 0);
            return `
                <div class="ore-vault-row">
                    <div class="planet-ore-left">
                        <span class="planet-ore-swatch" style="background:${ore.color};box-shadow:0 0 8px ${ore.color};"></span>
                        <div class="planet-roster-main">
                            <span class="planet-roster-title">Tier ${ore.tier} · ${ore.name}</span>
                            <span class="planet-roster-sub">${sys ? sys.metalName : ore.family} · ×${ore.refineRatio} raw yield</span>
                        </div>
                    </div>
                    <span class="ore-vault-stock" data-live-vault="${ore.id}">${formatNumber(stock)}</span>
                </div>
            `;
        }).join('');
        els.mineSidebarBody.innerHTML = `<div class="ore-vault-list">${rows}</div>`;
        return;
    }

    // Default tab: Selected Planet Inspector + 3 Upgrades
    const pDef = findPlanet(selectedPlanetId) || GALAXY_PLANETS[0];
    const pState = f.planets[pDef.id];
    const mineRate = planetMineRate(pDef, pState);
    const shipSpeed = planetShipSpeed(pDef, pState);
    const cargoCap = planetCargoCap(pDef, pState);
    const roundTrip = planetRoundTripTime(pDef, pState);
    const shippedPerSec = planetShippedPerSec(pDef, pState);
    const bufCap = planetBufferCap(pDef, pState);

    if (!pState.unlocked) {
        const isNext = isPlanetUnlockable(f, pDef.id);
        const canUnlock = isNext && meta.cores >= pDef.unlockCost;
        const prevPlanet = findPlanet(`p${pDef.number - 1}`);
        const btnLabel = isNext
            ? `Unlock Planet · ◈ ${formatNumber(pDef.unlockCost)}`
            : `Unlock #${pDef.number - 1} ${prevPlanet ? prevPlanet.name : ''} First (◈ ${formatNumber(pDef.unlockCost)})`;

        els.mineSidebarBody.innerHTML = `
            <div class="planet-header-block">
                <div class="planet-title-row">
                    <span class="planet-title-name">#${pDef.number} ${pDef.name}</span>
                    <span class="planet-upgrade-lv" style="color:${isNext ? 'var(--yellow)' : 'var(--muted)'};">${isNext ? 'Next Unlock' : 'Locked'}</span>
                </div>
                <div class="planet-meta-line">
                    <span>${pDef.distanceAU} AU from Mothership</span>
                    <span aria-hidden="true">·</span>
                    <span>Unknown Resources</span>
                </div>
            </div>

            <div class="planet-ore-list">
                <div class="planet-ore-row">
                    <div class="planet-ore-left">
                        <span class="planet-ore-swatch" style="background:#5a7896;"></span>
                        <span class="planet-ore-name">Uncharted Resource Veins</span>
                    </div>
                    <span class="planet-ore-right">Unlock to scan</span>
                </div>
            </div>

            <div class="planet-unlock-box">
                <div class="planet-logistics-grid">
                    <div class="planet-log-item"><label>BASE MINE</label><span>${mineRate.toFixed(2)}/s</span></div>
                    <div class="planet-log-item"><label>BASE SHUTTLE</label><span>${shipSpeed.toFixed(2)} AU/s</span></div>
                    <div class="planet-log-item"><label>BASE CARGO</label><span>${cargoCap}</span></div>
                    <div class="planet-log-item"><label>ROUND TRIP</label><span>${roundTrip.toFixed(1)}s</span></div>
                </div>
                <button id="btn-unlock-planet" type="button" class="tower-action-btn" ${canUnlock ? '' : 'disabled'}>
                    ${btnLabel}
                </button>
            </div>
        `;
        const unlockBtn = els.mineSidebarBody.querySelector('#btn-unlock-planet');
        if (unlockBtn) {
            unlockBtn.addEventListener('click', () => unlockSelectedPlanet(pDef.id));
        }
        return;
    }

    const oresHtml = pDef.ores.map((o) => {
        const shareRate = mineRate * (o.weight / 100);
        const buffered = (pState.buffer[o.id] || 0).toFixed(1);
        return `
            <div class="planet-ore-row">
                <div class="planet-ore-left">
                    <span class="planet-ore-swatch" style="background:${o.color};box-shadow:0 0 8px ${o.color};"></span>
                    <span class="planet-ore-name">T${o.tier} ${o.name} · ${o.weight}%</span>
                </div>
                <span class="planet-ore-right"><span data-live-pbuf="${o.id}">${buffered} waiting</span> · +${shareRate.toFixed(2)}/s</span>
            </div>
        `;
    }).join('');

    const bottleneck = mineRate > shippedPerSec * 1.05 ? 'Upgrade Ship / Cargo' : 'Mining Balanced';

    const nextMineState = { ...pState, mineLv: pState.mineLv + 1 };
    const nextSpeedState = { ...pState, speedLv: pState.speedLv + 1 };
    const nextCargoState = { ...pState, cargoLv: pState.cargoLv + 1 };

    const mineBulk = planetBulkUpgradeInfo(pDef, pState, 'mineLv', mineBuyMode, meta.cores);
    const speedBulk = planetBulkUpgradeInfo(pDef, pState, 'speedLv', mineBuyMode, meta.cores);
    const cargoBulk = planetBulkUpgradeInfo(pDef, pState, 'cargoLv', mineBuyMode, meta.cores);

    const modeButtons = ['1', '10', 'max'].map(m => (
        `<button type="button" class="buy-mode-btn ${mineBuyMode === m ? 'active' : ''}" data-mine-buy-mode="${m}">${m === 'max' ? 'MAX' : `${m}×`}</button>`
    )).join('');

    const upgradeCard = (title, statKey, lv, desc, bulk) => `
        <div class="planet-upgrade-card">
            <div class="planet-upgrade-top">
                <span class="planet-upgrade-title">${title}</span>
                <span class="planet-upgrade-lv">Lv ${formatNumber(lv)}</span>
            </div>
            <div class="planet-upgrade-stat">${desc}</div>
            <button type="button" class="tower-action-btn" data-planet-up="${statKey}" ${!bulk.affordable ? 'disabled' : ''}>
                Upgrade +${bulk.count} · ◈ ${formatNumber(bulk.cost)}
            </button>
        </div>
    `;

    els.mineSidebarBody.innerHTML = `
        <div class="planet-header-block">
            <div class="planet-title-row">
                <span class="planet-title-name">#${pDef.number} ${pDef.name}</span>
                <span class="planet-upgrade-lv" style="color:var(--lime);">Active</span>
            </div>
            <div class="planet-meta-line">
                <span>${pDef.distanceAU} AU</span>
                <span aria-hidden="true">·</span>
                <span>${bottleneck}</span>
            </div>
        </div>

        <div class="planet-ore-list">${oresHtml}</div>

        <div class="planet-logistics-grid">
            <div class="planet-log-item"><label>MINED / SEC</label><span>${mineRate.toFixed(2)}/s</span></div>
            <div class="planet-log-item"><label>SHIPPED / SEC</label><span>${shippedPerSec.toFixed(2)}/s</span></div>
            <div class="planet-log-item"><label>SHUTTLE</label><span data-live-ship-status>${formatShuttleStatus(pDef, pState)}</span></div>
            <div class="planet-log-item"><label>SURFACE STOCK</label><span data-live-pbuf-total>${planetTotalBuffer(pState).toFixed(1)} / ${bufCap}</span></div>
        </div>

        <div class="planet-upgrade-toolbar">
            <span class="towers-section-title">PLANET UPGRADES</span>
            <div class="buy-mode-group" role="group" aria-label="Planet upgrade quantity">${modeButtons}</div>
        </div>

        <div class="planet-upgrades-list">
            ${upgradeCard(
                'Mining Speed',
                'mineLv',
                pState.mineLv,
                `${mineRate.toFixed(2)}/s → ${planetMineRate(pDef, nextMineState).toFixed(2)}/s`,
                mineBulk
            )}
            ${upgradeCard(
                'Ship Travel Speed',
                'speedLv',
                pState.speedLv,
                `${shipSpeed.toFixed(2)} → ${planetShipSpeed(pDef, nextSpeedState).toFixed(2)} AU/s (${planetRoundTripTime(pDef, nextSpeedState).toFixed(1)}s trip)`,
                speedBulk
            )}
            ${upgradeCard(
                'Shuttle Cargo Capacity',
                'cargoLv',
                pState.cargoLv,
                `${cargoCap} → ${planetCargoCap(pDef, nextCargoState)} / trip`,
                cargoBulk
            )}
        </div>
    `;

    for (const btn of els.mineSidebarBody.querySelectorAll('[data-mine-buy-mode]')) {
        btn.addEventListener('click', () => {
            mineBuyMode = btn.dataset.mineBuyMode || '1';
            renderMineSidebar();
        });
    }

    for (const btn of els.mineSidebarBody.querySelectorAll('[data-planet-up]')) {
        btn.addEventListener('click', () => {
            upgradePlanetStat(pDef.id, btn.dataset.planetUp);
        });
    }
}

function renderMine() {
    renderMineSidebar();
    drawGalaxyMap();
}

function openMine() {
    if (state !== STATE.MENU) return;
    state = STATE.MINE;
    els.menu.classList.add('hidden');
    showOverlay(els.mineOverlay);
    renderMine();
}

function closeMine() {
    if (state !== STATE.MINE) return;
    state = STATE.MENU;
    els.mineOverlay.classList.add('hidden');
    showOverlay(els.menu);
    refreshCores();
}

// ---------- Plasma Factory Hub ----------
let activeFactoryTab = 'machines';
let inventoryFilter = 'all';
let inventorySort = 'slot';
let activeCraftBlueprintKey = 'machine:crusher:2';
let bpSearchQuery = '';
let bpTypeFilter = 'all';
let bpTierFilter = 'all';
let factorySaveClock = 0;
let factoryUiClock = 0;

function totalMachineTiers(factory) {
    if (!factory || !factory.machines) return FACTORY_MACHINES.length;
    return FACTORY_MACHINES.reduce((acc, m) => acc + Math.max(1, factory.machines[m.id] || 1), 0);
}

function refreshFactoryHeader() {
    const f = meta.factory;
    if (!f) return;
    if (els.factoryTierLabel) {
        els.factoryTierLabel.textContent = `${FACTORY_MACHINES.length} MACHINES · TIER ${totalMachineTiers(f)} TOTAL`;
    }
}

const STAGE_ACCEPTOR_NAMES = {};
for (const st of MATERIAL_STAGES) {
    if (st.id === 'triangle' || st.id === 'square' || st.id === 'hexagon') {
        STAGE_ACCEPTOR_NAMES[st.id] = 'Crafting Component · Place on 8×6 Workbench';
    } else {
        const names = FACTORY_MACHINES.filter(m => m.inputs && m.inputs[st.id]).map(m => m.name);
        STAGE_ACCEPTOR_NAMES[st.id] = names.length ? names.join(' · ') : 'Workbench Component';
    }
}

const workbenchState = {
    selectedSlot: null,
    selectedOverflow: null,
    feedback: '',
    feedbackIsError: false,
    feedbackTimer: null,
    drag: null,
    tooltipEl: null,
    hoveredSlot: null,
    hoveredOverflow: null,
    hoveredCraftCell: null
};

function clearWorkbenchFeedback() {
    workbenchState.feedback = '';
    workbenchState.feedbackIsError = false;
    if (workbenchState.feedbackTimer) {
        clearTimeout(workbenchState.feedbackTimer);
        workbenchState.feedbackTimer = null;
    }
}

function showWorkbenchFeedback(msg, isError = false) {
    clearWorkbenchFeedback();
    workbenchState.feedback = msg;
    workbenchState.feedbackIsError = isError;
    updateWorkbenchHintElement();
    workbenchState.feedbackTimer = setTimeout(() => {
        workbenchState.feedback = '';
        workbenchState.feedbackIsError = false;
        workbenchState.feedbackTimer = null;
        updateWorkbenchHintElement();
    }, 2600);
}

function stageLabel(stageId) {
    const st = MATERIAL_STAGES.find(s => s.id === stageId);
    return st ? st.label : stageId;
}

function materialStageSvg(stageId, color) {
    const fill = hexToRgba(color, 0.26);
    const stroke = color;
    let body = '';
    switch (stageId) {
        case 'raw':
            body = `<polygon points="14,3 23,9 25,19 16,25 6,21 4,11" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/><polyline points="14,3 14,14 25,19" fill="none" stroke="${stroke}" stroke-width="1.5"/><line x1="14" y1="14" x2="6" y2="21" stroke="${stroke}" stroke-width="1.5"/>`;
            break;
        case 'crushed':
            body = `<polygon points="5,19 10,9 15,17" fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/><polygon points="13,12 20,5 24,14" fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/><polygon points="12,24 19,17 25,24" fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/>`;
            break;
        case 'ingot':
            body = `<polygon points="6,11 19,7 24,12 11,16" fill="${hexToRgba(color, 0.4)}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/><polygon points="6,11 11,16 11,22 4,17" fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/><polygon points="11,16 24,12 24,18 11,22" fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/>`;
            break;
        case 'alloy':
            body = `<polygon points="14,3 24,9 24,19 14,25 4,19 4,9" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/><polygon points="14,8 19,11 19,17 14,20 9,17 9,11" fill="${hexToRgba(color, 0.45)}" stroke="${stroke}" stroke-width="1.5"/>`;
            break;
        case 'sheet':
            body = `<polygon points="5,8 23,6 21,20 3,22" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/><line x1="8" y1="13" x2="18" y2="12" stroke="${stroke}" stroke-width="1.5" stroke-linecap="round"/>`;
            break;
        case 'plate':
            body = `<polygon points="6,5 22,5 24,7 24,21 22,23 6,23 4,21 4,7" fill="${fill}" stroke="${stroke}" stroke-width="2"/><circle cx="8" cy="9" r="1.2" fill="${stroke}"/><circle cx="20" cy="9" r="1.2" fill="${stroke}"/><circle cx="8" cy="19" r="1.2" fill="${stroke}"/><circle cx="20" cy="19" r="1.2" fill="${stroke}"/>`;
            break;
        case 'rod':
            body = `<line x1="6" y1="22" x2="22" y2="6" stroke="${stroke}" stroke-width="5" stroke-linecap="round"/><line x1="6" y1="22" x2="22" y2="6" stroke="#ffffff" stroke-opacity="0.35" stroke-width="1.4" stroke-linecap="round"/>`;
            break;
        case 'blank':
            body = `<path d="M14 4 A10 10 0 1 1 5.4 19 L11 15.5 L11 12.5 L5.4 9 A10 10 0 0 1 14 4 Z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>`;
            break;
        case 'edge':
            body = `<polygon points="4,22 23,6 21,15 11,23" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/><line x1="8" y1="20" x2="20" y2="9" stroke="#ffffff" stroke-opacity="0.5" stroke-width="1.2"/>`;
            break;
        case 'triangle':
            body = `<polygon points="14,4 24,23 4,23" fill="${fill}" stroke="${stroke}" stroke-width="2.2" stroke-linejoin="round"/><polygon points="14,10 19,20 9,20" fill="${hexToRgba(color, 0.35)}" stroke="#ffffff" stroke-opacity="0.55" stroke-width="1.2" stroke-linejoin="round"/>`;
            break;
        case 'square':
            body = `<rect x="5" y="5" width="18" height="18" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="2.2"/><rect x="9.5" y="9.5" width="9" height="9" rx="1" fill="${hexToRgba(color, 0.35)}" stroke="#ffffff" stroke-opacity="0.55" stroke-width="1.2"/>`;
            break;
        case 'hexagon':
            body = `<polygon points="14,3 23.5,8.5 23.5,19.5 14,25 4.5,19.5 4.5,8.5" fill="${fill}" stroke="${stroke}" stroke-width="2.2" stroke-linejoin="round"/><polygon points="14,8.5 18.8,11.2 18.8,16.8 14,19.5 9.2,16.8 9.2,11.2" fill="${hexToRgba(color, 0.42)}" stroke="#ffffff" stroke-opacity="0.65" stroke-width="1.2" stroke-linejoin="round"/>`;
            break;
        case 'core':
        default:
            body = `<circle cx="14" cy="14" r="9.5" fill="${fill}" stroke="${stroke}" stroke-width="2"/><polygon points="14,7 20,14 14,21 8,14" fill="${hexToRgba(color, 0.55)}" stroke="#ffffff" stroke-opacity="0.7" stroke-width="1.3"/>`;
            break;
    }
    return `<svg viewBox="0 0 28 28" aria-hidden="true">${body}</svg>`;
}

function getWorkbenchHintText() {
    if (workbenchState.feedback) {
        return { text: workbenchState.feedback, cls: workbenchState.feedbackIsError ? 'is-error' : 'is-selected' };
    }
    const selIdx = workbenchState.selectedSlot;
    const selOvIdx = workbenchState.selectedOverflow;
    const activeSel = Number.isInteger(selIdx)
        ? meta.factory?.workbenchSlots?.[selIdx]
        : (Number.isInteger(selOvIdx) ? meta.factory?.workbenchOverflow?.[selOvIdx] : null);
    if (activeSel && activeSel.qty > 0) {
        if (isMachineItem(activeSel)) {
            const m = findMachine(activeSel.machineId);
            const actionHint = activeFactoryTab === 'workbench'
                ? 'click a Workbench cell to place as sub-component'
                : `drag onto the ${m ? m.name : 'machine'} to install`;
            return {
                text: `${m ? m.name : 'Machine'} · T${activeSel.tier} (${formatNumber(activeSel.qty)}) — ${actionHint}`,
                cls: 'is-selected'
            };
        }
        const sys = findSystem(activeSel.systemId);
        if (sys) {
            return {
                text: `${sys.metalName} · ${stageLabel(activeSel.stageId)} (${formatNumber(activeSel.qty)})`,
                cls: 'is-selected'
            };
        }
    }
    return {
        text: activeFactoryTab === 'workbench'
            ? 'Drag items into the 8×6 Workbench or Paste a Ghost and click cells to fill.'
            : 'Hover items for details · Drag to split or process in a machine.',
        cls: ''
    };
}

function updateWorkbenchHintElement() {
    if (!els.factoryBody) return;
    const hintEl = els.factoryBody.querySelector('[data-wb-hint]');
    if (!hintEl) return;
    const info = getWorkbenchHintText();
    hintEl.textContent = info.text;
    hintEl.classList.remove('is-error', 'is-selected');
    if (info.cls) hintEl.classList.add(info.cls);
}

function hideWorkbenchTooltip() {
    workbenchState.hoveredSlot = null;
    workbenchState.hoveredOverflow = null;
    workbenchState.hoveredCraftCell = null;
    if (workbenchState.tooltipEl && workbenchState.tooltipEl.parentNode) {
        workbenchState.tooltipEl.parentNode.removeChild(workbenchState.tooltipEl);
    }
    workbenchState.tooltipEl = null;
}

function positionTooltipElement(tip, anchorEl) {
    const slotRect = anchorEl.getBoundingClientRect();
    const tipRect = tip.getBoundingClientRect();
    const left = clamp(slotRect.left + slotRect.width / 2 - tipRect.width / 2, 10, window.innerWidth - tipRect.width - 10);
    let top = slotRect.top - tipRect.height - 10;
    if (top < 10) top = slotRect.bottom + 10;
    tip.style.transform = `translate3d(${Math.round(left)}px, ${Math.round(top)}px, 0)`;
}

function renderSlotTooltipBody(slot, anchorEl, isOverflow = false) {
    let tip = workbenchState.tooltipEl;
    if (!tip) {
        tip = document.createElement('div');
        tip.className = 'wb-hover-tooltip';
        document.body.appendChild(tip);
        workbenchState.tooltipEl = tip;
    }

    const queueLine = isOverflow
        ? '<div class="wb-tooltip-target">Queued (Inventory full) · Drag to use or buy +4 Slots</div>'
        : '';

    if (isMachineItem(slot)) {
        const machine = findMachine(slot.machineId);
        const tier = Math.max(1, Math.floor(Number.isFinite(slot.tier) ? slot.tier : 1));
        const machineColor = getTierColor(tier);
        const machineName = machine ? machine.name : 'Machine';
        tip.style.borderColor = hexToRgba(machineColor, 0.65);
        tip.innerHTML = `
            <span class="wb-tooltip-icon" style="color:${machineColor};">${machineIconSvg(slot.machineId)}</span>
            <div class="wb-tooltip-body">
                <div class="wb-tooltip-title" style="color:${machineColor};">${machineName} · Machine T${tier}${isOverflow ? ' (Queued)' : ''}</div>
                <div class="wb-tooltip-meta">Count: ${formatNumber(slot.qty)}</div>
                <div class="wb-tooltip-target">${isOverflow ? `Queued (slots full) · Drag onto ${machineName} to upgrade to T${tier}` : `Drag onto ${machineName} to upgrade to T${tier}, or place on Workbench as sub-component`}</div>
            </div>
        `;
        positionTooltipElement(tip, anchorEl);
        return;
    }

    const sys = findSystem(slot.systemId);
    if (!sys) {
        hideWorkbenchTooltip();
        return;
    }
    const slotInfo = inventorySlotInfo(slot);
    const iconColor = slotInfo.iconColor;
    const tierSuffix = slotInfo.tier ? ` · Tier ${slotInfo.tier}` : '';
    const titleText = slot.stageId === 'raw' && slot.oreId
        ? `${slotInfo.name}${tierSuffix}`
        : `${sys.metalName} · ${stageLabel(slot.stageId)}${tierSuffix}`;
    tip.style.borderColor = hexToRgba(slotInfo.color, 0.65);
    tip.innerHTML = `
        <span class="wb-tooltip-icon">${materialStageSvg(slot.stageId, iconColor)}</span>
        <div class="wb-tooltip-body">
            <div class="wb-tooltip-title" style="color:${iconColor};">${titleText}${isOverflow ? ' (Queued)' : ''}</div>
            <div class="wb-tooltip-meta">Count: ${formatNumber(slot.qty)}</div>
            ${queueLine}
        </div>
    `;
    positionTooltipElement(tip, anchorEl);
}

function showWorkbenchTooltip(slotIndex, anchorEl) {
    if (workbenchState.drag?.active || state !== STATE.FACTORY) {
        hideWorkbenchTooltip();
        return;
    }
    const slot = meta.factory?.workbenchSlots?.[slotIndex];
    if (!slot || slot.qty <= 0) {
        hideWorkbenchTooltip();
        return;
    }
    workbenchState.hoveredSlot = slotIndex;
    workbenchState.hoveredOverflow = null;
    workbenchState.hoveredCraftCell = null;
    renderSlotTooltipBody(slot, anchorEl, false);
}

function showOverflowTooltip(overflowIndex, anchorEl) {
    if (workbenchState.drag?.active || state !== STATE.FACTORY) {
        hideWorkbenchTooltip();
        return;
    }
    const entry = meta.factory?.workbenchOverflow?.[overflowIndex];
    if (!entry || entry.qty <= 0) {
        hideWorkbenchTooltip();
        return;
    }
    workbenchState.hoveredOverflow = overflowIndex;
    workbenchState.hoveredSlot = null;
    workbenchState.hoveredCraftCell = null;
    renderSlotTooltipBody(entry, anchorEl, true);
}

function showCraftCellTooltip(cellIndex, anchorEl) {
    if (workbenchState.drag?.active || state !== STATE.FACTORY) {
        hideWorkbenchTooltip();
        return;
    }
    const placed = meta.factory?.craftGrid?.[cellIndex];
    const ghost = meta.factory?.craftGhost?.[cellIndex];
    const entry = placed || ghost;
    if (!entry) {
        hideWorkbenchTooltip();
        return;
    }

    workbenchState.hoveredCraftCell = cellIndex;
    workbenchState.hoveredSlot = null;

    let tip = workbenchState.tooltipEl;
    if (!tip) {
        tip = document.createElement('div');
        tip.className = 'wb-hover-tooltip';
        document.body.appendChild(tip);
        workbenchState.tooltipEl = tip;
    }

    if (isMachineItem(entry)) {
        const machine = findMachine(entry.machineId);
        const tier = Math.max(1, Math.floor(Number.isFinite(entry.tier) ? entry.tier : 1));
        const entryColor = getTierColor(tier);
        tip.style.borderColor = hexToRgba(entryColor, 0.65);

        let metaLine = '';
        let targetLine = '';
        if (placed && ghost) {
            const gTier = Math.max(1, Math.floor(Number.isFinite(ghost.tier) ? ghost.tier : 1));
            const matches = isMachineItem(ghost)
                && placed.machineId === ghost.machineId
                && tier === gTier
                && placed.qty >= ghost.qty;
            metaLine = `Placed: ${formatNumber(placed.qty)} (T${tier}) · Need: ${formatNumber(ghost.qty)} (${isMachineItem(ghost) ? `T${gTier}` : `T${normalizeMaterialTier(ghost)}`})`;
            if (matches) {
                targetLine = 'Matches Blueprint Ghost · Right-click to return';
            } else if (isMachineItem(ghost)) {
                const gm = findMachine(ghost.machineId);
                targetLine = `Ghost wants ${gm ? gm.name : ghost.machineId} T${gTier} ×${formatNumber(ghost.qty)}`;
            } else {
                const gTierM = normalizeMaterialTier(ghost);
                const gOre = ORE_TIERS[gTierM - 1];
                targetLine = `Ghost wants ${gOre ? gOre.name : ''} (T${gTierM}) ${stageLabel(ghost.stageId)} ×${formatNumber(ghost.qty)}`;
            }
        } else if (placed) {
            metaLine = `Placed: ${formatNumber(placed.qty)} · Tier ${tier}`;
            targetLine = 'Drag to move/return · Click returns 1 · Right-click returns all';
        } else {
            metaLine = `Blueprint Ghost · Need ${formatNumber(ghost.qty)} (T${tier})`;
            targetLine = 'Click cell to pull exact-tier machine from Inventory';
        }

        tip.innerHTML = `
            <span class="wb-tooltip-icon" style="color:${entryColor};">${machineIconSvg(entry.machineId)}</span>
            <div class="wb-tooltip-body">
                <div class="wb-tooltip-title" style="color:${entryColor};">${machine ? machine.name : entry.machineId} · Machine T${tier}</div>
                <div class="wb-tooltip-meta">${metaLine}</div>
                <div class="wb-tooltip-target">${targetLine}</div>
            </div>
        `;
        positionTooltipElement(tip, anchorEl);
        return;
    }

    const sys = findSystem(entry.systemId);
    if (!sys) {
        hideWorkbenchTooltip();
        return;
    }
    const entryTier = normalizeMaterialTier(entry);
    const entryOre = ORE_TIERS[entryTier - 1];
    const entryColor = getTierColor(entryTier);
    const iconColor = entryColor;
    tip.style.borderColor = hexToRgba(entryColor, 0.65);

    let metaLine = '';
    let targetLine = '';
    if (placed && ghost) {
        const gTierM = normalizeMaterialTier(ghost);
        const matches = !isMachineItem(ghost)
            && placed.systemId === ghost.systemId
            && placed.stageId === ghost.stageId
            && entryTier === gTierM
            && placed.qty >= ghost.qty;
        metaLine = `Placed: ${formatNumber(placed.qty)} (T${entryTier}) · Need: ${formatNumber(ghost.qty)} (${isMachineItem(ghost) ? `T${ghost.tier || 1}` : `T${gTierM}`})`;
        if (matches) {
            targetLine = 'Matches Blueprint Ghost · Right-click to return';
        } else if (isMachineItem(ghost)) {
            const gm = findMachine(ghost.machineId);
            targetLine = `Ghost wants ${gm ? gm.name : ghost.machineId} T${ghost.tier || 1} ×${formatNumber(ghost.qty)}`;
        } else {
            const gOre = ORE_TIERS[gTierM - 1];
            targetLine = `Ghost wants ${gOre ? gOre.name : ''} (T${gTierM}) ${stageLabel(ghost.stageId)} ×${formatNumber(ghost.qty)}`;
        }
    } else if (placed) {
        metaLine = `Placed: ${formatNumber(placed.qty)} · Tier ${entryTier}`;
        targetLine = 'Drag to move/return · Click returns 1 · Right-click returns all';
    } else {
        metaLine = `Blueprint Ghost · Need ${formatNumber(ghost.qty)} (T${entryTier})`;
        targetLine = 'Click cell to pull exact-tier item from Inventory';
    }

    tip.innerHTML = `
        <span class="wb-tooltip-icon">${materialStageSvg(entry.stageId, iconColor)}</span>
        <div class="wb-tooltip-body">
            <div class="wb-tooltip-title" style="color:${iconColor};">${entryOre ? entryOre.name : sys.metalName} · ${stageLabel(entry.stageId)} · T${entryTier}</div>
            <div class="wb-tooltip-meta">${metaLine}</div>
            <div class="wb-tooltip-target">${targetLine}</div>
        </div>
    `;
    positionTooltipElement(tip, anchorEl);
}

function computeSplitBubbles(stackQty) {
    return [
        { id: '1', label: '1', qty: Math.min(stackQty, 1) },
        { id: '10', label: '10%', qty: Math.max(1, Math.min(stackQty, Math.round(stackQty * 0.10))) },
        { id: '50', label: '50%', qty: Math.max(1, Math.min(stackQty, Math.round(stackQty * 0.50))) },
        { id: 'all', label: 'All', qty: stackQty }
    ];
}

function applyWorkbenchSelectionHighlights() {
    if (!els.factoryBody) return;
    const selIdx = workbenchState.selectedSlot;
    const selSlot = Number.isInteger(selIdx) ? meta.factory?.workbenchSlots?.[selIdx] : null;
    if (!selSlot || selSlot.qty <= 0) {
        workbenchState.selectedSlot = null;
    }
    const selOvIdx = workbenchState.selectedOverflow;
    const selOv = Number.isInteger(selOvIdx) ? meta.factory?.workbenchOverflow?.[selOvIdx] : null;
    if (!selOv || selOv.qty <= 0) {
        workbenchState.selectedOverflow = null;
    }

    const activeIdx = workbenchState.selectedSlot;
    const activeOvIdx = workbenchState.selectedOverflow;
    const activeSlot = Number.isInteger(activeIdx)
        ? meta.factory?.workbenchSlots?.[activeIdx]
        : (Number.isInteger(activeOvIdx) ? meta.factory?.workbenchOverflow?.[activeOvIdx] : null);

    for (const tile of els.factoryBody.querySelectorAll('[data-wb-slot]')) {
        const idx = Number(tile.dataset.wbSlot);
        tile.classList.toggle('is-selected', idx === activeIdx);
    }
    for (const tile of els.factoryBody.querySelectorAll('[data-wb-overflow]')) {
        const idx = Number(tile.dataset.wbOverflow);
        tile.classList.toggle('is-selected', idx === activeOvIdx);
    }

    for (const card of els.factoryBody.querySelectorAll('[data-machine-card]')) {
        const mId = card.dataset.machineCard;
        if (!activeSlot) {
            card.classList.remove('is-drop-valid', 'is-drop-invalid', 'is-clickable-target');
        } else {
            const check = isMachineItem(activeSlot)
                ? canMachineItemUpgrade(meta.factory, mId, activeSlot)
                : canAcceptWorkbenchItem(meta.factory, mId, activeSlot.systemId, activeSlot.stageId, activeSlot.tier);
            card.classList.toggle('is-drop-valid', check.ok);
            card.classList.toggle('is-drop-invalid', !check.ok);
            card.classList.toggle('is-clickable-target', check.ok);
        }
    }
    updateWorkbenchHintElement();
}

function cleanupWorkbenchDrag() {
    const drag = workbenchState.drag;
    if (!drag) return;
    if (drag.ghostEl && drag.ghostEl.parentNode) {
        drag.ghostEl.parentNode.removeChild(drag.ghostEl);
    }
    if (drag.bubblesEl && drag.bubblesEl.parentNode) {
        drag.bubblesEl.parentNode.removeChild(drag.bubblesEl);
    }
    if (els.factoryBody) {
        for (const card of els.factoryBody.querySelectorAll('[data-machine-card]')) {
            card.classList.remove('is-drop-hover', 'is-drop-blocked');
        }
        for (const tile of els.factoryBody.querySelectorAll('[data-wb-slot]')) {
            tile.classList.remove('is-drag-source', 'is-wb-drop-valid', 'is-wb-drop-hover', 'is-wb-drop-swap', 'is-wb-drop-blocked');
            const idx = Number(tile.dataset.wbSlot);
            const slot = meta.factory?.workbenchSlots?.[idx];
            const qtyEl = tile.querySelector('[data-live-wb-qty]');
            if (qtyEl && slot) qtyEl.textContent = formatCompactCount(slot.qty);
        }
        for (const tile of els.factoryBody.querySelectorAll('[data-wb-overflow]')) {
            tile.classList.remove('is-drag-source');
            const idx = Number(tile.dataset.wbOverflow);
            const entry = meta.factory?.workbenchOverflow?.[idx];
            const qtyEl = tile.querySelector('[data-live-wb-qty]');
            if (qtyEl && entry) qtyEl.textContent = formatCompactCount(entry.qty);
        }
        for (const cellEl of els.factoryBody.querySelectorAll('[data-craft-cell]')) {
            cellEl.classList.remove('is-drag-source', 'is-wb-drop-hover', 'is-wb-drop-swap', 'is-wb-drop-blocked');
            const cIdx = Number(cellEl.dataset.craftCell);
            const cell = meta.factory?.craftGrid?.[cIdx];
            const qtyEl = cellEl.querySelector('.craft-cell-qty');
            if (qtyEl && cell) qtyEl.textContent = formatCompactCount(cell.qty);
        }
    }
    workbenchState.drag = null;
    applyWorkbenchSelectionHighlights();
}

function refreshDragGhostAndSource(drag) {
    if (!drag) return;

    if (drag.ghostEl) {
        const qtySpan = drag.ghostEl.querySelector('[data-ghost-qty]');
        if (qtySpan) qtySpan.textContent = formatCompactCount(drag.heldQty);
    }

    if (drag.bubblesEl) {
        for (const bEl of drag.bubblesEl.querySelectorAll('[data-wb-bubble]')) {
            bEl.classList.toggle('is-active', bEl.dataset.wbBubble === drag.bubbleId);
        }
    }

    if (!els.factoryBody) return;

    if (drag.sourceType === 'inventory' || drag.sourceType === 'overflow') {
        const srcTile = drag.sourceType === 'overflow'
            ? els.factoryBody.querySelector(`[data-wb-overflow="${drag.overflowIndex}"]`)
            : els.factoryBody.querySelector(`[data-wb-slot="${drag.slotIndex}"]`);
        if (srcTile) {
            const rem = Math.max(0, drag.stackQty - drag.heldQty);
            const qtyEl = srcTile.querySelector('[data-live-wb-qty]');
            if (qtyEl) qtyEl.textContent = rem > 0 ? formatCompactCount(rem) : '0';
        }
        for (const tile of els.factoryBody.querySelectorAll('[data-wb-slot]')) {
            const idx = Number(tile.dataset.wbSlot);
            if (drag.sourceType === 'inventory' && idx === drag.slotIndex) continue;
            const dst = meta.factory?.workbenchSlots?.[idx];
            const isValid = dragMatchesSlot(drag, dst) || drag.heldQty === drag.stackQty;
            tile.classList.toggle('is-wb-drop-valid', isValid);
        }
    } else if (drag.sourceType === 'craft') {
        const srcCell = els.factoryBody.querySelector(`[data-craft-cell="${drag.craftIndex}"]`);
        if (srcCell) {
            const rem = Math.max(0, drag.stackQty - drag.heldQty);
            const qtyEl = srcCell.querySelector('.craft-cell-qty');
            if (qtyEl) qtyEl.textContent = rem > 0 ? formatCompactCount(rem) : '0';
        }
        for (const tile of els.factoryBody.querySelectorAll('[data-wb-slot]')) {
            const idx = Number(tile.dataset.wbSlot);
            const dst = meta.factory?.workbenchSlots?.[idx];
            const isValid = dragMatchesSlot(drag, dst);
            tile.classList.toggle('is-wb-drop-valid', isValid);
        }
    }
}

function handleDropSlotToMachine(machineId, slotIndex, qty) {
    const slot = meta.factory?.workbenchSlots?.[slotIndex];
    if (isMachineItem(slot)) {
        const res = applyMachineItemToMachine(meta.factory, machineId, slotIndex);
        if (!res.ok) {
            showWorkbenchFeedback(res.reason || 'Cannot install this machine here', true);
            return false;
        }
        clearWorkbenchFeedback();
        const remainSlot = meta.factory.workbenchSlots?.[slotIndex];
        workbenchState.selectedSlot = remainSlot && remainSlot.qty > 0 ? slotIndex : null;
        showWorkbenchFeedback(`Installed ${res.machine ? res.machine.name : 'machine'} — now Tier ${res.newTier}.`);
        saveMeta();
        renderFactory();
        return true;
    }
    const res = loadWorkbenchSlotIntoMachine(meta.factory, machineId, slotIndex, qty);
    if (!res.ok) {
        showWorkbenchFeedback(res.reason || 'Cannot load item here', true);
        return false;
    }
    clearWorkbenchFeedback();
    const remainSlot = meta.factory.workbenchSlots?.[slotIndex];
    workbenchState.selectedSlot = remainSlot && remainSlot.qty > 0 ? slotIndex : null;
    saveMeta();
    refreshInventoryDock();
    updateFactoryLiveUI();
    applyWorkbenchSelectionHighlights();
    return true;
}

function handleDropOverflowToMachine(machineId, overflowIndex, qty) {
    const entry = meta.factory?.workbenchOverflow?.[overflowIndex];
    if (isMachineItem(entry)) {
        const res = applyOverflowMachineItemToMachine(meta.factory, machineId, overflowIndex);
        if (!res.ok) {
            showWorkbenchFeedback(res.reason || 'Cannot install this machine here', true);
            return false;
        }
        clearWorkbenchFeedback();
        workbenchState.selectedOverflow = null;
        showWorkbenchFeedback(`Installed ${res.machine ? res.machine.name : 'machine'} — now Tier ${res.newTier}.`);
        saveMeta();
        renderFactory();
        return true;
    }
    const res = loadOverflowItemIntoMachine(meta.factory, machineId, overflowIndex, qty);
    if (!res.ok) {
        showWorkbenchFeedback(res.reason || 'Cannot load item here', true);
        return false;
    }
    clearWorkbenchFeedback();
    workbenchState.selectedOverflow = null;
    saveMeta();
    refreshInventoryDock();
    updateFactoryLiveUI();
    applyWorkbenchSelectionHighlights();
    return true;
}

function handleDropOverflowToSlot(overflowIndex, toIdx, qty) {
    const res = moveOverflowItemToSlot(meta.factory, overflowIndex, toIdx, qty);
    if (!res.ok) {
        if (res.reason) showWorkbenchFeedback(res.reason, true);
        return false;
    }
    clearWorkbenchFeedback();
    workbenchState.selectedOverflow = null;
    workbenchState.selectedSlot = toIdx;
    saveMeta();
    refreshInventoryDock();
    updateFactoryLiveUI();
    applyWorkbenchSelectionHighlights();
    return true;
}

function handleDropOverflowToCraftCell(overflowIndex, craftIdx, qty) {
    const res = placeOverflowItemOnWorkbench(meta.factory, overflowIndex, craftIdx, qty);
    if (!res.ok) {
        showWorkbenchFeedback(res.reason || 'Cannot place item here', true);
        return false;
    }
    clearWorkbenchFeedback();
    workbenchState.selectedOverflow = null;
    saveMeta();
    renderFactory();
    return true;
}

function handleDropSlotToSlot(fromIdx, toIdx, qty) {
    const res = moveWorkbenchSlotItems(meta.factory, fromIdx, toIdx, qty);
    if (!res.ok) {
        if (!res.noop && res.reason) {
            showWorkbenchFeedback(res.reason, true);
        }
        return false;
    }
    clearWorkbenchFeedback();
    workbenchState.selectedSlot = toIdx;
    workbenchState.selectedOverflow = null;
    saveMeta();
    refreshInventoryDock();
    updateFactoryLiveUI();
    applyWorkbenchSelectionHighlights();
    return true;
}

function handleDropInventoryToCraftCell(slotIndex, craftIdx, qty) {
    const res = placeInventoryItemOnWorkbench(meta.factory, slotIndex, craftIdx, qty);
    if (!res.ok) {
        showWorkbenchFeedback(res.reason || 'Cannot place item here', true);
        return false;
    }
    clearWorkbenchFeedback();
    const remainSlot = meta.factory.workbenchSlots?.[slotIndex];
    workbenchState.selectedSlot = remainSlot && remainSlot.qty > 0 ? slotIndex : null;
    saveMeta();
    renderFactory();
    return true;
}

function handleDropCraftToCraftCell(fromCraftIdx, toCraftIdx, qty) {
    const res = moveCraftingGridItem(meta.factory, fromCraftIdx, toCraftIdx, qty);
    if (!res.ok) {
        if (!res.noop && res.reason) {
            showWorkbenchFeedback(res.reason, true);
        }
        return false;
    }
    clearWorkbenchFeedback();
    saveMeta();
    renderFactory();
    return true;
}

function handleReturnCraftCellToInventory(craftIdx, qty = Infinity) {
    const res = removeCraftingGridItem(meta.factory, craftIdx, qty);
    if (!res.ok) return false;
    clearWorkbenchFeedback();
    saveMeta();
    renderFactory();
    return true;
}

function updateWorkbenchDragPointer(clientX, clientY) {
    const drag = workbenchState.drag;
    if (!drag) return;

    if (!drag.active) {
        if (Math.hypot(clientX - drag.startX, clientY - drag.startY) < 6) return;
        drag.active = true;
        hideWorkbenchTooltip();
        if (drag.sourceType === 'inventory') {
            workbenchState.selectedSlot = drag.slotIndex;
            workbenchState.selectedOverflow = null;
        } else if (drag.sourceType === 'overflow') {
            workbenchState.selectedOverflow = drag.overflowIndex;
            workbenchState.selectedSlot = null;
        }

        const sys = findSystem(drag.systemId);
        const dragColor = Number.isFinite(drag.tier)
            ? getTierColor(drag.tier)
            : (sys ? sys.color : '#00f0ff');
        const iconColor = materialDisplayColor(drag.systemId, drag.tier);
        const iconHtml = drag.machineId
            ? `<span class="workbench-ghost-icon" style="color:${iconColor};">${machineIconSvg(drag.machineId)}</span>`
            : `<span class="workbench-ghost-icon">${materialStageSvg(drag.stageId, iconColor)}</span>`;

        const ghost = document.createElement('div');
        ghost.className = 'workbench-ghost';
        ghost.style.borderColor = dragColor;
        ghost.innerHTML = `${iconHtml}<span data-ghost-qty>${formatCompactCount(drag.heldQty)}</span>`;
        document.body.appendChild(ghost);
        drag.ghostEl = ghost;

        // Pop up 4 quantity split bubbles right above the dragged source tile
        const bubbles = computeSplitBubbles(drag.stackQty);
        const bar = document.createElement('div');
        bar.className = 'wb-qty-bubbles';
        bar.innerHTML = bubbles.map(b => `
            <div class="wb-qty-bubble ${b.id === drag.bubbleId ? 'is-active' : ''}" data-wb-bubble="${b.id}" data-wb-bubble-qty="${b.qty}">
                <span class="wb-bubble-label">${b.label}</span>
                <span class="wb-bubble-count">${formatCompactCount(b.qty)}</span>
            </div>
        `).join('');
        document.body.appendChild(bar);
        const srcEl = drag.sourceType === 'craft'
            ? els.factoryBody?.querySelector(`[data-craft-cell="${drag.craftIndex}"]`)
            : (drag.sourceType === 'overflow'
                ? els.factoryBody?.querySelector(`[data-wb-overflow="${drag.overflowIndex}"]`)
                : els.factoryBody?.querySelector(`[data-wb-slot="${drag.slotIndex}"]`));
        const srcRect = srcEl ? srcEl.getBoundingClientRect() : { left: drag.startX - 28, top: drag.startY - 28, width: 56 };
        const barRect = bar.getBoundingClientRect();
        const bLeft = clamp(srcRect.left + srcRect.width / 2 - barRect.width / 2, 10, window.innerWidth - barRect.width - 10);
        const bTop = Math.max(10, srcRect.top - barRect.height - 10);
        bar.style.transform = `translate3d(${Math.round(bLeft)}px, ${Math.round(bTop)}px, 0)`;
        drag.bubblesEl = bar;

        if (srcEl) srcEl.classList.add('is-drag-source');
        applyWorkbenchSelectionHighlights();
        refreshDragGhostAndSource(drag);
    }

    if (drag.ghostEl) {
        drag.ghostEl.style.transform = `translate3d(${Math.round(clientX + 14)}px, ${Math.round(clientY - 18)}px, 0)`;
    }

    // Check hover over any of the 4 quantity split bubbles
    if (drag.bubblesEl) {
        for (const bEl of drag.bubblesEl.querySelectorAll('[data-wb-bubble]')) {
            const r = bEl.getBoundingClientRect();
            if (clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom) {
                const nextId = bEl.dataset.wbBubble;
                const nextQty = Number(bEl.dataset.wbBubbleQty);
                if (nextId !== drag.bubbleId && Number.isFinite(nextQty) && nextQty >= 1) {
                    drag.bubbleId = nextId;
                    drag.heldQty = nextQty;
                    refreshDragGhostAndSource(drag);
                }
                break;
            }
        }
    }

    // Gentle auto-scroll of machines list or craft area while dragging near edges
    const scrollArea = els.factoryBody?.querySelector('.machines-scroll-area') || els.factoryBody?.querySelector('.craft-upper-split');
    if (scrollArea) {
        const rect = scrollArea.getBoundingClientRect();
        if (clientX >= rect.left && clientX <= rect.right) {
            if (clientY >= rect.top && clientY < rect.top + 40) {
                scrollArea.scrollTop -= 10;
            } else if (clientY <= rect.bottom && clientY > rect.bottom - 40 && clientY >= rect.top) {
                scrollArea.scrollTop += 10;
            }
        }
    }

    let hoveredMachineId = null;
    let hoveredSlotIdx = null;
    let hoveredCraftIdx = null;
    let hoveredInventoryDock = false;
    const hitEls = document.elementsFromPoint(clientX, clientY);
    for (const el of hitEls) {
        const mCard = el.closest ? el.closest('[data-machine-card]') : null;
        if (mCard) {
            hoveredMachineId = mCard.dataset.machineCard;
            break;
        }
        const cCell = el.closest ? el.closest('[data-craft-cell]') : null;
        if (cCell) {
            hoveredCraftIdx = Number(cCell.dataset.craftCell);
            break;
        }
        const sTile = el.closest ? el.closest('[data-wb-slot]') : null;
        if (sTile) {
            hoveredSlotIdx = Number(sTile.dataset.wbSlot);
            break;
        }
        const dock = el.closest ? el.closest('.workbench-dock') : null;
        if (dock) {
            hoveredInventoryDock = true;
            break;
        }
    }
    drag.hoverMachineId = hoveredMachineId;
    drag.hoverSlotIdx = Number.isInteger(hoveredSlotIdx) ? hoveredSlotIdx : null;
    drag.hoverCraftIdx = Number.isInteger(hoveredCraftIdx) ? hoveredCraftIdx : null;
    drag.hoverInventoryDock = hoveredInventoryDock || Number.isInteger(hoveredSlotIdx);

    if (els.factoryBody) {
        const canDropOnMachine = drag.sourceType === 'inventory' || drag.sourceType === 'overflow';
        for (const card of els.factoryBody.querySelectorAll('[data-machine-card]')) {
            const mId = card.dataset.machineCard;
            if (mId !== hoveredMachineId || !canDropOnMachine) {
                card.classList.remove('is-drop-hover', 'is-drop-blocked');
            } else {
                const check = drag.machineId
                    ? canMachineItemUpgrade(meta.factory, mId, dragMachineItemPayload(drag))
                    : canAcceptWorkbenchItem(meta.factory, mId, drag.systemId, drag.stageId, drag.tier);
                card.classList.toggle('is-drop-hover', check.ok);
                card.classList.toggle('is-drop-blocked', !check.ok);
            }
        }

        for (const tile of els.factoryBody.querySelectorAll('[data-wb-slot]')) {
            const idx = Number(tile.dataset.wbSlot);
            if (drag.sourceType === 'inventory' || drag.sourceType === 'overflow') {
                if (idx !== drag.hoverSlotIdx || (drag.sourceType === 'inventory' && idx === drag.slotIndex)) {
                    tile.classList.remove('is-wb-drop-hover', 'is-wb-drop-swap', 'is-wb-drop-blocked');
                } else {
                    const dst = meta.factory?.workbenchSlots?.[idx];
                    if (dragMatchesSlot(drag, dst)) {
                        tile.classList.add('is-wb-drop-hover');
                        tile.classList.remove('is-wb-drop-swap', 'is-wb-drop-blocked');
                    } else if (drag.heldQty === drag.stackQty) {
                        tile.classList.add('is-wb-drop-swap');
                        tile.classList.remove('is-wb-drop-hover', 'is-wb-drop-blocked');
                    } else {
                        tile.classList.add('is-wb-drop-blocked');
                        tile.classList.remove('is-wb-drop-hover', 'is-wb-drop-swap');
                    }
                }
            } else {
                tile.classList.toggle('is-wb-drop-hover', idx === drag.hoverSlotIdx);
                tile.classList.remove('is-wb-drop-swap', 'is-wb-drop-blocked');
            }
        }

        for (const cellEl of els.factoryBody.querySelectorAll('[data-craft-cell]')) {
            const cIdx = Number(cellEl.dataset.craftCell);
            if (cIdx !== drag.hoverCraftIdx || (drag.sourceType === 'craft' && cIdx === drag.craftIndex)) {
                cellEl.classList.remove('is-wb-drop-hover', 'is-wb-drop-swap', 'is-wb-drop-blocked');
            } else {
                const dragItem = drag.machineId
                    ? { kind: 'machine', machineId: drag.machineId, tier: drag.tier }
                    : { systemId: drag.systemId, stageId: drag.stageId, tier: drag.tier };
                const placeCheck = canPlaceOnCraftCell(meta.factory, dragItem, cIdx);
                const dst = meta.factory?.craftGrid?.[cIdx];
                const sameKind = !dst
                    || (drag.machineId
                        ? (isMachineItem(dst) && dst.machineId === drag.machineId && (Number.isFinite(dst.tier) ? dst.tier : 1) === (Number.isFinite(drag.tier) ? drag.tier : 1))
                        : (!isMachineItem(dst) && dst.systemId === drag.systemId && dst.stageId === drag.stageId && normalizeMaterialTier(dst) === normalizeMaterialTier(drag)));
                if (!placeCheck.ok) {
                    cellEl.classList.add('is-wb-drop-blocked');
                    cellEl.classList.remove('is-wb-drop-hover', 'is-wb-drop-swap');
                } else if (sameKind) {
                    cellEl.classList.add('is-wb-drop-hover');
                    cellEl.classList.remove('is-wb-drop-swap', 'is-wb-drop-blocked');
                } else if (drag.sourceType === 'inventory' || drag.sourceType === 'overflow' || drag.heldQty === drag.stackQty) {
                    cellEl.classList.add('is-wb-drop-swap');
                    cellEl.classList.remove('is-wb-drop-hover', 'is-wb-drop-blocked');
                } else {
                    cellEl.classList.add('is-wb-drop-blocked');
                    cellEl.classList.remove('is-wb-drop-hover', 'is-wb-drop-swap');
                }
            }
        }
    }
}

window.addEventListener('pointermove', (e) => {
    if (!workbenchState.drag || state !== STATE.FACTORY) return;
    if (e.pointerId !== workbenchState.drag.pointerId) return;
    updateWorkbenchDragPointer(e.clientX, e.clientY);
});

window.addEventListener('pointerup', (e) => {
    const drag = workbenchState.drag;
    if (!drag || e.pointerId !== drag.pointerId) return;
    const wasActive = drag.active;
    const {
        sourceType,
        slotIndex,
        craftIndex,
        heldQty,
        hoverMachineId,
        hoverSlotIdx,
        hoverCraftIdx,
        hoverInventoryDock
    } = drag;
    cleanupWorkbenchDrag();

    if (state !== STATE.FACTORY) return;

    if (wasActive) {
        if (sourceType === 'inventory') {
            if (hoverMachineId) {
                handleDropSlotToMachine(hoverMachineId, slotIndex, heldQty);
            } else if (Number.isInteger(hoverCraftIdx)) {
                handleDropInventoryToCraftCell(slotIndex, hoverCraftIdx, heldQty);
            } else if (Number.isInteger(hoverSlotIdx)) {
                handleDropSlotToSlot(slotIndex, hoverSlotIdx, heldQty);
            }
        } else if (sourceType === 'overflow') {
            if (hoverMachineId) {
                handleDropOverflowToMachine(hoverMachineId, drag.overflowIndex, heldQty);
            } else if (Number.isInteger(hoverCraftIdx)) {
                handleDropOverflowToCraftCell(drag.overflowIndex, hoverCraftIdx, heldQty);
            } else if (Number.isInteger(hoverSlotIdx)) {
                handleDropOverflowToSlot(drag.overflowIndex, hoverSlotIdx, heldQty);
            }
        } else if (sourceType === 'craft') {
            if (Number.isInteger(hoverCraftIdx)) {
                handleDropCraftToCraftCell(craftIndex, hoverCraftIdx, heldQty);
            } else if (hoverInventoryDock) {
                handleReturnCraftCellToInventory(craftIndex, heldQty);
            }
        }
    } else if (sourceType === 'inventory') {
        workbenchState.selectedSlot = workbenchState.selectedSlot === slotIndex ? null : slotIndex;
        workbenchState.selectedOverflow = null;
        clearWorkbenchFeedback();
        applyWorkbenchSelectionHighlights();
    } else if (sourceType === 'overflow') {
        workbenchState.selectedOverflow = workbenchState.selectedOverflow === drag.overflowIndex ? null : drag.overflowIndex;
        workbenchState.selectedSlot = null;
        clearWorkbenchFeedback();
        applyWorkbenchSelectionHighlights();
    } else if (sourceType === 'craft') {
        if (Number.isInteger(workbenchState.selectedSlot)) {
            const selSlot = meta.factory?.workbenchSlots?.[workbenchState.selectedSlot];
            if (selSlot && selSlot.qty > 0) {
                handleDropInventoryToCraftCell(workbenchState.selectedSlot, craftIndex, 1);
                return;
            }
        } else if (Number.isInteger(workbenchState.selectedOverflow)) {
            const selOv = meta.factory?.workbenchOverflow?.[workbenchState.selectedOverflow];
            if (selOv && selOv.qty > 0) {
                handleDropOverflowToCraftCell(workbenchState.selectedOverflow, craftIndex, 1);
                return;
            }
        }
        handleReturnCraftCellToInventory(craftIndex, 1);
    }
});

window.addEventListener('pointercancel', (e) => {
    if (!workbenchState.drag || e.pointerId !== workbenchState.drag.pointerId) return;
    cleanupWorkbenchDrag();
});

function machineIconSvg(machineId) {
    let inner = '';
    switch (machineId) {
        case 'crusher':
            inner = `<polygon points="4,6 11,13 7,17 4,14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><polygon points="24,6 17,13 21,17 24,14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><polygon points="10,20 14,16 18,20 15,24 11,24" fill="currentColor" fill-opacity="0.28" stroke="currentColor" stroke-width="1.6"/>`;
            break;
        case 'smelter':
            inner = `<path d="M7 23h14l-1.5-9h-11Z" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M14 4c3 3 4 5.5 2 8.5-1.2-1-1.2-2.2-2-3.2-1.8 1.4-2.5 3.4-.5 5.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`;
            break;
        case 'refiner':
            inner = `<polygon points="14,3 23,8 23,18 14,25 5,18 5,8" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="14" cy="14" r="4" fill="none" stroke="currentColor" stroke-width="1.7"/>`;
            break;
        case 'roller':
            inner = `<circle cx="9" cy="10" r="4.2" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="19" cy="10" r="4.2" fill="none" stroke="currentColor" stroke-width="1.8"/><line x1="4" y1="18" x2="24" y2="18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><line x1="6" y1="22" x2="22" y2="22" stroke="currentColor" stroke-width="1.5" stroke-opacity="0.6" stroke-linecap="round"/>`;
            break;
        case 'presser':
            inner = `<line x1="14" y1="3" x2="14" y2="11" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><rect x="7" y="11" width="14" height="4" rx="1" fill="currentColor" fill-opacity="0.28" stroke="currentColor" stroke-width="1.7"/><rect x="6" y="19" width="16" height="4" rx="1" fill="none" stroke="currentColor" stroke-width="1.8"/>`;
            break;
        case 'extruder':
            inner = `<polygon points="4,7 14,9 14,19 4,21" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><line x1="14" y1="12" x2="24" y2="12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><line x1="14" y1="16" x2="24" y2="16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`;
            break;
        case 'cutter':
            inner = `<line x1="14" y1="3" x2="14" y2="16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><polygon points="6,19 22,19 20,24 8,24" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><polyline points="10,13 14,17 18,13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>`;
            break;
        case 'edger':
            inner = `<polygon points="5,22 23,6 21,15 11,23" fill="currentColor" fill-opacity="0.24" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><line x1="5" y1="10" x2="13" y2="5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>`;
            break;
        case 'stamper':
            inner = `<circle cx="14" cy="14" r="8.5" fill="none" stroke="currentColor" stroke-width="1.8"/><polygon points="14,8 20,14 14,20 8,14" fill="currentColor" fill-opacity="0.3" stroke="currentColor" stroke-width="1.6"/>`;
            break;
        case 'triBuilder':
            inner = `<polygon points="14,4 24,22 4,22" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>`;
            break;
        case 'sqBuilder':
            inner = `<rect x="6" y="6" width="16" height="16" rx="1.5" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="2"/>`;
            break;
        case 'hexWelder':
        default:
            inner = `<polygon points="14,3 23,8.5 23,19.5 14,25 5,19.5 5,8.5" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>`;
            break;
    }
    return `<svg viewBox="0 0 28 28" aria-hidden="true">${inner}</svg>`;
}

function formatMachineLiveStatusHtml(machine, snap, jobSys, sysColor) {
    if (!snap.hasJob || !jobSys) {
        return 'Idle · Drop items here';
    }
    const tierTag = snap.tier ? ` · T${snap.tier}` : '';
    if (snap.active) {
        return `<span style="color:${sysColor};font-weight:700;">${jobSys.metalName}</span>${tierTag} · ${snap.batchesLeft} queued`;
    }
    const missing = [];
    for (const [mat, req] of Object.entries(machine.inputs)) {
        const have = Math.floor(snap.loaded[mat] || 0);
        if (have < req) {
            missing.push(`${req - have} ${stageLabel(mat)}`);
        }
    }
    return `<span style="color:${sysColor};font-weight:700;">${jobSys.metalName}</span>${tierTag} · Need ${missing.join(', ') || 'inputs'}`;
}

function formatConcreteRecipeForMetal(machine, sys) {
    const inParts = Object.entries(machine.inputs).map(([mat, req]) => `${req} ${stageLabel(mat)}`);
    if (machine.outputShape) {
        const sh = COMPONENT_SHAPES.find(s => s.id === machine.outputShape);
        return `${inParts.join(' + ')} → 1 ${sys.metalName} ${sh ? sh.name : machine.outputShape}`;
    }
    const outParts = Object.entries(machine.outputs || {}).map(([mat, gain]) => `${gain} ${stageLabel(mat)}`);
    return `${inParts.join(' + ')} → ${outParts.join(' + ')}`;
}

function openMachineInfo(machineId) {
    const m = findMachine(machineId);
    if (!m || !els.machineInfoOverlay) return;
    const f = meta.factory;
    const tier = f?.machines?.[m.id] || 1;
    const cycleSec = machineCycleTime(f, m);
    const primaryStage = Object.keys(m.inputs)[0] || 'raw';

    const tierColor = getTierColor(tier);
    if (els.machineInfoIcon) {
        els.machineInfoIcon.innerHTML = machineIconSvg(m.id);
        els.machineInfoIcon.style.color = tierColor;
        els.machineInfoIcon.style.borderColor = hexToRgba(tierColor, 0.45);
        els.machineInfoIcon.style.background = hexToRgba(tierColor, 0.1);
    }
    if (els.machineInfoStage) els.machineInfoStage.textContent = `${m.group.toUpperCase()} · ${m.stage.toUpperCase()} · TIER ${tier}`;
    if (els.machineInfoTitle) els.machineInfoTitle.textContent = m.name.toUpperCase();
    if (els.machineInfoSpeed) {
        els.machineInfoSpeed.textContent = `Tier ${tier} (${machineSpeedMultiplier(tier).toFixed(2)}× speed) · Cycle: ${formatMachineDuration(cycleSec, 2)} · Rule: ${m.recipe}`;
    }
    if (els.machineInfoDesc) {
        els.machineInfoDesc.textContent = `${m.desc} Drag any compatible metal stack from your Inventory onto this machine to start processing. Craft a higher-tier ${m.name} on the 8×6 Workbench using its Machine Blueprint to boost processing speed.`;
    }
    if (els.machineInfoRecipes) {
        els.machineInfoRecipes.innerHTML = STAR_SYSTEMS.map((sys) => {
            const unlocked = Boolean(f?.systems?.[sys.id]?.unlocked);
            const iconColor = sys.id === 'black' ? '#d8b4fe' : sys.color;
            const formula = formatConcreteRecipeForMetal(m, sys);
            return `
                <div class="machine-recipe-row ${unlocked ? '' : 'is-locked'}">
                    <span class="machine-recipe-metal" style="color:${iconColor};">
                        ${materialStageSvg(primaryStage, iconColor)}
                        <span>${sys.metalName}${unlocked ? '' : ' (Locked)'}</span>
                    </span>
                    <span class="machine-recipe-formula">${formula}</span>
                </div>
            `;
        }).join('');
    }
    showOverlay(els.machineInfoOverlay);
}

function closeMachineInfo() {
    if (els.machineInfoOverlay) {
        els.machineInfoOverlay.classList.add('hidden');
    }
}

function workbenchSlotsSignature(factory) {
    const slots = factory?.workbenchSlots || [];
    const overflow = Array.isArray(factory?.workbenchOverflow) ? factory.workbenchOverflow : [];
    const overflowSig = overflow.map(s => {
        if (!s) return '_';
        if (isMachineItem(s)) return `machine:${s.machineId}:${s.tier}`;
        return `${s.systemId}:${s.stageId}:${s.oreId || ''}:${s.tier || ''}`;
    }).join(',');
    return `${slots.map(s => {
        if (!s) return '_';
        if (isMachineItem(s)) return `machine:${s.machineId}:${s.tier}:${s.qty}`;
        return `${s.systemId}:${s.stageId}:${s.oreId || ''}:${s.tier || ''}`;
    }).join('|')}#${overflowSig}`;
}

const INVENTORY_COMPONENT_STAGES = new Set(['triangle', 'square', 'hexagon']);

function materialDisplayColor(systemId, tier) {
    if (Number.isFinite(tier)) return getTierColor(tier);
    const sys = findSystem(systemId);
    if (!sys) return '#00f0ff';
    return sys.id === 'black' ? '#d8b4fe' : sys.color;
}

// Whether the stack being dragged can merge into the destination stack.
function dragMatchesSlot(drag, dst) {
    if (!dst) return true;
    if (drag.machineId) {
        return isMachineItem(dst)
            && dst.machineId === drag.machineId
            && (Number.isFinite(dst.tier) ? dst.tier : 1) === (Number.isFinite(drag.tier) ? drag.tier : 1);
    }
    return !isMachineItem(dst)
        && dst.systemId === drag.systemId
        && dst.stageId === drag.stageId
        && normalizeMaterialTier(dst) === normalizeMaterialTier(drag);
}

function dragMachineItemPayload(drag) {
    return { kind: 'machine', machineId: drag.machineId, tier: drag.tier };
}

function inventorySlotInfo(slot) {
    if (isMachineItem(slot)) {
        const machine = findMachine(slot.machineId);
        const tier = Math.max(1, Math.floor(Number.isFinite(slot.tier) ? slot.tier : 1));
        const color = getTierColor(tier);
        return {
            name: machine ? machine.name : 'Machine',
            sub: 'Machine',
            color,
            iconColor: color,
            glow: hexToRgba(color, 0.35),
            tier,
            machineId: slot.machineId
        };
    }
    if (slot.stageId === 'raw' && slot.oreId) {
        const ore = findOre(slot.oreId);
        if (ore) {
            return {
                name: ore.name,
                sub: 'Raw Ore',
                color: ore.color,
                iconColor: ore.color,
                glow: hexToRgba(ore.color, 0.35),
                tier: Number.isFinite(slot.tier) ? slot.tier : ore.tier
            };
        }
    }
    const sys = findSystem(slot.systemId);
    const tier = Number.isFinite(slot.tier) ? slot.tier : null;
    const color = tier !== null ? getTierColor(tier) : (sys ? sys.color : '#00f0ff');
    return {
        name: sys ? sys.metalName : 'Material',
        sub: stageLabel(slot.stageId),
        color,
        iconColor: materialDisplayColor(slot.systemId, tier),
        glow: hexToRgba(color, 0.35),
        tier
    };
}

function inventoryMatchesFilter(slot) {
    if (inventoryFilter === 'all') return true;
    if (inventoryFilter === 'machine') return isMachineItem(slot);
    if (inventoryFilter === 'ore') return !isMachineItem(slot) && slot.stageId === 'raw';
    if (inventoryFilter === 'components') return !isMachineItem(slot) && INVENTORY_COMPONENT_STAGES.has(slot.stageId);
    if (inventoryFilter === 'refined') {
        return !isMachineItem(slot) && slot.stageId !== 'raw' && !INVENTORY_COMPONENT_STAGES.has(slot.stageId);
    }
    if (inventoryFilter.startsWith('tier:')) {
        const want = Number(inventoryFilter.slice(5));
        const itemTier = isMachineItem(slot) ? (slot.tier || 1) : normalizeMaterialTier(slot);
        return itemTier === want;
    }
    return true;
}

function buildInventorySlotsMarkup(f) {
    const totalSlots = workbenchSlotCount(f);
    const slots = f.workbenchSlots || [];
    const overflow = Array.isArray(f.workbenchOverflow) ? f.workbenchOverflow : [];
    const occupied = [];
    for (let i = 0; i < totalSlots; i++) {
        const slot = slots[i];
        if (slot && slot.qty > 0) occupied.push({ slot, idx: i });
    }
    const occupiedCount = occupied.length;

    const slotButtonHtml = (slot, idx, isOverflow = false) => {
        const info = inventorySlotInfo(slot);
        const isMachine = isMachineItem(slot);
        const tierBadge = info.tier
            ? `<span class="workbench-tier-badge" title="Tier ${info.tier}">T${info.tier}</span>`
            : '';
        const queueBadge = isOverflow
            ? `<span class="workbench-overflow-badge" title="Queued (Inventory full)">Q</span>`
            : '';
        const aria = `${info.name} ${info.sub}, ${formatNumber(slot.qty)}${info.tier ? `, tier ${info.tier}` : ''}${isOverflow ? ', queued' : ''}`;
        const iconHtml = isMachine
            ? `<span class="workbench-slot-icon" style="color:${info.iconColor};">${machineIconSvg(slot.machineId)}</span>`
            : `<span class="workbench-slot-icon">${materialStageSvg(slot.stageId, info.iconColor)}</span>`;
        const attr = isOverflow ? `data-wb-overflow="${idx}"` : `data-wb-slot="${idx}"`;
        const cls = isOverflow ? 'workbench-slot is-overflow' : 'workbench-slot';
        return `
            <button type="button" class="${cls}"
                ${attr}
                aria-label="${aria}"
                title="${info.name} · ${info.sub}${info.tier ? ` · T${info.tier}` : ''}${isOverflow ? ' · Queued' : ''} — ${formatNumber(slot.qty)}"
                style="--wb-color:${info.color};--wb-glow:${info.glow};">
                <span class="workbench-slot-tier">${tierBadge}</span>
                ${queueBadge}
                ${iconHtml}
                <span class="workbench-slot-qty" data-live-wb-qty>${formatCompactCount(slot.qty)}</span>
            </button>
        `;
    };

    const emptyHtml = (idx) => {
        if (Number.isInteger(idx) && idx >= 0) {
            return `<div class="workbench-slot is-empty" data-wb-slot="${idx}" aria-label="Empty inventory slot ${idx + 1}"></div>`;
        }
        return '<div class="workbench-slot is-empty" aria-hidden="true"></div>';
    };

    const overflowHtmlList = overflow
        .map((entry, ovIdx) => ({ entry, ovIdx }))
        .filter(o => o.entry && o.entry.qty > 0 && inventoryMatchesFilter(o.entry))
        .map(o => slotButtonHtml(o.entry, o.ovIdx, true));

    // Filtered views hide non-matching stacks; the underlying slot indices stay intact.
    if (inventoryFilter !== 'all') {
        const shown = occupied.filter(e => inventoryMatchesFilter(e.slot));
        shown.sort((a, b) => {
            if (inventorySort === 'tier-asc') return (Number(a.slot.tier) || 0) - (Number(b.slot.tier) || 0);
            if (inventorySort === 'tier-desc') return (Number(b.slot.tier) || 0) - (Number(a.slot.tier) || 0);
            if (inventorySort === 'qty') return b.slot.qty - a.slot.qty;
            if (inventorySort === 'name') return inventorySlotInfo(a.slot).name.localeCompare(inventorySlotInfo(b.slot).name);
            return a.idx - b.idx;
        });
        const rows = shown.map(e => slotButtonHtml(e.slot, e.idx, false)).concat(overflowHtmlList);
        return {
            slotsHtml: rows.join('') || '<div class="workbench-empty-filter">No stacks match this filter.</div>',
            occupiedCount,
            totalSlots
        };
    }

    // Unfiltered: preserve classic positional grid (occupied + empty placeholders), plus visible queued overflow items.
    const sorted = occupied.slice();
    if (inventorySort === 'tier-asc') sorted.sort((a, b) => (Number(a.slot.tier) || 0) - (Number(b.slot.tier) || 0));
    else if (inventorySort === 'tier-desc') sorted.sort((a, b) => (Number(b.slot.tier) || 0) - (Number(a.slot.tier) || 0));
    else if (inventorySort === 'qty') sorted.sort((a, b) => b.slot.qty - a.slot.qty);
    else if (inventorySort === 'name') sorted.sort((a, b) => inventorySlotInfo(a.slot).name.localeCompare(inventorySlotInfo(b.slot).name));

    const slotsHtml = [];
    if (inventorySort === 'slot') {
        for (let i = 0; i < totalSlots; i++) {
            const slot = slots[i];
            slotsHtml.push(slot && slot.qty > 0 ? slotButtonHtml(slot, i, false) : emptyHtml(i));
        }
    } else {
        for (const e of sorted) slotsHtml.push(slotButtonHtml(e.slot, e.idx, false));
        for (let i = sorted.length; i < totalSlots; i++) slotsHtml.push(emptyHtml(-1 - i));
    }
    for (const ovHtml of overflowHtmlList) slotsHtml.push(ovHtml);
    return { slotsHtml: slotsHtml.join(''), occupiedCount, totalSlots };
}

function renderInventoryDockHtml(f) {
    const { slotsHtml, occupiedCount, totalSlots } = buildInventorySlotsMarkup(f);
    const overflowCount = Array.isArray(f.workbenchOverflow) ? f.workbenchOverflow.length : 0;
    const slotUpCost = workbenchSlotUpgradeCost(f.wbSlotLevel || 0);
    const hintInfo = getWorkbenchHintText();
    const tierOptions = ORE_TIERS.map(o => `<option value="tier:${o.tier}" ${inventoryFilter === `tier:${o.tier}` ? 'selected' : ''}>T${o.tier} · ${o.name}</option>`).join('');

    return `
        <section class="workbench-dock" aria-label="Forge Inventory" data-wb-sig="${workbenchSlotsSignature(f)}">
            <div class="workbench-header">
                <div class="workbench-title-group">
                    <h3 class="towers-section-title">INVENTORY</h3>
                    <span class="workbench-slot-count">${occupiedCount} / ${totalSlots} Slots${overflowCount > 0 ? ` · ${overflowCount} queued` : ''}</span>
                    <span class="workbench-hint ${hintInfo.cls}" data-wb-hint>${hintInfo.text}</span>
                </div>
                <div class="workbench-controls">
                    <select class="workbench-select" data-inv-filter aria-label="Filter inventory">
                        <option value="all" ${inventoryFilter === 'all' ? 'selected' : ''}>All Items</option>
                        <option value="ore" ${inventoryFilter === 'ore' ? 'selected' : ''}>Raw Ores</option>
                        <option value="refined" ${inventoryFilter === 'refined' ? 'selected' : ''}>Refined</option>
                        <option value="components" ${inventoryFilter === 'components' ? 'selected' : ''}>Components</option>
                        <option value="machine" ${inventoryFilter === 'machine' ? 'selected' : ''}>Machines</option>
                        ${tierOptions}
                    </select>
                    <select class="workbench-select" data-inv-sort aria-label="Sort inventory">
                        <option value="slot" ${inventorySort === 'slot' ? 'selected' : ''}>Slot Order</option>
                        <option value="tier-asc" ${inventorySort === 'tier-asc' ? 'selected' : ''}>Tier ↑</option>
                        <option value="tier-desc" ${inventorySort === 'tier-desc' ? 'selected' : ''}>Tier ↓</option>
                        <option value="qty" ${inventorySort === 'qty' ? 'selected' : ''}>Quantity</option>
                        <option value="name" ${inventorySort === 'name' ? 'selected' : ''}>Name</option>
                    </select>
                    <button type="button" id="btn-wb-slots-up" class="tower-action-btn factory-mini-btn" ${!Number.isFinite(slotUpCost) || meta.cores < slotUpCost ? 'disabled' : ''}>
                        +4 Slots · ◈ ${formatNumber(slotUpCost)}
                    </button>
                </div>
            </div>
            <div class="workbench-slots-grid">${slotsHtml}</div>
        </section>
    `;
}

function bindInventorySlotTiles() {
    if (!els.factoryBody) return;
    for (const tile of els.factoryBody.querySelectorAll('[data-wb-slot]')) {
        const idx = Number(tile.dataset.wbSlot);
        const slot = meta.factory.workbenchSlots?.[idx];
        if (!slot || slot.qty <= 0) continue;

        tile.addEventListener('pointerenter', () => showWorkbenchTooltip(idx, tile));
        tile.addEventListener('focus', () => showWorkbenchTooltip(idx, tile));
        tile.addEventListener('pointerleave', () => {
            if (workbenchState.hoveredSlot === idx) hideWorkbenchTooltip();
        });
        tile.addEventListener('blur', () => {
            if (workbenchState.hoveredSlot === idx) hideWorkbenchTooltip();
        });

        tile.addEventListener('pointerdown', (e) => {
            if (e.button !== 0 && e.pointerType === 'mouse') return;
            const liveSlot = meta.factory.workbenchSlots?.[idx];
            if (!liveSlot || liveSlot.qty <= 0) return;

            const defaultOne = activeFactoryTab === 'workbench';
            workbenchState.drag = {
                sourceType: 'inventory',
                slotIndex: idx,
                craftIndex: null,
                systemId: liveSlot.systemId,
                stageId: liveSlot.stageId,
                tier: isMachineItem(liveSlot)
                    ? Math.max(1, Math.floor(Number.isFinite(liveSlot.tier) ? liveSlot.tier : 1))
                    : normalizeMaterialTier(liveSlot),
                machineId: isMachineItem(liveSlot) ? liveSlot.machineId : null,
                stackQty: liveSlot.qty,
                heldQty: defaultOne ? Math.min(liveSlot.qty, 1) : liveSlot.qty,
                bubbleId: defaultOne ? '1' : 'all',
                pointerId: e.pointerId,
                startX: e.clientX,
                startY: e.clientY,
                active: false,
                ghostEl: null,
                bubblesEl: null,
                hoverMachineId: null,
                hoverSlotIdx: null,
                hoverCraftIdx: null,
                hoverInventoryDock: false
            };
        });
    }
    for (const tile of els.factoryBody.querySelectorAll('[data-wb-overflow]')) {
        const ovIdx = Number(tile.dataset.wbOverflow);
        const entry = meta.factory.workbenchOverflow?.[ovIdx];
        if (!entry || entry.qty <= 0) continue;

        tile.addEventListener('pointerenter', () => showOverflowTooltip(ovIdx, tile));
        tile.addEventListener('focus', () => showOverflowTooltip(ovIdx, tile));
        tile.addEventListener('pointerleave', () => {
            if (workbenchState.hoveredOverflow === ovIdx) hideWorkbenchTooltip();
        });
        tile.addEventListener('blur', () => {
            if (workbenchState.hoveredOverflow === ovIdx) hideWorkbenchTooltip();
        });

        tile.addEventListener('pointerdown', (e) => {
            if (e.button !== 0 && e.pointerType === 'mouse') return;
            const liveEntry = meta.factory.workbenchOverflow?.[ovIdx];
            if (!liveEntry || liveEntry.qty <= 0) return;

            const defaultOne = activeFactoryTab === 'workbench';
            workbenchState.drag = {
                sourceType: 'overflow',
                slotIndex: null,
                overflowIndex: ovIdx,
                craftIndex: null,
                systemId: liveEntry.systemId,
                stageId: liveEntry.stageId,
                tier: isMachineItem(liveEntry)
                    ? (Number.isFinite(liveEntry.tier) ? liveEntry.tier : 1)
                    : normalizeMaterialTier(liveEntry),
                machineId: isMachineItem(liveEntry) ? liveEntry.machineId : null,
                stackQty: liveEntry.qty,
                heldQty: defaultOne ? Math.min(liveEntry.qty, 1) : liveEntry.qty,
                bubbleId: defaultOne ? '1' : 'all',
                pointerId: e.pointerId,
                startX: e.clientX,
                startY: e.clientY,
                active: false,
                ghostEl: null,
                bubblesEl: null,
                hoverMachineId: null,
                hoverSlotIdx: null,
                hoverCraftIdx: null,
                hoverInventoryDock: false
            };
        });
    }
}

function bindInventoryDockControls() {
    const slotUpBtn = els.factoryBody?.querySelector('#btn-wb-slots-up');
    if (slotUpBtn) {
        slotUpBtn.addEventListener('click', () => {
            const curLv = meta.factory.wbSlotLevel || 0;
            const cost = workbenchSlotUpgradeCost(curLv);
            if (!Number.isFinite(cost) || meta.cores < cost) return;
            meta.cores -= cost;
            meta.factory.wbSlotLevel = curLv + 1;
            const targetLen = workbenchSlotCount(meta.factory);
            while (meta.factory.workbenchSlots.length < targetLen) {
                meta.factory.workbenchSlots.push(null);
            }
            flushWorkbenchOverflow(meta.factory);
            saveMeta();
            refreshCores();
            refreshInventoryDock();
        });
    }
    const filterSel = els.factoryBody?.querySelector('[data-inv-filter]');
    if (filterSel) {
        filterSel.addEventListener('change', () => {
            inventoryFilter = filterSel.value || 'all';
            workbenchState.selectedSlot = null;
            refreshInventoryDock();
            applyWorkbenchSelectionHighlights();
        });
    }
    const sortSel = els.factoryBody?.querySelector('[data-inv-sort]');
    if (sortSel) {
        sortSel.addEventListener('change', () => {
            inventorySort = sortSel.value || 'slot';
            workbenchState.selectedSlot = null;
            refreshInventoryDock();
            applyWorkbenchSelectionHighlights();
        });
    }
    bindInventorySlotTiles();
}

function refreshInventoryDock() {
    if (!els.factoryBody || state !== STATE.FACTORY) return;
    if (activeFactoryTab !== 'machines' && activeFactoryTab !== 'workbench') return;
    const dock = els.factoryBody.querySelector('.workbench-dock');
    const grid = els.factoryBody.querySelector('.workbench-slots-grid');
    if (!dock || !grid) return;

    const f = meta.factory;
    const prevWbScroll = grid.scrollTop || 0;
    hideWorkbenchTooltip();

    const { slotsHtml, occupiedCount, totalSlots } = buildInventorySlotsMarkup(f);
    grid.innerHTML = slotsHtml;
    grid.scrollTop = prevWbScroll;
    dock.dataset.wbSig = workbenchSlotsSignature(f);

    const overflowCount = Array.isArray(f.workbenchOverflow) ? f.workbenchOverflow.length : 0;
    const countEl = dock.querySelector('.workbench-slot-count');
    if (countEl) {
        countEl.textContent = `${occupiedCount} / ${totalSlots} Slots${overflowCount > 0 ? ` · ${overflowCount} queued` : ''}`;
    }

    const slotUpCost = workbenchSlotUpgradeCost(f.wbSlotLevel || 0);
    const slotUpBtn = dock.querySelector('#btn-wb-slots-up');
    if (slotUpBtn) {
        slotUpBtn.textContent = `+4 Slots · ◈ ${formatNumber(slotUpCost)}`;
        slotUpBtn.disabled = !Number.isFinite(slotUpCost) || meta.cores < slotUpCost;
    }

    bindInventorySlotTiles();
    applyWorkbenchSelectionHighlights();
}

function updateFactoryLiveUI() {
    if (!els.factoryBody || state !== STATE.FACTORY) return;
    refreshFactoryHeader();
    const f = meta.factory;

    for (const m of FACTORY_MACHINES) {
        const snap = machineJobSnapshot(f, m.id);
        if (!snap) continue;
        const jobSys = snap.systemId ? findSystem(snap.systemId) : null;
        const sysColor = Number.isFinite(snap.tier) ? getTierColor(snap.tier) : (jobSys ? (jobSys.id === 'black' ? '#d8b4fe' : jobSys.color) : '#9db7cd');

        const card = els.factoryBody.querySelector(`[data-machine-card="${m.id}"]`);
        if (card) {
            card.classList.toggle('is-active-job', snap.active);
            card.classList.toggle('is-waiting-job', snap.waitingInputs);
        }

        const mTier = f.machines?.[m.id] || 1;
        const mTierColor = getTierColor(mTier);
        const tierEl = els.factoryBody.querySelector(`[data-live-mtier="${m.id}"]`);
        if (tierEl) {
            tierEl.textContent = `T${mTier}`;
            tierEl.style.color = mTierColor;
        }
        const iconBoxEl = els.factoryBody.querySelector(`[data-live-micon="${m.id}"]`);
        if (iconBoxEl) {
            iconBoxEl.style.color = mTierColor;
            iconBoxEl.style.borderColor = hexToRgba(mTierColor, 0.36);
        }

        const bar = els.factoryBody.querySelector(`[data-live-mbar="${m.id}"]`);
        if (bar) bar.style.width = `${snap.progressPct.toFixed(1)}%`;

        const timeEl = els.factoryBody.querySelector(`[data-live-mtime="${m.id}"]`);
        if (timeEl) {
            timeEl.textContent = snap.active
                ? formatMachineDuration(snap.remainingSec, 1)
                : formatMachineDuration(snap.cycleSec, 2);
        }

        const statusEl = els.factoryBody.querySelector(`[data-live-mstatus="${m.id}"]`);
        if (statusEl) {
            const nextHtml = formatMachineLiveStatusHtml(m, snap, jobSys, sysColor);
            if (statusEl.dataset.prevHtml !== nextHtml) {
                statusEl.innerHTML = nextHtml;
                statusEl.dataset.prevHtml = nextHtml;
            }
        }

        const cancelBtn = els.factoryBody.querySelector(`[data-cancel-machine="${m.id}"]`);
        if (cancelBtn) {
            cancelBtn.classList.toggle('hidden', !snap.hasJob);
        }
    }

    if (!workbenchState.drag?.active) {
        for (const tile of els.factoryBody.querySelectorAll('[data-wb-slot]')) {
            const idx = Number(tile.dataset.wbSlot);
            const slot = f.workbenchSlots?.[idx];
            const qtyEl = tile.querySelector('[data-live-wb-qty]');
            if (qtyEl && slot) {
                qtyEl.textContent = formatCompactCount(slot.qty);
            }
        }
        for (const tile of els.factoryBody.querySelectorAll('[data-wb-overflow]')) {
            const idx = Number(tile.dataset.wbOverflow);
            const item = f.workbenchOverflow?.[idx];
            const qtyEl = tile.querySelector('[data-live-wb-qty]');
            if (qtyEl && item) {
                qtyEl.textContent = formatCompactCount(item.qty);
            }
        }
        if (Number.isInteger(workbenchState.hoveredSlot)) {
            const tipCount = workbenchState.tooltipEl?.querySelector('.wb-tooltip-meta');
            const hovered = f.workbenchSlots?.[workbenchState.hoveredSlot];
            if (tipCount && hovered) {
                tipCount.textContent = `Count: ${formatNumber(hovered.qty)}`;
            }
        } else if (Number.isInteger(workbenchState.hoveredOverflow)) {
            const tipCount = workbenchState.tooltipEl?.querySelector('.wb-tooltip-meta');
            const hovered = f.workbenchOverflow?.[workbenchState.hoveredOverflow];
            if (tipCount && hovered) {
                tipCount.textContent = `Count: ${formatNumber(hovered.qty)} · Queued Overflow`;
            }
        }
    }

    for (const ingEl of els.factoryBody.querySelectorAll('[data-live-bp-ing]')) {
        const parts = (ingEl.dataset.liveBpIng || '').split(':');
        const reqQty = Number(ingEl.dataset.liveBpNeed || 0);
        if (!reqQty) continue;
        let ing = null;
        if (parts[0] === 'machine' && parts[1]) {
            ing = { kind: 'machine', machineId: parts[1], tier: Number(parts[2] || 1) };
        } else if (parts[0] && parts[1]) {
            ing = { systemId: parts[0], stageId: parts[1], tier: Number(parts[2] || 1) };
        }
        if (!ing) continue;
        const have = countOwnedAndPlacedForIngredient(f, ing);
        const enough = have >= reqQty;
        ingEl.classList.toggle('is-enough', enough);
        ingEl.classList.toggle('is-short', !enough);
        const countSpan = ingEl.querySelector('strong');
        if (countSpan) countSpan.textContent = `${formatCompactCount(have)} / ${formatCompactCount(reqQty)}`;
    }

    for (const sys of STAR_SYSTEMS) {
        for (const sh of COMPONENT_SHAPES) {
            const k = componentKey(sh.id, sys.id);
            const cEl = els.factoryBody.querySelector(`[data-live-comp="${k}"]`);
            if (cEl) cEl.textContent = `Owned: ${formatNumber(f.components[k] || 0)}`;
        }
    }
}

function renderFactoryMachinesTab() {
    const f = meta.factory;
    const prevMachinesScroll = els.factoryBody.querySelector('.machines-scroll-area')?.scrollTop || 0;
    const prevWbScroll = els.factoryBody.querySelector('.workbench-slots-grid')?.scrollTop || 0;

    hideWorkbenchTooltip();
    els.factoryBody.classList.add('is-workbench-layout');
    refreshFactoryHeader();

    const groups = ['Refining', 'Forming', 'Cutting & Edges', 'Shapes & Welding'];
    const groupHtml = groups.map((groupName) => {
        const groupMachines = FACTORY_MACHINES.filter(m => m.group === groupName);
        const cardsHtml = groupMachines.map((m) => {
            const snap = machineJobSnapshot(f, m.id);
            const tier = f.machines?.[m.id] || 1;
            const tierColor = getTierColor(tier);
            const jobSys = snap.systemId ? findSystem(snap.systemId) : null;
            const sysColor = Number.isFinite(snap.tier) ? getTierColor(snap.tier) : (jobSys ? (jobSys.id === 'black' ? '#d8b4fe' : jobSys.color) : '#9db7cd');

            const stateCls = snap.active
                ? 'is-active-job'
                : (snap.waitingInputs ? 'is-waiting-job' : '');
            const statusHtml = formatMachineLiveStatusHtml(m, snap, jobSys, sysColor);
            const timeText = snap.active
                ? formatMachineDuration(snap.remainingSec, 1)
                : formatMachineDuration(snap.cycleSec, 2);

            return `
                <div class="machine-card ${stateCls}" data-machine-card="${m.id}">
                    <div class="machine-card-top">
                        <span class="machine-icon-box" data-live-micon="${m.id}" style="color:${tierColor};border-color:${hexToRgba(tierColor, 0.36)};">${machineIconSvg(m.id)}</span>
                        <div class="machine-title-col">
                            <div class="machine-name">${m.name}<span class="machine-tier-badge" data-live-mtier="${m.id}" style="color: ${tierColor}">T${tier}</span></div>
                            <div class="machine-simple-desc">${m.simpleDesc}</div>
                        </div>
                        <button type="button" class="machine-info-btn" data-machine-info="${m.id}" aria-label="Recipes and details for ${m.name}" title="Recipes &amp; Info">i</button>
                    </div>
                    <div class="machine-live-row">
                        <span class="machine-live-status" data-live-mstatus="${m.id}">${statusHtml}</span>
                        <span class="machine-live-right">
                            <button type="button" class="machine-cancel-btn ${snap.hasJob ? '' : 'hidden'}" data-cancel-machine="${m.id}">Cancel</button>
                            <span class="machine-time-left" data-live-mtime="${m.id}">${timeText}</span>
                        </span>
                    </div>
                    <div class="machine-bar"><div class="machine-bar-fill" data-live-mbar="${m.id}" style="width:${snap.progressPct.toFixed(1)}%"></div></div>
                </div>
            `;
        }).join('');

        return `
            <div class="machine-group-block">
                <h4 class="towers-section-title">${groupName.toUpperCase()}</h4>
                <div class="machine-grid-3">${cardsHtml}</div>
            </div>
        `;
    }).join('');

    els.factoryBody.innerHTML = `
        <div class="machines-scroll-area">
            ${groupHtml}
        </div>
        ${renderInventoryDockHtml(f)}
    `;

    const newMachinesScroll = els.factoryBody.querySelector('.machines-scroll-area');
    if (newMachinesScroll) newMachinesScroll.scrollTop = prevMachinesScroll;
    const newWbScroll = els.factoryBody.querySelector('.workbench-slots-grid');
    if (newWbScroll) newWbScroll.scrollTop = prevWbScroll;

    bindInventoryDockControls();

    for (const card of els.factoryBody.querySelectorAll('[data-machine-card]')) {
        card.addEventListener('click', (e) => {
            if (e.target.closest('button')) return;
            const selIdx = workbenchState.selectedSlot;
            if (Number.isInteger(selIdx)) {
                const slot = meta.factory.workbenchSlots?.[selIdx];
                if (!slot || slot.qty <= 0) return;
                handleDropSlotToMachine(card.dataset.machineCard, selIdx, slot.qty);
                return;
            }
            const selOv = workbenchState.selectedOverflow;
            if (Number.isInteger(selOv)) {
                const entry = meta.factory.workbenchOverflow?.[selOv];
                if (!entry || entry.qty <= 0) return;
                handleDropOverflowToMachine(card.dataset.machineCard, selOv, entry.qty);
            }
        });
    }

    for (const btn of els.factoryBody.querySelectorAll('[data-machine-info]')) {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            openMachineInfo(btn.dataset.machineInfo);
        });
    }

    for (const btn of els.factoryBody.querySelectorAll('[data-cancel-machine]')) {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const id = btn.dataset.cancelMachine;
            if (cancelMachineJob(meta.factory, id)) {
                showWorkbenchFeedback('Job canceled. Remaining items returned to Inventory.');
                saveMeta();
                refreshInventoryDock();
                updateFactoryLiveUI();
                applyWorkbenchSelectionHighlights();
            }
        });
    }

    applyWorkbenchSelectionHighlights();
}

function countOwnedAndPlacedForIngredient(f, ing) {
    let count = 0;
    if (!ing) return 0;
    if (ing.kind === 'machine') {
        const reqTier = Math.max(1, Math.floor(ing.tier || 1));
        for (const slot of (f.workbenchSlots || [])) {
            if (slot && isMachineItem(slot) && slot.machineId === ing.machineId && (slot.tier || 1) === reqTier) {
                count += slot.qty;
            }
        }
        for (const slot of (f.workbenchOverflow || [])) {
            if (slot && isMachineItem(slot) && slot.machineId === ing.machineId && (slot.tier || 1) === reqTier) {
                count += slot.qty;
            }
        }
        for (const cell of (f.craftGrid || [])) {
            if (cell && isMachineItem(cell) && cell.machineId === ing.machineId && (cell.tier || 1) === reqTier) {
                count += cell.qty;
            }
        }
        return count;
    }
    const reqTier = normalizeMaterialTier(ing);
    for (const slot of (f.workbenchSlots || [])) {
        if (slot && !isMachineItem(slot) && slot.systemId === ing.systemId && slot.stageId === ing.stageId && normalizeMaterialTier(slot) === reqTier) {
            count += slot.qty;
        }
    }
    for (const slot of (f.workbenchOverflow || [])) {
        if (slot && !isMachineItem(slot) && slot.systemId === ing.systemId && slot.stageId === ing.stageId && normalizeMaterialTier(slot) === reqTier) {
            count += slot.qty;
        }
    }
    for (const cell of (f.craftGrid || [])) {
        if (cell && !isMachineItem(cell) && cell.systemId === ing.systemId && cell.stageId === ing.stageId && normalizeMaterialTier(cell) === reqTier) {
            count += cell.qty;
        }
    }
    return count;
}

function getBlueprintSearchText(bp) {
    const parts = [
        bp.name,
        bp.kind === 'machine' ? 'machine' : 'component',
        `t${bp.tier}`,
        `tier ${bp.tier}`,
        bp.ore ? bp.ore.name : '',
        bp.system ? `${bp.system.colorName} ${bp.system.metalName}` : ''
    ];
    for (const ing of bp.ingredients) {
        if (ing.kind === 'machine') {
            const subM = findMachine(ing.machineId);
            parts.push(subM ? subM.name : ing.machineId);
        } else {
            parts.push(stageLabel(ing.stageId));
        }
    }
    return parts.join(' ').toLowerCase();
}

function getFilteredBlueprints(f) {
    const all = getAllBlueprints();
    const tokens = bpSearchQuery.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const fixedTier = bpTierFilter !== 'all' && bpTierFilter !== 'next' ? Number(bpTierFilter) : null;

    return all.filter((bp) => {
        if (bpTypeFilter === 'machine' && bp.kind !== 'machine') return false;
        if (bpTypeFilter === 'component' && bp.kind !== 'component') return false;
        if (bpTierFilter === 'next') {
            if (bp.kind === 'machine') {
                const cur = f.machines?.[bp.machineId] || 1;
                const nextT = Math.min(ORE_TIERS.length, cur + 1);
                if (bp.tier !== nextT) return false;
            } else {
                if (!f.systems?.[bp.system.id]?.unlocked) return false;
            }
        } else if (fixedTier && bp.tier !== fixedTier) {
            return false;
        }
        if (tokens.length > 0) {
            const hay = getBlueprintSearchText(bp);
            for (const tok of tokens) {
                if (!hay.includes(tok)) return false;
            }
        }
        return true;
    });
}

function buildBlueprintResultsHtml(f, filtered) {
    if (!filtered.length) {
        return '<div class="bp-empty-results">No blueprints match your search.</div>';
    }
    return filtered.map((bp) => {
        const tierColor = getTierColor(bp.tier);
        const active = bp.key === activeCraftBlueprintKey;
        const iconHtml = bp.kind === 'machine'
            ? `<span class="bp-machine-btn-icon" style="color: ${tierColor};">${machineIconSvg(bp.machineId)}</span>`
            : `<span class="bp-machine-btn-icon">${materialStageSvg(bp.shapeId, tierColor)}</span>`;
        const isCurrentUpgrade = bp.kind === 'machine' && bp.tier === Math.min(ORE_TIERS.length, (f.machines?.[bp.machineId] || 1) + 1);
        const titleLabel = bp.kind === 'component' ? `${bp.name} ${bp.shape?.symbol || ''}` : bp.name;
        const subLabel = `${bp.ore ? bp.ore.name : ''} · ${bp.cols}×${bp.rows}${isCurrentUpgrade ? ' · Next' : ''}`;
        return `
            <button type="button" class="bp-machine-btn ${active ? 'active' : ''}" data-bp-select="${bp.key}" title="${titleLabel} · T${bp.tier} (${bp.ore ? bp.ore.name : ''})">
                ${iconHtml}
                <span class="bp-machine-btn-copy">
                    <span class="bp-machine-btn-name">${titleLabel}</span>
                    <span class="bp-machine-btn-sub">${subLabel}</span>
                </span>
                <span class="bp-machine-btn-tier" style="color: ${tierColor};">T${bp.tier}</span>
            </button>
        `;
    }).join('');
}

function buildBlueprintDetailHtml(f, bp) {
    const tierColor = getTierColor(bp.tier);
    const previewCellsHtml = [];
    for (let r = 0; r < bp.rows; r++) {
        for (let c = 0; c < bp.cols; c++) {
            const cell = bp.grid[r][c];
            if (!cell) {
                previewCellsHtml.push('<div class="bp-preview-cell"></div>');
            } else if (cell.kind === 'machine') {
                const subM = findMachine(cell.machineId);
                const color = getTierColor(cell.tier);
                const label = `${subM ? subM.name : cell.machineId} T${cell.tier} ×${formatNumber(cell.qty)}`;
                previewCellsHtml.push(`
                    <div class="bp-preview-cell is-filled" style="--cell-color:${color};color:${color};" title="${label}">
                        ${machineIconSvg(cell.machineId)}
                        <span class="bp-preview-tier" style="color:${color};">T${cell.tier}</span>
                    </div>
                `);
            } else {
                const color = getTierColor(cell.tier);
                const ore = ORE_TIERS[cell.tier - 1];
                const label = `${ore ? ore.name : ''} (T${cell.tier}) ${stageLabel(cell.stageId)} ×${formatNumber(cell.qty)}`;
                previewCellsHtml.push(`
                    <div class="bp-preview-cell is-filled" style="--cell-color:${color};" title="${label}">
                        ${materialStageSvg(cell.stageId, color)}
                        <span class="bp-preview-tier" style="color:${color};">T${cell.tier}</span>
                        ${cell.qty > 1 ? `<span class="bp-preview-qty">${formatCompactCount(cell.qty)}</span>` : ''}
                    </div>
                `);
            }
        }
    }

    const ingredientsHtml = bp.ingredients.map((ing) => {
        const have = countOwnedAndPlacedForIngredient(f, ing);
        const enough = have >= ing.qty;
        if (ing.kind === 'machine') {
            const subM = findMachine(ing.machineId);
            const color = getTierColor(ing.tier);
            return `
                <span class="bp-ing-item ${enough ? 'is-enough' : 'is-short'}" data-live-bp-ing="machine:${ing.machineId}:${ing.tier}" data-live-bp-need="${ing.qty}">
                    <span style="color:${color};display:inline-flex;">${machineIconSvg(ing.machineId)}</span>
                    <span>${subM ? subM.name : ing.machineId} T${ing.tier}</span>
                    <strong>${formatCompactCount(have)} / ${formatCompactCount(ing.qty)}</strong>
                </span>
            `;
        }
        const ingTier = normalizeMaterialTier(ing);
        const color = getTierColor(ingTier);
        const ore = ORE_TIERS[ingTier - 1];
        return `
            <span class="bp-ing-item ${enough ? 'is-enough' : 'is-short'}" data-live-bp-ing="${ing.systemId}:${ing.stageId}:${ingTier}" data-live-bp-need="${ing.qty}">
                ${materialStageSvg(ing.stageId, color)}
                <span>${ore ? ore.name : ''} T${ingTier} ${stageLabel(ing.stageId)}</span>
                <strong>${formatCompactCount(have)} / ${formatCompactCount(ing.qty)}</strong>
            </span>
        `;
    }).join('');

    let titleText = '';
    let metaLine = '';
    if (bp.kind === 'machine') {
        const curTier = f.machines?.[bp.machineId] || 1;
        const curMult = machineSpeedMultiplier(curTier);
        const targetMult = machineSpeedMultiplier(bp.tier);
        titleText = `${bp.machine.name} · Tier ${bp.tier}`;
        metaLine = `${bp.cols}×${bp.rows} Grid · ${bp.ore.name} (T${bp.tier}) · Installed T${curTier} (${curMult.toFixed(2)}× → ${targetMult.toFixed(2)}×)`;
    } else {
        titleText = `${bp.ore.name} ${bp.shape.name} ${bp.shape.symbol} · Tier ${bp.tier}`;
        metaLine = `${bp.cols}×${bp.rows} Grid · Component Blueprint · Same-Tier ${bp.ore.name} (T${bp.tier})`;
    }

    const headIcon = bp.kind === 'machine'
        ? `<span class="bp-detail-icon" style="color:${tierColor};">${machineIconSvg(bp.machineId)}</span>`
        : `<span class="bp-detail-icon">${materialStageSvg(bp.shapeId, tierColor)}</span>`;

    return `
        <div class="bp-detail-head">
            <div class="bp-detail-title-wrap">
                ${headIcon}
                <div>
                    <div class="machine-name" style="color:${tierColor};">${titleText}</div>
                    <div class="bp-detail-meta">${metaLine}</div>
                </div>
            </div>
            <button type="button" id="btn-bp-paste-ghost" class="tower-action-btn factory-mini-btn">Paste Ghost</button>
        </div>
        <div class="bp-preview-wrap">
            <div class="bp-preview-grid" style="grid-template-columns: repeat(${bp.cols}, 22px);">
                ${previewCellsHtml.join('')}
            </div>
        </div>
        <div class="bp-ingredients-list">
            ${ingredientsHtml}
        </div>
    `;
}

function renderFactoryWorkbenchTab() {
    const f = meta.factory;
    const prevUpperScroll = els.factoryBody.querySelector('.craft-upper-split')?.scrollTop || 0;
    const prevBpScroll = els.factoryBody.querySelector('.bp-results-list')?.scrollTop || 0;
    const prevWbScroll = els.factoryBody.querySelector('.workbench-slots-grid')?.scrollTop || 0;

    hideWorkbenchTooltip();
    els.factoryBody.classList.add('is-workbench-layout');
    refreshFactoryHeader();

    const craftGrid = f.craftGrid || [];
    const craftGhost = f.craftGhost || [];
    const hasAnyPlaced = craftGrid.some(c => c && c.qty > 0);
    const hasAnyGhost = craftGhost.some(g => g && g.qty > 0);

    const cellsHtml = [];
    for (let i = 0; i < FACTORY_CONFIG.craftCells; i++) {
        const placed = craftGrid[i];
        const ghost = craftGhost[i];
        const classes = ['craft-cell'];
        let styleStr = '';
        let innerHtml = '';

        if (placed && placed.qty > 0) {
            classes.push('is-filled');
            if (isMachineItem(placed)) {
                const pTier = Math.max(1, Math.floor(Number.isFinite(placed.tier) ? placed.tier : 1));
                const color = getTierColor(pTier);
                styleStr = `--cell-color:${color};`;
                if (ghost) {
                    const gTier = Math.max(1, Math.floor(Number.isFinite(ghost.tier) ? ghost.tier : 1));
                    const matchOk = isMachineItem(ghost)
                        && placed.machineId === ghost.machineId
                        && pTier === gTier
                        && placed.qty >= ghost.qty;
                    classes.push(matchOk ? 'is-ghost-match' : 'is-ghost-mismatch');
                }
                innerHtml = `
                    <span class="craft-cell-tier" style="color:${color};">T${pTier}</span>
                    <span class="craft-cell-icon" style="color:${color};">${machineIconSvg(placed.machineId)}</span>
                    <span class="craft-cell-qty">${formatCompactCount(placed.qty)}</span>
                `;
            } else {
                const pTier = normalizeMaterialTier(placed);
                const color = getTierColor(pTier);
                styleStr = `--cell-color:${color};`;
                if (ghost) {
                    const gTier = normalizeMaterialTier(ghost);
                    const matchOk = !isMachineItem(ghost)
                        && placed.systemId === ghost.systemId
                        && placed.stageId === ghost.stageId
                        && pTier === gTier
                        && placed.qty >= ghost.qty;
                    classes.push(matchOk ? 'is-ghost-match' : 'is-ghost-mismatch');
                }
                innerHtml = `
                    <span class="craft-cell-tier" style="color:${color};">T${pTier}</span>
                    <span class="craft-cell-icon">${materialStageSvg(placed.stageId, color)}</span>
                    <span class="craft-cell-qty">${formatCompactCount(placed.qty)}</span>
                `;
            }
        } else if (ghost) {
            classes.push('is-has-ghost');
            if (isMachineItem(ghost)) {
                const gTier = Math.max(1, Math.floor(Number.isFinite(ghost.tier) ? ghost.tier : 1));
                const color = getTierColor(gTier);
                styleStr = `--ghost-color:${hexToRgba(color, 0.55)};`;
                innerHtml = `
                    <span class="craft-cell-tier is-ghost" style="color:${color};">T${gTier}</span>
                    <span class="craft-cell-ghost-icon" style="color:${color};">${machineIconSvg(ghost.machineId)}</span>
                    <span class="craft-cell-qty">${formatCompactCount(ghost.qty)}</span>
                `;
            } else {
                const gTier = normalizeMaterialTier(ghost);
                const color = getTierColor(gTier);
                styleStr = `--ghost-color:${hexToRgba(color, 0.55)};`;
                innerHtml = `
                    <span class="craft-cell-tier is-ghost" style="color:${color};">T${gTier}</span>
                    <span class="craft-cell-ghost-icon">${materialStageSvg(ghost.stageId, color)}</span>
                    <span class="craft-cell-qty">${formatCompactCount(ghost.qty)}</span>
                `;
            }
        }

        cellsHtml.push(`
            <div class="${classes.join(' ')}" data-craft-cell="${i}" ${styleStr ? `style="${styleStr}"` : ''}>
                ${innerHtml}
            </div>
        `);
    }

    const match = matchCraftingWorkbench(f, activeCraftBlueprintKey);
    let matchLabel = 'Place same-tier items to match any Machine or Component Blueprint.';
    let produceBtnLabel = 'Produce';
    if (match) {
        if (match.kind === 'machine') {
            matchLabel = `Ready to Produce: ${match.machine.name} Tier ${match.blueprint.tier} → Inventory`;
            produceBtnLabel = `Produce ${match.machine.name} T${match.blueprint.tier}`;
        } else {
            matchLabel = `Ready to Produce: ${match.blueprint.ore.name} ${match.shape.name} T${match.blueprint.tier} → Inventory`;
            produceBtnLabel = `Produce ${match.shape.name} T${match.blueprint.tier}`;
        }
    }

    const allBlueprints = getAllBlueprints();
    const filteredBlueprints = getFilteredBlueprints(f);
    const selBp = getBlueprintByKey(activeCraftBlueprintKey) || filteredBlueprints[0] || allBlueprints[0];
    if (selBp) activeCraftBlueprintKey = selBp.key;

    const tierOptionsHtml = ORE_TIERS.map(o =>
        `<option value="${o.tier}" ${bpTierFilter === String(o.tier) ? 'selected' : ''}>T${o.tier} · ${o.name}</option>`
    ).join('');

    els.factoryBody.innerHTML = `
        <div class="craft-upper-split">
            <section class="craft-workbench-panel" aria-label="8 by 6 Crafting Workbench">
                <div class="craft-panel-head">
                    <h3 class="towers-section-title">WORKBENCH (8×6)</h3>
                    <div class="craft-panel-actions">
                        <button type="button" id="btn-craft-clear-ghost" class="tower-action-btn factory-mini-btn" ${hasAnyGhost ? '' : 'disabled'}>Clear Ghost</button>
                        <button type="button" id="btn-craft-clear-grid" class="tower-action-btn factory-mini-btn" ${hasAnyPlaced ? '' : 'disabled'}>Return All</button>
                    </div>
                </div>
                <div class="craft-grid-8x6">
                    ${cellsHtml.join('')}
                </div>
                <div class="craft-produce-bar">
                    <span class="craft-match-label ${match ? 'is-ready' : ''}">${matchLabel}</span>
                    <button type="button" id="btn-craft-produce" class="craft-produce-btn" ${match ? '' : 'disabled'}>
                        ${produceBtnLabel}
                    </button>
                </div>
            </section>

            <section class="craft-blueprints-panel" aria-label="All Blueprints Browser">
                <div class="craft-panel-head">
                    <h3 class="towers-section-title" data-bp-count>BLUEPRINTS (${filteredBlueprints.length} / ${allBlueprints.length})</h3>
                    <span class="bp-detail-meta">Same-tier items · T1–T12</span>
                </div>
                <div class="bp-search-controls">
                    <input type="search" id="bp-search-input" class="bp-search-input" value="${escapeHtml(bpSearchQuery)}" placeholder="Search machines, shapes, ores, T1–T12..." aria-label="Search all blueprints">
                    <select id="bp-type-filter" class="workbench-select" aria-label="Filter blueprint type">
                        <option value="all" ${bpTypeFilter === 'all' ? 'selected' : ''}>All Types</option>
                        <option value="machine" ${bpTypeFilter === 'machine' ? 'selected' : ''}>Machines</option>
                        <option value="component" ${bpTypeFilter === 'component' ? 'selected' : ''}>Components</option>
                    </select>
                    <select id="bp-tier-filter" class="workbench-select" aria-label="Filter blueprint tier">
                        <option value="all" ${bpTierFilter === 'all' ? 'selected' : ''}>All Tiers</option>
                        <option value="next" ${bpTierFilter === 'next' ? 'selected' : ''}>Next Upgrades</option>
                        ${tierOptionsHtml}
                    </select>
                </div>
                <div class="bp-results-list" data-bp-results>
                    ${buildBlueprintResultsHtml(f, filteredBlueprints)}
                </div>
                <div class="bp-detail-card" data-bp-detail>
                    ${selBp ? buildBlueprintDetailHtml(f, selBp) : ''}
                </div>
            </section>
        </div>
        ${renderInventoryDockHtml(f)}
    `;

    const newUpperScroll = els.factoryBody.querySelector('.craft-upper-split');
    if (newUpperScroll) newUpperScroll.scrollTop = prevUpperScroll;
    const newBpScroll = els.factoryBody.querySelector('.bp-results-list');
    if (newBpScroll) newBpScroll.scrollTop = prevBpScroll;
    const newWbScroll = els.factoryBody.querySelector('.workbench-slots-grid');
    if (newWbScroll) newWbScroll.scrollTop = prevWbScroll;

    bindInventoryDockControls();

    const bindPasteGhostButton = () => {
        const pasteBtn = els.factoryBody.querySelector('#btn-bp-paste-ghost');
        if (!pasteBtn) return;
        pasteBtn.addEventListener('click', () => {
            const pasted = pasteBlueprintGhost(meta.factory, activeCraftBlueprintKey);
            if (pasted) {
                const label = pasted.kind === 'machine'
                    ? `${pasted.machine.name} T${pasted.tier}`
                    : `${pasted.ore.name} ${pasted.shape.name} T${pasted.tier}`;
                showWorkbenchFeedback(`Pasted ${label} ghost. Click ghost cells to pull from Inventory.`);
                saveMeta();
                renderFactory();
            }
        });
    };

    const bindBlueprintSelectButtons = () => {
        for (const bpBtn of els.factoryBody.querySelectorAll('[data-bp-select]')) {
            bpBtn.addEventListener('click', () => {
                activeCraftBlueprintKey = bpBtn.dataset.bpSelect;
                for (const b of els.factoryBody.querySelectorAll('[data-bp-select]')) {
                    b.classList.toggle('active', b.dataset.bpSelect === activeCraftBlueprintKey);
                }
                const detailEl = els.factoryBody.querySelector('[data-bp-detail]');
                const chosen = getBlueprintByKey(activeCraftBlueprintKey);
                if (detailEl && chosen) {
                    detailEl.innerHTML = buildBlueprintDetailHtml(meta.factory, chosen);
                    bindPasteGhostButton();
                }
            });
        }
    };

    const refreshBlueprintListInPlace = () => {
        const listEl = els.factoryBody.querySelector('[data-bp-results]');
        const countEl = els.factoryBody.querySelector('[data-bp-count]');
        const nextFiltered = getFilteredBlueprints(meta.factory);
        if (countEl) countEl.textContent = `BLUEPRINTS (${nextFiltered.length} / ${allBlueprints.length})`;
        if (listEl) {
            listEl.innerHTML = buildBlueprintResultsHtml(meta.factory, nextFiltered);
            bindBlueprintSelectButtons();
        }
    };

    const searchInput = els.factoryBody.querySelector('#bp-search-input');
    if (searchInput) {
        searchInput.addEventListener('input', () => {
            bpSearchQuery = searchInput.value;
            refreshBlueprintListInPlace();
        });
    }
    const typeFilterEl = els.factoryBody.querySelector('#bp-type-filter');
    if (typeFilterEl) {
        typeFilterEl.addEventListener('change', () => {
            bpTypeFilter = typeFilterEl.value || 'all';
            refreshBlueprintListInPlace();
        });
    }
    const tierFilterEl = els.factoryBody.querySelector('#bp-tier-filter');
    if (tierFilterEl) {
        tierFilterEl.addEventListener('change', () => {
            bpTierFilter = tierFilterEl.value || 'all';
            refreshBlueprintListInPlace();
        });
    }

    bindBlueprintSelectButtons();
    bindPasteGhostButton();

    const clearGhostBtn = els.factoryBody.querySelector('#btn-craft-clear-ghost');
    if (clearGhostBtn) {
        clearGhostBtn.addEventListener('click', () => {
            clearCraftGhost(meta.factory);
            clearWorkbenchFeedback();
            saveMeta();
            renderFactory();
        });
    }

    const clearGridBtn = els.factoryBody.querySelector('#btn-craft-clear-grid');
    if (clearGridBtn) {
        clearGridBtn.addEventListener('click', () => {
            if (clearCraftingGridToInventory(meta.factory)) {
                showWorkbenchFeedback('Returned Workbench items to Inventory.');
                saveMeta();
                renderFactory();
            }
        });
    }

    const produceBtn = els.factoryBody.querySelector('#btn-craft-produce');
    if (produceBtn) {
        produceBtn.addEventListener('click', () => {
            const res = produceFromCraftingWorkbench(meta.factory, activeCraftBlueprintKey);
            if (!res.ok) {
                showWorkbenchFeedback(res.reason || 'Components do not match a same-tier blueprint', true);
                return;
            }
            activeCraftBlueprintKey = res.key;
            const producedEntry = res.kind === 'machine'
                ? { kind: 'machine', machineId: res.machineId, tier: res.targetTier }
                : { systemId: res.ore ? res.ore.family : 'red', stageId: res.shapeId, tier: res.targetTier };
            if (!inventoryMatchesFilter(producedEntry)) {
                inventoryFilter = 'all';
            }
            const locText = res.inOverflow ? 'Queued in Inventory (slots full)' : 'Inventory';
            if (res.kind === 'machine') {
                showWorkbenchFeedback(`Produced ${res.machine.name} Tier ${res.targetTier} machine → ${locText}. Drag it onto ${res.machine.name} to install.`);
            } else {
                showWorkbenchFeedback(`Produced ${res.ore ? res.ore.name : ''} ${res.shape.name} Tier ${res.targetTier} → ${locText}.`);
            }
            saveMeta();
            renderFactory();
        });
    }

    for (const cellEl of els.factoryBody.querySelectorAll('[data-craft-cell]')) {
        const cIdx = Number(cellEl.dataset.craftCell);

        cellEl.addEventListener('pointerenter', () => showCraftCellTooltip(cIdx, cellEl));
        cellEl.addEventListener('pointerleave', () => {
            if (workbenchState.hoveredCraftCell === cIdx) hideWorkbenchTooltip();
        });

        cellEl.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            const placed = meta.factory?.craftGrid?.[cIdx];
            if (placed && placed.qty > 0) {
                handleReturnCraftCellToInventory(cIdx, Infinity);
            }
        });

        cellEl.addEventListener('pointerdown', (e) => {
            if (e.button !== 0 && e.pointerType === 'mouse') return;
            const placed = meta.factory?.craftGrid?.[cIdx];
            if (placed && placed.qty > 0) {
                workbenchState.drag = {
                    sourceType: 'craft',
                    slotIndex: null,
                    craftIndex: cIdx,
                    systemId: placed.systemId,
                    stageId: placed.stageId,
                    tier: isMachineItem(placed)
                        ? (Number.isFinite(placed.tier) ? placed.tier : 1)
                        : normalizeMaterialTier(placed),
                    machineId: isMachineItem(placed) ? placed.machineId : null,
                    stackQty: placed.qty,
                    heldQty: placed.qty,
                    bubbleId: 'all',
                    pointerId: e.pointerId,
                    startX: e.clientX,
                    startY: e.clientY,
                    active: false,
                    ghostEl: null,
                    bubblesEl: null,
                    hoverMachineId: null,
                    hoverSlotIdx: null,
                    hoverCraftIdx: null,
                    hoverInventoryDock: false
                };
            }
        });

        cellEl.addEventListener('click', () => {
            const placed = meta.factory?.craftGrid?.[cIdx];
            if (placed && placed.qty > 0) return;

            const selIdx = workbenchState.selectedSlot;
            if (Number.isInteger(selIdx)) {
                const slot = meta.factory?.workbenchSlots?.[selIdx];
                if (slot && slot.qty > 0) {
                    const ghost = meta.factory?.craftGhost?.[cIdx];
                    const matchesGhost = ghost && (isMachineItem(slot)
                        ? (isMachineItem(ghost) && ghost.machineId === slot.machineId && (slot.tier || 1) === (ghost.tier || 1))
                        : (!isMachineItem(ghost) && ghost.systemId === slot.systemId && ghost.stageId === slot.stageId && normalizeMaterialTier(slot) === normalizeMaterialTier(ghost)));
                    const qtyToPlace = matchesGhost
                        ? Math.min(slot.qty, ghost.qty)
                        : 1;
                    handleDropInventoryToCraftCell(selIdx, cIdx, qtyToPlace);
                    return;
                }
            }

            const selOv = workbenchState.selectedOverflow;
            if (Number.isInteger(selOv)) {
                const entry = meta.factory?.workbenchOverflow?.[selOv];
                if (entry && entry.qty > 0) {
                    const ghost = meta.factory?.craftGhost?.[cIdx];
                    const matchesGhost = ghost && (isMachineItem(entry)
                        ? (isMachineItem(ghost) && ghost.machineId === entry.machineId && (entry.tier || 1) === (ghost.tier || 1))
                        : (!isMachineItem(ghost) && ghost.systemId === entry.systemId && ghost.stageId === entry.stageId && normalizeMaterialTier(entry) === normalizeMaterialTier(ghost)));
                    const qtyToPlace = matchesGhost
                        ? Math.min(entry.qty, ghost.qty)
                        : 1;
                    handleDropOverflowToCraftCell(selOv, cIdx, qtyToPlace);
                    return;
                }
            }

            if (meta.factory?.craftGhost?.[cIdx]) {
                const res = pullGhostCellFromInventory(meta.factory, cIdx);
                if (!res.ok) {
                    showWorkbenchFeedback(res.reason || 'Missing component in Inventory', true);
                } else {
                    clearWorkbenchFeedback();
                    saveMeta();
                    renderFactory();
                }
            }
        });
    }

    applyWorkbenchSelectionHighlights();
}

function renderFactoryComponentsTab() {
    els.factoryBody.classList.remove('is-workbench-layout');
    const f = meta.factory;
    const cards = [];

    for (const sys of STAR_SYSTEMS) {
        const unlocked = Boolean(f.systems[sys.id]?.unlocked);
        for (const sh of COMPONENT_SHAPES) {
            const def = getComponentDef(sh.id, sys.id);
            const have = f.components[def.key] || 0;
            const textColor = sys.id === 'black' ? '#d8b4fe' : sys.color;
            const machine = FACTORY_MACHINES.find(m => m.outputShape === sh.id);
            const bpRoleText = sh.id === 'triangle'
                ? 'Core frame part for mid & high-tier Machine Blueprints'
                : (sh.id === 'square'
                    ? 'Structural hull module for advanced Machine Blueprints'
                    : 'Apex lattice core for Hexagon Welder & high-tier machines');

            cards.push(`
                <div class="comp-card" style="border-color:${hexToRgba(sys.color, unlocked ? 0.36 : 0.16)};">
                    <div class="comp-head">
                        <div class="comp-title-row">
                            <span class="comp-glyph" style="color:${textColor};border-color:${sys.color};background:${hexToRgba(sys.color, 0.12)};">${sh.symbol}</span>
                            <div>
                                <div class="sys-stock-name">${def.name}</div>
                                <div class="shop-lvl" data-live-comp="${def.key}">Owned: ${formatNumber(have)}</div>
                            </div>
                        </div>
                    </div>
                    <div class="shop-stat">${bpRoleText}</div>
                    <div class="shop-desc">${sh.recipeText} · ${sys.metalName}</div>
                    <div class="shop-desc">${unlocked ? `Stored in Inventory · Craft via ${machine ? machine.name : 'Shapes & Welding'}` : `Unlock ${sys.name} ore in Star Mine`}</div>
                </div>
            `);
        }
    }

    els.factoryBody.innerHTML = `
        <section class="factory-section">
            <div class="towers-section-header">
                <h3 class="towers-section-title">18 CRAFTED COMPONENTS (6 METALS × 3 SHAPES)</h3>
                <span class="shop-lvl">Stored in Inventory · Used in 8×6 Machine Blueprints</span>
            </div>
            <div class="comp-grid">${cards.join('')}</div>
        </section>
    `;
}

function renderFactory() {
    refreshCores();
    if (meta.factory?.workbenchOverflow?.length && meta.factory?.workbenchSlots?.includes(null)) {
        flushWorkbenchOverflow(meta.factory);
    }
    for (const tabBtn of els.factoryTabs) {
        const isActive = tabBtn.dataset.factoryTab === activeFactoryTab;
        tabBtn.classList.toggle('active', isActive);
        tabBtn.setAttribute('aria-selected', String(isActive));
    }
    if (!els.factoryBody) return;

    if (activeFactoryTab === 'workbench') {
        hideWorkbenchTooltip();
        cleanupWorkbenchDrag();
        renderFactoryWorkbenchTab();
    } else if (activeFactoryTab === 'components') {
        hideWorkbenchTooltip();
        cleanupWorkbenchDrag();
        renderFactoryComponentsTab();
    } else {
        renderFactoryMachinesTab();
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
    closeMachineInfo();
    hideWorkbenchTooltip();
    cleanupWorkbenchDrag();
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
                `<span class="guide-stat-chip">◈ ${formatNumber(def.cores)}</span>`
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
                ? (eq ? `Equipped (${TOWER_SLOTS[eq.towerIndex].name})` : `Unlocked · LVL ${formatNumber(lvl)}`)
                : `Locked · Unlock ◈ ${formatNumber(skill.unlockCost)}`;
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
                        <span class="guide-stat-chip">Unlimited LVL · Diminishing Returns</span>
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
            name: 'Unlimited Meta Upgrades',
            desc: 'Spend cores between runs on unlimited upgrades for Plasma Output, Pulse Capacitor, Energy Barrier, Auto-Repair, Velocity, Scavenger, Pierce, and Multishot with diminishing returns.'
        },
        {
            icon: '♜', color: '#a06bff', tag: 'WALL DEFENSE',
            name: 'Skill Towers & Dual Sockets',
            desc: 'Unlock up to three bastions along the wall. Each tower starts with one skill socket and can unlock a second socket. Each skill equips to one tower at a time.'
        },
        {
            icon: '⚙', color: '#7dff5a', tag: 'SANDBOX',
            name: 'Testing Mode Profile',
            desc: 'Toggle Test Mode on the menu or in Settings to switch to an isolated sandbox profile starting with 1,000,000,000 cores without overwriting your normal save.'
        },
        {
            icon: '◔', color: '#ff2d95', tag: 'ANALYTICS',
            name: 'Round Stats & Damage Breakdown',
            desc: 'Every completed or ended run summarizes survival time, waves, kills/min, cores/min, DPS, peak hit, and a pie chart comparing plasma vs. each tower skill.'
        },
        {
            icon: '⬡', color: '#ff9f43', tag: 'PRODUCTION',
            name: '50-Planet Galaxy Mine & Manual 12-Machine Forge',
            desc: 'Unlock up to 50 planets sequentially outward from your Mothership to reveal resource veins and ferry uncapped ore back to your Inventory. Drag items from your Inventory into any of the 12 machines to process by hand, cancel active jobs anytime to recover items, or arrange ores and shaped components on the 8×6 Workbench to craft higher-tier machines using Blueprints.'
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
        const modeLabel = testingMode ? 'Testing Mode (1,000,000,000 ◈)' : 'Normal Mode (0 ◈)';
        els.settingsResetStatus.textContent = resetConfirmArmed
            ? `Are you sure? This will reset ${modeLabel} progress and empty your inventory.`
            : `Active profile: ${modeLabel}. Clears upgrades, towers, skills, inventory and resources for this mode.`;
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

    els.wallText.textContent = `${formatNumber(Math.ceil(wall.health))} / ${formatNumber(wall.max)}`;
    els.waveText.textContent = formatNumber(wave);

    const pending = Math.max(0, spawnQueue.length - spawnIndex);
    const remaining = enemies.length + pending;
    els.enemiesText.textContent = `${remaining} ${remaining === 1 ? 'enemy' : 'enemies'} left`;

    els.killsText.textContent = formatNumber(kills);
    if (els.coresText) els.coresText.textContent = `◈ ${formatNumber(meta.cores)}`;
}

function showOverlay(el) {
    el.classList.remove('hidden');
}

function hideOverlays() {
    els.menu.classList.add('hidden');
    els.shop.classList.add('hidden');
    els.towersOverlay.classList.add('hidden');
    if (els.factoryOverlay) els.factoryOverlay.classList.add('hidden');
    if (els.mineOverlay) els.mineOverlay.classList.add('hidden');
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
        const sim = stepFactorySimulation(meta.factory, dt);
        factorySaveClock += dt;
        if (sim.changed && factorySaveClock >= 1.5) {
            factorySaveClock = 0;
            saveMeta();
        }
        if (state === STATE.FACTORY || state === STATE.MINE) {
            factoryUiClock += dt;
            const hasInvDock = state === STATE.FACTORY && (activeFactoryTab === 'machines' || activeFactoryTab === 'workbench');
            const dockSig = hasInvDock
                ? (els.factoryBody?.querySelector('.workbench-dock')?.dataset.wbSig || '')
                : '';
            const liveSig = hasInvDock
                ? workbenchSlotsSignature(meta.factory)
                : '';
            const inventoryLayoutChanged = hasInvDock
                && !workbenchState.drag
                && sim.changed
                && dockSig !== liveSig;
            if (inventoryLayoutChanged) {
                factoryUiClock = 0;
                refreshInventoryDock();
                updateFactoryLiveUI();
            } else if (factoryUiClock >= 0.1) {
                factoryUiClock = 0;
                if (state === STATE.FACTORY) updateFactoryLiveUI();
                if (state === STATE.MINE) updateMineLiveUI();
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
    if (state === STATE.MINE) {
        drawGalaxyMap();
    }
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
if (els.factoryOverlay) {
    els.factoryOverlay.addEventListener('click', (e) => {
        if (state !== STATE.FACTORY) return;
        // Clicks on interactive forge controls should not deselect.
        const interactive = e.target.closest(
            'button, select, input, label, a, [data-machine-card], [data-wb-slot], .craft-cell, .workbench-ghost'
        );
        if (interactive) return;
        if (workbenchState.selectedSlot !== null) {
            workbenchState.selectedSlot = null;
            applyWorkbenchSelectionHighlights();
        }
    });
}
for (const tabBtn of els.factoryTabs) {
    tabBtn.addEventListener('click', () => {
        activeFactoryTab = tabBtn.dataset.factoryTab || 'machines';
        renderFactory();
    });
}
if (els.btnMine) els.btnMine.addEventListener('click', openMine);
if (els.btnMineBack) els.btnMineBack.addEventListener('click', closeMine);
if (els.mineFilterFamily) els.mineFilterFamily.addEventListener('change', () => {
    if (activeMineTab === 'ores') renderMineSidebar();
});
if (els.mineSortBy) els.mineSortBy.addEventListener('change', () => {
    if (activeMineTab === 'ores') renderMineSidebar();
});
for (const tabBtn of els.mineTabs) {
    tabBtn.addEventListener('click', () => {
        activeMineTab = tabBtn.dataset.mineTab || 'planet';
        renderMineSidebar();
    });
}
if (els.btnGalaxyCenter) els.btnGalaxyCenter.addEventListener('click', () => centerGalaxyOn(0, 0, 1.15));
if (els.btnGalaxyFit) els.btnGalaxyFit.addEventListener('click', fitAllGalaxy);
if (els.btnGalaxyNext) els.btnGalaxyNext.addEventListener('click', focusNextLockedPlanet);
if (els.btnGalaxyZoomIn) els.btnGalaxyZoomIn.addEventListener('click', () => centerGalaxyOn(galaxyCam.x, galaxyCam.y, galaxyCam.zoom * 1.25));
if (els.btnGalaxyZoomOut) els.btnGalaxyZoomOut.addEventListener('click', () => centerGalaxyOn(galaxyCam.x, galaxyCam.y, galaxyCam.zoom * 0.8));

if (els.galaxyCanvas) {
    els.galaxyCanvas.addEventListener('pointerdown', (e) => {
        galaxyDrag.active = true;
        galaxyDrag.moved = false;
        galaxyDrag.startX = e.clientX;
        galaxyDrag.startY = e.clientY;
        galaxyDrag.camX = galaxyCam.x;
        galaxyDrag.camY = galaxyCam.y;
        els.galaxyCanvas.classList.add('is-dragging');
        if (els.galaxyCanvas.setPointerCapture) {
            try { els.galaxyCanvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
        }
    });
    els.galaxyCanvas.addEventListener('pointermove', (e) => {
        if (!galaxyDrag.active) return;
        const dx = e.clientX - galaxyDrag.startX;
        const dy = e.clientY - galaxyDrag.startY;
        if (Math.hypot(dx, dy) > 5) galaxyDrag.moved = true;
        if (galaxyDrag.moved) {
            galaxyCam.x = clamp(galaxyDrag.camX - dx / galaxyCam.zoom, -860, 860);
            galaxyCam.y = clamp(galaxyDrag.camY - dy / galaxyCam.zoom, -860, 860);
        }
    });
    const finishGalaxyPointer = (e, allowSelect) => {
        if (!galaxyDrag.active) return;
        const wasMoved = galaxyDrag.moved;
        galaxyDrag.active = false;
        els.galaxyCanvas.classList.remove('is-dragging');
        if (allowSelect && !wasMoved) {
            const rect = els.galaxyCanvas.getBoundingClientRect();
            const sx = e.clientX - rect.left;
            const sy = e.clientY - rect.top;
            const wx = (sx - rect.width / 2) / galaxyCam.zoom + galaxyCam.x;
            const wy = (sy - rect.height / 2) / galaxyCam.zoom + galaxyCam.y;

            // Clicking the Mothership opens the Resources tab
            if (Math.hypot(wx, wy) <= 26 / Math.min(1, galaxyCam.zoom)) {
                activeMineTab = 'ores';
                renderMineSidebar();
                return;
            }

            let hit = null;
            let bestDist = Infinity;
            for (const pDef of GALAXY_PLANETS) {
                const hitR = Math.max(22 / galaxyCam.zoom, pDef.visualRadius + 10);
                const d = Math.hypot(wx - pDef.x, wy - pDef.y);
                if (d <= hitR && d < bestDist) {
                    bestDist = d;
                    hit = pDef;
                }
            }
            if (hit) {
                selectedPlanetId = hit.id;
                activeMineTab = 'planet';
                renderMineSidebar();
            }
        }
    };
    els.galaxyCanvas.addEventListener('pointerup', (e) => finishGalaxyPointer(e, true));
    els.galaxyCanvas.addEventListener('pointercancel', (e) => finishGalaxyPointer(e, false));
    els.galaxyCanvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.14 : 0.88;
        centerGalaxyOn(galaxyCam.x, galaxyCam.y, galaxyCam.zoom * factor);
    }, { passive: false });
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
if (els.btnMenuReset) {
    els.btnMenuReset.addEventListener('click', () => {
        if (!menuResetArmed) {
            menuResetArmed = true;
            els.btnMenuReset.classList.remove('is-done');
            els.btnMenuReset.classList.add('is-armed');
            els.btnMenuReset.textContent = 'CONFIRM?';
            if (menuResetTimer) clearTimeout(menuResetTimer);
            menuResetTimer = setTimeout(() => {
                clearMenuResetState();
            }, 4000);
            return;
        }
        resetCurrentProfile();
        clearMenuResetState();
        els.btnMenuReset.classList.add('is-done');
        els.btnMenuReset.textContent = 'RESET!';
        menuResetTimer = setTimeout(() => {
            clearMenuResetState();
        }, 1600);
    });
}
if (els.btnResetProfile) {
    els.btnResetProfile.addEventListener('click', () => {
        if (!resetConfirmArmed) {
            resetConfirmArmed = true;
            renderSettingsView();
            return;
        }
        resetCurrentProfile();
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
if (els.btnMachineInfoClose) els.btnMachineInfoClose.addEventListener('click', closeMachineInfo);
if (els.btnMachineInfoOk) els.btnMachineInfoOk.addEventListener('click', closeMachineInfo);
if (els.machineInfoOverlay) {
    els.machineInfoOverlay.addEventListener('click', (e) => {
        if (e.target === els.machineInfoOverlay) closeMachineInfo();
    });
}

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
        if (els.machineInfoOverlay && !els.machineInfoOverlay.classList.contains('hidden')) {
            if (key === 'escape') {
                e.preventDefault();
                closeMachineInfo();
            }
            return;
        }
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
        } else if (state === STATE.MINE) {
            e.preventDefault();
            closeMine();
        } else if (state === STATE.SETTINGS) {
            e.preventDefault();
            closeSettings();
        }
    }
});

// ---------- Version tag ----------
async function updateVersionTag() {
    const version = 'v2.3.0';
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
        openMine() { openMine(); },
        closeMine() { closeMine(); },
        openSettings(page, tab) { openSettings(page, tab); },
        closeSettings() { closeSettings(); },
        setTestingMode(enabled) { setTestingMode(enabled); },
        addCores(n) { meta.cores += Math.max(0, Math.floor(n)); saveMeta(); refreshCores(); if (state === STATE.SHOP) renderShop(); if (state === STATE.TOWERS) renderTowers(); if (state === STATE.FACTORY) renderFactory(); if (state === STATE.MINE) renderMine(); },
        resetMeta() { resetCurrentProfile(); }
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
