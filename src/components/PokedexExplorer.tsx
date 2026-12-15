import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
  Sparkles,
  Volume2,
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
  fetchRegionalPokedexMap,
  getCachedPokemon,
  getPokemonCryUrls,
  REGIONAL_POKEDEXES,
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
  onSelectPokemon: (pokemon: PokemonEntry, initialShiny?: boolean) => void;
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
  const [showShiny, setShowShiny] = useState(false);

  const [selectedRegionalDex, setSelectedRegionalDex] = useState<string>('national');
  const [regionalDexMap, setRegionalDexMap] = useState<Map<number, number>>(new Map());
  const [loadingRegionalDex, setLoadingRegionalDex] = useState(false);

  const [playingCryId, setPlayingCryId] = useState<number | null>(null);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);

  const [typeMatchedIds, setTypeMatchedIds] = useState<Set<number> | null>(null);
  const [loadingTypeFilter, setLoadingTypeFilter] = useState(false);

  const [, setLoadedTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    if (selectedRegionalDex === 'national') {
      setRegionalDexMap(new Map());
      setLoadingRegionalDex(false);
      return;
    }

    setLoadingRegionalDex(true);
    fetchRegionalPokedexMap(selectedRegionalDex).then((map) => {
      if (!cancelled) {
        setRegionalDexMap(map);
        setLoadingRegionalDex(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [selectedRegionalDex]);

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

  function handlePlayCardCry(e: React.MouseEvent, id: number) {
    e.stopPropagation();
    try {
      if (activeAudioRef.current) {
        activeAudioRef.current.pause();
        activeAudioRef.current = null;
      }
      const urls = getPokemonCryUrls(id);
      const audio = new Audio(urls.latest);
      audio.volume = 0.4;
      activeAudioRef.current = audio;
      setPlayingCryId(id);

      audio.onended = () => setPlayingCryId((prev) => (prev === id ? null : prev));
      audio.onerror = () => {
        const fallbackAudio = new Audio(urls.legacy);
        fallbackAudio.volume = 0.4;
        activeAudioRef.current = fallbackAudio;
        fallbackAudio.onended = () => setPlayingCryId((prev) => (prev === id ? null : prev));
        fallbackAudio.onerror = () => setPlayingCryId(null);
        void fallbackAudio.play();
      };
      void audio.play();
    } catch {
      setPlayingCryId(null);
    }
  }

  const isRegionalMode = selectedRegionalDex !== 'national' && regionalDexMap.size > 0;

  const filteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase().replace(/^#/, '');
    const numericQuery = /^\d+$/.test(q) ? Number(q) : null;

    const list = allPokemon.filter((p) => {
      if (isRegionalMode && !regionalDexMap.has(p.id)) return false;
      if (selectedGen !== 'all' && p.generation !== selectedGen) return false;
      if (typeMatchedIds !== null && !typeMatchedIds.has(p.id)) return false;

      if (q) {
        const matchesName =
          p.name.toLowerCase().includes(q) || p.slug.toLowerCase().includes(q);

        const nationalStr = String(p.id);
        const nationalPadded = String(p.id).padStart(4, '0');
        const matchesNational =
          (numericQuery !== null && p.id === numericQuery) ||
          nationalStr === q ||
          nationalPadded.includes(q);

        const regionalNum = isRegionalMode ? regionalDexMap.get(p.id) : undefined;
        const matchesRegional =
          regionalNum !== undefined &&
          ((numericQuery !== null && regionalNum === numericQuery) ||
            String(regionalNum) === q ||
            String(regionalNum).padStart(3, '0').includes(q));

        if (!matchesName && !matchesNational && !matchesRegional) return false;
      }
      return true;
    });

    if (sortBy === 'name') {
      return [...list].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
    }

    if (isRegionalMode) {
      return [...list].sort(
        (a, b) => (regionalDexMap.get(a.id) ?? 9999) - (regionalDexMap.get(b.id) ?? 9999)
      );
    }

    return [...list].sort((a, b) => a.id - b.id);
  }, [
    allPokemon,
    isRegionalMode,
    regionalDexMap,
    selectedGen,
    typeMatchedIds,
    searchQuery,
    sortBy,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredList.length / PAGE_SIZE));

  useEffect(() => {
    onTotalPagesChange?.(totalPages, filteredList.length);
  }, [totalPages, filteredList.length, onTotalPagesChange]);

  useEffect(() => {
    onChangePage(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery, selectedGen, selectedRegionalDex, selectedTypeFilter, secondaryTypeFilter, sortBy]);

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
    selectedRegionalDex !== 'national' ||
    selectedTypeFilter !== 'all';

  const currentRegionalLabel =
    REGIONAL_POKEDEXES.find((r) => r.id === selectedRegionalDex)?.label ?? 'Pokédex Nacional';

  return (
    <section aria-labelledby="pokedex-heading" className="space-y-5">
      {/* Header & Quick Stats */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="space-y-1 max-w-2xl">
          <h1 id="pokedex-heading" className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
            Enciclopédia Pokédex Nacional
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Sprites em pixel art, formas Shiny, gritos originais e numeração regional atualizada de Kanto até Paldea.
          </p>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <button
            type="button"
            onClick={() => setShowShiny((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
              showShiny
                ? 'bg-amber-500 text-white border-amber-600 shadow-sm'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
            aria-pressed={showShiny}
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{showShiny ? 'Modo Shiny: ON' : 'Ver Shinys'}</span>
          </button>

          <div className="h-8 w-px bg-slate-200" aria-hidden="true" />
          <div>
            <div className="text-xs text-slate-500">Encontrados</div>
            <div className="font-mono text-lg font-bold tabular-nums text-slate-900">
              {filteredList.length}
            </div>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_200px_195px_170px] gap-3">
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
              placeholder={
                isRegionalMode
                  ? `Buscar por nome ou nº de ${currentRegionalLabel} (ex: #001, 25)...`
                  : 'Buscar por nome ou nº (ex: Charizard, #0006, 25)...'
              }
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

          {/* Regional Pokedex Select */}
          <select
            value={selectedRegionalDex}
            onChange={(e) => setSelectedRegionalDex(e.target.value)}
            aria-label="Selecionar Pokédex de região"
            className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-slate-900"
          >
            {REGIONAL_POKEDEXES.map((dex) => (
              <option key={dex.id} value={dex.id}>
                {dex.label}
              </option>
            ))}
          </select>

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
            <option value="id">
              {isRegionalMode ? 'Nº da Região (#)' : 'Nº Nacional (#)'}
            </option>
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
                  setSelectedRegionalDex('national');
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
      {indexLoading || loadingTypeFilter || loadingRegionalDex ? (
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
            Tente ajustar o termo de busca, mudar a Pokédex regional/geração ou remover um dos filtros de tipo.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              onChangeGen('all');
              setSelectedRegionalDex('national');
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
              const regionalNumber = isRegionalMode ? regionalDexMap.get(resolved.id) : undefined;
              const isPlayingCry = playingCryId === resolved.id;

              return (
                <article
                  key={resolved.id}
                  className={`bg-white border rounded-xl p-4 flex flex-col justify-between transition-colors relative group ${
                    showShiny
                      ? 'border-amber-200 hover:border-amber-400'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {/* Top row: Number (Regional + National) + Audio + Quick team button */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs text-slate-500 font-mono tabular-nums min-w-0">
                      {regionalNumber !== undefined ? (
                        <>
                          <span className="font-bold text-slate-900">
                            #{String(regionalNumber).padStart(3, '0')}
                          </span>
                          <span className="text-[11px] text-slate-400">
                            (Nac. {formatPokedexNumber(resolved.id)})
                          </span>
                        </>
                      ) : (
                        <>
                          <span>{formatPokedexNumber(resolved.id)}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-sans truncate">
                            {getRegionByGeneration(resolved.generation)}
                          </span>
                        </>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => handlePlayCardCry(e, resolved.id)}
                        title={`Ouvir grito de ${resolved.name}`}
                        aria-label={`Ouvir grito de ${resolved.name}`}
                        className={`p-1.5 rounded-md border text-xs transition-colors cursor-pointer ${
                          isPlayingCry
                            ? 'bg-sky-600 text-white border-sky-600 animate-pulse'
                            : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50 hover:text-slate-900'
                        }`}
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>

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
                  </div>

                  {/* Clickable Pixel Sprite & Title */}
                  <button
                    type="button"
                    onClick={() => onSelectPokemon(resolved, showShiny)}
                    className="my-2 flex flex-col items-center text-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 rounded-lg relative"
                  >
                    {showShiny && (
                      <span className="absolute top-0 right-2 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">
                        <Sparkles className="w-2.5 h-2.5" /> Shiny
                      </span>
                    )}
                    <PokemonArtwork
                      id={resolved.id}
                      name={resolved.name}
                      shiny={showShiny}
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
                      <div className="h-5 w-20 bg-slate-100 rounded animate-pulse" />
                    )}

                    {resolved.baseStatTotal !== undefined && (
                      <span className="font-mono text-[11px] font-semibold tabular-nums text-slate-400">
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
            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200">
              <span className="text-xs text-slate-500">
                Página <strong className="text-slate-900">{currentPage}</strong> de{' '}
                <strong className="text-slate-900">{totalPages}</strong>
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onChangePage(Math.max(1, currentPage - 1))}
                  disabled={currentPage <= 1}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Anterior</span>
                </button>
                <button
                  type="button"
                  onClick={() => onChangePage(Math.min(totalPages, currentPage + 1))}
                  disabled={currentPage >= totalPages}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  <span>Próxima</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
