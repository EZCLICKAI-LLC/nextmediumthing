/**
 * BUCKS — "Your Scholarship Assistant". Model: reference/bucks-model.png
 * Golden retriever standing on four legs in a 3/4 view facing screen-right,
 * white hoodie (thick hood collar, blue grad-cap logo), big brown backpack on
 * his back with a strap across the chest, plume tail.
 *
 * Cutout puppet: every part is its own SVG on the same 600x600 sheet so the
 * layers line up when stacked; each rotates around its pivot in 3D.
 */

export const VB_W = 600;
export const VB_H = 600;

const OUT = '#2A1A10';
const FUR = '#F5B83F';
const FUR_LIGHT = '#F9CF6E';
const FUR_SHADE = '#DE9A2E';
const FUR_FAR = '#E3A436'; // legs on the far side, a touch darker
const NOSE = '#1E1510';
const MOUTH = '#5A1E22';
const TONGUE = '#F28C9B';
const HOODIE = '#F8F9FB';
const HOODIE_SHADE = '#DCE1E9';
const STRING = '#B9BFC9';
const BLUE = '#2D4FB8';
const PACK = '#8A5A31';
const PACK_DARK = '#6A4224';
const PACK_LIGHT = '#A06C3C';

export const PIVOTS = {
  neck: [372, 262] as const,
  earL: [290, 68] as const,
  earR: [454, 68] as const,
  frontFar: [362, 456] as const,
  frontNear: [442, 456] as const,
  hindFar: [250, 436] as const,
  hindNear: [212, 436] as const,
  tail: [186, 372] as const,
};

/** where the feet touch the ground on the sheet */
export const FEET_Y = 592;

const wrap = (inner: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1200" viewBox="0 0 ${VB_W} ${VB_H}">${inner}</svg>`;

// ------------------------------------------------------------------ head
export type Expression = 'happy' | 'neutral' | 'shock' | 'worried' | 'blink' | 'smug' | 'talk';

const EL: [number, number] = [330, 150];
const ER: [number, number] = [410, 146];

const nose = `
  <ellipse cx="394" cy="186" rx="25" ry="16" fill="${NOSE}" stroke="${OUT}" stroke-width="4"/>
  <ellipse cx="386" cy="180" rx="9" ry="4.5" fill="#fff" opacity="0.75"/>`;

const smileLine = `<path d="M322 196 Q338 238 386 226 Q424 238 450 192" fill="none" stroke="${OUT}" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>`;
const philtrum = `<path d="M394 202 L392 222" stroke="${OUT}" stroke-width="5" stroke-linecap="round"/>`;
const tongueOut = `
  <path d="M352 226 Q388 262 426 224 Q390 238 352 226 Z" fill="${MOUTH}" stroke="${OUT}" stroke-width="5" stroke-linejoin="round"/>
  <path d="M372 232 Q368 270 392 274 Q414 272 410 232 Q392 240 372 232 Z" fill="${TONGUE}" stroke="${OUT}" stroke-width="5" stroke-linejoin="round"/>
  <path d="M391 242 L391 262" stroke="#D86A7C" stroke-width="4" stroke-linecap="round"/>`;

const arcEye = ([x, y]: [number, number], up = true) =>
  up
    ? `<path d="M${x - 20} ${y + 6} Q${x} ${y - 18} ${x + 20} ${y + 6}" fill="none" stroke="${OUT}" stroke-width="7" stroke-linecap="round"/>`
    : `<path d="M${x - 18} ${y} Q${x} ${y + 11} ${x + 18} ${y}" fill="none" stroke="${OUT}" stroke-width="7" stroke-linecap="round"/>`;

const ovalEye = ([x, y]: [number, number], dy = 0) =>
  `<ellipse cx="${x}" cy="${y + dy}" rx="11" ry="14" fill="${OUT}"/><circle cx="${x + 4}" cy="${y + dy - 5}" r="4" fill="#fff"/>`;

function face(expr: Expression): string {
  switch (expr) {
    case 'happy':
      return `${arcEye(EL)}${arcEye(ER)}${tongueOut}${smileLine}${philtrum}${nose}`;
    case 'neutral':
      return `${ovalEye(EL)}${ovalEye(ER)}${tongueOut}${smileLine}${philtrum}${nose}`;
    case 'talk':
      return `${ovalEye(EL)}${ovalEye(ER)}
        <path d="M346 224 Q388 282 432 222 Q390 238 346 224 Z" fill="${MOUTH}" stroke="${OUT}" stroke-width="5" stroke-linejoin="round"/>
        <path d="M370 252 Q390 274 410 252 Q390 244 370 252 Z" fill="${TONGUE}"/>
        ${smileLine}${philtrum}${nose}`;
    case 'blink':
      return `${arcEye(EL, false)}${arcEye(ER, false)}${tongueOut}${smileLine}${philtrum}${nose}`;
    case 'shock':
      return `
        <circle cx="${EL[0]}" cy="${EL[1]}" r="23" fill="#fff" stroke="${OUT}" stroke-width="6"/>
        <circle cx="${ER[0]}" cy="${ER[1]}" r="23" fill="#fff" stroke="${OUT}" stroke-width="6"/>
        <circle cx="${EL[0] + 2}" cy="${EL[1] + 3}" r="8" fill="${OUT}"/><circle cx="${ER[0] + 2}" cy="${ER[1] + 3}" r="8" fill="${OUT}"/>
        <path d="M306 112 L350 104" stroke="${OUT}" stroke-width="6" stroke-linecap="round"/>
        <path d="M390 100 L434 106" stroke="${OUT}" stroke-width="6" stroke-linecap="round"/>
        ${philtrum}
        <ellipse cx="392" cy="242" rx="17" ry="22" fill="${MOUTH}" stroke="${OUT}" stroke-width="5"/>
        <ellipse cx="392" cy="254" rx="9" ry="7" fill="${TONGUE}"/>
        ${nose}`;
    case 'worried':
      return `${ovalEye(EL, 4)}${ovalEye(ER, 4)}
        <path d="M308 126 L348 114" stroke="${OUT}" stroke-width="6" stroke-linecap="round"/>
        <path d="M392 112 L432 124" stroke="${OUT}" stroke-width="6" stroke-linecap="round"/>
        ${philtrum}
        <path d="M356 238 Q373 226 390 238 Q407 250 424 238" fill="none" stroke="${OUT}" stroke-width="6" stroke-linecap="round"/>
        <path d="M454 116 Q462 130 454 138 Q446 130 454 116 Z" fill="#9FD4FF" stroke="${OUT}" stroke-width="3"/>
        ${nose}`;
    case 'smug':
      return `
        ${ovalEye(EL, 5)}${ovalEye(ER, 5)}
        <rect x="${EL[0] - 20}" y="${EL[1] - 16}" width="40" height="19" fill="${FUR}"/>
        <rect x="${ER[0] - 20}" y="${ER[1] - 16}" width="40" height="19" fill="${FUR}"/>
        <path d="M${EL[0] - 18} ${EL[1] + 2} L${EL[0] + 18} ${EL[1] + 2}" stroke="${OUT}" stroke-width="6" stroke-linecap="round"/>
        <path d="M${ER[0] - 18} ${ER[1] + 2} L${ER[0] + 18} ${ER[1] + 2}" stroke="${OUT}" stroke-width="6" stroke-linecap="round"/>
        ${philtrum}
        <path d="M340 216 Q392 248 446 204" fill="none" stroke="${OUT}" stroke-width="6.5" stroke-linecap="round"/>
        ${nose}`;
  }
}

/** spiky golden chest fur in the V of the hood */
const RUFF = 'M300 244 L312 292 L326 270 L338 318 L352 290 L366 336 L380 296 L394 330 L406 288 L420 312 L430 276 L446 290 L448 244 Z';

export function headSvg(expr: Expression): string {
  return wrap(`
    <path d="${RUFF}" fill="${FUR}" stroke="${OUT}" stroke-width="6" stroke-linejoin="round"/>
    <path d="M352 290 L358 312 M380 296 L382 318 M406 288 L404 306" stroke="${FUR_SHADE}" stroke-width="4" stroke-linecap="round"/>
    <g transform="translate(0 -24)">
    <!-- smooth head, a little wider at the top -->
    <path d="M262 150 C258 82 310 48 372 48 C434 48 482 82 478 150 C476 206 450 250 412 268 C392 278 352 278 332 268 C294 250 266 206 262 150 Z"
      fill="${FUR}" stroke="${OUT}" stroke-width="7" stroke-linejoin="round"/>
    <!-- two tufts on top -->
    <path d="M346 54 Q354 36 366 50 Q376 32 388 50" fill="${FUR}" stroke="${OUT}" stroke-width="6" stroke-linejoin="round"/>
    <!-- muzzle highlight + cheek fur -->
    <ellipse cx="388" cy="206" rx="80" ry="50" fill="${FUR_LIGHT}"/>
    <path d="M300 222 L286 238 M306 240 L294 256 M462 214 L474 226" stroke="${FUR_SHADE}" stroke-width="4" stroke-linecap="round"/>
    ${face(expr)}
    </g>
  `);
}

const EAR_L =
  'M304 80 C262 86 234 132 236 192 C236 224 244 252 260 264 Q266 280 282 272 Q292 284 304 268 Q320 258 314 234 C308 196 302 152 318 110 Z';
const EAR_R =
  'M440 80 C482 88 506 134 502 192 C500 224 492 250 476 262 Q470 278 454 270 Q444 282 434 266 Q420 254 428 230 C436 192 442 150 428 108 Z';

export function earSvg(side: 'L' | 'R'): string {
  const d = side === 'L' ? EAR_L : EAR_R;
  const inner = side === 'L' ? 'M290 110 Q262 170 268 240' : 'M454 110 Q480 170 474 236';
  const dx = side === 'L' ? -14 : 14;
  return wrap(`<g transform="translate(${dx} -24)">
    <path d="${d}" fill="${FUR}" stroke="${OUT}" stroke-width="7" stroke-linejoin="round"/>
    <path d="${inner}" fill="none" stroke="${FUR_SHADE}" stroke-width="6" stroke-linecap="round"/>
  </g>`);
}

// ------------------------------------------------------------------ body
const TORSO =
  'M180 300 Q176 258 230 252 L330 248 Q420 246 470 270 Q500 290 496 350 L488 448 Q484 478 450 480 L240 482 Q186 482 180 442 Z';

export function bodySvg(): string {
  return wrap(`
    <defs><clipPath id="tc"><path d="${TORSO}"/></clipPath></defs>
    <!-- hoodie body -->
    <path d="${TORSO}" fill="${HOODIE}"/>
    <path d="M150 430 Q300 400 490 440 L490 500 L150 500 Z" fill="${HOODIE_SHADE}" clip-path="url(#tc)"/>
    <path d="M176 300 Q206 380 236 482 L170 482 Z" fill="${HOODIE_SHADE}" clip-path="url(#tc)"/>
    <path d="${TORSO}" fill="none" stroke="${OUT}" stroke-width="7" stroke-linejoin="round"/>
    <!-- hem rib -->
    <path d="M236 458 Q340 472 486 456" fill="none" stroke="${HOODIE_SHADE}" stroke-width="6"/>
    <!-- thick rolled hood collar around the neck -->
    <path d="M258 278 Q258 212 340 208 L420 208 Q498 212 498 274 Q500 322 458 338 L424 306 Q398 338 376 356 Q354 338 330 306 L292 334 Q256 318 258 278 Z"
      fill="${HOODIE}" stroke="${OUT}" stroke-width="7" stroke-linejoin="round"/>
    <path d="M272 296 Q282 320 300 324 M484 296 Q474 320 456 326" fill="none" stroke="${HOODIE_SHADE}" stroke-width="6" stroke-linecap="round"/>
    <!-- drawstrings -->
    <path d="M358 342 L354 404" stroke="${STRING}" stroke-width="6" stroke-linecap="round"/>
    <path d="M398 342 L402 398" stroke="${STRING}" stroke-width="6" stroke-linecap="round"/>
    <rect x="349" y="402" width="10" height="16" rx="3" fill="${STRING}" stroke="${OUT}" stroke-width="2"/>
    <rect x="397" y="396" width="10" height="16" rx="3" fill="${STRING}" stroke="${OUT}" stroke-width="2"/>
    <!-- grad-cap logo -->
    <g transform="translate(424 414)">
      <path d="M-40 0 L0 -18 L40 0 L0 18 Z" fill="${BLUE}" stroke="${OUT}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M-22 10 L-22 32 Q0 46 22 32 L22 10 L0 20 Z" fill="${BLUE}"/>
      <path d="M0 0 L32 8 L32 32" fill="none" stroke="${BLUE}" stroke-width="4" stroke-linecap="round"/>
      <circle cx="32" cy="36" r="5" fill="${BLUE}"/>
    </g>
    <!-- backpack sitting on his back -->
    <path d="M146 300 Q142 248 194 242 L258 242 Q298 246 298 294 L292 392 Q288 420 258 420 L180 420 Q148 420 148 390 Z"
      fill="${PACK}" stroke="${OUT}" stroke-width="7" stroke-linejoin="round"/>
    <path d="M156 296 Q156 258 198 254 L254 254 Q288 258 288 294 L288 318 Q222 332 156 318 Z" fill="${PACK_DARK}" stroke="${OUT}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M200 244 Q222 222 246 244" fill="none" stroke="${OUT}" stroke-width="6" stroke-linecap="round"/>
    <path d="M222 320 L222 350" stroke="${PACK_DARK}" stroke-width="10" stroke-linecap="round"/>
    <rect x="212" y="342" width="20" height="18" rx="3" fill="none" stroke="${OUT}" stroke-width="4"/>
    <path d="M160 384 Q222 396 286 384" fill="none" stroke="${PACK_LIGHT}" stroke-width="5" stroke-linecap="round"/>
    <!-- strap across the chest -->
    <path d="M286 256 Q326 282 330 350 L330 476 L306 476 Q306 372 274 286 Z" fill="${PACK}" stroke="${OUT}" stroke-width="6" stroke-linejoin="round"/>
    <rect x="304" y="404" width="30" height="24" rx="4" fill="${PACK_DARK}" stroke="${OUT}" stroke-width="4"/>
    <rect x="312" y="410" width="14" height="12" rx="2" fill="${PACK_LIGHT}"/>
  `);
}

// ------------------------------------------------------------------ legs + tail
function leg(x: number, top: number, cuff: boolean, color: string, lean = 0): string {
  const paw = `
    <path d="M${x - 40} 594 Q${x - 46} 544 ${x + 2} 540 Q${x + 48} 544 ${x + 42} 594 Z" fill="${color}" stroke="${OUT}" stroke-width="6" stroke-linejoin="round"/>
    <path d="M${x - 12} 594 L${x - 12} 576 M${x + 14} 594 L${x + 14} 576" stroke="${OUT}" stroke-width="4" stroke-linecap="round"/>`;
  const shaft = `<path d="M${x - 30} 552 L${x - 28} ${top + 20} L${x + 30} ${top + 20} L${x + 32} 552 Z" fill="${color}" stroke="${OUT}" stroke-width="6" stroke-linejoin="round"/>`;
  const sleeve = cuff
    ? `<rect x="${x - 38}" y="${top}" width="76" height="52" rx="18" fill="${HOODIE}" stroke="${OUT}" stroke-width="6"/>
       <path d="M${x - 32} ${top + 32} L${x + 32} ${top + 32}" stroke="${HOODIE_SHADE}" stroke-width="4"/>`
    : '';
  return wrap(`<g transform="rotate(${lean} ${x} ${top})">${shaft}${paw}${sleeve}</g>`);
}

export const legSvg = (which: 'frontFar' | 'frontNear' | 'hindFar' | 'hindNear') => {
  switch (which) {
    case 'frontFar':
      return leg(PIVOTS.frontFar[0], 440, true, FUR_FAR);
    case 'frontNear':
      return leg(PIVOTS.frontNear[0], 440, true, FUR);
    case 'hindFar':
      return leg(PIVOTS.hindFar[0], 424, false, FUR_FAR, 10);
    case 'hindNear':
      return leg(PIVOTS.hindNear[0], 424, false, FUR, 14);
  }
};

export function tailSvg(): string {
  return wrap(`
    <path d="M196 384 C150 400 86 384 62 330 C48 298 54 262 76 244 C80 264 90 274 100 276 C96 252 106 232 124 222 C126 250 134 268 148 278 C152 262 162 252 174 248 C168 290 176 330 200 352 Z"
      fill="${FUR}" stroke="${OUT}" stroke-width="7" stroke-linejoin="round"/>
    <path d="M86 300 Q112 348 168 370" fill="none" stroke="${FUR_SHADE}" stroke-width="6" stroke-linecap="round"/>
  `);
}

export const EXPRESSIONS: Expression[] = ['happy', 'neutral', 'shock', 'worried', 'blink', 'smug', 'talk'];
export const LEGS = ['frontFar', 'frontNear', 'hindFar', 'hindNear'] as const;
