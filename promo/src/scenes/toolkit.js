// Scene 6 — Formal Toolkit: Convert, Export & Compact Share URL.
// Bright return to daylight Studio; cursor clicks Convert menu then Share -> short lz-string toast!
import { seg, eio } from '../util.js';
import { Title } from '../type.js';
import { POSE, mixPose, placePanel, focusCam, blendCam, STAGE, STAGE_CAM, Chips } from './common.js';

const design = { duration: 4, events: { title: .25, convert: 1.2, share: 2.45, titleOut: 3.4 } };

export default {
  design, pre: 0, post: 0,
  build(ctx) {
    const { text, stage: S, A } = ctx;
    const group = new ctx.THREE.Group(); ctx.scene.add(group);
    const E = design.events;

    const title = new Title({ eyebrow: text.eyebrow, lines: [text.headline], accent: text.accent, x: 108, y: 46, size: 'top', scrim: true });
    const chips = new Chips(text.chips, 110, 232);

    const convBtn = A.dockConvert || { u: .45, v: .951 };
    const shareBtn = A.dockShare || { u: .603, v: .951 };

    const cursorKeys = [
      { t: .35, u: .32, v: .72 },
      { t: E.convert, u: convBtn.u, v: convBtn.v, click: true },
      { t: E.share - .2, u: shareBtn.u, v: shareBtn.v },
      { t: E.share, u: shareBtn.u, v: shareBtn.v, click: true },
      { t: 3.7, u: shareBtn.u + .03, v: shareBtn.v - .06 },
    ];

    const pose = d => {
      if (d < 3.25) return POSE.under;
      return mixPose(POSE.under, POSE.low, eio(seg(d, 3.25, 4.0)));
    };

    const still = { pos: STAGE.pos.clone(), tgt: STAGE.tgt.clone(), fov: STAGE_CAM.fov };

    function camera(d) {
      const dockFocus = focusCam(S, POSE.under, .52, .82, 4.6, 30);
      return blendCam(still, dockFocus, eio(seg(d, .6, 1.7)) * (1 - eio(seg(d, 3.1, 3.9))));
    }

    function stage(d, S) {
      placePanel(S, pose(d), 1 - eio(seg(d, 3.3, 3.95)));
      if (d < E.share) {
        S.show('studio-regex-dfa', 'studio-convert', eio(seg(d, E.convert + .06, E.convert + .34)), false);
      } else {
        S.show('studio-convert', 'studio-share', eio(seg(d, E.share + .06, E.share + .34)), false);
      }
    }

    function type(d, t, on) {
      title.set(on ? d : -99, { tin: E.title, tout: E.titleOut });
      chips.set(on ? d : -99, E.title + .55, E.titleOut);
    }

    const cues = [
      [E.title, 'whoosh', { d: .65 }],
      [E.convert, 'click'],
      [E.convert + .1, 'slide'],
      [E.share, 'click'],
      [E.share + .12, 'lock'],
    ];

    return { group, update() {}, stage, camera, type, cursorKeys, titles: [title], cues };
  },
};
