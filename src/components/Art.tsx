import type { ReactNode } from 'react';
import Svg, { Circle, Defs, G, Line, LinearGradient, Path, Pattern, Polygon, Rect, Stop } from 'react-native-svg';
import type { GameId } from '../games/core';

export function LogoMark({ size = 38 }: { size?: number }) {
  return <Svg width={size} height={size} viewBox="0 0 40 40">
    <Rect width="40" height="40" rx="9" fill="#3DE7CC"/>
    <Path d="M19 6.5 22.4 16.7 32.3 20.5 21.8 23.1 17.5 33.2 15 22.4 5.6 18.5 16.3 16.2Z" fill="none" stroke="#102A23" strokeWidth="2.45" strokeLinejoin="round"/>
    <Path d="M30 7v7m-3.5-3.5h7" stroke="#102A23" strokeWidth="1.8" strokeLinecap="round"/>
  </Svg>;
}

function Spark({ x, y, fill, size = 11 }: { x: number; y: number; fill: string; size?: number }) {
  return <Path d="M0-14 3-3 14 0 3 3 0 14-3 3-14 0-3-3Z" fill={fill} transform={`translate(${x} ${y}) scale(${size / 14})`} />;
}

export function HeroArt() {
  return <Svg width="100%" height="100%" viewBox="0 0 580 386" preserveAspectRatio="xMidYMid meet">
    <Defs>
      <LinearGradient id="h-face" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#76FFE0"/><Stop offset=".48" stopColor="#3EE8CA"/><Stop offset="1" stopColor="#15A888"/></LinearGradient>
      <LinearGradient id="h-right" x1="0" y1="0" x2="1" y2="1"><Stop stopColor="#1BB89A"/><Stop offset="1" stopColor="#087660"/></LinearGradient>
      <LinearGradient id="h-red" x1="0" y1="0" x2="1" y2="1"><Stop stopColor="#FF9678"/><Stop offset="1" stopColor="#F96157"/></LinearGradient>
      <LinearGradient id="h-gold" x1="0" y1="0" x2="1" y2="1"><Stop stopColor="#FFE69B"/><Stop offset="1" stopColor="#F9BC4F"/></LinearGradient>
      <Pattern id="heroDots" patternUnits="userSpaceOnUse" width="16" height="16"><Circle cx="1" cy="1" r="1" fill="#72C6AC" opacity=".44"/></Pattern>
    </Defs>
    <Path d="M88 48h432v293H88Z" fill="url(#heroDots)" opacity=".65"/>
    <Circle cx="308" cy="189" r="153" fill="none" stroke="#2C695A" strokeWidth="1"/>
    <Circle cx="308" cy="189" r="121" fill="none" stroke="#2C695A" strokeWidth="1" strokeDasharray="4 6"/>
    <Circle cx="308" cy="189" r="173" fill="none" stroke="#2C695A" strokeWidth="1" opacity=".48"/>
    <Path d="M119 285 477 72M154 79l314 226" stroke="#54AF98" strokeWidth="1" strokeDasharray="5 7" opacity=".53"/>
    <Path d="M122 267h47m-23.5-23.5v47M531 238h34m-17-17v34M98 122h24m-12-12v24" stroke="#579B8B" strokeWidth="1" opacity=".8"/>
    <G transform="translate(239 185) rotate(-16) translate(-115 -115)">
      <Path d="M39 57 101 16Q112 10 125 11l112 17q9 1 11 10l7 128q1 11-7 18l-60 54q-8 7-18 4L53 219q-11-2-13-13L29 75q-1-11 10-18Z" fill="#061F18" opacity=".58" transform="translate(6 12)"/>
      <Path d="M39 57 101 16Q112 10 125 11l112 17q8 1 10 8L183 88 38 70Z" fill="#A3FFE6" stroke="#B8FFEC" strokeWidth="1.1" strokeLinejoin="round"/>
      <Path d="M184 86l63-50 8 130q1 11-7 18l-60 54-11-145Z" fill="url(#h-right)" stroke="#51E5BD" strokeWidth="1.2" strokeLinejoin="round"/>
      <Path d="M41 61 171 82q11 2 12 14l7 132q1 13-12 11L51 216q-11-2-12-15L29 76q-1-16 12-15Z" fill="url(#h-face)" stroke="#82FADA" strokeWidth="1.7"/>
      <Path d="m52 76 113 19q8 1 9 10l7 116-122-22q-7-1-8-9L42 84q-1-9 10-8Z" fill="none" stroke="#C2FFEE" opacity=".38" strokeWidth="1"/>
      <Path d="M77 117q6-26 28-21 29 4 31 29 1 12-9 22-9 10-11 17v7l-25-4v-12q-1-11 10-20 8-7 8-12-1-5-6-6-7-1-9 9Z" fill="#103A2E" transform="translate(9 12)"/>
      <Path d="M105 192q0-10 10-9 10 2 10 12 1 10-9 9-11-2-11-12Z" fill="#103A2E"/>
      <Path d="m201 91 31-24m-27 52 31-25m-27 53 31-27m-28 53 31-27m-28 53 30-27" stroke="#BAFFEA" opacity=".23" strokeWidth="2" strokeLinecap="round"/>
      <Path d="m89 44 26-20 20 3-25 20Zm51 8 24-20 20 3-23 20Z" fill="#4CC7A6" opacity=".62"/>
    </G>
    <G transform="translate(408 236) rotate(17)">
      <Path d="m-29-42 74-7 36 29-8 82-74 17-38-33Z" fill="#071C15" opacity=".62" transform="translate(5 7)"/>
      <Path d="m-29-42 74-7 36 29-74 11Z" fill="#FFAE8F" stroke="#FFBA9E" strokeWidth="1.3" strokeLinejoin="round"/>
      <Path d="m7-9 74-11-8 82-74 17Z" fill="url(#h-red)" stroke="#FF9C81" strokeWidth="1.4" strokeLinejoin="round"/>
      <Path d="m-29-42 36 33-8 88-38-33Z" fill="#C44543" stroke="#F16C61" strokeWidth="1.2" strokeLinejoin="round"/>
      <Path d="M28 46 39 11l9 11 10-4-15 34-8-12Z" fill="#532A27"/>
      <Circle cx="63" cy="34" r="3" fill="#532A27"/><Circle cx="20" cy="52" r="3" fill="#532A27"/>
      <Path d="m-22-8 16 15m-18 7 16 15m-18 7 15 14" stroke="#FB9D82" opacity=".5" strokeWidth="2" strokeLinecap="round"/>
    </G>
    <G transform="translate(423 88) rotate(15)">
      <Path d="M0-37 9-9 37 0 9 9 0 37-9 9-37 0-9-9Z" fill="#7F5324" transform="translate(4 6)"/>
      <Path d="M0-37 9-9 37 0 9 9 0 37-9 9-37 0-9-9Z" fill="url(#h-gold)" stroke="#FFE3A2" strokeWidth="1.4"/>
    </G>
    <Spark x={148} y={78} size={14} fill="#FFD166"/><Spark x={501} y={138} size={15} fill="#3DE7CC"/>
    <Spark x={152} y={321} size={16} fill="#3DE7CC"/><Spark x={451} y={334} size={10} fill="#FFD166"/>
    <Spark x={330} y={343} size={6} fill="#D1F4DE"/><Spark x={542} y={94} size={7} fill="#FF836B"/>
    <Circle cx="184" cy="53" r="4" fill="none" stroke="#49D2B6" strokeWidth="1.6"/><Circle cx="502" cy="302" r="5" fill="none" stroke="#49D2B6" strokeWidth="1.6"/>
    <Circle cx="195" cy="298" r="3" fill="#E9F7CB"/><Circle cx="469" cy="141" r="3" fill="#FAE1A4"/>
  </Svg>;
}

const artColors: Record<GameId, [string, string, string]> = {
  impostor: ['#143C31', '#5CE6BA', '#1E6953'],
  'most-likely': ['#4E3B1D', '#FFD16B', '#946C2F'],
  'drawing-telephone': ['#502B29', '#FF9B87', '#98554A'],
  'sleeping-city': ['#23394A', '#9FCDF8', '#4E6F90'],
  'convincing-lie': ['#4D3021', '#FFC490', '#99613C'],
  stop: ['#384520', '#D7EF84', '#718744'],
  'who-am-i': ['#203D43', '#8CDBE7', '#4D7B87'],
  'survival-island': ['#343B24', '#CEDD91', '#686B3D'],
  'music-quiz': ['#462F39', '#FFADB5', '#8C5360'],
  'chaotic-story': ['#433A24', '#FFDC9D', '#8B7140'],
  sync: ['#263C36', '#9FE5B6', '#537F6B'],
};

function gameShape(id: GameId, c: string, d: string): ReactNode {
  switch (id) {
    case 'impostor': return <G transform="translate(155 66) rotate(-10)">
      <Path d="M-41 2q1-25 17-35l7-9 19 4 10-5 19 15q14 9 16 35l2 16-10 9-74 2-12-9Z" fill={d} transform="translate(4 6)"/>
      <Path d="M-41 2q1-25 17-35l7-9 19 4 10-5 19 15q14 9 16 35l2 16-10 9-74 2-12-9Z" fill={c} stroke="#C8FFE5" strokeWidth="1.6"/>
      <Path d="M-38 2q33-13 78-3l-3 17q-26 10-40 0-18 12-35 1Z" fill="#123A30"/>
      <Path d="m-28 8 17 2m23-1 16-5m-37 20 16-1" stroke={c} strokeWidth="3" strokeLinecap="round"/>
    </G>;
    case 'most-likely': return <G transform="translate(153 62) rotate(-11)">
      <Path d="M-11 6h58q7 0 7 8v20q0 9-9 9h-7l-3 10-12-10h-34q-8 0-8-8V14q0-8 8-8Z" fill={d} stroke={c} strokeWidth="1.4" transform="translate(12 -20) rotate(18)"/>
      <Path d="M-46-25H8q10 0 10 10v32q0 9-10 9h-24l-15 12V26h-15q-10 0-10-9v-32q0-10 10-10Z" fill="#120F08" opacity=".37" transform="translate(4 5)"/>
      <Path d="M-46-25H8q10 0 10 10v32q0 9-10 9h-24l-15 12V26h-15q-10 0-10-9v-32q0-10 10-10Z" fill={c}/>
      <Circle cx="-35" cy="1" r="4" fill="#4E3B1D"/><Circle cx="-19" cy="1" r="4" fill="#4E3B1D"/><Circle cx="-3" cy="1" r="4" fill="#4E3B1D"/>
    </G>;
    case 'drawing-telephone': return <G transform="translate(145 65) rotate(10)">
      <Rect x="-50" y="-38" width="78" height="70" rx="8" fill={d} transform="rotate(-14)"/>
      <Rect x="-47" y="-34" width="78" height="69" rx="8" fill="#F8CDAB" transform="rotate(-14)"/>
      <Path d="m-33 17 14-18 12 4 12-15 9 8m-43 24 38-8" fill="none" stroke="#92594E" strokeWidth="2" strokeLinecap="round"/>
      <G transform="translate(35 -1) rotate(30)">
        <Path d="M-10 27v-62q0-5 5-5h10q5 0 5 5v62L0 40Z" fill={c} stroke="#FFD9C6" strokeWidth="1.5"/>
        <Path d="M-10 27h20L0 40Z" fill="#FFE0B9"/><Path d="m-4 35 4 5 4-5Z" fill="#5E342A"/>
        <Path d="M-10-25h20m-11 1v50" stroke="#8F4941" strokeWidth="2"/>
      </G>
    </G>;
    case 'sleeping-city': return <G>
      <Circle cx="167" cy="51" r="35" fill={c} opacity=".15"/><Circle cx="167" cy="51" r="25" fill={c}/>
      <Path d="M176 23q12 24-18 43 19 10 32-7 12-23-14-36Z" fill={d}/>
      <Path d="M83 116V78h22V65h24v51m-5 0V86h23v-8h14v38m7 0V72h21V58h17v58m-2 0V84h28v32Z" fill={d} stroke="#819AB2" strokeWidth="1.2"/>
      <Path d="M107 82h5m4 0h5m-14 9h5m31 3h6m27-10h7m7-8h7m-7 17h7m17 1h7" stroke="#EDF6D8" strokeWidth="2.4" strokeLinecap="round"/>
    </G>;
    case 'convincing-lie': return <G transform="translate(153 62) rotate(-11)">
      <Path d="M-40-24Q0-39 40-24L31 18 0 36-31 18Z" fill={c} stroke="#FFE7BC" strokeWidth="1.2"/>
      <Path d="m-32-2 23 6-9 9-13-4Zm42 6 23-6-2 11-13 4Z" fill={d}/>
      <Path d="M-9 23q12 3 20-2" fill="none" stroke={d} strokeWidth="3" strokeLinecap="round"/>
    </G>;
    case 'stop': return <G transform="translate(153 63) rotate(-12)">
      <Polygon points="-21,-33 21,-33 35,-20 35,20 21,33 -21,33 -35,20 -35,-20" fill={c}/>
      <Polygon points="-18,-26 18,-26 28,-16 28,16 18,26 -18,26 -28,16 -28,-16" fill="none" stroke={d} strokeWidth="2"/>
      <Path d="M-8 15 0-17 12 15M-4 5H8" stroke="#35401D" strokeWidth="5" fill="none" strokeLinecap="round"/>
    </G>;
    case 'who-am-i': return <G transform="translate(153 61) rotate(11)">
      <Rect x="-36" y="-40" width="70" height="79" rx="8" fill={c}/>
      <Circle cx="-2" cy="-13" r="12" fill={d}/><Path d="M-23 22q1-22 21-22t21 22Z" fill={d}/>
      <Path d="M-27-25v-6h8m44 6v-6h-8m-44 55v6h8m44-6v6h-8" fill="none" stroke="#193D43" strokeWidth="2"/>
    </G>;
    case 'survival-island': return <G transform="translate(152 64)">
      <Path d="M-60 28-27-14-9 5 22-37 54 28Z" fill={c}/><Path d="m22-37 8 29-11-4-14 6Zm-49 23 9 25-17-10Z" fill="#F0E5B8"/>
      <Path d="M-58 29h114m-77 12h39" stroke={c} strokeWidth="2" strokeLinecap="round"/><Circle cx="-27" cy="-27" r="11" fill="#F7C777"/>
    </G>;
    case 'music-quiz': return <G transform="translate(148 62) rotate(-12)">
      <Circle r="43" fill={c}/><Circle r="33" fill="none" stroke={d} strokeWidth="1.5"/><Circle r="28" fill="none" stroke={d} strokeWidth="1.5"/>
      <Circle r="17" fill={d}/><Circle r="4" fill="#311E25"/><Path d="M31-33h23l-7 42-6-1 4-32-15-1Z" fill="#FFD5B8"/>
    </G>;
    case 'chaotic-story': return <G transform="translate(155 64) rotate(-11)">
      <Path d="M-49-25q24-11 48 0 21-10 45 0v49Q21 14-1 26q-24-13-48-2Z" fill={c} stroke="#FFEED0" strokeWidth="1.4"/>
      <Path d="M-1-24v49m-38-42q18-3 28 3m-28 6q18-3 28 3m-28 6q18-3 28 3m21-17q17-5 27 0M10-5q17-5 27 0" fill="none" stroke={d} strokeWidth="2" strokeLinecap="round"/>
    </G>;
    case 'sync': return <G transform="translate(152 64) rotate(-11)">
      <Circle cx="-22" cy="0" r="33" fill={d} stroke={c} strokeWidth="2"/><Circle cx="23" cy="0" r="33" fill={c}/>
      <Path d="m-57 3 20-1 8-13 8 24 9-13h12m10 0h9l8-15 10 27 8-12h14" fill="none" stroke="#17392E" strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round"/>
    </G>;
  }
}

export function gamePalette(id: GameId) {
  return artColors[id];
}

export function GameArt({ id }: { id: GameId }) {
  const [background, color, detail] = artColors[id];
  return <Svg width="100%" height="100%" viewBox="0 0 300 126" preserveAspectRatio="xMidYMid slice">
    <Rect width="300" height="126" fill={background}/>
    <Circle cx="152" cy="62" r="53" fill="none" stroke={detail} strokeWidth="1"/>
    <Circle cx="152" cy="62" r="72" fill="none" stroke={detail} strokeWidth="1" strokeDasharray="3 5"/>
    <Path d="M0 126 112 0M30 126 142 0M190 126 302 0M225 126 337 0" fill="none" stroke={detail} strokeWidth=".8" opacity=".62"/>
    <Spark x={82} y={34} size={9} fill={color}/><Spark x={226} y={82} size={10} fill={color}/>
    <Spark x={215} y={26} size={4} fill={color}/><Spark x={67} y={91} size={4} fill={color}/>
    <Circle cx="237" cy="43" r="4" fill="none" stroke={color} strokeWidth="1.2"/>
    <Circle cx="92" cy="98" r="3" fill="none" stroke={color} strokeWidth="1.2"/>
    {gameShape(id, color, detail)}
    <Line x1="0" y1="125" x2="300" y2="125" stroke={detail} strokeWidth="1"/>
  </Svg>;
}
