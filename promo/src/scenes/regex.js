// Scene 3 — Regex Compiler (10s, unhurried). Camera pushes into upper-left Regex Builder;
// cursor clicks input, types cleanly, clicks Build -> 25-state minimized DFA renders & breathes on full wide stage,
// then cursor deliberately clicks NFA and ε-NFA with generous hold time on each model.
import { seg, eio } from '../util.js';
import { Title } from '../type.js';
import { POSE, mixPose, placePanel, focusCam, blendCam, STAGE, STAGE_CAM, Chips } from './common.js';

const design = {
  duration: 10,
  events: { title: .4, type: 1.6, build: 3.25, titleOut: 5.2, nfa: 6.0, enfa: 7.65, dfaBack: 9.1 },
};

export default {
  design, pre: 0, post: 0,
  build(ctx) {
    const { text, stage: S, A } = ctx;
    const group = new ctx.THREE.Group(); ctx.scene.add(group);
    const E = design.events;

    const title = new Title({ eyebrow: text.eyebrow, lines: [text.headline], accent: text.accent, x: 108, y: 46, size: 'top', scrim: true });
    const chips = new Chips(text.chips, 110, 232);

    const inp = A.regexInput || { u: .097, v: .187 };
    const bld = A.regexBuild || { u: .204, v: .187 };
    const nfa = A.regexNfa || { u: .166, v: .138 };
    const enfa = A.regexEnfa || { u: .194, v: .138 };

    const cursorKeys = [
      { t: .65, u: .45, v: .48 },
      { t: E.type - .18, u: inp.u, v: inp.v },
      { t: E.type, u: inp.u, v: inp.v, click: true },
      { t: E.build - .35, u: bld.u, v: bld.v },
      { t: E.build, u: bld.u, v: bld.v, click: true },
      { t: E.nfa - .45, u: nfa.u, v: nfa.v },
      { t: E.nfa, u: nfa.u, v: nfa.v, click: true },
      { t: E.enfa - .4, u: enfa.u, v: enfa.v },
      { t: E.enfa, u: enfa.u, v: enfa.v, click: true },
      { t: 9.65, u: .5, v: .48 },
    ];

    const pose = d => {
      if (d < 4.1) return POSE.under;
      return mixPose(POSE.under, POSE.center, eio(seg(d, 4.1, 5.1)));
    };

    const still = { pos: STAGE.pos.clone(), tgt: STAGE.tgt.clone(), fov: STAGE_CAM.fov };

    function camera(d) {
      const regexFocus = focusCam(S, POSE.under, .16, .18, 3.65, 30);
      const graphWide = focusCam(S, POSE.center, .5, .48, 6.25, 31);
      if (d < 3.55) {
        return blendCam(still, regexFocus, eio(seg(d, .95, 2.25)));
      }
      if (d < 5.3) {
        return blendCam(regexFocus, graphWide, eio(seg(d, 3.55, 5.05)));
      }
      const modeZoom = focusCam(S, POSE.center, .46, .46, 5.55, 31);
      const k = eio(seg(d, 5.75, 6.6)) * (1 - eio(seg(d, 8.75, 9.75)));
      return blendCam(graphWide, modeZoom, k * .72);
    }

    function stage(d, S) {
      placePanel(S, pose(d), 1);
      if (d < E.nfa) {
        S.show('studio-home', 'studio-regex-dfa', eio(seg(d, E.build + .08, E.build + .48)), false);
      } else if (d < E.enfa) {
        S.show('studio-regex-dfa', 'studio-regex-nfa', eio(seg(d, E.nfa + .06, E.nfa + .38)), false);
      } else if (d < E.dfaBack) {
        S.show('studio-regex-nfa', 'studio-regex-enfa', eio(seg(d, E.enfa + .06, E.enfa + .38)), false);
      } else {
        S.show('studio-regex-enfa', 'studio-regex-dfa', eio(seg(d, E.dfaBack, E.dfaBack + .48)), false);
      }
    }

    function type(d, t, on) {
      title.set(on ? d : -99, { tin: E.title, tout: E.titleOut });
      chips.set(on ? d : -99, E.title + .8, E.titleOut);
    }

    const cues = [
      [E.title, 'title'],
      [E.type, 'click'],
      [E.type + .14, 'type', { d: 1.2 }],
      [E.build, 'click'],
      [E.build + .12, 'shimmer', { d: 1.0 }],
      [E.nfa, 'click'],
      [E.enfa, 'click'],
      [E.dfaBack, 'whoosh', { d: .75 }],
    ];

    return { group, update() {}, stage, camera, type, cursorKeys, titles: [title], cues };
  },
};
