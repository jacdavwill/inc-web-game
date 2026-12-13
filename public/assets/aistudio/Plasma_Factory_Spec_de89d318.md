# Plasma Factory: Feature Spec

Handoff brief for the AI implementing the factory layer in the wall-defense game (written 2026-12-13). Items marked **Decided** come from the designer. Items marked **Proposed** are defaults to implement but keep easy to change. All numbers are first-pass placeholders for tuning.

## Overview

The player runs a production area that turns stellar energy from six outer star systems into colored geometric plasma components. Components go into saved templates, the factory builds finished projectiles to a template, and the wall consumes one finished projectile per shot. When stock runs out, the wall fires basic shots at the home star's tier, so the game is always playable and the factory is always upside.

The existing game is a mobile and web incremental-upgrade game where the player defends a wall against incoming enemies. Read the existing code first, fit the new systems into its currencies, upgrade screens and damage formulas, and ask before changing existing progression.

## Core loop (Decided)

1. The player taps energy from outer star systems (six systems arranged in a hexagon around the home system).
2. Production machines process that raw stellar energy into plasma components: triangles, squares and hexagons, each colored by the system it came from.
3. The player fills a template (a grid of slots that accept shapes) with components and saves it as a blueprint.
4. The factory builds finished projectiles to the blueprint and stocks them in a magazine.
5. The wall fires one finished projectile per shot. Components are consumed per shot.
6. If the magazine is empty, the wall fires a basic shot at the home star's tier.

The home system's star tier is the base tier for all projectiles. Components from other systems add damage bonuses and effects on top of it.

## Star systems

Six outer systems, each yielding one raw energy type. Names, colors and numbers are Proposed.

| System | Color | Boosted stat | Bonus | Cost multiplier | Signature effect |
| --- | --- | --- | --- | --- | --- |
| Red dwarf | Red | Damage | +1 | 1.0 | Burn (damage over time) |
| Blue giant | Blue | Damage | +3 | 1.5 | Raw power |
| Pulsar | Yellow | Rate | +2 | 1.5 | Chance to chain |
| Neutron star | White | Pierce | +2 | 2.0 | Armor break |
| Nebula | Purple | Area | +2 | 2.0 | Spread |
| Black hole | Black | Control | +2 | 3.0 | Slow and pull |

Harvesting (Proposed): energy flows into the factory at a steady rate per tapped system. Distant or exotic systems pay more but cost more or take longer. Adjacent systems on the hexagon may give a small bonus when both are tapped.

## Factory and machines (Decided: modeled on the Perfect Tower 2 factory)

- Machines process items into other items and come in tiers. Higher-tier machines are faster. Reference formula from that game: processing time = base time x 2^(tier - 1) speed multiplier, so tier 1 = 1x, tier 2 = 2x, tier 3 = 4x, up to tier 10.
- Upgrading the factory itself unlocks more inventory slots, larger templates and new recipes.
- Machine chain (Proposed names): Collector, Condenser, Compressor, Shaper. Raw energy becomes plasma gas, then dense plasma, then shaped components.
- Production keeps running between waves. Whether it also runs offline is an open question.

## Components

Three shapes times six colors gives 18 component types. Shape sets the role and color (system) sets the element. All values below are Proposed.

Shape base stats and cost:

| Shape | Damage | Rate | Pierce | Area | Control | Base cost |
| --- | --- | --- | --- | --- | --- | --- |
| Triangle | 2 | 0 | 1 | 0 | 0 | 2 |
| Square | 1 | 1 | 0 | 0 | 1 | 3 |
| Hexagon | 0 | 1 | 0 | 2 | 0 | 4 |

Component stat = shape base stat, plus the system's bonus if the component's color boosts that stat. Component cost = shape base cost x system cost multiplier. Resulting values:

| Component | Damage | Rate | Pierce | Area | Control | Cost |
| --- | --- | --- | --- | --- | --- | --- |
| Red triangle | 3 | 0 | 1 | 0 | 0 | 2 |
| Red square | 2 | 1 | 0 | 0 | 1 | 3 |
| Red hexagon | 1 | 1 | 0 | 2 | 0 | 4 |
| Blue triangle | 5 | 0 | 1 | 0 | 0 | 3 |
| Blue square | 4 | 1 | 0 | 0 | 1 | 4.5 |
| Blue hexagon | 3 | 1 | 0 | 2 | 0 | 6 |
| Yellow triangle | 2 | 2 | 1 | 0 | 0 | 3 |
| Yellow square | 1 | 3 | 0 | 0 | 1 | 4.5 |
| Yellow hexagon | 0 | 3 | 0 | 2 | 0 | 6 |
| White triangle | 2 | 0 | 3 | 0 | 0 | 4 |
| White square | 1 | 1 | 2 | 0 | 1 | 6 |
| White hexagon | 0 | 1 | 2 | 2 | 0 | 8 |
| Purple triangle | 2 | 0 | 1 | 2 | 0 | 4 |
| Purple square | 1 | 1 | 0 | 2 | 1 | 6 |
| Purple hexagon | 0 | 1 | 0 | 4 | 0 | 8 |
| Black triangle | 2 | 0 | 1 | 0 | 2 | 6 |
| Black square | 1 | 1 | 0 | 0 | 3 | 9 |
| Black hexagon | 0 | 1 | 0 | 2 | 2 | 12 |

Store the shape table and the system table as data, and compute component stats from them, so balancing never requires code changes.

## Templates and blueprints

**Decided**

- A template is a grid of slots, each accepting a specific shape (triangle, square or hexagon). Templates can be all one shape or a mix. Larger templates unlock with factory tier.
- Filling a template with components produces one finished projectile type. The player saves the filled template as a blueprint, and the factory builds that product on repeat.
- Version 1 uses counts only: the number of each shape and color in the template matters, not where they sit. Positional bonuses and component interactions come later.

**Version 1 stat formula (Proposed)**

1. For each component type in the template, effective count = count ^ 0.8. This is the diminishing-returns exponent; keep it configurable (1 = no diminishing returns, lower = harsher).
2. Projectile stat total = sum over component types of (effective count x that component's stat), for each of Damage, Rate, Pierce, Area and Control.
3. Cost per projectile = sum of (effective count x component cost).

**Data model for future positional bonuses**

Store a blueprint as an ordered list of slots, each holding a shape and a color (or empty), plus the template id. Version 1 reads only the counts from that list. Later versions can read slot positions, neighbors and color interactions without a data migration.

## Wall and combat integration

**Decided**

- Finished projectiles are consumed one per shot.
- When the wall has none of the specified blueprint left, it falls back to basic shots at the home star's tier. The player can always play, and good factory setups give excellent benefits.

**Proposed**

- The factory stocks finished projectiles in a magazine with an upgradable capacity, so stock can build up between waves.
- The player can keep several blueprints and rank them by priority. The wall fires the highest-priority blueprint that still has stock, then falls through to the basic shot.
- Map the five stat totals to projectile behavior: Damage to hit damage, Rate to fire speed, Pierce to enemies passed through and armor ignored, Area to splash radius, Control to slow strength and pull. Scale them relative to the existing game's damage and fire-rate numbers so a good blueprint is clearly stronger than the basic shot but not game-breaking.
- A signature effect (burn, chain, armor break, spread, slow and pull) is active when the template contains at least one component of that system, and its strength grows with that system's effective count.
- Basic shots must stay viable early. If they are too weak the fallback feels punishing, and if they are too strong the factory feels optional.

## Decided, proposed and open

| Topic | Status | Detail |
| --- | --- | --- |
| Home star tier is the base for all projectiles | Decided | Other systems add bonuses and effects on top |
| Six outer systems in a hexagon around home | Decided | Each gives one raw stellar energy |
| Factory modeled on Perfect Tower 2 | Decided | Higher-tier machines, components crafted from refined materials |
| Shape components in system colors | Decided | Triangle, square, hexagon; each color and shape has slightly different effects |
| Templates filled with components | Decided | The filled template is the projectile the wall fires |
| Components consumed per shot | Decided | Saved templates are built on repeat by the factory |
| Fallback to basic home-tier shots | Decided | Always playable |
| Version 1 uses counts only | Decided | Positions and interactions later |
| All stat numbers, system colors and effects | Proposed | Tune freely |
| Machine chain names, magazine, blueprint priority | Proposed | Implement but keep adjustable |
| Harvesting is active (piloted) or passive (queued) | Open | Ask the designer |
| How many firing slots the wall has | Open | One shared, or one per wall segment |
| Whether production runs offline | Open | Ask the designer |
| Home star upgrades that raise the base tier | Open | Idea only, not confirmed |

## Suggested build order

1. Data: shape table, system table, component stat calculation and the effective-count formula, all config-driven.
2. Factory: energy sources per system, machine tiers and production queues that output components.
3. Blueprints: template UI, count-based stat preview, save and load.
4. Production: blueprint build jobs, magazine stock and capacity.
5. Combat: consume stock per shot, fallback to the basic shot, apply stat totals and signature effects.
6. Balance pass against the existing progression curve.

If anything here conflicts with how the existing game works, keep the Decided items, adapt the Proposed ones to fit, and flag the conflict rather than guessing.
