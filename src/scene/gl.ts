/** Small WebGL2 helpers. */
export interface Program {
  use: () => void;
  uniform: Record<string, WebGLUniformLocation | null>;
}

export function createProgram(gl: WebGL2RenderingContext, vertex: string, fragment: string): Program {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type);
    if (!shader) throw new Error('No shader');
    gl.shaderSource(shader, `#version 300 es\nprecision highp float;\nprecision highp int;\n${source}`);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? 'Shader error');
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? 'Link error');
  const uniform: Program['uniform'] = {};
  for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) {
    const name = gl.getActiveUniform(program, i)?.name;
    if (name) uniform[name] = gl.getUniformLocation(program, name);
  }
  return { use: () => gl.useProgram(program), uniform };
}

const FLOATS = 10; // box (4), colour (4), shape, angle
const LIMIT = 1200;

/** Collects small boxes in CSS pixels (stars, glows, line pieces) and draws them in one go. Its buffers also hold the full-screen quad. */
export class Dots {
  private data = new Float32Array(LIMIT * FLOATS);
  private count = 0;
  private buffer: WebGLBuffer | null;
  readonly vao: WebGLVertexArrayObject | null;

  constructor(private gl: WebGL2RenderingContext, private program: Program) {
    this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
    for (const [location, size, offset] of [[1, 4, 0], [2, 4, 16], [3, 2, 32]]) {
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, size, gl.FLOAT, false, FLOATS * 4, offset);
      gl.vertexAttribDivisor(location, 1);
    }
  }

  add(x: number, y: number, width: number, height: number, colour: readonly number[], alpha: number, glow = false, angle = 0) {
    if (this.count >= LIMIT || alpha < 0.004) return;
    this.data.set([x, y, width, height, colour[0], colour[1], colour[2], alpha, glow ? 1 : 0, angle], this.count++ * FLOATS);
  }

  line(from: number[], to: number[], colour: readonly number[], alpha: number) {
    const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
    this.add((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, Math.hypot(dx, dy) + 0.6, 2, colour, alpha, false, Math.atan2(dy, dx));
  }

  flush(width: number, height: number, ratio: number) {
    if (!this.count) return;
    const { gl, program } = this;
    program.use();
    gl.uniform2f(program.uniform.view, width, height);
    gl.uniform1f(program.uniform.ratio, ratio);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data.subarray(0, this.count * FLOATS));
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.count);
    this.count = 0;
  }
}
