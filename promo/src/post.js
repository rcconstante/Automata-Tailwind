// Multi-sample motion blur + physical depth of field + subtle bloom + film grade.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

const VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
const cocShader = {
  uniforms: { tColor: { value: null }, tDepth: { value: null }, focus: { value: 5 }, aper: { value: 3.5 }, maxCoc: { value: 8 }, maxFg: { value: 5 }, near: { value: .05 }, far: { value: 400 } },
  vertexShader: VS,
  fragmentShader: `
    #include <packing>
    varying vec2 vUv; uniform sampler2D tColor, tDepth; uniform float focus, aper, maxCoc, maxFg, near, far;
    void main(){
      float d = texture2D(tDepth, vUv).x;
      float z = d >= 1.0 ? far : -perspectiveDepthToViewZ(d, near, far);
      float c = clamp(aper * (1.0/focus - 1.0/z), -maxFg, maxCoc);
      gl_FragColor = vec4(texture2D(tColor, vUv).rgb, c);
    }`
};
const gatherShader = {
  uniforms: { tIn: { value: null }, res: { value: new THREE.Vector2(1920, 1080) }, maxCoc: { value: 8 } },
  vertexShader: VS,
  fragmentShader: `
    varying vec2 vUv; uniform sampler2D tIn; uniform vec2 res; uniform float maxCoc;
    void main(){
      vec4 c0 = texture2D(tIn, vUv); float a0 = abs(c0.a);
      if (maxCoc < .5) { gl_FragColor = vec4(c0.rgb, 1.); return; }
      vec3 acc = c0.rgb / (a0*a0 + 1.); float wsum = 1. / (a0*a0 + 1.);
      const int N = 48;
      for (int i = 0; i < N; i++) {
        float r = maxCoc * sqrt((float(i) + .5) / float(N));
        float th = float(i) * 2.39996;
        vec2 off = vec2(cos(th), sin(th)) * r / res;
        vec4 s = texture2D(tIn, vUv + off);
        float sa = abs(s.a);
        if (s.a > c0.a) sa = min(sa, max(a0, 0.));
        float w = smoothstep(r - 1.5, r + .5, sa) / (sa*sa + 1.);
        acc += s.rgb * w; wsum += w;
      }
      gl_FragColor = vec4(acc / wsum, 1.);
    }`
};

class DofScene {
  constructor(scene, camera, w, h) {
    this.scene = scene; this.camera = camera;
    this.rt = new THREE.WebGLRenderTarget(w, h, { samples: 4, type: THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(w, h, THREE.FloatType) });
    this.rtC = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType });
    this.coc = new FullScreenQuad(new THREE.ShaderMaterial(cocShader));
    this.gat = new FullScreenQuad(new THREE.ShaderMaterial(gatherShader));
    this.gat.material.uniforms.res.value.set(w, h);
    this.focus = 5; this.aper = 3.5; this.maxCoc = 8; this.maxFg = 5;
  }
  render(renderer, target) {
    renderer.setRenderTarget(this.rt); renderer.clear(); renderer.render(this.scene, this.camera);
    const u = this.coc.material.uniforms;
    u.tColor.value = this.rt.texture; u.tDepth.value = this.rt.depthTexture; u.focus.value = this.focus; u.aper.value = this.aper;
    u.maxCoc.value = this.maxCoc; u.maxFg.value = this.maxFg; u.near.value = this.camera.near; u.far.value = this.camera.far;
    renderer.setRenderTarget(this.rtC); this.coc.render(renderer);
    const g = this.gat.material.uniforms; g.tIn.value = this.rtC.texture; g.maxCoc.value = Math.max(this.maxCoc, this.maxFg);
    renderer.setRenderTarget(target); this.gat.render(renderer);
  }
}

class AccumPass extends Pass {
  constructor(dof, w, h) {
    super(); this.dof = dof; this.needsSwap = true; this.N = 4; this.setSub = null;
    this.tmp = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType });
    this.quad = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: { tex: { value: null }, k: { value: 1 } }, vertexShader: VS,
      fragmentShader: `varying vec2 vUv; uniform sampler2D tex; uniform float k; void main(){ gl_FragColor = vec4(texture2D(tex, vUv).rgb * k, k); }`,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor,
      depthTest: false, depthWrite: false, transparent: true
    }));
  }
  render(renderer, writeBuffer) {
    const ac = renderer.autoClear; renderer.autoClear = false;
    renderer.setRenderTarget(writeBuffer); renderer.setClearColor(0x000000, 0); renderer.clear();
    for (let i = 0; i < this.N; i++) {
      this.setSub(i, this.N);
      this.dof.render(renderer, this.tmp);
      renderer.setRenderTarget(writeBuffer);
      this.quad.material.uniforms.tex.value = this.tmp.texture; this.quad.material.uniforms.k.value = 1 / this.N;
      this.quad.render(renderer);
    }
    renderer.autoClear = ac;
  }
}

const gradeShader = {
  uniforms: { tDiffuse: { value: null }, vig: { value: .06 }, contrast: { value: .03 }, sat: { value: 1.04 }, tint: { value: new THREE.Vector3(1, 1, 1) }, flash: { value: 0 }, flashCol: { value: new THREE.Vector3(1, 1, 1) } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
  fragmentShader: `varying vec2 vUv; uniform sampler2D tDiffuse; uniform float vig, contrast, sat, flash; uniform vec3 tint, flashCol;
    void main(){ vec4 c = texture2D(tDiffuse, vUv); vec2 d = vUv - .5; d.x *= 1.25; float v = 1. - vig * smoothstep(.25, .92, length(d));
      c.rgb = c.rgb * v * tint;
      float l = dot(c.rgb, vec3(.2126, .7152, .0722)); c.rgb = mix(vec3(l), c.rgb, sat);
      c.rgb = c.rgb * (1. + contrast) / (1. + contrast * c.rgb / (c.rgb + .6));
      c.rgb = mix(c.rgb, flashCol, flash);
      gl_FragColor = c; }`
};

export function makePost(renderer, scene, camera, w, h) {
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType }));
  const dof = new DofScene(scene, camera, w, h);
  const accum = new AccumPass(dof, w, h);
  const bloom = new UnrealBloomPass(new THREE.Vector2(w, h), .14, .45, 1.0);
  const grade = new ShaderPass(gradeShader);
  composer.addPass(accum); composer.addPass(bloom); composer.addPass(grade); composer.addPass(new OutputPass());
  return { composer, dof, accum, bloom, grade };
}
