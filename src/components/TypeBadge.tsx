import React from 'react';
import { PokemonTypeId, TYPE_MAP } from '../data/types';

export function TypeGlyph({
  type,
  className = 'w-3.5 h-3.5',
}: {
  type: PokemonTypeId;
  className?: string;
}) {
  switch (type) {
    case 'fire':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M12.5 2C12.5 2 18 7.2 18 13a6 6 0 1 1-12 0c0-2.6 1.3-5 2.8-6.7.2 1.8 1.2 2.9 2.2 3.2C10.5 6.8 11.4 4.1 12.5 2Z" />
        </svg>
      );
    case 'water':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M12 2.5C12 2.5 5.5 10.2 5.5 14.8a6.5 6.5 0 0 0 13 0C18.5 10.2 12 2.5 12 2.5Z" />
        </svg>
      );
    case 'grass':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M19.5 4.5C12 4.5 6 8.8 5 16.5c2.2-.8 4.4-.6 6.2.5 4.3-1.2 8.3-5.3 8.3-12.5Z" />
        </svg>
      );
    case 'electric':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M13.5 2 5.5 13h5.5l-1.5 9 8.5-11.5h-5.5L13.5 2Z" />
        </svg>
      );
    case 'ice':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" className={className} aria-hidden="true">
          <path d="M12 2v20M3.3 7l17.4 10M20.7 7 3.3 17" />
        </svg>
      );
    case 'fighting':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M6 10a2 2 0 0 1 2-2h8a3 3 0 0 1 3 3v4.5a4.5 4.5 0 0 1-4.5 4.5h-4A4.5 4.5 0 0 1 6 15.5V10Z" />
        </svg>
      );
    case 'poison':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <circle cx="12" cy="11" r="6.5" />
          <circle cx="9.5" cy="10.5" r="1.4" fill="#0F172A" />
          <circle cx="14.5" cy="10.5" r="1.4" fill="#0F172A" />
          <path d="M9 17.5h6v2.5H9z" />
        </svg>
      );
    case 'ground':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M3 18h18l-4.5-9-3.5 4.5L9.5 6 3 18Z" />
        </svg>
      );
    case 'flying':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M3 15c4.5-6 11-9.5 18-9.5-2.5 5-6 8.5-10.5 10.5L13 19l-4.5-2L3 15Z" />
        </svg>
      );
    case 'psychic':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="7.5" />
          <circle cx="12" cy="12" r="2.5" fill="currentColor" />
        </svg>
      );
    case 'bug':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <ellipse cx="12" cy="13" rx="5.5" ry="6.5" />
          <circle cx="12" cy="6" r="2.5" />
        </svg>
      );
    case 'rock':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M7 4h10l4 7-3.5 9h-11L3 11 7 4Z" />
        </svg>
      );
    case 'ghost':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M12 3a7 7 0 0 0-7 7v10l3.5-2 3.5 2 3.5-2 3.5 2V10a7 7 0 0 0-7-7Z" />
        </svg>
      );
    case 'dragon':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M12 2 19 8l-3 12H8L5 8l7-6Z" />
        </svg>
      );
    case 'dark':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M15.5 4.2A8.5 8.5 0 1 0 19.8 17 7 7 0 0 1 15.5 4.2Z" />
        </svg>
      );
    case 'steel':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M12 3 20 7.5v9L12 21l-8-4.5v-9L12 3Z" />
        </svg>
      );
    case 'fairy':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M12 2.5 14.6 9.4 21.5 12l-6.9 2.6L12 21.5l-2.6-6.9L2.5 12l6.9-2.6L12 2.5Z" />
        </svg>
      );
    case 'normal':
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="6.5" />
        </svg>
      );
  }
}

interface TypeBadgeProps {
  type: PokemonTypeId;
  size?: 'xs' | 'sm' | 'md';
  compact?: boolean;
  onClick?: () => void;
  active?: boolean;
}

export function TypeBadge({ type, size = 'sm', compact = false, onClick, active = false }: TypeBadgeProps) {
  const info = TYPE_MAP[type];
  const sizeClasses =
    size === 'xs'
      ? 'px-2 py-0.5 text-[11px] gap-1'
      : size === 'md'
      ? 'px-3 py-1.5 text-xs gap-1.5'
      : 'px-2.5 py-1 text-xs gap-1.5';

  const baseClass = `inline-flex items-center font-semibold tracking-tight rounded-md whitespace-nowrap shrink-0 transition-transform duration-150 ${sizeClasses}`;

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        style={{
          backgroundColor: info.color,
          color: info.textColor,
        }}
        className={`${baseClass} cursor-pointer hover:brightness-110 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 ${
          active ? 'ring-2 ring-slate-900 ring-offset-1' : ''
        }`}
      >
        <TypeGlyph type={type} className={size === 'xs' ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
        <span>{compact ? info.shortPt : info.namePt}</span>
      </button>
    );
  }

  return (
    <span
      style={{
        backgroundColor: info.color,
        color: info.textColor,
      }}
      className={baseClass}
    >
      <TypeGlyph type={type} className={size === 'xs' ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
      <span>{compact ? info.shortPt : info.namePt}</span>
    </span>
  );
}
