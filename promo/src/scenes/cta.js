// Scene 7 — End Card (8s, calm, confident). Sculpted 3D Statecraft emblem settles, bold centered headline,
// promise, Open Studio Free CTA pill, and App Store & Google Play footer.
import * as THREE from 'three';
import { seg, eoe, back, camPath } from '../util.js';
import { Title } from '../type.js';
import { logo3d } from '../stage.js';

const design = { duration: 8, events: { logo: .45, tagline: 1.65, pill: 2.75, fade: 6.95 } };

export default {
  design, pre: 0, post: 0,
  build(ctx) {
    const { T, text } = ctx;
    const group = new THREE.Group(); ctx.scene.add(group);
    const E = design.events;

    const logo = logo3d(T, 1.18);
    logo.position.set(0, 1.28, 0);
    group.add(logo);

    const title = new Title({
      lines: [text.headline],
      tagline: text.tagline,
      pill: text.pill,
      tstep: .12,
      x: 960, y: 455, align: 'center', size: 'xl',
    });

    const foot = document.createElement('div');
    foot.className = 'blk foot';
    foot.style.left = '960px';
    foot.style.top = '962px';
    foot.textContent = text.foot;
    document.getElementById('type').appendChild(foot);

    const cam = camPath([
      [0, [0, .5, 7.3], [0, .4, 0], 32],
      [8, [0, .48, 6.92], [0, .4, 0], 32],
    ]);

    function update(d) {
      const k = back(seg(d, E.logo - .1, E.logo + .55), 1.7);
      logo.scale.setScalar(Math.max(.001, k));
      logo.rotation.y = (1 - eoe(seg(d, E.logo, E.logo + 1.45))) * .85 + Math.sin(d * .6) * .04;
    }

    function type(d, t, on) {
      title.set(on ? d : -99, { tin: E.logo + .35, ttag: E.tagline, tpill: E.pill, tout: 1e9 });
      const k = on ? eoe(seg(d, E.pill + .5, E.pill + 1.2)) : 0;
      foot.style.display = k > .01 ? 'block' : 'none';
      foot.style.opacity = k;
      foot.style.transform = `translateX(-50%) translateY(${(1 - k) * 14}px)`;
    }

    const cues = [
      [E.logo, 'sting'],
      [E.tagline, 'word'],
      [E.pill, 'click'],
      [E.fade, 'tail'],
    ];

    return { group, update, camera: cam, type, titles: [title], cues };
  },
};
