import { toId } from './ids.js';
import { STAT_LABELS } from './stats.js';
import { getEffectiveMoveType } from './typeChart.js';

// What a slot's held item and ability do to its stats and its moves' power, so the builder can show
// the numbers that actually reach the battle (Choice Scarf speed, Life Orb power, …).
//
// Always-on effects are applied to the shown numbers. Effects that depend on the battle (weather,
// status, HP, a super-effective hit) are listed as notes but never applied.
//
// Each effect: { source, text } plus, when applied, `stats` ({ spe: 1.5 }) or `power` (a multiplier).

// ── Stats ────────────────────────────────────────────────────────────────────

const ITEM_STATS = {
  choicescarf: { spe: 1.5 },
  choiceband: { atk: 1.5 },
  choicespecs: { spa: 1.5 },
  assaultvest: { spd: 1.5 },
  ironball: { spe: 0.5 },
};

// Items that only work for certain species.
const SPECIES_ITEM_STATS = {
  lightball: { species: ['pikachu'], stats: { atk: 2, spa: 2 } },
};

const ABILITY_STATS = {
  hugepower: { atk: 2 },
  purepower: { atk: 2 },
  hustle: { atk: 1.5 },
  furcoat: { def: 2 },
};

const CONDITIONAL_STAT_NOTES = {
  // abilities
  swiftswim: 'Spe ×2 in rain',
  chlorophyll: 'Spe ×2 in sun',
  sandrush: 'Spe ×2 in sandstorm',
  slushrush: 'Spe ×2 in snow',
  surgesurfer: 'Spe ×2 on Electric Terrain',
  unburden: 'Spe ×2 after its item is used up',
  quickfeet: 'Spe ×1.5 while it has a status condition',
  guts: 'Atk ×1.5 while it has a status condition',
  marvelscale: 'Def ×1.5 while it has a status condition',
  grasspelt: 'Def ×1.5 on Grassy Terrain',
  solarpower: 'SpA ×1.5 in sun (loses 1/8 HP each turn)',
  plus: 'SpA ×1.5 next to an ally with Plus or Minus',
  minus: 'SpA ×1.5 next to an ally with Plus or Minus',
  slowstart: 'Atk and Spe halved for its first 5 turns on the field',
  speedboost: 'Spe +1 at the end of every turn',
  // items
  adrenalineorb: 'Spe +1 when an opponent uses Intimidate',
  weaknesspolicy: 'Atk and SpA +2 when hit super effectively',
};

/** The item and ability effects on `slot`'s stats: { applied: [...], notes: [...] }. */
export function statEffects(slot) {
  const applied = [];
  const notes = [];
  const itemId = toId(slot?.item);
  const abilityId = toId(slot?.ability);
  const speciesId = slot?.species?.baseSpeciesId ?? slot?.species?.id;

  if (ITEM_STATS[itemId]) applied.push({ source: slot.item, stats: ITEM_STATS[itemId] });
  const speciesItem = SPECIES_ITEM_STATS[itemId];
  if (speciesItem && speciesItem.species.includes(speciesId)) applied.push({ source: slot.item, stats: speciesItem.stats });
  if (ABILITY_STATS[abilityId]) applied.push({ source: slot.ability, stats: ABILITY_STATS[abilityId] });

  for (const effect of applied) effect.text = describeStats(effect.stats) + (STAT_SIDE_EFFECTS[toId(effect.source)] ?? '');
  if (CONDITIONAL_STAT_NOTES[abilityId]) notes.push({ source: slot.ability, text: CONDITIONAL_STAT_NOTES[abilityId] });
  if (CONDITIONAL_STAT_NOTES[itemId]) notes.push({ source: slot.item, text: CONDITIONAL_STAT_NOTES[itemId] });
  return { applied, notes };
}

const STAT_SIDE_EFFECTS = {
  choicescarf: ' (locked into its first move)',
  choiceband: ' (locked into its first move)',
  choicespecs: ' (locked into its first move)',
  assaultvest: ' (can’t use status moves)',
  ironball: ' (also grounds it)',
  hustle: ' (physical moves are less accurate)',
  furcoat: ' (against physical moves)',
};

const describeStats = (stats) => Object.entries(stats).map(([key, mult]) => `${STAT_LABELS[key]} ×${mult}`).join(', ');

/** Combined multiplier per stat from the applied effects ({ spe: 1.5 }; missing stats are ×1). */
export function statMultipliers(effects) {
  const mults = {};
  for (const { stats } of effects.applied ?? []) {
    for (const [key, mult] of Object.entries(stats)) mults[key] = (mults[key] ?? 1) * mult;
  }
  return mults;
}

/** A stat after its multiplier, rounded down like the games do. */
export const applyStatMultiplier = (stat, mult = 1) => Math.floor(stat * mult);

// ── Move power ───────────────────────────────────────────────────────────────

const TYPE_BOOST_ITEMS = {
  blackbelt: 'Fighting', blackglasses: 'Dark', charcoal: 'Fire', dragonfang: 'Dragon', fairyfeather: 'Fairy',
  hardstone: 'Rock', magnet: 'Electric', metalcoat: 'Steel', miracleseed: 'Grass', mysticwater: 'Water',
  nevermeltice: 'Ice', poisonbarb: 'Poison', sharpbeak: 'Flying', silkscarf: 'Normal', silverpowder: 'Bug',
  softsand: 'Ground', spelltag: 'Ghost', twistedspoon: 'Psychic',
};

const isDamaging = (move) => move?.category && move.category !== 'Status';
const flag = (move, name) => Boolean(move.flags?.[name]);
const hasSecondaryEffect = (move) => Boolean(move.secondary || move.secondaries?.length);
const hasRecoil = (move) => Boolean(move.recoil || move.hasCrashDamage);

// Each rule: (move, effectiveType, slot) → multiplier (1 when it does not apply).
const ITEM_POWER = {
  lifeorb: () => 1.3,
  muscleband: (move) => (move.category === 'Physical' ? 1.1 : 1),
  wiseglasses: (move) => (move.category === 'Special' ? 1.1 : 1),
  normalgem: (move, type) => (type === 'Normal' ? 1.3 : 1),
};

const ATE_ABILITIES = ['pixilate', 'aerilate', 'refrigerate', 'galvanize', 'dragonize'];

const ABILITY_POWER = {
  technician: (move) => (move.basePower > 0 && move.basePower <= 60 ? 1.5 : 1),
  toughclaws: (move) => (flag(move, 'contact') ? 1.3 : 1),
  ironfist: (move) => (flag(move, 'punch') ? 1.2 : 1),
  strongjaw: (move) => (flag(move, 'bite') ? 1.5 : 1),
  megalauncher: (move) => (flag(move, 'pulse') ? 1.5 : 1),
  sharpness: (move) => (flag(move, 'slicing') ? 1.5 : 1),
  punkrock: (move) => (flag(move, 'sound') ? 1.3 : 1),
  sheerforce: (move) => (hasSecondaryEffect(move) ? 1.3 : 1),
  reckless: (move) => (hasRecoil(move) ? 1.2 : 1),
  steelyspirit: (move, type) => (type === 'Steel' ? 1.5 : 1),
  transistor: (move, type) => (type === 'Electric' ? 1.3 : 1),
  dragonsmaw: (move, type) => (type === 'Dragon' ? 1.5 : 1),
  rockypayload: (move, type) => (type === 'Rock' ? 1.5 : 1),
  waterbubble: (move, type) => (type === 'Water' ? 2 : 1),
  // Mega Sol: its moves act as if the sun were out.
  megasol: (move, type) => (type === 'Fire' ? 1.5 : type === 'Water' ? 0.5 : 1),
  // STAB becomes ×2 instead of ×1.5.
  adaptability: (move, type, slot) => (slot.species?.types?.includes(type) ? 2 / 1.5 : 1),
  ...Object.fromEntries(ATE_ABILITIES.map(id => [id, (move) => (move.type === 'Normal' ? 1.2 : 1)])),
};

const CONDITIONAL_POWER_NOTES = {
  expertbelt: 'Super-effective moves ×1.2',
  metronome: 'Power rises each time it uses the same move in a row',
  blaze: 'Fire moves ×1.5 at 1/3 HP or less',
  torrent: 'Water moves ×1.5 at 1/3 HP or less',
  overgrow: 'Grass moves ×1.5 at 1/3 HP or less',
  swarm: 'Bug moves ×1.5 at 1/3 HP or less',
  flashfire: 'Fire moves ×1.5 after it is hit by a Fire move',
  sandforce: 'Rock, Ground and Steel moves ×1.3 in sandstorm',
  toxicboost: 'Physical moves ×1.5 while poisoned',
  analytic: 'Moves ×1.3 when it moves last',
  sniper: 'Critical hits deal ×2.25 instead of ×1.5',
  supremeoverlord: 'Moves ×1.1 for each fainted ally (up to 5)',
  stakeout: 'Moves ×2 against a Pokémon that just switched in',
  parentalbond: 'Hits twice; the second hit deals 1/4 damage',
  fairyaura: 'Fairy moves ×1.33 for every Pokémon on the field',
};

/** The item and ability effects on moves' power for `slot`: { applied, notes } (see powerMultiplier). */
export function powerEffects(slot) {
  const itemId = toId(slot?.item);
  const abilityId = toId(slot?.ability);
  const applied = [];
  const notes = [];

  if (TYPE_BOOST_ITEMS[itemId]) applied.push({ source: slot.item, text: `${TYPE_BOOST_ITEMS[itemId]} moves ×1.2` });
  if (ITEM_POWER[itemId]) applied.push({ source: slot.item, text: ITEM_POWER_TEXT[itemId] });
  if (ABILITY_POWER[abilityId]) applied.push({ source: slot.ability, text: ABILITY_POWER_TEXT[abilityId] ?? 'Boosts some moves' });
  if (CONDITIONAL_POWER_NOTES[itemId]) notes.push({ source: slot.item, text: CONDITIONAL_POWER_NOTES[itemId] });
  if (CONDITIONAL_POWER_NOTES[abilityId]) notes.push({ source: slot.ability, text: CONDITIONAL_POWER_NOTES[abilityId] });
  // Attack-stat items change damage too; the stat editor shows them.
  const statItem = ITEM_STATS[itemId];
  if (statItem?.atk || statItem?.spa) notes.push({ source: slot.item, text: `${describeStats(statItem)} (shown in its stats)` });
  return { applied, notes };
}

const ITEM_POWER_TEXT = {
  lifeorb: 'Damaging moves ×1.3 (loses 1/10 HP per hit)',
  muscleband: 'Physical moves ×1.1',
  wiseglasses: 'Special moves ×1.1',
  normalgem: 'First Normal move ×1.3 (single use)',
};

const ABILITY_POWER_TEXT = {
  technician: 'Moves of 60 power or less ×1.5',
  toughclaws: 'Contact moves ×1.3',
  ironfist: 'Punching moves ×1.2',
  strongjaw: 'Biting moves ×1.5',
  megalauncher: 'Pulse and aura moves ×1.5',
  sharpness: 'Slicing moves ×1.5',
  punkrock: 'Sound moves ×1.3',
  sheerforce: 'Moves with added effects ×1.3 (the effects are lost)',
  reckless: 'Recoil moves ×1.2',
  steelyspirit: 'Steel moves ×1.5',
  transistor: 'Electric moves ×1.3',
  dragonsmaw: 'Dragon moves ×1.5',
  rockypayload: 'Rock moves ×1.5',
  waterbubble: 'Water moves ×2',
  megasol: 'Fire moves ×1.5 and Water moves ×0.5, as in sun',
  adaptability: 'Same-type moves ×2 instead of ×1.5',
  pixilate: 'Normal moves become Fairy and ×1.2',
  aerilate: 'Normal moves become Flying and ×1.2',
  refrigerate: 'Normal moves become Ice and ×1.2',
  galvanize: 'Normal moves become Electric and ×1.2',
  dragonize: 'Normal moves become Dragon and ×1.2',
};

/** The combined always-on multiplier `slot`'s item and ability give `move` (1 for status moves). */
export function powerMultiplier(move, slot) {
  if (!isDamaging(move)) return 1;
  const type = getEffectiveMoveType(move, slot?.ability || null);
  const itemId = toId(slot?.item);
  const abilityId = toId(slot?.ability);
  let mult = 1;
  if (TYPE_BOOST_ITEMS[itemId] === type) mult *= 1.2;
  if (ITEM_POWER[itemId]) mult *= ITEM_POWER[itemId](move, type, slot);
  if (ABILITY_POWER[abilityId]) mult *= ABILITY_POWER[abilityId](move, type, slot);
  return mult;
}

/** The power to show for `move` with `slot`'s item and ability, or null when nothing changes it. */
export function boostedPower(move, slot) {
  const mult = powerMultiplier(move, slot);
  if (mult === 1 || !move.basePower) return null;
  return { power: Math.floor(move.basePower * mult), multiplier: Math.round(mult * 100) / 100 };
}
