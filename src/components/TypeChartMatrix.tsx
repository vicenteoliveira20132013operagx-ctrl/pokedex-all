import React, { useMemo, useState } from 'react';
import { ArrowRight, RotateCcw, Shield, Swords } from 'lucide-react';
import {
  getTypeEffectiveness,
  POKEMON_TYPES,
  PokemonTypeId,
  TYPE_MAP,
} from '../data/types';
import { TypeBadge, TypeGlyph } from './TypeBadge';

type MultiplierFilter = 'all' | '2' | '0.5' | '0';

interface TypeChartMatrixProps {
  onFilterPokedexByType: (type: PokemonTypeId) => void;
  onOpenDualCalculator: (type: PokemonTypeId) => void;
}

export function TypeChartMatrix({
  onFilterPokedexByType,
  onOpenDualCalculator,
}: TypeChartMatrixProps) {
  const [hoveredCell, setHoveredCell] = useState<{
    atk: PokemonTypeId;
    def: PokemonTypeId;
  } | null>(null);
  const [lockedType, setLockedType] = useState<{
    type: PokemonTypeId;
    role: 'atk' | 'def';
  }>({ type: 'fairy', role: 'def' });
  const [filterMode, setFilterMode] = useState<MultiplierFilter>('all');

  const activeHoverMult = hoveredCell
    ? getTypeEffectiveness(hoveredCell.atk, hoveredCell.def)
    : null;

  const lockedBreakdown = useMemo(() => {
    const t = lockedType.type;
    if (lockedType.role === 'atk') {
      const strong = POKEMON_TYPES.filter((d) => getTypeEffectiveness(t, d.id) === 2).map((d) => d.id);
      const weak = POKEMON_TYPES.filter((d) => getTypeEffectiveness(t, d.id) === 0.5).map((d) => d.id);
      const immune = POKEMON_TYPES.filter((d) => getTypeEffectiveness(t, d.id) === 0).map((d) => d.id);
      return { strong, weak, immune };
    } else {
      const weakTo = POKEMON_TYPES.filter((a) => getTypeEffectiveness(a.id, t) === 2).map((a) => a.id);
      const resists = POKEMON_TYPES.filter((a) => getTypeEffectiveness(a.id, t) === 0.5).map((a) => a.id);
      const immuneTo = POKEMON_TYPES.filter((a) => getTypeEffectiveness(a.id, t) === 0).map((a) => a.id);
      return { strong: weakTo, weak: resists, immune: immuneTo };
    }
  }, [lockedType]);

  function formatChartCell(mult: number): string {
    if (mult === 2) return '2x';
    if (mult === 0.5) return '1/2x';
    if (mult === 0) return '0x';
    return '1x';
  }

  function getCellColors(mult: number, isDimmed: boolean): string {
    if (isDimmed) {
      return 'bg-slate-50 text-slate-300';
    }
    if (mult === 2) {
      return 'bg-[#009944] text-white font-bold';
    }
    if (mult === 0.5) {
      return 'bg-[#E60012] text-white font-bold';
    }
    if (mult === 0) {
      return 'bg-[#4A4A4A] text-white font-bold';
    }
    return 'bg-white text-slate-700 font-medium';
  }

  function getMultDescription(mult: number): string {
    if (mult === 2) return 'Super Efetivo (2x)';
    if (mult === 0.5) return 'Pouco Efetivo (1/2x)';
    if (mult === 0) return 'Sem Efeito / Imune (0x)';
    return 'Dano Neutro (1x)';
  }

  return (
    <section aria-labelledby="type-chart-heading" className="space-y-4">
      {/* Header & Filter Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="space-y-0.5 max-w-2xl">
          <h2 id="type-chart-heading" className="text-xl font-bold tracking-tight text-slate-900">
            Tabela de Fraquezas e Resistências (18×18)
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">
            Matriz atualizada com os 18 tipos oficiais (Geração VI–IX). Passe o mouse para cruzar ataque × defesa ou clique para inspecionar.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200 self-start">
          {(
            [
              { id: 'all', label: 'Todos' },
              { id: '2', label: '2x Super Efetivo' },
              { id: '0.5', label: '1/2x Pouco Efetivo' },
              { id: '0', label: '0x Imune' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setFilterMode(opt.id)}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filterMode === opt.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Live Crosshair Readout & Color Key */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2">
        <div className="flex flex-wrap items-center gap-2 text-xs min-h-[26px]">
          {hoveredCell && activeHoverMult !== null ? (
            <>
              <span className="font-semibold text-slate-500">Ataque</span>
              <TypeBadge type={hoveredCell.atk} size="xs" />
              <ArrowRight className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
              <span className="font-semibold text-slate-500">Defesa</span>
              <TypeBadge type={hoveredCell.def} size="xs" />
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span
                className={`font-mono font-bold tabular-nums px-2 py-0.5 rounded ${
                  activeHoverMult === 2
                    ? 'bg-[#009944] text-white'
                    : activeHoverMult === 0.5
                    ? 'bg-[#E60012] text-white'
                    : activeHoverMult === 0
                    ? 'bg-[#4A4A4A] text-white'
                    : 'bg-white border border-slate-200 text-slate-800'
                }`}
              >
                {getMultDescription(activeHoverMult)}
              </span>
            </>
          ) : (
            <span className="text-slate-500">
              Passe o mouse sobre uma célula da matriz para destacar ataque e defesa.
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-[11px] text-slate-600 shrink-0">
          <span className="inline-flex items-center gap-1">
            <span className="inline-flex items-center justify-center w-6 h-4 rounded bg-[#009944] text-white font-mono text-[10px] font-bold">2x</span>
            <span>Super efetivo</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="inline-flex items-center justify-center w-8 h-4 rounded bg-[#E60012] text-white font-mono text-[10px] font-bold">1/2x</span>
            <span>Pouco efetivo</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="inline-flex items-center justify-center w-6 h-4 rounded bg-[#4A4A4A] text-white font-mono text-[10px] font-bold">0x</span>
            <span>Imune</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="inline-flex items-center justify-center w-6 h-4 rounded bg-white text-slate-700 border border-slate-300 font-mono text-[10px]">1x</span>
            <span>Neutro</span>
          </span>
        </div>
      </div>

      {/* Compact Reference-Faithful 18x18 Matrix with Legible Horizontal DEFESA Headers */}
      <div className="bg-[#DC0A2D] border-[3px] border-[#5A0614] rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <div className="min-w-[920px] flex items-stretch pr-1.5 pb-1.5 pt-0.5">
            {/* Vertical ATAQUE rail */}
            <div
              className="w-6 shrink-0 flex flex-col items-center justify-center gap-2 pt-14 text-[11px] font-display font-bold text-white uppercase select-none"
              aria-hidden="true"
            >
              {'ATAQUE'.split('').map((ch, idx) => (
                <span key={idx} className="leading-none">
                  {ch}
                </span>
              ))}
            </div>

            {/* Inner Crisp Grid */}
            <div className="flex-1 bg-white border border-slate-400 rounded-sm overflow-hidden">
              <table
                className="w-full border-collapse text-center select-none table-fixed"
                aria-label="Tabela de fraquezas de 18 tipos Pokémon"
              >
                <thead>
                  {/* Row 1: Corner + DEFESA spanning exact 18 defense columns */}
                  <tr>
                    <th
                      scope="col"
                      rowSpan={2}
                      className="sticky left-0 z-20 w-[96px] bg-[#DC0A2D] border-b border-r border-slate-400 p-1 align-middle"
                    >
                      <div className="flex flex-col items-center justify-center gap-1 text-white/95">
                        <svg viewBox="0 0 36 36" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
                          <circle cx="18" cy="18" r="14" />
                          <path d="M4 18h9m10 0h9" />
                          <circle cx="18" cy="18" r="4" fill="currentColor" />
                        </svg>
                        <span className="text-[9px] font-bold tracking-wide text-red-50">
                          ATQ × DEF
                        </span>
                      </div>
                    </th>
                    <th
                      colSpan={18}
                      scope="colgroup"
                      className="bg-[#DC0A2D] border-b border-slate-400 py-1 text-[11px] font-display font-bold tracking-[0.4em] text-white uppercase text-center"
                    >
                      DEFESA
                    </th>
                  </tr>

                  {/* Row 2: 18 Upright Horizontal DEFESA Column Headers */}
                  <tr>
                    {POKEMON_TYPES.map((def) => {
                      const isColActive =
                        hoveredCell?.def === def.id ||
                        (lockedType.role === 'def' && lockedType.type === def.id);
                      return (
                        <th
                          key={def.id}
                          scope="col"
                          className={`bg-white border-b border-r border-slate-300 last:border-r-0 p-0 align-middle transition-colors ${
                            isColActive ? 'bg-sky-50 ring-2 ring-inset ring-slate-900' : ''
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => setLockedType({ type: def.id, role: 'def' })}
                            title={`Inspecionar defesa de ${def.namePt}`}
                            className="w-full py-1.5 px-0.5 flex flex-col items-center justify-center gap-1 cursor-pointer hover:bg-slate-50 transition-colors"
                          >
                            <span
                              className="w-5 h-5 rounded flex items-center justify-center shrink-0 text-white shadow-xs"
                              style={{ backgroundColor: def.color }}
                            >
                              <TypeGlyph type={def.id} className="w-3 h-3" />
                            </span>
                            <span className="text-[9.5px] font-bold tracking-tight text-slate-900 whitespace-nowrap leading-none">
                              {def.namePt}
                            </span>
                          </button>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {POKEMON_TYPES.map((atk) => {
                    const isRowActive =
                      hoveredCell?.atk === atk.id ||
                      (lockedType.role === 'atk' && lockedType.type === atk.id);

                    return (
                      <tr key={atk.id}>
                        {/* Horizontal ATAQUE Row Header (Sticky Left) */}
                        <th
                          scope="row"
                          className={`sticky left-0 z-10 border-b border-r border-slate-300 p-0 text-left ${
                            isRowActive ? 'ring-2 ring-inset ring-slate-900' : ''
                          }`}
                          style={{ backgroundColor: atk.color }}
                        >
                          <button
                            type="button"
                            onClick={() => setLockedType({ type: atk.id, role: 'atk' })}
                            title={`Inspecionar ataque de ${atk.namePt}`}
                            className="w-full h-[25px] px-1.5 flex items-center gap-1.5 cursor-pointer hover:brightness-110 transition-all"
                          >
                            <span
                              className="w-4 h-4 rounded-sm bg-white flex items-center justify-center shrink-0"
                              style={{ color: atk.color }}
                            >
                              <TypeGlyph type={atk.id} className="w-3 h-3" />
                            </span>
                            <span className="text-[10px] font-bold tracking-tight text-white truncate">
                              {atk.namePt}
                            </span>
                          </button>
                        </th>

                          {/* 18 Matchup Cells */}
                          {POKEMON_TYPES.map((def) => {
                            const mult = getTypeEffectiveness(atk.id, def.id);
                            const isCrosshair =
                              hoveredCell?.atk === atk.id || hoveredCell?.def === def.id;
                            const isExactHover =
                              hoveredCell?.atk === atk.id && hoveredCell?.def === def.id;
                            const matchesFilter =
                              filterMode === 'all' || String(mult) === filterMode;
                            const isDimmed = !matchesFilter;

                            return (
                              <td
                                key={def.id}
                                onMouseEnter={() => setHoveredCell({ atk: atk.id, def: def.id })}
                                onMouseLeave={() => setHoveredCell(null)}
                                className={`border-b border-r border-slate-300 last:border-r-0 p-0 relative ${
                                  isExactHover
                                    ? 'ring-2 ring-inset ring-slate-950 z-10'
                                    : isCrosshair && mult === 1 && !isDimmed
                                    ? 'bg-sky-50'
                                    : ''
                                }`}
                              >
                                <div
                                  className={`h-[25px] flex items-center justify-center text-[10.5px] font-mono tabular-nums ${
                                    isCrosshair && mult === 1 && !isDimmed
                                      ? 'bg-sky-50 text-slate-900 font-semibold'
                                      : getCellColors(mult, isDimmed)
                                  }`}
                                >
                                  {formatChartCell(mult)}
                                </div>
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

      {/* Horizontal Type Inspector Panel Below the Matrix */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-semibold text-slate-500">Inspetor de Tipo:</span>
            <TypeBadge type={lockedType.type} size="md" />
            <span className="text-xs text-slate-500">({TYPE_MAP[lockedType.type].nameEn})</span>

            <div className="inline-flex items-center gap-1 p-1 bg-white rounded-lg border border-slate-200 ml-1">
              <button
                type="button"
                onClick={() => setLockedType((prev) => ({ ...prev, role: 'def' }))}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  lockedType.role === 'def'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Shield className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Na Defesa</span>
              </button>
              <button
                type="button"
                onClick={() => setLockedType((prev) => ({ ...prev, role: 'atk' }))}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  lockedType.role === 'atk'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Swords className="w-3.5 h-3.5" aria-hidden="true" />
                <span>No Ataque</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {filterMode !== 'all' && (
              <button
                type="button"
                onClick={() => setFilterMode('all')}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Mostrar Todos</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onOpenDualCalculator(lockedType.type)}
              className="px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              Simular com {TYPE_MAP[lockedType.type].namePt}
            </button>
            <button
              type="button"
              onClick={() => onFilterPokedexByType(lockedType.type)}
              className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#DC0A2D] hover:bg-[#B00824] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              Ver Pokémon {TYPE_MAP[lockedType.type].namePt}
            </button>
          </div>
        </div>

        {/* 3-Column Breakdown */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[#009944]">
                {lockedType.role === 'def' ? 'Fraco contra (2x)' : 'Super efetivo contra (2x)'}
              </span>
              <span className="font-mono tabular-nums text-slate-500">{lockedBreakdown.strong.length}</span>
            </div>
            {lockedBreakdown.strong.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {lockedBreakdown.strong.map((t) => (
                  <TypeBadge
                    key={t}
                    type={t}
                    size="xs"
                    onClick={() => setLockedType((prev) => ({ ...prev, type: t }))}
                  />
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400">Nenhum tipo</p>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[#E60012]">
                {lockedType.role === 'def' ? 'Resiste a (1/2x)' : 'Pouco efetivo contra (1/2x)'}
              </span>
              <span className="font-mono tabular-nums text-slate-500">{lockedBreakdown.weak.length}</span>
            </div>
            {lockedBreakdown.weak.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {lockedBreakdown.weak.map((t) => (
                  <TypeBadge
                    key={t}
                    type={t}
                    size="xs"
                    onClick={() => setLockedType((prev) => ({ ...prev, type: t }))}
                  />
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400">Nenhum tipo</p>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-800">
                {lockedType.role === 'def' ? 'Imune a (0x)' : 'Não afeta (0x)'}
              </span>
              <span className="font-mono tabular-nums text-slate-500">{lockedBreakdown.immune.length}</span>
            </div>
            {lockedBreakdown.immune.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {lockedBreakdown.immune.map((t) => (
                  <TypeBadge
                    key={t}
                    type={t}
                    size="xs"
                    onClick={() => setLockedType((prev) => ({ ...prev, type: t }))}
                  />
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400">Nenhuma imunidade</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
