// 3D 세계: 렌더러, 카메라, 인물, 풍경 부품
import * as T from 'three';
import {GLTFLoader} from '../lib/GLTFLoader.js';
import * as SK from '../lib/SkeletonUtils.js';

export const reduce = matchMedia('(prefers-reduced-motion: reduce)');
export const opts = {calm: reduce.matches};
export const clock = {t: 0};
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const lerp = T.MathUtils.lerp, clamp = T.MathUtils.clamp;
let seed = 7;
export const rnd = (a = 1, b) => { seed = (seed * 16807) % 2147483647; const r = seed / 2147483647; return b === undefined ? r * a : a + r * (b - a); };

// ── 렌더러 ──────────────────────────────
const canvas = document.getElementById('view');
export const renderer = new T.WebGLRenderer({canvas, antialias: true, powerPreference: 'high-performance'});
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.toneMapping = T.ACESFilmicToneMapping;
let dpr = Math.min(devicePixelRatio || 1, 2);
export let scene = new T.Scene();
export const camera = new T.PerspectiveCamera(40, 1, .1, 260);
export const chars = new Set();
const updaters = new Set();
export const onTick = f => { updaters.add(f); return () => updaters.delete(f); };

const pad = {x: 0, y: 0, tx: 0, ty: 0};           // 대화창이 가린 만큼 그림을 옮긴다
export const setPad = (x, y) => { pad.tx = x; pad.ty = y; };
export function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.fov = w < h ? 44 : 34; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

// ── 카메라 ──────────────────────────────
export const cam = {mode: 'follow', who: null, a: null, b: null, yaw: 0, pitch: .2, drag: 0, dragP: 0, pos: V(0, 3, 10), look: V(), want: V(), wantLook: V(), snap: true, range: 1.1, dist: 7.5};
const fit = width => width / 2 / (Math.tan(T.MathUtils.degToRad(camera.fov / 2)) * camera.aspect);
export function follow(who, dist = 7.5) { Object.assign(cam, {mode: 'follow', who, dist, drag: cam.drag * .5}); }
export function frame(a, b, o = {}) { Object.assign(cam, {mode: 'frame', a, b, o: {...o}, drag: 0, dragP: 0}); }
export function shot(pos, look, o = {}) { Object.assign(cam, {mode: 'shot', sp: V(...pos), sl: V(...look), o, drag: 0, dragP: 0}); }
export const cut = () => { cam.snap = true; };
const side_ = (A, B) => { let a = Math.atan2(-(B.z - A.z), B.x - A.x); if (Math.cos(a) < 0) a += Math.PI; a = Math.atan2(Math.sin(a), Math.cos(a)); return clamp(a, -.95, .95); };   // 두 사람을 옆에서 본다
// 카메라와 인물 사이에 집이나 가게가 끼는지 본다
export const blocked = (c, l) => world.solids.some(s => { if (s.r < 1.25) return false; const dx = l.x - c.x, dz = l.z - c.z, t = clamp(((s.x - c.x) * dx + (s.z - c.z) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(c.x + dx * t - s.x, c.z + dz * t - s.z) < s.r + .45; });
const TRY = [0, -.25, .25, -.5, .5, -.75, .75, -1, 1, -1.3, 1.3, -1.6, 1.6];
function updateCam(dt) {
  const {want, wantLook} = cam;
  if (cam.mode === 'follow' && cam.who) {
    const p = cam.who.root.position, y = cam.yaw + cam.drag, pi = cam.pitch + cam.dragP;
    const d = Math.max(cam.dist, fit(4));
    wantLook.set(p.x, p.y + 1.15, p.z - .6);
    want.set(p.x + Math.sin(y) * Math.cos(pi) * d, p.y + 1.2 + Math.sin(pi) * d, p.z + Math.cos(y) * Math.cos(pi) * d);
  } else if (cam.mode === 'frame') {
    const A = cam.a.root.position, B = cam.b.root.position, o = cam.o;
    wantLook.addVectors(A, B).multiplyScalar(.5); wantLook.y += o.h ?? 1.12;
    const sep = Math.hypot(A.x - B.x, A.z - B.z);
    const d = Math.max(4.4, fit(sep * .8 + 1.5)) * (o.zoom ?? 1), side = side_(A, B), y0 = side + .22 + (o.yaw ?? 0), pi = (o.pitch ?? .1) + cam.dragP;
    const at = y => ({x: wantLook.x + Math.sin(y) * Math.cos(pi) * d, z: wantLook.z + Math.cos(y) * Math.cos(pi) * d});
    if (!cam.o.ok || blocked(at(y0 + cam.o.shift), wantLook)) { cam.o.shift = TRY.find(k => !blocked(at(y0 + k), wantLook)) ?? 0; cam.o.ok = true; }
    const y = y0 + cam.o.shift + cam.drag;
    want.set(wantLook.x + Math.sin(y) * Math.cos(pi) * d, wantLook.y + Math.sin(pi) * d, wantLook.z + Math.cos(y) * Math.cos(pi) * d);
  } else if (cam.mode === 'shot') {
    wantLook.copy(cam.sl); want.copy(cam.sp).sub(cam.sl);
    const k = cam.o.w ? Math.max(1, fit(cam.o.w) / want.length()) : 1;
    want.multiplyScalar(k).applyAxisAngle(T.Object3D.DEFAULT_UP, cam.drag).add(cam.sl);
  }
  const k = cam.snap || opts.calm ? 1 : 1 - Math.exp(-dt * (cam.mode === 'follow' ? 5 : 2.6));
  cam.pos.lerp(want, k); cam.look.lerp(wantLook, k); cam.snap = false;
  if (world.height) cam.pos.y = Math.max(cam.pos.y, world.height(cam.pos.x, cam.pos.z) + .5);
  camera.position.copy(cam.pos); camera.lookAt(cam.look);
  const q = opts.calm ? 1 : 1 - Math.exp(-dt * 6);
  pad.x = lerp(pad.x, pad.tx, q); pad.y = lerp(pad.y, pad.ty, q);
  camera.setViewOffset(innerWidth, innerHeight, pad.x / 2, pad.y / 2, innerWidth, innerHeight);
}

// ── 에셋 ──────────────────────────────
const gl = new GLTFLoader(), tl = new T.TextureLoader(), models = {}, tex = {};
const MODELS = ['mencius', 'child', 'elder', 'king', 'well', 'house'];
const TEX = [...MODELS, 'robe_green', 'robe_plum', 'robe_rust', 'hemp_slate', 'hemp_ochre', 'hemp_white'];
// 공개 링크 방문자는 .glb 파일을 받지 못하므로, 같은 내용을 JSON(base64)으로 싣는다
async function loadModel(m) { const r = await fetch(`models/${m}.json`); if (!r.ok) throw new Error(m); const b = atob((await r.json()).data), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return gl.parseAsync(u.buffer, ''); }
export async function loadAll(progress) {
  let n = 0; const total = MODELS.length + TEX.length, tick = x => (progress(++n / total), x);
  await Promise.all([
    ...MODELS.map(async m => { models[m] = tick(await loadModel(m)); }),
    ...TEX.map(async m => { const t = tick(await tl.loadAsync(`assets/${m}.jpg`)); t.flipY = false; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; tex[m] = t; })]);
}
const mats = {};
const skinMat = t => mats['t' + t] ??= new T.MeshStandardMaterial({map: tex[t], roughness: .9, metalness: 0});
export const M = (color, o = {}) => { const k = color + JSON.stringify(o); return mats[k] ??= new T.MeshStandardMaterial({color, roughness: .92, flatShading: true, ...o}); };
export const mesh = (geo, mat, x = 0, y = 0, z = 0, o = {}) => {
  const m = new T.Mesh(geo, typeof mat === 'string' ? M(mat) : mat); m.position.set(x, y, z);
  m.castShadow = o.cast ?? true; m.receiveShadow = o.receive ?? true; if (o.ry) m.rotation.y = o.ry; (o.to || scene).add(m); return m;
};
export const box = (w, h, d, mat, x, y, z, o) => mesh(new T.BoxGeometry(w, h, d), mat, x, y, z, o);
export const cyl = (r1, r2, h, mat, x, y, z, o) => mesh(new T.CylinderGeometry(r1, r2, h, o?.seg ?? 10), mat, x, y, z, o);
export const group = (x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); scene.add(g); return g; };

export function prop(name, x, z, size, ry = 0) {
  const g = models[name].scene.clone(true), b = new T.Box3().setFromObject(models[name].scene);
  g.scale.setScalar(size); g.position.set(x, world.height(x, z) - b.min.y * size - .03, z); g.rotation.y = ry;
  g.traverse(o => { if (o.isMesh) { o.material = skinMat(name); o.castShadow = o.receiveShadow = true; } });
  scene.add(g); return g;
}

// ── 인물 ──────────────────────────────
export class Char {
  constructor(model, texture, name, x, z, o = {}) {
    this.name = name; this.root = new T.Group(); this.body = SK.clone(models[model].scene); this.root.add(this.body);
    this.h = {mencius: 1.7, child: 1, elder: 1.65, king: 1.75}[model] * (o.scale ?? 1);
    this.body.scale.setScalar(o.scale ?? 1);
    this.body.traverse(n => { if (n.isMesh) { n.material = skinMat(texture || model); n.castShadow = true; n.receiveShadow = false; n.frustumCulled = false; } if (n.isBone && n.name === 'Head') this.head = n; });
    if (o.hat) this.hat(o.hat);
    this.root.position.set(x, world.height(x, z), z); this.root.rotation.y = o.ry ?? 0; this.face = o.ry ?? 0;
    this.mix = new T.AnimationMixer(this.body); this.acts = {};
    for (const c of models[model].animations) { const a = this.acts[c.name] = this.mix.clipAction(c); a.play(); a.setEffectiveWeight(0); a.time = rnd(3); }
    this.now = 'idle'; this.w = {idle: 1, walk: 0, talk: 0}; this.path = null; this.speed = 0;
    scene.add(this.root); chars.add(this);
  }
  hat(kind) {
    this.root.updateMatrixWorld(true); const p = this.head.getWorldPosition(V()); const g = new T.Group();
    if (kind === 'straw') { mesh(new T.ConeGeometry(.36, .2, 14), '#c9a04e', 0, .3, 0, {to: g}); cyl(.1, .1, .02, '#7c5426', 0, .235, 0, {to: g}); }
    if (kind === 'scarf') { mesh(new T.SphereGeometry(.155, 10, 6, 0, 7, 0, 1.5), '#8f3b2e', 0, .17, .0, {to: g}); mesh(new T.IcosahedronGeometry(.05, 0), '#8f3b2e', 0, .22, -.14, {to: g}); }
    if (kind === 'clerk') { box(.26, .1, .24, '#1d1c22', 0, .27, 0, {to: g}); box(.14, .16, .12, '#1d1c22', 0, .36, -.05, {to: g}); }
    g.position.copy(p); this.root.add(g); this.root.updateMatrixWorld(true); this.head.attach(g); this.hatObj = g;
  }
  play(n) { this.now = n; }
  turn(to) { const p = to.root ? to.root.position : to; this.face = Math.atan2(p.x - this.root.position.x, p.z - this.root.position.z); }
  snapTo(x, z, face) { this.root.position.set(x, world.height(x, z), z); if (face !== undefined) this.face = this.root.rotation.y = face; this.stop(); }
  stop() { this.path = null; if (this.now === 'walk') this.now = 'idle'; const d = this.done; this.done = null; d?.(false); }
  go(x, z, speed = 1.5) { this.done?.(false); this.path = V(x, 0, z); this.speed = speed; this.now = 'walk'; return new Promise(r => { this.done = r; }); }
  say(on) { if (this.now !== 'walk') this.now = on ? 'talk' : 'idle'; }
  update(dt) {
    const p = this.root.position;
    if (this.path) {
      let dx = this.path.x - p.x, dz = this.path.z - p.z; const d = Math.hypot(dx, dz), s = this.speed * dt;
      if (d <= Math.max(s, .06)) { p.x = this.path.x; p.z = this.path.z; this.path = null; this.now = 'idle'; const f = this.done; this.done = null; f?.(true); }
      else {
        dx /= d; dz /= d;
        for (const c of world.solids) {               // 장애물 비켜 가기
          const ox = p.x - c.x, oz = p.z - c.z, od = Math.hypot(ox, oz);
          if (od < c.r + .25 && ox * dx + oz * dz < 0 && Math.hypot(this.path.x - c.x, this.path.z - c.z) > c.r) {
            const side = Math.sign(ox * dz - oz * dx) || 1; dx = -oz / od * -side; dz = ox / od * -side; dx += ox / od * .25; dz += oz / od * .25; break;
          }
        }
        p.x += dx * s; p.z += dz * s; this.face = Math.atan2(dx, dz);
      }
    }
    p.y = world.height(p.x, p.z) + (this.lift || 0);
    let df = (this.face - this.root.rotation.y) % 6.28318; if (df > Math.PI) df -= 6.28318; if (df < -Math.PI) df += 6.28318;
    this.root.rotation.y += df * (1 - Math.exp(-dt * 9));
    for (const k in this.w) { this.w[k] += ((this.now === k ? 1 : 0) - this.w[k]) * (1 - Math.exp(-dt * 9)); this.acts[k].setEffectiveWeight(this.w[k]); }
    this.acts.walk.setEffectiveTimeScale(clamp(this.speed / 1.25, .8, 2.6));
    this.mix.update(opts.calm && this.now !== 'walk' ? 0.0001 : dt);
  }
}

// ── 풍경 부품 ──────────────────────────────
export const world = {height: () => 0, solids: [], bounds: 12};
export function reset(o = {}) {
  scene.traverse(n => { if (n.isInstancedMesh) n.dispose(); if (n.isMesh && !n.isSkinnedMesh && n.geometry && !n.geometry.userData.keep) n.geometry.dispose(); });
  scene = new T.Scene(); chars.clear(); updaters.clear(); seed = o.seed ?? 7;
  world.height = o.height ?? (() => 0); world.solids = []; world.bounds = o.bounds ?? 11;
  world.walk = o.walk ?? null;
  cam.yaw = o.yaw ?? 0; cam.pitch = o.pitch ?? .17; cam.drag = cam.dragP = 0; cam.snap = true;
  sky(o.sky); return scene;
}
let sun, sunDir = V();
function sky({top = '#2f4a7a', mid = '#e8935a', low = '#ffd59a', sunPos = [-6, 3, -10], light = '#ffd2a1', power = 2.6, amb = 1.5, ambSky = '#b9c4ff', ambGround = '#8a6a4a', fog = [26, 135], disc = true, exposure = 1} = {}) {
  renderer.toneMappingExposure = exposure;
  scene.fog = new T.Fog(low, fog[0], fog[1]); sunDir.set(...sunPos).normalize();
  const m = new T.ShaderMaterial({side: T.BackSide, depthWrite: false, fog: false, toneMapped: false,
    uniforms: {a: {value: new T.Color(top)}, b: {value: new T.Color(mid)}, c: {value: new T.Color(low)}, s: {value: sunDir.clone()}, on: {value: disc ? 1 : 0}},
    vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform vec3 a,b,c,s;uniform float on;void main(){vec3 n=normalize(d);float h=clamp(n.y,0.,1.);
      vec3 k=mix(c,b,smoothstep(0.,.2,h));k=mix(k,a,smoothstep(.12,.65,h));float g=max(dot(n,s),0.);
      k+=on*(vec3(1.,.75,.45)*pow(g,14.)*.35+vec3(1.,.93,.8)*smoothstep(.9965,.9975,g));gl_FragColor=vec4(k,1.);
      #include <colorspace_fragment>
      }`});
  const dome = mesh(new T.SphereGeometry(120, 24, 16), m, 0, 0, 0, {cast: false, receive: false}); dome.frustumCulled = false;
  scene.add(new T.HemisphereLight(ambSky, ambGround, amb));
  sun = new T.DirectionalLight(light, power); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  const s = sun.shadow.camera; s.left = s.bottom = -11; s.right = s.top = 11; s.near = 1; s.far = 60; sun.shadow.bias = -.0012; sun.shadow.normalBias = .03;
  const fill = new T.DirectionalLight('#fff1e0', 1.15); fill.position.set(3, 4, 9);   // 얼굴 쪽을 밝히는 보조광
  scene.add(sun, sun.target, fill);
}
export function ground(colors, o = {}) {              // colors(x,z,noise) → 색
  const size = o.size ?? 90, seg = o.seg ?? 90, g = new T.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2), p = g.attributes.position, col = [], c = new T.Color();
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), z = p.getZ(i); x += rnd(-.25, .25); z += rnd(-.25, .25); p.setX(i, x); p.setZ(i, z);
    p.setY(i, world.height(x, z)); c.set(colors(x, z)); c.offsetHSL(0, 0, rnd(-.018, .018)); col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); const ni = g.toNonIndexed(); g.dispose(); ni.computeVertexNormals();
  return mesh(ni, new T.MeshStandardMaterial({vertexColors: true, roughness: 1, flatShading: true}), 0, 0, 0, {cast: false});
}
const blob = (r, d = 1, k = .16) => { const g = new T.IcosahedronGeometry(r, d), p = g.attributes.position, seen = {}; for (let i = 0; i < p.count; i++) { const key = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(3)).join(), f = seen[key] ??= 1 + rnd(-k, k); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f * .9, p.getZ(i) * f); } g.computeVertexNormals(); return g; };
export function trees(list, {leaf = ['#5d7a35', '#7b8f3c', '#47662f'], trunk = '#5b3d28'} = {}) {  // list: [x,z,scale]
  const n = list.length, tg = new T.CylinderGeometry(.09, .17, 1.5, 6).translate(0, .75, 0), D = new T.Object3D();
  const tm = new T.InstancedMesh(tg, M(trunk), n), parts = [[0, 2.15, 0, .72], [.55, 1.7, .25, .55], [-.52, 1.8, -.2, .58], [.1, 1.65, -.5, .5], [-.12, 1.6, .5, .48]].map(([x, y, z, r]) => [new T.InstancedMesh(blob(r), new T.MeshStandardMaterial({roughness: 1, flatShading: true}), n), x, y, z]);
  const c = new T.Color(), ang = list.map(() => rnd(6)), grow = i => list[i][3] ?? 1;
  const place = () => {
    list.forEach(([x, z, s], i) => {
      const k = s * Math.max(.0001, grow(i)); D.rotation.set(0, ang[i], 0); D.scale.setScalar(k); D.position.set(x, world.height(x, z) - .05, z); D.updateMatrix(); tm.setMatrixAt(i, D.matrix);
      for (const [m, px, py, pz] of parts) { const v = V(px, py, pz).applyAxisAngle(T.Object3D.DEFAULT_UP, ang[i]).multiplyScalar(k); const q = D.position.clone(); D.position.add(v); D.updateMatrix(); m.setMatrixAt(i, D.matrix); D.position.copy(q); }
    });
    for (const m of [tm, ...parts.map(p => p[0])]) m.instanceMatrix.needsUpdate = true;
  };
  parts.forEach(([m], k) => { for (let i = 0; i < n; i++) m.setColorAt(i, c.set(leaf[(i + k) % leaf.length]).offsetHSL(rnd(-.015, .015), 0, rnd(-.03, .03))); });
  place(); for (const m of [tm, ...parts.map(p => p[0])]) { m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); }
  return {list, place};
}
export function grass(count, area, keep, {colors = ['#7d8f3a', '#a39a45', '#5f7a35'], h = .2} = {}) {
  const g = new T.BufferGeometry(), v = []; for (const [a, dx] of [[0, 0], [2.1, .06], [4.2, -.05]]) { const c = Math.cos(a) * .02, s = Math.sin(a) * .02; v.push(-c + dx, 0, -s, c + dx, 0, s, dx * 2.2, h * (1 - Math.abs(dx) * 3), dx); }
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); const nr = g.attributes.normal; for (let i = 0; i < nr.count; i++) nr.setXYZ(i, 0, 1, 0);
  const mat = new T.MeshStandardMaterial({roughness: 1, side: T.DoubleSide}); const u = {value: 0};
  mat.onBeforeCompile = s => { s.uniforms.uT = u; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.x+=sin(uT*1.7+instanceMatrix[3].x*.9+instanceMatrix[3].z)*position.y*.22;'); };
  const m = new T.InstancedMesh(g, mat, count), D = new T.Object3D(), c = new T.Color(); let i = 0, guard = 0;
  while (i < count && guard++ < count * 6) { const x = rnd(-area, area), z = rnd(-area, area); if (!keep(x, z)) continue; D.position.set(x, world.height(x, z) - .02, z); D.rotation.y = rnd(6); D.scale.setScalar(rnd(.6, 1.45)); D.updateMatrix(); m.setMatrixAt(i, D.matrix); m.setColorAt(i, c.set(colors[i % colors.length]).offsetHSL(0, 0, rnd(-.05, .05))); i++; }
  m.count = i; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); onTick(() => { if (!opts.calm) u.value = clock.t; }); return m;
}
export function rocks(list, color = '#8b857b') { const g = blob(.5, 1, .25); g.userData.keep = false; const m = new T.InstancedMesh(g, M(color), list.length), D = new T.Object3D(); list.forEach(([x, z, s], i) => { D.position.set(x, world.height(x, z) + s * .1, z); D.rotation.set(rnd(3), rnd(6), 0); D.scale.setScalar(s); D.updateMatrix(); m.setMatrixAt(i, D.matrix); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m; }
export function hills(color, {r = 60, n = 14, h = 14, from = 0, to = 6.283} = {}) { for (let i = 0; i < n; i++) { const a = lerp(from, to, i / n) + rnd(-.1, .1), s = rnd(.6, 1.25); const m = mesh(blob(11 * s, 2, .07), color, Math.sin(a) * r, -3, Math.cos(a) * r, {cast: false, receive: false, ry: rnd(6)}); m.scale.y = h * s / 9; } }
export function motes(n, area, color, {size = .06, y = [.3, 3], rise = .15} = {}) {
  const g = new T.BufferGeometry(), p = new Float32Array(n * 3), s = []; for (let i = 0; i < n; i++) { p.set([rnd(-area, area), rnd(...y), rnd(-area, area)], i * 3); s.push(rnd(6)); }
  g.setAttribute('position', new T.BufferAttribute(p, 3)); const m = new T.Points(g, new T.PointsMaterial({color, size, transparent: true, opacity: .85, depthWrite: false, blending: T.AdditiveBlending, map: dot()})); m.frustumCulled = false; scene.add(m);
  onTick(dt => { if (opts.calm) return; for (let i = 0; i < n; i++) { p[i * 3] += Math.sin(clock.t * .6 + s[i]) * dt * .25; p[i * 3 + 1] += rise * dt; if (p[i * 3 + 1] > y[1]) p[i * 3 + 1] = y[0]; } g.attributes.position.needsUpdate = true; }); return m;
}
let dotTex; const dot = () => { if (dotTex) return dotTex; const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, '#fff'); g.addColorStop(.4, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); return dotTex = new T.CanvasTexture(c); };
export function glow(x, y, z, color, size = 1, to) { const s = new T.Sprite(new T.SpriteMaterial({map: dot(), color, transparent: true, opacity: .8, depthWrite: false, blending: T.AdditiveBlending, fog: false})); s.scale.setScalar(size); s.position.set(x, y, z); (to || scene).add(s); return s; }
export function lantern(x, y, z, color = '#ff9a3c', to) { const g = new T.Group(); g.position.set(x, y, z); (to || scene).add(g); const m = new T.MeshStandardMaterial({color: '#fff3d6', emissive: color, emissiveIntensity: 1.6, roughness: 1, flatShading: true}); g.lampMat = m; mesh(new T.CylinderGeometry(.13, .16, .36, 8), m, 0, 0, 0, {to: g, cast: false}); cyl(.08, .14, .05, '#3a2417', 0, .2, 0, {to: g}); cyl(.14, .08, .05, '#3a2417', 0, -.2, 0, {to: g}); g.halo = glow(0, 0, 0, color, 1.6, g); return g; }
export function sprout(x, y, z, s = 1, to) {           // 새싹: 줄기 + 잎. grow(0..1), wilt(0..1)
  const g = new T.Group(); g.position.set(x, y, z); g.scale.setScalar(s); (to || scene).add(g);
  const green = new T.MeshStandardMaterial({color: '#7fc241', emissive: '#4f8a1c', emissiveIntensity: .45, roughness: .8, flatShading: true, side: T.DoubleSide});
  const stem = mesh(new T.CylinderGeometry(.018, .03, 1, 6).translate(0, .5, 0), green, 0, 0, 0, {to: g}); const leaves = [];
  const lg = new T.SphereGeometry(.16, 6, 4).scale(1, .22, .5).translate(.15, 0, 0);
  for (let i = 0; i < 6; i++) { const l = mesh(lg, green, 0, 0, 0, {to: g}); l.k = i; leaves.push(l); }
  const roots = new T.Group(); g.add(roots); for (let i = 0; i < 5; i++) { const r = cyl(.004, .014, .22, '#e8dcc0', 0, -.09, 0, {to: roots}); r.rotation.set(Math.cos(i * 1.26) * .6, 0, Math.sin(i * 1.26) * .6); r.position.x = Math.sin(i * 1.26) * -.05; r.position.z = Math.cos(i * 1.26) * .05; }
  const a = new T.Color('#7fc241'), b = new T.Color('#8a6b35'); g.state = {grow: .3, wilt: 0, pull: 0}; const base = y;
  g.set = o => { const q = Object.assign(g.state, o), h = .2 + q.grow * .75; stem.scale.set(.7 + q.grow, h, .7 + q.grow); stem.rotation.z = q.wilt * .9; roots.visible = q.pull > .02; g.position.y = base + q.pull * .35 * s; green.color.lerpColors(a, b, q.wilt); green.emissiveIntensity = .45 * (1 - q.wilt);
    leaves.forEach(l => { const show = l.k < 2 ? 1 : clamp(q.grow * 4 - l.k * .55, 0, 1), f = l.k < 2 ? 1 : .45 + .1 * l.k; l.visible = show > .02; l.scale.setScalar(Math.max(.01, show) * (.8 + q.grow * .7)); const ly = l.k < 2 ? h : h * (f - .25); l.position.set(-Math.sin(q.wilt * .9) * ly, Math.cos(q.wilt * .9) * ly, 0); l.rotation.set(0, l.k * 2.4 + (l.k === 1 ? .74 : 0), .55 - q.wilt * 1.6); }); return g; };
  return g.set({});
}
export function ring(x, z) { const m = new T.Mesh(new T.RingGeometry(.42, .55, 28).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({color: '#ffe08a', transparent: true, opacity: .9, depthWrite: false})); m.position.set(x, world.height(x, z) + .05, z); scene.add(m); const off = onTick(() => { m.scale.setScalar(1 + Math.sin(clock.t * 4) * .1); }); m.kill = () => { off(); scene.remove(m); }; return m; }
export function stall(x, z, ry, cloth, goods) { const g = group(x, world.height(x, z), z); g.rotation.y = ry; for (const [a, b] of [[-1, -.5], [1, -.5], [-1, .5], [1, .5]]) cyl(.05, .05, 2.1 + (b < 0 ? .25 : 0), '#6b4629', a, 1.05, b, {to: g, seg: 6}); box(2.2, .08, 1.1, '#8a5d36', 0, .85, 0, {to: g}); box(2.1, .55, .06, '#7a5130', 0, .55, .5, {to: g}); const n = 6; for (let i = 0; i < n; i++) { const m = box(2.5 / n, .05, 1.6, i % 2 ? cloth : '#f0e2c4', -1.25 + 2.5 / n * (i + .5), 2.2, .1, {to: g}); m.rotation.x = .17; } for (let i = 0; i < 9; i++) mesh(new T.IcosahedronGeometry(.11, 0), goods[i % goods.length], -.8 + (i % 5) * .4, .97 + (i > 4 ? .02 : 0), i > 4 ? .2 : -.12, {to: g}); world.solids.push({x, z, r: 1.35}); return g; }
export function fence(x1, z1, x2, z2) { const L = Math.hypot(x2 - x1, z2 - z1), n = Math.round(L / 1.1), g = group(); for (let i = 0; i <= n; i++) { const x = lerp(x1, x2, i / n), z = lerp(z1, z2, i / n); cyl(.05, .06, .9, '#6d4c30', x, world.height(x, z) + .4, z, {to: g, seg: 5}).rotation.z = rnd(-.08, .08); if (i < n) for (const y of [.35, .65]) { const b = box(L / n + .1, .06, .05, '#7d5a3a', lerp(x1, x2, (i + .5) / n), world.height(x, z) + y, lerp(z1, z2, (i + .5) / n), {to: g}); b.rotation.y = -Math.atan2(z2 - z1, x2 - x1); } } return g; }

// ── 좌표 변환·선택 ──────────────────────────────
const ray = new T.Raycaster(), ndc = new T.Vector2();
export function pickGround(px, py) {
  ndc.set(px / innerWidth * 2 - 1, -(py / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
  const {origin: o, direction: d} = ray.ray; if (d.y > -.02 && !world.hilly) return null;
  for (let t = 0; t < 60; t += .15) { const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t; if (y <= world.height(x, z)) return {x, z}; } return null;
}
const tmp = V();
export function project(p) { tmp.copy(p).project(camera); return {x: (tmp.x + 1) / 2 * innerWidth, y: (1 - tmp.y) / 2 * innerHeight, vis: tmp.z < 1 && Math.abs(tmp.x) < 1.05 && Math.abs(tmp.y) < 1.05}; }

// ── 루프 ──────────────────────────────
let last = 0, slow = 0, frames = 0; export const hooks = {frame: null}; export const stat = {fps: 0, max: .05, dpr: () => dpr};
function loop(now) {
  requestAnimationFrame(loop); const raw = Math.min(.25, (now - last) / 1000 || .016); last = now; const dt = Math.min(raw, stat.max);
  if (document.hidden) return; clock.t += dt; stat.fps = lerp(stat.fps || 60, 1 / raw, .05);
  for (const c of chars) c.update(dt); for (const f of [...updaters]) f(dt); updateCam(dt);
  if (sun) { const c = cam.mode === 'follow' && cam.who ? cam.who.root.position : cam.look; sun.target.position.set(Math.round(c.x), 0, Math.round(c.z)); sun.position.copy(sun.target.position).addScaledVector(sunDir, 30); }
  renderer.render(scene, camera); hooks.frame?.();
  if (++frames > 60) { slow = raw > 1 / 27 ? slow + 1 : Math.max(0, slow - 1); if (slow > 45) { slow = -60; if (dpr > 1) { dpr = Math.max(1, dpr - .35); resize(); } else if (renderer.shadowMap.type !== T.PCFShadowMap) { renderer.shadowMap.type = T.PCFShadowMap; scene.traverse(n => { if (n.material) n.material.needsUpdate = true; }); } } }
}
requestAnimationFrame(loop);
export {T, V, lerp, clamp};
