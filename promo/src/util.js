// Small helpers shared by every scene: easing, keyframe paths, event time-warp, seeded random.
import * as THREE from 'three';
import { clamp, lerp, seg, ss, eio, eo, ei, back, mulberry, hash, vnoise, monotone } from '/core/lib.js';
export { clamp, lerp, seg, ss, eio, eo, ei, back, mulberry, hash, vnoise, monotone };

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const TAU = Math.PI * 2;
export const eoq = t => 1 - Math.pow(1 - clamp(t), 4);
export const eoe = t => (t = clamp(t), t === 1 ? 1 : 1 - Math.pow(2, -10 * t));
export const eie = t => (t = clamp(t), t === 0 ? 0 : Math.pow(2, 10 * t - 10));
export const eioq = t => (t = clamp(t), t < .5 ? 8 * t ** 4 : 1 - Math.pow(-2 * t + 2, 4) / 2);
export const smoother = t => (t = clamp(t), t * t * t * (t * (t * 6 - 15) + 10));
export const at = (t, a, d, f = eio) => f(seg(t, a, a + d));
export const env = (t, a, b, fi = .3, fo = .3) => Math.min(seg(t, a, a + fi), 1 - seg(t, b - fo, b));

export function path(keys) {
  const n = keys.length, dim = keys[0].v.length;
  const tan = i => {
    if (keys[i].hold || n === 1) return new Array(dim).fill(0);
    const p = keys[Math.max(0, i - 1)], q = keys[Math.min(n - 1, i + 1)];
    if (p === q) return new Array(dim).fill(0);
    return q.v.map((qv, j) => (qv - p.v[j]) / (q.t - p.t));
  };
  const T = keys.map((_, i) => tan(i));
  return t => {
    if (t <= keys[0].t) return keys[0].v.slice();
    if (t >= keys[n - 1].t) return keys[n - 1].v.slice();
    let i = 0; while (t > keys[i + 1].t) i++;
    const a = keys[i], b = keys[i + 1], h = b.t - a.t, u = (t - a.t) / h, u2 = u * u, u3 = u2 * u;
    const h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = -2 * u3 + 3 * u2, h11 = u3 - u2;
    return a.v.map((av, j) => h00 * av + h10 * h * T[i][j] * .9 + h01 * b.v[j] + h11 * h * T[i + 1][j] * .9);
  };
}

export function camPath(keys) {
  const k = keys.map(([t, p, g, fov, roll = 0, o = {}]) => ({ t, v: [...p, ...g, fov, roll, o.aper ?? 1], hold: o.hold }));
  const f = path(k);
  return t => { const v = f(t); return { pos: V(v[0], v[1], v[2]), tgt: V(v[3], v[4], v[5]), fov: v[6], roll: v[7], aper: v[8] }; };
}

export function makeWarp(design, cfg) {
  const live = Object.fromEntries((cfg.events || []).map(e => [e.id, e.at]));
  const pts = [[0, 0]];
  for (const [id, dt] of Object.entries(design.events)) if (id in live) pts.push([live[id], dt]); else pts.push([dt * cfg.duration / design.duration, dt]);
  pts.push([cfg.duration, design.duration]);
  pts.sort((a, b) => a[0] - b[0]);
  const clean = [pts[0]];
  for (const p of pts.slice(1)) { const q = clean[clean.length - 1]; if (p[0] > q[0] + 1e-3 && p[1] > q[1] + 1e-3) clean.push(p); }
  const f = monotone(clean);
  const L = cfg.duration, D = design.duration;
  return lt => lt <= 0 ? lt : lt >= L ? D + (lt - L) : f(lt);
}

export const rand = seed => mulberry(seed);
