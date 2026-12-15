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
