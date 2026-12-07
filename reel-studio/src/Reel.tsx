import {AbsoluteFill, interpolate, Sequence, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';
import {clamp} from './anim';
import {useDogTextures} from './character/Dog3D';
import {DormScene} from './scenes/DormScene';
import {CampusScene} from './scenes/CampusScene';
import {Caption, CommentBar, GradeCard, TopTitle} from './overlays/Overlays';

export const REEL_FRAMES = 300; // 10s @ 30fps

const DORM_END = 112;
const CAMPUS_START = 104; // 8-frame overlap for the whip pan
const CTA = CAMPUS_START + 130;

const Canvas: React.FC<{children: React.ReactNode}> = ({children}) => (
  <ThreeCanvas
    width={1080}
    height={1920}
    shadows
    gl={{antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05}}
    camera={{fov: 40, position: [0, 1.5, 3]}}
  >
    {children}
  </ThreeCanvas>
);

/** captions: [globalStartFrame, text] — *word* = yellow keyword */
const CAPTIONS: [number, string][] = [
  [4, '*3 AM.*'],
  [34, 'ZERO *SLEEP.*'],
  [68, 'ONE EXAM *LEFT.*'],
  [CAMPUS_START + 4, 'GRADES ARE *IN...*'],
  [CAMPUS_START + 20, '*NAILED* IT.'],
  [CAMPUS_START + 62, 'GOOD *BOY.*'],
];

export const TestReel: React.FC = () => {
  const f = useCurrentFrame();
  const tex = useDogTextures();
  if (!tex) return null;

  // whip pan: dorm flies out left with motion blur, campus flies in from the right
  const outT = interpolate(f, [DORM_END - 12, DORM_END], [0, 1], {...clamp, easing: (t) => t * t * t});
  const inT = interpolate(f, [CAMPUS_START, CAMPUS_START + 12], [1, 0], {...clamp, easing: (t) => 1 - Math.pow(1 - t, 3)});
  const flash = interpolate(f, [CAMPUS_START + 2, CAMPUS_START + 6, CAMPUS_START + 12], [0, 0.55, 0], clamp);

  const caption = [...CAPTIONS].reverse().find(([s]) => f >= s);
  const showCaption = caption && f < CTA;

  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Sequence durationInFrames={DORM_END} layout="none">
        <AbsoluteFill style={{transform: `translateX(${-outT * 60}%)`, filter: `blur(${outT * 40}px)`}}>
          <Canvas>
            <DormScene f={f} tex={tex} />
          </Canvas>
        </AbsoluteFill>
      </Sequence>

      <Sequence from={CAMPUS_START} layout="none">
        <AbsoluteFill style={{transform: `translateX(${inT * 60}%)`, filter: `blur(${inT * 40}px)`}}>
          <Canvas>
            <CampusScene f={f - CAMPUS_START} tex={tex} />
          </Canvas>
        </AbsoluteFill>
      </Sequence>

      {/* colour grade: vignette + tint per mood */}
      <AbsoluteFill
        style={{
          background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.45) 100%)',
          pointerEvents: 'none',
        }}
      />
      <AbsoluteFill style={{background: f < CAMPUS_START + 6 ? 'rgba(20,40,110,0.10)' : 'rgba(255,170,80,0.07)', mixBlendMode: 'overlay'}} />
      <AbsoluteFill style={{background: '#fff', opacity: flash}} />

      {/* titles */}
      {f < CAMPUS_START + 4 && <TopTitle lines={['FINALS', 'WEEK']} f={f} start={2} tone="cool" />}
      {f >= CAMPUS_START + 8 && f < CTA && <TopTitle lines={['RESULTS', 'DAY']} f={f} start={CAMPUS_START + 8} />}
      {f >= CTA && <TopTitle lines={['Comment', 'PAWS']} f={f} start={CTA} small={0} />}

      <GradeCard f={f} start={CAMPUS_START + 20} end={CAMPUS_START + 72} />
      {showCaption && <Caption key={caption[0]} text={caption[1]} f={f} start={caption[0]} />}
      {f >= CTA + 6 && <CommentBar f={f} start={CTA + 6} word="PAWS" />}
    </AbsoluteFill>
  );
};
