import React from 'react';
/**
 * BodyTypeIcon — distinct minimal SVG silhouettes for each car body type.
 * All icons are hand-crafted SVG paths for clarity and visual consistency.
 */
import { cn } from '@/lib/utils';

interface BodyTypeIconProps {
  type: string;
  className?: string;
}

export default function BodyTypeIcon({ type, className }: BodyTypeIconProps) {
  const cls = cn('w-full h-full', className);

  switch (type.toLowerCase()) {
    case 'suv':
      return (
        <svg viewBox="0 0 64 32" fill="none" xmlns="http://www.w3.org/2000/svg" className={cls}>
          <rect x="4" y="10" width="56" height="14" rx="2" stroke="currentColor" strokeWidth="1.5" fill="none"/>
          <path d="M8 10 L14 3 L44 3 L54 10" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" fill="none"/>
          <circle cx="16" cy="24" r="4" stroke="currentColor" strokeWidth="1.5" fill="none"/>
          <circle cx="48" cy="24" r="4" stroke="currentColor" strokeWidth="1.5" fill="none"/>
          <line x1="20" y1="24" x2="44" y2="24" stroke="currentColor" strokeWidth="1.5"/>
          <path d="M4 24 L12 24" stroke="currentColor" strokeWidth="1.5"/>
          <path d="M52 24 L60 24" stroke="currentColor" strokeWidth="1.5"/>
        </svg>
      );
    case 'sedan':
      return (
        <svg viewBox="0 0 64 32" fill="none" xmlns="http://www.w3.org/2000/svg" className={cls}>
          <path d="M4 20 L4 14 L16 14 L22 7 L42 7 L52 14 L60 14 L60 20 Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" fill="none"/>
          <circle cx="16" cy="22" r="4" stroke="currentColor" strokeWidth="1.5" fill="none"/>
          <circle cx="48" cy="22" r="4" stroke="currentColor" strokeWidth="1.5" fill="none"/>
          <line x1="20" y1="22" x2="44" y2="22" stroke="currentColor" strokeWidth="1.5"/>
          <path d="M4 22 L12 22" stroke="currentColor" strokeWidth="1.5"/>
          <path d="M52 22 L60 22" stroke="currentColor" strokeWidth="1.5"/>
        </svg>
      );
    case 'hatchback':
      return (
        <svg viewBox="0 0 64 32" fill="none" xmlns="http://www.w3.org/2000/svg" className={cls}>
          <path d="M6 20 L6 14 L16 14 L22 6 L50 6 L56 14 L58 14 L58 20 Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" fill="none"/>
          <circle cx="17" cy="22" r="4" stroke="currentColor" strokeWidth="1.5" fill="none"/>
          <circle cx="47" cy="22" r="4" stroke="currentColor" strokeWidth="1.5" fill="none"/>
          <line x1="21" y1="22" x2="43" y2="22" stroke="currentColor" strokeWidth="1.5"/>
          <path d="M6 22 L13 22" stroke="currentColor" strokeWidth="1.5"/>
          <path d="M51 22 L58 22" stroke="currentColor" strokeWidth="1.5"/>
          <line x1="50" y1="6" x2="56" y2="14" stroke="currentColor" strokeWidth="1.5"/>
        </svg>
      );
    case 'coupe':
      return (
        <svg viewBox="0 0 64 32" fill="none" xmlns="http://www.w3.org/2000/svg" className={cls}>
          <path d="M4 21 L4 15 L14 15 L20 7 L46 7 L58 15 L60 15 L60 21 Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" fill="none"/>
          <circle cx="15" cy="23" r="4" stroke="currentColor" strokeWidth="1.5" fill="none"/>
          <circle cx="49" cy="23" r="4" stroke="currentColor" strokeWidth="1.5" fill="none"/>
          <line x1="19" y1="23" x2="45" y2="23" stroke="currentColor" strokeWidth="1.5"/>
          <path d="M4 23 L11 23" stroke="currentColor" strokeWidth="1.5"/>
          <path d="M53 23 L60 23" stroke="currentColor" strokeWidth="1.5"/>
          <path d="M44 7 Q54 7 58 15" stroke="currentColor" strokeWidth="1.5" fill="none"/>
        </svg>
      );
    case 'pickup':
      return (
        <svg viewBox="0 0 64 32" fill="none" xmlns="http://www.w3.org/2000/svg" className={cls}>
          <path d="M4 20 L4 13 L14 13 L20 6 L36 6 L36 13 L58 13 L58 20 Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" fill="none"/>
          <line x1="36" y1="6" x2="36" y2="20" stroke="currentColor" strokeWidth="1.5"/>
          <circle cx="15" cy="22" r="4" stroke="currentColor" strokeWidth="1.5" fill="none"/>
          <circle cx="49" cy="22" r="4" stroke="currentColor" strokeWidth="1.5" fill="none"/>
          <path d="M4 22 L11 22" stroke="currentColor" strokeWidth="1.5"/>
          <path d="M19 22 L45 22" stroke="currentColor" strokeWidth="1.5"/>
          <path d="M53 22 L58 22" stroke="currentColor" strokeWidth="1.5"/>
        </svg>
      );
    case 'crossover':
      return (
        <svg viewBox="0 0 64 32" fill="none" xmlns="http://www.w3.org/2000/svg" className={cls}>
          <path d="M5 20 L5 13 L15 13 L21 5 L46 5 L55 13 L59 13 L59 20 Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" fill="none"/>
          <circle cx="16" cy="22" r="4" stroke="currentColor" strokeWidth="1.5" fill="none"/>
          <circle cx="48" cy="22" r="4" stroke="currentColor" strokeWidth="1.5" fill="none"/>
          <line x1="20" y1="22" x2="44" y2="22" stroke="currentColor" strokeWidth="1.5"/>
          <path d="M5 22 L12 22" stroke="currentColor" strokeWidth="1.5"/>
          <path d="M52 22 L59 22" stroke="currentColor" strokeWidth="1.5"/>
          <path d="M44 5 L53 13" stroke="currentColor" strokeWidth="1.5"/>
        </svg>
      );
    case 'minivan':
      return (
        <svg viewBox="0 0 64 32" fill="none" xmlns="http://www.w3.org/2000/svg" className={cls}>
          <path d="M4 21 L4 9 L10 9 L14 4 L52 4 L58 9 L60 9 L60 21 Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" fill="none"/>
          <circle cx="15" cy="23" r="4" stroke="currentColor" strokeWidth="1.5" fill="none"/>
          <circle cx="49" cy="23" r="4" stroke="currentColor" strokeWidth="1.5" fill="none"/>
          <line x1="19" y1="23" x2="45" y2="23" stroke="currentColor" strokeWidth="1.5"/>
          <path d="M4 23 L11 23" stroke="currentColor" strokeWidth="1.5"/>
          <path d="M53 23 L60 23" stroke="currentColor" strokeWidth="1.5"/>
          <line x1="30" y1="4" x2="30" y2="21" stroke="currentColor" strokeWidth="1" strokeDasharray="2 2"/>
        </svg>
      );
    case 'convertible':
      return (
        <svg viewBox="0 0 64 32" fill="none" xmlns="http://www.w3.org/2000/svg" className={cls}>
          <path d="M4 21 L4 15 L16 15 L22 10 L44 10 L54 15 L60 15 L60 21 Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" fill="none"/>
          <path d="M22 10 Q32 4 44 10" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 2" fill="none"/>
          <circle cx="15" cy="23" r="4" stroke="currentColor" strokeWidth="1.5" fill="none"/>
          <circle cx="49" cy="23" r="4" stroke="currentColor" strokeWidth="1.5" fill="none"/>
          <line x1="19" y1="23" x2="45" y2="23" stroke="currentColor" strokeWidth="1.5"/>
          <path d="M4 23 L11 23" stroke="currentColor" strokeWidth="1.5"/>
          <path d="M53 23 L60 23" stroke="currentColor" strokeWidth="1.5"/>
        </svg>
      );
    case 'wagon':
      return (
        <svg viewBox="0 0 64 32" fill="none" xmlns="http://www.w3.org/2000/svg" className={cls}>
          <path d="M4 21 L4 13 L14 13 L20 6 L52 6 L58 13 L60 13 L60 21 Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" fill="none"/>
          <line x1="52" y1="6" x2="58" y2="13" stroke="currentColor" strokeWidth="1.5"/>
          <circle cx="15" cy="23" r="4" stroke="currentColor" strokeWidth="1.5" fill="none"/>
          <circle cx="49" cy="23" r="4" stroke="currentColor" strokeWidth="1.5" fill="none"/>
          <line x1="19" y1="23" x2="45" y2="23" stroke="currentColor" strokeWidth="1.5"/>
          <path d="M4 23 L11 23" stroke="currentColor" strokeWidth="1.5"/>
          <path d="M53 23 L60 23" stroke="currentColor" strokeWidth="1.5"/>
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 64 32" fill="none" xmlns="http://www.w3.org/2000/svg" className={cls}>
          <path d="M4 21 L4 14 L16 14 L22 7 L42 7 L52 14 L60 14 L60 21 Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" fill="none"/>
          <circle cx="16" cy="23" r="4" stroke="currentColor" strokeWidth="1.5" fill="none"/>
          <circle cx="48" cy="23" r="4" stroke="currentColor" strokeWidth="1.5" fill="none"/>
          <line x1="20" y1="23" x2="44" y2="23" stroke="currentColor" strokeWidth="1.5"/>
        </svg>
      );
  }
}
