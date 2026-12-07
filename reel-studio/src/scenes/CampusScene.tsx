import {useMemo} from 'react';
import {Dog3D, DogPose, DogTextures} from '../character/Dog3D';
import {ease, lerp, lerp3, rand} from '../anim';
import {CameraRig} from './CameraRig';
import {CampusSet} from '../sets/CampusSet';

/** results day: golden-hour campus quad */
export const CampusScene: React.FC<{f: number; tex: DogTextures}> = ({f, tex}) => {
  // ---- camera: low push-in -> orbit during the celebration -> crane up and back for the CTA
  let cam: [number, number, number];
  let look: [number, number, number];
  let fov = 42;
  if (f < 62) {
    const t = ease(f, 0, 62);
    cam = lerp3([0.7, 0.95, 3.7], [0.35, 1.05, 2.7], t);
    look = [0, 1.15, 0];
  } else if (f < 130) {
    const t = ease(f, 62, 130);
    const a = lerp(0.35, -0.45, t);
    const r = lerp(2.75, 3.1, t);
    cam = [Math.sin(a) * r, lerp(1.05, 1.3, t), Math.cos(a) * r];
    look = [0, 1.2, 0];
  } else {
    const t = ease(f, 130, 196);
    const start: [number, number, number] = [Math.sin(-0.45) * 3.1, 1.3, Math.cos(-0.45) * 3.1];
    cam = lerp3(start, [0.25, 2.1, 4.6], t);
    look = lerp3([0, 1.2, 0], [0, 1.25, -2], t);
    fov = lerp(42, 46, t);
  }

  // ---- Biscuit's performance
  let pose: DogPose;
  if (f < 18) {
    pose = {expr: 'shock', armL: -0.25, armR: 0.25, head: 0, tail: 0, squash: 0.03};
  } else if (f < 62) {
    pose = {
      expr: f > 44 && f < 48 ? 'blink' : 'happy',
      armL: -0.3,
      armR: 2.55 + Math.sin(f * 0.55) * 0.25,
      head: Math.sin(f * 0.18) * 0.06,
      tail: Math.sin(f * 0.9) * 0.35,
      squash: Math.sin(f * 0.55) * 0.02,
    };
  } else if (f < 130) {
    const k = f - 62;
    const hop = Math.abs(Math.sin((k * Math.PI) / 15)) * 0.38;
    pose = {
      expr: 'happy',
      armL: -2.55 + Math.sin(f * 0.7) * 0.2,
      armR: 2.55 - Math.sin(f * 0.7) * 0.2,
      head: Math.sin(f * 0.35) * 0.08,
      tail: Math.sin(f * 1.4) * 0.45,
      hop,
      squash: hop < 0.06 ? -0.07 : 0.05,
    };
  } else {
    pose = {
      expr: f > 170 && f < 174 ? 'blink' : f > 180 ? 'smug' : 'happy',
      armL: -0.22,
      armR: 2.25 + Math.sin(f * 0.45) * 0.35,
      head: Math.sin(f * 0.2) * 0.05,
      tail: Math.sin(f * 0.8) * 0.3,
      squash: Math.sin(f * 0.3) * 0.015,
    };
  }

  // ---- confetti during the celebration
  const confetti = useMemo(
    () =>
      Array.from({length: 110}, (_, i) => ({
        x: (rand(i) - 0.5) * 3.4,
        z: (rand(i * 2) - 0.5) * 2.4,
        y0: 2.6 + rand(i * 3) * 1.6,
        v: 0.018 + rand(i * 4) * 0.02,
        spin: rand(i * 5) * 0.3,
        c: ['#FFD83A', '#FF5A5F', '#3FA9F5', '#7BD389', '#ffffff', '#7A1F2B'][Math.floor(rand(i * 6) * 6)],
      })),
    [],
  );
  const showConfetti = f >= 62;

  return (
    <>
      <CameraRig pos={cam} look={look} fov={fov} />
      <CampusSet />
      {showConfetti &&
        confetti.map((c, i) => {
          const k = f - 62;
          const y = c.y0 - k * c.v * 1.6;
          if (y < 0.02) return null;
          return (
            <mesh key={i} position={[c.x + Math.sin(k * 0.1 + i) * 0.15, y, c.z]} rotation={[k * c.spin, k * c.spin * 0.7, i]}>
              <planeGeometry args={[0.05, 0.085]} />
              <meshBasicMaterial color={c.c} side={2} />
            </mesh>
          );
        })}

      <Dog3D position={[0, 0, 0]} camera={cam} tex={tex} pose={pose} tint="#ffffff" />
    </>
  );
};
