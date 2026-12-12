// Scene 1 — Hook. Architectural Statecraft Studio island (real DFA blueprint melting softly into studio white)
// with 4 bespoke sculpted ceramic-and-slate 3D state pucks (engraved q0, q1, q2, concentric teal accept q3),
// glowing curved 3D transition tubes with conical arrowheads, floating monospace symbol pills (a, b, a),
// and a multi-layered glowing comet token gliding cleanly across q0 -> q1 -> q2 -> q3!
// At the cut, all pucks scale cleanly to 0 and hide BEFORE Scene 2 reveals the Statecraft emblem (zero leftover artifact!).
import * as THREE from 'three';
import { C } from '../brand.js';
import { glow, fatLine, drawLine, along, arc, canvas, canvasTex } from '../kit.js';
import { V, seg, eio, eoe, eoq, back, camPath, TAU } from '../util.js';
import { Title } from '../type.js';

const design = { duration: 8, events: { grid: 0, nodes: .55, title: 1.0, title2: 2.4, token: 3.4, titleOut: 6.8 } };
export const LOGO_POS = V(0, 2.35, .2);

const islandVS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const islandFS = `
varying vec2 vUv;
uniform sampler2D map;
uniform float reveal;
void main(){
  vec3 texCol = texture2D(map, vUv).rgb;
  // Soften real studio diagram into architectural blueprint watermark
  float lum = dot(texCol, vec3(0.299, 0.587, 0.114));
  vec3 tint = mix(vec3(0.95, 0.99, 0.985), vec3(lum) * 0.92 + vec3(0.06, 0.08, 0.08), 0.38);

  vec2 p = (vUv - .5) * 28.0;
  vec2 g1 = abs(fract(p - .5) - .5) / max(fwidth(p), vec2(0.002));
  float minor = 1.0 - min(min(g1.x, g1.y), 1.0);
  vec2 p2 = p * 0.2;
  vec2 g2 = abs(fract(p2 - .5) - .5) / max(fwidth(p2), vec2(0.002));
  float major = 1.0 - min(min(g2.x, g2.y), 1.0);

  float r = length((vUv - .5) * vec2(1.0, .74));
  float island = 1.0 - smoothstep(.24, .47, r);
  float rv = 1.0 - smoothstep(reveal - .14, reveal, r);
  float mask = island * rv;

  vec3 blueprint = mix(tint, vec3(0.06, 0.14, 0.18), minor * 0.055 + major * 0.11);
  vec3 finalCol = mix(vec3(1.0), blueprint, mask);
  gl_FragColor = vec4(finalCol, 1.0);
}`;

function stateCapTexture(label, isAccept) {
  const [c, ctx] = canvas(256, 256, 2);
  ctx.fillStyle = isAccept ? '#0F766E' : '#FFFFFF';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle radial surface sheen
  const g = ctx.createRadialGradient(96, 84, 16, 128, 128, 140);
  g.addColorStop(0, isAccept ? 'rgba(94,234,212,0.28)' : 'rgba(241,245,249,0.65)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  // Outer engraved rim ring
  ctx.strokeStyle = isAccept ? '#99F6E4' : '#0F172A';
  ctx.lineWidth = isAccept ? 9 : 10;
  ctx.beginPath();
  ctx.arc(128, 128, 108, 0, TAU);
  ctx.stroke();

  // Concentric double accept ring
  if (isAccept) {
    ctx.strokeStyle = 'rgba(255,255,255,0.88)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(128, 128, 88, 0, TAU);
    ctx.stroke();
  }

  // Crisp Geist Mono formal label
  ctx.fillStyle = isAccept ? '#FFFFFF' : '#0F172A';
  ctx.font = '700 84px "Geist Mono", ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 128, 134);

  const tex = canvasTex(c);
  tex.anisotropy = 8;
  return tex;
}

function symbolPillMesh(sym, accent = false) {
  const [c, ctx] = canvas(96, 64, 2);
  ctx.beginPath();
  ctx.roundRect(6, 6, 84, 52, 18);
  ctx.fillStyle = accent ? '#0F766E' : '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = accent ? '#2DD4BF' : '#CBD5E1';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = accent ? '#FFFFFF' : '#0F172A';
  ctx.font = '700 32px "Geist Mono", ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(sym, 48, 34);

  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(.46, .31),
    new THREE.MeshBasicMaterial({ map: canvasTex(c), transparent: true, depthWrite: false, toneMapped: false })
  );
  return m;
}

function statePuckMesh(label, isInitial = false, isAccept = false) {
  const g = new THREE.Group();
  const radius = isAccept ? .50 : .46;
  const height = .20;

  // Sculpted ceramic/slate cylindrical body
  const sideMat = new THREE.MeshPhysicalMaterial({
    color: isAccept ? '#0D5E58' : '#1E293B',
    roughness: .28,
    metalness: .18,
    clearcoat: .75,
    clearcoatRoughness: .2,
  });
  const topMat = new THREE.MeshPhysicalMaterial({
    map: stateCapTexture(label, isAccept),
    roughness: .22,
    metalness: .04,
    clearcoat: .8,
    clearcoatRoughness: .16,
  });
  const puck = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius * 1.03, height, 48, 1),
    [sideMat, topMat, sideMat]
  );
  puck.position.y = height / 2 + .02;
  puck.rotation.y = Math.PI / 2;
  g.add(puck);

  // Polished metallic bevel ring around top rim
  const bezel = new THREE.Mesh(
    new THREE.TorusGeometry(radius, .024, 16, 48),
    new THREE.MeshPhysicalMaterial({
      color: isAccept ? C.tealBright : '#334155',
      roughness: .2,
      metalness: .35,
      clearcoat: .9,
    })
  );
  bezel.rotation.x = Math.PI / 2;
  bezel.position.y = height + .02;
  g.add(bezel);

  // Active luminous ring (ignites brightly when comet arrives!)
  const activeRing = new THREE.Mesh(
    new THREE.TorusGeometry(radius + .09, .022, 16, 48),
    new THREE.MeshBasicMaterial({
      color: isAccept ? C.emerald : C.tealBright,
      transparent: true,
      opacity: 0,
      toneMapped: false,
      depthWrite: false,
    })
  );
  activeRing.rotation.x = Math.PI / 2;
  activeRing.position.y = height + .025;
  g.add(activeRing);

  // Incoming start arrow indicator on q0
  if (isInitial) {
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(.024, .024, .52, 12),
      new THREE.MeshPhysicalMaterial({ color: C.teal, roughness: .25, metalness: .1 })
    );
    shaft.rotation.z = Math.PI / 2;
    shaft.position.set(-(radius + .42), height * .55, 0);
    g.add(shaft);

    const head = new THREE.Mesh(
      new THREE.ConeGeometry(.075, .18, 16),
      new THREE.MeshPhysicalMaterial({ color: C.teal, roughness: .2, metalness: .15 })
    );
    head.rotation.z = -Math.PI / 2;
    head.position.set(-(radius + .13), height * .55, 0);
    g.add(head);
  }

  // Soft studio contact shadow
  const [sc, sx] = canvas(64, 64, 2);
  const gr = sx.createRadialGradient(32, 32, 4, 32, 32, 32);
  gr.addColorStop(0, 'rgba(15,23,42,.42)');
  gr.addColorStop(1, 'rgba(15,23,42,0)');
  sx.fillStyle = gr; sx.fillRect(0, 0, 64, 64);
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2.75, radius * 2.75),
    new THREE.MeshBasicMaterial({ map: canvasTex(sc), transparent: true, depthWrite: false, toneMapped: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = .008;
  g.add(shadow);

  g.userData = { shadow, activeRing, puck, height };
  return g;
}

export default {
  design, pre: 0, post: 1.0,
  build(ctx) {
    const { T, text } = ctx;
    const group = new THREE.Group(); ctx.scene.add(group);

    // Architectural Statecraft Studio blueprint island floor
    const studioTex = T['assets/web/studio-regex-dfa.jpg'];
    const gridMat = new THREE.ShaderMaterial({
      vertexShader: islandVS, fragmentShader: islandFS,
      uniforms: { map: { value: studioTex }, reveal: { value: 0 } },
    });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(17.5, 11.2), gridMat);
    plane.rotation.x = -Math.PI / 2;
    group.add(plane);

    // 4 sculpted 3D state pucks forming an unmistakable left-to-right formal automaton (q0 -> q1 -> q2 -> q3)
    const specs = [
      { label: 'q0', pos: V(-2.85, 0, 1.35), initial: true, accept: false, delay: .55 },
      { label: 'q1', pos: V(-0.92, 0, 0.35), initial: false, accept: false, delay: .82 },
      { label: 'q2', pos: V(0.95, 0, 1.15), initial: false, accept: false, delay: 1.08 },
      { label: 'q3', pos: V(2.85, 0, 0.45), initial: false, accept: true, delay: 1.35 },
    ];

    const nodes = specs.map(sp => {
      const m = statePuckMesh(sp.label, sp.initial, sp.accept);
      m.position.copy(sp.pos);
      group.add(m);
      const ring = fatLine(
        Array.from({ length: 49 }, (_, j) => V(Math.cos(j / 48 * TAU) * .72, .02, Math.sin(j / 48 * TAU) * .72)),
        { color: sp.accept ? C.tealMid : C.ink, width: 2.4, opacity: .82 }
      );
      ring.position.copy(sp.pos);
      group.add(ring);
      return { m, ring, pos: sp.pos, delay: sp.delay, accept: sp.accept };
    });

    // Curved 3D transition arcs + conical arrowheads + floating monospace symbol pills (a, b, a)
    const hY = .24;
    const pts = specs.map(s => s.pos.clone().setY(hY));
    const curves = [
      { pts: arc(pts[0], pts[1], .44, V(-.08, .85, -.25), 36), sym: 'a', color: C.ink, accent: false },
      { pts: arc(pts[1], pts[2], .42, V(0, .82, .25), 36), sym: 'b', color: C.ink, accent: false },
      { pts: arc(pts[2], pts[3], .48, V(.08, .88, -.25), 36), sym: 'a', color: C.teal, accent: true },
    ];

    const edges = curves.map(c => {
      const baseLine = fatLine(c.pts, { color: c.color, width: 4.0, opacity: .86 });
      const glowLine = fatLine(c.pts, { color: c.accent ? C.emerald : C.tealBright, width: 6.4, opacity: 0 });
      group.add(baseLine);
      group.add(glowLine);

      // 3D arrowhead positioned at 84% of curve pointing cleanly into target state rim
      const tipIdx = Math.floor(c.pts.length * .82);
      const tipPos = c.pts[tipIdx].clone();
      const dir = c.pts[tipIdx + 1].clone().sub(c.pts[tipIdx - 1]).normalize();
      const arrow = new THREE.Mesh(
        new THREE.ConeGeometry(.075, .20, 16),
        new THREE.MeshPhysicalMaterial({ color: c.color, roughness: .22, metalness: .15 })
      );
      arrow.position.copy(tipPos);
      arrow.quaternion.setFromUnitVectors(V(0, 1, 0), dir);
      group.add(arrow);

      // Floating symbol pill centered above arc apex
      const mid = c.pts[Math.floor(c.pts.length / 2)].clone();
      const pill = symbolPillMesh(c.sym, c.accent);
      pill.position.copy(mid).add(V(0, .38, 0));
      group.add(pill);

      return { ...c, baseLine, glowLine, arrow, pill };
    });

    // High-contrast glowing comet token (NormalBlending saturated teal aura so it pops brightly on light studio paper!)
    function lightGlow(color, size) {
      const [c, cx] = canvas(128, 128, 2);
      const gr = cx.createRadialGradient(64, 64, 4, 64, 64, 62);
      gr.addColorStop(0, 'rgba(255,255,255,0.95)');
      gr.addColorStop(.26, color);
      gr.addColorStop(.58, color.replace('1)', '0.38)'));
      gr.addColorStop(1, 'rgba(20,184,166,0)');
      cx.fillStyle = gr; cx.fillRect(0, 0, 128, 128);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: canvasTex(c), transparent: true, opacity: 0, depthWrite: false, toneMapped: false,
      }));
      sp.scale.setScalar(size);
      return sp;
    }
    const cometGlow = lightGlow('rgba(13,148,136,1)', .92); group.add(cometGlow);
    const cometCore = new THREE.Mesh(
      new THREE.SphereGeometry(.12, 24, 16),
      new THREE.MeshBasicMaterial({ color: '#0F766E', toneMapped: false })
    );
    group.add(cometCore);
    const tail1 = lightGlow('rgba(20,184,166,1)', .56); group.add(tail1);
    const tail2 = lightGlow('rgba(45,212,191,1)', .36); group.add(tail2);

    const title = new Title({
      lines: [text.headline, text.headline2],
      accent: text.accent,
      x: 112, y: 58, size: 'xl', scrim: true,
    });

    const E = design.events;
    const cam = camPath([
      [0, [-.55, 7.3, 8.6], [0, .15, .35], 30],
      [4.2, [.25, 5.7, 7.9], [.05, .22, .55], 31, -.014],
      [8.0, [1.05, 4.3, 7.2], [.1, .55, .25], 32, -.018],
    ]);

    function update(d) {
      // Clean exit gather AFTER scene cut (strictly completes & hides by d = duration + 0.85 BEFORE emblem appears!)
      const gather = seg(d, design.duration - .02, design.duration + .82);
      gridMat.uniforms.reveal.value = eoe(seg(d, E.grid, E.grid + 1.25)) * .64 * (1 - eio(gather));

      // Comet runs across the 3 edges sequentially during [E.token, E.token + 3.1]
      const cometSpan = 3.1;
      const ktGlobal = seg(d, E.token, E.token + cometSpan);

      nodes.forEach((N, idx) => {
        const k = eoe(seg(d, N.delay, N.delay + .55));
        const b = back(seg(d, N.delay, N.delay + .62), 1.9);
        const g = eio(seg(gather, idx * .06, .74 + idx * .06));
        const sc = Math.max(0, b * (1 - g * 1.18));

        // Hide strictly before reaching center of Statecraft emblem (ZERO stray sphere artifact!)
        N.m.visible = sc > .015 && g < .84;
        if (N.m.visible) {
          N.m.position.copy(N.pos).lerp(LOGO_POS, g);
          N.m.position.y += (1 - k) * 1.0 + Math.sin(d * 2.0 + idx * 1.3) * .022 * k * (1 - g);
          N.m.scale.setScalar(sc);
          N.m.rotation.y = g * 2.8;
          N.m.userData.shadow.material.opacity = k * (1 - g);

          // Illuminate active ring as comet arrives at each state!
          const arriveT = idx === 0 ? 0 : idx / 3;
          const pulse = ktGlobal > arriveT ? Math.exp(-(ktGlobal - arriveT) * 7.5) : 0;
          const steadyAccept = N.accept && ktGlobal >= .96 ? .95 : 0;
          N.m.userData.activeRing.material.opacity = Math.max(pulse * .95, steadyAccept) * (1 - g);
        }

        const kr = seg(d, N.delay + .22, N.delay + 1.2);
        N.ring.visible = kr > 0 && kr < 1 && g < .1;
        N.ring.scale.setScalar(.3 + eoq(kr) * 1.55);
        N.ring.material.opacity = (1 - kr) * .8;
      });

      const kL = eio(seg(d, E.nodes + 1.1, E.nodes + 2.45));
      edges.forEach((ed, i) => {
        const ki = eio(seg(kL, i * .22, .56 + i * .22));
        const fadeOut = 1 - Math.min(1, gather * 2.2);
        drawLine(ed.baseLine, ki);
        ed.baseLine.material.opacity = .86 * fadeOut;
        ed.baseLine.visible = fadeOut > .02;

        // Luminous edge glow sweeps right in sync with comet segment i/3 .. (i+1)/3
        const segK = seg(ktGlobal, i / 3, (i + 1) / 3);
        drawLine(ed.glowLine, eio(segK));
        ed.glowLine.material.opacity = (segK > 0 ? Math.min(1, segK * 2.5) * .92 : 0) * fadeOut;
        ed.glowLine.visible = segK > 0 && fadeOut > .02;

        const ka = back(seg(ki, .65, 1), 1.6);
        ed.arrow.visible = ka > .02 && fadeOut > .02;
        ed.arrow.scale.setScalar(Math.max(.001, ka * fadeOut));

        const kp = back(seg(ki, .45, .95), 1.7);
        ed.pill.visible = kp > .02 && fadeOut > .02;
        ed.pill.scale.setScalar(Math.max(.001, kp * fadeOut));
        ed.pill.lookAt(ctx.camera.position);
      });

      // Multi-layer glowing comet traveling along the active segment
      if (ktGlobal > .005 && ktGlobal < .995 && gather < .15) {
        const segFloat = ktGlobal * 3;
        const segIdx = Math.min(2, Math.floor(segFloat));
        const localK = eio(segFloat - segIdx);
        const ptsArr = edges[segIdx].pts;
        const pt = along(ptsArr, localK);
        const pt1 = along(ptsArr, Math.max(0, localK - .07));
        const pt2 = along(ptsArr, Math.max(0, localK - .15));
        const env = Math.sin(Math.min(1, ktGlobal * 10) * Math.PI / 2) * Math.sin(Math.min(1, (1 - ktGlobal) * 10) * Math.PI / 2);

        cometCore.position.copy(pt);
        cometGlow.position.copy(pt);
        cometGlow.material.color.set(segIdx === 2 ? C.emerald : C.tealBright);
        cometCore.visible = true;
        cometGlow.material.opacity = env * .98;

        tail1.position.copy(pt1); tail1.material.opacity = env * .65;
        tail2.position.copy(pt2); tail2.material.opacity = env * .38;
      } else {
        cometCore.visible = false;
        cometGlow.material.opacity = 0;
        tail1.material.opacity = 0;
        tail2.material.opacity = 0;
      }
    }

    function type(d, t, on) { title.set(on ? d : -99, { tin: E.title, tout: E.titleOut }); }

    const cues = [
      [E.grid, 'swell', { d: 1.3 }],
      ...nodes.map((N, i) => [N.delay + .05, 'pop', { i }]),
      [E.title, 'title'],
      [E.title2, 'title'],
      [E.token, 'blip', { i: 0 }],
      [E.token + 1.03, 'blip', { i: 1 }],
      [E.token + 2.06, 'blip', { i: 2 }],
      [E.token + 3.05, 'lock'],
      [design.duration + .02, 'whoosh', { d: .85 }],
    ];

    return { group, update, camera: cam, type, titles: [title], cues };
  },
};
