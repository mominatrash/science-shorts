/**
 * Lava as it creeps over land: a heap of black broken blocks, red only in the gaps between them, grey and dead where water cooled it.
 * The glow is not in the light plates: every frame works it out anew (film/compose.py, scene.json `lava`), so it can go out while the film runs.
 *   scene.json: "lava": { "glow": 1, "cool": [[x, y, z, radius, from, to], ...] }   water turns that place grey between two seconds
 */
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { boxUV, lin, M, n2, prep, rnd, ss, v2 } from '../engine/kit.js';

/** heatAt: how much a point glows, 0..1, from its attribute `heat` and its place p (of the thing itself): a dark crust, broken into plates,
 * with the melt in its cracks and open in some places. grainAt: what its colour is multiplied by. Shared by the film and the draft */
export const HEAT = `
float hN(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 a=vec4(0.,1.,57.,58.)+dot(i,vec3(1.,57.,113.));vec4 m=fract(sin(a)*43758.5453),n=fract(sin(a+113.)*43758.5453);vec4 q=mix(m,n,f.z);vec2 r=mix(q.xz,q.yw,f.x);return mix(r.x,r.y,f.y);}
vec2 cells(vec3 p){vec3 i=floor(p),f=fract(p);vec2 d=vec2(9.);for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 g=vec3(x,y,z),c=i+g;vec3 r=g-f+.5+.44*sin(6.2831*fract(sin(vec3(dot(c,vec3(127.1,311.7,74.7)),dot(c,vec3(269.5,183.3,246.1)),dot(c,vec3(113.5,271.9,124.6))))*43758.5453));float l=length(r);if(l<d.x)d=vec2(l,d.x);else if(l<d.y)d.y=l;}return d;}
float heatAt(float h,vec3 p){if(h<=0.)return 0.;vec3 w=p+.34*vec3(hN(p*1.9),hN(p*1.9+31.),hN(p*1.9+77.))+.07*vec3(hN(p*8.),hN(p*8.+31.),hN(p*8.+77.));vec2 a=cells(w*1.25),b=cells(w*3.7+9.);float big=smoothstep(.45,.8,hN(p*.7+3.)*.75+hN(p*2.3)*.25),crack=exp(-10.*(a.y-a.x))+.55*exp(-13.*(b.y-b.x))*(.35+big),melt=big*(.3+.4*hN(p*5.));return clamp(h*(.1+.12*hN(p*14.)+crack+melt),0.,1.);}
/* noise without a grain of its own: hN repeats itself in slanting rows, which shows where it draws pores */
float hG(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float s=0.;for(int x=0;x<2;x++)for(int y=0;y<2;y++)for(int z=0;z<2;z++){vec3 o=vec3(x,y,z),w=mix(1.-f,f,o),q=fract((i+o)*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);s+=w.x*w.y*w.z*fract((q.x+q.y)*q.z);}return s;}
/* the grain of broken basalt: pores, pale edges, rust here and there */
vec3 grainAt(vec3 p){float f=length(fwidth(p)),n=hG(p*3.),a=mix(hG(p*17.),.5,smoothstep(.02,.07,f)),b=mix(hG(p*43.),.5,smoothstep(.008,.028,f)),pore=smoothstep(.36,.2,b)*.5+smoothstep(.3,.12,a)*.4;return vec3(1.,.97,.95)*(.62+.45*n+.5*a+.3*b)*(1.-pore)*mix(vec3(1.),vec3(1.5,.92,.7),smoothstep(.62,.85,hG(p*1.3+19.)));}
`;
/** the material of blocks and of what lies between them */
export function crust(rough) {
  const m = M({ vertexColors: true, roughness: 0.93, normalMap: rough, normalScale: v2(1.1) });
  m.userData.heat = HEAT;
  return m;
}

/** a few broken blocks, about 1 m in radius: lumps with flat faces struck off. fine: 1 for far ones, 3 for near ones */
export function blocks(fine = 2, count = 6, seed = 5) {
  const q = rnd(seed);
  return Array.from({ length: count }, (_, k) => {
    let g = new THREE.IcosahedronGeometry(1, fine);
    g.deleteAttribute('uv');
    g = mergeVertices(g, 1e-3);
    const p = g.attributes.position,
      cuts = Array.from({ length: 9 }, () => {
        const v = new THREE.Vector3(q() - 0.5, (q() - 0.5) * 0.9, q() - 0.5).normalize();
        return [v, 0.5 + 0.32 * q()];
      }),
      s = [1 + 0.25 * q(), 0.72 + 0.2 * q(), 0.9 + 0.25 * q()],
      v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const [a, b, c] = [v.x, v.y, v.z];
      v.multiplyScalar(1 + 0.16 * n2(a * 1.6 + k * 9, c * 1.6 + b));
      for (const [n, d] of cuts) {
        const over = v.dot(n) - d;
        if (over > 0) v.addScaledVector(n, -over * 0.93);
      }
      v.multiplyScalar(1 + 0.045 * n2(a * 5 + k, c * 5 + b * 4) + (fine > 2 ? 0.035 * n2(a * 11 + b * 9, c * 11 + k) : 0));
      p.setXYZ(i, v.x * s[0], v.y * s[1], v.z * s[2]);
    }
    const flat = g.toNonIndexed();
    flat.computeVertexNormals(); // every face by itself: rock breaks, it does not melt
    return flat;
  });
}

/** many blocks in one mesh. list: [kind, [x, y, z], [rx, ry, rz], size, tone 0..1, heat below, heat above] */
export function heap(kinds, list) {
  const n = list.reduce((a, [k]) => a + kinds[k % kinds.length].attributes.position.count, 0),
    P = new Float32Array(n * 3),
    N = new Float32Array(n * 3),
    C = new Float32Array(n * 4),
    H = new Float32Array(n),
    o = new THREE.Object3D(),
    v = new THREE.Vector3();
  let i = 0;
  for (const [k, at, turn, size, tone, low = 0, high = 0] of list) {
    const g = kinds[k % kinds.length];
    o.position.set(...at);
    o.rotation.set(...turn);
    o.scale.setScalar(size);
    o.updateMatrix();
    const [p, m] = [g.attributes.position, g.attributes.normal];
    for (let j = 0; j < p.count; j++, i++) {
      v.fromBufferAttribute(p, j).applyMatrix4(o.matrix).toArray(P, i * 3);
      const up = (v.y - at[1]) / size;
      H[i] = Math.max(0, low * ss(-0.1, -0.75, up), high);
      v.fromBufferAttribute(m, j).applyQuaternion(o.quaternion).toArray(N, i * 3);
      // ash lies on top, reddish iron in some places
      const ash = ss(0.35, 0.9, v.y) * (0.35 + 0.4 * tone),
        c = 0.5 + 0.9 * tone,
        red = tone > 0.8 ? 1.5 : 1;
      C.set([0.03 * c * red + 0.07 * ash, 0.026 * c + 0.066 * ash, 0.028 * c + 0.066 * ash, 1], i * 4);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  g.setAttribute('color', new THREE.BufferAttribute(C, 4));
  g.setAttribute('heat', new THREE.BufferAttribute(H, 1));
  return prep(boxUV(g));
}

/**
 * The flow itself. o.top(x, z): its height, below o.off where there is none; o.inside(x, z): metres behind its front;
 * o.near: [x, z, radius] where the camera comes close (small blocks there); o.box: [x0, x1, z0, z1]; o.rubble: [x, z, radius] where its front is seen from some way off; o.free(x, z): true where nothing may lie;
 * o.even(x, z): 1 where somebody stands or drives. Between its blocks the melt lies about 0.3 m lower than o.top: there it is exactly at o.top
 */
export function flow(add, mat, o) {
  const q = rnd(o.seed ?? 9),
    [x0, x1, z0, z1] = o.box,
    [cx, cz, cr] = o.near,
    close = (x, z) => Math.hypot(x - cx, z - cz) < cr,
    hot = (x, z) => {
      const d = o.inside(x, z);
      return Math.min(1, (0.5 + 0.5 * ss(26, 4, d)) * (0.75 + 0.5 * n2(x * 0.16, z * 0.16)) + 0.25 * ss(0.15, 0.6, n2(x * 0.09 + 4, z * 0.09)));
    };
  // what lies under the blocks: the melt that shows between them
  const bed = (xa, xb, za, zb, cell, skip) => {
    const nx = Math.round((xb - xa) / cell),
      nz = Math.round((zb - za) / cell),
      P = [],
      H = [],
      I = [],
      id = new Map();
    const at = (i, j) => {
      const k = j * (nx + 1) + i;
      if (!id.has(k)) {
        let [x, z] = [xa + ((xb - xa) * i) / nx, za + ((zb - za) * j) / nz];
        // corners before the front are drawn back to it: without this the edge is a row of teeth
        for (let n = 0; n < 3 && o.inside(x, z) < 0; n++) {
          const d = o.inside(x, z),
            [gx, gz] = [(o.inside(x + 0.2, z) - d) / 0.2, (o.inside(x, z + 0.2) - d) / 0.2],
            l = Math.max(0.3, gx * gx + gz * gz);
          x -= (d * gx) / l;
          z -= (d * gz) / l;
        }
        id.set(k, P.length / 3);
        P.push(x, o.top(x, z) - (0.28 * (o.lump ?? 1) - 0.12 * n2(x * 2.2, z * 2.2)) * (1 - (o.even?.(x, z) ?? 0)), z);
        H.push(hot(x, z));
      }
      return id.get(k);
    };
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        const [x, z] = [xa + ((i + 0.5) * (xb - xa)) / nx, za + ((j + 0.5) * (zb - za)) / nz];
        if (o.inside(x, z) < -cell || skip?.(x, z)) continue;
        I.push(at(i, j), at(i, j + 1), at(i + 1, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1));
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setIndex(I);
    g.computeVertexNormals();
    g.setAttribute('uv', new THREE.Float32BufferAttribute(P.filter((_, i) => i % 3 !== 1), 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(H.flatMap(() => [0.02, 0.014, 0.013, 1]), 4));
    g.setAttribute('heat', new THREE.Float32BufferAttribute(H, 1));
    if (P.length) add(prep(g), mat);
  };
  bed(Math.max(x0, cx - cr), Math.min(x1, cx + cr), Math.max(z0, cz - cr), Math.min(z1, cz + cr), 0.45);
  bed(x0, x1, z0, z1, 1.8, (x, z) => Math.abs(x - cx) < cr - 1 && Math.abs(z - cz) < cr - 1);
  // the blocks: large ones first, smaller ones where one comes near
  const layer = (kinds, cell, size, where) => {
    const list = [];
    for (let z = z0; z < z1; z += cell)
      for (let x = x0; x < x1; x += cell) {
        const [X, Z] = [x + cell * q(), z + cell * q()],
          d = o.inside(X, Z),
          k = q();
        if (d < 0.1 || !where(X, Z, d, k) || o.free?.(X, Z)) continue;
        const r = size * (0.6 + 0.75 * k * k) * (d < 1.5 ? 0.75 : 1);
        list.push([Math.floor(q() * 97), [X, o.top(X, Z) + 0.12 * r, Z], [q() * 6.3, q() * 6.3, q() * 6.3], r, q(), 0.55 * hot(X, Z)]);
      }
    for (let i = 0; i < list.length; i += 700) add(heap(kinds, list.slice(i, i + 700)), mat);
  };
  const [fine, rough] = [blocks(o.fine ?? 2, 7, 5), blocks(1, 7, 8)];
  layer(fine, 0.95, 0.56, (x, z) => close(x, z));
  // on a steep face they lie as close as elsewhere, though it is narrow seen from above
  const steep = (x, z) => Math.hypot(o.top(x + 0.4, z) - o.top(x - 0.4, z), o.top(x, z + 0.4) - o.top(x, z - 0.4)) / 0.8;
  layer(fine, 0.6, 0.5, (x, z, d, k) => close(x, z) && d < 9 && steep(x, z) > 1.3 && q() < 0.75);
  layer(blocks(3, 7, 15), 2.6, 1.15, (x, z, d, k) => close(x, z) && k > 0.35);
  layer(fine, 0.42, 0.24, (x, z, d) => close(x, z) && d < 2.4 && q() < 0.8); // rubble along its foot: the melt never shows a smooth lip
  layer(rough, 1.9, 1.2, (x, z) => !close(x, z) && Math.hypot(x - cx, z - cz) < cr + 45);
  if (o.rubble) {
    const by = (x, z, d) => !close(x, z) && d < 16 && Math.hypot(x - o.rubble[0], z - o.rubble[1]) < o.rubble[2];
    layer(rough, 0.95, 0.62, by);
    layer(blocks(1, 7, 19), 0.6, 0.34, (x, z, d) => by(x, z, d) && d < 9 && q() < 0.8);
  }
  layer(rough, 3.6, 2.3, (x, z) => Math.hypot(x - cx, z - cz) >= cr + 45);
}
