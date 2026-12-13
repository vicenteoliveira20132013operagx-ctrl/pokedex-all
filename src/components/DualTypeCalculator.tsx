import React, { useMemo, useState } from 'react';
import { ArrowRight, RefreshCw, ShieldAlert, ShieldCheck, Swords } from 'lucide-react';
import {
  computeDefenseBreakdown,
  DEFENSIVE_ABILITIES,
  DefensiveAbilityId,
  getTypeEffectiveness,
  POKEMON_TYPES,
  PokemonTypeId,
  TYPE_MAP,
} from '../data/types';
import { TypeBadge } from './TypeBadge';

interface DualTypeCalculatorProps {
  initialPrimary?: PokemonTypeId;
  initialSecondary?: PokemonTypeId | 'none';
  onSearchWithTypes: (primary: PokemonTypeId, secondary?: PokemonTypeId) => void;
}

const PRESETS: Array<{ label: string; t1: PokemonTypeId; t2: PokemonTypeId; example: string }> = [
  { label: 'Fada / Aço', t1: 'fairy', t2: 'steel', example: 'Tinkaton · Zacian' },
  { label: 'Dragão / Terrestre', t1: 'dragon', t2: 'ground', example: 'Garchomp · Flygon' },
  { label: 'Água / Terrestre', t1: 'water', t2: 'ground', example: 'Swampert · Quagsire' },
  { label: 'Aço / Fantasma', t1: 'steel', t2: 'ghost', example: 'Gholdengo · Aegislash' },
  { label: 'Fogo / Voador', t1: 'fire', t2: 'flying', example: 'Charizard · Talonflame' },
  { label: 'Fantasma / Fada', t1: 'ghost', t2: 'fairy', example: 'Mimikyu · Flutter Mane' },
];

export function DualTypeCalculator({
  initialPrimary = 'fairy',
  initialSecondary = 'steel',
  onSearchWithTypes,
}: DualTypeCalculatorProps) {
  const [primary, setPrimary] = useState<PokemonTypeId>(initialPrimary);
  const [secondary, setSecondary] = useState<PokemonTypeId | 'none'>(initialSecondary);
  const [ability, setAbility] = useState<DefensiveAbilityId>('none');

  // Keep synced when parent updates via jump link
  React.useEffect(() => {
    setPrimary(initialPrimary);
  }, [initialPrimary]);

  React.useEffect(() => {
    setSecondary(initialSecondary);
  }, [initialSecondary]);

  const activeTypes: PokemonTypeId[] = useMemo(() => {
    if (secondary === 'none' || secondary === primary) return [primary];
    return [primary, secondary];
  }, [primary, secondary]);

  const defense = useMemo(
    () => computeDefenseBreakdown(activeTypes, ability),
    [activeTypes, ability]
  );

  // Offensive STAB coverage: types hit for 2x by primary or secondary
  const stabCoverage = useMemo(() => {
    return POKEMON_TYPES.filter((def) =>
      activeTypes.some((atk) => getTypeEffectiveness(atk, def.id) === 2)
    ).map((d) => d.id);
  }, [activeTypes]);

  const totalWeaknesses = defense.quadWeak.length + defense.weak.length;
  const totalResistances = defense.resist.length + defense.quadResist.length;

  return (
    <section aria-labelledby="dual-calc-heading" className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="space-y-1.5 max-w-2xl">
          <h2 id="dual-calc-heading" className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Calculadora de Tipo Duplo & Cobertura
          </h2>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Combine até dois tipos e uma habilidade defensiva para calcular todas as fraquezas (4×, 2×), resistências (½×, ¼×) e imunidades (0×).
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setPrimary('steel');
            setSecondary('fairy');
            setAbility('none');
          }}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer self-start shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Redefinir</span>
        </button>
      </div>

      {/* Quick Presets */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-slate-500 mr-1">Combinações populares:</span>
        {PRESETS.map((preset) => {
          const isCurrent =
            (primary === preset.t1 && secondary === preset.t2) ||
            (primary === preset.t2 && secondary === preset.t1);
          return (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                setPrimary(preset.t1);
                setSecondary(preset.t2);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                isCurrent
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              <span>{preset.label}</span>
              <span className={`ml-1.5 text-[11px] ${isCurrent ? 'text-slate-300' : 'text-slate-400'}`}>
                · {preset.example}
              </span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[360px_minmax(0,1fr)] gap-6 items-start">
        {/* Controls Panel */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
          <div className="space-y-2">
            <label htmlFor="primary-type-select" className="block text-xs font-semibold text-slate-700">
              Tipo Primário
            </label>
            <div className="grid grid-cols-3 gap-1.5" id="primary-type-select" role="group" aria-label="Tipo Primário">
              {POKEMON_TYPES.map((t) => {
                const selected = primary === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setPrimary(t.id)}
                    style={{
                      backgroundColor: selected ? t.color : '#FFFFFF',
                      color: selected ? t.textColor : '#334155',
                      borderColor: selected ? t.color : '#E2E8F0',
                    }}
                    className={`px-2 py-1.5 rounded-md border text-xs font-semibold text-left truncate transition-colors cursor-pointer ${
                      selected ? 'ring-2 ring-slate-900/20' : 'hover:bg-slate-50'
                    }`}
                  >
                    {t.namePt}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-100">
            <label htmlFor="secondary-type-select" className="block text-xs font-semibold text-slate-700">
              Tipo Secundário
            </label>
            <select
              id="secondary-type-select"
              value={secondary}
              onChange={(e) => setSecondary(e.target.value as PokemonTypeId | 'none')}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
            >
              <option value="none">Nenhum (Tipo Único)</option>
              {POKEMON_TYPES.map((t) => (
                <option key={t.id} value={t.id} disabled={t.id === primary}>
                  {t.namePt} ({t.nameEn})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-100">
            <label htmlFor="defensive-ability-select" className="block text-xs font-semibold text-slate-700">
              Habilidade Defensiva (Opcional)
            </label>
            <select
              id="defensive-ability-select"
              value={ability}
              onChange={(e) => setAbility(e.target.value as DefensiveAbilityId)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
            >
              {DEFENSIVE_ABILITIES.map((ab) => (
                <option key={ab.id} value={ab.id}>
                  {ab.namePt}
                </option>
              ))}
            </select>
            <p className="text-xs text-slate-500">
              {DEFENSIVE_ABILITIES.find((a) => a.id === ability)?.effectPt}
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              onSearchWithTypes(
                primary,
                secondary !== 'none' && secondary !== primary ? secondary : undefined
              )
            }
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#DC2626] hover:bg-[#B91C1C] rounded-lg transition-colors cursor-pointer"
          >
            <span>Buscar Pokémon com essa tipagem</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* Results Panel */}
        <div className="space-y-5">
          {/* Summary Bar */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <span className="text-xs font-medium text-slate-500">Tipagem Analisada</span>
              <div className="flex items-center gap-2">
                {activeTypes.map((t) => (
                  <TypeBadge key={t} type={t} size="md" />
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-6 text-right sm:text-left">
              <div>
                <div className="text-xs text-slate-500">Fraquezas</div>
                <div className="text-xl font-bold font-mono tabular-nums text-rose-600">
                  {totalWeaknesses}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Resistências</div>
                <div className="text-xl font-bold font-mono tabular-nums text-emerald-600">
                  {totalResistances}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Imunidades</div>
                <div className="text-xl font-bold font-mono tabular-nums text-slate-900">
                  {defense.immune.length}
                </div>
              </div>
            </div>
          </div>

          {/* Defense Breakdown Matrix */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-slate-700" aria-hidden="true" />
              <h3 className="text-base font-bold text-slate-900">Multiplicadores Defensivos</h3>
            </div>

            <div className="space-y-4">
              {/* 4x */}
              <MultiplierRow
                label="Fraqueza Crítica (4×)"
                badgeClass="bg-rose-700 text-white"
                types={defense.quadWeak}
                emptyText="Nenhuma fraqueza quádrupla"
              />
              {/* 2x */}
              <MultiplierRow
                label="Fraqueza (2×)"
                badgeClass="bg-rose-100 text-rose-800 border border-rose-200"
                types={defense.weak}
                emptyText="Nenhuma fraqueza dupla"
              />
              {/* 1x */}
              <MultiplierRow
                label="Dano Neutro (1×)"
                badgeClass="bg-slate-100 text-slate-700"
                types={defense.neutral}
                emptyText="Nenhum dano neutro"
              />
              {/* 0.5x */}
              <MultiplierRow
                label="Resistência (½×)"
                badgeClass="bg-emerald-100 text-emerald-800 border border-emerald-200"
                types={defense.resist}
                emptyText="Nenhuma resistência simples"
              />
              {/* 0.25x */}
              <MultiplierRow
                label="Resistência Dupla (¼×)"
                badgeClass="bg-emerald-700 text-white"
                types={defense.quadResist}
                emptyText="Nenhuma resistência quádrupla"
              />
              {/* 0x */}
              <MultiplierRow
                label="Imunidade (0×)"
                badgeClass="bg-slate-900 text-white"
                types={defense.immune}
                emptyText="Nenhuma imunidade"
              />
            </div>
          </div>

          {/* Offensive STAB Coverage */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Swords className="w-4 h-4 text-slate-700" aria-hidden="true" />
                <h3 className="text-base font-bold text-slate-900">
                  Cobertura Ofensiva com STAB ({stabCoverage.length}/18 tipos)
                </h3>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>2× Super Efetivo</span>
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Tipos defensores que recebem dano 2× ao utilizar golpes do mesmo tipo ({activeTypes.map((t) => TYPE_MAP[t].namePt).join(' ou ')}):
            </p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {stabCoverage.map((t) => (
                <TypeBadge key={t} type={t} size="sm" />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function MultiplierRow({
  label,
  badgeClass,
  types,
  emptyText,
}: {
  label: string;
  badgeClass: string;
  types: PokemonTypeId[];
  emptyText: string;
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-[190px_minmax(0,1fr)] gap-2.5 items-start py-2 border-b border-slate-100 last:border-b-0 last:pb-0">
      <div className="flex items-center justify-between sm:justify-start gap-2">
        <span className={`px-2 py-0.5 rounded text-xs font-mono font-semibold tabular-nums ${badgeClass}`}>
          {label}
        </span>
        <span className="text-xs font-mono tabular-nums text-slate-400">({types.length})</span>
      </div>
      {types.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {types.map((t) => (
            <TypeBadge key={t} type={t} size="xs" />
          ))}
        </div>
      ) : (
        <span className="text-xs text-slate-400 py-0.5">{emptyText}</span>
      )}
    </div>
  );
}
