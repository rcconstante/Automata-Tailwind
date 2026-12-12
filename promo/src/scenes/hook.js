// Scene 1 — Hook. Architectural 3D blueprint plane with 3 sculpted formal state spheres (q0, q1, concentric teal accept q2)
// linked by curved Bezier transitions and a glowing traveling token orb. After the cut, the 3 states lift into the Statecraft emblem!
import * as THREE from 'three';
import { C } from '../brand.js';
import { glow, fatLine, drawLine, along, arc, canvas, canvasTex } from '../kit.js';
import { V, seg, eio, eoe, eoq, back, camPath, TAU } from '../util.js';
import { Title } from '../type.js';

const design = { duration: 6, events: { grid: 0, nodes: .45, title: .9, title2: 2.1, token: 2.9, titleOut: 5.0 } };
export const LOGO_POS = V(0, 2.3, .2);

const gridVS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const gridFS = `
varying vec2 vUv;
uniform float reveal;
void main(){
  vec2 p = (vUv - .5) * 26.0;
  vec2 g1 = abs(fract(p - .5) - .5) / max(fwidth(p), vec2(0.002));
  float minor = 1.0 - min(min(g1.x, g1.y), 1.0);
  vec2 p2 = p * 0.2;
  vec2 g2 = abs(fract(p2 - .5) - .5) / max(fwidth(p2), vec2(0.002));
  float major = 1.0 - min(min(g2.x, g2.y), 1.0);
  float r = length((vUv - .5) * vec2(1.0, .82));
  float mask = (1.0 - smoothstep(.24, .48, r)) * (1.0 - smoothstep(reveal - .14, reveal, r));
  vec3 base = vec3(1.0);
  vec3 tint = mix(base, vec3(0.94, 0.99, 0.98), mask * 0.45);
  vec3 col = mix(tint, vec3(0.06, 0.09, 0.16), (minor * 0.06 + major * 0.13) * mask);
  gl_FragColor = vec4(col, 1.0);
}`;

function stateNodeMesh(isAccept = false) {
  const g = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({
    color: isAccept ? C.teal : C.ink,
    roughness: .24,
    metalness: .08,
    clearcoat: .85,
    clearcoatRoughness: .18,
  });
  const body = new THREE.Mesh(new THREE.SphereGeometry(isAccept ? .34 : .30, 36, 24), mat);
  body.position.y = .36;
  g.add(body);

  if (isAccept) {
    const outerRing = new THREE.Mesh(
      new THREE.TorusGeometry(.44, .032, 16, 48),
      new THREE.MeshPhysicalMaterial({ color: C.tealMid, roughness: .2, metalness: .1, clearcoat: .9 })
    );
    outerRing.position.y = .36;
    outerRing.rotation.x = Math.PI / 2;
    g.add(outerRing);
    g.userData.outerRing = outerRing;
  }

  const [sc, sx] = canvas(64, 64, 2);
  const gr = sx.createRadialGradient(32, 32, 2, 32, 32, 32);
  gr.addColorStop(0, 'rgba(15,23,42,.45)');
  gr.addColorStop(1, 'rgba(15,23,42,0)');
  sx.fillStyle = gr; sx.fillRect(0, 0, 64, 64);
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(.95, .95),
    new THREE.MeshBasicMaterial({ map: canvasTex(sc), transparent: true, depthWrite: false, toneMapped: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = .006;
  g.add(shadow);
  g.userData.shadow = shadow;
  return g;
}

export default {
  design, pre: 0, post: 1.35,
  build(ctx) {
    const { text } = ctx;
    const group = new THREE.Group(); ctx.scene.add(group);

    const gridMat = new THREE.ShaderMaterial({
      vertexShader: gridVS, fragmentShader: gridFS,
      uniforms: { reveal: { value: 0 } },
    });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(18, 12), gridMat);
    plane.rotation.x = -Math.PI / 2;
    group.add(plane);

    // 3 formal state nodes positioned in the lower two-thirds so headline breathes cleanly above
    const specs = [
      { pos: V(-2.25, 0, 1.55), accept: false, delay: .45 },
      { pos: V(0.05, 0, -0.35), accept: false, delay: .72 },
      { pos: V(2.2, 0, 1.45), accept: true, delay: 1.0 },
    ];
    const nodes = specs.map(sp => {
      const m = stateNodeMesh(sp.accept);
      m.position.copy(sp.pos);
      group.add(m);
      const ring = fatLine(
        Array.from({ length: 49 }, (_, j) => V(Math.cos(j / 48 * TAU) * .68, .015, Math.sin(j / 48 * TAU) * .68)),
        { color: sp.accept ? C.tealMid : C.ink, width: 2.2, opacity: .75 }
      );
      ring.position.copy(sp.pos);
      group.add(ring);
      return { m, ring, pos: sp.pos, delay: sp.delay, accept: sp.accept };
    });

    // Curved 3D Bezier transition arcs between states
    const p0 = specs[0].pos.clone().setY(.36);
    const p1 = specs[1].pos.clone().setY(.36);
    const p2 = specs[2].pos.clone().setY(.36);
    const e01 = arc(p0, p1, .55, V(-.3, .8, -.2), 36);
    const e12 = arc(p1, p2, .55, V(.3, .8, -.2), 36);
    const e20 = arc(p2, p0, .42, V(0, .65, .5), 36);

    const lines = [
      fatLine(e01, { color: C.ink, width: 3.5, opacity: .82 }),
      fatLine(e12, { color: C.teal, width: 4.0, opacity: .95 }),
      fatLine(e20, { color: '#94a3b8', width: 2.6, opacity: .65 }),
    ];
    lines.forEach(l => group.add(l));

    const travelPath = [...e01, ...e12.slice(1)];
    const orbGlow = glow(C.tealMid, .85, 0); group.add(orbGlow);
    const orbCore = new THREE.Mesh(
      new THREE.SphereGeometry(.12, 24, 16),
      new THREE.MeshBasicMaterial({ color: C.tealBright, toneMapped: false })
    );
    group.add(orbCore);

    const title = new Title({
      lines: [text.headline, text.headline2],
      accent: text.accent,
      x: 118, y: 62, size: 'xl', scrim: true,
    });

    const E = design.events;
    const cam = camPath([
      [0, [-.5, 7.6, 8.2], [0, .1, -.6], 30],
      [3.0, [.35, 5.8, 7.5], [.1, .2, -.2], 31, -.018],
      [6.0, [1.1, 4.3, 7.1], [.15, .45, 0], 32, -.02],
    ]);

    function update(d) {
      const gather = seg(d, design.duration - .08, design.duration + 1.05);
      gridMat.uniforms.reveal.value = eoe(seg(d, E.grid, E.grid + 1.15)) * .62 * (1 - eio(gather));

      for (const N of nodes) {
        const k = eoe(seg(d, N.delay, N.delay + .55));
        const b = back(seg(d, N.delay, N.delay + .62), 2.1);
        const g = eio(seg(gather, N.delay * .08, .78 + N.delay * .08));
        N.m.position.copy(N.pos).lerp(LOGO_POS, g);
        N.m.position.y += (1 - k) * 1.1 + Math.sin(d * 2.2 + N.pos.x) * .03 * k * (1 - g);
        N.m.scale.setScalar(Math.max(.001, b * (1 - g * .88)));
        N.m.rotation.y = d * .4 + g * 3.2;
        N.m.userData.shadow.material.opacity = k * (1 - g);
        const kr = seg(d, N.delay + .25, N.delay + 1.25);
        N.ring.visible = kr > 0 && kr < 1;
        N.ring.scale.setScalar(.25 + eoq(kr) * 1.45);
        N.ring.material.opacity = (1 - kr) * .78;
      }

      const kL = eio(seg(d, E.nodes + .85, E.nodes + 2.1));
      lines.forEach((l, i) => {
        const ki = eio(seg(kL, i * .18, .64 + i * .18));
        drawLine(l, ki);
        l.material.opacity = (i === 1 ? .95 : i === 0 ? .82 : .65) * (1 - gather * 1.8);
      });

      const kt = seg(d, E.token, E.token + 2.0);
      if (kt > 0 && kt < 1 && gather < .25) {
        const pt = along(travelPath, eio(kt));
        orbCore.position.copy(pt); orbGlow.position.copy(pt);
        orbCore.visible = true; orbGlow.material.opacity = Math.sin(kt * Math.PI) * .95;
      } else {
        orbCore.visible = false; orbGlow.material.opacity = 0;
      }
    }

    function type(d, t, on) { title.set(on ? d : -99, { tin: E.title, tout: E.titleOut }); }

    const cues = [
      [E.grid, 'swell', { d: 1.2 }],
      ...nodes.map((N, i) => [N.delay + .05, 'pop', { i }]),
      [E.title, 'title'],
      [E.title2, 'title'],
      [E.token, 'zip', { d: 1.5 }],
      [design.duration + .05, 'whoosh', { d: 1.0 }],
    ];

    return { group, update, camera: cam, type, titles: [title], cues };
  },
};
