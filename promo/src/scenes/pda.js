// Scene 5 — Dark Mode Studio: Pushdown Automata (live Stack panel) & Batch Test Suite.
// Shifts the whole ambient lighting into deep slate + teal rim glow for dramatic tonal contrast!
import { seg, eio } from '../util.js';
import { Title } from '../type.js';
import { POSE, mixPose, placePanel, focusCam, blendCam, STAGE, STAGE_CAM, Chips } from './common.js';

const design = { duration: 6, events: { drop: 0, title: .5, stack: 1.8, tests: 3.55, titleOut: 5.2 } };

export default {
  design, pre: 0, post: 0,
  build(ctx) {
    const { text, stage: S, A, fx } = ctx;
    const group = new ctx.THREE.Group(); ctx.scene.add(group);
    const E = design.events;

    const title = new Title({ eyebrow: text.eyebrow, lines: [text.headline], accent: text.accent, x: 108, y: 46, size: 'top', dark: true, scrim: true });
    const chips = new Chips(text.chips, 110, 232, { dark: true });

    const testsBtn = A.dockTests || { u: .409, v: .951 };
    const cursorKeys = [
      { t: 2.35, u: .86, v: .28 },
      { t: E.tests - .18, u: testsBtn.u, v: testsBtn.v },
      { t: E.tests, u: testsBtn.u, v: testsBtn.v, click: true },
      { t: 5.5, u: .52, v: .48 },
    ];

    const pose = d => mixPose(POSE.under, POSE.darkHero, eio(seg(d, 0, .85)));
    const still = { pos: STAGE.pos.clone(), tgt: STAGE.tgt.clone(), fov: STAGE_CAM.fov };

    function camera(d) {
      const p = pose(d);
      const stackCam = focusCam(S, p, .62, .44, 5.4, 31);
      const testsCam = focusCam(S, p, .5, .5, 5.5, 31);
      if (d < 3.4) {
        return blendCam(still, stackCam, eio(seg(d, 1.2, 2.6)));
      }
      return blendCam(stackCam, testsCam, eio(seg(d, 3.4, 4.4)));
    }

    function update(d) {
      // Dark room atmosphere smoothly enters at start and gently exits at end
      fx.dark = eio(seg(d, 0, .65)) * (1 - eio(seg(d, 5.35, 6.0)));
    }

    function stage(d, S) {
      placePanel(S, pose(d), 1);
      const kTests = eio(seg(d, E.tests + .08, E.tests + .42));
      S.show('pda-dark', 'pda-tests', kTests, true);
    }

    function type(d, t, on) {
      title.set(on ? d : -99, { tin: E.title, tout: E.titleOut });
      chips.set(on ? d : -99, E.title + .7, E.titleOut);
    }

    const cues = [
      [E.drop, 'drop'],
      [E.title, 'title'],
      [E.stack, 'pop', { i: 0 }],
      [E.stack + .35, 'pop', { i: 1 }],
      [E.tests, 'click'],
      [E.tests + .12, 'shimmer', { d: .8 }],
    ];

    return { group, update, stage, camera, type, cursorKeys, titles: [title], cues };
  },
};
