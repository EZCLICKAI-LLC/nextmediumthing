import {useEffect, useState} from 'react';
import {continueRender, delayRender} from 'remotion';
import * as THREE from 'three';
import {armSvg, bodySvg, EXPRESSIONS, Expression, headSvg, PIVOTS, tailSvg, VB_H, VB_W} from './dogSvg';

type TexSet = {
  head: Record<Expression, THREE.Texture>;
  body: THREE.Texture;
  armL: THREE.Texture;
  armR: THREE.Texture;
  tail: THREE.Texture;
};

let cache: Promise<TexSet> | null = null;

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

const loadAll = (): Promise<TexSet> => {
  if (!cache) {
    cache = (async () => {
      const heads = await Promise.all(EXPRESSIONS.map((e) => loadSvg(headSvg(e))));
      const head = Object.fromEntries(EXPRESSIONS.map((e, i) => [e, heads[i]])) as Record<Expression, THREE.Texture>;
      const [body, armL, armR, tail] = await Promise.all([
        loadSvg(bodySvg()),
        loadSvg(armSvg('L')),
        loadSvg(armSvg('R')),
        loadSvg(tailSvg()),
      ]);
      return {head, body, armL, armR, tail};
    })();
  }
  return cache;
};

export type DogTextures = TexSet;

/** call OUTSIDE ThreeCanvas so textures exist before the first GL frame */
export const useDogTextures = () => {
  const [tex, setTex] = useState<TexSet | null>(null);
  const [handle] = useState(() => delayRender('dog textures'));
  useEffect(() => {
    loadAll().then((t) => {
      setTex(t);
      continueRender(handle);
    });
  }, [handle]);
  return tex;
};

// world size of the whole 400x700 sheet
const W = 1.0;
const H = 1.75;
const toLocal = (px: number, py: number): [number, number] => [(px / VB_W - 0.5) * W, (0.5 - py / VB_H) * H];
const FEET_OFFSET = 0.75; // sheet centre sits this far above the ground

const Layer: React.FC<{
  tex: THREE.Texture;
  pivot: readonly [number, number];
  rot?: number;
  z: number;
  order: number;
  tint: string;
  offset?: [number, number];
}> = ({tex, pivot, rot = 0, z, order, tint, offset = [0, 0]}) => {
  const [px, py] = toLocal(pivot[0], pivot[1]);
  return (
    <group position={[px + offset[0], py + offset[1], z]} rotation={[0, 0, rot]}>
      <mesh position={[-px, -py, 0]} castShadow renderOrder={order}>
        <planeGeometry args={[W, H]} />
        <meshBasicMaterial map={tex} transparent alphaTest={0.05} depthWrite={false} color={tint} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
};

export type DogPose = {
  expr: Expression;
  armL: number; // radians, 0 = hanging down, negative = raise outward (left)
  armR: number; // radians, positive = raise outward (right)
  head: number; // tilt radians
  headDrop?: number; // world units the head sinks
  tail: number; // radians
  squash?: number; // body squash/stretch, 0 = none, +0.05 = stretched
  hop?: number; // world units off the ground
};

export const Dog3D: React.FC<{
  position: [number, number, number];
  camera: [number, number, number];
  pose: DogPose;
  scale?: number;
  tint?: string;
  tex: TexSet;
}> = ({position, camera, pose, scale = 1, tint = '#ffffff', tex}) => {
  // billboard: the cutout always faces the camera (yaw only)
  const yaw = Math.atan2(camera[0] - position[0], camera[2] - position[2]);
  const sq = pose.squash ?? 0;
  const drop = pose.headDrop ?? 0;
  return (
    <group position={[position[0], position[1] + (pose.hop ?? 0), position[2]]} rotation={[0, yaw, 0]} scale={scale}>
      <group scale={[1 - sq * 0.6, 1 + sq, 1]}>
        <group position={[0, FEET_OFFSET, 0]}>
          <Layer tex={tex.tail} pivot={PIVOTS.tail} rot={pose.tail} z={-0.01} order={10} tint={tint} />
          <Layer tex={tex.body} pivot={PIVOTS.neck} z={0} order={11} tint={tint} />
          <Layer tex={tex.head[pose.expr]} pivot={PIVOTS.neck} rot={pose.head} z={0.01} order={12} tint={tint} offset={[0, -drop]} />
          <Layer tex={tex.armL} pivot={PIVOTS.shoulderL} rot={pose.armL} z={0.02} order={13} tint={tint} />
          <Layer tex={tex.armR} pivot={PIVOTS.shoulderR} rot={pose.armR} z={0.02} order={13} tint={tint} />
        </group>
      </group>
    </group>
  );
};
