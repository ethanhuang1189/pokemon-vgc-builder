import regMC from './regMC.js';
import { extendRegulation } from './extend.js';

// Regulation M-D (Champions v1.3.0, December 2026) — everything in M-C plus the changes below.
// Lists follow Showdown's Champions data for the update.

// Moves the new Pokémon bring (Showdown marked these unreleased until v1.3.0).
const NEW_MOVES = [
  'Mist Ball', 'Luster Purge', 'Conversion', 'Conversion 2', 'Magma Storm', 'Crush Grip',
  'Thunder Cage', 'Dragon Energy', 'Doodle', 'Order Up',
];

// Already legal and learnable before M-D, but missing from our earlier lists. Picking them already
// worked (they are standard @pkmn/dex moves); listing them keeps the format's move list complete.
const MISSING_MOVES = [
  'Accelerock', 'Aqua Tail', 'Barb Barrage', 'Boomburst', 'Brutal Swing', 'Bullet Punch',
  'Court Change', 'Curse', 'Dazzling Gleam', 'Dragon Claw', 'Dragon Pulse', 'Drill Peck',
  'Drum Beating', 'Extreme Speed', 'Glaive Rush', 'High Horsepower', 'Hydro Pump', 'Hyper Voice',
  'Ice Shard', 'Jaw Lock', 'Jet Punch', 'Mach Punch', 'Make It Rain', 'Mega Kick', 'Megahorn',
  'Meteor Assault', 'No Retreat', 'Octolock', 'Overdrive', 'Petal Blizzard', 'Power Gem',
  'Power Whip', 'Pyro Ball', 'Quick Attack', 'Rage Fist', 'Seed Bomb', 'Shadow Sneak', 'Shift Gear',
  'Slash', 'Snipe Shot', 'Spirit Break', 'Topsy-Turvy', 'Vacuum Wave', 'X-Scissor', 'Zing Zap',
];

export default extendRegulation(regMC, {
  id: 'M-D',
  label: 'Regulation M-D (Pokémon Champions)',

  add: {
    pokemon: [
      'Porygon-Z', 'Grumpig', 'Flygon', 'Zangoose', 'Seviper', 'Kecleon',
      'Regirock', 'Regice', 'Registeel', 'Latias', 'Latios', 'Heatran', 'Regigigas', 'Cryogonal',
      'Cobalion', 'Terrakion', 'Virizion', 'Greninja-Bond', 'Regieleki', 'Regidrago', 'Dondozo',
      'Tatsugiri', 'Tatsugiri-Droopy', 'Tatsugiri-Stretchy', 'Flamigo', 'Grafaiai',
    ],

    megas: [
      'Heatran-Mega', 'Latias-Mega', 'Latios-Mega',
      'Tatsugiri-Curly-Mega', 'Tatsugiri-Droopy-Mega', 'Tatsugiri-Stretchy-Mega',
    ],

    items: [
      'Choice Band', 'Choice Specs', 'Assault Vest', 'Weakness Policy', 'Adrenaline Orb',
      'Flame Orb', 'Toxic Orb', 'Mirror Herb',
      'Heatranite', 'Latiasite', 'Latiosite', 'Tatsugirinite',
    ],

    moves: [...NEW_MOVES, ...MISSING_MOVES],
  },

  // Champions movepools beyond @pkmn/dex. Megas inherit their base forme's additions.
  learnsetAdditions: {
    // New Pokémon
    porygonz: ['confuseray', 'metalsound', 'selfdestruct', 'voltswitch'],
    grumpig: ['hypnosis'],
    zangoose: ['fakeout'],
    seviper: ['powerwhip', 'scaleshot'],
    kecleon: ['firstimpression', 'powerwhip', 'scaleshot'],
    regice: ['mirrorcoat'],
    registeel: ['metalburst'],
    latios: ['wish'],
    terrakion: ['headsmash'],
    virizion: ['hornleech'],
    regieleki: ['safeguard'],
    regidrago: ['safeguard'],
    dondozo: ['irontail'],
    tatsugiri: ['tripleaxel'],
    tatsugiridroopy: ['tripleaxel'],
    tatsugiristretchy: ['tripleaxel'],
    grafaiai: ['toxicspikes'],
    // Movepool changes for returning Pokémon
    vaporeon: ['playrough'],
    jolteon: ['playrough'],
    flareon: ['playrough'],
    espeon: ['playrough'],
    umbreon: ['playrough'],
    leafeon: ['playrough'],
    glaceon: ['playrough'],
    emboar: ['slackoff'],
  },

  // December 2026 balance changes.
  moveChanges: {
    frostbreath: { accuracy: 100 },
    metalsound: { accuracy: 100 },
    screech: { accuracy: 100 },
    steelwing: { accuracy: 100 },
    rockslide: {
      accuracy: 95,
      secondary: { chance: 20, volatileStatus: 'flinch' },
      shortDesc: '20% chance to make the foe(s) flinch.',
      desc: 'Has a 20% chance to make the target flinch.',
    },
  },
});
