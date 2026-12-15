import React, { useEffect, useState } from 'react';
import {
  formatPokedexNumber,
  getOfficialArtworkUrl,
  getPixelSpriteUrl,
} from '../data/pokemonSeed';

interface PokemonArtworkProps {
  id: number;
  name: string;
  shiny?: boolean;
  back?: boolean;
  variant?: 'pixel' | 'official';
  className?: string;
}

export function PokemonArtwork({
  id,
  name,
  shiny = false,
  back = false,
  variant = 'pixel',
  className = 'w-24 h-24',
}: PokemonArtworkProps) {
  const initialStage = variant === 'official' ? 'official' : 'pixel';
  const [stage, setStage] = useState<'pixel' | 'official' | 'official-normal' | 'fallback'>(initialStage);

  useEffect(() => {
    setStage(variant === 'official' ? 'official' : 'pixel');
  }, [id, shiny, back, variant]);

  const src =
    stage === 'pixel'
      ? getPixelSpriteUrl(id, { shiny, back })
      : stage === 'official'
      ? getOfficialArtworkUrl(id, shiny)
      : getOfficialArtworkUrl(id, false);

  if (stage === 'fallback') {
    return (
      <div
        className={`${className} flex flex-col items-center justify-center rounded-lg bg-slate-100 border border-slate-200 text-slate-400 select-none`}
        aria-label={`${name} ${formatPokedexNumber(id)}`}
      >
        <svg viewBox="0 0 32 32" className="w-10 h-10 text-slate-400 pixelated" fill="currentColor">
          <rect x="10" y="4" width="12" height="3" />
          <rect x="7" y="7" width="18" height="3" />
          <rect x="4" y="10" width="24" height="5" />
          <rect x="4" y="15" width="9" height="3" fill="#1E293B" />
          <rect x="13" y="14" width="6" height="4" fill="#FFFFFF" />
          <rect x="19" y="15" width="9" height="3" fill="#1E293B" />
          <rect x="4" y="18" width="24" height="4" fill="#FFFFFF" />
          <rect x="7" y="22" width="18" height="3" fill="#FFFFFF" />
          <rect x="10" y="25" width="12" height="3" fill="#FFFFFF" />
        </svg>
        <span className="mt-1 font-mono text-[11px] tabular-nums text-slate-500">
          {formatPokedexNumber(id)}
        </span>
      </div>
    );
  }

  return (
    <div className={`${className} relative flex items-center justify-center`}>
      <img
        src={src}
        alt={`${shiny ? 'Sprite Shiny de ' : 'Sprite de '}${name} (${formatPokedexNumber(id)})`}
        referrerPolicy="no-referrer"
        onError={() => {
          if (stage === 'pixel') {
            setStage('official');
          } else if (stage === 'official' && shiny) {
            setStage('official-normal');
          } else {
            setStage('fallback');
          }
        }}
        className={`w-full h-full object-contain ${stage === 'pixel' ? 'pixelated' : ''}`}
      />
    </div>
  );
}
