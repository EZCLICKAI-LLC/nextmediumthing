import {useEffect, useState} from 'react';
import {continueRender, delayRender} from 'remotion';
import * as THREE from 'three';
import {bodySvg, earSvg, EXPRESSIONS, Expression, FEET_Y, headSvg, LEGS, legSvg, PIVOTS, tailSvg, VB_H, VB_W} from './bucksSvg';

type Leg = (typeof LEGS)[number];

export type BucksTextures = {
  head: Record<Expression, THREE.Texture>;
  earL: THREE.Texture;
  earR: THREE.Texture;
  body: THREE.Texture;
  legs: Record<Leg, THREE.Texture>;
  tail: THREE.Texture;
};

let cache: Promise<BucksTextures> | null = null;

const loadSvg = (svg: string) =>
  new Promise<THREE.Texture>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const tex = new THREE.Texture(img);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      tex.needsUpdate = true;
      resolve(tex);
    };
    img.onerror = reject;
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  });

const loadAll = () => {
  if (!cache) {
    cache = (async () => {
      const heads = await Promise.all(EXPRESSIONS.map((e) => loadSvg(headSvg(e))));
      const head = Object.fromEntries(EXPRESSIONS.map((e, i) => [e, heads[i]])) as Record<Expression, THREE.Texture>;
      const [earL, earR, body, tail, ...legTex] = await Promise.all([
        loadSvg(earSvg('L')), loadSvg(earSvg('R')), loadSvg(bodySvg()), loadSvg(tailSvg()), ...LEGS.map((l) => loadSvg(legSvg(l))),
      ]);
      const legs = Object.fromEntries(LEGS.map((l, i) => [l, legTex[i]])) as Record<Leg, THREE.Texture>;
      return {head, earL, earR, body, tail, legs};
    })();
  }
  return cache;
};

/** call OUTSIDE ThreeCanvas so textures exist before the first GL frame */
export const useBucksTextures = () => {
  const [tex, setTex] = useState<BucksTextures | null>(null);
  const [handle] = useState(() => delayRender('bucks textures'));
  useEffect(() => {
    loadAll().then((t) => {
      setTex(t);
      continueRender(handle);
    });
  }, [handle]);
  return tex;
};

const W = 1.6;
const H = 1.6;
const toLocal = (px: number, py: number): [number, number] => [(px / VB_W - 0.5) * W, (0.5 - py / VB_H) * H];
const FEET_OFFSET = -toLocal(0, FEET_Y)[1];

/** one cutout part, rotating around its pivot; children ride along (ears on the head) */
const Part: React.FC<{
  tex: THREE.Texture;
  pivot: readonly [number, number];
  parentPivot?: readonly [number, number];
  rot?: number;
  z: number;
  order: number;
  tint: string;
  offset?: [number, number];
  children?: React.ReactNode;
}> = ({tex, pivot, parentPivot = [VB_W / 2, VB_H / 2], rot = 0, z, order, tint, offset = [0, 0], children}) => {
  const [px, py] = toLocal(pivot[0], pivot[1]);
  const [ppx, ppy] = toLocal(parentPivot[0], parentPivot[1]);
  return (
    <group position={[px - ppx + offset[0], py - ppy + offset[1], z]} rotation={[0, 0, rot]}>
      <mesh position={[-px, -py, 0]} castShadow renderOrder={order}>
        <planeGeometry args={[W, H]} />
        <meshBasicMaterial map={tex} transparent alphaTest={0.4} depthWrite color={tint} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      {children}
    </group>
  );
};

export type BucksPose = {
  expr: Expression;
  /** leg swings in radians; 0 = standing, positive = paw forward (toward his nose) */
  frontNear?: number;
  frontFar?: number;
  hindNear?: number;
  hindFar?: number;
  /** 1 = facing screen-right (as drawn), -1 = mirrored to face left */
  facing?: 1 | -1;
  head?: number;
  headDrop?: number;
  ears?: number; // extra flop (radians), ears swing opposite each other
  tail?: number;
  squash?: number;
  hop?: number;
};

export const Bucks3D: React.FC<{
  tex: BucksTextures;
  position: [number, number, number];
  camera: [number, number, number];
  pose: BucksPose;
  scale?: number;
  tint?: string;
}> = ({tex, position, camera, pose, scale = 1, tint = '#ffffff'}) => {
  const yaw = Math.atan2(camera[0] - position[0], camera[2] - position[2]);
  const sq = pose.squash ?? 0;
  const head = pose.head ?? 0;
  const ears = (pose.ears ?? 0) - head * 0.5; // secondary motion: ears lag the head
  return (
    <group position={[position[0], position[1] + (pose.hop ?? 0), position[2]]} rotation={[0, yaw, 0]} scale={[scale * (pose.facing ?? 1), scale, scale]}>
      <group scale={[1 - sq * 0.6, 1 + sq, 1]}>
        <group position={[0, FEET_OFFSET, 0]}>
          <Part tex={tex.tail} pivot={PIVOTS.tail} rot={pose.tail ?? 0} z={-0.02} order={10} tint={tint} />
          <Part tex={tex.legs.hindFar} pivot={PIVOTS.hindFar} rot={pose.hindFar ?? 0} z={-0.016} order={10} tint={tint} />
          <Part tex={tex.legs.frontFar} pivot={PIVOTS.frontFar} rot={pose.frontFar ?? 0} z={-0.014} order={10} tint={tint} />
          <Part tex={tex.legs.hindNear} pivot={PIVOTS.hindNear} rot={pose.hindNear ?? 0} z={-0.01} order={11} tint={tint} />
          <Part tex={tex.legs.frontNear} pivot={PIVOTS.frontNear} rot={pose.frontNear ?? 0} z={-0.008} order={11} tint={tint} />
          <Part tex={tex.body} pivot={PIVOTS.neck} z={0} order={12} tint={tint} />
          <Part tex={tex.head[pose.expr]} pivot={PIVOTS.neck} rot={head} z={0.01} order={13} tint={tint} offset={[0, -(pose.headDrop ?? 0)]}>
            <Part tex={tex.earL} pivot={PIVOTS.earL} parentPivot={PIVOTS.neck} rot={-ears} z={0.01} order={14} tint={tint} />
            <Part tex={tex.earR} pivot={PIVOTS.earR} parentPivot={PIVOTS.neck} rot={ears} z={0.01} order={14} tint={tint} />
          </Part>
        </group>
      </group>
    </group>
  );
};
