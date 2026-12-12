// Persistent 3D browser stage + 3D layered Statecraft emblem.
import * as THREE from 'three';
import { browser, screenMat, dropShadow } from './kit.js';
import { V, clamp } from './util.js';

export const PANEL_W = 5.35;
export const STAGE_CAM = { pos: [0, .1, 7.3], tgt: [0, 0, 0], fov: 32 };

// Layered 3D Statecraft emblem built from the generated transparent brand-icon PNG
export function logo3d(T, size = 1.25) {
  const g = new THREE.Group();
  const tex = T['assets/brand/brand-icon-light.png'];
  const geo = new THREE.PlaneGeometry(size, size);
  for (let i = 7; i >= 0; i--) {
    const m = new THREE.Mesh(
      geo,
      new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        color: i ? new THREE.Color('#334155').lerp(new THREE.Color('#0f172a'), i / 7) : '#ffffff',
        toneMapped: false,
        depthWrite: i === 0,
      })
    );
    m.position.z = -i * size * .012;
    g.add(m);
  }
  const sh = dropShadow(size, size, .22, .9);
  sh.position.set(0, -size * .08, -size * .14);
  g.add(sh);
  g.userData = { w: size, h: size };
  return g;
}

export function makeStage(ctx, states) {
  const { T } = ctx;
  const group = new THREE.Group(); ctx.scene.add(group);
  const first = T[states[Object.keys(states)[0]]];
  const panel = browser(first, { w: PANEL_W, label: 'statecraft.app', shadow: .28, radius: .06 });
  const shot = panel.userData.shot;
  const over = new THREE.Mesh(shot.geometry, screenMat(null, { transparent: true, depthWrite: false }));
  over.position.copy(shot.position); over.position.z += .002;
  panel.add(over);
  group.add(panel);

  const tex = {};
  for (const [k, url] of Object.entries(states)) tex[k] = T[url];

  const W = PANEL_W, H = panel.userData.h, SH = panel.userData.sh, CH = panel.userData.ch;

  function show(a, b = null, k = 0, darkChrome = false) {
    if (shot.material.map !== tex[a]) { shot.material.map = tex[a]; shot.material.needsUpdate = true; }
    const ob = b && k > 0;
    if (ob && over.material.map !== tex[b]) { over.material.map = tex[b]; over.material.needsUpdate = true; }
    over.visible = !!ob;
    over.material.opacity = ob ? clamp(k) : 0;
    panel.userData.setDarkChrome(darkChrome);
  }

  // Normalized screenshot point (u, v in 0..1, top-left origin) -> panel local 3D point
  const local = (u, v) => V((u - .5) * W, (.5 - v) * SH - CH / 2, .012);
  const at = (u, v) => panel.localToWorld(local(u, v));

  return { group, panel, show, at, local, W, H, SH, CH, tex };
}
