/**
 * The renderer, driven from film/trace.mjs through functions on `window`:
 *   init(conf)   builds the scene and, unless conf.noPT, prepares the path tracer
 *   tile()       one step of path tracing; dump(name) saves the light, aux(name) colour and direction for the denoiser
 *   cam(i)       puts the path tracer at camera i
 *   fast(ids)    the quick raster pass of the frames `ids`: colour, direction, distance
 *   sunmap()     where the sun reaches
 *   depths(L)    what each lamp sees round itself, so that walls and things throw shadows in its light
 * Material names with a meaning: 'paint' (lacquer: its mirror is added per frame), 'water' (a puddle: likewise),
 * 'glass' (left out of the raster pass), 'card' (a drawn person); an object named 'off' only throws shade.
 * Things that change while the film runs: mesh.userData.show = [from, to] (seconds) lets it be seen only then;
 * .grow = [from, to] lets it grow from nothing, .gone = [from, to] shrink again;
 * a THREE.Group with userData.ride = 'name' travels (parts/lights.js, ride);
 * material.userData.rust = { map, when: [[seconds, 0..1], ...], size } lets it rust. The light does not change with them.
 */
import * as THREE from 'three';
import { WebGLPathTracer } from 'three-gpu-pathtracer';
import { build } from '@scene/scene.js';
import { ride } from '../parts/lights.js';

/** the light plates: what travels stands where its light is made (film/trace.mjs, home); says whether anything has moved */
let LAID = '';
const lay = (i, s = window.S) => {
  const now = window.O.lies?.[i],
    key = now ? JSON.stringify(now) : LAID;
  if (key === LAID) return false;
  LAID = key;
  ride(s, now);
  return true;
};
window.init = async (o) => {
  window.O = o;
  const r = (window.R = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true }));
  r.setSize(16, 16);
  const { s, c } = await build(o);
  lay(o.first ?? 0, s);
  window.S = s;
  window.C = c;
  const p = (window.P = new WebGLPathTracer(r));
  p.synchronizeRenderSize = false;
  p.renderToCanvas = false;
  p._pathTracer.setSize(o.w, o.h);
  p.tiles.set(o.tx, o.ty);
  if (o.strata) {
    const st = p._pathTracer.material.stratifiedTexture,
      i0 = st.init.bind(st);
    st.init = (c, d, q) => i0(c, d, o.strata);
  }
  p.bounces = o.b ?? 7;
  p.transmissiveBounces = 6;
  p.filterGlossyFactor = o.fg ?? 0.35;
  p.renderDelay = 0;
  p.minSamples = 0;
  p.fadeDuration = 0;
  p.dynamicLowRes = false;
  p.rasterizeScene = false;
  p.textureSize.set(o.ts || 2048, o.ts || 2048);
  let tri = 0;
  s.traverse((m) => {
    if (m.isMesh) tri += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;
  });
  const t = performance.now();
  if (o.bare) {
    const W = [];
    s.traverse((x) => {
      if (x.isMesh && x.material.name == 'water') W.push(x);
      if (x.isMesh && x.material.name == 'paint') x.material.clearcoat = 0;
    });
    W.forEach((x) => x.parent.remove(x));
  }
  if (!o.noPT) p.setScene(s, c);
  return [tri, performance.now() - t];
};
window.tile = () => {
  const t = performance.now();
  P.renderSample();
  const g = R.getContext();
  const T = P.target;
  const b = new Float32Array(4);
  R.readRenderTargetPixels(T, 0, 0, 1, 1, b);
  return [P.samples, performance.now() - t];
};
/** in pieces: a browser that is remote-controlled cannot send much at once */
const post = async (name, data) => {
  const all = typeof data == 'string' ? new TextEncoder().encode(data) : new Uint8Array(data.buffer, data.byteOffset, data.byteLength),
    size = 1 << 24;
  for (let i = 0; i == 0 || i < all.length; i += size)
    await fetch(`/save?${name}&${i}&${i + size >= all.length ? 'end' : ''}`, { method: 'POST', body: all.subarray(i, i + size) });
};
/** what the scene looks like at the time t: who is to be seen, how far the rust has come */
const changes = (t, L) => {
  for (const [x, a, m, k] of L) {
    const w = x.userData.show;
    if (w && !k) x.visible = t >= w[0] && t < w[1];
    const g = x.userData.grow;
    if (g && !k) {
      const out = x.userData.gone,
        q = Math.min(1, Math.max(0, (t - g[0]) / (g[1] - g[0]))) * (out ? 1 - Math.min(1, Math.max(0, (t - out[0]) / (out[1] - out[0]))) : 1);
      x.visible = q > 0.01;
      x.scale.setScalar(Math.max(q, 0.01));
      x.updateMatrixWorld();
    }
    if (a.userData.rust) m.uniforms.rk.value = level(a.userData.rust.when, t);
  }
};
window.level = (when, t) => {
  if (t <= when[0][0]) return when[0][1];
  for (let i = 1; i < when.length; i++)
    if (t < when[i][0]) return when[i - 1][1] + ((when[i][1] - when[i - 1][1]) * (t - when[i - 1][0])) / (when[i][0] - when[i - 1][0]);
  return when[when.length - 1][1];
};
const LOW = { value: -1e9 };
const aim = (c) => {
  C.fov = c.fov;
  C.position.set(...c.eye);
  C.lookAt(...c.look);
  C.rotateZ((c.roll * Math.PI) / 180);
  C.updateProjectionMatrix();
  C.updateMatrixWorld();
};
/** is a puddle in the picture? */
const shows = (c) => {
  if (O.sea) return true;
  aim(c);
  const v = new THREE.Vector3();
  return (O.pud ?? []).some(([x, z, rx, rz]) =>
    [-1.4, -0.7, 0, 0.7, 1.4].some((a) =>
      [-1.4, -0.7, 0, 0.7, 1.4].some((b) => {
        v.set(x + a * rx, O.level, z + b * rz).applyMatrix4(C.matrixWorldInverse);
        if (v.z > -0.1) return false;
        v.applyMatrix4(C.projectionMatrix);
        return Math.abs(v.x) < 1.02 && Math.abs(v.y) < 1.02;
      }),
    ),
  );
};
/** per frame, one raster pass: colour (square root, 8 bit), direction, and where the point lies */
window.fast = async (ids) => {
  const w = O.w,
    h = O.h;
  if (!window.F) {
    const T = new THREE.WebGLRenderTarget(w, h, { count: 2, type: THREE.HalfFloatType, samples: 4 });
    T.textures[0].type = THREE.UnsignedByteType;
    const mm = new Map(),
      sh = (a, x) => {
        const nm = a.normalMap && a.name != 'paint' && x.geometry.attributes.tangent,
          k = a.uuid + (nm ? 1 : 0);
        if (!mm.has(k))
          mm.set(
            k,
            new THREE.ShaderMaterial({
              glslVersion: THREE.GLSL3,
              side: 2,
              vertexColors: !!a.vertexColors,
              defines: { ...(nm ? { NM: 1 } : {}), ...(a.map ? { MP: 1 } : {}), ...(a.userData.rust ? { RU: 1 } : {}), ...(a.userData.fresh ? { FR: 1 } : {}), ...(a.userData.heat ? { HT: 1 } : {}) },
              uniforms: {
                mp: { value: a.map },
                ru: { value: a.userData.rust?.map ?? null },
                rk: { value: 0 },
                low: LOW, // nothing below this height: the water's own picture
                rs: { value: 1 / (a.userData.rust?.size ?? 1) },
                mu: { value: a.map ? a.map.matrix : new THREE.Matrix3() },
                cl: { value: a.color },
                t: { value: a.normalMap },
                k: { value: a.normalScale ? a.normalScale.x : 0 },
                ca: { value: a.alphaTest ? 1 : 0 },
                pt: { value: a.name == 'paint' ? 1 : 0 },
                u: { value: a.normalMap ? a.normalMap.matrix : new THREE.Matrix3() },
              },
              vertexShader:
                'out vec3 n,wp,vc;out vec2 q,q0,qm;out vec3 T,B;uniform mat3 mu;\n#ifdef NM\nin vec4 tangent;uniform mat3 u;\n#endif\n#ifdef HT\nin float heat;out float hv;out vec3 hp;\n#endif\nvoid main(){\n#ifdef HT\nhv=heat;hp=position;\n#endif\nmat3 m=mat3(modelMatrix);n=m*normal;q0=uv;qm=(mu*vec3(uv,1.)).xy;vc=vec3(1.);\n#ifdef USE_COLOR_ALPHA\nvc=color.rgb;\n#elif defined(USE_COLOR)\nvc=color;\n#endif\nwp=(modelMatrix*vec4(position,1.)).xyz;\n#ifdef NM\nT=m*tangent.xyz;B=cross(n,T)*tangent.w;q=(u*vec3(uv,1.)).xy;\n#endif\ngl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
              fragmentShader:
                'layout(location=0)out vec4 o0;layout(location=1)out vec4 o1;uniform sampler2D mp;uniform vec3 cl;uniform float ca,k,pt,low;\n#ifdef RU\nuniform sampler2D ru;uniform float rk,rs;\n#endif\n#ifdef HT\nin float hv;in vec3 hp;' +
                (a.userData.heat ?? '') +
                '\n#endif\nin vec3 n,wp,vc;in vec2 q,q0,qm;in vec3 T,B;uniform sampler2D t;void main(){if(wp.y<low)discard;vec3 c=cl*vc;\n#ifdef MP\nvec4 z=texture(mp,qm);if(ca>.5&&z.a<.5)discard;c*=z.rgb;\n#endif\nvec3 N=normalize(n);\n#ifdef RU\nvec3 g=abs(N);vec2 rq=g.x>g.y&&g.x>g.z?wp.zy:g.y>g.z?wp.xz:wp.xy;vec4 rz=texture(ru,rq*rs);float rm=smoothstep(rz.a-.09,rz.a+.03,rk*1.18-.04);c=mix(c,rz.rgb*rz.rgb*.9,rm);\n#endif\n#ifdef NM\nvec3 e=texture(t,q).xyz*2.-1.;e.xy*=k;N=normalize(T*e.x+B*e.y+N*e.z);\n#endif\nif(dot(N,cameraPosition-wp)<0.&&pt>.5)N=-N;\n#ifdef FR\nc*=1.3*(.3+.5*max(dot(N,vec3(.47,.83,.3)),0.)+.35*max(dot(N,vec3(-.55,.73,.4)),0.));\n#endif\nfloat la=pt>.5?1.:.5;\n#ifdef RU\nif(pt>.5)la=1.-.5*rm;\n#endif\n#ifdef HT\nla=.53+.47*heatAt(hv,hp);c*=grainAt(hp);\n#endif\no0=vec4(sqrt(clamp(c,0.,1.)),la);o1=vec4(N,distance(wp,cameraPosition));}',
            }),
          );
        return mm.get(k);
      };
    const L = [];
    S.traverse((x) => {
      if (x.isLight || (x.isMesh && (x.material.name == 'glass' || x.material.name == 'water'))) x.visible = false;
      else if (x.isMesh) L.push([x, x.material, sh(x.material, x)]);
    });
    const X = [];
    for (const e of L) {
      const [x, , m] = e,
        g = x.geometry,
        I = g.index;
      e[3] = 0;
      if (!I || I.count < 240000) continue;
      const n = Math.ceil(I.count / 90000),
        per = Math.ceil(I.count / 3 / n) * 3,
        p = g.attributes.position;
      e[3] = [];
      for (let k = 0; k < I.count; k += per) {
        const h = new THREE.BufferGeometry();
        for (const a in g.attributes) h.setAttribute(a, g.attributes[a]);
        const A = I.array.subarray(k, Math.min(I.count, k + per));
        h.setIndex(new THREE.BufferAttribute(A, 1));
        const b = new THREE.Box3(),
          v = new THREE.Vector3();
        for (let j = 0; j < A.length; j += 3) b.expandByPoint(v.fromBufferAttribute(p, A[j]));
        b.expandByScalar(0.25);
        h.boundingSphere = b.getBoundingSphere(new THREE.Sphere());
        const M = new THREE.Mesh(h, m);
        M.matrixAutoUpdate = false;
        M.matrix.copy(x.matrixWorld);
        M.name = 'piece';
        e[3].push(M);
      }
    }
    if (O.rides) {
      // how large each travelling thing is, seen from itself: the compositor finds its points by that
      const box = {};
      ride(S, O.rides[0]);
      S.traverse((x) => {
        if (!O.rides[0][x.userData.ride]) return;
        const b = new THREE.Box3(),
          back = x.matrixWorld.clone().invert();
        x.traverse((m) => {
          if (!m.isMesh) return;
          m.geometry.computeBoundingBox();
          b.union(m.geometry.boundingBox.clone().applyMatrix4(back.clone().multiply(m.matrixWorld)));
        });
        box[x.userData.ride] = [b.min.toArray(), b.max.toArray()];
      });
      await post('rides.json', JSON.stringify(box));
    }
    window.F = { T, L, a: new Uint8Array(w * h * 4), b: new Uint16Array(w * h * 4) };
  }
  const { T, L, a, b } = F,
    bg = S.background,
    vis = [];
  S.background = null;
  for (const [x, , m, k] of L) {
    x.material = m;
    if (k) {
      x.visible = false;
      for (const q of k) S.add(q);
    }
  }
  R.toneMapping = THREE.NoToneMapping;
  R.outputColorSpace = THREE.LinearSRGBColorSpace;
  R.setClearColor(0, 0);
  const jobs = [];
  for (const i of ids) {
    const c = O.cams[i],
      up = (p) => [p[0], 2 * O.level - p[1], p[2]];
    // still water shows what a camera sees that stands as far below its level as the real one stands above it
    if (O.level !== undefined && shows(c)) jobs.push([i, i + 'm', { ...c, eye: up(c.eye), look: up(c.look), roll: -c.roll }, O.level + 0.004]);
    jobs.push([i, String(i), c, -1e9]);
  }
  for (const [i, name, c, low] of jobs) {
    LOW.value = low;
    aim(c);
    changes(i / (O.fps ?? 30), L);
    if (O.rides) ride(S, O.rides[i]);
    if (O.lamps && low < -1e8) await depths(O.lamps[i] ?? [], L);
    R.setRenderTarget(T);
    R.clear();
    R.render(S, C);
    R.readRenderTargetPixels(T, 0, 0, w, h, a, undefined, 0);
    {
      const g = R.getContext();
      R.state.bindFramebuffer(g.FRAMEBUFFER, R.properties.get(T).__webglFramebuffer);
      g.readBuffer(g.COLOR_ATTACHMENT1);
      g.readPixels(0, 0, w, h, g.RGBA, g.HALF_FLOAT, b);
      g.readBuffer(g.COLOR_ATTACHMENT0);
    }
    await Promise.all([
      post(name + '.a8', a),
      post(name + '.n16', b),
      post(name + '.json', JSON.stringify({ p: C.projectionMatrixInverse.elements, m: C.matrixWorld.elements })),
    ]);
  }
  for (const [x, m, , k] of L) {
    x.material = m;
    if (k) {
      x.visible = true;
      for (const q of k) S.remove(q);
    }
  }
  if (O.rides) ride(S, O.rides[0]);
  S.background = bg;
  R.setRenderTarget(null);
};
/** six square pictures of distances round every lamp [file name, [x, y, z]]; right, up and forward of each as in film/light.py */
const SIDES = [
  [[1, 0, 0], [0, 1, 0]],
  [[-1, 0, 0], [0, 1, 0]],
  [[0, 1, 0], [0, 0, 1]],
  [[0, -1, 0], [0, 0, 1]],
  [[0, 0, 1], [0, 1, 0]],
  [[0, 0, -1], [0, 1, 0]],
];
const depths = async (lamps, L, N = 512) => {
  if (!lamps.length) return;
  const K = (window.K ??= {
    T: new THREE.WebGLRenderTarget(N, N, { type: THREE.HalfFloatType }),
    c: new THREE.PerspectiveCamera(90, 1, 0.03, 200),
    m: new THREE.ShaderMaterial({
      side: 2,
      uniforms: { o: { value: new THREE.Vector3() } },
      vertexShader: 'varying vec3 p;void main(){vec4 q=modelMatrix*vec4(position,1.);p=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
      fragmentShader: 'uniform vec3 o;varying vec3 p;void main(){gl_FragColor=vec4(distance(p,o),0.,0.,1.);}',
    }),
    b: new Uint16Array(N * N * 4),
  });
  const bg = S.background,
    was = S.overrideMaterial;
  S.background = null;
  S.overrideMaterial = K.m;
  R.setClearColor(0, 0);
  R.setRenderTarget(K.T);
  for (const [name, at] of lamps) {
    const o = new Uint16Array(N * N * 6);
    K.m.uniforms.o.value.set(...at);
    for (const [e, [f, up]] of SIDES.entries()) {
      K.c.up.set(...up);
      K.c.position.set(...at);
      K.c.lookAt(at[0] + f[0], at[1] + f[1], at[2] + f[2]);
      K.c.updateMatrixWorld();
      R.clear();
      R.render(S, K.c);
      R.readRenderTargetPixels(K.T, 0, 0, N, N, K.b);
      for (let i = 0; i < N * N; i++) o[e * N * N + i] = K.b[i * 4];
    }
    await post(name, o);
  }
  S.overrideMaterial = was;
  S.background = bg;
};
/** the same for lamps that never move, once for the whole film */
window.depths = async (lamps) => {
  await fast([]);
  await depths(lamps);
};
/** a plate made after the things that travel have left (scene.json: light.away) sees the place without them */
let GONE = null;
const without = (gone) => {
  if (gone === !!GONE) return;
  if (gone) {
    GONE = [];
    S.traverse((x) => x.userData.ride && GONE.push([x, x.parent]));
    GONE.forEach(([x, p]) => p.remove(x));
  } else {
    GONE.forEach(([x, p]) => p.add(x));
    GONE = null;
  }
  P.setScene(S, C);
};
window.cam = (i) => {
  const c = O.cams[i];
  if (O.lies && LAID !== JSON.stringify(O.lies[i] ?? LAID)) {
    without(false);
    if (lay(i)) P.setScene(S, C);
  }
  without(!!c.gone);
  C.fov = c.fov;
  if (c.aspect) C.aspect = c.aspect;
  C.position.set(...c.eye);
  C.lookAt(...c.look);
  C.rotateZ((c.roll * Math.PI) / 180);
  C.updateProjectionMatrix();
  C.updateMatrixWorld();
  P.updateCamera();
  P.reset();
  return JSON.stringify({ p: C.projectionMatrixInverse.elements, m: C.matrixWorld.elements });
};
/** who sees the sun: distance along the sun's direction, from above the street */
window.sunmap = async (n, s, N = 4096, H = 9, c = [0, 0, 23]) => {
  const cam = new THREE.OrthographicCamera(-H, H, H, -H, 1, 90),
    D = new THREE.Vector3(...s);
  cam.position.set(...c).addScaledVector(D, 45);
  cam.lookAt(...c);
  cam.updateMatrixWorld();
  const T = new THREE.WebGLRenderTarget(N, N, { type: THREE.FloatType }),
    hid = [],
    old = new Map(),
    bg = S.background;
  S.background = null;
  S.traverse((x) => {
    if (x.isMesh) {
      if (/^(glass|water|card|glow)$/.test(x.material.name) || (x.name == 'off' && !O.bars) || x.material.opacity < 1) {
        hid.push(x);
        x.visible = false;
      } else {
        old.set(x, x.material);
        x.material = new THREE.ShaderMaterial({
          side: 2,
          uniforms: { am: { value: x.material.alphaTest ? x.material.map : null }, ca: { value: x.material.alphaTest ? 1 : 0 } },
          vertexShader:
            'varying float d;varying vec2 q;void main(){q=uv;vec4 p=modelViewMatrix*vec4(position,1.);d=-p.z;gl_Position=projectionMatrix*p;}',
          fragmentShader:
            'varying float d;varying vec2 q;uniform sampler2D am;uniform float ca;void main(){if(ca>.5&&texture2D(am,q).a<.5)discard;gl_FragColor=vec4(d,0.,0.,1.);}',
        });
      }
    }
  });
  R.setRenderTarget(T);
  R.setClearColor(0, 0);
  R.clear();
  R.render(S, cam);
  const b = new Float32Array(N * N * 4);
  R.readRenderTargetPixels(T, 0, 0, N, N, b);
  const o = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) o[i] = b[i * 4] || 1e3;
  await post(n, o);
  old.forEach((m, x) => (x.material = m));
  hid.forEach((x) => (x.visible = true));
  S.background = bg;
  R.setRenderTarget(null);
  return JSON.stringify({ m: cam.matrixWorldInverse.elements, H, N });
};
window.dump = async (n) => {
  const T = P.target,
    w = T.width,
    h = T.height,
    b = new Float32Array(w * h * 4);
  R.readRenderTargetPixels(T, 0, 0, w, h, b);
  await post(n, b);
  return [w, h];
};
window.aux = async (n) => {
  const w = O.w,
    h = O.h;
  const T = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 });
  const T2 = new THREE.WebGLRenderTarget(w, h, { type: THREE.FloatType });
  const bg = S.background;
  S.background = null;
  const hid = [];
  S.traverse((x) => {
    if (x.isLight || (x.isMesh && /^(glass|water|glow)$/.test(x.material.name))) {
      hid.push(x);
      x.visible = false;
    }
  });
  const old = new Map();
  const sw = (f) =>
    S.traverse((x) => {
      if (x.isMesh) {
        if (!old.has(x)) old.set(x, x.material);
        x.material = f(old.get(x), x);
      }
    });
  R.toneMapping = THREE.NoToneMapping;
  R.outputColorSpace = THREE.LinearSRGBColorSpace;
  const rd = async (nn) => {
    R.setRenderTarget(T);
    R.clear();
    R.render(S, C);
    const b = new Uint16Array(w * h * 4);
    R.readRenderTargetPixels(T, 0, 0, w, h, b);
    await post(nn, b);
  };
  sw(
    (a) =>
      new THREE.MeshBasicMaterial({ color: a.color, map: a.map, vertexColors: a.vertexColors, alphaTest: a.alphaTest, side: 2 }),
  );
  await rd(n + '.alb');
  sw((a, x) => {
    const nm = a.normalMap && a.name != 'paint' && x.geometry.attributes.tangent;
    return new THREE.ShaderMaterial({
      side: 2,
      defines: nm ? { NM: 1 } : {},
      uniforms: {
        t: { value: a.normalMap },
        k: { value: a.normalScale ? a.normalScale.x : 0 },
        am: { value: a.alphaTest ? a.map : null },
        ca: { value: a.alphaTest ? 1 : 0 },
        u: { value: a.normalMap ? a.normalMap.matrix : new THREE.Matrix3() },
      },
      vertexShader:
        'varying vec3 n,wp;varying vec2 q,q0;varying vec3 T,B;\n#ifdef NM\nattribute vec4 tangent;uniform mat3 u;\n#endif\nvoid main(){mat3 m=mat3(modelMatrix);n=m*normal;q0=uv;wp=(modelMatrix*vec4(position,1.)).xyz;\n#ifdef NM\nT=m*tangent.xyz;B=cross(n,T)*tangent.w;q=(u*vec3(uv,1.)).xy;\n#endif\ngl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'uniform sampler2D am;uniform float ca;varying vec3 n,wp;varying vec2 q,q0;varying vec3 T,B;uniform sampler2D t;uniform float k;void main(){if(ca>.5&&texture2D(am,q0).a<.5)discard;vec3 N=normalize(n);\n#ifdef NM\nvec3 c=texture2D(t,q).xyz*2.-1.;c.xy*=k;N=normalize(T*c.x+B*c.y+N*c.z);\n#endif\ngl_FragColor=vec4(N,distance(wp,cameraPosition)*(ca>.5?-1.:1.));}',
    });
  });
  await rd(n + '.nrm');
  sw((a) => a);
  hid.forEach((x) => (x.visible = true));
  S.background = bg;
  R.setRenderTarget(null);
};

