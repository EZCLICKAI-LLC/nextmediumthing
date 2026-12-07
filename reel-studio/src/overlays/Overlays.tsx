import {interpolate} from 'remotion';
import {loadFont as loadLilita} from '@remotion/google-fonts/LilitaOne';
import {loadFont as loadMont} from '@remotion/google-fonts/Montserrat';
import {clamp, pop} from '../anim';

const {fontFamily: LILITA} = loadLilita('normal', {weights: ['400'], subsets: ['latin']});
const {fontFamily: MONT} = loadMont('normal', {weights: ['800', '900'], subsets: ['latin']});

export const YELLOW = '#FFD83A';

/** big chapter title in the top third (stays for the whole section) */
export const TopTitle: React.FC<{lines: string[]; f: number; start: number; tone?: 'yellow' | 'cool'; small?: number}> = ({
  lines, f, start, tone = 'yellow', small,
}) => {
  const s = pop(f, start, 9);
  const fill = tone === 'yellow' ? YELLOW : '#E4ECFF';
  const edge = tone === 'yellow' ? '#2A1A0A' : '#141B33';
  return (
    <div style={{position: 'absolute', top: 190, width: '100%', textAlign: 'center', transform: `scale(${s})`, transformOrigin: '50% 40%'}}>
      {lines.map((l, i) => (
        <div
          key={i}
          style={{
            fontFamily: LILITA,
            fontSize: small !== undefined && i === small ? 96 : 170,
            lineHeight: 0.98,
            color: small !== undefined && i === small ? '#fff' : fill,
            WebkitTextStroke: `16px ${edge}`,
            paintOrder: 'stroke fill',
            textShadow: `0 12px 0 ${edge}`,
            letterSpacing: 2,
          }}
        >
          {l}
        </div>
      ))}
    </div>
  );
};

/** word-chunk caption, lower middle; words wrapped in *stars* are yellow */
export const Caption: React.FC<{text: string; f: number; start: number}> = ({text, f, start}) => {
  const s = interpolate(f, [start, start + 3, start + 6], [0.85, 1.08, 1], clamp);
  const o = interpolate(f, [start, start + 2], [0, 1], clamp);
  return (
    <div style={{position: 'absolute', top: 1180, width: '100%', textAlign: 'center', transform: `scale(${s})`, opacity: o}}>
      <span
        style={{
          fontFamily: MONT,
          fontWeight: 900,
          fontSize: 92,
          color: '#fff',
          WebkitTextStroke: '14px #000',
          paintOrder: 'stroke fill',
          textShadow: '0 8px 18px rgba(0,0,0,0.55)',
        }}
      >
        {text.split(/(\*[^*]+\*)/).map((part, i) =>
          part.startsWith('*') ? (
            <span key={i} style={{color: YELLOW}}>
              {part.slice(1, -1)}
            </span>
          ) : (
            <span key={i}>{part}</span>
          ),
        )}
      </span>
    </div>
  );
};

/** grade card that slaps in beside the character */
export const GradeCard: React.FC<{f: number; start: number; end: number}> = ({f, start, end}) => {
  const s = pop(f, start, 10);
  const out = interpolate(f, [end - 8, end], [0, 1], clamp);
  return (
    <div
      style={{
        position: 'absolute',
        left: 680,
        top: 600,
        width: 330,
        height: 400,
        borderRadius: 36,
        background: '#14213D',
        border: `10px solid ${YELLOW}`,
        boxShadow: '0 30px 60px rgba(0,0,0,0.45)',
        transform: `translateX(${out * 700}px) rotate(${8 + out * 20}deg) scale(${s})`,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: MONT,
        color: '#fff',
      }}
    >
      <div style={{fontWeight: 800, fontSize: 34, letterSpacing: 4, opacity: 0.85}}>FINAL EXAM</div>
      <div style={{fontFamily: LILITA, fontSize: 220, color: YELLOW, lineHeight: 1, WebkitTextStroke: '8px #000', paintOrder: 'stroke fill'}}>A+</div>
      <div style={{fontWeight: 800, fontSize: 30, opacity: 0.85}}>98 / 100</div>
    </div>
  );
};

/** fake comment bar typing the keyword */
export const CommentBar: React.FC<{f: number; start: number; word: string; sub?: string; top?: number}> = ({f, start, word, sub = 'for the finals survival guide', top = 1560}) => {
  const s = pop(f, start, 9);
  const typed = word.slice(0, Math.max(0, Math.floor((f - start - 8) / 4)));
  const caret = Math.floor(f / 8) % 2 === 0 ? '|' : '';
  return (
    <div style={{position: 'absolute', top, width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', transform: `scale(${s})`}}>
      <div
        style={{
          width: 860,
          height: 128,
          borderRadius: 64,
          background: 'rgba(255,255,255,0.96)',
          border: `6px solid ${YELLOW}`,
          display: 'flex',
          alignItems: 'center',
          padding: '0 22px',
          gap: 24,
          boxShadow: '0 20px 50px rgba(0,0,0,0.35)',
        }}
      >
        <div style={{width: 84, height: 84, borderRadius: 42, background: 'radial-gradient(circle at 35% 35%, #F6C768, #D98B2E)', border: '4px solid #1b1410'}} />
        <div style={{flex: 1, fontFamily: MONT, fontWeight: 900, fontSize: 58, color: '#111', letterSpacing: 2}}>
          {typed}
          <span style={{color: '#888'}}>{caret}</span>
        </div>
        <div style={{width: 84, height: 84, borderRadius: 42, background: '#2F7BFF', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
          <div style={{width: 0, height: 0, borderTop: '18px solid transparent', borderBottom: '18px solid transparent', borderLeft: '28px solid #fff', marginLeft: 8}} />
        </div>
      </div>
      <div style={{marginTop: 22, fontFamily: MONT, fontWeight: 800, fontSize: 34, color: '#fff', textShadow: '0 3px 8px rgba(0,0,0,0.7)'}}>
        {sub}
      </div>
    </div>
  );
};

/** slides in from the side like a bill landing on the desk */
export const BillCard: React.FC<{f: number; start: number; end: number}> = ({f, start, end}) => {
  const inT = interpolate(f, [start, start + 9], [1, 0], {...clamp, easing: (t) => 1 - Math.pow(1 - t, 3)});
  const out = interpolate(f, [end - 8, end], [0, 1], clamp);
  const shake = f > start + 30 && f < start + 40 ? Math.sin(f * 2.7) * 10 : 0;
  return (
    <div
      style={{
        position: 'absolute', left: 560, top: 560, width: 420, borderRadius: 28, background: '#fff', border: '8px solid #1b1410',
        padding: '28px 30px', boxShadow: '0 30px 60px rgba(0,0,0,0.5)', fontFamily: MONT, color: '#1b1410',
        transform: `translateX(${inT * 700 + out * 700 + shake}px) rotate(${-6 + inT * 25}deg)`,
      }}
    >
      <div style={{fontWeight: 900, fontSize: 34, letterSpacing: 3, color: '#C62828'}}>TUITION DUE</div>
      <div style={{height: 6, background: '#1b1410', opacity: 0.12, margin: '14px 0'}} />
      <div style={{fontWeight: 800, fontSize: 26, opacity: 0.6}}>Fall semester</div>
      <div style={{fontFamily: LILITA, fontSize: 120, lineHeight: 1.05, color: '#C62828'}}>$48,000</div>
      <div style={{fontWeight: 800, fontSize: 26, opacity: 0.6}}>Due: Aug 1</div>
    </div>
  );
};

/** stacked "+$X LABEL" money tickers that pop in one by one */
export const Tickers: React.FC<{f: number; items: [number, string, string][]; top?: number}> = ({f, items, top = 560}) => (
  <div style={{position: 'absolute', top, width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6}}>
    {items.map(([start, amount, label]) => {
      const s = pop(f, start, 8);
      return (
        <div key={label} style={{display: 'flex', alignItems: 'baseline', gap: 18, transform: `scale(${s})`}}>
          <span style={{fontFamily: LILITA, fontSize: 104, color: YELLOW, WebkitTextStroke: '12px #2A1A0A', paintOrder: 'stroke fill', textShadow: '0 8px 0 #2A1A0A'}}>
            {amount}
          </span>
          <span style={{fontFamily: MONT, fontWeight: 900, fontSize: 40, color: '#fff', WebkitTextStroke: '8px #000', paintOrder: 'stroke fill'}}>{label}</span>
        </div>
      );
    })}
  </div>
);

/** BUCKS wordmark + blue "YOUR SCHOLARSHIP ASSISTANT" pill */
export const BrandLockup: React.FC<{f: number; start: number; top?: number}> = ({f, start, top = 210}) => {
  const s = pop(f, start, 10);
  const pill = pop(f, start + 6, 8);
  return (
    <div style={{position: 'absolute', top, width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
      <div style={{transform: `scale(${s})`, fontFamily: MONT, fontWeight: 900, fontSize: 190, lineHeight: 1, color: '#fff', WebkitTextStroke: '18px #14182b', paintOrder: 'stroke fill', textShadow: '0 12px 0 #14182b', letterSpacing: 4}}>
        BUCKS
      </div>
      <div style={{transform: `scale(${pill})`, marginTop: 14, background: '#2D4FB8', border: '6px solid #fff', borderRadius: 60, padding: '14px 40px', fontFamily: MONT, fontWeight: 900, fontSize: 44, color: '#fff', boxShadow: '0 10px 0 #14182b'}}>
        YOUR SCHOLARSHIP ASSISTANT
      </div>
    </div>
  );
};
