export type PokemonTypeId =
  | 'normal'
  | 'fire'
  | 'water'
  | 'electric'
  | 'grass'
  | 'ice'
  | 'fighting'
  | 'poison'
  | 'ground'
  | 'flying'
  | 'psychic'
  | 'bug'
  | 'rock'
  | 'ghost'
  | 'dragon'
  | 'dark'
  | 'steel'
  | 'fairy';

export interface PokemonTypeInfo {
  id: PokemonTypeId;
  namePt: string;
  shortPt: string;
  nameEn: string;
  color: string;
  textColor: string;
  softBg: string;
  softBorder: string;
}

export const POKEMON_TYPES: PokemonTypeInfo[] = [
  { id: 'normal', namePt: 'Normal', shortPt: 'NOR', nameEn: 'Normal', color: '#8A8A7E', textColor: '#FFFFFF', softBg: '#F4F4F1', softBorder: '#D6D6CE' },
  { id: 'fighting', namePt: 'Lutador', shortPt: 'LUT', nameEn: 'Fighting', color: '#C03028', textColor: '#FFFFFF', softBg: '#FEF2F2', softBorder: '#FECACA' },
  { id: 'flying', namePt: 'Voador', shortPt: 'VOA', nameEn: 'Flying', color: '#7890E8', textColor: '#FFFFFF', softBg: '#EEF2FF', softBorder: '#C7D2FE' },
  { id: 'poison', namePt: 'Venenoso', shortPt: 'VEN', nameEn: 'Poison', color: '#A040A0', textColor: '#FFFFFF', softBg: '#FAF5FF', softBorder: '#E9D5FF' },
  { id: 'ground', namePt: 'Terrestre', shortPt: 'TER', nameEn: 'Ground', color: '#D97736', textColor: '#FFFFFF', softBg: '#FEFCE8', softBorder: '#FDE68A' },
  { id: 'rock', namePt: 'Pedra', shortPt: 'PED', nameEn: 'Rock', color: '#B8A038', textColor: '#FFFFFF', softBg: '#FEF9C3', softBorder: '#E7D58B' },
  { id: 'bug', namePt: 'Inseto', shortPt: 'INS', nameEn: 'Bug', color: '#88A825', textColor: '#FFFFFF', softBg: '#F7FEE7', softBorder: '#D9F99D' },
  { id: 'ghost', namePt: 'Fantasma', shortPt: 'FAN', nameEn: 'Ghost', color: '#5860A8', textColor: '#FFFFFF', softBg: '#F5F3FF', softBorder: '#DDD6FE' },
  { id: 'steel', namePt: 'Aço', shortPt: 'AÇO', nameEn: 'Steel', color: '#5A8CA0', textColor: '#FFFFFF', softBg: '#F8FAFC', softBorder: '#CBD5E1' },
  { id: 'fire', namePt: 'Fogo', shortPt: 'FOG', nameEn: 'Fire', color: '#E87028', textColor: '#FFFFFF', softBg: '#FEF2EE', softBorder: '#F7C9BC' },
  { id: 'water', namePt: 'Água', shortPt: 'ÁGU', nameEn: 'Water', color: '#3888D8', textColor: '#FFFFFF', softBg: '#EFF6FF', softBorder: '#BFDBFE' },
  { id: 'grass', namePt: 'Planta', shortPt: 'PLA', nameEn: 'Grass', color: '#4CAF50', textColor: '#FFFFFF', softBg: '#F0FDF4', softBorder: '#BBF7D0' },
  { id: 'electric', namePt: 'Elétrico', shortPt: 'ELÉ', nameEn: 'Electric', color: '#D4B018', textColor: '#FFFFFF', softBg: '#FEFCE8', softBorder: '#FDE047' },
  { id: 'psychic', namePt: 'Psíquico', shortPt: 'PSÍ', nameEn: 'Psychic', color: '#E85878', textColor: '#FFFFFF', softBg: '#FDF2F8', softBorder: '#FBCFE8' },
  { id: 'ice', namePt: 'Gelo', shortPt: 'GEL', nameEn: 'Ice', color: '#50C0B8', textColor: '#FFFFFF', softBg: '#ECFEFF', softBorder: '#A5F3FC' },
  { id: 'dragon', namePt: 'Dragão', shortPt: 'DRA', nameEn: 'Dragon', color: '#2563EB', textColor: '#FFFFFF', softBg: '#EEF2FF', softBorder: '#C7D2FE' },
  { id: 'dark', namePt: 'Sombrio', shortPt: 'SOM', nameEn: 'Dark', color: '#4B4B52', textColor: '#FFFFFF', softBg: '#F1F5F9', softBorder: '#CBD5E1' },
  { id: 'fairy', namePt: 'Fada', shortPt: 'FAD', nameEn: 'Fairy', color: '#DF6FD8', textColor: '#FFFFFF', softBg: '#FDF4FF', softBorder: '#F5D0FE' },
];

export const TYPE_MAP: Record<PokemonTypeId, PokemonTypeInfo> = POKEMON_TYPES.reduce(
  (acc, t) => {
    acc[t.id] = t;
    return acc;
  },
  {} as Record<PokemonTypeId, PokemonTypeInfo>
);

/**
 * Tabela oficial atualizada (Gerações VI a IX — incluindo tipo Fada e
 * remoção da resistência de Aço contra Fantasma e Sombrio).
 * Chave externa: Tipo Atacante -> Chave interna: Tipo Defensor -> Multiplicador.
 * Valores omitidos equivalem a 1 (dano neutro).
 */
const EFFECTIVENESS_OVERRIDES: Record<PokemonTypeId, Partial<Record<PokemonTypeId, number>>> = {
  normal: {
    rock: 0.5,
    steel: 0.5,
    ghost: 0,
  },
  fire: {
    grass: 2,
    ice: 2,
    bug: 2,
    steel: 2,
    fire: 0.5,
    water: 0.5,
    rock: 0.5,
    dragon: 0.5,
  },
  water: {
    fire: 2,
    ground: 2,
    rock: 2,
    water: 0.5,
    grass: 0.5,
    dragon: 0.5,
  },
  electric: {
    water: 2,
    flying: 2,
    grass: 0.5,
    electric: 0.5,
    dragon: 0.5,
    ground: 0,
  },
  grass: {
    water: 2,
    ground: 2,
    rock: 2,
    fire: 0.5,
    grass: 0.5,
    poison: 0.5,
    flying: 0.5,
    bug: 0.5,
    dragon: 0.5,
    steel: 0.5,
  },
  ice: {
    grass: 2,
    ground: 2,
    flying: 2,
    dragon: 2,
    fire: 0.5,
    water: 0.5,
    ice: 0.5,
    steel: 0.5,
  },
  fighting: {
    normal: 2,
    ice: 2,
    rock: 2,
    dark: 2,
    steel: 2,
    poison: 0.5,
    flying: 0.5,
    psychic: 0.5,
    bug: 0.5,
    fairy: 0.5,
    ghost: 0,
  },
  poison: {
    grass: 2,
    fairy: 2,
    poison: 0.5,
    ground: 0.5,
    rock: 0.5,
    ghost: 0.5,
    steel: 0,
  },
  ground: {
    fire: 2,
    electric: 2,
    poison: 2,
    rock: 2,
    steel: 2,
    grass: 0.5,
    bug: 0.5,
    flying: 0,
  },
  flying: {
    grass: 2,
    fighting: 2,
    bug: 2,
    electric: 0.5,
    rock: 0.5,
    steel: 0.5,
  },
  psychic: {
    fighting: 2,
    poison: 2,
    psychic: 0.5,
    steel: 0.5,
    dark: 0,
  },
  bug: {
    grass: 2,
    psychic: 2,
    dark: 2,
    fire: 0.5,
    fighting: 0.5,
    poison: 0.5,
    flying: 0.5,
    ghost: 0.5,
    steel: 0.5,
    fairy: 0.5,
  },
  rock: {
    fire: 2,
    ice: 2,
    flying: 2,
    bug: 2,
    fighting: 0.5,
    ground: 0.5,
    steel: 0.5,
  },
  ghost: {
    psychic: 2,
    ghost: 2,
    dark: 0.5,
    normal: 0,
  },
  dragon: {
    dragon: 2,
    steel: 0.5,
    fairy: 0,
  },
  dark: {
    psychic: 2,
    ghost: 2,
    fighting: 0.5,
    dark: 0.5,
    fairy: 0.5,
  },
  steel: {
    ice: 2,
    rock: 2,
    fairy: 2,
    fire: 0.5,
    water: 0.5,
    electric: 0.5,
    steel: 0.5,
  },
  fairy: {
    fighting: 2,
    dragon: 2,
    dark: 2,
    fire: 0.5,
    poison: 0.5,
    steel: 0.5,
  },
};

export type DefensiveAbilityId =
  | 'none'
  | 'levitate'
  | 'flash-fire'
  | 'water-absorb'
  | 'dry-skin'
  | 'volt-absorb'
  | 'sap-sipper'
  | 'earth-eater'
  | 'well-baked-body'
  | 'thick-fat'
  | 'heatproof'
  | 'purifying-salt'
  | 'water-bubble'
  | 'fluffy'
  | 'filter'
  | 'wonder-guard';

export interface DefensiveAbilityOption {
  id: DefensiveAbilityId;
  namePt: string;
  effectPt: string;
}

export const DEFENSIVE_ABILITIES: DefensiveAbilityOption[] = [
  { id: 'none', namePt: 'Nenhuma habilidade especial', effectPt: 'Cálculo padrão apenas por tipagem' },
  { id: 'levitate', namePt: 'Levitação (Levitate)', effectPt: 'Imunidade (0×) a golpes Terrestres' },
  { id: 'earth-eater', namePt: 'Comedor de Terra (Earth Eater)', effectPt: 'Imunidade (0×) a Terrestre (Gen IX)' },
  { id: 'flash-fire', namePt: 'Absorção de Fogo (Flash Fire)', effectPt: 'Imunidade (0×) a golpes de Fogo' },
  { id: 'well-baked-body', namePt: 'Corpo Bem Assado (Well-Baked Body)', effectPt: 'Imunidade (0×) a Fogo (Gen IX)' },
  { id: 'water-absorb', namePt: 'Absorção de Água / Storm Drain', effectPt: 'Imunidade (0×) a golpes de Água' },
  { id: 'dry-skin', namePt: 'Pele Seca (Dry Skin)', effectPt: 'Imunidade (0×) a Água, mas sofre 1.25× extra de Fogo' },
  { id: 'volt-absorb', namePt: 'Absorção de Volts / Lightning Rod / Motor Drive', effectPt: 'Imunidade (0×) a golpes Elétricos' },
  { id: 'sap-sipper', namePt: 'Seiva Nutritiva (Sap Sipper)', effectPt: 'Imunidade (0×) a golpes de Planta' },
  { id: 'thick-fat', namePt: 'Gordura Espessa (Thick Fat)', effectPt: 'Reduz dano de Fogo e Gelo pela metade (0.5×)' },
  { id: 'heatproof', namePt: 'À Prova de Calor (Heatproof)', effectPt: 'Reduz dano de Fogo pela metade (0.5×)' },
  { id: 'water-bubble', namePt: 'Bolha de Água (Water Bubble)', effectPt: 'Reduz dano de Fogo pela metade (0.5×)' },
  { id: 'purifying-salt', namePt: 'Sal Purificador (Purifying Salt)', effectPt: 'Reduz dano de Fantasma pela metade (0.5×)' },
  { id: 'fluffy', namePt: 'Fofura (Fluffy)', effectPt: 'Dobra dano recebido de golpes de Fogo (2×)' },
  { id: 'filter', namePt: 'Filtro / Solid Rock / Prism Armor', effectPt: 'Reduz dano super efetivo em 25% (0.75×)' },
  { id: 'wonder-guard', namePt: 'Guarda Mística (Wonder Guard)', effectPt: 'Apenas ataques super efetivos causam dano' },
];

const ABILITY_NAME_MAP: Record<string, DefensiveAbilityId> = {
  levitate: 'levitate',
  'earth eater': 'earth-eater',
  'flash fire': 'flash-fire',
  'well-baked body': 'well-baked-body',
  'water absorb': 'water-absorb',
  'storm drain': 'water-absorb',
  'dry skin': 'dry-skin',
  'volt absorb': 'volt-absorb',
  'lightning rod': 'volt-absorb',
  'motor drive': 'volt-absorb',
  'sap sipper': 'sap-sipper',
  'thick fat': 'thick-fat',
  heatproof: 'heatproof',
  'water bubble': 'water-bubble',
  'purifying salt': 'purifying-salt',
  fluffy: 'fluffy',
  filter: 'filter',
  'solid rock': 'filter',
  'prism armor': 'filter',
  'wonder guard': 'wonder-guard',
};

export function matchDefensiveAbilityFromName(abilityName: string): DefensiveAbilityId | null {
  const normalized = abilityName.trim().toLowerCase();
  return ABILITY_NAME_MAP[normalized] ?? null;
}

export function getTypeEffectiveness(attackType: PokemonTypeId, defendType: PokemonTypeId): number {
  return EFFECTIVENESS_OVERRIDES[attackType]?.[defendType] ?? 1;
}

export function getDualTypeEffectiveness(
  attackType: PokemonTypeId,
  defendTypes: PokemonTypeId[],
  ability: DefensiveAbilityId = 'none'
): number {
  const uniqueTypes = Array.from(new Set(defendTypes));
  let multiplier = 1;
  for (const defType of uniqueTypes) {
    multiplier *= getTypeEffectiveness(attackType, defType);
  }

  if (ability === 'levitate' && attackType === 'ground') return 0;
  if (ability === 'earth-eater' && attackType === 'ground') return 0;
  if ((ability === 'flash-fire' || ability === 'well-baked-body') && attackType === 'fire') return 0;
  if ((ability === 'water-absorb' || ability === 'dry-skin') && attackType === 'water') return 0;
  if (ability === 'dry-skin' && attackType === 'fire') {
    multiplier *= 1.25;
  }
  if (ability === 'volt-absorb' && attackType === 'electric') return 0;
  if (ability === 'sap-sipper' && attackType === 'grass') return 0;
  if (ability === 'thick-fat' && (attackType === 'fire' || attackType === 'ice')) {
    multiplier *= 0.5;
  }
  if ((ability === 'heatproof' || ability === 'water-bubble') && attackType === 'fire') {
    multiplier *= 0.5;
  }
  if (ability === 'purifying-salt' && attackType === 'ghost') {
    multiplier *= 0.5;
  }
  if (ability === 'fluffy' && attackType === 'fire') {
    multiplier *= 2;
  }
  if (ability === 'filter' && multiplier > 1) {
    multiplier *= 0.75;
  }
  if (ability === 'wonder-guard' && multiplier <= 1) {
    return 0;
  }

  return multiplier;
}

export interface DefenseBreakdown {
  quadWeak: PokemonTypeId[];
  weak: PokemonTypeId[];
  neutral: PokemonTypeId[];
  resist: PokemonTypeId[];
  quadResist: PokemonTypeId[];
  immune: PokemonTypeId[];
  all: Array<{ type: PokemonTypeId; multiplier: number }>;
}

export function computeDefenseBreakdown(
  defendTypes: PokemonTypeId[],
  ability: DefensiveAbilityId = 'none'
): DefenseBreakdown {
  const result: DefenseBreakdown = {
    quadWeak: [],
    weak: [],
    neutral: [],
    resist: [],
    quadResist: [],
    immune: [],
    all: [],
  };

  for (const atk of POKEMON_TYPES) {
    const mult = getDualTypeEffectiveness(atk.id, defendTypes, ability);
    result.all.push({ type: atk.id, multiplier: mult });
    if (mult === 0) {
      result.immune.push(atk.id);
    } else if (mult >= 3) {
      result.quadWeak.push(atk.id);
    } else if (mult > 1) {
      result.weak.push(atk.id);
    } else if (mult === 1) {
      result.neutral.push(atk.id);
    } else if (mult <= 0.25) {
      result.quadResist.push(atk.id);
    } else {
      result.resist.push(atk.id);
    }
  }

  return result;
}

export function formatMultiplier(mult: number): string {
  if (mult === 0) return '0×';
  if (mult === 0.25) return '¼×';
  if (mult === 0.5) return '½×';
  if (mult === 1) return '1×';
  if (mult === 1.5) return '1.5×';
  if (mult === 2) return '2×';
  if (mult === 3) return '3×';
  if (mult === 4) return '4×';
  return `${mult}×`;
}
