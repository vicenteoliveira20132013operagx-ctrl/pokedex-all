import React from 'react';
import { Dices } from 'lucide-react';
import { GENERATIONS } from '../data/pokemonSeed';

export type PokedexTab = 'pokedex' | 'analyzer' | 'chart' | 'calculator' | 'team';

interface ClassicPokedexShellProps {
  activeTab: PokedexTab;
  onSelectTab: (tab: PokedexTab) => void;
  teamCount: number;
  onRandomPokemon: () => void;
  selectedGen: number | 'all';
  onSelectGen: (gen: number | 'all') => void;
  currentPage: number;
  totalPages: number;
  totalItems: number;
  onChangePage: (page: number) => void;
  children: React.ReactNode;
}

export function ClassicPokedexShell({
  activeTab,
  onSelectTab,
  teamCount,
  onRandomPokemon,
  selectedGen,
  onSelectGen,
  currentPage,
  totalPages,
  totalItems,
  onChangePage,
  children,
}: ClassicPokedexShellProps) {
  const activeGenLabel =
    selectedGen === 'all'
      ? 'Nacional · I–IX'
      : GENERATIONS.find((g) => g.id === selectedGen)
      ? `${GENERATIONS.find((g) => g.id === selectedGen)?.label} · ${
          GENERATIONS.find((g) => g.id === selectedGen)?.region
        }`
      : 'Pokédex';

  function scrollScreen(deltaY: number) {
    const el = document.getElementById('classic-pokedex-screen');
    if (el && el.scrollHeight > el.clientHeight) {
      el.scrollBy({ top: deltaY, behavior: 'smooth' });
    } else {
      window.scrollBy({ top: deltaY, behavior: 'smooth' });
    }
  }

  function handlePrevPage() {
    if (activeTab !== 'pokedex') {
      onSelectTab('pokedex');
      return;
    }
    onChangePage(Math.max(1, currentPage - 1));
    document.getElementById('classic-pokedex-screen')?.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleNextPage() {
    if (activeTab !== 'pokedex') {
      onSelectTab('pokedex');
      return;
    }
    onChangePage(Math.min(totalPages, currentPage + 1));
    document.getElementById('classic-pokedex-screen')?.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <div className="min-h-screen bg-[#E4E7EC] text-[#0F172A] py-2 sm:py-5 px-2 sm:px-5 flex flex-col items-center justify-center">
      {/* Main Open Classic Kanto Pokédex Device */}
      <div className="w-full max-w-[1400px] flex items-stretch justify-center shadow-[0_24px_54px_-16px_rgba(90,6,20,0.45)] rounded-[22px] sm:rounded-[28px] overflow-hidden border-[3.5px] border-[#5A0614] bg-[#DC0A2D]">
        {/* LEFT PANEL: Main Classic Pokédex Body */}
        <div className="flex-1 min-w-0 flex flex-col bg-[#DC0A2D]">
          {/* Top Classic Camera Lens + LEDs + Stepped Diagonal Header */}
          <header className="relative bg-[#DC0A2D] px-4 sm:px-6 pt-3.5 pb-4 border-b-[3px] border-[#5A0614]">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              {/* Left Hardware Cluster: Big Blue Lens + 3 LEDs + Title */}
              <div className="flex items-center gap-3.5 shrink-0">
                {/* Big Blue Pokédex Camera Lens */}
                <div
                  className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-white border-[2.5px] border-[#5A0614] p-1 shadow-inner flex items-center justify-center shrink-0"
                  aria-hidden="true"
                >
                  <div className="w-full h-full rounded-full bg-[#28AAFD] border border-[#0284C7] relative overflow-hidden">
                    <div className="w-3 h-3 rounded-full bg-white/80 absolute top-1 left-1.5" />
                    <div className="w-1.5 h-1.5 rounded-full bg-sky-200/70 absolute bottom-1.5 right-1.5" />
                  </div>
                </div>

                {/* 3 Classic Hardware Indicator LEDs (Red, Yellow, Green) */}
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-1.5" aria-hidden="true">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#EF4444] border border-[#5A0614]" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#FACC15] border border-[#5A0614]" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#22C55E] border border-[#5A0614]" />
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectTab('pokedex')}
                    className="text-base sm:text-lg font-display font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer text-left hover:text-sky-200 transition-colors"
                  >
                    Pokédex Nacional
                  </button>
                </div>
              </div>

              {/* Navigation Tabs + Random Action */}
              <div className="flex items-center justify-between lg:justify-end gap-2 sm:gap-4 flex-wrap">
                <nav aria-label="Navegação principal" className="flex items-center gap-1 flex-wrap">
                  {(
                    [
                      { id: 'pokedex', label: 'Pokédex' },
                      { id: 'analyzer', label: 'Analisador' },
                      { id: 'chart', label: 'Tabela de Tipos' },
                      { id: 'calculator', label: 'Calculadora Dual' },
                      { id: 'team', label: `Equipe (${teamCount}/6)` },
                    ] as const
                  ).map((tab) => {
                    const active = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => onSelectTab(tab.id)}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                          active
                            ? 'bg-white text-[#9E0620] shadow-sm'
                            : 'text-red-50 hover:bg-black/20'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </nav>

                <button
                  type="button"
                  onClick={onRandomPokemon}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#0F172A] bg-[#FACC15] hover:bg-[#EAB308] border border-[#713F12]/40 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Dices className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Aleatório</span>
                </button>
              </div>
            </div>

            {/* Stepped Classic Pokédex Notch Accent */}
            <div
              className="hidden sm:block pointer-events-none absolute -bottom-[3px] left-0 w-44 h-2.5 bg-[#DC0A2D] border-t-[3px] border-r-[3px] border-[#5A0614] rounded-tr-lg"
              aria-hidden="true"
            />
          </header>

          {/* Center Area: Light-Gray Beveled Screen Housing */}
          <div className="p-3 sm:p-5 flex-1 flex flex-col gap-3.5">
            <div className="bg-[#E2E4E8] border-[3px] border-[#374151] rounded-t-[16px] rounded-br-[16px] rounded-bl-[28px] p-3 sm:p-4 flex-1 flex flex-col shadow-[inset_0_2px_0_rgba(255,255,255,0.75)]">
              {/* Two tiny red sensor dots centered above the screen */}
              <div className="flex items-center justify-center gap-3 mb-2" aria-hidden="true">
                <span className="w-2 h-2 rounded-full bg-[#DC0A2D] border border-[#5A0614]" />
                <span className="w-2 h-2 rounded-full bg-[#DC0A2D] border border-[#5A0614]" />
              </div>

              {/* Inner Crisp White LCD Screen */}
              <main
                id="classic-pokedex-screen"
                className="bg-white border-[2.5px] border-[#1E293B] rounded-lg p-3.5 sm:p-5 flex-1 md:h-[min(660px,calc(100vh-250px))] md:min-h-[480px] md:overflow-y-auto"
              >
                {children}
              </main>

              {/* Bottom Bezel: Red Dot (Left) & Speaker Grill Slits (Right) */}
              <div className="flex items-center justify-between mt-2 px-2" aria-hidden="true">
                <span className="w-3.5 h-3.5 rounded-full bg-[#DC0A2D] border-[1.5px] border-[#5A0614]" />
                <div className="flex flex-col gap-1 w-10">
                  <span className="h-[2px] w-full bg-[#4B5563] rounded-full" />
                  <span className="h-[2px] w-full bg-[#4B5563] rounded-full" />
                  <span className="h-[2px] w-full bg-[#4B5563] rounded-full" />
                </div>
              </div>
            </div>

            {/* Bottom Hardware Controls Strip (Dark Button, Red/Blue Bars, Green Mini-Screen, D-Pad) */}
            <div className="flex flex-wrap items-center justify-between gap-4 px-1 pt-0.5">
              {/* Left cluster: Dark circle button + Red/Blue indicators + Green LCD mini-screen */}
              <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    onSelectTab('pokedex');
                    document.getElementById('classic-pokedex-screen')?.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  title="Voltar ao início da Pokédex"
                  aria-label="Voltar ao início da Pokédex"
                  className="w-9 h-9 rounded-full bg-[#1E293B] hover:bg-[#0F172A] border-2 border-[#090D16] shadow-[0_2px_0_#090D16] active:translate-y-[1px] transition-transform cursor-pointer shrink-0"
                />

                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-2" aria-hidden="true">
                    <span className="w-8 h-1.5 rounded-full bg-[#EF4444] border border-[#5A0614]" />
                    <span className="w-8 h-1.5 rounded-full bg-[#28AAFD] border border-[#0369A1]" />
                  </div>
                  {/* Green Classic Mini-Screen */}
                  <div className="bg-[#52AE5F] border-2 border-[#14532D] rounded-md px-3 py-1.5 min-w-[175px] shadow-inner">
                    <div className="font-mono text-[11px] font-bold tabular-nums text-[#052E16] leading-tight">
                      {activeTab === 'pokedex'
                        ? `PÁG ${currentPage}/${totalPages} · ${totalItems} PKMN`
                        : activeTab === 'analyzer'
                        ? 'ANALISADOR · FRAQUEZAS'
                        : activeTab === 'chart'
                        ? 'TABELA 18×18 · GEN VI–IX'
                        : activeTab === 'calculator'
                        ? 'SIMULADOR TIPO DUPLO'
                        : `EQUIPE · ${teamCount}/6 SLOTS`}
                    </div>
                  </div>
                </div>
              </div>

              {/* Right cluster: Classic Charcoal Cross D-Pad */}
              <div className="flex items-center gap-3">
                <div className="grid grid-cols-3 grid-rows-3 w-[74px] h-[74px] select-none" aria-label="Controle direcional da Pokédex">
                  <div />
                  <button
                    type="button"
                    onClick={() => scrollScreen(-280)}
                    title="Rolar tela para cima"
                    aria-label="Rolar para cima"
                    className="bg-[#1E293B] hover:bg-[#0F172A] border-t-2 border-x-2 border-[#090D16] rounded-t-md text-slate-400 hover:text-white text-[10px] flex items-center justify-center cursor-pointer"
                  >
                    ▲
                  </button>
                  <div />
                  <button
                    type="button"
                    onClick={handlePrevPage}
                    title="Página anterior"
                    aria-label="Página anterior"
                    className="bg-[#1E293B] hover:bg-[#0F172A] border-l-2 border-y-2 border-[#090D16] rounded-l-md text-slate-400 hover:text-white text-[10px] flex items-center justify-center cursor-pointer"
                  >
                    ◀
                  </button>
                  <div className="bg-[#1E293B] flex items-center justify-center">
                    <div className="w-3 h-3 rounded-full bg-[#0F172A] border border-slate-700" />
                  </div>
                  <button
                    type="button"
                    onClick={handleNextPage}
                    title="Próxima página"
                    aria-label="Próxima página"
                    className="bg-[#1E293B] hover:bg-[#0F172A] border-r-2 border-y-2 border-[#090D16] rounded-r-md text-slate-400 hover:text-white text-[10px] flex items-center justify-center cursor-pointer"
                  >
                    ▶
                  </button>
                  <div />
                  <button
                    type="button"
                    onClick={() => scrollScreen(280)}
                    title="Rolar tela para baixo"
                    aria-label="Rolar para baixo"
                    className="bg-[#1E293B] hover:bg-[#0F172A] border-b-2 border-x-2 border-[#090D16] rounded-b-md text-slate-400 hover:text-white text-[10px] flex items-center justify-center cursor-pointer"
                  >
                    ▼
                  </button>
                  <div />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* CENTER CYLINDRICAL HINGE */}
        <div
          className="hidden xl:flex flex-col justify-between w-4 shrink-0 bg-gradient-to-r from-[#8E071D] via-[#F43F5E]/40 to-[#6B0616] border-x-[2.5px] border-[#5A0614] py-8"
          aria-hidden="true"
        >
          <div className="h-3 border-y-2 border-[#5A0614] bg-[#B90825]" />
          <div className="h-3 border-y-2 border-[#5A0614] bg-[#B90825]" />
        </div>

        {/* RIGHT FLAP PANEL (2x5 Blue Keypad, Dark Screen, White/Dark Keys, Yellow LED) */}
        <aside className="hidden xl:flex flex-col w-[224px] shrink-0 bg-[#DC0A2D]">
          {/* Stepped Top Right Cutout matching Classic Kanto Pokédex Flap */}
          <div className="h-[68px] bg-[#E4E7EC] border-b-[3px] border-[#5A0614] relative">
            <div
              className="absolute bottom-0 left-0 w-24 h-7 bg-[#DC0A2D] border-t-[3px] border-r-[3px] border-[#5A0614] rounded-tr-xl"
              aria-hidden="true"
            />
          </div>

          <div className="p-4 flex-1 flex flex-col justify-between gap-5">
            {/* Top Dark Readout Display */}
            <div className="space-y-4">
              <div className="bg-[#1F2937] border-2 border-[#090D16] rounded-lg px-3 py-3 text-sky-300 shadow-inner">
                <div className="text-[11px] font-medium text-slate-400">Região Selecionada</div>
                <div className="font-mono text-xs font-bold mt-0.5 truncate">{activeGenLabel}</div>
              </div>

              {/* Iconic 2x5 Blue Keypad Grid -> Generation Filters (Todas + Gen I..IX) */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-red-100">Teclado de Gerações</div>
                <div className="grid grid-cols-5 gap-1 p-1.5 bg-[#8E071D] border-2 border-[#5A0614] rounded-lg">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectGen('all');
                      onSelectTab('pokedex');
                    }}
                    title="Todas as gerações"
                    className={`h-9 rounded text-[10px] font-mono font-bold border-b-2 transition-colors cursor-pointer ${
                      selectedGen === 'all'
                        ? 'bg-[#BAE6FD] text-[#0C4A6E] border-[#0284C7]'
                        : 'bg-[#28AAFD] hover:bg-[#38BDF8] text-[#082F49] border-[#0369A1]'
                    }`}
                  >
                    ALL
                  </button>
                  {GENERATIONS.map((g) => {
                    const active = selectedGen === g.id;
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => {
                          onSelectGen(g.id);
                          onSelectTab('pokedex');
                        }}
                        title={`${g.label} (${g.region})`}
                        className={`h-9 rounded text-[11px] font-mono font-bold border-b-2 transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#BAE6FD] text-[#0C4A6E] border-[#0284C7]'
                            : 'bg-[#28AAFD] hover:bg-[#38BDF8] text-[#082F49] border-[#0369A1]'
                        }`}
                      >
                        G{g.id}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Two Classic White Buttons -> Prev / Next Page */}
              <div className="flex items-center justify-between gap-3 pt-1">
                <div className="grid grid-cols-2 gap-1.5 w-28">
                  <button
                    type="button"
                    onClick={handlePrevPage}
                    className="h-8 bg-[#F8FAFC] hover:bg-white border-2 border-[#334155] border-b-[3px] rounded text-[11px] font-bold text-slate-800 cursor-pointer"
                  >
                    Ant.
                  </button>
                  <button
                    type="button"
                    onClick={handleNextPage}
                    className="h-8 bg-[#F8FAFC] hover:bg-white border-2 border-[#334155] border-b-[3px] rounded text-[11px] font-bold text-slate-800 cursor-pointer"
                  >
                    Próx.
                  </button>
                </div>

                {/* Golden Yellow LED Accent */}
                <button
                  type="button"
                  onClick={onRandomPokemon}
                  title="Pokémon Aleatório"
                  aria-label="Pokémon Aleatório"
                  className="w-7 h-7 rounded-full bg-[#FACC15] hover:bg-[#EAB308] border-2 border-[#713F12] shadow-sm cursor-pointer shrink-0"
                />
              </div>
            </div>

            {/* Bottom Two Dark Charcoal Rectangular Buttons -> Quick Shortcuts */}
            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => onSelectTab('chart')}
                className={`py-2 px-2 rounded-md border-2 border-[#090D16] text-[11px] font-semibold transition-colors cursor-pointer ${
                  activeTab === 'chart'
                    ? 'bg-[#0F172A] text-sky-300'
                    : 'bg-[#1E293B] hover:bg-[#0F172A] text-slate-200'
                }`}
              >
                Tabela 18×18
              </button>
              <button
                type="button"
                onClick={() => onSelectTab('calculator')}
                className={`py-2 px-2 rounded-md border-2 border-[#090D16] text-[11px] font-semibold transition-colors cursor-pointer ${
                  activeTab === 'calculator'
                    ? 'bg-[#0F172A] text-sky-300'
                    : 'bg-[#1E293B] hover:bg-[#0F172A] text-slate-200'
                }`}
              >
                Calc. Dual
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
