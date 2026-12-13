// ==========================================================================
// PLASMA FACTORY — Data tables, machine simulation, blueprints & magazine
// ==========================================================================

export const FACTORY_CONFIG = {
    diminishingExponent: 0.8,
    homeStarTier: 1,
    maxMachineTier: 10,
    maxFactoryTier: 5,
    baseMagazineCap: 40,
    magazineCapStep: 25,
    roundsPerAssembly: 6,
    adjacentHexBonus: 0.15,
    rawHarvestBasePerSec: 2.2
};

// Six outer star systems arranged in a hexagon around Home (index 0..5).
export const STAR_SYSTEMS = [
    {
        id: 'red',
        name: 'Red Dwarf',
        colorName: 'Red',
        color: '#ff4252',
        glow: 'rgba(255, 66, 82, 0.55)',
        boostedStat: 'damage',
        bonus: 1,
        costMult: 1.0,
        unlockCost: 0,
        harvestMult: 1.0,
        signature: 'burn',
        signatureName: 'Burn',
        signatureDesc: 'Ignites targets for burn damage over time.'
    },
    {
        id: 'blue',
        name: 'Blue Giant',
        colorName: 'Blue',
        color: '#3898ff',
        glow: 'rgba(56, 152, 255, 0.55)',
        boostedStat: 'damage',
        bonus: 3,
        costMult: 1.5,
        unlockCost: 40,
        harvestMult: 0.9,
        signature: 'power',
        signatureName: 'Raw Power',
        signatureDesc: 'Amplifies direct hit impact damage.'
    },
    {
        id: 'yellow',
        name: 'Pulsar',
        colorName: 'Yellow',
        color: '#ffe14d',
        glow: 'rgba(255, 225, 77, 0.55)',
        boostedStat: 'rate',
        bonus: 2,
        costMult: 1.5,
        unlockCost: 65,
        harvestMult: 0.9,
        signature: 'chain',
        signatureName: 'Chain Arc',
        signatureDesc: 'Chance on hit to arc lightning to nearby foes.'
    },
    {
        id: 'white',
        name: 'Neutron Star',
        colorName: 'White',
        color: '#eaf9ff',
        glow: 'rgba(234, 249, 255, 0.55)',
        boostedStat: 'pierce',
        bonus: 2,
        costMult: 2.0,
        unlockCost: 110,
        harvestMult: 0.8,
        signature: 'armorBreak',
        signatureName: 'Armor Break',
        signatureDesc: 'Shreds enemy shields and makes targets take extra damage.'
    },
    {
        id: 'purple',
        name: 'Nebula',
        colorName: 'Purple',
        color: '#b86bff',
        glow: 'rgba(184, 107, 255, 0.55)',
        boostedStat: 'area',
        bonus: 2,
        costMult: 2.0,
        unlockCost: 160,
        harvestMult: 0.8,
        signature: 'spread',
        signatureName: 'Spread',
        signatureDesc: 'Splits on hit into secondary plasma fragments.'
    },
    {
        id: 'black',
        name: 'Black Hole',
        colorName: 'Black',
        color: '#a855f7',
        fillHex: '#120e1e',
        glow: 'rgba(168, 85, 247, 0.65)',
        boostedStat: 'control',
        bonus: 2,
        costMult: 3.0,
        unlockCost: 250,
        harvestMult: 0.7,
        signature: 'gravity',
        signatureName: 'Slow & Pull',
        signatureDesc: 'Creates a gravity pulse that slows and pulls enemies inward.'
    }
];

export const COMPONENT_SHAPES = [
    {
        id: 'triangle',
        name: 'Triangle',
        symbol: '▲',
        stats: { damage: 2, rate: 0, pierce: 1, area: 0, control: 0 },
        baseCost: 2
    },
    {
        id: 'square',
        name: 'Square',
        symbol: '■',
        stats: { damage: 1, rate: 1, pierce: 0, area: 0, control: 1 },
        baseCost: 3
    },
    {
        id: 'hexagon',
        name: 'Hexagon',
        symbol: '⬡',
        stats: { damage: 0, rate: 1, pierce: 0, area: 2, control: 0 },
        baseCost: 4
    }
];

export const FACTORY_MACHINES = [
    {
        id: 'collector',
        name: 'Collector',
        stage: 'Stage 1',
        desc: 'Harvests raw stellar energy from all tapped outer star systems.',
        baseTime: 1.0,
        baseCost: 25,
        costMult: 2.2
    },
    {
        id: 'condenser',
        name: 'Condenser',
        stage: 'Stage 2',
        desc: 'Refines 2 Raw Energy into 1 Plasma Gas.',
        baseTime: 1.4,
        baseCost: 35,
        costMult: 2.2
    },
    {
        id: 'compressor',
        name: 'Compressor',
        stage: 'Stage 3',
        desc: 'Compresses 2 Plasma Gas into 1 Dense Plasma.',
        baseTime: 1.8,
        baseCost: 45,
        costMult: 2.2
    },
    {
        id: 'shaper',
        name: 'Shaper',
        stage: 'Stage 4',
        desc: 'Forges Dense Plasma into geometric Triangle, Square, and Hexagon components.',
        baseTime: 2.0,
        baseCost: 60,
        costMult: 2.25
    }
];

export const FACTORY_TEMPLATES = [
    {
        id: 'triad',
        name: 'Triad Core',
        minFactoryTier: 1,
        slots: ['triangle', 'square', 'hexagon']
    },
    {
        id: 'lance',
        name: 'Tri-Lance',
        minFactoryTier: 1,
        slots: ['triangle', 'triangle', 'triangle']
    },
    {
        id: 'quad',
        name: 'Quad Matrix',
        minFactoryTier: 2,
        slots: ['triangle', 'triangle', 'square', 'hexagon']
    },
    {
        id: 'hex6',
        name: 'Hex Reactor',
        minFactoryTier: 3,
        slots: ['triangle', 'triangle', 'square', 'square', 'hexagon', 'hexagon']
    },
    {
        id: 'octo8',
        name: 'Bastion Array',
        minFactoryTier: 4,
        slots: ['triangle', 'triangle', 'triangle', 'square', 'square', 'hexagon', 'hexagon', 'hexagon']
    },
    {
        id: 'apex9',
        name: 'Apex Prism',
        minFactoryTier: 5,
        slots: ['triangle', 'triangle', 'triangle', 'square', 'square', 'square', 'hexagon', 'hexagon', 'hexagon']
    }
];

export function findSystem(id) {
    return STAR_SYSTEMS.find(s => s.id === id) || null;
}

export function findShape(id) {
    return COMPONENT_SHAPES.find(s => s.id === id) || null;
}

export function findTemplate(id) {
    return FACTORY_TEMPLATES.find(t => t.id === id) || FACTORY_TEMPLATES[0];
}

export function componentKey(shapeId, systemId) {
    return `${systemId}_${shapeId}`;
}

// Compute component stats and cost dynamically from shape & system tables.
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
    return Math.pow(2, Math.max(0, tier - 1));
}

export function machineUpgradeCost(machine, currentTier) {
    if (currentTier >= FACTORY_CONFIG.maxMachineTier) return Infinity;
    return Math.round(machine.baseCost * Math.pow(machine.costMult, currentTier - 1));
}

export function factoryTierUpgradeCost(currentTier) {
    if (currentTier >= FACTORY_CONFIG.maxFactoryTier) return Infinity;
    const costs = [0, 120, 320, 800, 2000];
    return costs[currentTier] || 2000;
}

export function magazineUpgradeCost(magLevel) {
    return Math.round(45 * Math.pow(1.65, magLevel));
}

export function maxInventoryPerComponent(factoryTier) {
    return 25 + (factoryTier - 1) * 20;
}

export function maxBlueprintCount(factoryTier) {
    return Math.min(5, 1 + factoryTier);
}

export function maxMagazineCapacity(factory) {
    return FACTORY_CONFIG.baseMagazineCap
        + (factory.tier - 1) * 15
        + (factory.magLevel || 0) * FACTORY_CONFIG.magazineCapStep;
}

export function adjacentTappedCount(factory, systemIndex) {
    const left = STAR_SYSTEMS[(systemIndex + STAR_SYSTEMS.length - 1) % STAR_SYSTEMS.length];
    const right = STAR_SYSTEMS[(systemIndex + 1) % STAR_SYSTEMS.length];
    let adj = 0;
    if (factory.systems[left.id]?.tapped) adj += 1;
    if (factory.systems[right.id]?.tapped) adj += 1;
    return adj;
}

export function systemHarvestRate(factory, systemIndex) {
    const sys = STAR_SYSTEMS[systemIndex];
    const st = factory.systems[sys.id];
    if (!st || !st.tapped) return 0;
    const collectorTier = factory.machines.collector || 1;
    const speed = machineSpeedMultiplier(collectorTier);
    const adjBonus = 1 + adjacentTappedCount(factory, systemIndex) * FACTORY_CONFIG.adjacentHexBonus;
    return FACTORY_CONFIG.rawHarvestBasePerSec * sys.harvestMult * speed * adjBonus;
}

// Compute Version-1 count-based blueprint stats & signature effects.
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

export function defaultFactoryState() {
    const systems = {};
    const raw = {};
    const gas = {};
    const dense = {};

    for (const sys of STAR_SYSTEMS) {
        const startTapped = sys.id === 'red';
        systems[sys.id] = { unlocked: startTapped, tapped: startTapped };
        raw[sys.id] = startTapped ? 10 : 0;
        gas[sys.id] = startTapped ? 4 : 0;
        dense[sys.id] = startTapped ? 4 : 0;
    }

    const components = {};
    for (const sys of STAR_SYSTEMS) {
        for (const sh of COMPONENT_SHAPES) {
            components[componentKey(sh.id, sys.id)] = 0;
        }
    }
    // Starter components so players can assemble a blueprint right away.
    components.red_triangle = 3;
    components.red_square = 2;
    components.red_hexagon = 2;

    return {
        tier: 1,
        magLevel: 0,
        autoCraft: true,
        systems,
        machines: {
            collector: 1,
            condenser: 1,
            compressor: 1,
            shaper: 1
        },
        timers: {
            condenser: 0,
            compressor: 0,
            shaper: 0,
            assembler: 0
        },
        cursorSystem: {
            condenser: 0,
            compressor: 0
        },
        raw,
        gas,
        dense,
        components,
        manualCraftQueue: [],
        blueprints: [],
        nextBpSeq: 1
    };
}

export function sanitizeFactoryState(saved) {
    const fresh = defaultFactoryState();
    if (!saved || typeof saved !== 'object') return fresh;

    if (Number.isFinite(saved.tier)) {
        fresh.tier = Math.max(1, Math.min(FACTORY_CONFIG.maxFactoryTier, Math.floor(saved.tier)));
    }
    if (Number.isFinite(saved.magLevel)) {
        fresh.magLevel = Math.max(0, Math.min(50, Math.floor(saved.magLevel)));
    }
    if (typeof saved.autoCraft === 'boolean') {
        fresh.autoCraft = saved.autoCraft;
    }
    if (Number.isFinite(saved.nextBpSeq)) {
        fresh.nextBpSeq = Math.max(1, Math.floor(saved.nextBpSeq));
    }

    for (const sys of STAR_SYSTEMS) {
        const s = saved.systems && saved.systems[sys.id];
        if (s && typeof s === 'object') {
            const unlocked = sys.unlockCost === 0 ? true : Boolean(s.unlocked);
            fresh.systems[sys.id] = {
                unlocked,
                tapped: unlocked && Boolean(s.tapped)
            };
        }
        if (saved.raw && Number.isFinite(saved.raw[sys.id])) fresh.raw[sys.id] = Math.max(0, saved.raw[sys.id]);
        if (saved.gas && Number.isFinite(saved.gas[sys.id])) fresh.gas[sys.id] = Math.max(0, saved.gas[sys.id]);
        if (saved.dense && Number.isFinite(saved.dense[sys.id])) fresh.dense[sys.id] = Math.max(0, saved.dense[sys.id]);
    }

    for (const m of FACTORY_MACHINES) {
        const t = saved.machines && saved.machines[m.id];
        if (Number.isFinite(t)) {
            fresh.machines[m.id] = Math.max(1, Math.min(FACTORY_CONFIG.maxMachineTier, Math.floor(t)));
        }
    }

    const invCap = maxInventoryPerComponent(fresh.tier);
    for (const key of Object.keys(fresh.components)) {
        const v = saved.components && saved.components[key];
        if (Number.isFinite(v)) {
            fresh.components[key] = Math.max(0, Math.min(invCap, Math.floor(v)));
        }
    }

    if (Array.isArray(saved.blueprints)) {
        const maxBps = maxBlueprintCount(fresh.tier);
        fresh.blueprints = saved.blueprints
            .filter(bp => bp && typeof bp === 'object' && Array.isArray(bp.slots))
            .slice(0, maxBps)
            .map((bp, idx) => {
                const tpl = findTemplate(bp.templateId);
                const cleanSlots = tpl.slots.map((reqShape, sIdx) => {
                    const slot = bp.slots[sIdx];
                    if (slot && typeof slot === 'object' && findSystem(slot.system)) {
                        return { shape: reqShape, system: slot.system };
                    }
                    return null;
                });
                return {
                    id: typeof bp.id === 'string' ? bp.id : `bp_${idx + 1}`,
                    name: typeof bp.name === 'string' && bp.name.trim() ? bp.name.trim().slice(0, 24) : `${tpl.name} #${idx + 1}`,
                    templateId: tpl.id,
                    slots: cleanSlots,
                    stock: Number.isFinite(bp.stock) ? Math.max(0, Math.floor(bp.stock)) : 0
                };
            });
    }

    if (Array.isArray(saved.manualCraftQueue)) {
        fresh.manualCraftQueue = saved.manualCraftQueue
            .filter(item => item && findShape(item.shape) && findSystem(item.system))
            .slice(0, 20)
            .map(item => ({ shape: item.shape, system: item.system }));
    }

    return fresh;
}

export function totalMagazineStock(factory) {
    let total = 0;
    for (const bp of factory.blueprints) {
        total += Math.max(0, bp.stock || 0);
    }
    return total;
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

function pickAutoCraftTarget(factory) {
    const invCap = maxInventoryPerComponent(factory.tier);
    // Prioritize missing components for saved blueprints in priority order.
    for (const bp of factory.blueprints) {
        const needed = {};
        for (const s of bp.slots) {
            if (!s || !s.shape || !s.system) continue;
            const k = componentKey(s.shape, s.system);
            needed[k] = (needed[k] || 0) + 1;
        }
        // Find the component where inventory is furthest behind needed (or < needed * 3)
        let best = null;
        let bestDeficit = -Infinity;
        for (const [k, req] of Object.entries(needed)) {
            const [system, shape] = k.split('_');
            const def = getComponentDef(shape, system);
            if (!def) continue;
            const have = factory.components[k] || 0;
            if (have >= invCap) continue;
            if ((factory.dense[system] || 0) < def.cost) continue;
            const targetBuffer = req * 3;
            const deficit = targetBuffer - have;
            if (deficit > 0 && deficit > bestDeficit) {
                bestDeficit = deficit;
                best = { shape, system, def };
            }
        }
        if (best) return best;
    }
    return null;
}

export function stepFactorySimulation(factory, dt) {
    let changed = false;
    const rawCap = 60 + factory.tier * 30;
    const gasCap = 50 + factory.tier * 25;
    const denseCap = 45 + factory.tier * 25;
    const invCap = maxInventoryPerComponent(factory.tier);

    // 1. Collector: continuous stellar energy harvest from tapped outer systems
    for (let i = 0; i < STAR_SYSTEMS.length; i++) {
        const sys = STAR_SYSTEMS[i];
        const rate = systemHarvestRate(factory, i);
        if (rate > 0 && factory.raw[sys.id] < rawCap) {
            factory.raw[sys.id] = Math.min(rawCap, factory.raw[sys.id] + rate * dt);
        }
    }

    // 2. Condenser: 2 Raw Energy -> 1 Plasma Gas (round-robin across systems)
    const condenserDef = FACTORY_MACHINES[1];
    const condenserInterval = condenserDef.baseTime / machineSpeedMultiplier(factory.machines.condenser || 1);
    factory.timers.condenser += dt;
    let condenserLoops = 0;
    while (factory.timers.condenser >= condenserInterval && condenserLoops < 12) {
        factory.timers.condenser -= condenserInterval;
        condenserLoops += 1;
        let processed = false;
        for (let offset = 0; offset < STAR_SYSTEMS.length; offset++) {
            const idx = (factory.cursorSystem.condenser + offset) % STAR_SYSTEMS.length;
            const sysId = STAR_SYSTEMS[idx].id;
            if ((factory.raw[sysId] || 0) >= 2 && (factory.gas[sysId] || 0) < gasCap) {
                factory.raw[sysId] -= 2;
                factory.gas[sysId] += 1;
                factory.cursorSystem.condenser = (idx + 1) % STAR_SYSTEMS.length;
                processed = true;
                changed = true;
                break;
            }
        }
        if (!processed) {
            factory.timers.condenser = Math.min(factory.timers.condenser, condenserInterval);
            break;
        }
    }

    // 3. Compressor: 2 Plasma Gas -> 1 Dense Plasma
    const compressorDef = FACTORY_MACHINES[2];
    const compressorInterval = compressorDef.baseTime / machineSpeedMultiplier(factory.machines.compressor || 1);
    factory.timers.compressor += dt;
    let compressorLoops = 0;
    while (factory.timers.compressor >= compressorInterval && compressorLoops < 12) {
        factory.timers.compressor -= compressorInterval;
        compressorLoops += 1;
        let processed = false;
        for (let offset = 0; offset < STAR_SYSTEMS.length; offset++) {
            const idx = (factory.cursorSystem.compressor + offset) % STAR_SYSTEMS.length;
            const sysId = STAR_SYSTEMS[idx].id;
            if ((factory.gas[sysId] || 0) >= 2 && (factory.dense[sysId] || 0) < denseCap) {
                factory.gas[sysId] -= 2;
                factory.dense[sysId] += 1;
                factory.cursorSystem.compressor = (idx + 1) % STAR_SYSTEMS.length;
                processed = true;
                changed = true;
                break;
            }
        }
        if (!processed) {
            factory.timers.compressor = Math.min(factory.timers.compressor, compressorInterval);
            break;
        }
    }

    // 4. Shaper: Dense Plasma -> Components (manual queue first, then blueprint auto-craft)
    const shaperDef = FACTORY_MACHINES[3];
    const shaperInterval = shaperDef.baseTime / machineSpeedMultiplier(factory.machines.shaper || 1);
    factory.timers.shaper += dt;
    let shaperLoops = 0;
    while (factory.timers.shaper >= shaperInterval && shaperLoops < 10) {
        shaperLoops += 1;
        let job = null;
        let fromQueue = false;

        if (factory.manualCraftQueue.length > 0) {
            const head = factory.manualCraftQueue[0];
            const def = getComponentDef(head.shape, head.system);
            if (def && (factory.dense[head.system] || 0) >= def.cost && (factory.components[def.key] || 0) < invCap) {
                job = { shape: head.shape, system: head.system, def };
                fromQueue = true;
            }
        }
        if (!job && factory.autoCraft) {
            job = pickAutoCraftTarget(factory);
        }

        if (!job) {
            factory.timers.shaper = Math.min(factory.timers.shaper, shaperInterval);
            break;
        }

        factory.timers.shaper -= shaperInterval;
        factory.dense[job.system] -= job.def.cost;
        factory.components[job.def.key] = Math.min(invCap, (factory.components[job.def.key] || 0) + 1);
        if (fromQueue) {
            factory.manualCraftQueue.shift();
        }
        changed = true;
    }

    // 5. Blueprint Assembler: crafts finished projectiles into the Magazine in priority order
    const magCap = maxMagazineCapacity(factory);
    const assembleInterval = 1.1 / Math.sqrt(machineSpeedMultiplier(factory.machines.shaper || 1));
    factory.timers.assembler += dt;
    let assembleLoops = 0;
    while (factory.timers.assembler >= assembleInterval && assembleLoops < 6) {
        assembleLoops += 1;
        const currentTotal = totalMagazineStock(factory);
        if (currentTotal >= magCap) {
            factory.timers.assembler = Math.min(factory.timers.assembler, assembleInterval);
            break;
        }

        let targetBp = null;
        for (const bp of factory.blueprints) {
            if (canAssembleBlueprint(factory, bp)) {
                targetBp = bp;
                break;
            }
        }
        if (!targetBp) {
            factory.timers.assembler = Math.min(factory.timers.assembler, assembleInterval);
            break;
        }

        factory.timers.assembler -= assembleInterval;
        for (const s of targetBp.slots) {
            if (!s || !s.shape || !s.system) continue;
            const k = componentKey(s.shape, s.system);
            factory.components[k] = Math.max(0, (factory.components[k] || 0) - 1);
        }
        const room = Math.max(0, magCap - currentTotal);
        const added = Math.min(room, FACTORY_CONFIG.roundsPerAssembly);
        targetBp.stock = (targetBp.stock || 0) + added;
        changed = true;
    }

    return changed;
}

export function consumeNextFactoryShot(factory) {
    if (!factory || !Array.isArray(factory.blueprints)) return null;
    for (const bp of factory.blueprints) {
        if ((bp.stock || 0) > 0) {
            const computed = computeBlueprintStats(bp.slots);
            if (computed.filledCount > 0) {
                bp.stock -= 1;
                return {
                    blueprint: bp,
                    computed
                };
            }
        }
    }
    return null;
}
