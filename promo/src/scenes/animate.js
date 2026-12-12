// Scene 4 — Live Animated Trace. Cursor clicks Play on the centered dark TapeBar; real stepped automaton frames advance
// while a luminous 3D teal token orb glides across the states on the screen; cursor clicks Step Back & Step Forward,
// landing on Accepted in glowing emerald!
import * as THREE from 'three';
import { C } from '../brand.js';
import { glow } from '../kit.js';
import { seg, eio, lerp } from '../util.js';
import { Title } from '../type.js';
import { POSE, mixPose, placePanel, focusCam, blendCam, STAGE, STAGE_CAM, Chips } from './common.js';

const design = {
  duration: 8,
  events: { title: .35, play: 1.45, step1: 2.1, step2: 3.0, step3: 3.9, titleOut: 4.2, rewind: 4.8, forward: 5.65, accept: 6.45 },
};

export default {
  design, pre: 0, post: 0,
  build(ctx) {
    const { text, stage: S, A } = ctx;
    const group = new THREE.Group(); ctx.scene.add(group);
    const E = design.events;

    const title = new Title({ eyebrow: text.eyebrow, lines: [text.headline], accent: text.accent, x: 108, y: 46, size: 'top', scrim: true });
    const chips = new Chips(text.chips, 110, 232);

    // 3D glowing traveling symbol orb riding just in front of the browser screen during transitions!
    const tokenGlow = glow(C.tealBright, .42, 0);
    const tokenCore = new THREE.Mesh(
      new THREE.SphereGeometry(.055, 20, 14),
      new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false })
    );
    group.add(tokenGlow); group.add(tokenCore);

    const playBtn = A.tapePlay || { u: .537, v: .043 };
    const backBtn = A.tapeBack || { u: .512, v: .043 };
    const fwdBtn = A.tapeForward || { u: .562, v: .043 };

    const cursorKeys = [
      { t: .45, u: .64, v: .24 },
      { t: E.play, u: playBtn.u, v: playBtn.v, click: true },
      { t: 4.1, u: playBtn.u + .02, v: playBtn.v + .06 },
      { t: E.rewind, u: backBtn.u, v: backBtn.v, click: true },
      { t: E.forward, u: fwdBtn.u, v: fwdBtn.v, click: true },
      { t: E.accept, u: fwdBtn.u, v: fwdBtn.v, click: true },
      { t: 7.7, u: .72, v: .48 },
    ];

    const pose = d => {
      if (d < 3.6) return mixPose(POSE.center, POSE.under, eio(seg(d, 0, .7)));
      return mixPose(POSE.under, POSE.center, eio(seg(d, 3.6, 4.4)));
    };

    const still = { pos: STAGE.pos.clone(), tgt: STAGE.tgt.clone(), fov: STAGE_CAM.fov };

    function camera(d) {
      const p = pose(d);
      const tapeFocus = focusCam(S, POSE.center, .52, .22, 4.2, 30);
      const graphAccept = focusCam(S, POSE.center, .54, .48, 4.8, 30);
      if (d < 3.8) return blendCam(still, focusCam(S, POSE.under, .5, .42, 5.8, 31), eio(seg(d, 1.1, 2.4)));
      if (d < 6.0) return blendCam(still, tapeFocus, eio(seg(d, 4.2, 5.1)));
      return blendCam(tapeFocus, graphAccept, eio(seg(d, 6.0, 7.1)));
    }

    // Approximate state screen coordinates on Contains "aba" (q0 -> q1 -> q2 -> q3)
    const Q = [
      { u: .265, v: .498 },
      { u: .422, v: .498 },
      { u: .578, v: .498 },
      { u: .735, v: .498 },
    ];

    function placeOrb(a, b, k, color = C.tealBright) {
      if (k <= .01 || k >= .99) {
        tokenCore.visible = false; tokenGlow.material.opacity = 0;
        return;
      }
      const ek = eio(k);
      const u = lerp(a.u, b.u, ek);
      const v = lerp(a.v, b.v, ek) - Math.sin(ek * Math.PI) * .045;
      S.panel.updateMatrixWorld(true);
      const wp = S.at(u, v);
      wp.z += .04;
      tokenCore.position.copy(wp);
      tokenGlow.position.copy(wp);
      tokenGlow.material.color.set(color);
      tokenCore.visible = true;
      tokenGlow.material.opacity = Math.sin(k * Math.PI) * .95;
    }

    function stage(d, S) {
      placePanel(S, pose(d), 1);
      tokenCore.visible = false; tokenGlow.material.opacity = 0;

      if (d < E.step1) {
        S.show('trace-0', 'trace-1', eio(seg(d, E.play + .2, E.play + .55)), false);
      } else if (d < E.step2) {
        const k = seg(d, E.step1, E.step1 + .55);
        S.show('trace-1', 'trace-2', eio(seg(k, .45, 1)), false);
        placeOrb(Q[0], Q[1], k);
      } else if (d < E.step3) {
        const k = seg(d, E.step2, E.step2 + .55);
        S.show('trace-2', 'trace-3', eio(seg(k, .45, 1)), false);
        placeOrb(Q[1], Q[2], k);
      } else if (d < E.rewind) {
        S.show('trace-3', null, 0, false);
      } else if (d < E.forward) {
        // Step Backward! Orb glides smoothly in reverse Q[2] -> Q[1]
        const k = seg(d, E.rewind, E.rewind + .5);
        S.show('trace-3', 'trace-2', eio(seg(k, .35, 1)), false);
        placeOrb(Q[2], Q[1], k);
      } else if (d < E.accept) {
        // Step Forward! Orb glides Q[1] -> Q[2]
        const k = seg(d, E.forward, E.forward + .5);
        S.show('trace-2', 'trace-3', eio(seg(k, .35, 1)), false);
        placeOrb(Q[1], Q[2], k);
      } else {
        // Final glide into Accepted emerald state Q[2] -> Q[3]!
        const k = seg(d, E.accept, E.accept + .58);
        S.show('trace-3', 'trace-accept', eio(seg(k, .4, 1)), false);
        placeOrb(Q[2], Q[3], k, C.emerald);
      }
    }

    function type(d, t, on) {
      title.set(on ? d : -99, { tin: E.title, tout: E.titleOut });
      chips.set(on ? d : -99, E.title + .75, E.titleOut);
    }

    const cues = [
      [E.title, 'title'],
      [E.play, 'click'],
      [E.step1, 'blip', { i: 0 }],
      [E.step2, 'blip', { i: 1 }],
      [E.step3, 'blip', { i: 2 }],
      [E.rewind, 'click'],
      [E.rewind + .06, 'blip', { i: 1 }],
      [E.forward, 'click'],
      [E.forward + .06, 'blip', { i: 2 }],
      [E.accept, 'click'],
      [E.accept + .25, 'lock'],
    ];

    return { group, update() {}, stage, camera, type, cursorKeys, titles: [title], cues };
  },
};
