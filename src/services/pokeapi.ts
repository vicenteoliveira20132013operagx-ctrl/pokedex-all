import {
  formatPokemonDisplayName,
  getGenerationById,
  PokemonEntry,
  PokemonStat,
  SEED_POKEMON,
} from '../data/pokemonSeed';
import { PokemonTypeId } from '../data/types';

const POKEMON_LIST_CACHE_KEY = 'pokedex_national_index_v1';
const POKEMON_DETAIL_CACHE_KEY = 'pokedex_details_cache_v2';
const REGIONAL_DEX_CACHE_PREFIX = 'pokedex_regional_dex_v1_';
const TYPE_CACHE_PREFIX = 'pokedex_type_ids_v1_';

export interface RegionalPokedexOption {
  id: string;
  label: string;
  apiName: string;
}

export const REGIONAL_POKEDEXES: RegionalPokedexOption[] = [
  { id: 'national', label: 'Pokédex Nacional', apiName: 'national' },
  { id: 'kanto', label: 'Kanto (Gen I)', apiName: 'kanto' },
  { id: 'original-johto', label: 'Johto (Gen II)', apiName: 'original-johto' },
  { id: 'hoenn', label: 'Hoenn (Gen III)', apiName: 'hoenn' },
  { id: 'original-sinnoh', label: 'Sinnoh (Gen IV)', apiName: 'original-sinnoh' },
  { id: 'original-unova', label: 'Unova (Gen V)', apiName: 'original-unova' },
  { id: 'kalos-central', label: 'Kalos Central (Gen VI)', apiName: 'kalos-central' },
  { id: 'kalos-coastal', label: 'Kalos Costeira (Gen VI)', apiName: 'kalos-coastal' },
  { id: 'kalos-mountain', label: 'Kalos Montanha (Gen VI)', apiName: 'kalos-mountain' },
  { id: 'original-alola', label: 'Alola (Gen VII)', apiName: 'original-alola' },
  { id: 'galar', label: 'Galar (Gen VIII)', apiName: 'galar' },
  { id: 'hisui', label: 'Hisui (Legends)', apiName: 'hisui' },
  { id: 'paldea', label: 'Paldea (Gen IX)', apiName: 'paldea' },
];

export function getPokemonCryUrls(id: number): { latest: string; legacy: string } {
  return {
    latest: `https://githubusercontent.com{id}.ogg`,
    legacy: `https://githubusercontent.com{id}.ogg`,
  };
}

const memoryDetailCache = new Map<number, PokemonEntry>();

for (const entry of SEED_POKEMON) {
  memoryDetailCache.set(entry.id, {
    ...entry,
    cryUrl: entry.cryUrl ?? getPokemonCryUrls(entry.id).latest,
  });
}

try {
  const raw = localStorage.getItem(POKEMON_DETAIL_CACHE_KEY);
  if (raw) {
    const parsed = JSON.parse(raw) as Record<string, PokemonEntry>;
    for (const [idStr, entry] of Object.entries(parsed)) {
      const id = Number(idStr);
      if (Number.isFinite(id) && entry && entry.types?.length > 0) {
        memoryDetailCache.set(id, entry);
      }
    }
  }
} catch {
  // Ignore localStorage parse/access issues
}

function persistDetailCache() {
  try {
    const obj: Record<string, PokemonEntry> = {};
    const entries = Array.from(memoryDetailCache.entries()).slice(-250);
    for (const [id, entry] of entries) {
      obj[String(id)] = entry;
    }
    localStorage.setItem(POKEMON_DETAIL_CACHE_KEY, JSON.stringify(obj));
  } catch {
    // Ignore quota errors
  }
}

export function getCachedPokemon(id: number): PokemonEntry | undefined {
  return memoryDetailCache.get(id);
}

export async function fetchNationalIndex(): Promise<PokemonEntry[]> {
  try {
    const cachedRaw = localStorage.getItem(POKEMON_LIST_CACHE_KEY);
    if (cachedRaw) {
      const parsed = JSON.parse(cachedRaw) as Array<{ id: number; slug: string }>;
      if (Array.isArray(parsed) && parsed.length >= 1000) {
        return parsed.map((item) => {
          const cached = memoryDetailCache.get(item.id);
          if (cached) return cached;
          return {
            id: item.id,
            slug: item.slug,
            name: formatPokemonDisplayName(item.slug),
            types: [],
            generation: getGenerationById(item.id),
            cryUrl: getPokemonCryUrls(item.id).latest,
            detailsLoaded: false,
          };
        });
      }
    }
  } catch {
    // Proceed to network fetch
  }

  try {
    const res = await fetch('https://pokeapi.co');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as {
      results: Array<{ name: string; url: string }>;
    };

    const indexList: Array<{ id: number; slug: string }> = data.results
      .map((item) => {
        const match = item.url.match(/\/pokemon\/(\d+)\/?$/);
        const id = match ? Number(match[1]) : 0;
        return { id, slug: item.name };
      })
      .filter((item) => item.id >= 1 && item.id <= 1025);

    try {
      localStorage.setItem(POKEMON_LIST_CACHE_KEY, JSON.stringify(indexList));
    } catch {
      // Ignore storage error
    }

    return indexList.map((item) => {
      const cached = memoryDetailCache.get(item.id);
      if (cached) return cached;
      return {
        id: item.id,
        slug: item.slug,
        name: formatPokemonDisplayName(item.slug),
        types: [],
        generation: getGenerationById(item.id),
        cryUrl: getPokemonCryUrls(item.id).latest,
        detailsLoaded: false,
      };
    });
  } catch {
    return [...SEED_POKEMON];
  }
}

const regionalDexMemoryCache = new Map<string, Map<number, number>>();

/**
 * Retorna um Map<nationalId, regionalEntryNumber> para a Pokédex regional escolhida.
 */
export async function fetchRegionalPokedexMap(
  pokedexApiName: string
): Promise<Map<number, number>> {
  if (pokedexApiName === 'national') {
    return new Map();
  }

  const memHit = regionalDexMemoryCache.get(pokedexApiName);
  if (memHit) return memHit;

  try {
    const raw = localStorage.getItem(REGIONAL_DEX_CACHE_PREFIX + pokedexApiName);
    if (raw) {
      const parsed = JSON.parse(raw) as Array<[number, number]>;
      const map = new Map<number, number>(parsed);
      if (map.size > 0) {
        regionalDexMemoryCache.set(pokedexApiName, map);
        return map;
      }
    }
  } catch {
    // Ignore storage error
  }

  try {
    const res = await fetch(`https://pokeapi.co{pokedexApiName}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as {
      pokemon_entries: Array<{
        entry_number: number;
        pokemon_species: { url: string };
      }>;
    };

    const map = new Map<number, number>();
    for (const item of data.pokemon_entries ?? []) {
      const match = item.pokemon_species?.url?.match(/\/pokemon-species\/(\d+)\/?$/);
      const nationalId = match ? Number(match[1]) : 0;
      if (nationalId >= 1 && nationalId <= 1025) {
        map.set(nationalId, item.entry_number);
      }
    }

    regionalDexMemoryCache.set(pokedexApiName, map);
    try {
      localStorage.setItem(
        REGIONAL_DEX_CACHE_PREFIX + pokedexApiName,
        JSON.stringify(Array.from(map.entries()))
      );
    } catch {
      // Ignore storage quota
    }
    return map;
  } catch {
    return new Map();
  }
}

const typeIdsMemoryCache = new Map<PokemonTypeId, number[]>();

export async function fetchPokemonIdsByType(typeId: PokemonTypeId): Promise<number[]> {
  const mem = typeIdsMemoryCache.get(typeId);
  if (mem) return mem;

  try {
    const raw = localStorage.getItem(TYPE_CACHE_PREFIX + typeId);
    if (raw) {
      const parsed = JSON.parse(raw) as number[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        typeIdsMemoryCache.set(typeId, parsed);
        return parsed;
      }
    }
  } catch {
    // Ignore
  }

  try {
    const res = await fetch(`https://pokeapi.co{typeId}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as {
      pokemon: Array<{ pokemon: { url: string } }>;
    };
    const ids = (data.pokemon ?? [])
      .map((p) => {
        const m = p.pokemon.url.match(/\/pokemon\/(\d+)\/?$/);
        return m ? Number(m[1]) : 0;
      })
      .filter((id) => id >= 1 && id <= 1025);

    typeIdsMemoryCache.set(typeId, ids);
    try {
      localStorage.setItem(TYPE_CACHE_PREFIX + typeId, JSON.stringify(ids));
    } catch {
      // Ignore
    }
    return ids;
  } catch {
    return SEED_POKEMON.filter((p) => p.types.includes(typeId)).map((p) => p.id);
  }
}

const STAT_KEY_MAP: Record<string, { key: PokemonStat['key']; labelPt: string }> = {
  hp: { key: 'hp', labelPt: 'PS (HP)' },
  attack: { key: 'atk', labelPt: 'Ataque' },
  defense: { key: 'def', labelPt: 'Defesa' },
  'special-attack': { key: 'spa', labelPt: 'At. Esp.' },
  'special-defense': { key: 'spd', labelPt: 'Def. Esp.' },
  speed: { key: 'spe', labelPt: 'Velocidade' },
};

const pendingFetches = new Map<number, Promise<PokemonEntry | null>>();

export async function fetchPokemonDetails(id: number, includeSpecies = false): Promise<PokemonEntry | null> {
  const existing = memoryDetailCache.get(id);
  if (existing && existing.detailsLoaded && (!includeSpecies || existing.description)) {
    return existing;
  }

  const pending = pendingFetches.get(id);
  if (pending && !includeSpecies) {
    return pending;
  }

  const task = (async (): Promise<PokemonEntry | null> => {
    try {
      const res = await fetch(`https://pokeapi.co{id}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();

      const types: PokemonTypeId[] = (data.types as Array<{ slot: number; type: { name: string } }>)
        .sort((a, b) => a.slot - b.slot)
        .map((t) => t.type.name as PokemonTypeId);

      const stats: PokemonStat[] = (data.stats as Array<{ base_stat: number; stat: { name: string } }>)
        .map((s) => {
          const mapped = STAT_KEY_MAP[s.stat.name];
          if (!mapped) return null;
          return {
            key: mapped.key,
            labelPt: mapped.labelPt,
            value: s.base_stat,
          };
        })
        .filter((s): s is PokemonStat => s !== null);

      const baseStatTotal = stats.reduce((sum, s) => sum + s.value, 0);

      const abilities = (data.abilities as Array<{ is_hidden: boolean; ability: { name: string } }>).map((a) => ({
        name: formatPokemonDisplayName(a.ability.name),
        isHidden: a.is_hidden,
      }));

      let genus = existing?.genus;
      let description = existing?.description;

      if (includeSpecies) {
        try {
          const spRes = await fetch(`https://pokeapi.co{id}`);
          if (spRes.ok) {
            const spData = await spRes.json();
            const genera = (spData.genera as Array<{ genus: string; language: { name: string } }>) ?? [];
            const ptGenus = genera.find((g) => g.language.name === 'pt-BR' || g.language.name === 'pt');
            const enGenus = genera.find((g) => g.language.name === 'en');
            genus = ptGenus?.genus ?? enGenus?.genus ?? genus;

            const entries = (spData.flavor_text_entries as Array<{ flavor_text: string; language: { name: string } }>) ?? [];
            const ptEntry = entries.find((e) => e.language.name === 'pt-BR' || e.language.name === 'pt');
            const esOrEnEntry = entries.find((e) => e.language.name === 'en');
            const chosen = ptEntry ?? esOrEnEntry;
            if (chosen) {
              description = chosen.flavor_text.replace(/[\n\f\r]+/g, ' ').replace(/\s+/g, ' ').trim();
            }
          }
        } catch {
          // Optional species metadata
        }
      }

      const defaultCries = getPokemonCryUrls(id);

      const entry: PokemonEntry = {
        id,
        slug: data.name,
        name: formatPokemonDisplayName(data.name),
        types,
        generation: getGenerationById(id),
        heightM: typeof data.height === 'number' ? Number((data.height / 10).toFixed(1)) : undefined,
        weightKg: typeof data.weight === 'number' ? Number((data.weight / 10).toFixed(1)) : undefined,
        abilities,
        stats,
        baseStatTotal,
        genus,
        description,
        cryUrl: data.cries?.latest ?? data.cries?.legacy ?? defaultCries.latest,
        detailsLoaded: true,
      };

      memoryDetailCache.set(id, entry);
      persistDetailCache();
      return entry;
    } catch {
      return existing ?? null;
    } finally {
      pendingFetches.delete(id);
    }
  })();

  pendingFetches.set(id, task);
  return task;
}

export async function fetchPokemonBatch(
  ids: number[],
  onItemLoaded?: (entry: PokemonEntry) => void
): Promise<PokemonEntry[]> {
  const toFetch = ids.filter((id) => !memoryDetailCache.get(id)?.detailsLoaded);
  const results: PokemonEntry[] = [];

  for (const id of ids) {
    const cached = memoryDetailCache.get(id);
    if (cached?.detailsLoaded) {
      results.push(cached);
    }
  }

  const chunkSize = 6;
  for (let i = 0; i < toFetch.length; i += chunkSize) {
    const chunk = toFetch.slice(i, i + chunkSize);
    const loaded = await Promise.all(chunk.map((id) => fetchPokemonDetails(id, false)));
    for (const item of loaded) {
      if (item) {
        results.push(item);
        onItemLoaded?.(item);
      }
    }
  }

  return results;
}
