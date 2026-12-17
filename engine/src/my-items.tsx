// Your own drawings. Claude adds new scenery and props here, and every story can use them by name.
// Stand them on y = 0, up is minus. k.f = body colour, k.e = lit edge, k.d = dark parts, k.l = lamp light, k.t = time, k.n = a number that differs per copy.
// NOTE: the compiler reads the item names from the first object-literal brace in this file, so keep that as MY_ITEMS and put shared helpers below.
import React from 'react';
import {INK} from './core';
import type {K} from './items';

export const MY_ITEMS: Record<string, (k: K) => React.ReactNode> = {
  // A round observation instrument with a sighting rule, held up to the eye
  astrolabe: k => <g transform="translate(0 -16)">
    <circle cy="-268" r="23" fill="none" stroke={INK} strokeWidth="9" />
    <path d="M0 -245 V-231" stroke={INK} strokeWidth="9" />
    <circle cy="-140" r="116" fill={k.f} {...ln} />
    <circle cy="-140" r="84" fill="none" stroke={k.d} strokeWidth="5" opacity=".9" />
    {[...Array(12)].map((_, i) => <path key={i} d="M0 -256 V-243" transform={`rotate(${i * 30} 0 -140)`} stroke={INK} strokeWidth="5" opacity=".8" />)}
    <g transform={`rotate(${-34 + 5 * Math.sin(k.t * 1.1)} 0 -140)`}>
      <path d="M-96 -140 H96" stroke={INK} strokeWidth="10" strokeLinecap="round" />
      <path d="M-96 -140 H-64 M64 -140 H96" stroke={k.e} strokeWidth="16" strokeLinecap="round" />
    </g>
    <circle cy="-140" r="12" fill={k.e} {...ln} strokeWidth="5" />
  </g>,
  // A thin survey stake with a cross mark
  stake: k => <g>
    <path d="M-13 6 L-13 -288 L0 -342 L13 -288 L13 6 Z" fill={k.f} {...ln} strokeWidth="6" />
    <path d="M-13 6 L-13 -288 L0 -342 L0 6 Z" fill={k.e} opacity=".45" />
    <path d="M-25 -234 H25" stroke={k.d} strokeWidth="7" strokeLinecap="round" />
  </g>,
  // A small satellite with two panels, for the night sky
  satellite: k => <g transform="translate(0 -120)">
    <rect x="-46" y="-40" width="92" height="80" rx="10" fill={k.f} {...ln} strokeWidth="6" />
    <rect x="-190" y="-26" width="130" height="52" fill={k.d} {...ln} strokeWidth="6" />
    <rect x="60" y="-26" width="130" height="52" fill={k.d} {...ln} strokeWidth="6" />
    <path d="M-160 -26 V26 M-125 -26 V26 M-90 -26 V26 M90 -26 V26 M125 -26 V26 M160 -26 V26" stroke={k.e} strokeWidth="4" opacity=".8" />
    <path d="M0 -40 V-84 M-22 -84 H22" stroke={INK} strokeWidth="7" strokeLinecap="round" />
    <circle cy="52" r="10" fill={k.l} />
  </g>,
  // A full moon with craters, for night skies
  moon: k => <g transform="translate(0 -430)">
    <circle r="408" fill="#ece7d6" {...ln} strokeWidth="9" />
    <circle cx="-150" cy="-140" r="62" fill="#cfc9b6" {...ln} strokeWidth="5" />
    <circle cx="96" cy="70" r="118" fill="#c6c0ac" {...ln} strokeWidth="6" />
    <circle cx="110" cy="84" r="84" fill="#b3ad99" />
    <circle cx="-60" cy="235" r="38" fill="#cfc9b6" />
    <circle cx="-250" cy="90" r="30" fill="#cfc9b6" />
    <circle cx="240" cy="-160" r="26" fill="#cfc9b6" />
  </g>,
};

const ln = {stroke: INK, strokeWidth: 7, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const};