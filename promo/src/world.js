// Renderer, camera, lighting, and Statecraft ambient sky (daylight paper + mint/sky halos, smoothly shifting to dark slate for the PDA room).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { C } from './brand.js';

export const W = 1920, H = 1080;

const skyVS = `varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_Position.z = gl_Position.w; }`;
const skyFS = `
varying vec3 vDir;
uniform vec3 top, bottom, h1, h2, h3, dTop, dBottom, g1, g2;
uniform vec3 p1, p2, p3, q1, q2;
uniform float dark, time, glowAmt;
float blob(vec3 d, vec3 c, float r){ float a = acos(clamp(dot(d, normalize(c)), -1., 1.)); return exp(-a*a/(r*r)); }
void main(){
  vec3 d = normalize(vDir);
  float y = smoothstep(-.55, .75, d.y);
  vec3 L = mix(bottom, top, y);
  L = mix(L, h1, .65 * blob(d, p1, .55));
  L = mix(L, h2, .72 * blob(d, p2, .50));
  L = mix(L, h3, .55 * blob(d, p3, .45));
  vec3 D = mix(dBottom, dTop, y);
  D += g1 * glowAmt * blob(d, q1, .45) + g2 * glowAmt * .75 * blob(d, q2, .40);
  vec3 col = mix(L, D, dark);
  float n = fract(sin(dot(gl_FragCoord.xy + time, vec2(12.9898, 78.233))) * 43758.5453);
  gl_FragColor = vec4(col + (n - .5) / 255., 1.);
}`;

export function makeWorld() {
  const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H);
  renderer.domElement.className = 'gl';
  document.body.prepend(renderer.domElement);
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.localClippingEnabled = true;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const ANISO = renderer.capabilities.getMaxAnisotropy();

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, W / H, .05, 400);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
  scene.environmentIntensity = .88;

  const hemi = new THREE.HemisphereLight(0xf8fafc, 0xe2e8f0, 1.45); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(-4, 6, 5); scene.add(key);
  const rim = new THREE.DirectionalLight(0x99f6e4, 1.5); rim.position.set(5, 2, -6); scene.add(rim);

  const col = c => new THREE.Color(c);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 48, 24), new THREE.ShaderMaterial({
    vertexShader: skyVS, fragmentShader: skyFS, side: THREE.BackSide, depthWrite: false, depthTest: false, toneMapped: false,
    uniforms: {
      top: { value: col('#ffffff') }, bottom: { value: col('#f1f5f9') },
      h1: { value: col(C.haloSky) }, h2: { value: col(C.haloMint) }, h3: { value: col(C.haloSlate) },
      dTop: { value: col('#0f172a') }, dBottom: { value: col('#060a12') },
      g1: { value: col('#0f766e') }, g2: { value: col('#14b8a6') },
      p1: { value: new THREE.Vector3(-.6, .25, -1) }, p2: { value: new THREE.Vector3(.7, -.15, -1) }, p3: { value: new THREE.Vector3(.1, .6, -1) },
      q1: { value: new THREE.Vector3(-.5, .15, -1) }, q2: { value: new THREE.Vector3(.55, -.2, -1) },
      dark: { value: 0 }, time: { value: 0 }, glowAmt: { value: .36 },
    },
  }));
  sky.renderOrder = -1000; sky.frustumCulled = false; scene.add(sky);
  scene.fog = new THREE.Fog(new THREE.Color('#ffffff'), 14, 44);

  const fwd = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3();
  function ambience(t, dark) {
    const u = sky.material.uniforms;
    sky.position.copy(camera.position);
    camera.getWorldDirection(fwd); right.crossVectors(fwd, camera.up).normalize(); up.crossVectors(right, fwd).normalize();
    const place = (v, a, b, c) => v.copy(fwd).multiplyScalar(1).addScaledVector(right, a).addScaledVector(up, b).addScaledVector(fwd, c).normalize();
    place(u.p1.value, -.62 + .10 * Math.sin(t * .21), .30 + .06 * Math.sin(t * .17 + 1), 0);
    place(u.p2.value, .66 + .08 * Math.sin(t * .19 + 2), -.22 + .07 * Math.sin(t * .23), 0);
    place(u.p3.value, .05 + .14 * Math.sin(t * .13 + 4), .58 + .05 * Math.sin(t * .29), 0);
    place(u.q1.value, -.52 + .08 * Math.sin(t * .28), .1, 0);
    place(u.q2.value, .58, -.22 + .06 * Math.sin(t * .25), 0);
    u.dark.value = dark; u.time.value = (t * 30) % 97;
    scene.fog.color.set('#ffffff').lerp(new THREE.Color('#090d16'), dark);
    hemi.intensity = 1.45 - .85 * dark; key.intensity = 2.2 - 1.1 * dark;
    rim.color.set(dark > .5 ? 0x2dd4bf : 0x99f6e4); rim.intensity = 1.5 + 1.2 * dark;
    scene.environmentIntensity = .88 - .48 * dark;
  }
  return { renderer, scene, camera, sky, ambience, ANISO };
}
