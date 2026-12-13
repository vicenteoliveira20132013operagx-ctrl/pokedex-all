import React, { useMemo } from 'react';
import { AlertTriangle, CheckCircle2, Trash2, Users } from 'lucide-react';
import { formatPokedexNumber, PokemonEntry } from '../data/pokemonSeed';
import {
  formatMultiplier,
  getDualTypeEffectiveness,
  POKEMON_TYPES,
} from '../data/types';
import { PokemonArtwork } from './PokemonArtwork';
import { TypeBadge, TypeGlyph } from './TypeBadge';

interface TeamAnalyzerProps {
  team: PokemonEntry[];
  onRemoveMember: (id: number) => void;
  onClearTeam: () => void;
  onSelectPokemon: (pokemon: PokemonEntry) => void;
  onGoToPokedex: () => void;
}

export function TeamAnalyzer({
  team,
  onRemoveMember,
  onClearTeam,
  onSelectPokemon,
  onGoToPokedex,
}: TeamAnalyzerProps) {
  const coverageSummary = useMemo(() => {
    return POKEMON_TYPES.map((atk) => {
      let weakCount = 0;
      let resistCount = 0;
      let immuneCount = 0;
      const multipliers = team.map((member) => {
        const mult =
          member.types.length > 0
            ? getDualTypeEffectiveness(atk.id, member.types)
            : 1;
        if (mult > 1) weakCount++;
        else if (mult === 0) immuneCount++;
        else if (mult < 1) resistCount++;
        return mult;
      });
      return {
        type: atk,
        multipliers,
        weakCount,
        resistCount,
        immuneCount,
      };
    });
  }, [team]);

  const uncoveredThreats = useMemo(() => {
    return coverageSummary.filter(
      (row) => row.weakCount >= 2 && row.resistCount + row.immuneCount === 0
    );
  }, [coverageSummary]);

  return (
    <section aria-labelledby="team-analyzer-heading" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="space-y-1.5 max-w-2xl">
          <h2 id="team-analyzer-heading" className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Analisador Defensivo de Equipe ({team.length}/6)
          </h2>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Monte uma equipe de até 6 Pokémon pela Pokédex para identificar vulnerabilidades compartilhadas e lacunas defensivas contra todos os 18 tipos.
          </p>
        </div>

        {team.length > 0 && (
          <button
            type="button"
            onClick={onClearTeam}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors cursor-pointer self-start shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Limpar Equipe</span>
          </button>
        )}
      </div>

      {/* Team Slots */}
      {team.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
          <div className="w-12 h-12 mx-auto rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
            <Users className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="space-y-1 max-w-md mx-auto">
            <h3 className="text-base font-bold text-slate-900">Sua equipe ainda está vazia</h3>
            <p className="text-sm text-slate-500">
              Explore a Pokédex e clique no botão de adicionar (+) em qualquer Pokémon para analisar a sinergia defensiva do seu time.
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToPokedex}
            className="inline-flex items-center justify-center px-4 py-2 text-xs font-semibold text-white bg-[#DC2626] hover:bg-[#B91C1C] rounded-lg transition-colors cursor-pointer"
          >
            Explorar Pokédex
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
            {Array.from({ length: 6 }).map((_, slotIdx) => {
              const member = team[slotIdx];
              if (!member) {
                return (
                  <button
                    key={slotIdx}
                    type="button"
                    onClick={onGoToPokedex}
                    className="h-full min-h-[168px] border border-dashed border-slate-300 bg-slate-50/70 hover:bg-slate-100/70 rounded-xl p-4 flex flex-col items-center justify-center text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                  >
                    <span className="text-xs font-semibold">Vaga {slotIdx + 1}</span>
                    <span className="text-[11px] mt-1">+ Adicionar Pokémon</span>
                  </button>
                );
              }
              return (
                <div
                  key={member.id}
                  className="bg-white border border-slate-200 rounded-xl p-3.5 flex flex-col items-center text-center relative group"
                >
                  <button
                    type="button"
                    onClick={() => onRemoveMember(member.id)}
                    className="absolute top-2 right-2 p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                    aria-label={`Remover ${member.name} da equipe`}
                    title="Remover da equipe"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectPokemon(member)}
                    className="w-full flex flex-col items-center cursor-pointer"
                  >
                    <PokemonArtwork id={member.id} name={member.name} variant="pixel" className="w-24 h-24" />
                    <span className="font-mono text-[11px] tabular-nums text-slate-400 mt-1">
                      {formatPokedexNumber(member.id)}
                    </span>
                    <span className="text-sm font-bold text-slate-900 truncate max-w-full">
                      {member.name}
                    </span>
                  </button>

                  <div className="flex flex-wrap justify-center gap-1 mt-2">
                    {member.types.map((t) => (
                      <TypeBadge key={t} type={t} size="xs" compact />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Threat Alert Summary */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {uncoveredThreats.length > 0 ? (
              <div className="flex items-start sm:items-center gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" aria-hidden="true" />
                <div className="text-sm text-slate-700">
                  <span className="font-semibold text-slate-900">Atenção defensiva: </span>
                  2 ou mais Pokémon sofrem dano super efetivo sem nenhuma resistência ou imunidade contra:{' '}
                  <span className="inline-flex flex-wrap gap-1 align-middle ml-1">
                    {uncoveredThreats.map((u) => (
                      <TypeBadge key={u.type.id} type={u.type.id} size="xs" />
                    ))}
                  </span>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" aria-hidden="true" />
                <p className="text-sm text-slate-700">
                  <span className="font-semibold text-slate-900">Boa cobertura defensiva: </span>
                  nenhuma fraqueza compartilhada sem resposta na equipe atual.
                </p>
              </div>
            )}
          </div>

          {/* Full Team Matchup Table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-2.5 px-4">Tipo Atacante</th>
                    {team.map((m) => (
                      <th key={m.id} className="py-2.5 px-3 text-center min-w-[84px]">
                        <div className="truncate max-w-[96px] mx-auto text-slate-900">{m.name}</div>
                      </th>
                    ))}
                    <th className="py-2.5 px-3 text-right">Fracos</th>
                    <th className="py-2.5 px-3 text-right">Resistem / Imunes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {coverageSummary.map((row) => {
                    const isDanger = row.weakCount >= 2 && row.resistCount + row.immuneCount === 0;
                    return (
                      <tr key={row.type.id} className={isDanger ? 'bg-rose-50/40' : 'hover:bg-slate-50/70'}>
                        <td className="py-2 px-4">
                          <span
                            style={{ backgroundColor: row.type.color, color: row.type.textColor }}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-semibold"
                          >
                            <TypeGlyph type={row.type.id} className="w-3 h-3" />
                            <span>{row.type.namePt}</span>
                          </span>
                        </td>
                        {row.multipliers.map((mult, idx) => (
                          <td key={team[idx].id} className="py-2 px-3 text-center">
                            <span
                              className={`inline-flex items-center justify-center min-w-[42px] px-2 py-0.5 rounded font-mono tabular-nums font-semibold ${
                                mult >= 4
                                  ? 'bg-rose-700 text-white'
                                  : mult > 1
                                  ? 'bg-rose-100 text-rose-800'
                                  : mult === 0
                                  ? 'bg-slate-900 text-white'
                                  : mult <= 0.25
                                  ? 'bg-emerald-700 text-white'
                                  : mult < 1
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'text-slate-400'
                              }`}
                            >
                              {mult === 1 ? '1×' : formatMultiplier(mult)}
                            </span>
                          </td>
                        ))}
                        <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold text-rose-700">
                          {row.weakCount}
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold text-emerald-700">
                          {row.resistCount + row.immuneCount}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
