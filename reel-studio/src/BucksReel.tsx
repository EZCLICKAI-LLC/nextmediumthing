import {AbsoluteFill, interpolate, Sequence, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';
import {clamp, ease, lerp, lerp3} from './anim';
import {Bucks3D, BucksPose, BucksTextures, useBucksTextures} from './character/Bucks3D';
import {CameraRig} from './scenes/CameraRig';
import {Confetti} from './scenes/Confetti';
import {DormSet} from './sets/DormSet';
import {CampusSet} from './sets/CampusSet';
import {BillCard, BrandLockup, Caption, CommentBar, Tickers, TopTitle} from './overlays/Overlays';

/**
 * "Scholarship Season" — Bucks test reel #2 (10s).
 * Dorm at night: the $48K tuition bill lands, Bucks panics -> whip pan ->
 * campus: he finds scholarships (+$5K, +$10K, +$2.5K), celebrates ->
 * extreme close-up "YOUR TURN." -> crane out to the BUCKS lockup + comment CTA.
 */
export const BUCKS_FRAMES = 300;

const DORM_END = 100;
const CAMPUS = 92; // whip overlap
const CLOSEUP = CAMPUS + 118;
const OUTRO = CAMPUS + 150;

const Canvas: React.FC<{children: React.ReactNode}> = ({children}) => (
  <ThreeCanvas width={1080} height={1920} shadows gl={{antialias: true, alpha: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05}} camera={{fov: 40}}>
    {children}
  </ThreeCanvas>
);

const talk = (f: number) => (Math.floor(f / 4) % 2 === 0 ? 'talk' : 'neutral');

// ---------------------------------------------------------------- dorm
const Dorm: React.FC<{f: number; tex: BucksTextures}> = ({f, tex}) => {
  const t = ease(f, 0, 100);
  const hit = f >= 34 && f < 46;
  const shake = hit ? Math.sin(f * 3.1) * 0.03 * (1 - (f - 34) / 12) : 0;
  const cam = lerp3([0.3, 1.85, 3.9], [0.05, 1.78, 3.05], t);
  cam[0] += shake;
  cam[1] += shake * 0.6;
  const look = lerp3([-0.05, 1.42, 0], [-0.1, 1.5, 0], t);

  let expr: BucksPose['expr'] = 'worried';
  if (f >= 34) expr = 'shock';
  if (f >= 64) expr = 'worried';
  if (f >= 22 && f < 25) expr = 'blink';
  const droop = ease(f, 66, 90);
  const pose: BucksPose = {
    expr,
    head: f < 34 ? Math.sin(f * 0.35) * 0.05 : lerp(-0.03, 0.16, droop),
    headDrop: lerp(0, 0.05, droop),
    ears: hit ? Math.sin((f - 34) * 0.9) * 0.25 * (1 - (f - 34) / 12) : lerp(0, 0.12, droop),
    tail: Math.sin(f * 0.08) * 0.04,
    squash: Math.sin(f * 0.15) * 0.012 + (f >= 34 && f < 40 ? 0.05 : 0),
    hop: f >= 34 && f < 44 ? Math.sin(((f - 34) / 10) * Math.PI) * 0.07 : 0,
  };
  const head: [number, number, number] = [-0.12, 1.5, 0];
  return (
    <>
      <CameraRig pos={cam} look={look} fov={40} />
      <DormSet f={f} />
      <Bucks3D tex={tex} position={[-0.26, 0.3, 0]} camera={cam} pose={pose} tint="#c3cdea" />
    </>
  );
};

// ---------------------------------------------------------------- campus
type Shot = {cam: [number, number, number]; look: [number, number, number]; fov: number; pose: BucksPose; blur: number};

const campusShot = (k: number): Shot => {
  let cam: [number, number, number];
  let look: [number, number, number];
  let fov = 42;
  let pose: BucksPose;

  if (k < 60) {
    // push-in, Bucks talks to camera then lifts a paw
    const t = ease(k, 0, 60);
    cam = lerp3([0.7, 1.05, 4.7], [0.4, 1.12, 3.7], t);
    look = [0.06, 1.05, 0];
    pose = {
      expr: k < 22 ? talk(k) : k > 48 && k < 52 ? 'blink' : 'happy',
      frontNear: k < 22 ? 0 : 0.95 + Math.sin(k * 0.5) * 0.22,
      hindNear: Math.sin(k * 0.25) * 0.03,
      head: Math.sin(k * 0.2) * 0.06,
      tail: Math.sin(k * 0.9) * 0.3,
      ears: Math.sin(k * 0.5) * 0.04,
      squash: Math.sin(k * 0.5) * 0.015,
    };
  } else if (k < 118) {
    // celebration: hops + confetti + orbit
    const t = ease(k, 60, 118);
    const a = lerp(0.35, -0.45, t);
    const r = lerp(3.7, 4.0, t);
    cam = [Math.sin(a) * r, lerp(1.12, 1.35, t), Math.cos(a) * r];
    look = [0.06, 1.08, 0];
    const p = ((k - 60) * Math.PI) / 15;
    const hop = Math.abs(Math.sin(p)) * 0.4;
    const vel = Math.cos(p) * Math.sign(Math.sin(p)); // + rising, - falling
    pose = {
      expr: 'happy',
      frontNear: (hop / 0.4) * 0.75,
      frontFar: (hop / 0.4) * 0.6,
      hindNear: -(hop / 0.4) * 0.45,
      hindFar: -(hop / 0.4) * 0.35,
      head: Math.sin(k * 0.35) * 0.08,
      ears: -vel * 0.35,
      tail: Math.sin(k * 1.4) * 0.45,
      hop,
      squash: hop < 0.06 ? -0.08 : 0.05,
    };
  } else if (k < 150) {
    // extreme close-up on the face
    const t = ease(k, 118, 150);
    cam = lerp3([0.3, 1.3, 1.75], [0.24, 1.28, 1.4], t);
    look = [0.19, 1.2, 0];
    fov = 36;
    pose = {expr: k < 130 ? 'smug' : 'happy', head: lerp(-0.05, 0.08, t), ears: Math.sin(k * 0.3) * 0.05, tail: Math.sin(k * 0.8) * 0.3};
  } else {
    // crane up and back for the outro
    const t = ease(k, 150, 208);
    cam = lerp3([0.4, 1.2, 4.0], [0.25, 2.2, 5.6], t);
    look = lerp3([0, 1.2, 0], [0, 1.2, -2], t);
    fov = lerp(42, 46, t);
    pose = {
      expr: k > 176 && k < 180 ? 'blink' : 'happy',
      frontNear: 1.15 + Math.sin(k * 0.45) * 0.3,
      head: Math.sin(k * 0.2) * 0.05,
      ears: Math.sin(k * 0.45) * 0.05,
      tail: Math.sin(k * 0.8) * 0.3,
      squash: Math.sin(k * 0.3) * 0.015,
    };
  }
  const blur = k >= 118 && k < 150 ? 14 : k >= 150 ? lerp(6, 3, ease(k, 150, 208)) : 6;
  return {cam, look, fov, pose, blur};
};

/** back layer: the whole set + Bucks (so his shadow lands), blurred in CSS = depth of field */
const CampusBG: React.FC<{k: number; tex: BucksTextures}> = ({k, tex}) => {
  const {cam, look, fov, pose} = campusShot(k);
  return (
    <>
      <CameraRig pos={cam} look={look} fov={fov} />
      <CampusSet />
      <Confetti k={k - 60} />
      <Bucks3D tex={tex} position={[0, 0, 0]} camera={cam} pose={pose} />
    </>
  );
};

/** front layer: Bucks alone, sharp, same camera, transparent background */
const CampusFG: React.FC<{k: number; tex: BucksTextures}> = ({k, tex}) => {
  const {cam, look, fov, pose} = campusShot(k);
  return (
    <>
      <CameraRig pos={cam} look={look} fov={fov} />
      <Bucks3D tex={tex} position={[0, 0, 0]} camera={cam} pose={pose} />
    </>
  );
};

// ---------------------------------------------------------------- edit
const CAPTIONS: [number, string][] = [
  [4, 'TUITION *DUE.*'],
  [34, '*$48,000.*'],
  [64, 'NO *SAVINGS.*'],
  [CAMPUS + 4, 'SO I FOUND'],
  [CAMPUS + 22, '*SCHOLARSHIPS.*'],
  [CAMPUS + 60, 'ZERO *LOANS.*'],
  [CLOSEUP + 2, 'YOUR *TURN.*'],
];

export const BucksReel: React.FC = () => {
  const f = useCurrentFrame();
  const tex = useBucksTextures();
  if (!tex) return null;

  const outT = interpolate(f, [DORM_END - 12, DORM_END], [0, 1], {...clamp, easing: (t) => t * t * t});
  const inT = interpolate(f, [CAMPUS, CAMPUS + 12], [1, 0], {...clamp, easing: (t) => 1 - Math.pow(1 - t, 3)});
  const flash = interpolate(f, [CAMPUS + 2, CAMPUS + 6, CAMPUS + 12], [0, 0.55, 0], clamp);
  const cutFlash = interpolate(f, [CLOSEUP - 1, CLOSEUP, CLOSEUP + 4], [0, 0.35, 0], clamp) + interpolate(f, [OUTRO - 1, OUTRO, OUTRO + 4], [0, 0.35, 0], clamp);
  const caption = [...CAPTIONS].reverse().find(([s]) => f >= s);

  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Sequence durationInFrames={DORM_END} layout="none">
        <AbsoluteFill style={{transform: `translateX(${-outT * 60}%)`, filter: `blur(${outT * 40}px)`}}>
          <Canvas>
            <Dorm f={f} tex={tex} />
          </Canvas>
        </AbsoluteFill>
      </Sequence>
      <Sequence from={CAMPUS} layout="none">
        <AbsoluteFill style={{transform: `translateX(${inT * 60}%)`, filter: `blur(${inT * 40}px)`}}>
          <AbsoluteFill style={{filter: `blur(${campusShot(f - CAMPUS).blur}px)`, transform: 'scale(1.03)'}}>
            <Canvas>
              <CampusBG k={f - CAMPUS} tex={tex} />
            </Canvas>
          </AbsoluteFill>
          <AbsoluteFill>
            <Canvas>
              <CampusFG k={f - CAMPUS} tex={tex} />
            </Canvas>
          </AbsoluteFill>
        </AbsoluteFill>
      </Sequence>

      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.45) 100%)'}} />
      <AbsoluteFill style={{background: f < CAMPUS + 6 ? 'rgba(20,40,110,0.10)' : 'rgba(255,170,80,0.07)', mixBlendMode: 'overlay'}} />
      <AbsoluteFill style={{background: '#fff', opacity: flash + cutFlash}} />

      {f < CAMPUS + 4 && <TopTitle lines={['COLLEGE', 'IS PRICEY']} f={f} start={2} tone="cool" />}
      {f < DORM_END && <BillCard f={f} start={8} end={DORM_END - 4} />}
      {f >= CAMPUS + 8 && f < CAMPUS + 60 && (
        <Tickers
          f={f}
          top={200}
          items={[
            [CAMPUS + 26, '+$5,000', 'MERIT'],
            [CAMPUS + 36, '+$10,000', 'STEM'],
            [CAMPUS + 46, '+$2,500', 'ESSAY'],
          ]}
        />
      )}
      {f >= CAMPUS + 60 && f < CLOSEUP && <TopTitle lines={['$17,500', 'FREE']} f={f} start={CAMPUS + 60} />}
      {f >= OUTRO && <BrandLockup f={f} start={OUTRO + 2} />}

      {caption && f < OUTRO && <Caption key={caption[0]} text={caption[1]} f={f} start={caption[0]} />}
      {f >= OUTRO + 10 && <CommentBar f={f} start={OUTRO + 10} word="BUCKS" sub="for your free scholarship list" />}
    </AbsoluteFill>
  );
};
