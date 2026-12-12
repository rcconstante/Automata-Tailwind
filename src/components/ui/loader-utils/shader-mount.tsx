"use client";

import * as React from "react";

type UniformValue = number | [number, number] | [number, number, number] | [number, number, number, number];

export interface ShaderMountProps {
  fragmentShader: string;
  uniforms: Record<string, UniformValue>;
  speed?: number;
  width: number;
  height: number;
  className?: string;
}

const VERTEX_SHADER_SRC = `
attribute vec2 a_position;
void main() {
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

function compileShader(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export const ShaderMount: React.FC<ShaderMountProps> = ({
  fragmentShader,
  uniforms,
  speed = 1,
  width,
  height,
  className,
}) => {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const uniformsRef = React.useRef(uniforms);
  const speedRef = React.useRef(speed);
  const [fallback, setFallback] = React.useState(false);

  uniformsRef.current = uniforms;
  speedRef.current = speed;

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext("webgl", {
      alpha: true,
      antialias: true,
      premultipliedAlpha: true,
      powerPreference: "low-power",
    });

    if (!gl) {
      setFallback(true);
      return;
    }

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, fragmentShader);
    if (!vs || !fs) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      setFallback(true);
      return;
    }

    const program = gl.createProgram();
    if (!program) {
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      setFallback(true);
      return;
    }

    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      setFallback(true);
      return;
    }

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const posLoc = gl.getAttribLocation(program, "a_position");
    const timeLoc = gl.getUniformLocation(program, "u_time");
    const resLoc = gl.getUniformLocation(program, "u_resolution");

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pixelW = Math.max(1, Math.round(width * dpr));
    const pixelH = Math.max(1, Math.round(height * dpr));
    canvas.width = pixelW;
    canvas.height = pixelH;

    gl.viewport(0, 0, pixelW, pixelH);
    gl.useProgram(program);
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    let rafId = 0;
    let disposed = false;
    const startTime = performance.now();

    const renderFrame = (now: number) => {
      if (disposed) return;

      const elapsed = ((now - startTime) / 1000) * speedRef.current;
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(program);

      if (timeLoc) gl.uniform1f(timeLoc, elapsed);
      if (resLoc) gl.uniform2f(resLoc, pixelW, pixelH);

      const currentUniforms = uniformsRef.current;
      for (const [key, val] of Object.entries(currentUniforms)) {
        const loc = gl.getUniformLocation(program, key);
        if (!loc) continue;
        if (typeof val === "number") {
          gl.uniform1f(loc, key === "u_pxSize" ? val * dpr : val);
        } else if (val.length === 2) {
          gl.uniform2f(loc, val[0], val[1]);
        } else if (val.length === 3) {
          gl.uniform3f(loc, val[0], val[1], val[2]);
        } else if (val.length === 4) {
          gl.uniform4f(loc, val[0], val[1], val[2], val[3]);
        }
      }

      gl.drawArrays(gl.TRIANGLES, 0, 6);
      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [fragmentShader, width, height]);

  if (fallback) {
    return (
      <div
        className={className}
        style={{ width, height }}
        aria-hidden="true"
      >
        <div className="w-full h-full rounded-full border-2 border-teal-500/25 border-t-teal-500 animate-spin" />
      </div>
    );
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={className}
      style={{ width, height, display: "block" }}
    />
  );
};
