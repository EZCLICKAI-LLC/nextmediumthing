import {Dog3D, DogPose, DogTextures} from '../character/Dog3D';
import {ease, lerp, lerp3} from '../anim';
import {CameraRig} from './CameraRig';
import {DormSet} from '../sets/DormSet';

/** 3 AM in the dorm: cool blue night, rain on the window, one warm desk lamp */
export const DormScene: React.FC<{f: number; tex: DogTextures}> = ({f, tex}) => {
  // ---- camera: slow push-in, small shake on the startle
  const t = ease(f, 0, 110);
  const shake = f > 80 && f < 92 ? Math.sin(f * 3.1) * 0.025 * (1 - (f - 80) / 12) : 0;
  const cam = lerp3([0.3, 1.9, 3.5], [0.04, 1.8, 2.7], t);
  cam[0] += shake;
  cam[1] += shake * 0.6;
  const look = lerp3([-0.05, 1.42, 0], [-0.08, 1.5, 0], t);

  // ---- Biscuit's performance
  const typing = Math.sin(f * 1.7) * 0.07;
  const droop = ease(f, 48, 76);
  const startle = ease(f, 80, 84);
  let expr: DogPose['expr'] = 'tired';
  if (f >= 20 && f < 24) expr = 'blink';
  if (f >= 56) expr = 'sleep';
  if (f >= 80) expr = 'shock';
  const pose: DogPose = {
    expr,
    armL: lerp(lerp(0.28 + typing, 0.12, droop), -0.6, startle),
    armR: lerp(lerp(-0.28 - typing, -0.12, droop), 0.6, startle),
    head: lerp(lerp(Math.sin(f * 0.12) * 0.03, 0.22, droop), -0.04, startle),
    headDrop: lerp(lerp(0, 0.07, droop), 0, startle),
    tail: Math.sin(f * 0.1) * 0.05,
    squash: Math.sin(f * 0.15) * 0.012 + (f >= 80 && f < 86 ? 0.05 : 0),
    hop: f >= 80 && f < 90 ? Math.sin(((f - 80) / 10) * Math.PI) * 0.06 : 0,
  };

  return (
    <>
      <CameraRig pos={cam} look={look} fov={40} />
      <DormSet f={f} />
      {/* Biscuit, sitting behind the desk (cool night tint) */}
      <Dog3D position={[-0.12, 0.35, 0]} camera={cam as [number, number, number]} tex={tex} pose={pose} tint="#b9c6ea" />
    </>
  );
};
