import {useMemo} from 'react';
import * as THREE from 'three';
import {rand} from '../anim';

type V3 = [number, number, number];

export const Box: React.FC<{p: V3; s: V3; c: string; r?: V3; e?: string; ei?: number; shadow?: boolean; rough?: number}> = ({
  p, s, c, r = [0, 0, 0], e, ei = 1, shadow = true, rough = 0.85,
}) => (
  <mesh position={p} rotation={r} castShadow={shadow} receiveShadow>
    <boxGeometry args={s} />
    <meshStandardMaterial color={c} roughness={rough} emissive={e ?? '#000'} emissiveIntensity={e ? ei : 0} />
  </mesh>
);

/** stylised autumn tree: trunk + clustered low-poly blobs */
export const Tree: React.FC<{p: V3; seed: number; size?: number}> = ({p, seed, size = 1}) => {
  const blobs = useMemo(() => {
    const cols = ['#F2B33D', '#E98A2C', '#F6CB5A', '#D96F27', '#EFA13A'];
    return Array.from({length: 7}, (_, i) => ({
      pos: [(rand(seed * 13 + i) - 0.5) * 1.3, 1.9 + rand(seed * 7 + i) * 0.9, (rand(seed * 5 + i) - 0.5) * 1.1] as V3,
      r: 0.45 + rand(seed * 3 + i) * 0.35,
      c: cols[Math.floor(rand(seed * 11 + i) * cols.length)],
    }));
  }, [seed]);
  return (
    <group position={p} scale={size}>
      <mesh position={[0, 0.9, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.09, 0.15, 1.8, 7]} />
        <meshStandardMaterial color="#6B4A33" roughness={1} />
      </mesh>
      {blobs.map((b, i) => (
        <mesh key={i} position={b.pos} castShadow receiveShadow>
          <icosahedronGeometry args={[b.r, 1]} />
          <meshStandardMaterial color={b.c} roughness={0.9} flatShading />
        </mesh>
      ))}
    </group>
  );
};

/** scattered grass clumps as one instanced mesh */
export const Grass: React.FC<{count: number; area: [number, number, number, number]; avoid?: (x: number, z: number) => boolean; seed?: number}> = ({
  count, area, avoid, seed = 1,
}) => {
  const mesh = useMemo(() => {
    const geo = new THREE.ConeGeometry(0.06, 0.22, 4);
    geo.translate(0, 0.11, 0);
    const mat = new THREE.MeshStandardMaterial({color: '#4F8A2E', roughness: 1, flatShading: true});
    const m = new THREE.InstancedMesh(geo, mat, count);
    const d = new THREE.Object3D();
    let n = 0;
    for (let i = 0; n < count && i < count * 4; i++) {
      const x = area[0] + rand(seed * 97 + i) * (area[1] - area[0]);
      const z = area[2] + rand(seed * 53 + i * 3) * (area[3] - area[2]);
      if (avoid?.(x, z)) continue;
      d.position.set(x, 0, z);
      d.rotation.set((rand(i * 7) - 0.5) * 0.4, rand(i) * 6, (rand(i * 9) - 0.5) * 0.4);
      const s = 0.7 + rand(i * 31) * 0.9;
      d.scale.set(s, s, s);
      d.updateMatrix();
      m.setMatrixAt(n++, d.matrix);
    }
    m.count = n;
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }, [count, area, avoid, seed]);
  return <primitive object={mesh} />;
};

export const Cloud: React.FC<{p: V3; s?: number}> = ({p, s = 1}) => (
  <group position={p} scale={s}>
    {[[0, 0, 0, 1.2], [1.2, -0.2, 0.2, 0.9], [-1.2, -0.25, 0, 0.85], [0.5, 0.5, -0.2, 0.8], [-0.5, 0.35, 0.2, 0.75]].map(([x, y, z, r], i) => (
      <mesh key={i} position={[x, y, z]}>
        <sphereGeometry args={[r, 16, 12]} />
        <meshStandardMaterial color="#ffffff" emissive="#fff3e0" emissiveIntensity={0.35} roughness={1} />
      </mesh>
    ))}
  </group>
);
