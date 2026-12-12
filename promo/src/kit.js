// Reusable 3D scene components: browser frame, rounded slabs, soft shadows, glows, animated 3D curves.
import * as THREE from 'three';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { C, SANS } from './brand.js';

let ANISO = 8;
const loader = new THREE.TextureLoader();
const cache = new Map();
export function setAniso(a) { ANISO = a; }

export function tex(url) {
  if (cache.has(url)) return cache.get(url);
  const p = new Promise((res, rej) => loader.load(url, t => {
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; res(t);
  }, undefined, () => rej(new Error('missing ' + url))));
  cache.set(url, p); return p;
}
export async function loadAll(urls) { const out = {}; await Promise.all(urls.map(async u => { out[u] = await tex(u); })); return out; }
export function canvasTex(cv) { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO; return t; }
export function canvas(w, h, s = 2) { const c = document.createElement('canvas'); c.width = w * s; c.height = h * s; const x = c.getContext('2d'); x.scale(s, s); return [c, x]; }

export function rrGeo(w, h, r, seg = 10) {
  const [tl, tr, br, bl] = Array.isArray(r) ? r : [r, r, r, r];
  const s = new THREE.Shape(), x0 = -w / 2, y0 = -h / 2, x1 = w / 2, y1 = h / 2;
  s.moveTo(x0 + bl, y0); s.lineTo(x1 - br, y0); if (br) s.quadraticCurveTo(x1, y0, x1, y0 + br);
  s.lineTo(x1, y1 - tr); if (tr) s.quadraticCurveTo(x1, y1, x1 - tr, y1);
  s.lineTo(x0 + tl, y1); if (tl) s.quadraticCurveTo(x0, y1, x0, y1 - tl);
  s.lineTo(x0, y0 + bl); if (bl) s.quadraticCurveTo(x0, y0, x0 + bl, y0);
  const g = new THREE.ShapeGeometry(s, seg);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - x0) / w, (p.getY(i) - y0) / h);
  return g;
}

export function slabGeo(w, h, r, depth, bevel = .006) {
  const s = new THREE.Shape(), x0 = -w / 2 + bevel, y0 = -h / 2 + bevel, x1 = w / 2 - bevel, y1 = h / 2 - bevel, rr = Math.max(.001, r - bevel);
  s.moveTo(x0 + rr, y0); s.lineTo(x1 - rr, y0); s.quadraticCurveTo(x1, y0, x1, y0 + rr); s.lineTo(x1, y1 - rr); s.quadraticCurveTo(x1, y1, x1 - rr, y1);
  s.lineTo(x0 + rr, y1); s.quadraticCurveTo(x0, y1, x0, y1 - rr); s.lineTo(x0, y0 + rr); s.quadraticCurveTo(x0, y0, x0 + rr, y0);
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(.001, depth - 2 * bevel), bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 10 });
  g.translate(0, 0, -depth + bevel);
  return g;
}

export function cover(t, a, focusY = 0) {
  const ia = t.image.width / t.image.height; t.repeat.set(1, 1); t.offset.set(0, 0);
  if (ia > a) { t.repeat.x = a / ia; t.offset.x = (1 - t.repeat.x) / 2; }
  else { t.repeat.y = ia / a; t.offset.y = (1 - t.repeat.y) * focusY; }
  return t;
}

let SHADOW = null, GLOW = null;
function shadowTex() {
  if (SHADOW) return SHADOW;
  const [c, x] = canvas(256, 256, 1);
  const g = x.createRadialGradient(128, 128, 10, 128, 128, 128);
  g.addColorStop(0, 'rgba(15,23,42,1)'); g.addColorStop(.45, 'rgba(15,23,42,.52)'); g.addColorStop(1, 'rgba(15,23,42,0)');
  x.fillStyle = g; x.fillRect(0, 0, 256, 256); return (SHADOW = canvasTex(c));
}
export function glowTex() {
  if (GLOW) return GLOW;
  const [c, x] = canvas(256, 256, 1);
  const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.2, 'rgba(255,255,255,.68)'); g.addColorStop(.52, 'rgba(255,255,255,.15)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 256, 256); return (GLOW = canvasTex(c));
}
export function dropShadow(w, h, opacity = .22, spread = 1.0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.18 * spread, h * 1.32 * spread), new THREE.MeshBasicMaterial({ map: shadowTex(), transparent: true, opacity, depthWrite: false, toneMapped: false }));
  m.position.set(0, -h * .07, -.06); m.renderOrder = -5; m.userData.base = opacity; return m;
}
export function glow(color = C.tealMid, size = 1, opacity = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  s.scale.setScalar(size); return s;
}

export const screenMat = (map, opts = {}) => new THREE.MeshBasicMaterial({ map, toneMapped: false, transparent: false, side: THREE.FrontSide, ...opts });
const bodyMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .35, metalness: 0 });
const edgeMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: .4, metalness: 0 });

export function fade(obj, k) {
  obj.visible = k > .002;
  obj.traverse(o => {
    if (!o.material) return;
    const ms = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of ms) {
      if (m.userData.op === undefined) { m.userData.op = m.opacity; m.userData.tr = m.transparent; }
      const tr = k < .999 || m.userData.tr;
      if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; }
      m.opacity = m.userData.op * k;
    }
  });
}

function chromeCanvas(wpx, label, dark = false) {
  const h = 44, [c, x] = canvas(wpx, h, 2);
  x.fillStyle = dark ? '#0f172a' : '#ffffff'; x.fillRect(0, 0, wpx, h);
  x.fillStyle = dark ? '#1e293b' : '#e2e8f0'; x.fillRect(0, h - 1, wpx, 1);
  ['#ff5f57', '#febc2e', '#28c840'].forEach((col, i) => { x.fillStyle = col; x.beginPath(); x.arc(22 + i * 20, h / 2, 6, 0, 7); x.fill(); });
  const pw = Math.min(440, wpx * .38), px = (wpx - pw) / 2;
  x.fillStyle = dark ? '#1e293b' : '#f1f5f9'; x.beginPath(); x.roundRect(px, 9, pw, h - 18, 13); x.fill();
  x.fillStyle = dark ? '#94a3b8' : C.muted; x.font = `500 14px ${SANS}`; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(label, wpx / 2 + 6, h / 2 + 1);
  x.strokeStyle = dark ? '#2dd4bf' : '#0f766e'; x.lineWidth = 1.6; x.beginPath(); x.arc(px + 22, h / 2, 4.5, 0, 7); x.stroke();
  return c;
}

export function browser(map, { w = 5.2, label = 'statecraft.app', radius = .06, thick = .032, shadow = .28 } = {}) {
  const g = new THREE.Group();
  const ia = map.image.width / map.image.height;
  const ch = w * 44 / 1400;
  const sh = w / ia;
  const h = sh + ch;
  const t = map.clone(); t.needsUpdate = true; cover(t, w / sh, 1);
  const shot = new THREE.Mesh(rrGeo(w, sh, [0, 0, radius, radius]), screenMat(t));
  shot.position.y = -ch / 2; g.add(shot);

  const lightChrome = canvasTex(chromeCanvas(1400, label, false));
  const darkChrome = canvasTex(chromeCanvas(1400, label, true));
  const bar = new THREE.Mesh(rrGeo(w, ch, [radius, radius, 0, 0]), screenMat(lightChrome));
  bar.position.y = h / 2 - ch / 2; g.add(bar);

  const body = new THREE.Mesh(slabGeo(w + .014, h + .014, radius + .007, thick), [bodyMat.clone(), edgeMat.clone()]);
  body.position.z = -.002; g.add(body);
  if (shadow) g.add(dropShadow(w, h, shadow));

  const setDarkChrome = isDark => {
    const target = isDark ? darkChrome : lightChrome;
    if (bar.material.map !== target) { bar.material.map = target; bar.material.needsUpdate = true; }
    body.material[0].color.set(isDark ? '#0f172a' : '#ffffff');
    body.material[1].color.set(isDark ? '#334155' : '#cbd5e1');
  };

  g.userData = { w, h, sh, ch, shot, bar, setDarkChrome, kind: 'browser' };
  return g;
}

export function fatLine(points, { color = C.teal, width = 2.5, opacity = 1, dashed = false, dash = .1, gap = .08 } = {}) {
  const geo = new LineGeometry(); geo.setPositions(points.flatMap(p => [p.x, p.y, p.z]));
  const mat = new LineMaterial({ color, linewidth: width, transparent: true, opacity, dashed, dashSize: dash, gapSize: gap, worldUnits: false, depthWrite: false, toneMapped: false });
  mat.resolution.set(1920, 1080);
  const l = new Line2(geo, mat); l.computeLineDistances(); l.userData.points = points; l.renderOrder = 2;
  return l;
}

export function drawLine(l, k, pts = l.userData.points) {
  const P = pts, n = P.length; let L = 0; const segs = [];
  for (let i = 1; i < n; i++) { const d = P[i].distanceTo(P[i - 1]); segs.push(d); L += d; }
  let rem = Math.max(1e-4, k) * L; const out = [P[0].x, P[0].y, P[0].z];
  for (let i = 1; i < n; i++) {
    if (rem >= segs[i - 1]) { out.push(P[i].x, P[i].y, P[i].z); rem -= segs[i - 1]; continue; }
    const f = rem / segs[i - 1], a = P[i - 1], b = P[i]; out.push(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f, a.z + (b.z - a.z) * f); break;
  }
  if (out.length === 3) out.push(P[0].x + 1e-4, P[0].y, P[0].z);
  const g = new LineGeometry(); g.setPositions(out); l.geometry.dispose(); l.geometry = g; l.computeLineDistances();
  l.visible = k > .001;
}

export function along(pts, k) {
  let L = 0; const segs = []; for (let i = 1; i < pts.length; i++) { const d = pts[i].distanceTo(pts[i - 1]); segs.push(d); L += d; }
  let rem = Math.min(1, Math.max(0, k)) * L;
  for (let i = 1; i < pts.length; i++) { if (rem <= segs[i - 1]) return pts[i - 1].clone().lerp(pts[i], rem / segs[i - 1]); rem -= segs[i - 1]; }
  return pts[pts.length - 1].clone();
}

export function arc(a, b, h = .5, up = new THREE.Vector3(0, 1, 0), n = 36) {
  const m = a.clone().lerp(b, .5).addScaledVector(up, h), out = [];
  for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; out.push(new THREE.Vector3().addScaledVector(a, u * u).addScaledVector(m, 2 * u * t).addScaledVector(b, t * t)); }
  return out;
}
