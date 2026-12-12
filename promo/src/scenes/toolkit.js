// Scene 6 — Formal Toolkit (6s, unhurried): Convert (NFA->DFA, Minimize), Export (PNG, SVG, LaTeX/TikZ, DOT) & Share URL.
import { seg, eio } from '../util.js';
import { Title } from '../type.js';
import { POSE, mixPose, placePanel, focusCam, blendCam, STAGE, STAGE_CAM, Chips } from './common.js';

const design = { duration: 6, events: { title: .35, convert: 1.35, exportMenu: 2.9, share: 4.35, titleOut: 5.3 } };

export default {
  design, pre: 0, post: 0,
  build(ctx) {
    const { text, stage: S, A } = ctx;
    const group = new ctx.THREE.Group(); ctx.scene.add(group);
    const E = design.events;

    const title = new Title({ eyebrow: text.eyebrow, lines: [text.headline], accent: text.accent, x: 108, y: 46, size: 'top', scrim: true });
    const chips = new Chips(text.chips, 110, 232);

    const convBtn = A.dockConvert || { u: .45, v: .951 };
    const expBtn = A.dockExport || { u: .56, v: .951 };
    const shareBtn = A.dockShare || { u: .603, v: .951 };

    const cursorKeys = [
      { t: .45, u: .32, v: .72 },
      { t: E.convert - .18, u: convBtn.u, v: convBtn.v },
      { t: E.convert, u: convBtn.u, v: convBtn.v, click: true },
      { t: E.exportMenu - .22, u: expBtn.u, v: expBtn.v },
      { t: E.exportMenu, u: expBtn.u, v: expBtn.v, click: true },
      { t: E.share - .2, u: shareBtn.u, v: shareBtn.v },
      { t: E.share, u: shareBtn.u, v: shareBtn.v, click: true },
      { t: 5.65, u: shareBtn.u + .03, v: shareBtn.v - .06 },
    ];

    const pose = d => {
      if (d < 5.0) return POSE.under;
      return mixPose(POSE.under, POSE.low, eio(seg(d, 5.0, 6.0)));
    };

    const still = { pos: STAGE.pos.clone(), tgt: STAGE.tgt.clone(), fov: STAGE_CAM.fov };

    function camera(d) {
      const dockFocus = focusCam(S, POSE.under, .53, .80, 4.65, 30);
      return blendCam(still, dockFocus, eio(seg(d, .65, 1.85)) * (1 - eio(seg(d, 4.85, 5.9))));
    }

    function stage(d, S) {
      placePanel(S, pose(d), 1 - eio(seg(d, 5.1, 5.95)));
      if (d < E.exportMenu) {
        S.show('studio-regex-dfa', 'studio-convert', eio(seg(d, E.convert + .06, E.convert + .36)), false);
      } else if (d < E.share) {
        S.show('studio-convert', 'studio-export', eio(seg(d, E.exportMenu + .06, E.exportMenu + .36)), false);
      } else {
        S.show('studio-export', 'studio-share', eio(seg(d, E.share + .06, E.share + .36)), false);
      }
    }

    function type(d, t, on) {
      title.set(on ? d : -99, { tin: E.title, tout: E.titleOut });
      chips.set(on ? d : -99, E.title + .65, E.titleOut);
    }

    const cues = [
      [E.title, 'whoosh', { d: .65 }],
      [E.convert, 'click'],
      [E.convert + .1, 'slide'],
      [E.exportMenu, 'click'],
      [E.exportMenu + .1, 'slide'],
      [E.share, 'click'],
      [E.share + .14, 'lock'],
    ];

    return { group, update() {}, stage, camera, type, cursorKeys, titles: [title], cues };
  },
};
