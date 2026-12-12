// Scene 2 — Meet Statecraft (Main Screen). The 3D Statecraft emblem snaps into place as the 3 hook nodes arrive,
// then the camera tilts down onto the persistent browser showing the real Statecraft Landing Page (Main Screen).
// The animated cursor glides onto "Open Studio", clicks with a teal ripple, and launches Studio!
import * as THREE from 'three';
import { V, seg, eio, eoe, back, lerp, camPath } from '../util.js';
import { Title } from '../type.js';
import { logo3d } from '../stage.js';
import { LOGO_POS } from './hook.js';
import { POSE, mixPose, placePanel, focusCam, blendCam, STAGE, STAGE_CAM, Chips } from './common.js';

const design = { duration: 6, events: { logo: .85, stage: 1.65, title: 1.8, cursorIn: 2.7, click: 4.2, titleOut: 5.1 } };

export default {
  design, pre: 0, post: 0,
  build(ctx) {
    const { T, text, stage: S, A } = ctx;
    const group = new THREE.Group(); ctx.scene.add(group);
    const E = design.events;

    const logo = logo3d(T, 1.35);
    logo.position.copy(LOGO_POS);
    group.add(logo);

    const title = new Title({ eyebrow: text.eyebrow, lines: [text.headline], accent: text.accent, x: 108, y: 46, size: 'top', scrim: true });
    const chips = new Chips(text.chips, 110, 232);

    const openBtn = A.landingOpenStudio || { u: .456, v: .585 };
    const cursorKeys = [
      { t: E.cursorIn, u: .76, v: .84 },
      { t: E.click - .18, u: openBtn.u, v: openBtn.v },
      { t: E.click, u: openBtn.u, v: openBtn.v, click: true },
      { t: 5.4, u: openBtn.u + .03, v: openBtn.v - .03 },
    ];

    const camBase = camPath([
      [0, [1.1, 3.7, 7.1], [0, LOGO_POS.y, 0], 32],
      [1.45, [0, 2.35, 6.9], [0, LOGO_POS.y, 0], 32, 0, { hold: true }],
      [2.6, [0, .1, 7.3], [0, 0, 0], 32],
      [6.0, [0, .1, 7.3], [0, 0, 0], 32],
    ]);

    function camera(d) {
      const base = camBase(d);
      // Gentle push toward the real "Open Studio" hero button as cursor glides in and clicks
      const push = eio(seg(d, 2.9, 4.35)) * (1 - eio(seg(d, 4.75, 5.85)));
      if (push <= .001) return base;
      const aim = focusCam(S, POSE.under, openBtn.u, openBtn.v, 4.5, 30);
      return blendCam(base, aim, push * .58);
    }

    function update(d) {
      const kIn = back(seg(d, E.logo - .12, E.logo + .42), 2.1);
      const kOut = eio(seg(d, E.stage + .1, E.stage + .75));
      logo.visible = kIn > .01 && kOut < .99;
      logo.scale.setScalar(Math.max(.001, kIn * (1 - kOut * .65)));
      logo.position.y = LOGO_POS.y + kOut * 1.6;
      logo.rotation.y = (1 - eoe(seg(d, E.logo, E.logo + 1.0))) * .85;
    }

    function stage(d, S) {
      const k = eoe(seg(d, E.stage, E.stage + 1.05));
      placePanel(S, mixPose(POSE.low, POSE.under, k), seg(d, E.stage, E.stage + .35));
      // Right on click, cross-dissolve smoothly from real Landing Page into real Studio!
      const kOpen = eio(seg(d, E.click + .12, E.click + .65));
      S.show('landing', 'studio-home', kOpen, false);
    }

    function type(d, t, on) {
      title.set(on ? d : -99, { tin: E.title, tout: E.titleOut });
      chips.set(on ? d : -99, E.title + .7, E.titleOut);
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
