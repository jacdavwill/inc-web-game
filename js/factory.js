// ==========================================================================
// 50-PLANET GALAXY MINE & 12-MACHINE PLASMA FACTORY
// 12 Ore Tiers, 50 Spiral Planets with Mothership Shuttles,
// 12-Machine Pipeline, 18 Components, Blueprints & Wall Magazine Simulation
// ==========================================================================

export const FACTORY_CONFIG = {
    diminishingExponent: 0.72,
    homeStarTier: 1,
    baseMagazineCap: 40,
    baseWorkbenchSlots: 20,
    craftCols: 8,
    craftRows: 6,
    craftCells: 48,
    roundsPerAssembly: 6,
    planetBufferMin: 40,
    planetBufferCargoMult: 8
};

// Six outer star color families used by the 12-Machine Factory, Components & Blueprints.
export const STAR_SYSTEMS = [
    {
        id: 'red',
        name: 'Red Dwarf',
        colorName: 'Red',
        metalName: 'Crimson Iron',
        color: '#ff4252',
        glow: 'rgba(255, 66, 82, 0.55)',
        boostedStat: 'damage',
        bonus: 1,
        costMult: 1.0,
        unlockCost: 0,
        signature: 'burn',
        signatureName: 'Burn',
        signatureDesc: 'Ignites targets for burn damage over time.'
    },
    {
        id: 'blue',
        name: 'Blue Giant',
        colorName: 'Blue',
        metalName: 'Cobalt Steel',
        color: '#3898ff',
        glow: 'rgba(56, 152, 255, 0.55)',
        boostedStat: 'damage',
        bonus: 3,
        costMult: 1.5,
        unlockCost: 40,
        signature: 'power',
        signatureName: 'Raw Power',
        signatureDesc: 'Amplifies direct hit impact damage.'
    },
    {
        id: 'yellow',
        name: 'Pulsar',
        colorName: 'Yellow',
        metalName: 'Solar Brass',
        color: '#ffe14d',
        glow: 'rgba(255, 225, 77, 0.55)',
        boostedStat: 'rate',
        bonus: 2,
        costMult: 1.5,
        unlockCost: 65,
        signature: 'chain',
        signatureName: 'Chain Arc',
        signatureDesc: 'Chance on hit to arc lightning to nearby foes.'
    },
    {
        id: 'white',
        name: 'Neutron Star',
        colorName: 'White',
        metalName: 'Neutron Silver',
        color: '#eaf9ff',
        glow: 'rgba(234, 249, 255, 0.55)',
        boostedStat: 'pierce',
        bonus: 2,
        costMult: 2.0,
        unlockCost: 110,
        signature: 'armorBreak',
        signatureName: 'Armor Break',
        signatureDesc: 'Shreds enemy shields and makes targets take extra damage.'
    },
    {
        id: 'purple',
        name: 'Nebula',
        colorName: 'Purple',
        metalName: 'Aether Titanium',
        color: '#b86bff',
        glow: 'rgba(184, 107, 255, 0.55)',
        boostedStat: 'area',
        bonus: 2,
        costMult: 2.0,
        unlockCost: 160,
        signature: 'spread',
        signatureName: 'Spread',
        signatureDesc: 'Splits on hit into secondary plasma fragments.'
    },
    {
        id: 'black',
        name: 'Black Hole',
        colorName: 'Black',
        metalName: 'Void Obsidian',
        color: '#a855f7',
        fillHex: '#120e1e',
        glow: 'rgba(168, 85, 247, 0.65)',
        boostedStat: 'control',
        bonus: 2,
        costMult: 3.0,
        unlockCost: 250,
        signature: 'gravity',
        signatureName: 'Slow & Pull',
        signatureDesc: 'Creates a gravity pulse that slows and pulls enemies inward.'
    }
];

// 12 Tiers of Ore mined across the 50 planets and ferried to the Mothership.
// Each pair of ore tiers refines into one of the 6 Factory metal color families.
export const ORE_TIERS = [
    { tier: 1,  id: 'copper',      name: 'Crimson Copper',    family: 'red',    color: '#ff5252', refineRatio: 1.0 },
    { tier: 2,  id: 'iron',        name: 'Ferrite Iron',      family: 'red',    color: '#ff7a59', refineRatio: 1.25 },
    { tier: 3,  id: 'cobalt',      name: 'Cobalt Zinc',       family: 'blue',   color: '#3898ff', refineRatio: 1.5 },
    { tier: 4,  id: 'silicon',     name: 'Cryo Silicon',      family: 'blue',   color: '#5ce1e6', refineRatio: 1.8 },
    { tier: 5,  id: 'gold',        name: 'Solar Gold',        family: 'yellow', color: '#ffe14d', refineRatio: 2.1 },
    { tier: 6,  id: 'aluminum',    name: 'Helios Aluminum',   family: 'yellow', color: '#ffb830', refineRatio: 2.5 },
    { tier: 7,  id: 'silver',      name: 'Neutron Silver',    family: 'white',  color: '#eaf9ff', refineRatio: 3.0 },
    { tier: 8,  id: 'diamond',     name: 'Crystal Diamond',   family: 'white',  color: '#9be7ff', refineRatio: 3.6 },
    { tier: 9,  id: 'platinum',    name: 'Aether Platinum',   family: 'purple', color: '#c084fc', refineRatio: 4.3 },
    { tier: 10, id: 'titanium',    name: 'Nebula Titanium',   family: 'purple', color: '#9333ea', refineRatio: 5.2 },
    { tier: 11, id: 'iridium',     name: 'Void Iridium',      family: 'black',  color: '#a855f7', refineRatio: 6.4 },
    { tier: 12, id: 'singularity', name: 'Singularity Ore',   family: 'black',  color: '#e879f9', refineRatio: 8.0 }
];

const PLANET_NAMES = [
    'Emberis', 'Cinderfall', 'Pyra Prime', 'Ferron', 'Siltar',
    'Cobaltia', 'Vespera', 'Glacius', 'Cryo-9', 'Azurite',
    'Heliora', 'Solarix', 'Aurelia', 'Pyrite Belt', 'Corona IV',
    'Alumina', 'Borealis', 'Argentum', 'Nivalis', 'Frostveil',
    'Crystallis', 'Prismatis', 'Lumen Reach', 'Vega Minor', 'Astralis',
    'Aetheris', 'Amethysta', 'Nebulon', 'Titania', 'Orchid Rift',
    'Onyx Halo', 'Umbra VII', 'Duskreach', 'Kestrel IX', 'Erebus',
    'Obsidia', 'Nox Drift', 'Vortex IV', 'Marrow Star', 'Hyperion',
    'Iridis', 'Abyssal Gate', 'Zephyria', 'Halcyon', 'Chronos',
    'Singulon', 'Eventide', 'Apex Terminus', 'Omega Drift', 'Heart of Void'
];

// Hand-tuned + smoothly stepped 1-3 ore profiles across all 50 planets.
// Closer planets yield lower-tier ores with only small traces of the next tier.
const PLANET_ORE_PROFILES = [
    [[1, 100]],                             // 1
    [[1, 85], [2, 15]],                     // 2
    [[1, 60], [2, 40]],                     // 3
    [[1, 35], [2, 55], [3, 10]],            // 4
    [[2, 75], [3, 25]],                     // 5
    [[2, 45], [3, 45], [4, 10]],            // 6
    [[3, 75], [4, 25]],                     // 7
    [[2, 20], [3, 55], [4, 25]],            // 8
    [[3, 40], [4, 60]],                     // 9
    [[3, 25], [4, 60], [5, 15]],            // 10
    [[4, 70], [5, 30]],                     // 11
    [[4, 40], [5, 50], [6, 10]],            // 12
    [[5, 75], [6, 25]],                     // 13
    [[4, 20], [5, 50], [6, 30]],            // 14
    [[5, 35], [6, 65]],                     // 15
    [[5, 20], [6, 65], [7, 15]],            // 16
    [[6, 70], [7, 30]],                     // 17
    [[6, 45], [7, 45], [8, 10]],            // 18
    [[6, 25], [7, 55], [8, 20]],            // 19
    [[7, 70], [8, 30]],                     // 20
    [[7, 45], [8, 55]],                     // 21
    [[7, 25], [8, 60], [9, 15]],            // 22
    [[8, 75], [9, 25]],                     // 23
    [[7, 20], [8, 50], [9, 30]],            // 24
    [[8, 40], [9, 60]],                     // 25
    [[8, 25], [9, 60], [10, 15]],           // 26
    [[9, 75], [10, 25]],                    // 27
    [[8, 15], [9, 55], [10, 30]],           // 28
    [[9, 45], [10, 55]],                    // 29
    [[9, 30], [10, 55], [11, 15]],          // 30
    [[10, 75], [11, 25]],                   // 31
    [[9, 20], [10, 50], [11, 30]],          // 32
    [[10, 45], [11, 55]],                   // 33
    [[10, 30], [11, 58], [12, 12]],         // 34
    [[10, 20], [11, 60], [12, 20]],         // 35
    [[11, 75], [12, 25]],                   // 36
    [[10, 15], [11, 55], [12, 30]],         // 37
    [[11, 65], [12, 35]],                   // 38
    [[10, 15], [11, 45], [12, 40]],         // 39
    [[11, 55], [12, 45]],                   // 40
    [[10, 10], [11, 45], [12, 45]],         // 41
    [[11, 50], [12, 50]],                   // 42
    [[11, 42], [12, 58]],                   // 43
    [[10, 10], [11, 35], [12, 55]],         // 44
    [[11, 35], [12, 65]],                   // 45
    [[11, 30], [12, 70]],                   // 46
    [[11, 25], [12, 75]],                   // 47
    [[11, 20], [12, 80]],                   // 48
    [[11, 12], [12, 88]],                   // 49
    [[12, 100]]                             // 50
];

export const GALAXY_PLANETS = PLANET_ORE_PROFILES.map((profile, idx) => {
    const number = idx + 1;
    const angle = idx * 2.3999632 + 0.35; // Golden-angle spiral outward from Mothership
    const mapRadius = Math.round(88 + Math.pow(idx, 0.91) * 18.2);
    const x = Math.round(Math.cos(angle) * mapRadius);
    const y = Math.round(Math.sin(angle) * mapRadius);
    const distanceAU = Number((1.0 + idx * 0.65).toFixed(1));

    const ores = profile.map(([tier, weight]) => {
        const ore = ORE_TIERS[tier - 1];
        return {
            id: ore.id,
            tier: ore.tier,
            name: ore.name,
            family: ore.family,
            color: ore.color,
            weight
        };
    });

    const unlockCost = number === 1
        ? 0
        : Math.round(75 * Math.pow(1.32, number - 2) + 35 * (number - 2));

    const baseMineRate = Number((1.15 + idx * 0.34).toFixed(2));
    const baseShipSpeed = Number((0.64 + idx * 0.11).toFixed(2));
    const baseCargo = Math.round(8 + idx * 2.4);
    const visualRadius = 8 + Math.min(7, Math.floor(idx / 7));

    return {
        id: `p${number}`,
        number,
        name: PLANET_NAMES[idx] || `Sector ${number}`,
        x,
        y,
        mapRadius,
        angle,
        visualRadius,
        distanceAU,
        unlockCost,
        baseMineRate,
        baseShipSpeed,
        baseCargo,
        ores
    };
});

export const MATERIAL_STAGES = [
    { id: 'raw', label: 'Raw Ore' },
    { id: 'crushed', label: 'Crushed' },
    { id: 'ingot', label: 'Ingots' },
    { id: 'alloy', label: 'Alloys' },
    { id: 'sheet', label: 'Sheets' },
    { id: 'plate', label: 'Plates' },
    { id: 'rod', label: 'Rods' },
    { id: 'blank', label: 'Blanks' },
    { id: 'edge', label: 'Edges' },
    { id: 'core', label: 'Cores' },
    { id: 'triangle', label: 'Triangle ▲' },
    { id: 'square', label: 'Square ■' },
    { id: 'hexagon', label: 'Hexagon ⬡' }
];

export const COMPONENT_SHAPES = [
    {
        id: 'triangle',
        name: 'Triangle',
        symbol: '▲',
        stats: { damage: 2, rate: 0, pierce: 1, area: 0, control: 0 },
        baseCost: 2,
        recipeText: '2 Edges + 1 Frame Core'
    },
    {
        id: 'square',
        name: 'Square',
        symbol: '■',
        stats: { damage: 1, rate: 1, pierce: 0, area: 0, control: 1 },
        baseCost: 3,
        recipeText: '2 Dense Plates + 2 Edges'
    },
    {
        id: 'hexagon',
        name: 'Hexagon',
        symbol: '⬡',
        stats: { damage: 0, rate: 1, pierce: 0, area: 2, control: 0 },
        baseCost: 4,
        recipeText: '2 Edges + 1 Core + 1 Alloy'
    }
];

// 12 Perfect-Tower-inspired machines grouped into 4 manufacturing stages.
// Each machine inherits the ore family color of its tier (1-12).
export const FACTORY_MACHINES = [
    // Group 1: Refining
    {
        id: 'crusher',
        name: 'Ore Crusher',
        group: 'Refining',
        stage: 'Machine 1',
        tier: 1,
        recipe: '2 Raw Ore → 2 Crushed Ore',
        simpleDesc: 'Crushes raw ore',
        desc: 'Pulverizes mined stellar ore into uniform crushed metal.',
        baseTime: 0.95,
        baseCost: 48,
        costMult: 1.72,
        inputs: { raw: 2 },
        outputs: { crushed: 2 }
    },
    {
        id: 'smelter',
        name: 'Blast Smelter',
        group: 'Refining',
        stage: 'Machine 2',
        tier: 2,
        recipe: '2 Crushed Ore → 1 Ingot',
        simpleDesc: 'Smelts into ingots',
        desc: 'Smelts crushed metal into refined glowing ingots.',
        baseTime: 1.05,
        baseCost: 60,
        costMult: 1.74,
        inputs: { crushed: 2 },
        outputs: { ingot: 1 }
    },
    {
        id: 'refiner',
        name: 'Alloy Refiner',
        group: 'Refining',
        stage: 'Machine 3',
        tier: 3,
        recipe: '2 Ingots → 1 Pure Alloy',
        simpleDesc: 'Refines pure alloy',
        desc: 'Purifies ingots into high-density plasma alloy.',
        baseTime: 1.25,
        baseCost: 75,
        costMult: 1.76,
        inputs: { ingot: 2 },
        outputs: { alloy: 1 }
    },
    // Group 2: Metal Forming
    {
        id: 'roller',
        name: 'Rolling Mill',
        group: 'Forming',
        stage: 'Machine 4',
        tier: 4,
        recipe: '1 Ingot → 2 Metal Sheets',
        simpleDesc: 'Rolls thin sheets',
        desc: 'Rolls solid ingots through plasma rollers into thin sheets.',
        baseTime: 1.05,
        baseCost: 64,
        costMult: 1.74,
        inputs: { ingot: 1 },
        outputs: { sheet: 2 }
    },
    {
        id: 'presser',
        name: 'Hydraulic Presser',
        group: 'Forming',
        stage: 'Machine 5',
        tier: 5,
        recipe: '2 Metal Sheets → 1 Dense Plate',
        simpleDesc: 'Presses dense plates',
        desc: 'Presses layered metal sheets into reinforced dense plates.',
        baseTime: 1.2,
        baseCost: 78,
        costMult: 1.76,
        inputs: { sheet: 2 },
        outputs: { plate: 1 }
    },
    {
        id: 'extruder',
        name: 'Wire & Rod Mill',
        group: 'Forming',
        stage: 'Machine 6',
        tier: 6,
        recipe: '1 Ingot → 2 Conductive Rods',
        simpleDesc: 'Extrudes metal rods',
        desc: 'Extrudes ingots into conductive framing rods and struts.',
        baseTime: 1.05,
        baseCost: 68,
        costMult: 1.74,
        inputs: { ingot: 1 },
        outputs: { rod: 2 }
    },
    // Group 3: Cutting & Edge Creation
    {
        id: 'cutter',
        name: 'Laser Cutter',
        group: 'Cutting & Edges',
        stage: 'Machine 7',
        tier: 7,
        recipe: '1 Dense Plate → 2 Cut Blanks',
        simpleDesc: 'Cuts metal blanks',
        desc: 'Slices dense plates into precision geometric blanks.',
        baseTime: 1.15,
        baseCost: 85,
        costMult: 1.78,
        inputs: { plate: 1 },
        outputs: { blank: 2 }
    },
    {
        id: 'edger',
        name: 'Edge Shaper',
        group: 'Cutting & Edges',
        stage: 'Machine 8',
        tier: 8,
        recipe: '1 Cut Blank + 1 Rod → 2 Edges',
        simpleDesc: 'Shapes metal edges',
        desc: 'Bevels blanks and bonds rods into energized geometric edges.',
        baseTime: 1.25,
        baseCost: 92,
        costMult: 1.78,
        inputs: { blank: 1, rod: 1 },
        outputs: { edge: 2 }
    },
    {
        id: 'stamper',
        name: 'Core Press',
        group: 'Cutting & Edges',
        stage: 'Machine 9',
        tier: 9,
        recipe: '1 Pure Alloy → 2 Frame Cores',
        simpleDesc: 'Stamps frame cores',
        desc: 'Stamps pure alloy into miniature containment cores.',
        baseTime: 1.2,
        baseCost: 88,
        costMult: 1.78,
        inputs: { alloy: 1 },
        outputs: { core: 2 }
    },
    // Group 4: Shape Assembly & Welding
    {
        id: 'triBuilder',
        name: 'Triangle Forge',
        group: 'Shapes & Welding',
        stage: 'Machine 10',
        tier: 10,
        recipe: '2 Edges + 1 Frame Core → 1 Triangle ▲',
        simpleDesc: 'Forges ▲ Triangles',
        desc: 'Assembles sharp piercing Triangle projectile components.',
        baseTime: 1.35,
        baseCost: 105,
        costMult: 1.80,
        inputs: { edge: 2, core: 1 },
        outputShape: 'triangle'
    },
    {
        id: 'sqBuilder',
        name: 'Square Press',
        group: 'Shapes & Welding',
        stage: 'Machine 11',
        tier: 11,
        recipe: '2 Dense Plates + 2 Edges → 1 Square ■',
        simpleDesc: 'Presses ■ Squares',
        desc: 'Locks dense plates and edges into stabilized Square components.',
        baseTime: 1.5,
        baseCost: 115,
        costMult: 1.80,
        inputs: { plate: 2, edge: 2 },
        outputShape: 'square'
    },
    {
        id: 'hexWelder',
        name: 'Hexagon Welder',
        group: 'Shapes & Welding',
        stage: 'Machine 12',
        tier: 12,
        recipe: '2 Edges + 1 Core + 1 Alloy → 1 Hexagon ⬡',
        simpleDesc: 'Welds ⬡ Hexagons',
        desc: 'Plasma-welds edges, alloy, and core into area Hexagon modules.',
        baseTime: 1.65,
        baseCost: 130,
        costMult: 1.82,
        inputs: { edge: 2, core: 1, alloy: 1 },
        outputShape: 'hexagon'
    }
];

// Role legend for Machine Blueprints

export const TIER_COLORS = [
    { tier: 1,  color: '#ff5252', family: 'red' },
    { tier: 2,  color: '#ff7a59', family: 'red' },
    { tier: 3,  color: '#3898ff', family: 'blue' },
    { tier: 4,  color: '#5ce1e6', family: 'blue' },
    { tier: 5,  color: '#ffe14d', family: 'yellow' },
    { tier: 6,  color: '#ffb830', family: 'yellow' },
    { tier: 7,  color: '#eaf9ff', family: 'white' },
    { tier: 8,  color: '#9be7ff', family: 'white' },
    { tier: 9,  color: '#c084fc', family: 'purple' },
    { tier: 10, color: '#9333ea', family: 'purple' },
    { tier: 11, color: '#a855f7', family: 'black' },
    { tier: 12, color: '#e879f9', family: 'black' }
];

export function getTierColor(tier) {
    const entry = TIER_COLORS.find(e => e.tier === tier);
    return entry ? entry.color : '#7f7f7f';
}

export function getTierFamily(tier) {
    const entry = TIER_COLORS.find(e => e.tier === tier);
    return entry ? entry.family : 'white';
}

// Lowercase codes use primary metal; uppercase T/S/H or accent-marked stages scale up with machine tier.
// Machine sub-component codes place lower-order machines into higher-order Machine Blueprints.
const BLUEPRINT_ROLE_MAP = {
    o: { stageId: 'raw', accent: false },
    u: { stageId: 'crushed', accent: false },
    i: { stageId: 'ingot', accent: false },
    a: { stageId: 'alloy', accent: true },
    s: { stageId: 'sheet', accent: false },
    p: { stageId: 'plate', accent: false },
    r: { stageId: 'rod', accent: false },
    b: { stageId: 'blank', accent: false },
    e: { stageId: 'edge', accent: false },
    c: { stageId: 'core', accent: true },
    T: { stageId: 'triangle', accent: true },
    S: { stageId: 'square', accent: true },
    H: { stageId: 'hexagon', accent: true },
    C: { machineId: 'crusher' },
    M: { machineId: 'smelter' },
    R: { machineId: 'refiner' },
    L: { machineId: 'roller' },
    P: { machineId: 'presser' },
    E: { machineId: 'extruder' },
    K: { machineId: 'cutter' },
    D: { machineId: 'edger' },
    G: { machineId: 'stamper' },
    U: { machineId: 'triBuilder' },
    Q: { machineId: 'sqBuilder' },
    W: { machineId: 'hexWelder' }
};

// Machine Blueprints for all 12 Forge machines, scaling in size (3x2 up to 8x6) and metal tier.
// Advanced machines incorporate lower-order machines as sub-components.
export const MACHINE_BLUEPRINTS = [
    {
        machineId: 'crusher',
        cols: 3,
        rows: 2,
        baseMetalOffset: 0,
        accentOffset: 0,
        pattern: [
            'i.i',
            'ouo'
        ]
    },
    {
        machineId: 'smelter',
        cols: 3,
        rows: 3,
        baseMetalOffset: 0,
        accentOffset: 0,
        pattern: [
            'i.i',
            'uru',
            'sss'
        ]
    },
    {
        machineId: 'refiner',
        cols: 4,
        rows: 3,
        baseMetalOffset: 0,
        accentOffset: 0,
        pattern: [
            '.ii.',
            'raar',
            'p..p'
        ]
    },
    {
        machineId: 'roller',
        cols: 4,
        rows: 3,
        baseMetalOffset: 0,
        accentOffset: 1,
        pattern: [
            'irri',
            'saas',
            'irri'
        ]
    },
    {
        machineId: 'presser',
        cols: 5,
        rows: 3,
        baseMetalOffset: 0,
        accentOffset: 1,
        pattern: [
            'p.a.p',
            'rsLsr',
            'p.a.p'
        ]
    },
    {
        machineId: 'extruder',
        cols: 5,
        rows: 4,
        baseMetalOffset: 1,
        accentOffset: 0,
        pattern: [
            '.i.i.',
            'prMrp',
            'srrrs',
            '.p.p.'
        ]
    },
    {
        machineId: 'cutter',
        cols: 5,
        rows: 4,
        baseMetalOffset: 1,
        accentOffset: 0,
        pattern: [
            '.bTb.',
            'prRrp',
            'bbabb',
            '.p.p.'
        ]
    },
    {
        machineId: 'edger',
        cols: 6,
        rows: 4,
        baseMetalOffset: 1,
        accentOffset: 1,
        pattern: [
            '.e..e.',
            'bKaaEb',
            'r.pp.r',
            '.e..e.'
        ]
    },
    {
        machineId: 'stamper',
        cols: 6,
        rows: 4,
        baseMetalOffset: 1,
        accentOffset: 1,
        pattern: [
            '.pSSp.',
            'aP..Ra',
            'pr..rp',
            '.pSSp.'
        ]
    },
    {
        machineId: 'triBuilder',
        cols: 6,
        rows: 5,
        baseMetalOffset: 2,
        accentOffset: 0,
        pattern: [
            '..TT..',
            '.e..e.',
            'bDccGb',
            'p.TT.p',
            '.e..e.'
        ]
    },
    {
        machineId: 'sqBuilder',
        cols: 7,
        rows: 5,
        baseMetalOffset: 2,
        accentOffset: 1,
        pattern: [
            '.pSSSp.',
            'e.c.c.e',
            'T.P.D.T',
            'e.c.c.e',
            '.pSSSp.'
        ]
    },
    {
        machineId: 'hexWelder',
        cols: 8,
        rows: 6,
        baseMetalOffset: 2,
        accentOffset: 1,
        pattern: [
            '..eHHe..',
            '.T.cc.T.',
            'p.aUQa.p',
            'p.aSSa.p',
            '.T.cc.T.',
            '..eHHe..'
        ]
    }
];

export const FACTORY_TEMPLATES = [];

export function findSystem(id) {
    return STAR_SYSTEMS.find(s => s.id === id) || null;
}

export function findOre(id) {
    return ORE_TIERS.find(o => o.id === id) || null;
}

export function findPlanet(id) {
    return GALAXY_PLANETS.find(p => p.id === id) || null;
}

export function findShape(id) {
    return COMPONENT_SHAPES.find(s => s.id === id) || null;
}

export function findTemplate(id) {
    return FACTORY_TEMPLATES.find(t => t.id === id) || FACTORY_TEMPLATES[0];
}

export function findMachine(id) {
    return FACTORY_MACHINES.find(m => m.id === id) || null;
}

// Machine items are produced on the Workbench and stored in the Inventory.
// They are not part of the material pipeline: they carry a machineId and the
// tier that machine reaches when the item is installed.
export function isMachineItem(slot) {
    return Boolean(slot && slot.kind === 'machine' && findMachine(slot.machineId));
}

function normalizeMachineTier(tier) {
    return Math.max(1, Math.floor(Number.isFinite(tier) ? tier : 1));
}

function cloneSlotEntry(entry, qty) {
    if (isMachineItem(entry)) {
        return { kind: 'machine', machineId: entry.machineId, tier: normalizeMachineTier(entry.tier), qty };
    }
    const copy = { systemId: entry.systemId, stageId: entry.stageId, qty };
    if (entry.stageId === 'raw' && entry.oreId) copy.oreId = entry.oreId;
    if (Number.isFinite(entry.tier)) copy.tier = entry.tier;
    return copy;
}

function sameSlotKind(a, b) {
    if (!a || !b) return false;
    if (isMachineItem(a) || isMachineItem(b)) {
        return isMachineItem(a) && isMachineItem(b)
            && a.machineId === b.machineId
            && normalizeMachineTier(a.tier) === normalizeMachineTier(b.tier);
    }
    return a.systemId === b.systemId
        && a.stageId === b.stageId
        && (a.stageId === 'raw'
            ? (a.oreId || null) === (b.oreId || null)
            : (Number.isFinite(a.tier) ? a.tier : null) === (Number.isFinite(b.tier) ? b.tier : null));
}

export function findMachineBlueprintDef(machineId) {
    return MACHINE_BLUEPRINTS.find(b => b.machineId === machineId) || MACHINE_BLUEPRINTS[0];
}

export function getMachineBlueprint(machineId, currentTier = 1) {
    const bpDef = findMachineBlueprintDef(machineId);
    const machine = findMachine(bpDef.machineId);
    const curTier = Math.max(1, Math.floor(currentTier || 1));
    const targetTier = curTier + 1;
    const rawMetalRank = (targetTier - 2) + (bpDef.baseMetalOffset || 0);
    const maxMetalIdx = STAR_SYSTEMS.length - 1;
    const primaryIdx = Math.min(maxMetalIdx, Math.max(0, rawMetalRank));
    const accentIdx = Math.min(maxMetalIdx, primaryIdx + (bpDef.accentOffset || 0));
    const qtyPerCell = 1 + Math.max(0, rawMetalRank - maxMetalIdx);

    const primarySys = STAR_SYSTEMS[primaryIdx];
    const accentSys = STAR_SYSTEMS[accentIdx];
    const cells = [];
    const grid = [];
    const totalsMap = new Map();

    const reqSubMachineTier = Math.max(2, curTier);
    for (let r = 0; r < bpDef.rows; r++) {
        const rowStr = bpDef.pattern[r] || '';
        const rowArr = [];
        for (let c = 0; c < bpDef.cols; c++) {
            const ch = rowStr[c] || '.';
            const role = BLUEPRINT_ROLE_MAP[ch];
            if (!role) {
                rowArr.push(null);
                continue;
            }
            if (role.machineId) {
                const entry = {
                    r,
                    c,
                    kind: 'machine',
                    machineId: role.machineId,
                    tier: reqSubMachineTier,
                    qty: 1
                };
                rowArr.push(entry);
                cells.push(entry);
                const k = `machine:${role.machineId}:${reqSubMachineTier}`;
                const agg = totalsMap.get(k) || {
                    kind: 'machine',
                    machineId: role.machineId,
                    tier: reqSubMachineTier,
                    qty: 0
                };
                agg.qty += 1;
                totalsMap.set(k, agg);
                continue;
            }
            const sys = role.accent ? accentSys : primarySys;
            const entry = {
                r,
                c,
                systemId: sys.id,
                stageId: role.stageId,
                qty: qtyPerCell
            };
            rowArr.push(entry);
            cells.push(entry);
            const k = `${sys.id}:${role.stageId}`;
            const agg = totalsMap.get(k) || { systemId: sys.id, stageId: role.stageId, qty: 0 };
            agg.qty += qtyPerCell;
            totalsMap.set(k, agg);
        }
        grid.push(rowArr);
    }

    return {
        machineId: bpDef.machineId,
        machine,
        currentTier: curTier,
        targetTier,
        cols: bpDef.cols,
        rows: bpDef.rows,
        primarySystem: primarySys,
        accentSystem: accentSys,
        qtyPerCell,
        cells,
        grid,
        ingredients: Array.from(totalsMap.values())
    };
}

export function blueprintCenteredOffset(bp) {
    const dr = Math.max(0, Math.floor((FACTORY_CONFIG.craftRows - bp.rows) / 2));
    const dc = Math.max(0, Math.floor((FACTORY_CONFIG.craftCols - bp.cols) / 2));
    return { dr, dc };
}

export function componentKey(shapeId, systemId) {
    return `${systemId}_${shapeId}`;
}

export function getComponentDef(shapeId, systemId) {
    const shape = findShape(shapeId);
    const sys = findSystem(systemId);
    if (!shape || !sys) return null;

    const stats = {
        damage: shape.stats.damage + (sys.boostedStat === 'damage' ? sys.bonus : 0),
        rate: shape.stats.rate + (sys.boostedStat === 'rate' ? sys.bonus : 0),
        pierce: shape.stats.pierce + (sys.boostedStat === 'pierce' ? sys.bonus : 0),
        area: shape.stats.area + (sys.boostedStat === 'area' ? sys.bonus : 0),
        control: shape.stats.control + (sys.boostedStat === 'control' ? sys.bonus : 0)
    };
    const cost = Number((shape.baseCost * sys.costMult).toFixed(2));
    return {
        key: componentKey(shapeId, systemId),
        name: `${sys.colorName} ${shape.name}`,
        shape,
        system: sys,
        stats,
        cost
    };
}

export function machineSpeedMultiplier(tier) {
    return 1 + 0.55 * Math.pow(Math.max(0, tier - 1), 0.68);
}

export function machineUpgradeCost(machine, currentTier) {
    const raw = machine.baseCost * Math.pow(machine.costMult, Math.max(0, currentTier - 1));
    return Number.isFinite(raw) ? Math.round(raw) : Infinity;
}

export function factoryTierUpgradeCost(currentTier) {
    const raw = 220 * Math.pow(2.25, Math.max(0, currentTier - 1));
    return Number.isFinite(raw) ? Math.round(raw) : Infinity;
}

export function magazineUpgradeCost(magLevel) {
    const raw = 80 * Math.pow(1.85, Math.max(0, magLevel));
    return Number.isFinite(raw) ? Math.round(raw) : Infinity;
}

export function maxBlueprintCount(factoryTier) {
    return Math.min(8, 2 + Math.floor(Math.pow(Math.max(0, factoryTier - 1), 0.72)));
}

export function workbenchSlotCount(factory) {
    return FACTORY_CONFIG.baseWorkbenchSlots + 4 * Math.max(0, factory?.wbSlotLevel || 0);
}

export function workbenchSlotUpgradeCost(wbSlotLevel) {
    const raw = 120 * Math.pow(1.9, Math.max(0, wbSlotLevel || 0));
    return Number.isFinite(raw) ? Math.round(raw) : Infinity;
}

export function maxMagazineCapacity(factory) {
    const tierBonus = Math.round(14 * Math.pow(Math.max(0, (factory.tier || 1) - 1), 0.78));
    const magBonus = Math.round(22 * Math.pow(Math.max(0, factory.magLevel || 0), 0.76));
    return FACTORY_CONFIG.baseMagazineCap + tierBonus + magBonus;
}

export function nextMagazineGain(factory) {
    const cur = maxMagazineCapacity(factory);
    const next = maxMagazineCapacity({ ...factory, magLevel: (factory.magLevel || 0) + 1 });
    return Math.max(1, next - cur);
}

export function nextLockedPlanet(factory) {
    for (const pDef of GALAXY_PLANETS) {
        if (!factory?.planets?.[pDef.id]?.unlocked) {
            return pDef;
        }
    }
    return null;
}

export function isPlanetUnlockable(factory, planetId) {
    const next = nextLockedPlanet(factory);
    return Boolean(next && next.id === planetId);
}

// Per-planet mining speed, shuttle speed, and cargo capacity helpers (unlimited levels with diminishing returns)
export function planetMineRate(planetDef, planetState) {
    const lv = Math.max(1, planetState?.mineLv || 1);
    return planetDef.baseMineRate * (1 + 0.28 * Math.pow(lv - 1, 0.66));
}

export function planetShipSpeed(planetDef, planetState) {
    const lv = Math.max(1, planetState?.speedLv || 1);
    return planetDef.baseShipSpeed * (1 + 0.22 * Math.pow(lv - 1, 0.64));
}

export function planetCargoCap(planetDef, planetState) {
    const lv = Math.max(1, planetState?.cargoLv || 1);
    return Math.round(planetDef.baseCargo * (1 + 0.30 * Math.pow(lv - 1, 0.66)));
}

export function planetRoundTripTime(planetDef, planetState) {
    const speed = planetShipSpeed(planetDef, planetState);
    return (2 * planetDef.distanceAU) / Math.max(0.05, speed);
}

export function planetShippedPerSec(planetDef, planetState) {
    return planetCargoCap(planetDef, planetState) / planetRoundTripTime(planetDef, planetState);
}

export function planetBufferCap(planetDef, planetState) {
    const cargo = planetCargoCap(planetDef, planetState);
    return Math.max(FACTORY_CONFIG.planetBufferMin, cargo * FACTORY_CONFIG.planetBufferCargoMult);
}

export function planetTotalBuffer(planetState) {
    if (!planetState || !planetState.buffer) return 0;
    let sum = 0;
    for (const v of Object.values(planetState.buffer)) {
        sum += Math.max(0, v || 0);
    }
    return sum;
}

export function planetShipCargoTotal(planetState) {
    if (!planetState || !planetState.shipCargo) return 0;
    let sum = 0;
    for (const v of Object.values(planetState.shipCargo)) {
        sum += Math.max(0, v || 0);
    }
    return sum;
}

export function planetStatCostAt(planetDef, statKey, level) {
    const base = Math.max(20, Math.round(22 * Math.pow(1.25, planetDef.number - 1)));
    const mult = statKey === 'speedLv' ? 0.95 : (statKey === 'cargoLv' ? 1.1 : 1.0);
    const raw = base * mult * Math.pow(1.42, Math.max(0, level - 1));
    return Number.isFinite(raw) ? Math.max(15, Math.round(raw)) : Infinity;
}

export function planetBulkUpgradeInfo(planetDef, planetState, statKey, mode, cores) {
    const level = Math.max(1, planetState?.[statKey] || 1);

    if (mode === 'max') {
        let count = 0;
        let total = 0;
        for (let i = 0; i < 10000; i++) {
            const c = planetStatCostAt(planetDef, statKey, level + i);
            if (!Number.isFinite(c) || total + c > cores) break;
            total += c;
            count += 1;
        }
        if (count === 0) {
            return { count: 1, cost: planetStatCostAt(planetDef, statKey, level), maxed: false, affordable: false };
        }
        return { count, cost: total, maxed: false, affordable: true };
    }

    const target = mode === '10' ? 10 : 1;
    let total = 0;
    for (let i = 0; i < target; i++) {
        const c = planetStatCostAt(planetDef, statKey, level + i);
        if (!Number.isFinite(c)) {
            total = Infinity;
            break;
        }
        total += c;
    }
    return { count: target, cost: total, maxed: false, affordable: Number.isFinite(total) && cores >= total };
}

export function syncUnlockedFamiliesFromPlanets(factory) {
    if (!factory || !factory.planets || !factory.systems) return;
    for (const pDef of GALAXY_PLANETS) {
        if (!factory.planets[pDef.id]?.unlocked) continue;
        for (const o of pDef.ores) {
            if (factory.systems[o.family]) {
                factory.systems[o.family].unlocked = true;
                factory.systems[o.family].tapped = true;
            }
        }
    }
}

export function computeBlueprintStats(slots, exp = FACTORY_CONFIG.diminishingExponent) {
    const countsByComponent = new Map();
    const countsBySystem = {};
    let filledCount = 0;

    for (const slot of slots) {
        if (!slot || !slot.shape || !slot.system) continue;
        filledCount += 1;
        const key = componentKey(slot.shape, slot.system);
        const prev = countsByComponent.get(key) || { shape: slot.shape, system: slot.system, count: 0 };
        prev.count += 1;
        countsByComponent.set(key, prev);
        countsBySystem[slot.system] = (countsBySystem[slot.system] || 0) + 1;
    }

    const totals = { damage: 0, rate: 0, pierce: 0, area: 0, control: 0 };
    let costPerProjectile = 0;

    for (const entry of countsByComponent.values()) {
        const def = getComponentDef(entry.shape, entry.system);
        if (!def) continue;
        const eff = Math.pow(entry.count, exp);
        totals.damage += eff * def.stats.damage;
        totals.rate += eff * def.stats.rate;
        totals.pierce += eff * def.stats.pierce;
        totals.area += eff * def.stats.area;
        totals.control += eff * def.stats.control;
        costPerProjectile += eff * def.cost;
    }

    const signatures = {};
    let dominantSystem = 'red';
    let dominantCount = 0;
    for (const sys of STAR_SYSTEMS) {
        const c = countsBySystem[sys.id] || 0;
        if (c > 0) {
            signatures[sys.signature] = Math.pow(c, exp);
            if (c > dominantCount) {
                dominantCount = c;
                dominantSystem = sys.id;
            }
        }
    }

    return {
        filledCount,
        countsByComponent,
        countsBySystem,
        totals,
        costPerProjectile: Number(costPerProjectile.toFixed(1)),
        signatures,
        dominantSystem
    };
}

function emptyMaterialMap() {
    const map = {};
    for (const sys of STAR_SYSTEMS) {
        map[sys.id] = 0;
    }
    return map;
}

function defaultPlanetState(planetDef) {
    const buffer = {};
    for (const o of planetDef.ores) {
        buffer[o.id] = planetDef.number === 1 ? 6 : 0;
    }
    return {
        unlocked: planetDef.number === 1,
        mineLv: 1,
        speedLv: 1,
        cargoLv: 1,
        buffer,
        shipProgress: planetDef.number === 1 ? 0.55 : 0,
        shipDir: 1,
        shipCargo: {}
    };
}

export function defaultFactoryState(options = {}) {
    const seedInventory = options.seedInventory !== false;
    const systems = {};
    const materials = {};
    for (const st of MATERIAL_STAGES) {
        materials[st.id] = emptyMaterialMap();
    }

    for (const sys of STAR_SYSTEMS) {
        const startUnlocked = sys.id === 'red';
        systems[sys.id] = { unlocked: startUnlocked, tapped: startUnlocked };
    }

    // 12 Ore tier stockpiles on the Mothership
    const ores = {};
    for (const ore of ORE_TIERS) {
        ores[ore.id] = 0;
    }
    ores.copper = seedInventory ? 12 : 0;

    // 50 Planets (only #1 Emberis starts unlocked)
    const planets = {};
    for (const pDef of GALAXY_PLANETS) {
        planets[pDef.id] = defaultPlanetState(pDef);
    }

    // Starter ore, intermediate metal stocks, and starter components in the 20-slot Inventory.
    const starterEntries = seedInventory ? [
        ['red', 'raw', 16],
        ['red', 'crushed', 6],
        ['red', 'ingot', 8],
        ['red', 'alloy', 4],
        ['red', 'sheet', 6],
        ['red', 'plate', 4],
        ['red', 'rod', 6],
        ['red', 'blank', 4],
        ['red', 'edge', 6],
        ['red', 'core', 4],
        ['red', 'triangle', 3],
        ['red', 'square', 2],
        ['red', 'hexagon', 2]
    ] : [];
    const workbenchSlots = Array(FACTORY_CONFIG.baseWorkbenchSlots).fill(null);
    starterEntries.forEach(([systemId, stageId, qty], idx) => {
        workbenchSlots[idx] = { systemId, stageId, qty };
        materials[stageId][systemId] = qty;
    });
    const rawRemainders = emptyMaterialMap();

    const machines = {};
    const jobs = {};
    for (const m of FACTORY_MACHINES) {
        machines[m.id] = 1;
        jobs[m.id] = null;
    }

    const components = {};
    for (const sys of STAR_SYSTEMS) {
        for (const sh of COMPONENT_SHAPES) {
            components[componentKey(sh.id, sys.id)] = materials[sh.id]?.[sys.id] || 0;
        }
    }

    return {
        tier: 1,
        magLevel: 0,
        wbSlotLevel: 0,
        inventoryHasComponents: true,
        systems,
        ores,
        planets,
        materials,
        rawRemainders,
        workbenchSlots,
        workbenchOverflow: [],
        craftGrid: Array(FACTORY_CONFIG.craftCells).fill(null),
        craftGhost: Array(FACTORY_CONFIG.craftCells).fill(null),
        ghostMachineId: null,
        machines,
        jobs,
        components,
        blueprints: [],
        nextBpSeq: 1
    };
}

export function sanitizeFactoryState(saved) {
    const fresh = defaultFactoryState();
    if (!saved || typeof saved !== 'object') return fresh;

    if (Number.isFinite(saved.tier)) {
        fresh.tier = Math.max(1, Math.floor(saved.tier));
    }
    if (Number.isFinite(saved.magLevel)) {
        fresh.magLevel = Math.max(0, Math.floor(saved.magLevel));
    }
    if (Number.isFinite(saved.wbSlotLevel)) {
        fresh.wbSlotLevel = Math.max(0, Math.floor(saved.wbSlotLevel));
    }
    if (Number.isFinite(saved.nextBpSeq)) {
        fresh.nextBpSeq = Math.max(1, Math.floor(saved.nextBpSeq));
    }

    const slotCount = workbenchSlotCount(fresh);
    fresh.workbenchSlots = Array(slotCount).fill(null);

    for (const sys of STAR_SYSTEMS) {
        const s = saved.systems && saved.systems[sys.id];
        if (s && typeof s === 'object') {
            const unlocked = sys.unlockCost === 0 ? true : Boolean(s.unlocked);
            fresh.systems[sys.id] = {
                unlocked,
                tapped: unlocked && Boolean(s.tapped)
            };
        }
        if (saved.rawRemainders && Number.isFinite(saved.rawRemainders[sys.id])) {
            fresh.rawRemainders[sys.id] = Math.max(0, Math.min(1, saved.rawRemainders[sys.id]));
        }
    }

    if (Array.isArray(saved.workbenchSlots)) {
        for (let i = 0; i < slotCount; i++) {
            const slot = saved.workbenchSlots[i];
            if (!slot || typeof slot !== 'object' || !(Number.isFinite(slot.qty) && Math.floor(slot.qty) > 0)) continue;
            if (isMachineItem(slot)) {
                fresh.workbenchSlots[i] = {
                    kind: 'machine',
                    machineId: slot.machineId,
                    tier: normalizeMachineTier(slot.tier),
                    qty: Math.floor(slot.qty)
                };
            } else if (findSystem(slot.systemId)
                && MATERIAL_STAGES.some(st => st.id === slot.stageId)) {
                fresh.workbenchSlots[i] = {
                    systemId: slot.systemId,
                    stageId: slot.stageId,
                    qty: Math.floor(slot.qty)
                };
                if (slot.stageId === 'raw' && slot.oreId && findOre(slot.oreId)) {
                    fresh.workbenchSlots[i].oreId = slot.oreId;
                }
                if (Number.isFinite(slot.tier)) fresh.workbenchSlots[i].tier = slot.tier;
            }
        }
        if (Array.isArray(saved.workbenchOverflow)) {
            for (const entry of saved.workbenchOverflow) {
                if (!entry || typeof entry !== 'object' || !(Number.isFinite(entry.qty) && Math.floor(entry.qty) > 0)) continue;
                if (isMachineItem(entry)) {
                    addMachineItemToInventory(fresh, entry.machineId, entry.tier, Math.floor(entry.qty));
                } else if (findSystem(entry.systemId)
                    && MATERIAL_STAGES.some(st => st.id === entry.stageId)) {
                    addMaterialToWorkbench(fresh, entry.systemId, entry.stageId, Math.floor(entry.qty));
                }
            }
        }
    } else if (saved.materials && typeof saved.materials === 'object') {
        for (const sys of STAR_SYSTEMS) {
            for (const st of MATERIAL_STAGES) {
                const v = saved.materials[st.id] && saved.materials[st.id][sys.id];
                if (Number.isFinite(v) && Math.floor(v) > 0) {
                    addMaterialToWorkbench(fresh, sys.id, st.id, Math.floor(v));
                }
            }
        }
    }
    syncWorkbenchTotals(fresh);

    for (const ore of ORE_TIERS) {
        const v = saved.ores && saved.ores[ore.id];
        if (Number.isFinite(v)) {
            fresh.ores[ore.id] = Math.max(0, v);
        }
    }

    let prefixOpen = true;
    for (const pDef of GALAXY_PLANETS) {
        const ps = saved.planets && saved.planets[pDef.id];
        const target = fresh.planets[pDef.id];
        if (!ps || typeof ps !== 'object') {
            if (pDef.number > 1) prefixOpen = false;
            continue;
        }

        const canBeUnlocked = pDef.number === 1 ? true : (prefixOpen && Boolean(ps.unlocked));
        target.unlocked = canBeUnlocked;
        if (!canBeUnlocked) prefixOpen = false;
        if (Number.isFinite(ps.mineLv)) {
            target.mineLv = Math.max(1, Math.floor(ps.mineLv));
        }
        if (Number.isFinite(ps.speedLv)) {
            target.speedLv = Math.max(1, Math.floor(ps.speedLv));
        }
        if (Number.isFinite(ps.cargoLv)) {
            target.cargoLv = Math.max(1, Math.floor(ps.cargoLv));
        }
        if (Number.isFinite(ps.shipProgress)) {
            target.shipProgress = Math.max(0, Math.min(1, ps.shipProgress));
        }
        target.shipDir = ps.shipDir === -1 ? -1 : 1;

        const bufCap = planetBufferCap(pDef, target);
        if (ps.buffer && typeof ps.buffer === 'object') {
            for (const o of pDef.ores) {
                const bv = ps.buffer[o.id];
                if (Number.isFinite(bv)) {
                    target.buffer[o.id] = Math.max(0, Math.min(bufCap, bv));
                }
            }
        }
        if (ps.shipCargo && typeof ps.shipCargo === 'object') {
            for (const o of pDef.ores) {
                const cv = ps.shipCargo[o.id];
                if (Number.isFinite(cv) && cv > 0) {
                    target.shipCargo[o.id] = cv;
                }
            }
        }
    }

    syncUnlockedFamiliesFromPlanets(fresh);

    for (const m of FACTORY_MACHINES) {
        const t = saved.machines && saved.machines[m.id];
        if (Number.isFinite(t)) {
            fresh.machines[m.id] = Math.max(1, Math.floor(t));
        }
        const savedJob = saved.jobs && saved.jobs[m.id];
        if (savedJob && typeof savedJob === 'object' && findSystem(savedJob.systemId)) {
            const cleanLoaded = {};
            let totalLoaded = 0;
            for (const mat of Object.keys(m.inputs)) {
                const qty = savedJob.loaded && savedJob.loaded[mat];
                if (Number.isFinite(qty) && qty > 0) {
                    const cleanQty = Math.floor(qty);
                    cleanLoaded[mat] = cleanQty;
                    totalLoaded += cleanQty;
                }
            }
            if (totalLoaded > 0) {
                const hasBatch = Object.entries(m.inputs).every(([mat, req]) => (cleanLoaded[mat] || 0) >= req);
                fresh.jobs[m.id] = {
                    systemId: savedJob.systemId,
                    loaded: cleanLoaded,
                    elapsed: hasBatch && Number.isFinite(savedJob.elapsed) ? Math.max(0, savedJob.elapsed) : 0
                };
                if (Number.isFinite(savedJob.tier)) fresh.jobs[m.id].tier = savedJob.tier;
                if (savedJob.loadedOre && typeof savedJob.loadedOre === 'object') {
                    fresh.jobs[m.id].loadedOre = savedJob.loadedOre;
                }
            }
        }
    }

    if (Array.isArray(saved.craftGrid)) {
        for (let i = 0; i < FACTORY_CONFIG.craftCells; i++) {
            const cell = saved.craftGrid[i];
            if (!cell || typeof cell !== 'object' || !(Number.isFinite(cell.qty) && Math.floor(cell.qty) > 0)) continue;
            if (isMachineItem(cell)) {
                fresh.craftGrid[i] = {
                    kind: 'machine',
                    machineId: cell.machineId,
                    tier: normalizeMachineTier(cell.tier),
                    qty: Math.floor(cell.qty)
                };
            } else if (findSystem(cell.systemId)
                && MATERIAL_STAGES.some(st => st.id === cell.stageId)) {
                fresh.craftGrid[i] = {
                    systemId: cell.systemId,
                    stageId: cell.stageId,
                    qty: Math.floor(cell.qty)
                };
                if (cell.stageId === 'raw' && cell.oreId && findOre(cell.oreId)) {
                    fresh.craftGrid[i].oreId = cell.oreId;
                }
                if (Number.isFinite(cell.tier)) fresh.craftGrid[i].tier = cell.tier;
            }
        }
    }

    if (Array.isArray(saved.craftGhost)) {
        for (let i = 0; i < FACTORY_CONFIG.craftCells; i++) {
            const g = saved.craftGhost[i];
            if (!g || typeof g !== 'object' || !(Number.isFinite(g.qty) && Math.floor(g.qty) > 0)) continue;
            if (isMachineItem(g)) {
                fresh.craftGhost[i] = {
                    kind: 'machine',
                    machineId: g.machineId,
                    tier: normalizeMachineTier(g.tier),
                    qty: Math.floor(g.qty)
                };
            } else if (findSystem(g.systemId)
                && MATERIAL_STAGES.some(st => st.id === g.stageId)) {
                fresh.craftGhost[i] = {
                    systemId: g.systemId,
                    stageId: g.stageId,
                    qty: Math.floor(g.qty)
                };
            }
        }
    }
    if (typeof saved.ghostMachineId === 'string' && findMachine(saved.ghostMachineId)) {
        fresh.ghostMachineId = saved.ghostMachineId;
    }

    if (!saved.inventoryHasComponents && saved.components && typeof saved.components === 'object') {
        for (const sys of STAR_SYSTEMS) {
            for (const sh of COMPONENT_SHAPES) {
                const k = componentKey(sh.id, sys.id);
                const v = saved.components[k];
                if (Number.isFinite(v) && Math.floor(v) > 0) {
                    addMaterialToWorkbench(fresh, sys.id, sh.id, Math.floor(v));
                }
            }
        }
    }
    syncWorkbenchTotals(fresh);

    return fresh;
}

export function totalMagazineStock() {
    return 0;
}

export function totalMothershipOre(factory) {
    let total = 0;
    for (const ore of ORE_TIERS) {
        total += factory.ores?.[ore.id] || 0;
    }
    return Math.floor(total);
}

export function unlockedPlanetCount(factory) {
    let count = 0;
    for (const pDef of GALAXY_PLANETS) {
        if (factory.planets?.[pDef.id]?.unlocked) count += 1;
    }
    return count;
}

export function canAssembleBlueprint(factory, bp) {
    if (!bp || !Array.isArray(bp.slots)) return false;
    const needed = {};
    let count = 0;
    for (const s of bp.slots) {
        if (!s || !s.shape || !s.system) continue;
        count += 1;
        const k = componentKey(s.shape, s.system);
        needed[k] = (needed[k] || 0) + 1;
    }
    if (count === 0) return false;
    for (const [k, req] of Object.entries(needed)) {
        if ((factory.components[k] || 0) < req) return false;
    }
    return true;
}

export function machineCycleTime(factory, machine) {
    const tier = factory?.machines?.[machine.id] || 1;
    return machine.baseTime / machineSpeedMultiplier(tier);
}

export function jobBatchesPossible(machine, job) {
    if (!machine || !job || !job.loaded) return 0;
    let batches = Infinity;
    for (const [mat, req] of Object.entries(machine.inputs)) {
        const have = Math.floor(job.loaded[mat] || 0);
        batches = Math.min(batches, Math.floor(have / req));
    }
    return Number.isFinite(batches) ? Math.max(0, batches) : 0;
}

export function machineJobSnapshot(factory, machineId) {
    const machine = findMachine(machineId);
    if (!machine) return null;
    const job = factory?.jobs?.[machineId] || null;
    const cycleSec = machineCycleTime(factory, machine);
    if (!job) {
        return {
            hasJob: false,
            active: false,
            waitingInputs: false,
            systemId: null,
            tier: null,
            batchesLeft: 0,
            cycleSec,
            remainingSec: 0,
            progressPct: 0,
            loaded: {}
        };
    }

    const batchesLeft = jobBatchesPossible(machine, job);
    const active = batchesLeft > 0;
    const elapsed = active ? Math.min(cycleSec, Math.max(0, job.elapsed || 0)) : 0;
    const remainingSec = active ? Math.max(0, (batchesLeft * cycleSec) - elapsed) : 0;
    const progressPct = active ? Math.max(0, Math.min(100, (elapsed / Math.max(0.01, cycleSec)) * 100)) : 0;

    return {
        hasJob: true,
        active,
        waitingInputs: !active,
        systemId: job.systemId,
        tier: Number.isFinite(job.tier) ? job.tier : null,
        batchesLeft,
        cycleSec,
        remainingSec,
        progressPct,
        loaded: { ...job.loaded }
    };
}

export function canAcceptWorkbenchItem(factory, machineId, systemId, stageId, tier = null) {
    const machine = findMachine(machineId);
    if (!machine || !machine.inputs || !machine.inputs[stageId]) {
        return { ok: false, reason: 'Incompatible material for this machine' };
    }
    const existing = factory?.jobs?.[machineId];
    if (existing && existing.systemId !== systemId) {
        const curSys = findSystem(existing.systemId);
        return {
            ok: false,
            reason: `Cancel ${curSys ? curSys.metalName : 'current'} job first`
        };
    }
    if (existing && Number.isFinite(existing.tier) && Number.isFinite(tier) && existing.tier !== tier) {
        return {
            ok: false,
            reason: `Cancel the Tier ${existing.tier} job first (this is Tier ${tier})`
        };
    }
    return { ok: true, reason: '' };
}

export function syncWorkbenchTotals(factory) {
    if (!factory) return;
    if (!factory.materials) factory.materials = {};
    for (const st of MATERIAL_STAGES) {
        factory.materials[st.id] = emptyMaterialMap();
    }
    if (Array.isArray(factory.workbenchSlots)) {
        for (const slot of factory.workbenchSlots) {
            if (!slot || slot.qty <= 0) continue;
            if (factory.materials[slot.stageId]) {
                factory.materials[slot.stageId][slot.systemId] = (factory.materials[slot.stageId][slot.systemId] || 0) + slot.qty;
            }
        }
    }
    if (Array.isArray(factory.workbenchOverflow)) {
        for (const entry of factory.workbenchOverflow) {
            if (!entry || entry.qty <= 0) continue;
            if (factory.materials[entry.stageId]) {
                factory.materials[entry.stageId][entry.systemId] = (factory.materials[entry.stageId][entry.systemId] || 0) + entry.qty;
            }
        }
    }
    if (!factory.components) factory.components = {};
    for (const sys of STAR_SYSTEMS) {
        for (const sh of COMPONENT_SHAPES) {
            factory.components[componentKey(sh.id, sys.id)] = factory.materials[sh.id]?.[sys.id] || 0;
        }
    }
}

export function ensureWorkbenchSlotsSize(factory) {
    const target = workbenchSlotCount(factory);
    if (!Array.isArray(factory.workbenchSlots)) factory.workbenchSlots = [];
    while (factory.workbenchSlots.length < target) {
        factory.workbenchSlots.push(null);
    }
}

export function flushWorkbenchOverflow(factory) {
    if (!factory || !Array.isArray(factory.workbenchOverflow) || factory.workbenchOverflow.length === 0) {
        return false;
    }
    ensureWorkbenchSlotsSize(factory);
    let moved = false;
    const remaining = [];
    for (const entry of factory.workbenchOverflow) {
        if (!entry || entry.qty <= 0) continue;
        const matchSlot = factory.workbenchSlots.find(s => s && sameSlotKind(s, entry));
        if (matchSlot) {
            matchSlot.qty += entry.qty;
            moved = true;
            continue;
        }
        const emptyIdx = factory.workbenchSlots.indexOf(null);
        if (emptyIdx >= 0) {
            factory.workbenchSlots[emptyIdx] = cloneSlotEntry(entry, entry.qty);
            moved = true;
        } else {
            remaining.push(entry);
        }
    }
    factory.workbenchOverflow = remaining;
    if (moved) syncWorkbenchTotals(factory);
    return moved;
}

export function addMaterialToWorkbench(factory, systemId, stageId, amount, opts = {}) {
    const qty = Math.floor(amount);
    if (!factory || qty <= 0 || !findSystem(systemId) || !MATERIAL_STAGES.some(s => s.id === stageId)) {
        return false;
    }
    ensureWorkbenchSlotsSize(factory);
    // Raw ore keeps its ore identity, and every processed stage carries the
    // source ore tier so Tier 2 ore stays Tier 2 through the whole pipeline.
    const oreId = stageId === 'raw' ? (opts.oreId || null) : null;
    const tier = Number.isFinite(opts.tier) ? opts.tier : null;
    const matches = (s) => s
        && s.systemId === systemId
        && s.stageId === stageId
        && (stageId === 'raw'
            ? (s.oreId || null) === oreId
            : (Number.isFinite(s.tier) ? s.tier : null) === tier);
    const existing = factory.workbenchSlots.find(matches);
    if (existing) {
        existing.qty += qty;
        syncWorkbenchTotals(factory);
        return true;
    }
    const emptyIdx = factory.workbenchSlots.indexOf(null);
    if (emptyIdx >= 0) {
        const slot = { systemId, stageId, qty };
        if (oreId) slot.oreId = oreId;
        if (tier !== null) slot.tier = tier;
        factory.workbenchSlots[emptyIdx] = slot;
        syncWorkbenchTotals(factory);
        return true;
    }
    if (!Array.isArray(factory.workbenchOverflow)) factory.workbenchOverflow = [];
    const overflowMatch = factory.workbenchOverflow.find(e => e.systemId === systemId
        && e.stageId === stageId
        && (stageId === 'raw'
            ? (e.oreId || null) === oreId
            : (Number.isFinite(e.tier) ? e.tier : null) === tier));
    if (overflowMatch) {
        overflowMatch.qty += qty;
    } else {
        const entry = { systemId, stageId, qty };
        if (oreId) entry.oreId = oreId;
        if (tier !== null) entry.tier = tier;
        factory.workbenchOverflow.push(entry);
    }
    syncWorkbenchTotals(factory);
    return true;
}

// Adds a produced machine upgrade item to the Inventory (or overflow), merging
// with an existing stack of the same machine + tier.
export function addMachineItemToInventory(factory, machineId, tier, amount = 1) {
    const qty = Math.floor(amount);
    const machine = findMachine(machineId);
    if (!factory || !machine || qty <= 0) return false;
    ensureWorkbenchSlotsSize(factory);
    const t = normalizeMachineTier(tier);
    const matches = (s) => s && s.kind === 'machine' && s.machineId === machineId && normalizeMachineTier(s.tier) === t;
    const existing = factory.workbenchSlots.find(matches);
    if (existing) {
        existing.qty += qty;
        return true;
    }
    const emptyIdx = factory.workbenchSlots.indexOf(null);
    if (emptyIdx >= 0) {
        factory.workbenchSlots[emptyIdx] = { kind: 'machine', machineId, tier: t, qty };
        return true;
    }
    if (!Array.isArray(factory.workbenchOverflow)) factory.workbenchOverflow = [];
    const overflowMatch = factory.workbenchOverflow.find(matches);
    if (overflowMatch) {
        overflowMatch.qty += qty;
    } else {
        factory.workbenchOverflow.push({ kind: 'machine', machineId, tier: t, qty });
    }
    return true;
}

export function canMachineItemUpgrade(factory, machineId, item) {
    if (!isMachineItem(item)) return { ok: false, reason: 'Not a machine item' };
    const machine = findMachine(machineId);
    if (!machine) return { ok: false, reason: 'Unknown machine' };
    if (item.machineId !== machineId) {
        const itemMachine = findMachine(item.machineId);
        return { ok: false, reason: `This is a ${itemMachine ? itemMachine.name : 'machine'} upgrade` };
    }
    const currentTier = factory?.machines?.[machineId] || 1;
    const itemTier = normalizeMachineTier(item.tier);
    if (itemTier <= currentTier) {
        return { ok: false, reason: `${machine.name} is already Tier ${currentTier}` };
    }
    return { ok: true, reason: '', newTier: itemTier };
}

// Installs one machine item into its matching machine, raising that machine's
// tier and consuming the item.
export function applyMachineItemToMachine(factory, machineId, slotIndex) {
    if (!factory || !Array.isArray(factory.workbenchSlots)) {
        return { ok: false, reason: 'Invalid workbench' };
    }
    const src = factory.workbenchSlots[slotIndex];
    const check = canMachineItemUpgrade(factory, machineId, src);
    if (!check.ok) return check;
    if (!factory.machines) factory.machines = {};
    factory.machines[machineId] = check.newTier;
    src.qty -= 1;
    if (src.qty <= 0) factory.workbenchSlots[slotIndex] = null;
    flushWorkbenchOverflow(factory);
    syncWorkbenchTotals(factory);
    return { ok: true, machineId, machine: findMachine(machineId), newTier: check.newTier };
}

export function moveWorkbenchSlotItems(factory, fromIdx, toIdx, qty) {
    if (!factory || !Array.isArray(factory.workbenchSlots)) {
        return { ok: false, reason: 'Invalid workbench' };
    }
    ensureWorkbenchSlotsSize(factory);
    const count = factory.workbenchSlots.length;
    if (fromIdx < 0 || fromIdx >= count || toIdx < 0 || toIdx >= count) {
        return { ok: false, reason: 'Invalid slot' };
    }
    if (fromIdx === toIdx) {
        return { ok: false, noop: true };
    }
    const src = factory.workbenchSlots[fromIdx];
    if (!src || src.qty <= 0) {
        return { ok: false, reason: 'Empty source slot' };
    }

    const moveQty = Math.max(1, Math.min(src.qty, Math.floor(qty)));
    const dst = factory.workbenchSlots[toIdx];

    if (!dst) {
        factory.workbenchSlots[toIdx] = cloneSlotEntry(src, moveQty);
        src.qty -= moveQty;
        if (src.qty <= 0) factory.workbenchSlots[fromIdx] = null;
        flushWorkbenchOverflow(factory);
        syncWorkbenchTotals(factory);
        return { ok: true, action: 'moved' };
    }

    const sameKind = sameSlotKind(dst, src);
    if (sameKind) {
        dst.qty += moveQty;
        src.qty -= moveQty;
        if (src.qty <= 0) factory.workbenchSlots[fromIdx] = null;
        flushWorkbenchOverflow(factory);
        syncWorkbenchTotals(factory);
        return { ok: true, action: 'merged' };
    }

    if (moveQty === src.qty) {
        factory.workbenchSlots[toIdx] = src;
        factory.workbenchSlots[fromIdx] = dst;
        syncWorkbenchTotals(factory);
        return { ok: true, action: 'swapped' };
    }

    return { ok: false, reason: 'Drop split stack on an empty or matching slot' };
}

export function loadWorkbenchSlotIntoMachine(factory, machineId, slotIdx, qty) {
    if (!factory || !Array.isArray(factory.workbenchSlots)) {
        return { ok: false, reason: 'Invalid workbench' };
    }
    const src = factory.workbenchSlots[slotIdx];
    if (!src || src.qty <= 0) {
        return { ok: false, reason: 'Empty workbench slot' };
    }
    if (isMachineItem(src)) {
        return { ok: false, reason: 'Drag this machine onto its matching machine to install it' };
    }
    const check = canAcceptWorkbenchItem(factory, machineId, src.systemId, src.stageId, src.tier);
    if (!check.ok) return check;

    const machine = findMachine(machineId);
    const take = Math.max(1, Math.min(src.qty, Math.floor(qty)));
    src.qty -= take;
    const sysId = src.systemId;
    const stageId = src.stageId;
    if (src.qty <= 0) {
        factory.workbenchSlots[slotIdx] = null;
    }

    if (!factory.jobs) factory.jobs = {};
    let job = factory.jobs[machineId];
    if (!job) {
        job = {
            systemId: sysId,
            loaded: {},
            elapsed: 0
        };
        factory.jobs[machineId] = job;
    }
    if (Number.isFinite(src.tier) && !Number.isFinite(job.tier)) {
        job.tier = src.tier;
    }
    job.loaded[stageId] = (job.loaded[stageId] || 0) + take;
    if (stageId === 'raw' && src.oreId) {
        if (!job.loadedOre) job.loadedOre = {};
        if (!job.loadedOre[stageId]) {
            job.loadedOre[stageId] = { oreId: src.oreId, tier: src.tier };
        }
    }

    flushWorkbenchOverflow(factory);
    syncWorkbenchTotals(factory);

    return {
        ok: true,
        loadedAmount: take,
        batchesReady: jobBatchesPossible(machine, job)
    };
}

export function loadMaterialIntoMachine(factory, machineId, systemId, stageId, batchCount = 1) {
    if (!factory || !Array.isArray(factory.workbenchSlots)) {
        return { ok: false, reason: 'Invalid material' };
    }
    const slotIdx = factory.workbenchSlots.findIndex(s => s && s.systemId === systemId && s.stageId === stageId && s.qty > 0);
    if (slotIdx < 0) {
        return { ok: false, reason: 'None available in Workbench' };
    }
    const machine = findMachine(machineId);
    const req = machine?.inputs?.[stageId] || 1;
    const src = factory.workbenchSlots[slotIdx];
    let loadAmount = src.qty;
    if (batchCount !== 'all' && batchCount !== Infinity) {
        const batches = Math.max(1, Math.floor(Number(batchCount) || 1));
        const maxWholeBatches = Math.floor(src.qty / req);
        loadAmount = maxWholeBatches > 0 ? Math.min(maxWholeBatches, batches) * req : Math.min(src.qty, batches * req);
    } else {
        const wholeBatches = Math.floor(src.qty / req);
        loadAmount = wholeBatches > 0 ? wholeBatches * req : src.qty;
    }
    return loadWorkbenchSlotIntoMachine(factory, machineId, slotIdx, loadAmount);
}

export function cancelMachineJob(factory, machineId) {
    if (!factory || !factory.jobs) return false;
    const job = factory.jobs[machineId];
    if (!job) return false;

    const sysId = job.systemId;
    if (sysId && job.loaded) {
        for (const [stageId, qty] of Object.entries(job.loaded)) {
            if (qty > 0) {
                const oreMeta = job.loadedOre?.[stageId];
                addMaterialToWorkbench(factory, sysId, stageId, qty, oreMeta || { tier: job.tier });
            }
        }
    }
    factory.jobs[machineId] = null;
    syncWorkbenchTotals(factory);
    return true;
}

// ---------- 8x6 Crafting Workbench & Machine Blueprints ----------
export function ensureCraftGrid(factory) {
    if (!Array.isArray(factory.craftGrid) || factory.craftGrid.length !== FACTORY_CONFIG.craftCells) {
        const prev = Array.isArray(factory.craftGrid) ? factory.craftGrid : [];
        factory.craftGrid = Array.from({ length: FACTORY_CONFIG.craftCells }, (_, i) => prev[i] || null);
    }
    if (!Array.isArray(factory.craftGhost) || factory.craftGhost.length !== FACTORY_CONFIG.craftCells) {
        const prevG = Array.isArray(factory.craftGhost) ? factory.craftGhost : [];
        factory.craftGhost = Array.from({ length: FACTORY_CONFIG.craftCells }, (_, i) => prevG[i] || null);
    }
}

export function pasteBlueprintGhost(factory, machineId) {
    if (!factory) return null;
    ensureCraftGrid(factory);
    const tier = factory.machines?.[machineId] || 1;
    const bp = getMachineBlueprint(machineId, tier);
    const { dr, dc } = blueprintCenteredOffset(bp);
    factory.craftGhost = Array(FACTORY_CONFIG.craftCells).fill(null);
    for (const cell of bp.cells) {
        const idx = (cell.r + dr) * FACTORY_CONFIG.craftCols + (cell.c + dc);
        if (cell.kind === 'machine') {
            factory.craftGhost[idx] = {
                kind: 'machine',
                machineId: cell.machineId,
                tier: normalizeMachineTier(cell.tier),
                qty: cell.qty
            };
        } else {
            factory.craftGhost[idx] = {
                systemId: cell.systemId,
                stageId: cell.stageId,
                qty: cell.qty
            };
        }
    }
    factory.ghostMachineId = bp.machineId;
    return bp;
}

export function clearCraftGhost(factory) {
    if (!factory) return;
    factory.craftGhost = Array(FACTORY_CONFIG.craftCells).fill(null);
    factory.ghostMachineId = null;
}

function sameCraftCellKind(a, b) {
    if (!a || !b) return false;
    if (isMachineItem(a) || isMachineItem(b)) {
        return isMachineItem(a) && isMachineItem(b)
            && a.machineId === b.machineId
            && normalizeMachineTier(a.tier) === normalizeMachineTier(b.tier);
    }
    return a.systemId === b.systemId && a.stageId === b.stageId;
}

function returnCraftCellEntryToInventory(factory, entry, qty) {
    if (!entry || qty <= 0) return;
    if (isMachineItem(entry)) {
        addMachineItemToInventory(factory, entry.machineId, entry.tier, qty);
    } else {
        addMaterialToWorkbench(factory, entry.systemId, entry.stageId, qty,
            { oreId: entry.oreId, tier: entry.tier });
    }
}

function craftCellMatchesRequirement(placed, req) {
    if (!req) return !placed || placed.qty <= 0;
    if (!placed || placed.qty < req.qty) return false;
    if (req.kind === 'machine') {
        return isMachineItem(placed)
            && placed.machineId === req.machineId
            && normalizeMachineTier(placed.tier) >= normalizeMachineTier(req.tier);
    }
    return !isMachineItem(placed)
        && placed.systemId === req.systemId
        && placed.stageId === req.stageId;
}

export function placeInventoryItemOnWorkbench(factory, invIdx, gridIdx, qty = 1) {
    if (!factory || !Array.isArray(factory.workbenchSlots)) {
        return { ok: false, reason: 'Invalid inventory' };
    }
    ensureCraftGrid(factory);
    if (gridIdx < 0 || gridIdx >= FACTORY_CONFIG.craftCells) {
        return { ok: false, reason: 'Invalid workbench cell' };
    }
    const src = factory.workbenchSlots[invIdx];
    if (!src || src.qty <= 0) {
        return { ok: false, reason: 'Empty inventory slot' };
    }
    const take = Math.max(1, Math.min(src.qty, Math.floor(qty)));
    const existing = factory.craftGrid[gridIdx];

    if (existing && !sameCraftCellKind(existing, src)) {
        returnCraftCellEntryToInventory(factory, existing, existing.qty);
        factory.craftGrid[gridIdx] = null;
    }

    const placedClone = cloneSlotEntry(src, take);
    src.qty -= take;
    if (src.qty <= 0) {
        factory.workbenchSlots[invIdx] = null;
    }

    if (factory.craftGrid[gridIdx]) {
        factory.craftGrid[gridIdx].qty += take;
    } else {
        factory.craftGrid[gridIdx] = placedClone;
    }

    flushWorkbenchOverflow(factory);
    syncWorkbenchTotals(factory);
    return { ok: true, placed: take };
}

export function moveCraftingGridItem(factory, fromGridIdx, toGridIdx, qty = Infinity) {
    if (!factory) return { ok: false };
    ensureCraftGrid(factory);
    if (fromGridIdx < 0 || fromGridIdx >= FACTORY_CONFIG.craftCells
        || toGridIdx < 0 || toGridIdx >= FACTORY_CONFIG.craftCells
        || fromGridIdx === toGridIdx) {
        return { ok: false, noop: true };
    }
    const src = factory.craftGrid[fromGridIdx];
    if (!src || src.qty <= 0) return { ok: false };
    const take = qty === Infinity ? src.qty : Math.max(1, Math.min(src.qty, Math.floor(qty)));
    const dst = factory.craftGrid[toGridIdx];

    if (!dst) {
        factory.craftGrid[toGridIdx] = cloneSlotEntry(src, take);
        src.qty -= take;
        if (src.qty <= 0) factory.craftGrid[fromGridIdx] = null;
        return { ok: true, action: 'moved' };
    }
    if (sameCraftCellKind(dst, src)) {
        dst.qty += take;
        src.qty -= take;
        if (src.qty <= 0) factory.craftGrid[fromGridIdx] = null;
        return { ok: true, action: 'merged' };
    }
    if (take === src.qty) {
        factory.craftGrid[toGridIdx] = src;
        factory.craftGrid[fromGridIdx] = dst;
        return { ok: true, action: 'swapped' };
    }
    return { ok: false, reason: 'Drop split item onto an empty or matching cell' };
}

export function removeCraftingGridItem(factory, gridIdx, qty = Infinity) {
    if (!factory) return { ok: false };
    ensureCraftGrid(factory);
    const cell = factory.craftGrid[gridIdx];
    if (!cell || cell.qty <= 0) return { ok: false };
    const take = qty === Infinity ? cell.qty : Math.max(1, Math.min(cell.qty, Math.floor(qty)));
    returnCraftCellEntryToInventory(factory, cell, take);
    cell.qty -= take;
    if (cell.qty <= 0) {
        factory.craftGrid[gridIdx] = null;
    }
    syncWorkbenchTotals(factory);
    return { ok: true, returned: take };
}

export function clearCraftingGridToInventory(factory) {
    if (!factory) return false;
    ensureCraftGrid(factory);
    let movedAny = false;
    for (let i = 0; i < FACTORY_CONFIG.craftCells; i++) {
        const cell = factory.craftGrid[i];
        if (cell && cell.qty > 0) {
            returnCraftCellEntryToInventory(factory, cell, cell.qty);
            factory.craftGrid[i] = null;
            movedAny = true;
        }
    }
    if (movedAny) syncWorkbenchTotals(factory);
    return movedAny;
}

export function pullGhostCellFromInventory(factory, gridIdx) {
    if (!factory) return { ok: false, reason: 'Invalid workbench' };
    ensureCraftGrid(factory);
    const ghost = factory.craftGhost[gridIdx];
    if (!ghost) return { ok: false, reason: 'No ghost in this cell' };
    const cur = factory.craftGrid[gridIdx];

    if (isMachineItem(ghost)) {
        const minTier = normalizeMachineTier(ghost.tier);
        if (cur && (!isMachineItem(cur) || cur.machineId !== ghost.machineId || normalizeMachineTier(cur.tier) < minTier)) {
            return { ok: false, reason: 'Cell holds a different item' };
        }
        const haveInCell = cur ? cur.qty : 0;
        const needed = ghost.qty - haveInCell;
        if (needed <= 0) return { ok: false, reason: 'Cell already satisfied' };

        // Prefer the lowest-tier matching machine in Inventory first
        let bestIdx = -1;
        let bestTier = Infinity;
        for (let i = 0; i < factory.workbenchSlots.length; i++) {
            const s = factory.workbenchSlots[i];
            if (!s || !isMachineItem(s) || s.qty <= 0) continue;
            const sTier = normalizeMachineTier(s.tier);
            if (s.machineId === ghost.machineId && sTier >= minTier && sTier < bestTier) {
                bestTier = sTier;
                bestIdx = i;
            }
        }
        if (bestIdx < 0) {
            const m = findMachine(ghost.machineId);
            return { ok: false, reason: `Need ${m ? m.name : ghost.machineId} T${minTier}+ in Inventory` };
        }
        return placeInventoryItemOnWorkbench(factory, bestIdx, gridIdx, needed);
    }

    if (cur && (isMachineItem(cur) || cur.systemId !== ghost.systemId || cur.stageId !== ghost.stageId)) {
        return { ok: false, reason: 'Cell holds a different component' };
    }
    const haveInCell = cur ? cur.qty : 0;
    const needed = ghost.qty - haveInCell;
    if (needed <= 0) return { ok: false, reason: 'Cell already satisfied' };

    const invIdx = factory.workbenchSlots.findIndex(
        s => s && !isMachineItem(s) && s.systemId === ghost.systemId && s.stageId === ghost.stageId && s.qty > 0
    );
    if (invIdx < 0) {
        const sys = findSystem(ghost.systemId);
        const st = MATERIAL_STAGES.find(m => m.id === ghost.stageId);
        return { ok: false, reason: `Need ${sys ? sys.metalName : ''} ${st ? st.label : ghost.stageId} in Inventory` };
    }
    return placeInventoryItemOnWorkbench(factory, invIdx, gridIdx, needed);
}

export function matchCraftingWorkbench(factory, preferredMachineId = null) {
    if (!factory) return null;
    ensureCraftGrid(factory);
    const cols = FACTORY_CONFIG.craftCols;
    const rows = FACTORY_CONFIG.craftRows;

    let minR = rows;
    let maxR = -1;
    let minC = cols;
    let maxC = -1;
    let nonEmptyCount = 0;

    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            const cell = factory.craftGrid[r * cols + c];
            if (cell && cell.qty > 0) {
                nonEmptyCount += 1;
                if (r < minR) minR = r;
                if (r > maxR) maxR = r;
                if (c < minC) minC = c;
                if (c > maxC) maxC = c;
            }
        }
    }
    if (nonEmptyCount === 0) return null;

    const machinesOrdered = [];
    if (preferredMachineId) {
        const pref = findMachine(preferredMachineId);
        if (pref) machinesOrdered.push(pref);
    }
    for (const m of FACTORY_MACHINES) {
        if (m.id !== preferredMachineId) machinesOrdered.push(m);
    }

    for (const m of machinesOrdered) {
        const curTier = factory.machines?.[m.id] || 1;
        const bp = getMachineBlueprint(m.id, curTier);
        if (nonEmptyCount !== bp.cells.length) continue;

        const spanR = maxR - minR + 1;
        const spanC = maxC - minC + 1;
        if (spanR > bp.rows || spanC > bp.cols) continue;

        const drMin = Math.max(0, maxR - bp.rows + 1);
        const drMax = Math.min(rows - bp.rows, minR);
        const dcMin = Math.max(0, maxC - bp.cols + 1);
        const dcMax = Math.min(cols - bp.cols, minC);

        for (let dr = drMin; dr <= drMax; dr++) {
            for (let dc = dcMin; dc <= dcMax; dc++) {
                let matched = true;
                for (let r = 0; r < bp.rows && matched; r++) {
                    for (let c = 0; c < bp.cols; c++) {
                        const req = bp.grid[r][c];
                        const placed = factory.craftGrid[(r + dr) * cols + (c + dc)];
                        if (!craftCellMatchesRequirement(placed, req)) {
                            matched = false;
                            break;
                        }
                    }
                }
                if (matched) {
                    return {
                        machineId: m.id,
                        machine: m,
                        blueprint: bp,
                        offset: { dr, dc }
                    };
                }
            }
        }
    }
    return null;
}

export function produceFromCraftingWorkbench(factory, preferredMachineId = null) {
    const match = matchCraftingWorkbench(factory, preferredMachineId);
    if (!match) {
        return { ok: false, reason: 'Placed components do not match any machine blueprint' };
    }
    const cols = FACTORY_CONFIG.craftCols;
    const { blueprint, offset } = match;
    for (const req of blueprint.cells) {
        const idx = (req.r + offset.dr) * cols + (req.c + offset.dc);
        const cell = factory.craftGrid[idx];
        if (cell) {
            cell.qty -= req.qty;
            if (cell.qty <= 0) {
                factory.craftGrid[idx] = null;
            }
        }
    }
    const targetTier = blueprint.targetTier;
    const added = addMachineItemToInventory(factory, match.machineId, targetTier, 1);
    clearCraftGhost(factory);
    syncWorkbenchTotals(factory);
    return {
        ok: added,
        machineId: match.machineId,
        machine: match.machine,
        targetTier,
        reason: added ? '' : 'Inventory is full'
    };
}

function consumeLoadedBatchAndProduce(factory, machine, job) {
    const sysId = job.systemId;
    const tier = Number.isFinite(job.tier) ? job.tier : null;
    for (const [mat, req] of Object.entries(machine.inputs)) {
        job.loaded[mat] = Math.max(0, (job.loaded[mat] || 0) - req);
    }
    if (machine.outputShape) {
        addMaterialToWorkbench(factory, sysId, machine.outputShape, 1, { tier });
    } else if (machine.outputs) {
        for (const [outMat, gain] of Object.entries(machine.outputs)) {
            addMaterialToWorkbench(factory, sysId, outMat, gain, { tier });
        }
    }
}

function loadShuttleFromPlanet(pDef, pState) {
    const cargoCap = planetCargoCap(pDef, pState);
    const totalAvail = planetTotalBuffer(pState);
    pState.shipCargo = {};
    if (totalAvail <= 0.01) return;

    const takeRatio = Math.min(1, cargoCap / totalAvail);
    for (const o of pDef.ores) {
        const avail = pState.buffer[o.id] || 0;
        if (avail <= 0) continue;
        const load = avail * takeRatio;
        pState.buffer[o.id] = Math.max(0, avail - load);
        pState.shipCargo[o.id] = (pState.shipCargo[o.id] || 0) + load;
    }
}

function unloadShuttleAtMothership(factory, pState) {
    let delivered = false;
    if (!factory.rawRemainders) factory.rawRemainders = emptyMaterialMap();
    for (const [oreId, qty] of Object.entries(pState.shipCargo || {})) {
        if (!qty || qty <= 0) continue;
        const ore = findOre(oreId);
        if (!ore) continue;
        factory.ores[oreId] = (factory.ores[oreId] || 0) + qty;
        factory.rawRemainders[ore.family] = (factory.rawRemainders[ore.family] || 0) + qty * ore.refineRatio;
        const whole = Math.floor(factory.rawRemainders[ore.family]);
        if (whole >= 1) {
            factory.rawRemainders[ore.family] -= whole;
            addMaterialToWorkbench(factory, ore.family, 'raw', whole, { oreId: ore.id, tier: ore.tier });
        }
        delivered = true;
    }
    pState.shipCargo = {};
    return delivered;
}

export function stepFactorySimulation(factory, dt) {
    let changed = false;
    let jobProgressed = false;
    let jobCompleted = false;

    // 1. 50-Planet Mine & Mothership Shuttles (feeds uncapped raw ore into Workbench)
    for (const pDef of GALAXY_PLANETS) {
        const pState = factory.planets?.[pDef.id];
        if (!pState || !pState.unlocked) continue;

        const rate = planetMineRate(pDef, pState);
        const bufCap = planetBufferCap(pDef, pState);
        const bufTotal = planetTotalBuffer(pState);
        const room = Math.max(0, bufCap - bufTotal);
        if (room > 0 && rate > 0) {
            const totalGain = Math.min(room, rate * dt);
            for (const o of pDef.ores) {
                const share = totalGain * (o.weight / 100);
                pState.buffer[o.id] = (pState.buffer[o.id] || 0) + share;
            }
        }

        const speed = planetShipSpeed(pDef, pState);
        const progressStep = (speed / Math.max(0.2, pDef.distanceAU)) * dt;
        let remStep = progressStep;
        let safety = 0;

        while (remStep > 0 && safety < 6) {
            safety += 1;
            if (pState.shipDir === 1) {
                const distToPlanet = 1 - pState.shipProgress;
                if (remStep >= distToPlanet) {
                    remStep -= distToPlanet;
                    pState.shipProgress = 1;
                    loadShuttleFromPlanet(pDef, pState);
                    pState.shipDir = -1;
                } else {
                    pState.shipProgress += remStep;
                    remStep = 0;
                }
            } else {
                const distToHome = pState.shipProgress;
                if (remStep >= distToHome) {
                    remStep -= distToHome;
                    pState.shipProgress = 0;
                    if (unloadShuttleAtMothership(factory, pState)) {
                        changed = true;
                    }
                    pState.shipDir = 1;
                } else {
                    pState.shipProgress -= remStep;
                    remStep = 0;
                }
            }
        }
    }

    // 2. Manual Machine Jobs (only runs items explicitly dragged in by the player)
    if (factory.jobs) {
        for (const m of FACTORY_MACHINES) {
            const job = factory.jobs[m.id];
            if (!job) continue;

            const cycleSec = machineCycleTime(factory, m);
            let batches = jobBatchesPossible(m, job);
            if (batches <= 0) {
                job.elapsed = 0;
                continue;
            }

            job.elapsed = (job.elapsed || 0) + dt;
            jobProgressed = true;

            let safety = 0;
            while (batches > 0 && job.elapsed >= cycleSec && safety < 25) {
                safety += 1;
                job.elapsed -= cycleSec;
                consumeLoadedBatchAndProduce(factory, m, job);
                changed = true;
                jobCompleted = true;
                batches = jobBatchesPossible(m, job);
            }

            const remainingItems = Object.values(job.loaded || {}).reduce((acc, n) => acc + Math.max(0, n || 0), 0);
            if (remainingItems <= 0) {
                factory.jobs[m.id] = null;
            } else if (batches <= 0) {
                job.elapsed = 0;
            }
        }
    }

    return { changed, jobProgressed, jobCompleted };
}

export function consumeNextFactoryShot() {
    return null;
}
