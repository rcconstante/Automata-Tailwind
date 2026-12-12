// Scene 3 — Regex Compiler. Camera pushes into the upper-left Regex Builder; cursor types & clicks Build ->
// 25-state minimized DFA renders cleanly, then switches between NFA and ε-NFA before returning to the organic DFA.
import { seg, eio, eoe } from '../util.js';
import { Title } from '../type.js';
import { POSE, mixPose, placePanel, focusCam, blendCam, STAGE, STAGE_CAM, Chips } from './common.js';

const design = { duration: 8, events: { title: .35, type: 1.35, build: 2.75, titleOut: 4.1, nfa: 4.9, enfa: 6.1, dfaBack: 7.1 } };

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
      { t: .55, u: .45, v: .48 },
      { t: E.type, u: inp.u, v: inp.v, click: true },
      { t: E.build - .35, u: inp.u + .02, v: inp.v },
      { t: E.build, u: bld.u, v: bld.v, click: true },
      { t: E.nfa - .4, u: bld.u + .03, v: bld.v + .04 },
      { t: E.nfa, u: nfa.u, v: nfa.v, click: true },
      { t: E.enfa - .35, u: nfa.u, v: nfa.v },
      { t: E.enfa, u: enfa.u, v: enfa.v, click: true },
      { t: 7.75, u: .5, v: .48 },
    ];

    const pose = d => {
      if (d < 3.6) return POSE.under;
      return mixPose(POSE.under, POSE.center, eio(seg(d, 3.6, 4.5)));
    };

    const still = { pos: STAGE.pos.clone(), tgt: STAGE.tgt.clone(), fov: STAGE_CAM.fov };

    function camera(d) {
      const p = pose(d);
      const regexFocus = focusCam(S, POSE.under, .16, .18, 3.6, 30);
      const graphWide = focusCam(S, POSE.center, .5, .48, 6.2, 31);
      if (d < 3.1) {
        return blendCam(still, regexFocus, eio(seg(d, .9, 2.1)));
      }
      if (d < 4.5) {
        return blendCam(regexFocus, graphWide, eio(seg(d, 3.1, 4.4)));
      }
      // Subtle framing breathing on NFA/eNFA showcase, settling back to wide stage
      const modeZoom = focusCam(S, POSE.center, .46, .46, 5.5, 31);
      const k = eio(seg(d, 4.7, 5.5)) * (1 - eio(seg(d, 6.9, 7.8)));
      return blendCam(graphWide, modeZoom, k * .75);
    }

    function stage(d, S) {
      placePanel(S, pose(d), 1);
      if (d < E.nfa) {
        S.show('studio-home', 'studio-regex-dfa', eio(seg(d, E.build + .08, E.build + .48)), false);
      } else if (d < E.enfa) {
        S.show('studio-regex-dfa', 'studio-regex-nfa', eio(seg(d, E.nfa + .06, E.nfa + .36)), false);
      } else if (d < E.dfaBack) {
        S.show('studio-regex-nfa', 'studio-regex-enfa', eio(seg(d, E.enfa + .06, E.enfa + .36)), false);
      } else {
        S.show('studio-regex-enfa', 'studio-regex-dfa', eio(seg(d, E.dfaBack, E.dfaBack + .45)), false);
      }
    }

    function type(d, t, on) {
      title.set(on ? d : -99, { tin: E.title, tout: E.titleOut });
      chips.set(on ? d : -99, E.title + .75, E.titleOut);
    }

    const cues = [
      [E.title, 'title'],
      [E.type, 'click'],
      [E.type + .12, 'type', { d: 1.05 }],
      [E.build, 'click'],
      [E.build + .1, 'shimmer', { d: .9 }],
      [E.nfa, 'click'],
      [E.enfa, 'click'],
      [E.dfaBack, 'whoosh', { d: .7 }],
    ];

    return { group, update() {}, stage, camera, type, cursorKeys, titles: [title], cues };
  },
};
