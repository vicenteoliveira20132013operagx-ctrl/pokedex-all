import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
  X,
} from 'lucide-react';
import {
  formatPokedexNumber,
  GENERATIONS,
  getRegionByGeneration,
  PokemonEntry,
} from '../data/pokemonSeed';
import { POKEMON_TYPES, PokemonTypeId, TYPE_MAP } from '../data/types';
import {
  fetchPokemonBatch,
  fetchPokemonIdsByType,
  getCachedPokemon,
} from '../services/pokeapi';
import { PokemonArtwork } from './PokemonArtwork';
import { TypeBadge } from './TypeBadge';

interface PokedexExplorerProps {
  allPokemon: PokemonEntry[];
  indexLoading: boolean;
  selectedGen: number | 'all';
  onChangeGen: (gen: number | 'all') => void;
  currentPage: number;
  onChangePage: (page: number) => void;
  onTotalPagesChange?: (totalPages: number, totalItems: number) => void;
  selectedTypeFilter: PokemonTypeId | 'all';
  secondaryTypeFilter: PokemonTypeId | 'all';
  onChangeTypeFilter: (primary: PokemonTypeId | 'all', secondary?: PokemonTypeId | 'all') => void;
  onSelectPokemon: (pokemon: PokemonEntry) => void;
  teamIds: Set<number>;
  isTeamFull: boolean;
  onToggleTeam: (pokemon: PokemonEntry) => void;
}

const PAGE_SIZE = 24;

export function PokedexExplorer({
  allPokemon,
  indexLoading,
  selectedGen,
  onChangeGen,
  currentPage,
  onChangePage,
  onTotalPagesChange,
  selectedTypeFilter,
  secondaryTypeFilter,
  onChangeTypeFilter,
  onSelectPokemon,
  teamIds,
  isTeamFull,
  onToggleTeam,
}: PokedexExplorerProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'id' | 'name'>('id');

  const [typeMatchedIds, setTypeMatchedIds] = useState<Set<number> | null>(null);
  const [loadingTypeFilter, setLoadingTypeFilter] = useState(false);

  const [, setLoadedTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    if (selectedTypeFilter === 'all') {
      setTypeMatchedIds(null);
      setLoadingTypeFilter(false);
      return;
    }

    setLoadingTypeFilter(true);
    const load = async () => {
      const primaryIds = await fetchPokemonIdsByType(selectedTypeFilter);
      if (secondaryTypeFilter !== 'all' && secondaryTypeFilter !== selectedTypeFilter) {
        const secondaryIds = await fetchPokemonIdsByType(secondaryTypeFilter);
        const secondarySet = new Set(secondaryIds);
        if (!cancelled) {
          setTypeMatchedIds(new Set(primaryIds.filter((id) => secondarySet.has(id))));
          setLoadingTypeFilter(false);
        }
      } else {
        if (!cancelled) {
          setTypeMatchedIds(new Set(primaryIds));
          setLoadingTypeFilter(false);
        }
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [selectedTypeFilter, secondaryTypeFilter]);

  const filteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase().replace(/^#/, '');
    const list = allPokemon.filter((p) => {
      if (selectedGen !== 'all' && p.generation !== selectedGen) return false;
      if (typeMatchedIds !== null && !typeMatchedIds.has(p.id)) return false;
      if (q) {
        const idStr = String(p.id);
        const paddedId = String(p.id).padStart(4, '0');
        const matchesName = p.name.toLowerCase().includes(q) || p.slug.toLowerCase().includes(q);
        const matchesId = idStr === q || paddedId.includes(q);
        if (!matchesName && !matchesId) return false;
      }
      return true;
    });

    if (sortBy === 'name') {
      return [...list].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
    }
    return [...list].sort((a, b) => a.id - b.id);
  }, [allPokemon, selectedGen, typeMatchedIds, searchQuery, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredList.length / PAGE_SIZE));

  useEffect(() => {
    onTotalPagesChange?.(totalPages, filteredList.length);
  }, [totalPages, filteredList.length, onTotalPagesChange]);

  useEffect(() => {
    onChangePage(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery, selectedGen, selectedTypeFilter, secondaryTypeFilter, sortBy]);

  const pageSlice = useMemo(() => {
    const safePage = Math.min(currentPage, totalPages);
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredList.slice(start, start + PAGE_SIZE);
  }, [filteredList, currentPage, totalPages]);

  useEffect(() => {
    if (pageSlice.length === 0) return;
    let cancelled = false;
    const ids = pageSlice.map((p) => p.id);
    const missing = ids.filter((id) => !getCachedPokemon(id)?.detailsLoaded);
    if (missing.length === 0) return;

    fetchPokemonBatch(missing, () => {
      if (!cancelled) {
        setLoadedTick((t) => t + 1);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [pageSlice]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedGen !== 'all' ||
    selectedTypeFilter !== 'all';

  return (
    <section aria-labelledby="pokedex-heading" className="space-y-5">
      {/* Header & Quick Stats */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="space-y-1 max-w-2xl">
          <h1 id="pokedex-heading" className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
            Enciclopédia Pokédex Nacional
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Sprites em pixel art, atributos base e fraquezas defensivas atualizadas de Kanto até Paldea.
          </p>
        </div>

        <div className="flex items-center gap-5 text-sm shrink-0">
          <div>
            <div className="text-xs text-slate-500">Encontrados</div>
            <div className="font-mono text-lg font-bold tabular-nums text-slate-900">
              {filteredList.length}
            </div>
          </div>
          <div className="h-8 w-px bg-slate-200" aria-hidden="true" />
          <div>
            <div className="text-xs text-slate-500">Tipos Oficiais</div>
            <div className="font-mono text-lg font-bold tabular-nums text-slate-900">18</div>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_210px_180px] gap-3">
          {/* Search Input */}
          <div className="relative">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por nome ou número (ex: Charizard, #0006, Garchomp)..."
              aria-label="Buscar Pokémon por nome ou número"
              className="w-full pl-10 pr-9 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label="Limpar busca"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Generation Select */}
          <select
            value={selectedGen}
            onChange={(e) =>
              onChangeGen(e.target.value === 'all' ? 'all' : Number(e.target.value))
            }
            aria-label="Filtrar por geração"
            className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
          >
            <option value="all">Todas as gerações (I–IX)</option>
            {GENERATIONS.map((gen) => (
              <option key={gen.id} value={gen.id}>
                {gen.label} · {gen.region}
              </option>
            ))}
          </select>

          {/* Sort Select */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'id' | 'name')}
            aria-label="Ordenar resultados"
            className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
          >
            <option value="id">Número Nacional (#)</option>
            <option value="name">Ordem Alfabética (A–Z)</option>
          </select>
        </div>

        {/* Type Filter Strip */}
        <div className="space-y-2 pt-2 border-t border-slate-200/80">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">
              Filtrar por tipo{secondaryTypeFilter !== 'all' ? ` (${TYPE_MAP[selectedTypeFilter as PokemonTypeId]?.namePt} + ${TYPE_MAP[secondaryTypeFilter]?.namePt})` : ''}:
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  onChangeGen('all');
                  onChangeTypeFilter('all', 'all');
                }}
                className="text-xs font-semibold text-[#DC0A2D] hover:text-[#9E0620] cursor-pointer"
              >
                Limpar filtros
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => onChangeTypeFilter('all', 'all')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                selectedTypeFilter === 'all'
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              Todos
            </button>
            {POKEMON_TYPES.map((t) => {
              const isPrimary = selectedTypeFilter === t.id;
              const isSecondary = secondaryTypeFilter === t.id;
              return (
                <TypeBadge
                  key={t.id}
                  type={t.id}
                  size="xs"
                  active={isPrimary || isSecondary}
                  onClick={() => {
                    if (isPrimary) {
                      onChangeTypeFilter(secondaryTypeFilter, 'all');
                    } else if (isSecondary) {
                      onChangeTypeFilter(selectedTypeFilter, 'all');
                    } else if (selectedTypeFilter === 'all') {
                      onChangeTypeFilter(t.id, 'all');
                    } else {
                      onChangeTypeFilter(selectedTypeFilter, t.id);
                    }
                  }}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* Grid State */}
      {indexLoading || loadingTypeFilter ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array.from({ length: 12 }).map((_, i) => (
            <div
              key={i}
              className="bg-white border border-slate-200 rounded-xl p-4 h-[204px] animate-pulse flex flex-col justify-between"
            >
              <div className="h-4 w-24 bg-slate-100 rounded" />
              <div className="w-24 h-24 mx-auto bg-slate-100 rounded-lg" />
              <div className="h-5 w-32 bg-slate-100 rounded" />
            </div>
          ))}
        </div>
      ) : pageSlice.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
          <h3 className="text-base font-bold text-slate-900">Nenhum Pokémon encontrado</h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Tente ajustar o termo de busca, mudar a geração selecionada ou remover um dos filtros de tipo.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              onChangeGen('all');
              onChangeTypeFilter('all', 'all');
            }}
            className="inline-flex items-center px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            Mostrar todos os Pokémon
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {pageSlice.map((entry) => {
              const resolved = getCachedPokemon(entry.id) ?? entry;
              const inTeam = teamIds.has(resolved.id);

              return (
                <article
                  key={resolved.id}
                  className="bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-4 flex flex-col justify-between transition-colors relative group"
                >
                  {/* Top row: Unboxed metadata + quick team button */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs text-slate-500 font-mono tabular-nums">
                      <span>{formatPokedexNumber(resolved.id)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-sans">{getRegionByGeneration(resolved.generation)}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleTeam(resolved)}
                      disabled={!inTeam && isTeamFull}
                      title={
                        inTeam
                          ? 'Remover da equipe'
                          : isTeamFull
                          ? 'Equipe cheia (6/6)'
                          : 'Adicionar à equipe'
                      }
                      className={`p-1.5 rounded-md border text-xs font-semibold transition-colors cursor-pointer disabled:opacity-40 ${
                        inTeam
                          ? 'bg-emerald-700 text-white border-emerald-700'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                      aria-label={inTeam ? `Remover ${resolved.name} da equipe` : `Adicionar ${resolved.name} à equipe`}
                    >
                      {inTeam ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                    </button>
                  </div>

                  {/* Clickable Pixel Sprite (96x96 native 1x scale) & Title */}
                  <button
                    type="button"
                    onClick={() => onSelectPokemon(resolved)}
                    className="my-2 flex flex-col items-center text-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 rounded-lg"
                  >
                    <PokemonArtwork
                      id={resolved.id}
                      name={resolved.name}
                      variant="pixel"
                      className="w-24 h-24 group-hover:scale-110 transition-transform duration-150"
                    />
                    <h2 className="mt-1.5 text-base font-bold text-slate-900 group-hover:text-[#DC0A2D] transition-colors">
                      {resolved.name}
                    </h2>
                  </button>

                  {/* Bottom row: Types & BST */}
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 min-h-[34px]">
                    {resolved.types.length > 0 ? (
                      <div className="flex items-center gap-1.5">
                        {resolved.types.map((t) => (
                          <TypeBadge key={t} type={t} size="xs" />
                        ))}
                      </div>
                    ) : (
                      <div className="h-5 w-24 bg-slate-100 rounded animate-pulse" />
                    )}

                    {resolved.baseStatTotal !== undefined && (
                      <span className="text-[11px] font-mono tabular-nums text-slate-500 shrink-0">
                        BST {resolved.baseStatTotal}
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <nav
              aria-label="Paginação da Pokédex"
              className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 border-t border-slate-200"
            >
              <p className="text-xs text-slate-500 font-mono tabular-nums">
                Página {currentPage} de {totalPages} · Exibindo {pageSlice.length} de {filteredList.length} Pokémon
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onChangePage(Math.max(1, currentPage - 1));
                    document.getElementById('classic-pokedex-screen')?.scrollTo({ top: 0, behavior: 'smooth' });
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  disabled={currentPage <= 1}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                  <span>Anterior</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onChangePage(Math.min(totalPages, currentPage + 1));
                    document.getElementById('classic-pokedex-screen')?.scrollTo({ top: 0, behavior: 'smooth' });
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  disabled={currentPage >= totalPages}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  <span>Próxima</span>
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </nav>
          )}
        </>
      )}
    </section>
  );
}
