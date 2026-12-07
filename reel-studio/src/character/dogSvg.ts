/**
 * "Biscuit" — original golden retriever mascot, drawn as a 2D cutout puppet.
 * Every part is its own SVG on the same 400x700 canvas, so the layers line up
 * exactly when stacked; each layer rotates around its own pivot in 3D.
 */

export const VB_W = 400;
export const VB_H = 700;

const OUT = '#1b1410';
const FUR = '#EBAB4E';
const FUR_SHADE = '#D18C37';
const EAR = '#C47A2A';
const CREAM = '#F8E4B8';
const NOSE = '#2a1d17';
const MOUTH = '#4a1c1c';
const TONGUE = '#EE6B72';
const HOODIE = '#7A1F2B';
const HOODIE_SHADE = '#5C1520';
const HOOD = '#F3E7D3';

export const PIVOTS = {
  neck: [200, 300] as const,
  shoulderL: [142, 338] as const,
  shoulderR: [258, 338] as const,
  tail: [262, 488] as const,
};

const wrap = (inner: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1400" viewBox="0 0 ${VB_W} ${VB_H}">${inner}</svg>`;

export type Expression = 'neutral' | 'happy' | 'tired' | 'sad' | 'shock' | 'blink' | 'sleep' | 'smug';

const eyeDot = (x: number, y: number, r = 10) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${OUT}"/><circle cx="${x + 3}" cy="${y - 3}" r="${r * 0.32}" fill="#fff"/>`;

const noseAndPhiltrum = `
  <path d="M200 226 L200 240" stroke="${OUT}" stroke-width="5" stroke-linecap="round"/>
  <ellipse cx="200" cy="214" rx="21" ry="14" fill="${NOSE}" stroke="${OUT}" stroke-width="4"/>
  <ellipse cx="193" cy="209" rx="6" ry="3.5" fill="#fff" opacity="0.8"/>`;

const wMouth = `<path d="M174 240 Q187 254 200 240 Q213 254 226 240" fill="none" stroke="${OUT}" stroke-width="5" stroke-linecap="round"/>`;

function face(expr: Expression): string {
  const L = 158, R = 242, Y = 172;
  switch (expr) {
    case 'neutral':
      return eyeDot(L, Y) + eyeDot(R, Y) + noseAndPhiltrum + wMouth;
    case 'happy':
      return `
        <path d="M140 ${Y + 6} Q${L} ${Y - 16} 176 ${Y + 6}" fill="none" stroke="${OUT}" stroke-width="7" stroke-linecap="round"/>
        <path d="M224 ${Y + 6} Q${R} ${Y - 16} 260 ${Y + 6}" fill="none" stroke="${OUT}" stroke-width="7" stroke-linecap="round"/>
        <path d="M166 240 Q200 300 234 240 Q200 252 166 240 Z" fill="${MOUTH}" stroke="${OUT}" stroke-width="5" stroke-linejoin="round"/>
        <path d="M184 266 Q200 292 216 266 Q200 258 184 266 Z" fill="${TONGUE}"/>
        ${noseAndPhiltrum}`;
    case 'tired':
      return `
        ${eyeDot(L, Y + 5, 9)}${eyeDot(R, Y + 5, 9)}
        <rect x="138" y="${Y - 14}" width="42" height="16" fill="${FUR}"/>
        <rect x="222" y="${Y - 14}" width="42" height="16" fill="${FUR}"/>
        <path d="M140 ${Y + 1} L176 ${Y + 1}" stroke="${OUT}" stroke-width="6" stroke-linecap="round"/>
        <path d="M224 ${Y + 1} L260 ${Y + 1}" stroke="${OUT}" stroke-width="6" stroke-linecap="round"/>
        <path d="M146 ${Y + 22} Q${L} ${Y + 29} 170 ${Y + 22}" fill="none" stroke="${FUR_SHADE}" stroke-width="5" stroke-linecap="round"/>
        <path d="M230 ${Y + 22} Q${R} ${Y + 29} 254 ${Y + 22}" fill="none" stroke="${FUR_SHADE}" stroke-width="5" stroke-linecap="round"/>
        ${noseAndPhiltrum}
        <path d="M184 250 L216 250" stroke="${OUT}" stroke-width="5" stroke-linecap="round"/>`;
    case 'sad':
      return `
        ${eyeDot(L, Y + 4, 9)}${eyeDot(R, Y + 4, 9)}
        <path d="M138 ${Y - 12} L174 ${Y - 26}" stroke="${OUT}" stroke-width="6" stroke-linecap="round"/>
        <path d="M226 ${Y - 26} L262 ${Y - 12}" stroke="${OUT}" stroke-width="6" stroke-linecap="round"/>
        ${noseAndPhiltrum}
        <path d="M180 258 Q200 244 220 258" fill="none" stroke="${OUT}" stroke-width="5" stroke-linecap="round"/>`;
    case 'shock':
      return `
        <circle cx="${L}" cy="${Y}" r="21" fill="#fff" stroke="${OUT}" stroke-width="6"/>
        <circle cx="${R}" cy="${Y}" r="21" fill="#fff" stroke="${OUT}" stroke-width="6"/>
        <circle cx="${L}" cy="${Y + 2}" r="7" fill="${OUT}"/>
        <circle cx="${R}" cy="${Y + 2}" r="7" fill="${OUT}"/>
        <path d="M138 ${Y - 32} L176 ${Y - 36}" stroke="${OUT}" stroke-width="6" stroke-linecap="round"/>
        <path d="M224 ${Y - 36} L262 ${Y - 32}" stroke="${OUT}" stroke-width="6" stroke-linecap="round"/>
        ${noseAndPhiltrum}
        <ellipse cx="200" cy="260" rx="12" ry="15" fill="${MOUTH}" stroke="${OUT}" stroke-width="5"/>`;
    case 'blink':
      return `
        <path d="M144 ${Y} Q${L} ${Y + 9} 172 ${Y}" fill="none" stroke="${OUT}" stroke-width="6" stroke-linecap="round"/>
        <path d="M228 ${Y} Q${R} ${Y + 9} 256 ${Y}" fill="none" stroke="${OUT}" stroke-width="6" stroke-linecap="round"/>
        ${noseAndPhiltrum}${wMouth}`;
    case 'sleep':
      return `
        <path d="M144 ${Y + 4} Q${L} ${Y + 12} 172 ${Y + 4}" fill="none" stroke="${OUT}" stroke-width="6" stroke-linecap="round"/>
        <path d="M228 ${Y + 4} Q${R} ${Y + 12} 256 ${Y + 4}" fill="none" stroke="${OUT}" stroke-width="6" stroke-linecap="round"/>
        ${noseAndPhiltrum}
        <ellipse cx="206" cy="256" rx="8" ry="6" fill="${MOUTH}" stroke="${OUT}" stroke-width="4"/>`;
    case 'smug':
      return `
        ${eyeDot(L, Y + 5, 9)}${eyeDot(R, Y + 5, 9)}
        <rect x="138" y="${Y - 14}" width="42" height="16" fill="${FUR}"/>
        <rect x="222" y="${Y - 14}" width="42" height="16" fill="${FUR}"/>
        <path d="M140 ${Y + 1} L176 ${Y + 1}" stroke="${OUT}" stroke-width="6" stroke-linecap="round"/>
        <path d="M224 ${Y + 1} L260 ${Y + 1}" stroke="${OUT}" stroke-width="6" stroke-linecap="round"/>
        ${noseAndPhiltrum}
        <path d="M178 246 Q206 258 228 238" fill="none" stroke="${OUT}" stroke-width="5" stroke-linecap="round"/>`;
  }
}

export function headSvg(expr: Expression): string {
  return wrap(`
    <defs><clipPath id="hc"><ellipse cx="200" cy="185" rx="108" ry="100"/></clipPath></defs>
    <!-- floppy ears (behind head) -->
    <path d="M128 128 C84 148 66 244 96 288 C118 316 154 284 154 240 C156 196 150 156 128 128 Z" fill="${EAR}" stroke="${OUT}" stroke-width="7" stroke-linejoin="round"/>
    <path d="M272 128 C316 148 334 244 304 288 C282 316 246 284 246 240 C244 196 250 156 272 128 Z" fill="${EAR}" stroke="${OUT}" stroke-width="7" stroke-linejoin="round"/>
    <!-- head -->
    <ellipse cx="200" cy="185" rx="108" ry="100" fill="${FUR}"/>
    <ellipse cx="300" cy="205" rx="44" ry="100" fill="${FUR_SHADE}" clip-path="url(#hc)"/>
    <ellipse cx="200" cy="185" rx="108" ry="100" fill="none" stroke="${OUT}" stroke-width="7"/>
    <!-- tuft -->
    <path d="M178 92 Q188 64 200 88 Q210 60 224 92" fill="${FUR}" stroke="${OUT}" stroke-width="6" stroke-linejoin="round"/>
    <!-- muzzle -->
    <ellipse cx="200" cy="236" rx="62" ry="44" fill="${CREAM}" stroke="${OUT}" stroke-width="6"/>
    ${face(expr)}
  `);
}

export function bodySvg(): string {
  return wrap(`
    <defs><clipPath id="bc"><path d="M150 300 C118 322 116 420 120 500 Q122 526 150 526 L250 526 Q278 526 280 500 C284 420 282 322 250 300 Q200 284 150 300 Z"/></clipPath></defs>
    <!-- legs -->
    <path d="M180 520 L175 628" stroke="${OUT}" stroke-width="10" stroke-linecap="round"/>
    <path d="M220 520 L225 628" stroke="${OUT}" stroke-width="10" stroke-linecap="round"/>
    <!-- sneakers -->
    <path d="M134 646 Q132 618 170 618 Q188 620 190 646 Z" fill="#fff" stroke="${OUT}" stroke-width="6" stroke-linejoin="round"/>
    <path d="M136 640 L188 640" stroke="${HOODIE}" stroke-width="5"/>
    <path d="M266 646 Q268 618 230 618 Q212 620 210 646 Z" fill="#fff" stroke="${OUT}" stroke-width="6" stroke-linejoin="round"/>
    <path d="M264 640 L212 640" stroke="${HOODIE}" stroke-width="5"/>
    <!-- hoodie -->
    <path d="M150 300 C118 322 116 420 120 500 Q122 526 150 526 L250 526 Q278 526 280 500 C284 420 282 322 250 300 Q200 284 150 300 Z" fill="${HOODIE}"/>
    <ellipse cx="300" cy="420" rx="52" ry="150" fill="${HOODIE_SHADE}" clip-path="url(#bc)"/>
    <path d="M122 498 Q200 512 278 498" fill="none" stroke="${HOODIE_SHADE}" stroke-width="6" clip-path="url(#bc)"/>
    <path d="M150 300 C118 322 116 420 120 500 Q122 526 150 526 L250 526 Q278 526 280 500 C284 420 282 322 250 300 Q200 284 150 300 Z" fill="none" stroke="${OUT}" stroke-width="7" stroke-linejoin="round"/>
    <!-- pocket -->
    <path d="M160 448 Q200 438 240 448 L234 490 L166 490 Z" fill="none" stroke="${OUT}" stroke-width="4" opacity="0.55" stroke-linejoin="round"/>
    <!-- chest letters -->
    <text x="200" y="420" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="58" fill="${HOOD}" stroke="${OUT}" stroke-width="3" paint-order="stroke">CS</text>
    <!-- hood collar + drawstrings -->
    <path d="M152 304 Q200 346 248 304 Q238 288 200 286 Q162 288 152 304 Z" fill="${HOOD}" stroke="${OUT}" stroke-width="6" stroke-linejoin="round"/>
    <path d="M188 326 L185 368" stroke="${HOOD}" stroke-width="5" stroke-linecap="round"/>
    <path d="M212 326 L215 368" stroke="${HOOD}" stroke-width="5" stroke-linecap="round"/>
    <circle cx="185" cy="370" r="5" fill="${HOOD}" stroke="${OUT}" stroke-width="2"/>
    <circle cx="215" cy="370" r="5" fill="${HOOD}" stroke="${OUT}" stroke-width="2"/>
  `);
}

/** arm hanging straight down from its shoulder; rotated in 3D around the shoulder */
export function armSvg(side: 'L' | 'R'): string {
  const [x, y] = side === 'L' ? PIVOTS.shoulderL : PIVOTS.shoulderR;
  return wrap(`
    <path d="M${x} ${y} L${x} ${y + 128}" stroke="${OUT}" stroke-width="10" stroke-linecap="round"/>
    <ellipse cx="${x}" cy="${y + 140}" rx="17" ry="16" fill="${FUR}" stroke="${OUT}" stroke-width="6"/>
    <path d="M${x - 6} ${y + 148} L${x - 6} ${y + 154} M${x + 6} ${y + 148} L${x + 6} ${y + 154}" stroke="${OUT}" stroke-width="3" stroke-linecap="round"/>
  `);
}

export function tailSvg(): string {
  return wrap(`
    <path d="M252 500 C300 502 334 468 356 414 C360 402 348 394 340 404 C334 418 326 420 324 412 C318 432 304 444 298 440 C292 456 276 470 262 476 Z"
      fill="${FUR}" stroke="${OUT}" stroke-width="6" stroke-linejoin="round"/>
    <path d="M300 470 Q318 452 330 432" fill="none" stroke="${FUR_SHADE}" stroke-width="5" stroke-linecap="round"/>
  `);
}

export const EXPRESSIONS: Expression[] = ['neutral', 'happy', 'tired', 'sad', 'shock', 'blink', 'sleep', 'smug'];
