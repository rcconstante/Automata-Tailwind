// Scene 4 — Live Glowing Trace (12s, pixel-locked to real SVG state & edge curves from anchors.json!).
// On Contains "aba" with input "aba":
//   Step 1 ('a'): q0 -> q1  |  Step 2 ('b'): q1 -> q2  |  Rewind: q2 -> q1  |  Forward: q1 -> q2  |  Accept ('a'): q2 -> q3!
// Parented cleanly inside Scene 4's `group` (synced to S.panel.matrixWorld) so ZERO stray elements leak into Scene 5!
// Uses high-contrast NormalBlending luminous teal/emerald comet orbs + sweeping energy ribbons so it POPS on white canvas!
import * as THREE from 'three';
import { C } from '../brand.js';
import { fatLine, drawLine, canvas, canvasTex } from '../kit.js';
import { V, seg, eio, eoq, lerp, TAU } from '../util.js';
import { Title } from '../type.js';
import { POSE, mixPose, placePanel, focusCam, blendCam, STAGE, STAGE_CAM, Chips } from './common.js';

const design = {
  duration: 12,
  events: {
    title: .4,
    play: 1.85,
    step1: 2.35,
    step2: 3.85,
    titleOut: 5.5,
    rewind: 6.45,
    forward: 8.1,
    accept: 9.7,
  },
};

function vividOrbSprite(hexCore, rgbaMid, rgbaFade, size) {
  const [c, ctx] = canvas(128, 128, 2);
  const gr = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  gr.addColorStop(0, '#FFFFFF');
  gr.addColorStop(.18, hexCore);
  gr.addColorStop(.48, rgbaMid);
  gr.addColorStop(.78, rgbaFade);
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gr;
  ctx.fillRect(0, 0, 128, 128);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({
    map: canvasTex(c),
    transparent: true,
    opacity: 0,
    depthWrite: false,
    depthTest: false,
    toneMapped: false,
  }));
  sp.scale.setScalar(size);
  sp.renderOrder = 25;
  return sp;
}

export default {
  design, pre: 0, post: 0,
  build(ctx) {
    const { text, stage: S, A } = ctx;
    const group = new THREE.Group(); ctx.scene.add(group);
    const E = design.events;

    const title = new Title({ eyebrow: text.eyebrow, lines: [text.headline], accent: text.accent, x: 108, y: 46, size: 'top', scrim: true });
    const chips = new Chips(text.chips, 110, 232);

    // Exact pixel-locked state centers & 24-point edge curves captured directly from live SVG DOM!
    const ST = A.traceStates || {
      q0: { u: .27, v: .5 }, q1: { u: .42, v: .5 }, q2: { u: .58, v: .5 }, q3: { u: .73, v: .5 },
    };
    const ED = A.traceEdges || {};

    function fallbackEdge(a, b) {
      const out = [];
      for (let i = 0; i <= 24; i++) {
        const u = i / 24;
        out.push([lerp(a.u, b.u, u), lerp(a.v, b.v, u)]);
      }
      return out;
    }

    const uvPaths = {
      'q0->q1': ED['q0->q1'] || fallbackEdge(ST.q0, ST.q1),
      'q1->q2': ED['q1->q2'] || fallbackEdge(ST.q1, ST.q2),
      'q2->q3': ED['q2->q3'] || fallbackEdge(ST.q2, ST.q3),
    };

    // Parented inside Scene 4's `group` (NEVER attached to persistent S.panel!), synced via matrixWorld
    const beamGroup = new THREE.Group();
    beamGroup.matrixAutoUpdate = false;
    group.add(beamGroup);

    const beams = {};
    for (const [key, uvPts] of Object.entries(uvPaths)) {
      const localPts = uvPts.map(([u, v]) => S.local(u, v).add(V(0, 0, .016)));
      const revLocalPts = [...localPts].reverse();
      const isAcc = key === 'q2->q3';
      const outerCol = isAcc ? '#10B981' : '#0D9488';
      const innerCol = isAcc ? '#A7F3D0' : '#5EEAD4';
      const fwdOuter = fatLine(localPts, { color: outerCol, width: 11.5, opacity: 0 });
      const fwdCore = fatLine(localPts, { color: innerCol, width: 4.4, opacity: 0 });
      const revOuter = fatLine(revLocalPts, { color: '#0D9488', width: 11.5, opacity: 0 });
      const revCore = fatLine(revLocalPts, { color: '#5EEAD4', width: 4.4, opacity: 0 });
      beamGroup.add(fwdOuter, fwdCore, revOuter, revCore);
      beams[key] = { uvPts, localPts, revLocalPts, fwdOuter, fwdCore, revOuter, revCore };
    }

    // Vivid NormalBlending comet sprites (teal + emerald variants) so they glow brightly over light studio canvas!
    const cometTeal = vividOrbSprite('#0D9488', 'rgba(20,184,166,0.72)', 'rgba(94,234,212,0.22)', .42);
    const cometEmerald = vividOrbSprite('#059669', 'rgba(16,185,129,0.78)', 'rgba(110,231,183,0.25)', .48);
    const spark1 = vividOrbSprite('#14B8A6', 'rgba(20,184,166,0.52)', 'rgba(94,234,212,0.14)', .26);
    const spark2 = vividOrbSprite('#2DD4BF', 'rgba(45,212,191,0.38)', 'rgba(94,234,212,0.08)', .18);

    // Expanding luminous arrival rings centered dead-on target state circle!
    const arriveRing = fatLine(
      Array.from({ length: 49 }, (_, j) => V(Math.cos(j / 48 * TAU) * .17, Math.sin(j / 48 * TAU) * .17, .022)),
      { color: '#0D9488', width: 4.8, opacity: 0 }
    );
    const arriveRing2 = fatLine(
      Array.from({ length: 49 }, (_, j) => V(Math.cos(j / 48 * TAU) * .17, Math.sin(j / 48 * TAU) * .17, .022)),
      { color: '#10B981', width: 3.6, opacity: 0 }
    );

    beamGroup.add(cometTeal, cometEmerald, spark1, spark2, arriveRing, arriveRing2);

    const playBtn = A.tracePlay || A.tapePlay || { u: .502, v: .043 };
    const backBtn = A.traceBack || A.tapeBack || { u: .478, v: .043 };
    const fwdBtn = A.traceForward || A.tapeForward || { u: .526, v: .043 };

    const cursorKeys = [
      { t: .6, u: .64, v: .24 },
      { t: E.play - .2, u: playBtn.u, v: playBtn.v },
      { t: E.play, u: playBtn.u, v: playBtn.v, click: true },
      { t: 5.3, u: playBtn.u + .03, v: playBtn.v + .08 },
      { t: E.rewind - .25, u: backBtn.u, v: backBtn.v },
      { t: E.rewind, u: backBtn.u, v: backBtn.v, click: true },
      { t: E.forward - .25, u: fwdBtn.u, v: fwdBtn.v },
      { t: E.forward, u: fwdBtn.u, v: fwdBtn.v, click: true },
      { t: E.accept - .25, u: fwdBtn.u, v: fwdBtn.v },
      { t: E.accept, u: fwdBtn.u, v: fwdBtn.v, click: true },
      { t: 11.4, u: .72, v: .48 },
    ];

    const pose = d => {
      if (d < 5.2) return mixPose(POSE.center, POSE.under, eio(seg(d, 0, .85)));
      return mixPose(POSE.under, POSE.center, eio(seg(d, 5.2, 6.2)));
    };

    const still = { pos: STAGE.pos.clone(), tgt: STAGE.tgt.clone(), fov: STAGE_CAM.fov };

    function camera(d) {
      const tapeFocus = focusCam(S, POSE.center, .5, .26, 4.45, 30);
      const graphAccept = focusCam(S, POSE.center, .52, .5, 4.7, 30);
      if (d < 5.3) return blendCam(still, focusCam(S, POSE.under, .5, .48, 5.35, 30), eio(seg(d, 1.3, 2.7)));
      if (d < 8.9) return blendCam(still, tapeFocus, eio(seg(d, 5.6, 6.7)));
      return blendCam(tapeFocus, graphAccept, eio(seg(d, 8.9, 10.3)));
    }

    function hideAllEffects() {
      for (const b of Object.values(beams)) {
        b.fwdOuter.visible = false; b.fwdCore.visible = false;
        b.revOuter.visible = false; b.revCore.visible = false;
      }
      cometTeal.material.opacity = 0; cometTeal.visible = false;
      cometEmerald.material.opacity = 0; cometEmerald.visible = false;
      spark1.material.opacity = 0; spark1.visible = false;
      spark2.material.opacity = 0; spark2.visible = false;
      arriveRing.visible = false;
      arriveRing2.visible = false;
    }

    function sampleLocal(pts, k) {
      const f = Math.max(0, Math.min(1, k)) * (pts.length - 1);
      const i = Math.min(pts.length - 2, Math.floor(f));
      return pts[i].clone().lerp(pts[i + 1], f - i);
    }

    function renderMatchedGlow(edgeKey, targetStateId, k, { reverse = false, emerald = false } = {}) {
      const b = beams[edgeKey];
      if (!b || k <= 0) return;

      const travelK = Math.min(1, k / .72);
      const arriveK = seg(k, .64, 1.0);
      const col = emerald ? '#059669' : '#0D9488';

      // 1. Vivid directional sweeping energy ribbon pixel-locked to SVG curve
      const outer = reverse ? b.revOuter : b.fwdOuter;
      const core = reverse ? b.revCore : b.fwdCore;
      const pts = reverse ? b.revLocalPts : b.localPts;
      const fadeBeam = 1 - seg(k, .78, 1.0);
      if (fadeBeam > .01) {
        drawLine(outer, eio(travelK));
        drawLine(core, eio(travelK));
        outer.visible = true; core.visible = true;
        outer.material.opacity = fadeBeam * .72;
        core.material.opacity = fadeBeam * .96;
      }

      // 2. High-contrast glowing comet + 2 trailing sparks
      if (travelK > .01 && travelK < .99) {
        const ek = eio(travelK);
        const pHead = sampleLocal(pts, ek).add(V(0, 0, .026));
        const p1 = sampleLocal(pts, Math.max(0, ek - .10)).add(V(0, 0, .022));
        const p2 = sampleLocal(pts, Math.max(0, ek - .21)).add(V(0, 0, .018));
        const env = Math.sin(travelK * Math.PI);

        const activeComet = emerald ? cometEmerald : cometTeal;
        activeComet.position.copy(pHead);
        activeComet.visible = true;
        activeComet.material.opacity = Math.min(1, env * 1.4);

        spark1.position.copy(p1); spark1.visible = true; spark1.material.opacity = env * .85;
        spark2.position.copy(p2); spark2.visible = true; spark2.material.opacity = env * .55;
      }

      // 3. Synchronized arrival ring burst centered directly on target state circle!
      if (arriveK > 0 && arriveK < 1 && ST[targetStateId]) {
        const stLocal = S.local(ST[targetStateId].u, ST[targetStateId].v).add(V(0, 0, .022));
        arriveRing.position.copy(stLocal);
        arriveRing.material.color.set(col);
        arriveRing.scale.setScalar(.85 + eoq(arriveK) * 1.5);
        arriveRing.material.opacity = (1 - arriveK) * .92;
        arriveRing.visible = true;

        if (emerald) {
          const k2 = seg(arriveK, .18, 1.0);
          if (k2 > 0) {
            arriveRing2.position.copy(stLocal);
            arriveRing2.scale.setScalar(.9 + eoq(k2) * 1.9);
            arriveRing2.material.opacity = (1 - k2) * .8;
            arriveRing2.visible = true;
          }
        }
      }
    }

    function stage(d, S) {
      placePanel(S, pose(d), 1);
      S.panel.updateMatrixWorld(true);
      beamGroup.matrix.copy(S.panel.matrixWorld);
      beamGroup.matrixWorldNeedsUpdate = true;

      hideAllEffects();

      if (d < E.step1) {
        S.show('trace-0', null, 0, false);
      } else if (d < E.step2) {
        const k = seg(d, E.step1, E.step1 + 1.05);
        S.show('trace-0', 'trace-1', eio(seg(k, .58, .85)), false);
        renderMatchedGlow('q0->q1', 'q1', k);
      } else if (d < E.rewind) {
        const k = seg(d, E.step2, E.step2 + 1.05);
        S.show('trace-1', 'trace-2', eio(seg(k, .58, .85)), false);
        renderMatchedGlow('q1->q2', 'q2', k);
      } else if (d < E.forward) {
        const k = seg(d, E.rewind, E.rewind + 1.0);
        S.show('trace-2', 'trace-1', eio(seg(k, .58, .85)), false);
        renderMatchedGlow('q1->q2', 'q1', k, { reverse: true });
      } else if (d < E.accept) {
        const k = seg(d, E.forward, E.forward + 1.0);
        S.show('trace-1', 'trace-2', eio(seg(k, .58, .85)), false);
        renderMatchedGlow('q1->q2', 'q2', k);
      } else {
        const k = seg(d, E.accept, E.accept + 1.25);
        S.show('trace-2', 'trace-accept', eio(seg(k, .58, .85)), false);
        renderMatchedGlow('q2->q3', 'q3', k, { emerald: true });
      }
    }

    function type(d, t, on) {
      title.set(on ? d : -99, { tin: E.title, tout: E.titleOut });
      chips.set(on ? d : -99, E.title + .8, E.titleOut);
    }

    const cues = [
      [E.title, 'title'],
      [E.play, 'click'],
      [E.step1, 'blip', { i: 0 }],
      [E.step2, 'blip', { i: 1 }],
      [E.rewind, 'click'],
      [E.rewind + .06, 'blip', { i: 0 }],
      [E.forward, 'click'],
      [E.forward + .06, 'blip', { i: 1 }],
      [E.accept, 'click'],
      [E.accept + .08, 'blip', { i: 3 }],
      [E.accept + .72, 'lock'],
    ];

    return { group, update() {}, stage, camera, type, cursorKeys, titles: [title], cues };
  },
};
