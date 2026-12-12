// Shared helpers for Statecraft product scenes: panel poses, region camera focus, DOM chips.
import * as THREE from 'three';
import { V, lerp, eio, seg } from '../util.js';
import { fade } from '../kit.js';
import { STAGE_CAM } from '../stage.js';

export { STAGE_CAM };
export const STAGE = { pos: V(...STAGE_CAM.pos), tgt: V(...STAGE_CAM.tgt) };

// Named 3D poses for the persistent browser panel: [x, y, z, rotY, scale]
export const POSE = {
  center: [0, 0, 0, 0, 1.0],
  under: [0, -.46, 0, 0, .82],
  right: [.85, -.12, 0, -.12, .92],
  left: [-.75, -.1, -.15, .11, .92],
  darkHero: [0, -.18, 0, .04, .95],
  low: [0, -4.4, 0, 0, 1.0],
};

export const mixPose = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));

export function placePanel(S, p, op = 1) {
  S.panel.position.set(p[0], p[1], p[2]);
  S.panel.rotation.set(0, p[3], 0);
  S.panel.scale.setScalar(p[4]);
  fade(S.panel, op);
}

export function regionWorld(S, p, u, v) {
  const l = S.local(u, v).multiplyScalar(p[4]);
  l.applyAxisAngle(V(0, 1, 0), p[3]);
  return l.add(V(p[0], p[1], p[2]));
}

export function focusCam(S, p, u, v, dist, fov = 30) {
  const tgt = regionWorld(S, p, u, v);
  const n = V(Math.sin(p[3]), 0, Math.cos(p[3]));
  return { pos: tgt.clone().addScaledVector(n, dist), tgt, fov };
}

export function blendCam(a, b, k) {
  return {
    pos: a.pos.clone().lerp(b.pos, k),
    tgt: a.tgt.clone().lerp(b.tgt, k),
    fov: lerp(a.fov, b.fov, k),
  };
}

export class Chips {
  constructor(labels, x, y, { gap = 12, dark = false } = {}) {
    this.el = document.createElement('div');
    this.el.className = 'blk';
    this.el.style.left = x + 'px';
    this.el.style.top = y + 'px';
    this.el.style.display = 'flex';
    this.el.style.gap = gap + 'px';
    this.el.style.flexWrap = 'nowrap';
    this.items = labels.map(l => {
      const c = document.createElement('div');
      c.className = 'chip' + (dark ? ' dark' : '');
      c.innerHTML = `<i></i>${l}`;
      this.el.appendChild(c);
      return c;
    });
    document.getElementById('type').appendChild(this.el);
  }
  set(t, tin, tout, step = .13) {
    const vis = t > tin - .01 && t < tout + .8;
    this.el.style.display = vis ? 'flex' : 'none';
    if (!vis) return;
    this.items.forEach((c, i) => {
      const k = eio(seg(t, tin + i * step, tin + i * step + .48));
      const o = eio(seg(t, tout + i * .05, tout + .42 + i * .05));
      c.style.opacity = k * (1 - o);
      c.style.transform = `translateY(${(1 - k) * 22 - o * 14}px) scale(${.93 + .07 * k})`;
    });
  }
}
