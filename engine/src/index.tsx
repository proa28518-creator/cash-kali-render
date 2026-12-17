import React from 'react';
import {loadFont} from '@remotion/fonts';
import {AbsoluteFill, Composition, Img, registerRoot, staticFile} from 'remotion';
import {Character, Defs, Lit, Svg} from './core';
import {Film, FilmData} from './film';
import {PROPS, SCENERY} from './items';
import {LOOKS, Place} from './places';
import {Back, Thing} from './places';
import {MY_ITEMS} from './my-items';

loadFont({family: 'Cartoon', url: staticFile('jost-700.woff2'), weight: '700'});
loadFont({family: 'CartoonAr', url: staticFile('baloo-arabic-700.woff2'), weight: '700'});
loadFont({family: 'CairoAr', url: staticFile('cairo-arabic-800.woff2'), weight: '800'});
const EMPTY: FilmData = {fps: 24, dur: 1, shots: [], caps: [], titles: [], numbers: [], chars: {}, captionColor: '#D8A503', grain: 0};

// catalogue pictures: every place, every prop
const label: React.CSSProperties = {position: 'absolute', left: 0, right: 0, bottom: 14, textAlign: 'center', fontFamily: 'Cartoon', fontSize: 34, color: '#fff', textShadow: '0 2px 8px #000'};
const Catalogue: React.FC<{places: [string, Place][]; what: string}> = ({places, what}) => { const c = {x: 0, y: -680, z: 0, D: 1950, yaw: .1}, names = Object.keys({...SCENERY, ...PROPS, ...MY_ITEMS}), L = LOOKS.dusk;
  return <AbsoluteFill style={{background: '#2d3675', display: 'flex', flexWrap: 'wrap', flexDirection: 'row', alignContent: 'flex-start'}}><Defs whip={0} />{what === 'places' ? places.map(([n, p], i) => <div key={n} style={{position: 'relative', width: 360, height: 560, overflow: 'hidden'}}><div style={{position: 'absolute', left: 0, top: -40, width: 1080, height: 1920, transformOrigin: '0 0', transform: 'scale(.3334)'}}><Back c={c} p={p} t={1} id={'k' + i} b={4} /></div><div style={label}>{n}</div></div>)
    : names.map((n, i) => { const big = !!SCENERY[n], s = big ? .2 : .55; return <div key={n} style={{position: 'relative', width: 270, height: 300, overflow: 'hidden'}}><Lit rim="D"><Svg><g transform={`translate(135 ${big ? 245 : 235}) scale(${n === 'trunk' || n === 'column' || n === 'bars' ? .1 : n === 'log' ? .22 : s})`}><Thing o={{item: n, x: 0, z: 600, n: 8}} look={L} t={1.1} i={i} /></g></Svg></Lit><div style={{...label, fontSize: 26, bottom: 6}}>{n}</div></div>; })}</AbsoluteFill>; };
const Cast: React.FC<{chars: Character[]}> = ({chars}) => <AbsoluteFill style={{background: '#33428a', display: 'flex', flexWrap: 'wrap', flexDirection: 'row', alignContent: 'flex-start'}}><Defs whip={0} />{chars.map(ch => { const p = ch.poses.front, H = 400 * ch.height / 1250; return <div key={ch.id} style={{position: 'relative', width: 300, height: 480}}><Lit rim="B"><Img src={staticFile(`chars/${ch.id}/front.webp`)} style={{position: 'absolute', bottom: 60, left: 150 - H * p.w / p.h / 2, height: H}} /></Lit><div style={{...label, fontSize: 30}}>{ch.id}</div></div>; })}</AbsoluteFill>;

registerRoot(() => <>
  <Composition id="Film" component={Film} width={1080} height={1920} fps={24} durationInFrames={24} defaultProps={{film: EMPTY}} calculateMetadata={({props}) => ({durationInFrames: Math.max(1, Math.round(props.film.dur * props.film.fps)), fps: props.film.fps})} />
  <Composition id="Catalogue" component={Catalogue} width={2160} height={2240} fps={24} durationInFrames={1} defaultProps={{places: [] as [string, Place][], what: 'places'}} calculateMetadata={({props}) => { const n = props.what === 'places' ? props.places.length : Object.keys({...SCENERY, ...PROPS, ...MY_ITEMS}).length; return {height: props.what === 'places' ? Math.ceil(n / 6) * 560 : Math.ceil(n / 8) * 300}; }} />
  <Composition id="Cast" component={Cast} width={2400} height={2880} fps={24} durationInFrames={1} defaultProps={{chars: [] as Character[]}} calculateMetadata={({props}) => ({height: Math.max(1, Math.ceil(props.chars.length / 8)) * 480})} />
</>);
