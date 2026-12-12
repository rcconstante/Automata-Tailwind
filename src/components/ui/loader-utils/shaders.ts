/**
 * WebGL fragment shaders & color utilities for the Statecraft Shader Loader.
 * Supports three geometric SDF shapes (1: sphere, 2: swirl, 3: ripple)
 * across three visual treatments (plain, blur, dither).
 */

export function hexToRgba(input: string): [number, number, number, number] {
  if (!input || input === "transparent") {
    return [0, 0, 0, 0];
  }

  let value = input.trim();

  // Resolve CSS variables dynamically (e.g. var(--primary) or hsl(var(--primary)))
  if (value.includes("var(") && typeof window !== "undefined" && typeof document !== "undefined") {
    const varMatch = value.match(/var\(\s*(--[^,\s)]+)\s*(?:,\s*([^)]+))?\)/);
    if (varMatch) {
      const computed = getComputedStyle(document.documentElement)
        .getPropertyValue(varMatch[1])
        .trim();
      const resolved = computed || varMatch[2]?.trim() || "";
      if (resolved) {
        if (value.startsWith("hsl(")) {
          value = `hsl(${resolved})`;
        } else if (/^\d+(\.\d+)?\s+\d+(\.\d+)?%\s+\d+(\.\d+)?%/.test(resolved)) {
          value = `hsl(${resolved})`;
        } else {
          value = resolved;
        }
      }
    }
  }

  // Handle #RGB, #RGBA, #RRGGBB, #RRGGBBAA
  if (value.startsWith("#")) {
    const hex = value.slice(1);
    if (hex.length === 3 || hex.length === 4) {
      const r = parseInt(hex[0] + hex[0], 16) / 255;
      const g = parseInt(hex[1] + hex[1], 16) / 255;
      const b = parseInt(hex[2] + hex[2], 16) / 255;
      const a = hex.length === 4 ? parseInt(hex[3] + hex[3], 16) / 255 : 1;
      return [r, g, b, a];
    }
    if (hex.length === 6 || hex.length === 8) {
      const r = parseInt(hex.slice(0, 2), 16) / 255;
      const g = parseInt(hex.slice(2, 4), 16) / 255;
      const b = parseInt(hex.slice(4, 6), 16) / 255;
      const a = hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1;
      return [r, g, b, a];
    }
  }

  // Handle rgb() / rgba()
  const rgbMatch = value.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)/i);
  if (rgbMatch) {
    const r = Math.min(255, Math.max(0, parseFloat(rgbMatch[1]))) / 255;
    const g = Math.min(255, Math.max(0, parseFloat(rgbMatch[2]))) / 255;
    const b = Math.min(255, Math.max(0, parseFloat(rgbMatch[3]))) / 255;
    let a = 1;
    if (rgbMatch[4]) {
      a = rgbMatch[4].endsWith("%") ? parseFloat(rgbMatch[4]) / 100 : parseFloat(rgbMatch[4]);
    }
    return [r, g, b, Math.min(1, Math.max(0, a))];
  }

  // Handle hsl() / hsla()
  const hslMatch = value.match(/hsla?\(\s*([\d.]+)(?:deg)?[,\s]+([\d.]+)%[,\s]+([\d.]+)%(?:\s*[,/]\s*([\d.]+%?))?\s*\)/i);
  if (hslMatch) {
    const h = (((parseFloat(hslMatch[1]) % 360) + 360) % 360) / 360;
    const s = Math.min(100, Math.max(0, parseFloat(hslMatch[2]))) / 100;
    const l = Math.min(100, Math.max(0, parseFloat(hslMatch[3]))) / 100;
    let a = 1;
    if (hslMatch[4]) {
      a = hslMatch[4].endsWith("%") ? parseFloat(hslMatch[4]) / 100 : parseFloat(hslMatch[4]);
    }
    const hue2rgb = (p: number, q: number, t: number) => {
      let tt = t;
      if (tt < 0) tt += 1;
      if (tt > 1) tt -= 1;
      if (tt < 1 / 6) return p + (q - p) * 6 * tt;
      if (tt < 1 / 2) return q;
      if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
      return p;
    };
    if (s === 0) {
      return [l, l, l, a];
    }
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    return [hue2rgb(p, q, h + 1 / 3), hue2rgb(p, q, h), hue2rgb(p, q, h - 1 / 3), a];
  }

  // Default fallback: Statecraft deep teal
  return [0.051, 0.58, 0.533, 1];
}

const SHARED_FIELD_GLSL = `
precision highp float;

uniform float u_time;
uniform vec2 u_resolution;
uniform vec4 u_colorFront;
uniform vec4 u_colorBack;
uniform float u_shape;
uniform float u_scale;
uniform float u_pxSize;

// Smooth 2D rotation
mat2 rot(float a) {
  float c = cos(a);
  float s = sin(a);
  return mat2(c, -s, s, c);
}

// Compute organic animated scalar field in [0..1] for each loader shape
float loaderField(vec2 uv, float t) {
  vec2 p = uv / max(0.15, u_scale);
  float r = length(p);
  float angle = atan(p.y, p.x);

  // Shape 1: Orbiting liquid sphere / metaball cluster
  if (u_shape < 1.5) {
    float field = 0.0;
    for (int i = 0; i < 4; i++) {
      float fi = float(i);
      float a = t * (1.35 + fi * 0.22) + fi * 1.5707963;
      vec2 c = vec2(cos(a), sin(a * 1.15)) * (0.42 + 0.12 * sin(t * 1.8 + fi));
      float d = length(p - c);
      field += 0.145 / (d * d + 0.085);
    }
    float core = 0.22 / (r * r + 0.18);
    float raw = (field + core) * 0.34;
    float edgeMask = 1.0 - smoothstep(0.95, 1.48, r);
    return clamp(raw * edgeMask, 0.0, 1.0);
  }

  // Shape 2: Sculpted multi-arm vortex swirl
  if (u_shape < 2.5) {
    vec2 rp = rot(-t * 1.65) * p;
    float a = atan(rp.y, rp.x);
    float spiral = sin(a * 3.0 + r * 6.4 - t * 2.8);
    float ring = exp(-pow((r - 0.62) * 2.2, 2.0));
    float center = exp(-r * r * 5.2) * 0.72;
    float arms = (0.5 + 0.5 * spiral) * ring * 1.18 + center;
    float outerCut = 1.0 - smoothstep(1.08, 1.42, r);
    return clamp(arms * outerCut, 0.0, 1.0);
  }

  // Shape 3: Concentric harmonic ripple waves
  float wave1 = 0.5 + 0.5 * sin(r * 10.5 - t * 4.2);
  float wave2 = 0.5 + 0.5 * sin(r * 6.2 - t * 2.4 + cos(angle * 2.0 + t));
  float env = (1.0 - smoothstep(0.05, 1.38, r));
  float pulse = mix(wave1, wave2, 0.35) * env * 1.25;
  return clamp(pulse, 0.0, 1.0);
}
`;

export const plainFragmentShader = `
${SHARED_FIELD_GLSL}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * u_resolution) / (0.5 * min(u_resolution.x, u_resolution.y));
  float f = loaderField(uv, u_time);
  float mask = smoothstep(0.42, 0.56, f);
  vec4 col = mix(u_colorBack, u_colorFront, mask);
  gl_FragColor = vec4(col.rgb * col.a, col.a);
}
`;

export const blurFragmentShader = `
${SHARED_FIELD_GLSL}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * u_resolution) / (0.5 * min(u_resolution.x, u_resolution.y));
  float f = loaderField(uv, u_time);
  float soft = smoothstep(0.08, 0.92, f);
  float halo = pow(soft, 1.25);
  vec4 col = mix(u_colorBack, u_colorFront, halo);
  gl_FragColor = vec4(col.rgb * col.a, col.a);
}
`;

export const ditherFragmentShader = `
${SHARED_FIELD_GLSL}

// 4x4 Bayer ordered dithering threshold matrix
float bayer4(vec2 p) {
  vec2 c = mod(floor(p), 4.0);
  int x = int(c.x);
  int y = int(c.y);
  int idx = y * 4 + x;
  if (idx == 0) return 0.0 / 16.0;
  if (idx == 1) return 8.0 / 16.0;
  if (idx == 2) return 2.0 / 16.0;
  if (idx == 3) return 10.0 / 16.0;
  if (idx == 4) return 12.0 / 16.0;
  if (idx == 5) return 4.0 / 16.0;
  if (idx == 6) return 14.0 / 16.0;
  if (idx == 7) return 6.0 / 16.0;
  if (idx == 8) return 3.0 / 16.0;
  if (idx == 9) return 11.0 / 16.0;
  if (idx == 10) return 1.0 / 16.0;
  if (idx == 11) return 9.0 / 16.0;
  if (idx == 12) return 15.0 / 16.0;
  if (idx == 13) return 7.0 / 16.0;
  if (idx == 14) return 13.0 / 16.0;
  return 5.0 / 16.0;
}

void main() {
  float px = max(1.0, u_pxSize);
  vec2 cell = floor(gl_FragCoord.xy / px);
  vec2 snappedFrag = (cell + 0.5) * px;
  vec2 uv = (snappedFrag - 0.5 * u_resolution) / (0.5 * min(u_resolution.x, u_resolution.y));

  float f = loaderField(uv, u_time);
  float threshold = bayer4(cell);
  float dithered = step(threshold, smoothstep(0.12, 0.88, f));
  vec4 col = mix(u_colorBack, u_colorFront, dithered);
  gl_FragColor = vec4(col.rgb * col.a, col.a);
}
`;
