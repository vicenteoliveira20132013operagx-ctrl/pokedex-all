import {
  formatPokemonDisplayName,
  getGenerationById,
  PokemonEntry,
  PokemonStat,
  SEED_POKEMON,
} from '../data/pokemonSeed';
import { PokemonTypeId } from '../data/types';

const POKEMON_LIST_CACHE_KEY = 'pokedex_national_index_v1';
const POKEMON_DETAIL_CACHE_KEY = 'pokedex_details_cache_v1';

const memoryDetailCache = new Map<number, PokemonEntry>();

// Seed initial memory cache from curated seed entries
for (const entry of SEED_POKEMON) {
  memoryDetailCache.set(entry.id, entry);
}

// Hydrate detail cache from localStorage safely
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
    // Store up to 250 most recent cached entries to keep localStorage fast and compact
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
            detailsLoaded: false,
          };
        });
      }
    }
  } catch {
    // Proceed to network fetch
  }

  try {
    const res = await fetch('https://pokeapi.co/api/v2/pokemon?limit=1025&offset=0');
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
        detailsLoaded: false,
      };
    });
  } catch {
    // Graceful fallback to rich seed dataset
    return [...SEED_POKEMON];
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
      const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${id}`);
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
          const spRes = await fetch(`https://pokeapi.co/api/v2/pokemon-species/${id}`);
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
        cryUrl: data.cries?.latest ?? data.cries?.legacy ?? undefined,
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

  // Concurrency-limited batch fetch (6 at a time)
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

export async function fetchPokemonIdsByType(typeId: PokemonTypeId): Promise<number[]> {
  try {
    const res = await fetch(`https://pokeapi.co/api/v2/type/${typeId}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const list = (data.pokemon as Array<{ pokemon: { url: string } }>)
      .map((entry) => {
        const match = entry.pokemon.url.match(/\/pokemon\/(\d+)\/?$/);
        return match ? Number(match[1]) : 0;
      })
      .filter((id) => id >= 1 && id <= 1025);
    return Array.from(new Set(list)).sort((a, b) => a - b);
  } catch {
    return SEED_POKEMON.filter((p) => p.types.includes(typeId)).map((p) => p.id);
  }
}
