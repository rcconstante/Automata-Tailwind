// Screen-space animated cursor projected directly from 3D browser panel (u, v) coordinates!
// Stays pixel-locked to real UI buttons even during 3D camera pushes, tilts, and orbits,
// with smooth cubic motion, subtle click dip, and expanding teal click ripples.
import { clamp, lerp, seg, eio, eoq } from './util.js';

export function makeCursor(camera, stage) {
  const el = document.getElementById('cursor-el');
  const rings = [document.getElementById('click-ring-1'), document.getElementById('click-ring-2')];

  function projectUV(u, v) {
    stage.panel.updateMatrixWorld(true);
    const p = stage.at(u, v).project(camera);
    return { x: (p.x * .5 + .5) * 1920, y: (-.5 * p.y + .5) * 1080 };
  }

  function hide() {
    el.style.opacity = '0';
    for (const r of rings) r.style.opacity = '0';
  }

  /**
   * keyframes: array of { t, u, v, click?: boolean } sorted by local scene time `t`.
   * Renders cursor position, opacity fade-in/out, click dip, and radial click ripples.
   */
  function apply(d, keyframes, { fadeIn = .3, fadeOut = .3 } = {}) {
    if (!keyframes || keyframes.length === 0) { hide(); return; }
    const tStart = keyframes[0].t, tEnd = keyframes[keyframes.length - 1].t;
    if (d < tStart - .05 || d > tEnd + fadeOut + .1) { hide(); return; }

    // Interpolate normalized (u, v) cleanly across keyframes
    let u = keyframes[0].u, v = keyframes[0].v;
    if (d >= tEnd) {
      u = keyframes[keyframes.length - 1].u;
      v = keyframes[keyframes.length - 1].v;
    } else if (d > tStart) {
      let i = 0;
      while (i < keyframes.length - 2 && d > keyframes[i + 1].t) i++;
      const a = keyframes[i], b = keyframes[i + 1];
      const k = eio(seg(d, a.t, b.t));
      // Add subtle natural arc offset when gliding across the screen
      const dist = Math.hypot(b.u - a.u, b.v - a.v);
      const bow = Math.sin(k * Math.PI) * Math.min(.035, dist * .14);
      u = lerp(a.u, b.u, k);
      v = lerp(a.v, b.v, k) - bow;
    }

    const pt = projectUV(u, v);
    const op = Math.min(seg(d, tStart, tStart + fadeIn), 1 - seg(d, tEnd, tEnd + fadeOut));

    // Check active clicks for tactile cursor press scale & expanding ripples
    let pressScale = 1;
    let ringIdx = 0;
    for (const r of rings) r.style.opacity = '0';

    for (const kf of keyframes) {
      if (!kf.click) continue;
      const dt = d - kf.t;
      if (dt >= -.06 && dt < .18) {
        // Quick press-down and spring release
        const down = seg(dt, -.06, .04);
        const up = seg(dt, .04, .18);
        pressScale = Math.min(pressScale, 1 - .17 * (down * (1 - up)));
      }
      if (dt >= 0 && dt < .62 && ringIdx < rings.length) {
        const kr = clamp(dt / .62);
        const rpt = projectUV(kf.u, kf.v);
        const ring = rings[ringIdx++];
        ring.style.left = `${rpt.x.toFixed(1)}px`;
        ring.style.top = `${rpt.y.toFixed(1)}px`;
        ring.style.opacity = String((1 - kr) * .95);
        ring.style.transform = `scale(${(.28 + eoq(kr) * 1.15).toFixed(3)})`;
      }
    }

    el.style.opacity = String(clamp(op));
    el.style.transform = `translate3d(${(pt.x - 6).toFixed(1)}px, ${(pt.y - 4).toFixed(1)}px, 0) scale(${pressScale.toFixed(3)})`;
  }

  return { apply, hide, projectUV };
}
