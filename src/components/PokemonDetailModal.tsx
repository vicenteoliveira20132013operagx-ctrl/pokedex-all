import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Plus,
  Sparkles,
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
  PokemonTypeId,
  TYPE_MAP,
} from '../data/types';
import { fetchPokemonDetails, getPokemonCryUrls } from '../services/pokeapi';
import { PokemonArtwork } from './PokemonArtwork';
import { TypeBadge } from './TypeBadge';

interface PokemonDetailModalProps {
  pokemon: PokemonEntry | null;
  onClose: () => void;
  onNavigateId: (id: number) => void;
  isInTeam: boolean;
  isTeamFull: boolean;
  onToggleTeam: (pokemon: PokemonEntry) => void;
  onOpenDualCalculator: (types: PokemonTypeId[]) => void;
  onAnalyzePokemon?: (id: number) => void;
}

export function PokemonDetailModal({
  pokemon,
  onClose,
  onNavigateId,
  isInTeam,
  isTeamFull,
  onToggleTeam,
  onOpenDualCalculator,
  onAnalyzePokemon,
}: PokemonDetailModalProps) {
  const [detailed, setDetailed] = useState<PokemonEntry | null>(pokemon);
  const [loading, setLoading] = useState(false);
  const [isShiny, setIsShiny] = useState(false);
  const [isBack, setIsBack] = useState(false);
  const [spriteVariant, setSpriteVariant] = useState<'pixel' | 'official'>('pixel');

  const [cryMode, setCryMode] = useState<'latest' | 'legacy'>('latest');
  const [cryVolume, setCryVolume] = useState(0.5);
  const [isPlayingCry, setIsPlayingCry] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setIsPlayingCry(false);

    if (!pokemon) {
      setDetailed(null);
      return;
    }
    setIsShiny(false);
    setIsBack(false);
    setCryMode('latest');
    setDetailed(pokemon);
    let cancelled = false;
    setLoading(true);
    fetchPokemonDetails(pokemon.id, true).then((res) => {
      if (!cancelled) {
        if (res) setDetailed(res);
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [pokemon]);

  useEffect(() => {
    if (!pokemon) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pokemon, onClose]);

  const defense = useMemo(() => {
    if (!detailed || detailed.types.length === 0) return null;
    return computeDefenseBreakdown(detailed.types);
  }, [detailed]);

  if (!pokemon || !detailed) return null;

  const cryUrls = getPokemonCryUrls(detailed.id);
  const hasLegacyCry = detailed.id <= 649;

  function playCry(modeOverride?: 'latest' | 'legacy') {
    const selectedMode = modeOverride ?? cryMode;
    try {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }

      const primaryUrl =
        selectedMode === 'legacy' && hasLegacyCry
          ? cryUrls.legacy
          : detailed?.cryUrl || cryUrls.latest;

      const audio = new Audio(primaryUrl);
      audio.volume = cryVolume;
      audioRef.current = audio;
      setIsPlayingCry(true);

      audio.onended = () => setIsPlayingCry(false);
      audio.onerror = () => {
        if (primaryUrl !== cryUrls.latest) {
          const fallback = new Audio(cryUrls.latest);
          fallback.volume = cryVolume;
          audioRef.current = fallback;
          fallback.onended = () => setIsPlayingCry(false);
          fallback.onerror = () => setIsPlayingCry(false);
          void fallback.play();
        } else {
          setIsPlayingCry(false);
        }
      };

      void audio.play();
    } catch {
      setIsPlayingCry(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-pokemon-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-white border border-slate-200 rounded-2xl shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Header */}
        <div className="sticky top-0 z-20 flex items-center justify-between gap-4 px-6 py-4 bg-white/95 backdrop-blur border-b border-slate-200">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-mono text-sm font-semibold tabular-nums text-slate-500">
              {formatPokedexNumber(detailed.id)}
            </span>
            <h2 id="modal-pokemon-title" className="text-xl sm:text-2xl font-bold text-slate-900 truncate">
              {detailed.name}
            </h2>
            <span className="hidden sm:inline text-xs text-slate-500">
              · {getRegionByGeneration(detailed.generation)}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigateId(Math.max(1, detailed.id - 1))}
              disabled={detailed.id <= 1}
              className="p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              aria-label="Pokémon anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigateId(Math.min(1025, detailed.id + 1))}
              disabled={detailed.id >= 1025}
              className="p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              aria-label="Próximo Pokémon"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer ml-1"
              aria-label="Fechar ficha"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-[260px_minmax(0,1fr)] gap-6 items-start">
            {/* Visual & Sound Column */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 flex flex-col items-center space-y-3.5">
              <div className="w-48 h-48 flex items-center justify-center bg-white border border-slate-200/80 rounded-lg relative">
                {isShiny && (
                  <span className="absolute top-2 right-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                    <Sparkles className="w-3 h-3" /> Shiny
                  </span>
                )}
                <PokemonArtwork
                  id={detailed.id}
                  name={detailed.name}
                  shiny={isShiny}
                  back={spriteVariant === 'pixel' ? isBack : false}
                  variant={spriteVariant}
                  className={spriteVariant === 'pixel' ? 'w-48 h-48' : 'w-44 h-44'}
                />
              </div>

              <div className="grid grid-cols-2 gap-2 w-full">
                <button
                  type="button"
                  onClick={() => setIsShiny((v) => !v)}
                  className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                    isShiny
                      ? 'bg-amber-500 text-white border-amber-600'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isShiny ? 'Shiny' : 'Normal'}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSpriteVariant((v) => (v === 'pixel' ? 'official' : 'pixel'))
                  }
                  className={`inline-flex items-center justify-center px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                    spriteVariant === 'pixel'
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span>{spriteVariant === 'pixel' ? 'Pixel Art' : 'Ilustração'}</span>
                </button>
              </div>

              {spriteVariant === 'pixel' && (
                <button
                  type="button"
                  onClick={() => setIsBack((v) => !v)}
                  className={`w-full inline-flex items-center justify-center px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                    isBack
                      ? 'bg-sky-600 text-white border-sky-700'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span>{isBack ? 'Visão: Costas' : 'Visão: Frente'}</span>
                </button>
              )}

              {/* Enhanced Sound Box */}
              <div className="w-full bg-white border border-slate-200 rounded-lg p-2.5 space-y-2">
                <button
                  type="button"
                  onClick={() => playCry()}
                  className={`w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-md transition-colors cursor-pointer ${
                    isPlayingCry
                      ? 'bg-sky-600 text-white animate-pulse'
                      : 'bg-slate-900 text-white hover:bg-slate-800'
                  }`}
                  title="Ouvir grito do Pokémon"
                >
                  <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isPlayingCry ? 'Tocando grito...' : 'Ouvir Grito'}</span>
                </button>

                {hasLegacyCry && (
                  <div className="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setCryMode('latest');
                        playCry('latest');
                      }}
                      className={`py-1 text-[11px] font-semibold rounded border cursor-pointer ${
                        cryMode === 'latest'
                          ? 'bg-slate-100 text-slate-900 border-slate-300'
                          : 'bg-white text-slate-500 border-transparent hover:bg-slate-50'
                      }`}
                    >
                      Atual
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCryMode('legacy');
                        playCry('legacy');
                      }}
                      className={`py-1 text-[11px] font-semibold rounded border cursor-pointer ${
                        cryMode === 'legacy'
                          ? 'bg-slate-100 text-slate-900 border-slate-300'
                          : 'bg-white text-slate-500 border-transparent hover:bg-slate-50'
                      }`}
                    >
                      Clássico
                    </button>
                  </div>
                )}

                <div className="flex items-center gap-2 pt-0.5">
                  <span className="text-[10px] font-medium text-slate-400">Vol</span>
                  <input
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.1}
                    value={cryVolume}
                    onChange={(e) => setCryVolume(Number(e.target.value))}
                    aria-label="Volume do som"
                    className="w-full h-1.5 bg-slate-200 rounded-lg accent-slate-900 cursor-pointer"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
                {detailed.types.map((t) => (
                  <TypeBadge key={t} type={t} size="md" />
                ))}
              </div>
            </div>

            {/* Info & Stats Column */}
            <div className="space-y-5">
              {/* Genus & Description */}
              <div className="space-y-1.5">
                {detailed.genus && (
                  <div className="text-xs font-semibold text-slate-500">{detailed.genus}</div>
                )}
                {detailed.description ? (
                  <p className="text-sm text-slate-700 leading-relaxed">{detailed.description}</p>
                ) : loading ? (
                  <div className="h-10 bg-slate-100 rounded animate-pulse" />
                ) : null}
              </div>

              {/* Measurements & Abilities */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 py-3 border-y border-slate-200 text-sm">
                <div>
                  <div className="text-xs text-slate-500">Altura</div>
                  <div className="font-mono font-semibold tabular-nums text-slate-900">
                    {detailed.heightM !== undefined ? `${detailed.heightM} m` : '—'}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Peso</div>
                  <div className="font-mono font-semibold tabular-nums text-slate-900">
                    {detailed.weightKg !== undefined ? `${detailed.weightKg} kg` : '—'}
                  </div>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <div className="text-xs text-slate-500">Habilidades</div>
                  <div className="text-xs font-medium text-slate-800 mt-0.5 space-y-0.5">
                    {detailed.abilities?.map((ab) => (
                      <div key={ab.name}>
                        {ab.name}
                        {ab.isHidden && <span className="text-slate-400"> (Oculta)</span>}
                      </div>
                    )) ?? '—'}
                  </div>
                  <div className="text-xs text-slate-500">Habilidades</div>
                  <div className="text-xs font-medium text-slate-800 mt-0.5 space-y-0.5">
                    {detailed.abilities?.map((ab) => (
                      <div key={ab.name}>
                        {ab.name}
                        {ab.isHidden && <span className="text-slate-400"> (Oculta)</span>}
                      </div>
                    )) ?? '—'}
                  </div>
                </div>
              </div>

              {/* Base Stats */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900">Atributos Base (Stats)</h3>
                  {detailed.baseStatTotal !== undefined && (
                    <span className="text-xs font-mono font-bold tabular-nums text-slate-700">
                      Total: {detailed.baseStatTotal}
                    </span>
                  )}
                </div>

                {detailed.stats ? (
                  <div className="space-y-2">
                    {detailed.stats.map((stat) => {
                      const pct = Math.min(100, Math.round((stat.value / 200) * 100));
                      const barColor =
                        stat.value >= 110
                          ? 'bg-emerald-600'
                          : stat.value >= 80
                          ? 'bg-sky-600'
                          : stat.value >= 55
                          ? 'bg-amber-500'
                          : 'bg-rose-500';
                      return (
                        <div key={stat.key} className="grid grid-cols-[84px_40px_1fr] items-center gap-3">
                          <span className="text-xs font-medium text-slate-600">{stat.labelPt}</span>
                          <span className="text-xs font-mono font-bold tabular-nums text-right text-slate-900">
                            {stat.value}
                          </span>
                          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${barColor}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {Array.from({ length: 6 }).map((_, i) => (
                      <div key={i} className="h-4 bg-slate-100 rounded animate-pulse" />
                    ))}
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => onToggleTeam(detailed)}
                  disabled={!isInTeam && isTeamFull}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer disabled:opacity-50 ${
                    isInTeam
                      ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                      : 'bg-[#DC2626] text-white hover:bg-[#B91C1C]'
                  }`}
                >
                  {isInTeam ? (
                    <>
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Na Minha Equipe (Remover)</span>
                    </>
                  ) : (
                    <>
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{isTeamFull ? 'Equipe Cheia (6/6)' : 'Adicionar à Equipe'}</span>
                    </>
                  )}
                </button>

                {onAnalyzePokemon && (
                  <button
                    type="button"
                    onClick={() => {
                      onAnalyzePokemon(detailed.id);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                  >
                    Analisar Fraquezas
                  </button>
                )}

                {detailed.types.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenDualCalculator(detailed.types);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                  >
                    Simular Tipagem na Calculadora
                  </button>
                )}
              </div>
            </div>
          </div>
          {/* Defensive Matchups */}
          {defense && (
            <div className="pt-5 border-t border-slate-200 space-y-4">
              <h3 className="text-base font-bold text-slate-900">
                Fraquezas e Resistências Defensivas
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {defense.quadWeak.length > 0 && (
                  <MatchupGroup
                    title="Fraqueza Crítica (4×)"
                    badgeClass="bg-rose-700 text-white"
                    types={defense.quadWeak}
                  />
                )}
                {defense.weak.length > 0 && (
                  <MatchupGroup
                    title="Fraqueza (2×)"
                    badgeClass="bg-rose-100 text-rose-800"
                    types={defense.weak}
                  />
                )}
                {defense.resist.length > 0 && (
                  <MatchupGroup
                    title="Resistência (½×)"
                    badgeClass="bg-emerald-100 text-emerald-800"
                    types={defense.resist}
                  />
                )}
                {defense.quadResist.length > 0 && (
                  <MatchupGroup
                    title="Resistência Dupla (¼×)"
                    badgeClass="bg-emerald-700 text-white"
                    types={defense.quadResist}
                  />
                )}
                {defense.immune.length > 0 && (
                  <MatchupGroup
                    title="Imunidade (0×)"
                    badgeClass="bg-slate-800 text-white"
                    types={defense.immune}
                  />
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function MatchupGroup({
  title,
  badgeClass,
  types,
}: {
  title: string;
  badgeClass: string;
  types: PokemonTypeId[];
}) {
  return (
    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${badgeClass}`}>
          {title}
        </span>
        <span className="font-mono text-xs font-semibold text-slate-500">{types.length}</span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {types.map((t) => (
          <TypeBadge key={t} type={t} size="xs" />
        ))}
      </div>
    </div>
  );
}
