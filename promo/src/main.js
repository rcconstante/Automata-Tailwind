// Statecraft promotional film — Lemo-Opuscar page contract: window.DUR, window.render(t), window.TEXTS(t), window.EV, window.READY.
import * as THREE from 'three';
import { makeWorld } from './world.js';
import { makePost } from './post.js';
import { setAniso, loadAll } from './kit.js';
import { Chapter } from './type.js';
import { makeWarp, clamp, seg, vnoise } from './util.js';
import { makeStage } from './stage.js';
import { makeCursor } from './cursor.js';

import hook from './scenes/hook.js';
import landing from './scenes/landing.js';
import regex from './scenes/regex.js';
import animate from './scenes/animate.js';
import pda from './scenes/pda.js';
import toolkit from './scenes/toolkit.js';
import cta from './scenes/cta.js';

const MODULES = { hook, landing, regex, animate, pda, toolkit, cta };
const Q = new URLSearchParams(location.search);
const FPS = 30, SHUTTER = .45;

const [TL, A] = await Promise.all([
  fetch('timeline/timeline.json').then(r => r.json()),
  fetch('assets/web/anchors.json').then(r => r.json()),
]);

await Promise.all([
  document.fonts.load('700 120px Geist'),
  document.fonts.load('600 24px Geist'),
  document.fonts.load('500 28px "Geist Mono"'),
  document.fonts.load('520 50px Geist'),
]);

if (innerWidth !== 1920) document.body.style.zoom = String(innerWidth / 1920);
const world = makeWorld();
const { renderer, scene, camera } = world;
setAniso(world.ANISO);

let acc = 0;
const SC = TL.scenes.map(cfg => {
  const s = { cfg, mod: MODULES[cfg.id], start: acc, end: acc + cfg.duration };
  acc += cfg.duration;
  return s;
});
const DUR = acc;
window.DUR = DUR;

const STATES = [
  'landing',
  'studio-home',
  'studio-regex-dfa',
  'studio-regex-nfa',
  'studio-regex-enfa',
  'trace-0',
  'trace-1',
  'trace-2',
  'trace-accept',
  'pda-dark',
  'pda-tests',
  'studio-convert',
  'studio-export',
  'studio-share',
];

const web = n => `assets/web/${n}.jpg`;
const urls = new Set([
  ...STATES.map(web),
  'assets/brand/brand-icon-light.png',
  'assets/brand/brand-icon-dark.png',
  'assets/brand/brand-logo-light.png',
]);
const T = await loadAll([...urls]);

const fx = { flash: 0, flashCol: [1, 1, 1], dark: 0 };
const ctx = { THREE, scene, world, T, camera, fx, A, web };
ctx.stage = makeStage(ctx, Object.fromEntries(STATES.map(n => [n, web(n)])));
const cursor = makeCursor(camera, ctx.stage);

for (const s of SC) {
  s.warp = makeWarp(s.mod.design, s.cfg);
  s.inst = await s.mod.build({ ...ctx, cfg: s.cfg, text: s.cfg.text });
  s.d = t => s.warp(t - s.start);
}

const post = makePost(renderer, scene, camera, 1920, 1080);
post.accum.N = +(Q.get('n') || 4);
const chapter = new Chapter();
const fadeEl = document.getElementById('fade');

const active = (s, t) => t >= s.start - (s.mod.pre ?? 0) && t < s.end + (s.mod.post ?? 0);
const owner = t => SC.find(s => t >= s.start && t < s.end) || SC[SC.length - 1];
const S = ctx.stage;

function applyAt(t, jx = 0, jy = 0) {
  fx.flash = 0; fx.dark = 0;
  const own = owner(t);
  const c = own.inst.camera(own.d(t));
  const n = k => vnoise(t * .6 + k * 13.1) - .5;
  camera.position.copy(c.pos).add(new THREE.Vector3(n(1), n(2), n(3)).multiplyScalar(.008 * c.pos.distanceTo(c.tgt) / 5));
  camera.fov = c.fov; camera.up.set(0, 1, 0); camera.lookAt(c.tgt); camera.rotateZ(c.roll || 0);
  camera.setViewOffset(1920, 1080, jx, jy, 1920, 1080);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();

  for (const s of SC) {
    const on = active(s, t);
    s.inst.group.visible = on;
    if (on) s.inst.update(s.d(t), t);
  }

  S.group.visible = !!own.inst.stage;
  if (own.inst.stage) own.inst.stage(own.d(t), S);

  world.ambience(t, fx.dark);
  const fp = c.tgt.clone().applyMatrix4(camera.matrixWorldInverse);
  post.dof.focus = Math.max(.3, -fp.z) * 1.02;
  post.dof.aper = 3.5 * (c.aper ?? 1);
  post.dof.maxCoc = 7;
  post.dof.maxFg = 4.5;
  const g = post.grade.uniforms;
  g.flash.value = clamp(fx.flash);
  g.flashCol.value.set(...fx.flashCol);
  g.vig.value = .05 + .07 * fx.dark;
  g.contrast.value = .03;
  g.sat.value = 1.04;
  post.bloom.strength = .12 + .06 * fx.dark;
  post.bloom.threshold = 1.0;
  return c;
}

const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
let TC = 0, SH = SHUTTER;
const q0 = new THREE.Quaternion(), p0 = new THREE.Vector3();
function shutterAt(t) {
  const h = .02; const c0 = applyAt(t - h); q0.copy(camera.quaternion); p0.copy(camera.position); const d0 = c0.pos.distanceTo(c0.tgt);
  applyAt(t + h); const ang = q0.angleTo(camera.quaternion) + camera.position.distanceTo(p0) / Math.max(.3, d0);
  const pxPerSec = ang / (2 * h) * 1080 / (camera.fov * Math.PI / 180);
  return Math.max(.03, Math.min(SHUTTER, 10 * FPS / Math.max(1, pxPerSec)));
}
post.accum.setSub = (i, n) => applyAt(TC + ((i + .5) / n - .5) * SH / FPS, halton(i + 1, 2) - .5, halton(i + 1, 3) - .5);

function overlay(t) {
  for (const s of SC) s.inst.type?.(s.d(t), t, active(s, t));
  const own = owner(t), d = own.d(t), cfg = own.cfg;

  // Project animated cursor cleanly for current scene using final camera projection
  if (own.inst.cursorKeys) {
    cursor.apply(d, own.inst.cursorKeys);
  } else {
    cursor.hide();
  }

  if (cfg.chapter) {
    const D = own.mod.design.duration;
    const show = Math.min(seg(d, .35, .9), 1 - seg(d, D - .65, D - .2));
    chapter.set(cfg.chapter, cfg.name, (t - own.start) / cfg.duration, show, fx.dark > .4);
  } else {
    chapter.set('', '', 0, 0, false);
  }
  fadeEl.style.opacity = clamp((t - (DUR - (TL.fadeOut ?? .9))) / (TL.fadeOut ?? .9));
}

window.render = async t => {
  TC = t;
  applyAt(t);
  SH = shutterAt(t);
  post.composer.render();
  // Ensure exact center-frame camera matrix before projecting DOM cursor over WebGL
  applyAt(t);
  overlay(t);
};

window.TEXTS = t => {
  applyAt(t);
  overlay(t);
  const out = [];
  for (const s of SC) for (const it of (s.inst.titles || [])) if (it.visible) for (const p of it.pieces(it.t, it.w)) out.push({ ...p, id: s.cfg.id + ':' + p.id });
  return out;
};

const unwarp = (s, dt) => {
  let a = -10, b = s.cfg.duration + 10;
  for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (s.warp(m) < dt) a = m; else b = m; }
  return (a + b) / 2;
};

window.EV = [
  ...SC.flatMap(s => (s.cfg.events || []).map(e => ({ t: +(s.start + e.at).toFixed(3), type: 'event', name: s.cfg.id + '.' + e.id, note: e.note }))),
  ...SC.flatMap(s => (s.inst.cues || []).map(([dt, type, o = {}]) => {
    const t = s.start + unwarp(s, dt);
    const k = o.d ? (s.start + unwarp(s, dt + o.d)) - t : undefined;
    return { t: +t.toFixed(3), type, scene: s.cfg.id, ...o, ...(k ? { d: +k.toFixed(3) } : {}) };
  })),
].filter(e => e.t >= 0 && e.t < DUR).sort((a, b) => a.t - b.t);

applyAt(0);
renderer.compile(scene, camera);
window.READY = true;
