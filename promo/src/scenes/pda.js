// Scene 5 — Dark Mode Studio (8s, unhurried): Pushdown Automata (live Stack panel) & Batch Test Suite.
// Shifts ambient lighting into deep slate + teal rim glow with deliberate holds so both stack & tests shine.
import { seg, eio } from '../util.js';
import { Title } from '../type.js';
import { POSE, mixPose, placePanel, focusCam, blendCam, STAGE, STAGE_CAM, Chips } from './common.js';

const design = { duration: 8, events: { drop: 0, title: .55, stack: 2.3, tests: 4.65, titleOut: 6.9 } };

export default {
  design, pre: 0, post: 0,
  build(ctx) {
    const { text, stage: S, A, fx } = ctx;
    const group = new ctx.THREE.Group(); ctx.scene.add(group);
    const E = design.events;

    const title = new Title({ eyebrow: text.eyebrow, lines: [text.headline], accent: text.accent, x: 108, y: 46, size: 'top', dark: true, scrim: true });
    const chips = new Chips(text.chips, 110, 232, { dark: true });

    const testsBtn = A.dockTests || { u: .395, v: .951 };
    const cursorKeys = [
      { t: 3.1, u: .84, v: .28 },
      { t: E.tests - .22, u: testsBtn.u, v: testsBtn.v },
      { t: E.tests, u: testsBtn.u, v: testsBtn.v, click: true },
      { t: 7.45, u: .52, v: .48 },
    ];

    const pose = d => mixPose(POSE.under, POSE.darkHero, eio(seg(d, 0, .95)));
    const still = { pos: STAGE.pos.clone(), tgt: STAGE.tgt.clone(), fov: STAGE_CAM.fov };

    function camera(d) {
      const p = pose(d);
      const stackCam = focusCam(S, p, .62, .44, 5.4, 31);
      const testsCam = focusCam(S, p, .5, .5, 5.5, 31);
      if (d < 4.4) {
        return blendCam(still, stackCam, eio(seg(d, 1.35, 3.0)));
      }
      return blendCam(stackCam, testsCam, eio(seg(d, 4.4, 5.65)));
    }

    function update(d) {
      fx.dark = eio(seg(d, 0, .75)) * (1 - eio(seg(d, 7.15, 8.0)));
    }

    function stage(d, S) {
      placePanel(S, pose(d), 1);
      const kTests = eio(seg(d, E.tests + .08, E.tests + .46));
      S.show('pda-dark', 'pda-tests', kTests, true);
    }

    function type(d, t, on) {
      title.set(on ? d : -99, { tin: E.title, tout: E.titleOut });
      chips.set(on ? d : -99, E.title + .8, E.titleOut);
    }

    const cues = [
      [E.drop, 'drop'],
      [E.title, 'title'],
      [E.stack, 'pop', { i: 0 }],
      [E.stack + .4, 'pop', { i: 1 }],
      [E.tests, 'click'],
      [E.tests + .14, 'shimmer', { d: .9 }],
    ];

    return { group, update, stage, camera, type, cursorKeys, titles: [title], cues };
  },
};
