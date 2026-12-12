// Scene 2 — Meet Statecraft (Main Screen). Luminous flash reveals the 3D Statecraft emblem cleanly
// (after hook nodes have fully dissolved to zero — ZERO artifact!), holds for brand recognition,
// then rises into the real Statecraft Landing Page (Main Screen) where the cursor clicks Open Studio.
import * as THREE from 'three';
import { C } from '../brand.js';
import { glow } from '../kit.js';
import { V, seg, eio, eoe, back, camPath } from '../util.js';
import { Title } from '../type.js';
import { logo3d } from '../stage.js';
import { LOGO_POS } from './hook.js';
import { POSE, mixPose, placePanel, focusCam, blendCam, Chips } from './common.js';

const design = { duration: 8, events: { logo: .95, stage: 2.35, title: 2.55, cursorIn: 3.8, click: 5.55, titleOut: 6.85 } };

export default {
  design, pre: 0, post: 0,
  build(ctx) {
    const { T, text, stage: S, A } = ctx;
    const group = new THREE.Group(); ctx.scene.add(group);
    const E = design.events;

    const logo = logo3d(T, 1.4);
    logo.position.copy(LOGO_POS);
    group.add(logo);

    // Clean luminous burst right when the emblem lands (masks the gather transition like Terrio!)
    const flash = glow(C.tealBright, 2.2, 0);
    flash.position.copy(LOGO_POS).add(V(0, 0, .28));
    group.add(flash);

    const title = new Title({ eyebrow: text.eyebrow, lines: [text.headline], accent: text.accent, x: 108, y: 46, size: 'top', scrim: true });
    const chips = new Chips(text.chips, 110, 232);

    const openBtn = A.landingOpenStudio || { u: .456, v: .585 };
    const cursorKeys = [
      { t: E.cursorIn, u: .76, v: .82 },
      { t: E.click - .22, u: openBtn.u, v: openBtn.v },
      { t: E.click, u: openBtn.u, v: openBtn.v, click: true },
      { t: 7.45, u: openBtn.u + .03, v: openBtn.v - .03 },
    ];

    const camBase = camPath([
      [0, [1.05, 3.8, 7.2], [0, LOGO_POS.y, 0], 32],
      [1.6, [0, 2.38, 6.7], [0, LOGO_POS.y, 0], 32, 0, { hold: true }],
      [3.35, [0, .1, 7.3], [0, 0, 0], 32],
      [8.0, [0, .1, 7.3], [0, 0, 0], 32],
    ]);

    function camera(d) {
      const base = camBase(d);
      const push = eio(seg(d, 4.1, 5.7)) * (1 - eio(seg(d, 6.3, 7.75)));
      if (push <= .001) return base;
      const aim = focusCam(S, POSE.under, openBtn.u, openBtn.v, 4.45, 30);
      return blendCam(base, aim, push * .58);
    }

    function update(d) {
      const kIn = back(seg(d, E.logo - .05, E.logo + .48), 1.9);
      const kOut = eio(seg(d, E.stage + .1, E.stage + .85));
      logo.visible = kIn > .01 && kOut < .98;
      logo.scale.setScalar(Math.max(.001, kIn * (1 - kOut * .6)));
      logo.position.y = LOGO_POS.y + kOut * 1.7;
      logo.rotation.y = (1 - eoe(seg(d, E.logo, E.logo + 1.15))) * .9;

      const kf = seg(d, E.logo - .12, E.logo + .55);
      flash.material.opacity = Math.sin(kf * Math.PI) * .82;
      flash.scale.setScalar(1.2 + 2.4 * kf);
    }

    function stage(d, S) {
      const k = eoe(seg(d, E.stage, E.stage + 1.15));
      placePanel(S, mixPose(POSE.low, POSE.under, k), seg(d, E.stage, E.stage + .38));
      const kOpen = eio(seg(d, E.click + .14, E.click + .72));
      S.show('landing', 'studio-home', kOpen, false);
    }

    function type(d, t, on) {
      title.set(on ? d : -99, { tin: E.title, tout: E.titleOut });
      chips.set(on ? d : -99, E.title + .75, E.titleOut);
    }

    const cues = [
      [E.logo, 'spark'],
      [E.stage, 'slide'],
      [E.title, 'title'],
      [E.click, 'click'],
      [E.click + .15, 'open'],
    ];

    return { group, update, stage, camera, type, cursorKeys, titles: [title], cues };
  },
};
