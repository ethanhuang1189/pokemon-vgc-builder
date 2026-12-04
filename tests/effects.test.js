import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { formatFor, slotWith } from './helpers.js';
import { statEffects, statMultipliers, applyStatMultiplier, powerEffects, powerMultiplier, boostedPower } from '../src/domain/effects.js';
import { calcStat } from '../src/domain/stats.js';
import { getEffectiveMoveType } from '../src/domain/typeChart.js';

const format = formatFor();
const move = (name) => format.getMove(name);
const mults = (slot) => statMultipliers(statEffects(slot));

describe('stat effects', () => {
  it('Choice Scarf raises the speed shown by half, rounded down', () => {
    const slot = slotWith('Garchomp', { item: 'Choice Scarf', nature: 'Jolly', evs: { spe: 32 } });
    assert.deepEqual(mults(slot), { spe: 1.5 });
    const raw = calcStat('spe', slot.species.baseStats.spe, 32, 'spe', 'spa');
    assert.equal(applyStatMultiplier(raw, mults(slot).spe), Math.floor(raw * 1.5));
  });

  it('Choice Band, Choice Specs and Assault Vest boost Atk, SpA and SpD', () => {
    assert.deepEqual(mults(slotWith('Garchomp', { item: 'Choice Band' })), { atk: 1.5 });
    assert.deepEqual(mults(slotWith('Gengar', { item: 'Choice Specs' })), { spa: 1.5 });
    assert.deepEqual(mults(slotWith('Incineroar', { item: 'Assault Vest' })), { spd: 1.5 });
  });

  it('Iron Ball halves speed', () => {
    assert.deepEqual(mults(slotWith('Snorlax', { item: 'Iron Ball' })), { spe: 0.5 });
  });

  it('Light Ball doubles Pikachu\'s attacks, and does nothing for anyone else', () => {
    assert.deepEqual(mults(slotWith('Pikachu', { item: 'Light Ball' })), { atk: 2, spa: 2 });
    assert.deepEqual(mults(slotWith('Raichu', { item: 'Light Ball' })), {});
  });

  it('Huge Power doubles Attack, and stacks with an item', () => {
    assert.deepEqual(mults(slotWith('Azumarill', { ability: 'Huge Power', item: 'Choice Band' })), { atk: 3 });
  });

  it('notes battle-dependent effects without applying them', () => {
    const effects = statEffects(slotWith('Pelipper', { ability: 'Swift Swim' }));
    assert.deepEqual(effects.applied, []);
    assert.match(effects.notes[0].text, /Spe ×2 in rain/);
    assert.match(statEffects(slotWith('Regigigas', { ability: 'Slow Start' })).notes[0].text, /halved/);
    assert.match(statEffects(slotWith('Garchomp', { item: 'Weakness Policy' })).notes[0].text, /\+2/);
  });

  it('describes what each applied effect does, including side effects', () => {
    const [scarf] = statEffects(slotWith('Garchomp', { item: 'Choice Scarf' })).applied;
    assert.equal(scarf.source, 'Choice Scarf');
    assert.equal(scarf.text, 'Spe ×1.5 (locked into its first move)');
  });

  it('has no effects for an ordinary item and ability, or an empty slot', () => {
    assert.deepEqual(statEffects(slotWith('Garchomp', { item: 'Leftovers', ability: 'Rough Skin' })), { applied: [], notes: [] });
    assert.deepEqual(statEffects(null), { applied: [], notes: [] });
  });
});

describe('move power effects', () => {
  it('Life Orb boosts every damaging move by 1.3 but not status moves', () => {
    const slot = slotWith('Garchomp', { item: 'Life Orb' });
    assert.deepEqual(boostedPower(move('Earthquake'), slot), { power: 130, multiplier: 1.3 });
    assert.equal(powerMultiplier(move('Protect'), slot), 1);
    assert.equal(boostedPower(move('Protect'), slot), null);
  });

  it('type-boosting items only boost moves of their type', () => {
    const slot = slotWith('Charizard', { item: 'Charcoal' });
    assert.equal(powerMultiplier(move('Flamethrower'), slot), 1.2);
    assert.equal(powerMultiplier(move('Air Slash'), slot), 1);
  });

  it('Muscle Band and Wise Glasses match the move\'s category', () => {
    assert.equal(powerMultiplier(move('Earthquake'), slotWith('Garchomp', { item: 'Muscle Band' })), 1.1);
    assert.equal(powerMultiplier(move('Earth Power'), slotWith('Garchomp', { item: 'Muscle Band' })), 1);
    assert.equal(powerMultiplier(move('Earth Power'), slotWith('Garchomp', { item: 'Wise Glasses' })), 1.1);
  });

  it('Technician boosts moves of 60 power or less', () => {
    const slot = slotWith('Scizor', { ability: 'Technician' });
    assert.equal(powerMultiplier(move('Bullet Punch'), slot), 1.5);
    assert.equal(powerMultiplier(move('X-Scissor'), slot), 1);
  });

  it('flag abilities boost the right moves (Tough Claws, Strong Jaw, Sharpness, Iron Fist)', () => {
    assert.equal(powerMultiplier(move('Dragon Claw'), slotWith('Garchomp', { ability: 'Tough Claws' })), 1.3);
    assert.equal(powerMultiplier(move('Crunch'), slotWith('Garchomp', { ability: 'Strong Jaw' })), 1.5);
    assert.equal(powerMultiplier(move('X-Scissor'), slotWith('Scizor', { ability: 'Sharpness' })), 1.5);
    assert.equal(powerMultiplier(move('Bullet Punch'), slotWith('Scizor', { ability: 'Iron Fist' })), 1.2);
  });

  it('-ate abilities boost Normal moves they convert, including Dragonize', () => {
    const sylveon = slotWith('Sylveon', { ability: 'Pixilate' });
    assert.equal(powerMultiplier(move('Hyper Voice'), sylveon), 1.2);
    assert.equal(powerMultiplier(move('Moonblast'), sylveon), 1);
    assert.equal(getEffectiveMoveType(move('Double-Edge'), 'Dragonize'), 'Dragon');
    assert.equal(powerMultiplier(move('Double-Edge'), slotWith('Feraligatr-Mega', { ability: 'Dragonize' })), 1.2);
  });

  it('a type-boosting item follows the converted type', () => {
    const slot = slotWith('Sylveon', { ability: 'Pixilate', item: 'Fairy Feather' });
    assert.ok(Math.abs(powerMultiplier(move('Hyper Voice'), slot) - 1.44) < 1e-9);
  });

  it('Adaptability only boosts same-type moves', () => {
    const slot = slotWith('Dragalge', { ability: 'Adaptability' });
    assert.ok(Math.abs(powerMultiplier(move('Sludge Bomb'), slot) - 4 / 3) < 1e-9);
    assert.equal(powerMultiplier(move('Flamethrower'), slot), 1);
  });

  it('Sheer Force boosts only moves with added effects', () => {
    const slot = slotWith('Conkeldurr', { ability: 'Sheer Force' });
    assert.equal(powerMultiplier(move('Rock Slide'), slot), 1.3);
    assert.equal(powerMultiplier(move('Close Combat'), slot), 1);
  });

  it('stacks item and ability boosts', () => {
    const slot = slotWith('Scizor', { ability: 'Technician', item: 'Life Orb' });
    assert.deepEqual(boostedPower(move('Bullet Punch'), slot), { power: 78, multiplier: 1.95 });
  });

  it('lists applied power effects, and points attack-stat items to the stats', () => {
    const lifeOrb = powerEffects(slotWith('Garchomp', { item: 'Life Orb', ability: 'Rough Skin' }));
    assert.match(lifeOrb.applied[0].text, /×1\.3/);
    const specs = powerEffects(slotWith('Gengar', { item: 'Choice Specs' }));
    assert.deepEqual(specs.applied, []);
    assert.match(specs.notes[0].text, /SpA ×1\.5.*stats/);
    assert.match(powerEffects(slotWith('Garchomp', { item: 'Expert Belt' })).notes[0].text, /Super-effective/);
  });
});
