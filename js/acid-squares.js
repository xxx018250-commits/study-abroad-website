/* AcidSquares 原生 WebGL2 移植（零依赖）
 * 原版为 React Bits 的 React + ogl 组件；此处将 GLSL shader 原样移植，
 * 用原生 WebGL2 API 渲染全屏三角形，保留全部视觉效果与鼠标交互。 */
(function () {
  "use strict";

  const vertexSrc = `#version 300 es
in vec2 position;
void main() {
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

  const fragmentSrc = `#version 300 es
precision highp float;
uniform vec2 iResolution;
uniform float iTime;
uniform float uSpeed;
uniform float uWaveDepth;
uniform float uZoom;
uniform float uDensity;
uniform float uSpread;
uniform float uStepSize;
uniform float uGlow;
uniform float uExposure;
uniform float uColorShift;
uniform float uContrast;
uniform float uBrightness;
uniform float uOpacity;
uniform float uSteps;
uniform vec3 uColor1;
uniform vec3 uColor2;
uniform vec3 uColor3;
uniform vec2 uMouse;
uniform float uMouseStrength;
uniform float uMouseRadius;
uniform float uEnableMouse;
uniform float uMouseActive;
uniform float uGrain;
uniform float uGrainIntensity;
out vec4 fragColor;

void main() {
  vec2 frag = gl_FragCoord.xy;
  float zoom = max(uZoom, 0.05);
  float aspect = iResolution.x / iResolution.y;
  vec2 ndc = (2.0 * frag - iResolution.xy) / iResolution.y;
  vec2 dir = ndc * (0.5 / zoom);

  vec2 mouseNdc = vec2(uMouse.x * aspect, uMouse.y);
  float mr = max(uMouseRadius, 0.01);
  vec2 md = ndc - mouseNdc;
  float dent = exp(-dot(md, md) / (mr * mr)) * (3.0 * uMouseStrength * uEnableMouse * uMouseActive);

  float travel = sin(iTime * uSpeed) * uWaveDepth;
  float density = max(uDensity, 1.0);
  float spread = clamp(uSpread, 0.05, 0.6);
  float stepSize = max(uStepSize, 0.0005);
  float glowGain = max(uGlow, 0.0);

  vec3 tOffset = vec3(0.0, dent, travel);
  vec3 p = vec3(0.0);
  float s = 0.0;
  float glow = 0.0;

  for (int i = 0; i < 64; i++) {
    if (float(i) >= uSteps) break;
    p += vec3(dir * s, s);
    vec3 q = p + tOffset;
    s += density - length(q.xz) + length(ceil(q).xy);
    s = stepSize + abs(s) * spread;
    glow += glowGain / s;
  }

  float e = glow / max(uExposure, 1.0);
  float shimmer = 0.5 + 0.5 * dot(cos(iTime * uColorShift + p), vec3(0.3333));
  float v = tanh(e * uBrightness * mix(0.7, 1.05, shimmer));
  v = clamp((v - 0.5) * uContrast + 0.5, 0.0, 1.0);

  vec3 col = mix(uColor1, uColor2, smoothstep(0.0, 0.55, v));
  col = mix(col, uColor3, smoothstep(0.55, 1.0, v));
  col *= v;

  float a = clamp(v, 0.0, 1.0) * uOpacity;
  vec3 outRgb = col * a;
  if (uGrain > 0.5) {
    float gv = (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233)) + iTime) * 43758.5453) - 0.5) * uGrainIntensity;
    outRgb = clamp(outRgb + gv, 0.0, 1.0);
    a = clamp(a + gv, 0.0, 1.0);
  }
  fragColor = vec4(outRgb, a);
}
`;

  const hexToRgb = hex => {
    const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex || "");
    if (!m) return [1, 1, 1];
    return [parseInt(m[1], 16) / 255, parseInt(m[2], 16) / 255, parseInt(m[3], 16) / 255];
  };

  const DEFAULTS = {
    color1: "#3b5bdb",   // 亮蓝（与站点深蓝主色同色系）
    color2: "#7aa2ff",   // 浅蓝
    color3: "#ffffff",   // 白高光
    detail: "medium",    // low|medium|high → 20/32/48 步
    speed: 0.7,
    waveDepth: 1,
    zoom: 1.3,
    density: 10.0,
    glow: 1.0,
    exposure: 2700,
    spread: 0.3,
    stepSize: 0.002,
    colorShift: 0,
    contrast: 1,
    brightness: 1.0,
    opacity: 1.0,
    mouseInteraction: true,
    mouseStrength: 0.1,
    mouseRadius: 0.35,
    grain: true,
    grainIntensity: 0.05,
  };
  const STEPS = { low: 20, medium: 32, high: 48 };

  function compile(gl, type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      throw new Error("shader compile error: " + gl.getShaderInfoLog(sh));
    }
    return sh;
  }

  function createProgram(gl) {
    const vs = compile(gl, gl.VERTEX_SHADER, vertexSrc);
    const fs = compile(gl, gl.FRAGMENT_SHADER, fragmentSrc);
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      throw new Error("program link error: " + gl.getProgramInfoLog(prog));
    }
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return prog;
  }

  function init(canvas, opts) {
    const o = Object.assign({}, DEFAULTS, opts || {});
    const gl = canvas.getContext("webgl2", {
      alpha: true, premultipliedAlpha: true, antialias: false,
      powerPreference: "high-performance",
    });
    if (!gl) {
      console.warn("WebGL2 不可用，AcidSquares 无法启动");
      return () => {};
    }
    gl.clearColor(0, 0, 0, 0);

    const prog = createProgram(gl);
    gl.useProgram(prog);

    // 全屏三角形
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "position");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const u = {};
    [
      "iTime","iResolution","uSpeed","uWaveDepth","uZoom","uDensity","uSpread",
      "uStepSize","uGlow","uExposure","uColorShift","uContrast","uBrightness",
      "uOpacity","uSteps","uColor1","uColor2","uColor3","uMouse","uMouseStrength",
      "uMouseRadius","uEnableMouse","uMouseActive","uGrain","uGrainIntensity",
    ].forEach(name => { u[name] = gl.getUniformLocation(prog, name); });

    // 初始 uniforms
    gl.uniform1f(u.uSpeed, o.speed);
    gl.uniform1f(u.uWaveDepth, o.waveDepth);
    gl.uniform1f(u.uZoom, o.zoom);
    gl.uniform1f(u.uDensity, o.density);
    gl.uniform1f(u.uSpread, o.spread);
    gl.uniform1f(u.uStepSize, o.stepSize);
    gl.uniform1f(u.uGlow, o.glow);
    gl.uniform1f(u.uExposure, o.exposure);
    gl.uniform1f(u.uColorShift, o.colorShift);
    gl.uniform1f(u.uContrast, o.contrast);
    gl.uniform1f(u.uBrightness, o.brightness);
    gl.uniform1f(u.uOpacity, o.opacity);
    gl.uniform1f(u.uSteps, STEPS[o.detail] || STEPS.medium);
    const c1 = hexToRgb(o.color1), c2 = hexToRgb(o.color2), c3 = hexToRgb(o.color3);
    gl.uniform3f(u.uColor1, c1[0], c1[1], c1[2]);
    gl.uniform3f(u.uColor2, c2[0], c2[1], c2[2]);
    gl.uniform3f(u.uColor3, c3[0], c3[1], c3[2]);
    gl.uniform1f(u.uMouseStrength, o.mouseStrength);
    gl.uniform1f(u.uMouseRadius, o.mouseRadius);
    gl.uniform1f(u.uEnableMouse, o.mouseInteraction ? 1 : 0);
    gl.uniform1f(u.uGrain, o.grain ? 1 : 0);
    gl.uniform1f(u.uGrainIntensity, o.grainIntensity);

    const iTime = gl.getUniformLocation(prog, "iTime");
    const iRes = gl.getUniformLocation(prog, "iResolution");
    const uMouse = gl.getUniformLocation(prog, "uMouse");
    const uMouseActive = gl.getUniformLocation(prog, "uMouseActive");
    const mouseTarget = [0, 0], mouseCur = [0, 0];
    let mouseActive = 0, mouseActiveTarget = 0;

    function resize() {
      const w = Math.max(1, Math.floor(canvas.clientWidth));
      const h = Math.max(1, Math.floor(canvas.clientHeight));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
      gl.uniform2f(iRes, w, h);
    }
    resize();
    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(resize);
      ro.observe(canvas);
    } else {
      window.addEventListener("resize", resize);
    }

    const onMove = e => {
      const r = canvas.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width - 0.5) * 2.0;
      const y = -((e.clientY - r.top) / r.height - 0.5) * 2.0;
      mouseTarget[0] = x;
      mouseTarget[1] = y;
      mouseActiveTarget = 1;
    };
    const onLeave = () => { mouseActiveTarget = 0; };
    canvas.parentElement.addEventListener("mousemove", onMove);
    canvas.parentElement.addEventListener("mouseleave", onLeave);

    const t0 = performance.now();
    let raf = 0;
    function frame(t) {
      const time = (t - t0) * 0.001;
      gl.uniform1f(iTime, time);

      mouseCur[0] += 0.05 * (mouseTarget[0] - mouseCur[0]);
      mouseCur[1] += 0.05 * (mouseTarget[1] - mouseCur[1]);
      gl.uniform2f(uMouse, mouseCur[0], mouseCur[1]);
      mouseActive += 0.05 * (mouseActiveTarget - mouseActive);
      gl.uniform1f(uMouseActive, mouseActive);

      gl.drawArrays(gl.TRIANGLES, 0, 3);
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      canvas.parentElement.removeEventListener("mousemove", onMove);
      canvas.parentElement.removeEventListener("mouseleave", onLeave);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }

  window.AcidSquares = { init };
})();
