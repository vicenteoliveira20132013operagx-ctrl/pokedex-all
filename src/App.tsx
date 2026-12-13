import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ClassicPokedexShell, PokedexTab } from './components/ClassicPokedexShell';
import { DualTypeCalculator } from './components/DualTypeCalculator';
import { PokedexExplorer } from './components/PokedexExplorer';
import { PokemonDetailModal } from './components/PokemonDetailModal';
import { PokemonWeaknessAnalyzer } from './components/PokemonWeaknessAnalyzer';
import { TeamAnalyzer } from './components/TeamAnalyzer';
import { TypeChartMatrix } from './components/TypeChartMatrix';
import { PokemonEntry, SEED_POKEMON } from './data/pokemonSeed';
import { PokemonTypeId } from './data/types';
import {
  fetchNationalIndex,
  fetchPokemonDetails,
  getCachedPokemon,
} from './services/pokeapi';

const TEAM_STORAGE_KEY = 'pokedex_saved_team_v1';

export default function App() {
  const [activeTab, setActiveTab] = useState<PokedexTab>('pokedex');
  const [allPokemon, setAllPokemon] = useState<PokemonEntry[]>(SEED_POKEMON);
  const [indexLoading, setIndexLoading] = useState(true);

  const [selectedPokemon, setSelectedPokemon] = useState<PokemonEntry | null>(null);

  const [selectedGen, setSelectedGen] = useState<number | 'all'>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(SEED_POKEMON.length);

  const [pokedexTypePrimary, setPokedexTypePrimary] = useState<PokemonTypeId | 'all'>('all');
  const [pokedexTypeSecondary, setPokedexTypeSecondary] = useState<PokemonTypeId | 'all'>('all');

  const [calcPrimary, setCalcPrimary] = useState<PokemonTypeId>('steel');
  const [calcSecondary, setCalcSecondary] = useState<PokemonTypeId | 'none'>('fairy');
  const [analyzerPokemonId, setAnalyzerPokemonId] = useState<number>(6);

  const [team, setTeam] = useState<PokemonEntry[]>(() => {
    try {
      const raw = localStorage.getItem(TEAM_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as PokemonEntry[];
        if (Array.isArray(parsed)) return parsed.slice(0, 6);
      }
    } catch {
      // Ignore storage errors
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(TEAM_STORAGE_KEY, JSON.stringify(team));
    } catch {
      // Ignore storage errors
    }
  }, [team]);

  useEffect(() => {
    let cancelled = false;
    fetchNationalIndex().then((list) => {
      if (!cancelled) {
        setAllPokemon(list);
        setIndexLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const teamIds = useMemo(() => new Set(team.map((m) => m.id)), [team]);

  const handleTotalPagesChange = useCallback((pages: number, items: number) => {
    setTotalPages(pages);
    setTotalItems(items);
  }, []);

  async function handleToggleTeam(pokemon: PokemonEntry) {
    if (teamIds.has(pokemon.id)) {
      setTeam((prev) => prev.filter((m) => m.id !== pokemon.id));
      return;
    }
    if (team.length >= 6) return;

    let resolved = getCachedPokemon(pokemon.id) ?? pokemon;
    if (!resolved.detailsLoaded || resolved.types.length === 0) {
      const loaded = await fetchPokemonDetails(pokemon.id, false);
      if (loaded) resolved = loaded;
    }
    setTeam((prev) => {
      if (prev.some((m) => m.id === resolved.id) || prev.length >= 6) return prev;
      return [...prev, resolved];
    });
  }

  function handleOpenRandomPokemon() {
    const pool = allPokemon.length > 0 ? allPokemon : SEED_POKEMON;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    setSelectedPokemon(pick);
  }

  function handleNavigateModalId(id: number) {
    const found = allPokemon.find((p) => p.id === id) ?? getCachedPokemon(id);
    if (found) {
      setSelectedPokemon(found);
    } else {
      setSelectedPokemon({
        id,
        slug: `pokemon-${id}`,
        name: `Pokémon #${id}`,
        types: [],
        generation: 1,
        detailsLoaded: false,
      });
    }
  }

  return (
    <>
      <ClassicPokedexShell
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        teamCount={team.length}
        onRandomPokemon={handleOpenRandomPokemon}
        selectedGen={selectedGen}
        onSelectGen={setSelectedGen}
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={totalItems}
        onChangePage={setCurrentPage}
      >
        {activeTab === 'pokedex' && (
          <PokedexExplorer
            allPokemon={allPokemon}
            indexLoading={indexLoading}
            selectedGen={selectedGen}
            onChangeGen={setSelectedGen}
            currentPage={currentPage}
            onChangePage={setCurrentPage}
            onTotalPagesChange={handleTotalPagesChange}
            selectedTypeFilter={pokedexTypePrimary}
            secondaryTypeFilter={pokedexTypeSecondary}
            onChangeTypeFilter={(primary, secondary = 'all') => {
              setPokedexTypePrimary(primary);
              setPokedexTypeSecondary(secondary);
            }}
            onSelectPokemon={(p) => setSelectedPokemon(p)}
            teamIds={teamIds}
            isTeamFull={team.length >= 6}
            onToggleTeam={handleToggleTeam}
          />
        )}

        {activeTab === 'analyzer' && (
          <PokemonWeaknessAnalyzer
            allPokemon={allPokemon}
            initialPokemonId={analyzerPokemonId}
            teamIds={teamIds}
            isTeamFull={team.length >= 6}
            onToggleTeam={handleToggleTeam}
            onOpenDetailModal={(p) => setSelectedPokemon(p)}
          />
        )}

        {activeTab === 'chart' && (
          <TypeChartMatrix
            onFilterPokedexByType={(type) => {
              setPokedexTypePrimary(type);
              setPokedexTypeSecondary('all');
              setActiveTab('pokedex');
              document.getElementById('classic-pokedex-screen')?.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenDualCalculator={(type) => {
              setCalcPrimary(type);
              setCalcSecondary('none');
              setActiveTab('calculator');
              document.getElementById('classic-pokedex-screen')?.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {activeTab === 'calculator' && (
          <DualTypeCalculator
            initialPrimary={calcPrimary}
            initialSecondary={calcSecondary}
            onSearchWithTypes={(t1, t2) => {
              setPokedexTypePrimary(t1);
              setPokedexTypeSecondary(t2 ?? 'all');
              setActiveTab('pokedex');
              document.getElementById('classic-pokedex-screen')?.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {activeTab === 'team' && (
          <TeamAnalyzer
            team={team}
            onRemoveMember={(id) =>
              setTeam((prev) => prev.filter((m) => m.id !== id))
            }
            onClearTeam={() => setTeam([])}
            onSelectPokemon={(p) => setSelectedPokemon(p)}
            onGoToPokedex={() => {
              setActiveTab('pokedex');
              document.getElementById('classic-pokedex-screen')?.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}
      </ClassicPokedexShell>

      <PokemonDetailModal
        pokemon={selectedPokemon}
        onClose={() => setSelectedPokemon(null)}
        onNavigateId={handleNavigateModalId}
        isInTeam={selectedPokemon ? teamIds.has(selectedPokemon.id) : false}
        isTeamFull={team.length >= 6}
        onToggleTeam={handleToggleTeam}
        onOpenDualCalculator={(types) => {
          setCalcPrimary(types[0]);
          setCalcSecondary(types[1] ?? 'none');
          setActiveTab('calculator');
          document.getElementById('classic-pokedex-screen')?.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onAnalyzePokemon={(id) => {
          setAnalyzerPokemonId(id);
          setActiveTab('analyzer');
          document.getElementById('classic-pokedex-screen')?.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    </>
  );
}
