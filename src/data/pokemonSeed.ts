import { PokemonTypeId } from './types';

export interface PokemonStat {
  key: 'hp' | 'atk' | 'def' | 'spa' | 'spd' | 'spe';
  labelPt: string;
  value: number;
}

export interface PokemonEntry {
  id: number;
  slug: string;
  name: string;
  types: PokemonTypeId[];
  generation: number;
  heightM?: number;
  weightKg?: number;
  abilities?: Array<{ name: string; isHidden: boolean }>;
  stats?: PokemonStat[];
  baseStatTotal?: number;
  genus?: string;
  description?: string;
  cryUrl?: string;
  detailsLoaded?: boolean;
}

export interface GenerationInfo {
  id: number;
  label: string;
  region: string;
  startId: number;
  endId: number;
}

export const GENERATIONS: GenerationInfo[] = [
  { id: 1, label: 'Geração I', region: 'Kanto', startId: 1, endId: 151 },
  { id: 2, label: 'Geração II', region: 'Johto', startId: 152, endId: 251 },
  { id: 3, label: 'Geração III', region: 'Hoenn', startId: 252, endId: 386 },
  { id: 4, label: 'Geração IV', region: 'Sinnoh', startId: 387, endId: 493 },
  { id: 5, label: 'Geração V', region: 'Unova', startId: 494, endId: 649 },
  { id: 6, label: 'Geração VI', region: 'Kalos', startId: 650, endId: 721 },
  { id: 7, label: 'Geração VII', region: 'Alola', startId: 722, endId: 809 },
  { id: 8, label: 'Geração VIII', region: 'Galar / Hisui', startId: 810, endId: 905 },
  { id: 9, label: 'Geração IX', region: 'Paldea', startId: 906, endId: 1025 },
];

export function getGenerationById(id: number): number {
  for (const gen of GENERATIONS) {
    if (id >= gen.startId && id <= gen.endId) {
      return gen.id;
    }
  }
  return 9;
}

export function getRegionByGeneration(genId: number): string {
  return GENERATIONS.find((g) => g.id === genId)?.region ?? 'Paldea';
}

export function formatPokedexNumber(id: number): string {
  return `#${String(id).padStart(4, '0')}`;
}

export function getPixelSpriteUrl(
  id: number,
  options?: { shiny?: boolean; back?: boolean }
): string {
  const shiny = options?.shiny ?? false;
  const back = options?.back ?? false;
  if (back && shiny) {
    return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/back/shiny/${id}.png`;
  }
  if (back) {
    return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/back/${id}.png`;
  }
  if (shiny) {
    return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/shiny/${id}.png`;
  }
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`;
}

export function getOfficialArtworkUrl(id: number, shiny = false): string {
  if (shiny) {
    return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/shiny/${id}.png`;
  }
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`;
}

export function formatPokemonDisplayName(slug: string): string {
  const specialNames: Record<string, string> = {
    'nidoran-f': 'Nidoran♀',
    'nidoran-m': 'Nidoran♂',
    'mr-mime': 'Mr. Mime',
    'ho-oh': 'Ho-Oh',
    'porygon-z': 'Porygon-Z',
    'mime-jr': 'Mime Jr.',
    'type-null': 'Type: Null',
    'jangmo-o': 'Jangmo-o',
    'hakamo-o': 'Hakamo-o',
    'kommo-o': 'Kommo-o',
    'tapu-koko': 'Tapu Koko',
    'tapu-lele': 'Tapu Lele',
    'tapu-bulu': 'Tapu Bulu',
    'tapu-fini': 'Tapu Fini',
    'mr-rime': 'Mr. Rime',
    'great-tusk': 'Great Tusk',
    'scream-tail': 'Scream Tail',
    'brute-bonnet': 'Brute Bonnet',
    'flutter-mane': 'Flutter Mane',
    'slither-wing': 'Slither Wing',
    'sandy-shocks': 'Sandy Shocks',
    'iron-treads': 'Iron Treads',
    'iron-bundle': 'Iron Bundle',
    'iron-hands': 'Iron Hands',
    'iron-jugulis': 'Iron Jugulis',
    'iron-moth': 'Iron Moth',
    'iron-thorns': 'Iron Thorns',
    'wo-chien': 'Wo-Chien',
    'chien-pao': 'Chien-Pao',
    'ting-lu': 'Ting-Lu',
    'chi-yu': 'Chi-Yu',
    'roaring-moon': 'Roaring Moon',
    'iron-valiant': 'Iron Valiant',
    'walking-wake': 'Walking Wake',
    'iron-leaves': 'Iron Leaves',
    'gouging-fire': 'Gouging Fire',
    'raging-bolt': 'Raging Bolt',
    'iron-boulder': 'Iron Boulder',
    'iron-crown': 'Iron Crown',
    'ting-lu-base': 'Ting-Lu',
  };
  if (specialNames[slug]) return specialNames[slug];
  return slug
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function makeStats(hp: number, atk: number, def: number, spa: number, spd: number, spe: number): { stats: PokemonStat[]; total: number } {
  return {
    stats: [
      { key: 'hp', labelPt: 'PS (HP)', value: hp },
      { key: 'atk', labelPt: 'Ataque', value: atk },
      { key: 'def', labelPt: 'Defesa', value: def },
      { key: 'spa', labelPt: 'At. Esp.', value: spa },
      { key: 'spd', labelPt: 'Def. Esp.', value: spd },
      { key: 'spe', labelPt: 'Velocidade', value: spe },
    ],
    total: hp + atk + def + spa + spd + spe,
  };
}

function seedEntry(
  id: number,
  slug: string,
  types: PokemonTypeId[],
  statsTuple: [number, number, number, number, number, number],
  heightM: number,
  weightKg: number,
  genus: string,
  abilities: Array<{ name: string; isHidden: boolean }>
): PokemonEntry {
  const { stats, total } = makeStats(...statsTuple);
  return {
    id,
    slug,
    name: formatPokemonDisplayName(slug),
    types,
    generation: getGenerationById(id),
    heightM,
    weightKg,
    abilities,
    stats,
    baseStatTotal: total,
    genus,
    detailsLoaded: true,
  };
}

export const SEED_POKEMON: PokemonEntry[] = [
  seedEntry(1, 'bulbasaur', ['grass', 'poison'], [45, 49, 49, 65, 65, 45], 0.7, 6.9, 'Pokémon Semente', [{ name: 'Overgrow', isHidden: false }, { name: 'Chlorophyll', isHidden: true }]),
  seedEntry(2, 'ivysaur', ['grass', 'poison'], [60, 62, 63, 80, 80, 60], 1.0, 13.0, 'Pokémon Semente', [{ name: 'Overgrow', isHidden: false }, { name: 'Chlorophyll', isHidden: true }]),
  seedEntry(3, 'venusaur', ['grass', 'poison'], [80, 82, 83, 100, 100, 80], 2.0, 100.0, 'Pokémon Semente', [{ name: 'Overgrow', isHidden: false }, { name: 'Chlorophyll', isHidden: true }]),
  seedEntry(4, 'charmander', ['fire'], [39, 52, 43, 60, 50, 65], 0.6, 8.5, 'Pokémon Lagarto', [{ name: 'Blaze', isHidden: false }, { name: 'Solar Power', isHidden: true }]),
  seedEntry(5, 'charmeleon', ['fire'], [58, 64, 58, 80, 65, 80], 1.1, 19.0, 'Pokémon Chama', [{ name: 'Blaze', isHidden: false }, { name: 'Solar Power', isHidden: true }]),
  seedEntry(6, 'charizard', ['fire', 'flying'], [78, 84, 78, 109, 85, 100], 1.7, 90.5, 'Pokémon Chama', [{ name: 'Blaze', isHidden: false }, { name: 'Solar Power', isHidden: true }]),
  seedEntry(7, 'squirtle', ['water'], [44, 48, 65, 50, 64, 43], 0.5, 9.0, 'Pokémon Tartaruguinha', [{ name: 'Torrent', isHidden: false }, { name: 'Rain Dish', isHidden: true }]),
  seedEntry(8, 'wartortle', ['water'], [59, 63, 80, 65, 80, 58], 1.0, 22.5, 'Pokémon Tartaruga', [{ name: 'Torrent', isHidden: false }, { name: 'Rain Dish', isHidden: true }]),
  seedEntry(9, 'blastoise', ['water'], [79, 83, 100, 85, 105, 78], 1.6, 85.5, 'Pokémon Marisco', [{ name: 'Torrent', isHidden: false }, { name: 'Rain Dish', isHidden: true }]),
  seedEntry(25, 'pikachu', ['electric'], [35, 55, 40, 50, 50, 90], 0.4, 6.0, 'Pokémon Rato', [{ name: 'Static', isHidden: false }, { name: 'Lightning Rod', isHidden: true }]),
  seedEntry(39, 'jigglypuff', ['normal', 'fairy'], [115, 45, 20, 45, 25, 20], 0.5, 5.5, 'Pokémon Balão', [{ name: 'Cute Charm', isHidden: false }, { name: 'Competitive', isHidden: false }]),
  seedEntry(59, 'arcanine', ['fire'], [90, 110, 80, 100, 80, 95], 1.9, 155.0, 'Pokémon Lendário', [{ name: 'Intimidate', isHidden: false }, { name: 'Flash Fire', isHidden: false }]),
  seedEntry(65, 'alakazam', ['psychic'], [55, 50, 45, 135, 95, 120], 1.5, 48.0, 'Pokémon Psi', [{ name: 'Synchronize', isHidden: false }, { name: 'Magic Guard', isHidden: true }]),
  seedEntry(68, 'machamp', ['fighting'], [90, 130, 80, 65, 85, 55], 1.6, 130.0, 'Pokémon Superpoder', [{ name: 'Guts', isHidden: false }, { name: 'No Guard', isHidden: false }]),
  seedEntry(94, 'gengar', ['ghost', 'poison'], [60, 65, 60, 130, 75, 110], 1.5, 40.5, 'Pokémon Sombra', [{ name: 'Cursed Body', isHidden: false }]),
  seedEntry(130, 'gyarados', ['water', 'flying'], [95, 125, 79, 60, 100, 81], 6.5, 235.0, 'Pokémon Atroz', [{ name: 'Intimidate', isHidden: false }, { name: 'Moxie', isHidden: true }]),
  seedEntry(131, 'lapras', ['water', 'ice'], [130, 85, 80, 85, 95, 60], 2.5, 220.0, 'Pokémon Transporte', [{ name: 'Water Absorb', isHidden: false }, { name: 'Shell Armor', isHidden: false }]),
  seedEntry(133, 'eevee', ['normal'], [55, 55, 50, 45, 65, 55], 0.3, 6.5, 'Pokémon Evolução', [{ name: 'Run Away', isHidden: false }, { name: 'Adaptability', isHidden: false }]),
  seedEntry(143, 'snorlax', ['normal'], [160, 110, 65, 65, 110, 30], 2.1, 460.0, 'Pokémon Dorminhoco', [{ name: 'Immunity', isHidden: false }, { name: 'Thick Fat', isHidden: false }]),
  seedEntry(149, 'dragonite', ['dragon', 'flying'], [91, 134, 95, 100, 100, 80], 2.2, 210.0, 'Pokémon Dragão', [{ name: 'Inner Focus', isHidden: false }, { name: 'Multiscale', isHidden: true }]),
  seedEntry(150, 'mewtwo', ['psychic'], [106, 110, 90, 154, 90, 130], 2.0, 122.0, 'Pokémon Genético', [{ name: 'Pressure', isHidden: false }, { name: 'Unnerve', isHidden: true }]),
  seedEntry(197, 'umbreon', ['dark'], [95, 65, 110, 60, 130, 65], 1.0, 27.0, 'Pokémon Luar', [{ name: 'Synchronize', isHidden: false }, { name: 'Inner Focus', isHidden: true }]),
  seedEntry(212, 'scizor', ['bug', 'steel'], [70, 130, 100, 55, 80, 65], 1.8, 118.0, 'Pokémon Pinça', [{ name: 'Swarm', isHidden: false }, { name: 'Technician', isHidden: false }]),
  seedEntry(248, 'tyranitar', ['rock', 'dark'], [100, 134, 110, 95, 100, 61], 2.0, 202.0, 'Pokémon Armadura', [{ name: 'Sand Stream', isHidden: false }, { name: 'Unnerve', isHidden: true }]),
  seedEntry(282, 'gardevoir', ['psychic', 'fairy'], [68, 65, 65, 125, 115, 80], 1.6, 48.4, 'Pokémon Abraço', [{ name: 'Synchronize', isHidden: false }, { name: 'Trace', isHidden: false }]),
  seedEntry(445, 'garchomp', ['dragon', 'ground'], [108, 130, 95, 80, 85, 102], 1.9, 95.0, 'Pokémon Mach', [{ name: 'Sand Veil', isHidden: false }, { name: 'Rough Skin', isHidden: true }]),
  seedEntry(448, 'lucario', ['fighting', 'steel'], [70, 110, 70, 115, 70, 90], 1.2, 54.0, 'Pokémon Aura', [{ name: 'Steadfast', isHidden: false }, { name: 'Inner Focus', isHidden: false }]),
  seedEntry(658, 'greninja', ['water', 'dark'], [72, 95, 67, 103, 71, 122], 1.5, 40.0, 'Pokémon Ninja', [{ name: 'Torrent', isHidden: false }, { name: 'Protean', isHidden: true }]),
  seedEntry(700, 'sylveon', ['fairy'], [95, 65, 65, 110, 130, 60], 1.0, 23.5, 'Pokémon Entrelaçado', [{ name: 'Cute Charm', isHidden: false }, { name: 'Pixilate', isHidden: true }]),
  seedEntry(778, 'mimikyu', ['ghost', 'fairy'], [55, 90, 80, 50, 105, 96], 0.2, 0.7, 'Pokémon Disfarce', [{ name: 'Disguise', isHidden: false }]),
  seedEntry(887, 'dragapult', ['dragon', 'ghost'], [88, 120, 75, 100, 75, 142], 3.0, 50.0, 'Pokémon Furtivo', [{ name: 'Clear Body', isHidden: false }, { name: 'Infiltrator', isHidden: false }]),
  seedEntry(959, 'tinkaton', ['fairy', 'steel'], [85, 75, 77, 70, 105, 94], 0.7, 112.8, 'Pokémon Martelo', [{ name: 'Mold Breaker', isHidden: false }, { name: 'Own Tempo', isHidden: false }]),
  seedEntry(987, 'flutter-mane', ['ghost', 'fairy'], [55, 55, 55, 135, 135, 135], 1.4, 4.0, 'Pokémon Paradoxo', [{ name: 'Protosynthesis', isHidden: false }]),
  seedEntry(1000, 'gholdengo', ['steel', 'ghost'], [87, 60, 95, 133, 91, 84], 1.2, 30.0, 'Pokémon Tesouro', [{ name: 'Good as Gold', isHidden: false }]),
];
