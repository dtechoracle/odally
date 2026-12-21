const VERTEX = `
attribute vec3 aFrom; attribute vec3 aTo; attribute vec4 aSeed;
uniform float uMix, uTime, uFromKind, uToKind, uDpr, uFit; uniform vec2 uView; uniform vec3 uPointer;
varying vec3 vColor; varying float vAlpha;
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
vec3 pose(vec3 p, float kind) {
  if (kind < .5) {
    // Noise: a slow swirling cloud with a little life.
    p.xz *= rot(uTime * .1);
    p += .1 * sin(uTime * .6 + aSeed.xyz * 40.);
  } else {
    // Formed glyphs: a gentle 3D rock so they feel alive but stay readable.
    p.xy *= rot(sin(uTime * .35) * .05);
    p.xz *= rot(sin(uTime * .45 + .5) * .14);
    p.z += .04 * sin(uTime * .9 + p.x * 2.5);
  }
  return p;
}
void main() {
  // Particles leave at different moments, so shapes pour into each other instead of cross-fading.
  float t = smoothstep(0., 1., clamp(uMix * 1.7 - aSeed.x * .7, 0., 1.));
  vec3 p = mix(pose(aFrom, uFromKind), pose(aTo, uToKind), t);
  float flight = sin(t * 3.14159);
  p.xy *= rot(flight * (aSeed.y - .35) * 1.4);
  p += flight * (aSeed.yzw - .5) * vec3(1.5, 1.2, 2.2);
  p *= uFit;
  float depth = 5. / (5. - p.z);
  vec2 screen = p.xy * depth * .82;
  float aspect = uView.x / uView.y;
  vec2 away = screen - uPointer.xy * vec2(aspect, 1.);
  float push = uPointer.z * smoothstep(.42, 0., length(away));
  screen += normalize(away + .0001) * push * (.16 + .3 * aSeed.w);
  gl_Position = vec4(screen.x / aspect, screen.y + .1, 0., 1.);
  float order = mix(step(.5, uFromKind), step(.5, uToKind), t);
  // Odally cyan: #38c6ec -> #159fc5, with the odd white sparkle.
  vec3 accent = mix(vec3(.22, .776, .925), vec3(.08, .62, .86), smoothstep(.55, 1., aSeed.z));
  accent = mix(accent, vec3(.9, .98, 1.), step(.93, aSeed.y));
  vColor = mix(vec3(.28, .36, .43), accent, order);
  vAlpha = (.55 + .45 * aSeed.w) * clamp(.45 + .65 * (depth - .72) * 1.9, .12, 1.);
  gl_PointSize = uDpr * (1.7 + 2.3 * aSeed.w * aSeed.w + flight * .8 + push * 2.) * depth;
}`;

const FRAGMENT = `
precision mediump float; varying vec3 vColor; varying float vAlpha;
void main() { float a = smoothstep(.5, .2, length(gl_PointCoord - .5)) * vAlpha; gl_FragColor = vec4(vColor * a, a); }`;

export type ParticleState = { stage: number; pointerX: number; pointerY: number; pointerOn: number };

/** Draws one cloud of points morphing between shapes. `stage` 1.5 is halfway from shape 1 to shape 2. */
export function createParticles(canvas: HTMLCanvasElement, shapes: Float32Array[]) {
  const gl = canvas.getContext("webgl", { alpha: true, antialias: false, powerPreference: "high-performance" });
  if (!gl) return null;

  const program = gl.createProgram();
  if (!program) return null;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  const count = shapes[0].length / 3;
  const upload = (data: Float32Array) => {
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return buffer;
  };
  const buffers = shapes.map(upload);
  const bind = (name: string, buffer: WebGLBuffer | null, size: number) => {
    const location = gl.getAttribLocation(program, name);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, size, gl.FLOAT, false, 0, 0);
  };
  const seeds = upload(Float32Array.from({ length: count * 4 }, Math.random));
  bind("aSeed", seeds, 4);
  const u = (name: string) => gl.getUniformLocation(program, name);
  const uniforms = {
    mix: u("uMix"),
    time: u("uTime"),
    from: u("uFromKind"),
    to: u("uToKind"),
    dpr: u("uDpr"),
    fit: u("uFit"),
    view: u("uView"),
    pointer: u("uPointer"),
  };
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  let bound = -1;
  return {
    resize() {
      const dpr = Math.min(devicePixelRatio, 2);
      canvas.width = canvas.clientWidth * dpr;
      canvas.height = canvas.clientHeight * dpr;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform1f(uniforms.dpr, dpr);
      gl.uniform2f(uniforms.view, canvas.width, canvas.height);
      gl.uniform1f(uniforms.fit, Math.min(0.72, (canvas.width / canvas.height) * 0.72));
    },
    draw(state: ParticleState, time: number) {
      const from = Math.min(Math.floor(state.stage), shapes.length - 2);
      if (from !== bound) {
        bind("aFrom", buffers[from], 3);
        bind("aTo", buffers[from + 1], 3);
        gl.uniform1f(uniforms.from, from);
        gl.uniform1f(uniforms.to, from + 1);
        bound = from;
      }
      gl.uniform1f(uniforms.mix, state.stage - from);
      gl.uniform1f(uniforms.time, time);
      gl.uniform3f(uniforms.pointer, state.pointerX, state.pointerY - 0.1, state.pointerOn);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.POINTS, 0, count);
    },
    destroy() {
      for (const buffer of [...buffers, seeds]) gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };
}
