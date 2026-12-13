import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Dices,
  ExternalLink,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Swords,
  Volume2,
  X,
} from 'lucide-react';
import {
  formatPokedexNumber,
  getRegionByGeneration,
  PokemonEntry,
} from '../data/pokemonSeed';
import {
  computeDefenseBreakdown,
  DEFENSIVE_ABILITIES,
  DefensiveAbilityId,
  formatMultiplier,
  getDualTypeEffectiveness,
  matchDefensiveAbilityFromName,
  POKEMON_TYPES,
  PokemonTypeId,
  TYPE_MAP,
} from '../data/types';
import { fetchPokemonDetails, getCachedPokemon } from '../services/pokeapi';
import { PokemonArtwork } from './PokemonArtwork';
import { TypeBadge } from './TypeBadge';

interface PokemonWeaknessAnalyzerProps {
  allPokemon: PokemonEntry[];
  initialPokemonId?: number;
  teamIds: Set<number>;
  isTeamFull: boolean;
  onToggleTeam: (pokemon: PokemonEntry) => void;
  onOpenDetailModal: (pokemon: PokemonEntry) => void;
}

const POPULAR_PICKS: Array<{ id: number; name: string }> = [
  { id: 6, name: 'Charizard' },
  { id: 445, name: 'Garchomp' },
  { id: 248, name: 'Tyranitar' },
  { id: 1000, name: 'Gholdengo' },
  { id: 437, name: 'Bronzong' },
  { id: 292, name: 'Shedinja' },
  { id: 959, name: 'Tinkaton' },
  { id: 934, name: 'Garganacl' },
];

export function PokemonWeaknessAnalyzer({
  allPokemon,
  initialPokemonId = 6,
  teamIds,
  isTeamFull,
  onToggleTeam,
  onOpenDetailModal,
}: PokemonWeaknessAnalyzerProps) {
  const [selectedId, setSelectedId] = useState<number>(initialPokemonId);
  const [detailed, setDetailed] = useState<PokemonEntry | null>(() => {
    return (
      getCachedPokemon(initialPokemonId) ??
      allPokemon.find((p) => p.id === initialPokemonId) ??
      null
    );
  });
  const [loading, setLoading] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);

  const [selectedAbility, setSelectedAbility] = useState<DefensiveAbilityId>('none');
  const [teraType, setTeraType] = useState<PokemonTypeId | 'original'>('original');
  const [isShiny, setIsShiny] = useState(false);
  const [isBack, setIsBack] = useState(false);

  // Sync when user jumps directly to analyze a specific Pokémon
  useEffect(() => {
    setSelectedId(initialPokemonId);
  }, [initialPokemonId]);

  // Close search dropdown on outside click
  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  // Load full details (types, stats, abilities, cry) whenever selectedId changes
  useEffect(() => {
    let cancelled = false;
    const immediate =
      getCachedPokemon(selectedId) ??
      allPokemon.find((p) => p.id === selectedId) ??
      null;
    if (immediate) setDetailed(immediate);

    setTeraType('original');
    setIsShiny(false);
    setIsBack(false);

    setLoading(true);
    fetchPokemonDetails(selectedId, false).then((loaded) => {
      if (cancelled) return;
      if (loaded) {
        setDetailed(loaded);
        const firstDefensive = loaded.abilities
          ?.map((ab) => matchDefensiveAbilityFromName(ab.name))
          .find((id): id is DefensiveAbilityId => id !== null);
        setSelectedAbility(firstDefensive ?? 'none');
      } else if (immediate) {
        const firstDefensive = immediate.abilities
          ?.map((ab) => matchDefensiveAbilityFromName(ab.name))
          .find((id): id is DefensiveAbilityId => id !== null);
        setSelectedAbility(firstDefensive ?? 'none');
      }
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [selectedId, allPokemon]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase().replace(/^#/, '');
    if (!q) return allPokemon.slice(0, 8);
    const matches = allPokemon.filter((p) => {
      const idStr = String(p.id);
      const padded = idStr.padStart(4, '0');
      return (
        p.name.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        idStr === q ||
        padded.includes(q)
      );
    });
    return matches.slice(0, 8);
  }, [allPokemon, searchQuery]);

  const effectiveTypes: PokemonTypeId[] = useMemo(() => {
    if (teraType !== 'original') return [teraType];
    return detailed?.types ?? [];
  }, [detailed, teraType]);

  const defense = useMemo(() => {
    if (effectiveTypes.length === 0) return null;
    return computeDefenseBreakdown(effectiveTypes, selectedAbility);
  }, [effectiveTypes, selectedAbility]);

  // Individual multipliers map for showing modified numbers like 1.5x, 1.25x, 3x
  const multiplierMap = useMemo(() => {
    const map: Partial<Record<PokemonTypeId, number>> = {};
    if (effectiveTypes.length === 0) return map;
    for (const atk of POKEMON_TYPES) {
      map[atk.id] = getDualTypeEffectiveness(atk.id, effectiveTypes, selectedAbility);
    }
    return map;
  }, [effectiveTypes, selectedAbility]);

  // Defensive profile & counter strategy
  const bulkAnalysis = useMemo(() => {
    const stats = detailed?.stats;
    if (!stats || stats.length === 0) return null;
    const hp = stats.find((s) => s.key === 'hp')?.value ?? 0;
    const def = stats.find((s) => s.key === 'def')?.value ?? 0;
    const spd = stats.find((s) => s.key === 'spd')?.value ?? 0;
    const spe = stats.find((s) => s.key === 'spe')?.value ?? 0;

    let recommendedCategory: 'physical' | 'special' | 'balanced' = 'balanced';
    let summaryText =
      'Defesas Física e Especial equilibradas; escolha ataques pela maior vantagem de tipo.';
    if (def + 15 <= spd) {
      recommendedCategory = 'physical';
      summaryText = `Defesa Física (${def}) é bem menor que a Especial (${spd}) — priorize golpes Físicos.`;
    } else if (spd + 15 <= def) {
      recommendedCategory = 'special';
      summaryText = `Defesa Especial (${spd}) é bem menor que a Física (${def}) — priorize golpes Especiais.`;
    }

    return { hp, def, spd, spe, recommendedCategory, summaryText };
  }, [detailed]);

  const detectedAbilities = useMemo(() => {
    if (!detailed?.abilities) return [];
    return detailed.abilities.map((ab) => ({
      ...ab,
      matchedId: matchDefensiveAbilityFromName(ab.name),
    }));
  }, [detailed]);

  function handleSelectPokemon(id: number) {
    setSelectedId(id);
    setDropdownOpen(false);
    setSearchQuery('');
  }

  function handleRandomAnalyze() {
    if (allPokemon.length === 0) return;
    const pick = allPokemon[Math.floor(Math.random() * allPokemon.length)];
    handleSelectPokemon(pick.id);
  }

  function playCry() {
    if (!detailed?.cryUrl) return;
    try {
      const audio = new Audio(detailed.cryUrl);
      audio.volume = 0.35;
      void audio.play();
    } catch {
      // Ignore audio errors
    }
  }

  const inTeam = detailed ? teamIds.has(detailed.id) : false;
  const totalWeakCount = defense ? defense.quadWeak.length + defense.weak.length : 0;
  const totalResistCount = defense ? defense.resist.length + defense.quadResist.length : 0;

  // Recommended counter types sorted from highest multiplier downward
  const topCounters = useMemo(() => {
    if (!defense) return [];
    return defense.all
      .filter((item) => item.multiplier > 1)
      .sort((a, b) => b.multiplier - a.multiplier);
  }, [defense]);

  return (
    <section aria-labelledby="weakness-analyzer-heading" className="space-y-5">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="space-y-1 max-w-2xl">
          <h2 id="weakness-analyzer-heading" className="text-2xl font-bold tracking-tight text-slate-900">
            Analisador de Fraquezas por Pokémon
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Busque qualquer Pokémon para identificar automaticamente fraquezas (4× e 2×), impacto de habilidades defensivas, simulação de Tera Type e os melhores tipos para derrotá-lo.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRandomAnalyze}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-[#FACC15] hover:bg-[#EAB308] border border-[#713F12]/30 rounded-lg transition-colors cursor-pointer self-start shrink-0 whitespace-nowrap"
        >
          <Dices className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Analisar Aleatório</span>
        </button>
      </div>

      {/* Search & Quick Picks Bar */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center">
          {/* Autocomplete Search */}
          <div ref={searchBoxRef} className="relative flex-1">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onFocus={() => setDropdownOpen(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setDropdownOpen(true);
              }}
              placeholder="Buscar Pokémon para analisar (ex: Charizard, Garchomp, Bronzong, #0445)..."
              aria-label="Buscar Pokémon para analisar fraquezas"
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

            {dropdownOpen && searchResults.length > 0 && (
              <div
                role="listbox"
                aria-label="Sugestões de Pokémon"
                className="absolute left-0 right-0 top-full mt-1.5 z-30 bg-white border border-slate-200 rounded-xl shadow-lg max-h-72 overflow-y-auto divide-y divide-slate-100"
              >
                {searchResults.map((item) => {
                  const cached = getCachedPokemon(item.id) ?? item;
                  const isCurrent = item.id === selectedId;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="option"
                      aria-selected={isCurrent}
                      onClick={() => handleSelectPokemon(item.id)}
                      className={`w-full px-3 py-2 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                        isCurrent ? 'bg-red-50/70' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <PokemonArtwork
                          id={item.id}
                          name={item.name}
                          variant="pixel"
                          className="w-12 h-12 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-slate-900 truncate">
                            {cached.name}
                          </div>
                          <div className="text-xs font-mono tabular-nums text-slate-500">
                            {formatPokedexNumber(item.id)} · {getRegionByGeneration(item.generation)}
                          </div>
                        </div>
                      </div>
                      {cached.types.length > 0 && (
                        <div className="flex items-center gap-1 shrink-0">
                          {cached.types.map((t) => (
                            <TypeBadge key={t} type={t} size="xs" compact />
                          ))}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Popular Picks */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-xs font-medium text-slate-500 mr-1">Exemplos rápidos:</span>
          {POPULAR_PICKS.map((pick) => {
            const active = selectedId === pick.id;
            return (
              <button
                key={pick.id}
                type="button"
                onClick={() => handleSelectPokemon(pick.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {pick.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Analyzer Layout */}
      {detailed ? (
        <div className="grid grid-cols-1 lg:grid-cols-[290px_minmax(0,1fr)] gap-5 items-start">
          {/* LEFT COLUMN: Pokémon Card, Abilities & Tera Controls */}
          <div className="space-y-4">
            {/* Identity & Pixel Sprite Card */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col items-center text-center space-y-3">
              <div className="w-full flex items-center justify-between text-xs text-slate-500">
                <span className="font-mono font-semibold tabular-nums">
                  {formatPokedexNumber(detailed.id)}
                </span>
                <span>{getRegionByGeneration(detailed.generation)}</span>
              </div>

              <div className="w-24 h-24 sm:w-48 sm:h-48 flex items-center justify-center bg-slate-50 border border-slate-200/80 rounded-lg">
                <PokemonArtwork
                  id={detailed.id}
                  name={detailed.name}
                  shiny={isShiny}
                  back={isBack}
                  variant="pixel"
                  className="w-24 h-24 sm:w-48 sm:h-48"
                />
              </div>

              <div>
                <h3 className="text-xl font-bold text-slate-900">{detailed.name}</h3>
                {detailed.genus && (
                  <p className="text-xs text-slate-500 mt-0.5">{detailed.genus}</p>
                )}
              </div>

              {/* Active Types */}
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {effectiveTypes.length > 0 ? (
                  effectiveTypes.map((t) => <TypeBadge key={t} type={t} size="md" />)
                ) : (
                  <div className="h-6 w-28 bg-slate-100 rounded animate-pulse" />
                )}
              </div>
              {teraType !== 'original' && (
                <p className="text-[11px] font-semibold text-indigo-700">
                  Simulando Terastal: {TYPE_MAP[teraType].namePt}
                </p>
              )}

              {/* Sprite Controls */}
              <div className="grid grid-cols-2 gap-1.5 w-full pt-1">
                <button
                  type="button"
                  onClick={() => setIsShiny((v) => !v)}
                  className={`inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                    isShiny
                      ? 'bg-amber-500 text-white border-amber-600'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isShiny ? 'Shiny' : 'Normal'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsBack((v) => !v)}
                  className={`inline-flex items-center justify-center px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                    isBack
                      ? 'bg-sky-600 text-white border-sky-700'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <span>{isBack ? 'Costas' : 'Frente'}</span>
                </button>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col gap-1.5 w-full">
                {detailed.cryUrl && (
                  <button
                    type="button"
                    onClick={playCry}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Ouvir Som</span>
                  </button>
                )}

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onToggleTeam(detailed)}
                    disabled={!inTeam && isTeamFull}
                    className={`inline-flex items-center justify-center gap-1 px-2.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer disabled:opacity-50 ${
                      inTeam
                        ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                        : 'bg-[#DC0A2D] text-white hover:bg-[#B00824]'
                    }`}
                  >
                    {inTeam ? (
                      <>
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Na Equipe</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>+ Equipe</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenDetailModal(detailed)}
                    className="inline-flex items-center justify-center gap-1 px-2.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Ver Ficha</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Real Abilities & Defensive Modifier Selector */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="space-y-0.5">
                <h4 className="text-xs font-bold text-slate-900">Habilidades do Pokémon</h4>
                <p className="text-[11px] text-slate-500">
                  Habilidades defensivas alteram imunidades e multiplicadores reais em batalha.
                </p>
              </div>

              {loading && detectedAbilities.length === 0 ? (
                <div className="h-12 bg-slate-100 rounded animate-pulse" />
              ) : detectedAbilities.length > 0 ? (
                <div className="space-y-1.5">
                  {detectedAbilities.map((ab) => {
                    const hasModifier = ab.matchedId !== null;
                    const isSelected = hasModifier && selectedAbility === ab.matchedId;
                    return (
                      <button
                        key={ab.name}
                        type="button"
                        onClick={() => {
                          if (ab.matchedId) {
                            setSelectedAbility(
                              selectedAbility === ab.matchedId ? 'none' : ab.matchedId
                            );
                          } else {
                            setSelectedAbility('none');
                          }
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg border text-xs transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-slate-900 text-white border-slate-900'
                            : hasModifier
                            ? 'bg-emerald-50/70 text-emerald-950 border-emerald-200 hover:bg-emerald-100/70'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 font-semibold">
                          <span>
                            {ab.name}
                            {ab.isHidden && (
                              <span
                                className={`ml-1 font-normal ${
                                  isSelected ? 'text-slate-300' : 'text-slate-400'
                                }`}
                              >
                                (Oculta)
                              </span>
                            )}
                          </span>
                          {hasModifier && (
                            <span
                              className={`text-[10px] font-bold ${
                                isSelected ? 'text-emerald-300' : 'text-emerald-700'
                              }`}
                            >
                              {isSelected ? 'Ativa' : 'Aplicar'}
                            </span>
                          )}
                        </div>
                        {ab.matchedId && (
                          <div
                            className={`text-[11px] mt-0.5 ${
                              isSelected ? 'text-slate-300' : 'text-emerald-800'
                            }`}
                          >
                            {DEFENSIVE_ABILITIES.find((d) => d.id === ab.matchedId)?.effectPt}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              ) : null}

              <div className="pt-2 border-t border-slate-100 space-y-1.5">
                <label
                  htmlFor="analyzer-ability-override"
                  className="block text-[11px] font-semibold text-slate-600"
                >
                  Simular outra habilidade defensiva
                </label>
                <select
                  id="analyzer-ability-override"
                  value={selectedAbility}
                  onChange={(e) => setSelectedAbility(e.target.value as DefensiveAbilityId)}
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
                >
                  {DEFENSIVE_ABILITIES.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.namePt}
                    </option>
                  ))}
                </select>
              </div>

              {/* Tera Type Simulator */}
              <div className="pt-2 border-t border-slate-100 space-y-1.5">
                <label
                  htmlFor="analyzer-tera-select"
                  className="block text-[11px] font-semibold text-slate-600"
                >
                  Simular Tera Type (Gen IX)
                </label>
                <select
                  id="analyzer-tera-select"
                  value={teraType}
                  onChange={(e) => setTeraType(e.target.value as PokemonTypeId | 'original')}
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
                >
                  <option value="original">Tipagem Original</option>
                  {POKEMON_TYPES.map((t) => (
                    <option key={t.id} value={t.id}>
                      Tera {t.namePt} ({t.nameEn})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Diagnostic Report, Counters & Full Breakdown */}
          <div className="space-y-4">
            {/* Summary Metrics Strip */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <div className="text-xs text-slate-500">Fraqueza Crítica (4×)</div>
                <div className="text-2xl font-bold font-mono tabular-nums text-rose-700 mt-0.5">
                  {defense ? defense.quadWeak.length : '—'}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Total de Fraquezas</div>
                <div className="text-2xl font-bold font-mono tabular-nums text-rose-600 mt-0.5">
                  {defense ? totalWeakCount : '—'}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Resistências</div>
                <div className="text-2xl font-bold font-mono tabular-nums text-emerald-700 mt-0.5">
                  {defense ? totalResistCount : '—'}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Imunidades (0×)</div>
                <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                  {defense ? defense.immune.length : '—'}
                </div>
              </div>
            </div>

            {/* Tactical Counter & Bulk Recommendation */}
            {defense && (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Swords className="w-4 h-4 text-[#DC0A2D]" aria-hidden="true" />
                    <h4 className="text-sm font-bold text-slate-900">
                      Como derrotar {detailed.name}
                    </h4>
                  </div>

                  {bulkAnalysis && (
                    <span className="text-xs font-mono tabular-nums text-slate-600">
                      PS {bulkAnalysis.hp} · Def {bulkAnalysis.def} · Def. Esp. {bulkAnalysis.spd} · Vel {bulkAnalysis.spe}
                    </span>
                  )}
                </div>

                {topCounters.length > 0 ? (
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                      <span className="text-xs font-medium text-slate-600">
                        Melhores tipos ofensivos:
                      </span>
                      {topCounters.map((c) => (
                        <span
                          key={c.type}
                          className="inline-flex items-center gap-1"
                        >
                          <TypeBadge type={c.type} size="xs" />
                          <span
                            className={`text-xs font-mono font-bold tabular-nums ${
                              c.multiplier >= 3 ? 'text-rose-700' : 'text-rose-600'
                            }`}
                          >
                            {formatMultiplier(c.multiplier)}
                          </span>
                        </span>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-emerald-800 font-medium">
                    Esta combinação com a habilidade selecionada não possui fraquezas diretas por tipo.
                  </p>
                )}

                {bulkAnalysis && (
                  <div className="flex items-start gap-2 pt-1 border-t border-slate-200/80 text-xs text-slate-700">
                    <ShieldCheck className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{bulkAnalysis.summaryText}</span>
                  </div>
                )}
              </div>
            )}

            {/* Complete 6-Tier Defensive Breakdown */}
            {defense ? (
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 text-slate-700" aria-hidden="true" />
                    <h4 className="text-base font-bold text-slate-900">
                      Mapa Completo de Danos Recebidos
                    </h4>
                  </div>
                  {selectedAbility !== 'none' && (
                    <span className="text-xs font-semibold text-emerald-700">
                      Com {DEFENSIVE_ABILITIES.find((a) => a.id === selectedAbility)?.namePt}
                    </span>
                  )}
                </div>

                <div className="space-y-3">
                  <AnalyzerMultiplierRow
                    label="Fraqueza Crítica (4× / 3×)"
                    badgeClass="bg-rose-700 text-white"
                    types={defense.quadWeak}
                    multiplierMap={multiplierMap}
                    emptyText="Nenhuma fraqueza quádrupla"
                  />
                  <AnalyzerMultiplierRow
                    label="Fraqueza (2×)"
                    badgeClass="bg-rose-100 text-rose-800 border border-rose-200"
                    types={defense.weak}
                    multiplierMap={multiplierMap}
                    emptyText="Nenhuma fraqueza dupla"
                  />
                  <AnalyzerMultiplierRow
                    label="Dano Neutro (1×)"
                    badgeClass="bg-slate-100 text-slate-700"
                    types={defense.neutral}
                    multiplierMap={multiplierMap}
                    emptyText="Nenhum dano neutro"
                  />
                  <AnalyzerMultiplierRow
                    label="Resistência (½×)"
                    badgeClass="bg-emerald-100 text-emerald-800 border border-emerald-200"
                    types={defense.resist}
                    multiplierMap={multiplierMap}
                    emptyText="Nenhuma resistência simples"
                  />
                  <AnalyzerMultiplierRow
                    label="Resistência Dupla (¼×)"
                    badgeClass="bg-emerald-700 text-white"
                    types={defense.quadResist}
                    multiplierMap={multiplierMap}
                    emptyText="Nenhuma resistência quádrupla"
                  />
                  <AnalyzerMultiplierRow
                    label="Imunidade (0×)"
                    badgeClass="bg-slate-900 text-white"
                    types={defense.immune}
                    multiplierMap={multiplierMap}
                    emptyText="Nenhuma imunidade"
                  />
                </div>
              </div>
            ) : (
              <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
                <div className="h-24 bg-slate-100 rounded animate-pulse" />
              </div>
            )}
          </div>
        </div>
      ) : null}
    </section>
  );
}

function AnalyzerMultiplierRow({
  label,
  badgeClass,
  types,
  multiplierMap,
  emptyText,
}: {
  label: string;
  badgeClass: string;
  types: PokemonTypeId[];
  multiplierMap: Partial<Record<PokemonTypeId, number>>;
  emptyText: string;
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-[205px_minmax(0,1fr)] gap-2.5 items-start py-2 border-b border-slate-100 last:border-b-0 last:pb-0">
      <div className="flex items-center justify-between sm:justify-start gap-2">
        <span className={`px-2 py-0.5 rounded text-xs font-mono font-semibold tabular-nums ${badgeClass}`}>
          {label}
        </span>
        <span className="text-xs font-mono tabular-nums text-slate-400">({types.length})</span>
      </div>
      {types.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {types.map((t) => {
            const mult = multiplierMap[t];
            const showExact =
              mult !== undefined &&
              ![0, 0.25, 0.5, 1, 2, 4].includes(mult);
            return (
              <span key={t} className="inline-flex items-center gap-1">
                <TypeBadge type={t} size="xs" />
                {showExact && (
                  <span className="text-[10px] font-mono font-bold tabular-nums text-slate-600">
                    {formatMultiplier(mult)}
                  </span>
                )}
              </span>
            );
          })}
        </div>
      ) : (
        <span className="text-xs text-slate-400 py-0.5">{emptyText}</span>
      )}
    </div>
  );
}
