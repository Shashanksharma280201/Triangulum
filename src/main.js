import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { createRCO } from './rco.js';
import { FAMILIES } from './products.js';

gsap.registerPlugin(ScrollTrigger);

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
document.body.classList.add('is-loading');

// ---------------------------------------------------------------- smooth scroll (terminal-industries: Lenis)
const lenis = reduced ? null : new Lenis({ lerp: 0.085, wheelMultiplier: 0.9 });
if (lenis) {
  lenis.stop();
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
function scrollToTarget(id) {
  if (lenis) lenis.scrollTo(id === '#top' ? 0 : id, { duration: 1.6 });
  else (id === '#top' ? document.body : $(id))?.scrollIntoView({ behavior: 'auto' });
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  const id = a.getAttribute('href');
  if (id.length < 2) return;
  e.preventDefault();
  if (a.dataset.enquire) {
    const msg = $('.form textarea');
    if (msg && !msg.value) msg.value = `We are interested in the ${a.dataset.enquire}. `;
  }
  scrollToTarget(id);
});

// nav tucks away while reading down, returns on the way up
const nav = $('.nav');
lenis?.on('scroll', ({ direction, scroll }) => nav.classList.toggle('is-hidden', direction === 1 && scroll > 240));

// ---------------------------------------------------------------- three.js scene
const canvas = $('#gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.autoClear = false;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
camera.position.set(0, 0, 7);
const VIEW_H = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)); // world units visible at z=0
const pxToWorld = () => VIEW_H / innerHeight;

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.75;

// product-shot lighting: neutral key, soft top fill, two rims; the cold/hot test tints the rims
const key = new THREE.DirectionalLight(0xfff6ee, 2.6);
key.position.set(3, 5, 4);
const top = new THREE.DirectionalLight(0xffffff, 0.8);
top.position.set(-2, 6, 1);
const rimWarm = new THREE.PointLight(0xffd2b0, 8, 12, 1.6);
rimWarm.position.set(-3.5, 1.5, -2.5);
const rimCool = new THREE.PointLight(0xffffff, 4, 12, 1.6);
rimCool.position.set(3.5, -0.5, -2.5);
const fill = new THREE.HemisphereLight(0xeef2f4, 0x121b23, 0.3);
scene.add(key, top, rimWarm, rimCool, fill);

// ---------------------------------------------------------------- section-synced backdrop (annnimate "Color Shift")
// A calm studio backdrop: vertical tone, a soft light behind the unit, and a faint blueprint grid or
// contour lines depending on the section. Colours tween when a new section takes the screen.
const hex = (h) => { const n = parseInt(h.slice(1), 16); return new THREE.Vector3((n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255); };
const bgMat = new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false,
  uniforms: {
    uTop: { value: hex('#eef0ee') }, uBot: { value: hex('#dfe4e2') },
    uSpot: { value: new THREE.Vector2(0.7, 0.6) }, uGrid: { value: 0 }, uContour: { value: 0.35 },
    uAspect: { value: 1 }, uScroll: { value: 0 }, uTime: { value: 0 },
  },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: `
    precision highp float;
    varying vec2 vUv;
    uniform vec3 uTop, uBot; uniform vec2 uSpot; uniform float uGrid, uContour, uAspect, uScroll, uTime;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0-2.0*f);
      return mix(mix(hash(i), hash(i+vec2(1,0)), u.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), u.x), u.y); }
    float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++){ v += a*noise(p); p *= 2.02; a *= 0.5; } return v; }
    void main(){
      vec3 col = mix(uBot, uTop, smoothstep(0.0, 1.0, vUv.y));
      vec2 p = vUv - uSpot; p.x *= uAspect;
      col += 0.055 * exp(-dot(p, p) * 2.6);                          // soft light behind the unit
      vec2 g = vec2(vUv.x * uAspect, vUv.y + uScroll) * 22.0;          // blueprint grid
      vec2 gw = abs(fract(g - 0.5) - 0.5) / fwidth(g);
      float line = 1.0 - min(min(gw.x, gw.y), 1.0);
      col = mix(col, col * 0.94, line * uGrid * 0.55);
      float n = fbm(vec2(vUv.x * uAspect, vUv.y + uScroll * 0.6) * 1.6 + uTime * 0.004) * 10.0;  // contour lines
      float c = abs(fract(n) - 0.5) / fwidth(n);
      col = mix(col, col * 0.955, (1.0 - min(c, 1.0)) * uContour);
      col *= 1.0 - 0.07 * length(vUv - vec2(0.5, 0.55));               // gentle vignette
      gl_FragColor = vec4(col, 1.0);
    }`,
});
const bgScene = new THREE.Scene();
bgScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bgMat));
const bgCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const BG = {
  hero:       ['#eef0ee', '#dde3e1', 0, 0.4],
  about:      ['#f2f2ef', '#e5e6e1', 0, 0.55],
  anatomy:    ['#ecf0f2', '#d9e1e7', 1, 0],
  io:         ['#edf1f0', '#dbe3e1', 0.6, 0],
  rugged:     ['#e8eff4', '#d6e2eb', 0, 0.6],
  products:   ['#f1f2f0', '#e6e9e6', 0, 0],
  industries: ['#eef0ee', '#e2e5e3', 0, 0.25],
  contact:    ['#f1f2f0', '#e0e5e3', 0, 0.45],
};
const WARM = [hex('#f5efe8'), hex('#eadfd2')];
const bgBase = { top: hex(BG.hero[0]), bot: hex(BG.hero[1]) };
function shiftBackdrop(id) {
  const [t, b, grid, contour] = BG[id];
  const T = hex(t), B = hex(b);
  gsap.to(bgBase.top, { x: T.x, y: T.y, z: T.z, duration: 1.2, ease: 'power2.inOut', overwrite: true });
  gsap.to(bgBase.bot, { x: B.x, y: B.y, z: B.z, duration: 1.2, ease: 'power2.inOut', overwrite: true });
  gsap.to(bgMat.uniforms.uGrid, { value: grid, duration: 1.2, overwrite: true });
  gsap.to(bgMat.uniforms.uContour, { value: contour, duration: 1.2, overwrite: true });
}

// soft contact shadow
const shadowTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(128, 128, 10, 128, 128, 128);
  grd.addColorStop(0, 'rgba(18,27,35,0.7)'); grd.addColorStop(0.55, 'rgba(18,27,35,0.22)'); grd.addColorStop(1, 'rgba(18,27,35,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
})();
const shadow = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.5 }));
shadow.rotation.x = -Math.PI / 2;
scene.add(shadow);

let rco;

// ---------------------------------------------------------------- choreography
// One state object drives the model. Each section declares the pose the model arrives in;
// a scrubbed fromTo between consecutive poses moves it "top to bottom" through the page (oryzo pattern).
const S = { x: 0, y: -3.2, z: 0, rx: 0.4, ry: -1.6, rz: 0, s: 1.1, explode: 0, slide: 0, step: 0, callA: 0, callB: 0, heat: 0.5, shake: 0, ground: 0, intro: 0, aProd: 0, aStage: 0 };

const splitLen = () => innerHeight * 0.9;
const holdLen = () => innerHeight * 0.3; // pause on the gallery intro before it starts travelling
const TRAVEL = 0.6; // vertical px per horizontal px in the gallery: lower = quicker to scroll through
const trackDist = () => { const t = $('.hscroll__track'); return t ? Math.max(0, t.scrollWidth - innerWidth) : 0; };

const DESKTOP = {
  hero:        { x: 1.6, y: 0.8, rx: 0.42, ry: -0.62, rz: 0.04, s: 0.82, heat: 0.5 },
  about:       { x: -1.72, y: 0.1, rx: 0.32, ry: 0.78, rz: -0.06, s: 0.74 },
  anatomy:     { x: -0.6, y: -0.4, rx: 0.6, ry: -0.42, rz: 0, s: 0.78, explode: 0, slide: 0, step: 0, callA: 1 },
  anatomyEnd:  { x: -0.65, y: -0.5, rx: 0.4, ry: -0.95, rz: 0, s: 0.74, explode: 1, slide: 1, step: 2, callA: 1 },
  io:          { x: -1.75, y: -0.7, rx: 0.2, ry: Math.PI + 0.5, rz: 0, s: 0.72, explode: 0, slide: 0, callA: 0, callB: 1 },
  rugged:      { x: -1.6, y: -0.05, rx: 0.55, ry: Math.PI * 2 + 0.35, rz: 0.1, s: 0.85, callB: 0, shake: 1, heat: 0 },
  ruggedEnd:   { x: -1.6, y: -0.05, rx: 0.5, ry: Math.PI * 2 + 0.65, rz: 0.06, s: 0.85, shake: 1, heat: 1 },
  products:    { aProd: 1, rx: 0.45, ry: Math.PI * 2 - 0.5, rz: 0, s: 0.46, shake: 0, heat: 0.5 },
  productsEnd: { ry: Math.PI * 2 - 1.6, rx: 0.3 },
  industries:  { aProd: 0, x: 0, y: -3.8, rx: 0.35, ry: Math.PI * 2 - 2.2, s: 0.6 },
  contact:     { aStage: 1, rx: 0.26, ry: Math.PI * 4 - 0.62, rz: 0, s: 0.8, ground: 1 },
};
const MOBILE = {
  hero:        { x: 0, y: 0.42, rx: 0.45, ry: -0.6, rz: 0.04, s: 0.5, heat: 0.5 },
  about:       { x: 0, y: 1.05, rx: 0.35, ry: 0.75, rz: -0.05, s: 0.55 },
  anatomy:     { x: 0, y: 0.1, rx: 0.65, ry: -0.42, rz: 0, s: 0.48, explode: 0, slide: 0, step: 0, callA: 1 },
  anatomyEnd:  { x: 0, y: 0.05, rx: 0.4, ry: -0.95, rz: 0, s: 0.46, explode: 1, slide: 1, step: 2, callA: 1 },
  io:          { x: 0, y: -0.55, rx: 0.22, ry: Math.PI + 0.45, rz: 0, s: 0.55, explode: 0, slide: 0, callA: 0, callB: 1 },
  rugged:      { x: 0, y: 1.0, rx: 0.55, ry: Math.PI * 2 + 0.35, rz: 0.1, s: 0.52, callB: 0, shake: 1, heat: 0 },
  ruggedEnd:   { x: 0, y: 1.0, rx: 0.5, ry: Math.PI * 2 + 0.65, rz: 0.06, s: 0.52, shake: 1, heat: 1 },
  products:    { aProd: 1, rx: 0.45, ry: Math.PI * 2 - 0.5, rz: 0, s: 0.4, shake: 0, heat: 0.5 },
  productsEnd: { ry: Math.PI * 2 - 1.6, rx: 0.3 },
  industries:  { aProd: 0, x: 0, y: -3.6, rx: 0.35, ry: Math.PI * 2 - 2.2, s: 0.45 },
  contact:     { aStage: 1, rx: 0.3, ry: Math.PI * 4 - 0.62, rz: 0, s: 0.52, ground: 1 },
};

// leaving the exploded view: close the unit early so the next heading never crosses open parts
const EASE = { io: 'power3.out' };
const ORDER = ['hero', 'about', 'anatomy', 'io', 'rugged', 'products', 'industries', 'contact'];
// ranges never overlap the next section's arrival (which starts when its top reaches 80% of the viewport)
const INNER = {
  anatomy: { start: 'top top', end: 'bottom bottom' },
  rugged: { start: 'top 20%', end: 'bottom 80%' },
  products: { start: () => `top+=${splitLen() + holdLen()} top`, end: 'bottom 80%' },
};
// a section's full pose = every earlier pose layered, so untouched props carry forward
// every pose is complete: values a section doesn't mention fall back to these, so scrolling back up always resets them
const POSE_DEFAULTS = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, s: 1, explode: 0, slide: 0, step: 0, callA: 0, callB: 0, heat: 0.5, shake: 0, ground: 0, aProd: 0, aStage: 0 };
function collectPose(P, idx, withEnd = false) {
  const out = { ...POSE_DEFAULTS };
  for (let i = 0; i <= idx; i++) {
    Object.assign(out, P[ORDER[i]]);
    if ((i < idx || withEnd) && P[ORDER[i] + 'End']) Object.assign(out, P[ORDER[i] + 'End']);
  }
  return out;
}
// Deterministic pose engine: every segment is a scroll range with a from/to pose; each frame the pose is
// computed from the scroll position alone, so jumps (nav links, flings, scrollbar drags) always land right.
let SEGS = [];
const lerpPose = (a, b, t) => { const o = {}; for (const k in b) o[k] = (a[k] ?? b[k]) + (b[k] - (a[k] ?? b[k])) * t; return o; };
function buildChoreography(P) {
  const segs = [];
  const add = (trigger, start, end, from, to, ease) => {
    const st = ScrollTrigger.create({ trigger, start, end, invalidateOnRefresh: true });
    segs.push({ st, from: { ...from }, to: { ...from, ...to }, ease: gsap.parseEase(ease) });
  };
  for (let i = 1; i < ORDER.length; i++) {
    add('#' + ORDER[i], 'top 80%', 'top 20%', collectPose(P, i - 1, true), P[ORDER[i]], EASE[ORDER[i]] || 'power2.inOut');
    const range = INNER[ORDER[i]];
    if (range) add('#' + ORDER[i], range.start, range.end, collectPose(P, i), P[ORDER[i] + 'End'], 'none');
  }
  SEGS = segs;
  Object.assign(S, collectPose(P, 0));
  SEGS.base = collectPose(P, 0);
  return () => { SEGS = []; };
}
function applyPose(y) {
  if (!SEGS.length) return;
  let pose = SEGS.base;
  for (const g of SEGS) {
    if (y < g.st.start) break;
    const span = Math.max(1, g.st.end - g.st.start);
    pose = lerpPose(g.from, g.to, g.ease(Math.min(1, (y - g.st.start) / span)));
  }
  Object.assign(S, pose);
}

// ---------------------------------------------------------------- callouts (igloo-style instrument labels)
const CALLOUTS = [
  { a: 'fins', g: 'A', step: [0, 2.2], t: 'Fin crown heatsink', d: 'Passive · 35 W TDP' },
  { a: 'cpu', g: 'A', step: [0, 0.9], t: 'Intel® Core™ i9-14900T', d: '24C / 32T · 5.5 GHz' },
  { a: 'dimm', g: 'A', step: [0.9, 1.7], t: 'DDR5 SO-DIMM', d: 'Up to 48 GB' },
  { a: 'm2', g: 'A', step: [0.9, 1.7], t: '3× M.2', d: 'NVMe · Wi-Fi 6E · 5G' },
  { a: 'tray', g: 'A', step: [0.9, 2.2], t: 'Hot-swap 2.5″ bay', d: 'RAID 0 / 1 / 5' },
  { a: 'edge', g: 'A', step: [1.6, 2.2], t: 'EDGEBoost I/O', d: '4× M12 PoE module' },
  { a: 'dp', g: 'B', t: '4× DisplayPort', d: 'Independent displays' },
  { a: 'lan', g: 'B', t: '2× 2.5GbE', d: 'Intel I226 · TSN' },
  { a: 'com', g: 'B', t: '3× COM', d: 'RS-232/422/485' },
  { a: 'dc', g: 'B', t: '9–48 VDC', d: 'Ignition control' },
  { a: 'dio', g: 'B', t: '8 DI / 8 DO', d: 'Isolated' },
];
const calloutLayer = $('.callouts');
const svgNS = 'http://www.w3.org/2000/svg';
const lines = document.createElementNS(svgNS, 'svg');
lines.setAttribute('class', 'callout-lines');
calloutLayer.appendChild(lines);
CALLOUTS.forEach((c) => {
  const el = document.createElement('div');
  el.className = 'callout';
  el.innerHTML = `<span class="callout__txt">${c.t}<small>${c.d}</small></span>`;
  calloutLayer.appendChild(el);
  c.el = el;
  c.path = document.createElementNS(svgNS, 'path');
  c.dot = document.createElementNS(svgNS, 'rect');
  c.dot.setAttribute('width', 8); c.dot.setAttribute('height', 8); c.dot.setAttribute('rx', 2);
  lines.append(c.path, c.dot);
});
const tmpV = new THREE.Vector3();
const centerV = new THREE.Vector3();
// labels sit in two columns beside the unit; collisions are pushed apart and joined to their anchor with an elbow line
function updateCallouts(w, h, cx) {
  const live = [];
  for (const c of CALLOUTS) {
    let vis = c.g === 'A' ? S.callA : S.callB;
    if (c.step) vis *= S.step >= c.step[0] && S.step <= c.step[1] ? 1 : 0;
    if (c.g === 'A' && S.explode < 0.3 && c.a !== 'fins') vis = 0;
    if (c.g === 'B' && w < 900) vis = 0;
    const on = vis > 0.995;
    if (c.on !== on) {
      c.el.style.opacity = on ? 1 : 0; c.path.style.opacity = on ? 1 : 0; c.dot.style.opacity = on ? 1 : 0; c.on = on;
    }
    if (!on) continue;
    tmpV.copy(rco.anchors[c.a]);
    rco.body.localToWorld(tmpV).project(camera);
    c.ax = (tmpV.x * 0.5 + 0.5) * w; c.ay = (-tmpV.y * 0.5 + 0.5) * h;
    c.w = c.w || c.el.offsetWidth; c.h = c.h || c.el.offsetHeight;
    live.push(c);
  }
  const gap = 8, reach = Math.min(80, w * 0.05);
  for (const side of [-1, 1]) {
    const group = live.filter((c) => (side < 0 ? c.ax < cx : c.ax >= cx)).sort((a, b) => a.ay - b.ay);
    let floor = 72;
    for (const c of group) {
      c.ly = Math.max(c.ay - c.h / 2, floor);
      c.ly = Math.min(c.ly, h - c.h - 72);
      floor = c.ly + c.h + gap;
    }
    // push back up if the column ran into the bottom edge
    for (let i = group.length - 2; i >= 0; i--) group[i].ly = Math.min(group[i].ly, group[i + 1].ly - group[i].h - gap);
    const colX = side < 0 ? Math.min(...group.map((c) => c.ax)) - reach : Math.max(...group.map((c) => c.ax)) + reach;
    for (const c of group) {
      const lx = side < 0 ? Math.max(16, colX - c.w) : Math.min(w - c.w - 16, colX);
      const edge = side < 0 ? lx + c.w : lx;
      const my = c.ly + c.h / 2;
      const elbow = edge - side * 16;
      c.el.style.transform = `translate3d(${lx}px, ${c.ly}px, 0)`;
      c.path.setAttribute('d', `M${c.ax},${c.ay} L${elbow},${my} L${edge},${my}`);
      c.dot.setAttribute('x', c.ax - 4); c.dot.setAttribute('y', c.ay - 4);
    }
  }
}

// ---------------------------------------------------------------- resize / render loop
let W = innerWidth, H = innerHeight;
// desktop poses were composed at 16:10; keep the same screen composition on 4:3 laptops and ultrawides
const fit = { kx: 1, ks: 1 };
function resize() {
  W = innerWidth; H = innerHeight;
  const a = (W / H) / 1.6;
  fit.kx = W > 900 ? Math.min(1.3, Math.max(0.7, a)) : 1;
  fit.ks = W > 900 ? Math.min(1.1, Math.max(0.78, Math.sqrt(a))) : Math.min(1.25, Math.max(0.9, W / 430));
  renderer.setSize(W, H, false);
  camera.aspect = W / H;
  camera.updateProjectionMatrix();
  bgMat.uniforms.uAspect.value = W / H;
}
addEventListener('resize', resize);
resize();

const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
addEventListener('pointermove', (e) => { pointer.tx = e.clientX / W * 2 - 1; pointer.ty = e.clientY / H * 2 - 1; });

const hud = { rot: $('.hud__rot'), exp: $('.hud__exp'), temp: $('.hud__temp'), pct: $('.hud__pct'), bar: $('.hud__progress i'), sec: $('.hud__sec') || {}, name: $('.hud__name') || {} };
const meter = $('.anatomy__meter b');
const coolC = new THREE.Color(0x8fc2ee), hotC = new THREE.Color(0xff7a3a), warmC = new THREE.Color(0xffd2b0);
let vel = 0;
const IE = { v: 1 }; // welcome: the unit arrives in parts and assembles itself
const aV = { x: 0, y: 0 };
let prodSlot, stageSlot;
function anchorWorld(el, out) {
  const r = el.getBoundingClientRect();
  out.x = ((r.left + r.width / 2) / W - 0.5) * VIEW_H * (W / H);
  out.y = (0.5 - (r.top + r.height / 2) / H) * VIEW_H;
}
const t0 = performance.now();

function tick() {
  const t = (performance.now() - t0) / 1000;
  if (rco) {
    applyPose(lenis ? lenis.scroll : window.scrollY);
    pointer.x += (pointer.tx - pointer.x) * 0.05;
    pointer.y += (pointer.ty - pointer.y) * 0.05;
    const v = lenis ? lenis.velocity : 0;
    vel += (v - vel) * 0.1;
    const idle = reduced ? 0 : 1;
    const shake = reduced ? 0 : S.shake * 0.006;
    const r = rco.root;
    // anchored poses follow a real element on the page, so the unit scrolls with its slot
    let px = S.x * fit.kx, py = S.y;
    if (S.aProd > 0.001) { anchorWorld(prodSlot, aV); px += (aV.x - px) * S.aProd; py += (aV.y - py) * S.aProd; }
    if (S.aStage > 0.001) { anchorWorld(stageSlot, aV); px += (aV.x - px) * S.aStage; py += (aV.y - py) * S.aStage; }
    r.position.set(
      px + (Math.random() - 0.5) * shake,
      py + (Math.random() - 0.5) * shake + (1 - S.intro) * -3.5,
      S.z,
    );
    r.rotation.set(
      S.rx + pointer.y * 0.05 * idle + THREE.MathUtils.clamp(vel * 0.003, -0.15, 0.15),
      S.ry + pointer.x * 0.08 * idle + (1 - S.intro) * 1.8,
      S.rz + (Math.random() - 0.5) * shake * 2,
    );
    r.scale.setScalar(S.s * fit.ks);
    rco.setExplode(Math.max(S.explode, IE.v), Math.max(S.slide, IE.v));

    shadow.position.set(px, py - (0.42 + 0.35 * (1 - S.ground)) * S.s, -0.2);
    shadow.scale.setScalar(S.s * fit.ks * (1 + (1 - S.ground) * 0.25));
    shadow.material.opacity = (0.45 + S.ground * 0.4) * S.intro;

    // thermal sweep for the environment section (cold → hot) on the rims and the backdrop
    const cold = Math.max(0, 0.5 - S.heat) * 2, hot = Math.max(0, S.heat - 0.5) * 2;
    rimWarm.color.copy(warmC).lerp(hotC, hot);
    rimWarm.intensity = 8 + hot * 30;
    rimCool.color.setRGB(1, 1, 1).lerp(coolC, cold);
    rimCool.intensity = 4 + cold * 26;
    const warmMix = S.shake > 0.5 ? hot : 0;
    bgMat.uniforms.uTop.value.copy(bgBase.top).lerp(WARM[0], warmMix);
    bgMat.uniforms.uBot.value.copy(bgBase.bot).lerp(WARM[1], warmMix);

    rco.body.getWorldPosition(centerV).project(camera);
    const sx = centerV.x * 0.5 + 0.5, sy = centerV.y * 0.5 + 0.5;
    bgMat.uniforms.uSpot.value.lerp(new THREE.Vector2(THREE.MathUtils.clamp(sx, -0.2, 1.2), THREE.MathUtils.clamp(sy, -0.2, 1.2)), 0.08);

    const deg = ((THREE.MathUtils.radToDeg(r.rotation.y) % 360) + 360) % 360;
    hud.rot.textContent = deg.toFixed(1).padStart(5, '0');
    hud.exp.textContent = Math.round(S.explode * 100);
    hud.temp.textContent = Math.round(S.shake > 0.5 ? -25 + S.heat * 95 : 25);
    if (meter) meter.style.transform = `scaleX(${S.explode * 0.5 + S.slide * 0.5})`;
    updateCallouts(W, H, sx * W);
  }
  bgMat.uniforms.uTime.value = t;
  bgMat.uniforms.uScroll.value = (window.scrollY / H) * 0.12;
  renderer.clear();
  renderer.render(bgScene, bgCam);
  renderer.render(scene, camera);
}

// ---------------------------------------------------------------- text motion
function splitWords(el) {
  const out = [];
  [...el.childNodes].forEach((n) => {
    if (n.nodeType === 3) {
      const frag = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
        const w = document.createElement('span'); w.className = 'w';
        const i = document.createElement('span'); i.textContent = part;
        w.appendChild(i); frag.appendChild(w); out.push(i);
      });
      n.replaceWith(frag);
    }
  });
  return out;
}

function setupText() {
  gsap.set('.hero-in', { opacity: 0, y: 14 });
  // headings: words rise out of a mask (ngrave cadence, quicker)
  $$('.split').forEach((el) => {
    const words = splitWords(el);
    gsap.set(words, { yPercent: 110 });
    const play = () => gsap.to(words, { yPercent: 0, duration: reduced ? 0 : 0.8, stagger: 0.05, ease: 'expo.out' });
    if (el.closest('#hero')) el._play = play;
    else ScrollTrigger.create({ trigger: el, start: el.dataset.revealAt || 'top 85%', once: true, onEnter: play });
  });
  // statement words light up as you scroll (terminal-industries / annnimate word stream)
  $$('.scrub-words').forEach((el) => {
    el.innerHTML = el.textContent.trim().split(/\s+/).map((w) => `<span class="sw">${w}</span>`).join(' ');
    gsap.to($$('.sw', el), {
      opacity: 1, stagger: 0.1, ease: 'none',
      scrollTrigger: { trigger: el, start: 'top 80%', end: 'bottom 45%', scrub: true },
    });
  });
  $$('.reveal').forEach((el) => {
    if (el.closest('#hero')) return;
    gsap.from(el, { y: 12, opacity: 0, duration: 0.5, ease: 'power3.out', scrollTrigger: { trigger: el, start: el.dataset.revealAt || 'top 88%', once: true } });
  });
  $$('.reveal-list').forEach((el) => {
    gsap.from(el.children, { y: 12, opacity: 0, duration: 0.5, stagger: 0.05, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 85%', once: true } });
  });
  // number ticker (Magic UI pattern)
  $$('[data-count]').forEach((b) => {
    const end = +b.dataset.count;
    const o = { v: 0 };
    ScrollTrigger.create({ trigger: b, start: 'top 85%', once: true, onEnter: () => gsap.to(o, { v: end, duration: 1.6, ease: 'expo.out', onUpdate: () => { b.textContent = Math.round(o.v); } }) });
  });
}

// ---------------------------------------------------------------- products: data → horizontal gallery
function buildProducts() {
  const track = $('.hscroll__track');
  const idx = $('.fam-index');
  FAMILIES.forEach((f, fi) => {
    idx.insertAdjacentHTML('beforeend', `<li><b>${String(fi + 1).padStart(2, '0')}</b>${f.name} · ${f.items.length}</li>`);
    track.insertAdjacentHTML('beforeend', `
      <div class="hpanel hfam" data-fam="${f.name}">
        <span class="mono hfam__n">Family ${fi + 1} of ${FAMILIES.length}</span>
        <div><h3>${f.name}</h3><p>${f.blurb}</p></div>
      </div>`);
    f.items.forEach((p) => track.insertAdjacentHTML('beforeend', `
      <article class="hpanel pcard" data-fam="${f.name}">
        <div class="pcard__media"><span class="pcard__tag mono">${p.kind}</span><img src="/media/premio/${p.id}.webp" alt="${p.name}" loading="lazy" decoding="async" /></div>
        <div class="pcard__body">
          <h4>${p.name}</h4><p>${p.spec}</p>
          <div class="pcard__actions">
            ${p.sf ? `<button class="btn btn--sm" type="button" data-sf="${p.sf}" data-title="${p.name}">View in 3D</button>` : ''}
            <a class="btn btn--sm btn--ghost" href="#contact" data-enquire="${p.name}">Enquire</a>
          </div>
        </div>
      </article>`));
  });

  // 3D card tilt (Aceternity "3D card" pattern), kept to a few degrees
  if (!reduced) $$('.pcard__media').forEach((m) => {
    const card = m.closest('.pcard');
    m.addEventListener('pointermove', (e) => {
      const r = m.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
      gsap.to(card, { rotateY: px * 6, rotateX: -py * 5, transformPerspective: 900, duration: 0.4, ease: 'power2.out', overwrite: 'auto' });
    });
    m.addEventListener('pointerleave', () => gsap.to(card, { rotateY: 0, rotateX: 0, duration: 0.5, ease: 'power2.out', overwrite: 'auto' }));
  });

  // Sketchfab viewer for the manufacturer's official models
  const viewer = $('.viewer'), frame = $('.viewer__frame'), title = $('.viewer__title');
  const close = () => { viewer.hidden = true; frame.innerHTML = ''; lenis?.start(); };
  track.addEventListener('click', (e) => {
    const b = e.target.closest('[data-sf]');
    if (!b) return;
    title.textContent = `${b.dataset.title} · 3D model by Premio / C&T Solution`;
    frame.innerHTML = `<iframe title="${b.dataset.title} 3D model" allow="autoplay; fullscreen; xr-spatial-tracking"
      src="https://sketchfab.com/models/${b.dataset.sf}/embed?autostart=1&preload=1&ui_theme=dark&ui_infos=0&ui_watermark=0&ui_hint=0&ui_help=0&ui_settings=0&ui_vr=0&ui_ar=0&dnt=1"></iframe>`;
    viewer.hidden = false;
    lenis?.stop();
    $('.viewer__close').focus();
  });
  $('.viewer__close').addEventListener('click', close);
  viewer.addEventListener('click', (e) => { if (e.target === viewer) close(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !viewer.hidden) close(); });
}

function setupProducts() {
  const sec = $('#products'), track = $('.hscroll__track');
  const setH = () => { sec.style.height = `${innerHeight + splitLen() + holdLen() + trackDist() * TRAVEL}px`; };
  setH();
  ScrollTrigger.addEventListener('refreshInit', setH);

  // annnimate "Split Reveal": the cover image parts down the middle, then gets out of the way
  gsap.timeline({ scrollTrigger: { trigger: sec, start: 'top top', end: () => `+=${splitLen() * 0.85}`, scrub: true, invalidateOnRefresh: true } })
    .fromTo('.split-cover__half img', { scale: 1.12 }, { scale: 1, ease: 'none', duration: 1 }, 0)
    .to('.split-cover__half--l', { xPercent: -101, ease: 'power3.inOut', duration: 1 }, 0)
    .to('.split-cover__half--r', { xPercent: 101, ease: 'power3.inOut', duration: 1 }, 0)
    .to('.split-cover__title', { opacity: 0, y: -32, ease: 'power2.in', duration: 0.35 }, 0)
    .set('.split-cover', { autoAlpha: 0 }, 1);

  // oryzo-style horizontal travel, scrubbed by vertical scroll
  const fams = $$('.hpanel[data-fam]', track);
  const famLabel = $('.hscroll__fam'), famBar = $('.hscroll__meter b');
  const travel = gsap.to(track, {
    x: () => -trackDist(), ease: 'none',
    scrollTrigger: {
      trigger: sec, start: () => `top+=${splitLen() + holdLen()} top`, end: 'bottom bottom', scrub: true, invalidateOnRefresh: true,
      onUpdate: (st) => {
        famBar.style.transform = `scaleX(${st.progress})`;
        const mid = innerWidth * 0.5;
        const cur = fams.find((el) => { const r = el.getBoundingClientRect(); return r.left <= mid && r.right >= mid; });
        if (cur && famLabel.textContent !== cur.dataset.fam) famLabel.textContent = cur.dataset.fam;
      },
    },
  });
  // cards rise into place as they slide in from the right; product shots drift slightly against the travel
  $$('.pcard, .hfam', track).forEach((el) => {
    const img = $('.pcard__media img', el);
    if (el.getBoundingClientRect().left > innerWidth * 0.9) {  // cards already on screen when the gallery opens stay put
      gsap.fromTo(el, { y: 48, opacity: 0 }, {
        y: 0, opacity: 1, ease: 'power2.out',
        scrollTrigger: { trigger: el, containerAnimation: travel, start: 'left 98%', end: 'left 70%', scrub: true },
      });
    }
    if (img) gsap.fromTo(img, { xPercent: 10 }, { xPercent: -10, ease: 'none', scrollTrigger: { trigger: el, containerAnimation: travel, start: 'left right', end: 'right left', scrub: true } });
  });
}

// ---------------------------------------------------------------- industries: annnimate "Section Stack" + shape reveal
function setupStack() {
  const cards = $$('.stack__card');
  cards.forEach((c, i) => {
    const frame = $('.stack__frame', c), img = $('img', c), dim = $('.stack__dim', c);
    const body = $$('.stack__body > *', c);
    // the frame opens from an inset rounded window to full size as it rises
    gsap.fromTo(frame, { clipPath: 'inset(8% 6% 0% 6% round 32px)' }, {
      clipPath: 'inset(0% 0% 0% 0% round 20px)', ease: 'none',
      scrollTrigger: { trigger: c, start: 'top bottom', end: 'top top', scrub: true },
    });
    // the photo drifts slower than the page
    gsap.fromTo(img, { yPercent: -6 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: c, start: 'top bottom', end: () => `+=${innerHeight * 2}`, scrub: true } });
    gsap.fromTo(body, { y: 32, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.08, ease: 'power3.out', scrollTrigger: { trigger: c, start: 'top 45%', toggleActions: 'play none none reverse' } });
    if (i === cards.length - 1) return;
    // the next panel slides over: this one settles back and dims
    const next = cards[i + 1];
    gsap.to(frame, { scale: 0.93, ease: 'none', scrollTrigger: { trigger: next, start: 'top bottom', end: 'top top', scrub: true } });
    gsap.to(dim, { opacity: 0.55, ease: 'none', scrollTrigger: { trigger: next, start: 'top bottom', end: 'top top', scrub: true } });
  });
}

// ---------------------------------------------------------------- footer: content rises from a mask, wordmark lifts letter by letter
function setupFooter() {
  const word = $('.foot__word span');
  word.innerHTML = word.textContent.split('').map((ch) => `<i style="display:inline-block;font-style:normal">${ch}</i>`).join('');
  gsap.set(word, { yPercent: 0 });
  gsap.fromTo('.foot__inner', { yPercent: -18 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.foot', start: 'top bottom', end: 'bottom bottom', scrub: true } });
  gsap.fromTo($$('i', word), { yPercent: 105 }, { yPercent: 0, ease: 'power2.out', stagger: 0.04, scrollTrigger: { trigger: '.foot', start: 'top 45%', end: 'bottom bottom', scrub: true } });
}

function setupSections() {
  const steps = $$('.step');
  ScrollTrigger.create({
    trigger: '#anatomy', start: 'top top', end: 'bottom bottom',
    onUpdate: (st) => {
      const i = Math.min(steps.length - 1, Math.floor(st.progress * steps.length * 0.999));
      steps.forEach((s, k) => s.classList.toggle('is-active', k === i));
    },
  });
  // backdrop colour shift + HUD readout per section
  ORDER.forEach((id) => {
    const sec = $('#' + id);
    ScrollTrigger.create({
      trigger: sec, start: 'top 55%', end: 'bottom 55%',
      onToggle: (st) => {
        if (!st.isActive) return;
        shiftBackdrop(id);
        hud.sec.textContent = sec.dataset.sec; hud.name.textContent = sec.dataset.name;
      },
    });
  });
  // instrument HUD belongs to the single-unit chapters; it steps aside from the gallery onwards
  const hudEl = $('.hud');
  ScrollTrigger.create({ trigger: '#hero', start: 'top bottom', end: 'bottom 60%', toggleClass: { targets: hudEl, className: 'is-hidden' } });
  ScrollTrigger.create({ trigger: '#products', start: 'top 70%', end: '+=100000', toggleClass: { targets: hudEl, className: 'is-hidden' } });
  // hero copy lifts and fades as the page moves on, so the unit never crosses live text
  gsap.to('#hero .wrap', { y: -80, opacity: 0, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'bottom 95%', end: 'bottom 45%', scrub: true } });
  ScrollTrigger.create({ trigger: '.foot', start: 'top 40px', end: '+=100000', toggleClass: { targets: document.body, className: 'on-dark' } });
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (st) => {
    hud.pct.textContent = Math.round(st.progress * 100);
    hud.bar.style.transform = `scaleY(${st.progress})`;
  } });
  // enquiry form → mail client (static site, no backend)
  const form = $('.form');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = new FormData(form);
    const note = $('.form__note');
    if (!d.get('name') || !/^\S+@\S+\.\S+$/.test(d.get('email') || '')) { note.textContent = 'Please add your name and a valid email'; return; }
    const body = `Name: ${d.get('name')}\nCompany: ${d.get('company')}\nEmail: ${d.get('email')}\nIndustry: ${d.get('industry')}\n\n${d.get('msg')}`;
    location.href = `mailto:info@triangulumembedded.com?subject=${encodeURIComponent('Enquiry — ' + d.get('industry'))}&body=${encodeURIComponent(body)}`;
    note.textContent = 'Opening your email client';
  });
}

// ---------------------------------------------------------------- boot
async function boot() {
  const count = $('.loader__count'), bar = $('.loader__bar i'), msg = $('.loader__msg');
  const prog = { v: 0 };
  const msgs = ['Power-on self test', 'Thermal path ok', 'Rear I/O ok', 'Ready'];
  // welcome: the three faces of the Penrose mark slide together, then the wordmark rises
  gsap.timeline({ defaults: { ease: 'expo.out', duration: reduced ? 0 : 1.2 } })
    .from('.lf--r', { x: 140, y: -80, opacity: 0, svgOrigin: '640 600' }, 0)
    .from('.lf--g', { x: 60, y: 160, opacity: 0, svgOrigin: '640 600' }, 0.1)
    .from('.lf--b', { x: -160, y: -40, opacity: 0, svgOrigin: '640 600' }, 0.2)
    .from('.loader__word > *', { yPercent: 110, duration: reduced ? 0 : 0.9, stagger: 0.08 }, 0.45)
    .from('.loader__foot', { opacity: 0, y: 8, duration: reduced ? 0 : 0.6 }, 0.3);
  const counter = gsap.to(prog, {
    v: 92, duration: reduced ? 0.1 : 1.8, ease: 'power2.inOut',
    onUpdate: () => {
      count.textContent = Math.round(prog.v) + '%';
      bar.style.transform = `scaleX(${prog.v / 100})`;
      msg.textContent = msgs[Math.min(3, Math.floor(prog.v / 31))];
    },
  });

  await document.fonts.ready;
  prodSlot = $('.intro-stage'); stageSlot = $('.stage__spot');
  rco = createRCO();
  scene.add(rco.root);
  renderer.compile(scene, camera);
  buildProducts();
  setupText();
  setupProducts();

  const mm = gsap.matchMedia();
  mm.add({ desk: '(min-width: 901px)', mob: '(max-width: 900px)' }, (ctx) => {
    return buildChoreography(ctx.conditions.desk ? DESKTOP : MOBILE);
  });
  setupStack();
  setupFooter();
  setupSections();
  // render on GSAP's ticker, after Lenis and ScrollTrigger have updated, so anchored poses never trail a frame
  gsap.ticker.add(tick);
  if (import.meta.env.DEV) window.__tri = { S, get segs() { return SEGS; }, get model() { return rco.root; }, camera };

  await counter;
  await gsap.to(prog, { v: 100, duration: 0.3, onUpdate: () => { count.textContent = Math.round(prog.v) + '%'; bar.style.transform = `scaleX(${prog.v / 100})`; } });
  msg.textContent = 'Ready';

  // the welcome panel lifts away; the unit flies in exploded and assembles while the headline rises
  const loader = $('.loader');
  const D = reduced ? 0.01 : 1;
  const tl = gsap.timeline({ defaults: { ease: 'expo.inOut' } });
  tl.to('.loader__inner', { y: -24, opacity: 0, duration: 0.5 * D, ease: 'power2.in' })
    .to('.loader__foot', { opacity: 0, duration: 0.3 * D, ease: 'power2.in' }, '<')
    .to(loader, { yPercent: -100, duration: 1.1 * D }, '-=0.15')
    .add(() => { loader.remove(); document.body.classList.remove('is-loading'); lenis?.start(); })
    .to(S, { intro: 1, duration: 2.2 * D, ease: 'expo.out' }, '-=0.85')
    .to(IE, { v: 0, duration: 1.9 * D, ease: 'power3.inOut' }, '-=1.7')
    .add(() => $('.hero__title')._play?.(), '-=2.2')
    .to('.hero-in', { opacity: 1, y: 0, duration: 0.6 * D, stagger: 0.06, ease: 'power3.out' }, '-=1.7');
  ScrollTrigger.refresh();
}
boot();
