/* =====================================================================
   React Bits effects: Light Rays and Spotlight Card
   Plain JavaScript versions of effects from https://reactbits.dev.
   Styles, and the effects that need no script, are in css/react-bits.css.
   Copyright (c) 2026 David Haz. MIT + Commons Clause:
   https://github.com/DavidHDev/react-bits/blob/main/LICENSE.md

   If this file fails to load, the page works as normal.
   ===================================================================== */
(() => {
  'use strict';

  /* ---------- Spotlight Card: gold light follows the mouse ---------- */

  document.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse' || !(event.target instanceof Element)) return;
    const card = event.target.closest('.service-card, .approach-item, .engagement-card');
    if (!card) return;
    const box = card.getBoundingClientRect();
    card.style.setProperty('--spot-x', `${event.clientX - box.left}px`);
    card.style.setProperty('--spot-y', `${event.clientY - box.top}px`);
  }, { passive: true });

  /* ---------- Light Rays: stage light behind the hero ---------- */

  // Settings
  const COLOR = [0.95, 0.74, 0.38]; // gold, as red, green, blue from 0 to 1
  const INTENSITY = 0.62;           // brightness
  const SPEED = 0.7;                // how fast the rays shimmer
  const MOUSE = 0.12;               // how far the light leans towards the mouse

  const VERTEX = `
    attribute vec2 position;
    void main() { gl_Position = vec4(position, 0.0, 1.0); }`;

  const FRAGMENT = `
    precision highp float;
    uniform vec2 uSize;
    uniform float uScale;
    uniform float uTime;
    uniform float uIntro;
    uniform vec2 uSource;
    uniform vec2 uAim;
    uniform vec3 uColor;
    uniform float uIntensity;

    float shape(float strength) {
      return mix(strength, smoothstep(0.27, 0.97, strength), 0.35);
    }

    void main() {
      vec2 coord = vec2(gl_FragCoord.x / uScale, uSize.y - gl_FragCoord.y / uScale);
      vec2 delta = coord - uSource;
      float dist = length(delta);
      float reach = max(uSize.x, uSize.y);
      float depth = dist / reach;
      float angle = dot(delta / max(dist, 0.001), uAim);

      float envelope = pow(max(angle, 0.0), 7.0) * clamp(1.0 - depth / 1.5, 0.0, 1.0);
      float a = clamp(0.62 + 0.25 * sin(angle * 72.0 + uTime * 1.5) + 0.25 * cos(-angle * 43.0 + uTime * 1.5), 0.0, 1.0);
      float b = clamp(0.62 + 0.25 * sin(angle * 45.0 + uTime * 1.1) + 0.25 * cos(-angle * 36.0 + uTime * 1.1), 0.0, 1.0);
      float source = exp(-depth * depth * 9.0) * 0.45 + exp(-depth * 3.2) * 0.12;
      float glow = source * smoothstep(-0.2, 0.6, angle);
      float light = (envelope * (0.5 * shape(a) + 0.4 * shape(b)) + glow) * uIntensity * uIntro;

      // Fade out before the bottom edge, and add fine grain to avoid banding.
      light *= smoothstep(0.0, 0.35, 1.0 - coord.y / uSize.y);
      float grain = (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0;
      float level = clamp(light + grain, 0.0, 1.0);
      gl_FragColor = vec4(uColor * level, level) * level;
    }`;

  const startRays = (hero) => {
    const canvas = document.createElement('canvas');
    canvas.className = 'light-rays';
    canvas.setAttribute('aria-hidden', 'true');

    const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
    if (!gl) return;

    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, 'position');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    const at = (name) => gl.getUniformLocation(program, name);
    const uSize = at('uSize');
    const uScale = at('uScale');
    const uTime = at('uTime');
    const uIntro = at('uIntro');
    const uSource = at('uSource');
    const uAim = at('uAim');
    gl.uniform3fv(at('uColor'), COLOR);
    gl.uniform1f(at('uIntensity'), INTENSITY);

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = 1;
    let height = 1;
    let time = 0;
    let intro = still ? 1 : 0;
    let lean = 0;
    let leanTo = 0;
    let last = 0;
    let raf = 0;
    let visible = true;
    let lost = false;

    const draw = () => {
      // The light hangs above the photo: right of centre, or centred on phones.
      const x = width * (width > 760 ? 0.72 : 0.5);
      const y = -height * 0.2;
      const angle = (width > 760 ? 0.16 : 0) - lean * MOUSE * 2;
      gl.uniform1f(uTime, time);
      gl.uniform1f(uIntro, 1 - Math.pow(1 - intro, 3));
      gl.uniform2f(uSource, x, y);
      gl.uniform2f(uAim, -Math.sin(angle), Math.cos(angle));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const frame = (now) => {
      raf = 0;
      if (lost || !visible) return;
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      time += dt * SPEED;
      intro = Math.min(1, intro + dt / 1.8);
      lean += (leanTo - lean) * (1 - Math.exp(-dt / 0.25));
      draw();
      raf = requestAnimationFrame(frame);
    };

    const wake = () => {
      if (still || raf || lost || !visible) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };

    // Soft light needs few pixels, so it is drawn at half size.
    const resize = () => {
      width = Math.max(1, hero.clientWidth);
      height = Math.max(1, hero.clientHeight);
      const scale = 0.5;
      canvas.width = Math.ceil(width * scale);
      canvas.height = Math.ceil(height * scale);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uSize, width, height);
      gl.uniform1f(uScale, scale);
      draw();
    };

    canvas.addEventListener('webglcontextlost', () => {
      lost = true;
      canvas.remove();
      hero.classList.remove('has-rays');
    });

    hero.prepend(canvas);
    hero.classList.add('has-rays');

    new ResizeObserver(resize).observe(hero);
    // Stops drawing once the hero is scrolled out of view.
    new IntersectionObserver((entries) => {
      visible = entries[entries.length - 1].isIntersecting;
      wake();
    }).observe(hero);

    window.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'mouse') leanTo = event.clientX / window.innerWidth - 0.5;
    }, { passive: true });

    resize();
    wake();
  };

  const hero = document.querySelector('.hero');
  if (hero && 'ResizeObserver' in window && 'IntersectionObserver' in window) startRays(hero);
})();
