export interface RenderQuad {
  slideIdx: number;
  dist: number;
  left: number;
  top: number;
  quadW: number;
  quadH: number;
  sigma: number;
}

interface GLState {
  prog: WebGLProgram;
  vbo: WebGLBuffer;
  textures: WebGLTexture[];
  uViewport: WebGLUniformLocation | null;
  uTex: WebGLUniformLocation | null;
  uSigma: WebGLUniformLocation | null;
  uRadius: WebGLUniformLocation | null;
  uBias: WebGLUniformLocation | null;
}

export class BikeRenderer {
  private canvas: HTMLCanvasElement;
  private bikeCanvases: HTMLCanvasElement[] | null = null;
  private gl: WebGLRenderingContext | null = null;
  private glState: GLState | null = null;
  private ctx2d: CanvasRenderingContext2D | null = null;
  public ready = false;
  public contextLost = false;

  constructor(
    canvas: HTMLCanvasElement,
    onContextLost: () => void,
    onContextRestored: () => void,
  ) {
    this.canvas = canvas;
    this.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.contextLost = true;
      this.ready = false;
      this.glState = null;
      onContextLost();
    });

    this.canvas.addEventListener('webglcontextrestored', () => {
      this.contextLost = false;
      if (this.bikeCanvases && this.init(this.bikeCanvases)) {
        onContextRestored();
      }
    });
  }

  init(bikeCanvases: HTMLCanvasElement[]): boolean {
    this.bikeCanvases = bikeCanvases;
    this.gl = this.canvas.getContext('webgl', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
    });

    if (this.gl) {
      const gl = this.gl;
      const vsSource = `
        attribute vec2 aPos;
        attribute vec2 aUv;
        varying vec2 vUv;
        uniform vec2 uViewport;
        void main() {
          vec2 ndc = (aPos / uViewport) * 2.0 - 1.0;
          gl_Position = vec4(ndc.x, -ndc.y, 0.0, 1.0);
          vUv = aUv;
        }
      `;

      const fsSource = `
        precision mediump float;
        varying vec2 vUv;
        uniform sampler2D uTex;
        uniform float uSigma;
        uniform vec2 uRadius;
        uniform float uBias;
        void main() {
          if (uSigma <= 0.06) {
            gl_FragColor = texture2D(uTex, vUv, -0.35);
            return;
          }
          vec4 sum = vec4(0.0);
          float wSum = 0.0;
          for (int i = 0; i < 28; i++) {
            float f = float(i) + 0.5;
            float r = sqrt(f / 28.0);
            float ang = f * 2.399963;
            float w = exp(-2.0 * r * r);
            vec2 off = vec2(cos(ang), sin(ang)) * r * uRadius;
            vec2 uv = vUv + off;
            vec4 s = (uv.x >= 0.0 && uv.x <= 1.0 && uv.y >= 0.0 && uv.y <= 1.0)
              ? texture2D(uTex, uv, uBias)
              : vec4(0.0);
            sum += s * w;
            wSum += w;
          }
          gl_FragColor = sum / wSum;
        }
      `;

      const compile = (type: number, src: string) => {
        const sh = gl.createShader(type)!;
        gl.shaderSource(sh, src);
        gl.compileShader(sh);
        return sh;
      };

      const vs = compile(gl.VERTEX_SHADER, vsSource);
      const fs = compile(gl.FRAGMENT_SHADER, fsSource);
      const prog = gl.createProgram()!;
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      gl.useProgram(prog);

      const vbo = gl.createBuffer()!;
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(24), gl.DYNAMIC_DRAW);

      const aPos = gl.getAttribLocation(prog, 'aPos');
      const aUv = gl.getAttribLocation(prog, 'aUv');
      gl.enableVertexAttribArray(aPos);
      gl.enableVertexAttribArray(aUv);
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 16, 0);
      gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 16, 8);

      const aniso =
        gl.getExtension('EXT_texture_filter_anisotropic') ||
        gl.getExtension('MOZ_EXT_texture_filter_anisotropic') ||
        gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic');
      const maxAniso = aniso
        ? Math.min(4, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT) as number)
        : 0;

      const textures = bikeCanvases.map((texCanvas) => {
        const tex = gl.createTexture()!;
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, texCanvas);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, maxAniso);
        gl.generateMipmap(gl.TEXTURE_2D);
        return tex;
      });

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

      this.glState = {
        prog,
        vbo,
        textures,
        uViewport: gl.getUniformLocation(prog, 'uViewport'),
        uTex: gl.getUniformLocation(prog, 'uTex'),
        uSigma: gl.getUniformLocation(prog, 'uSigma'),
        uRadius: gl.getUniformLocation(prog, 'uRadius'),
        uBias: gl.getUniformLocation(prog, 'uBias'),
      };

      this.ready = true;
      return true;
    }

    this.ctx2d = this.canvas.getContext('2d');
    if (this.ctx2d) {
      this.ready = true;
      return true;
    }

    this.ready = false;
    return false;
  }

  render(items: RenderQuad[], W: number, H: number, dpr: number): void {
    if (!this.ready || this.contextLost) return;

    if (this.gl && this.glState) {
      const gl = this.gl;
      const st = this.glState;

      gl.viewport(0, 0, this.canvas.width, this.canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(st.prog);
      gl.uniform2f(st.uViewport, W, H);
      gl.uniform1i(st.uTex, 0);
      gl.activeTexture(gl.TEXTURE0);

      for (const it of items) {
        gl.bindTexture(gl.TEXTURE_2D, st.textures[it.slideIdx]);

        let x0 = it.left;
        let y0 = it.top;
        let x1 = it.left + it.quadW;
        let y1 = it.top + it.quadH;
        let u0 = 0;
        let v0 = 0;
        let u1 = 1;
        let v1 = 1;

        if (it.sigma > 0.06) {
          const pad = 2.2 * it.sigma;
          const uPad = pad / it.quadW;
          const vPad = pad / it.quadH;
          x0 -= pad;
          y0 -= pad;
          x1 += pad;
          y1 += pad;
          u0 -= uPad;
          v0 -= vPad;
          u1 += uPad;
          v1 += vPad;

          const rx = (2 * it.sigma) / it.quadW;
          const ry = (2 * it.sigma) / it.quadH;
          const bias = Math.log2(Math.max(1, it.sigma * dpr * 0.55));
          gl.uniform1f(st.uSigma, it.sigma);
          gl.uniform2f(st.uRadius, rx, ry);
          gl.uniform1f(st.uBias, bias);
        } else {
          gl.uniform1f(st.uSigma, it.sigma);
          gl.uniform2f(st.uRadius, 0, 0);
          gl.uniform1f(st.uBias, -0.35);
        }

        const verts = new Float32Array([
          x0, y0, u0, v0,
          x1, y0, u1, v0,
          x0, y1, u0, v1,
          x0, y1, u0, v1,
          x1, y0, u1, v0,
          x1, y1, u1, v1,
        ]);
        gl.bindBuffer(gl.ARRAY_BUFFER, st.vbo);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, verts);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      }
    } else if (this.ctx2d && this.bikeCanvases) {
      const ctx2d = this.ctx2d;
      ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx2d.clearRect(0, 0, W, H);
      for (const it of items) {
        ctx2d.save();
        ctx2d.filter = it.sigma > 0.06 ? `blur(${(it.sigma * dpr).toFixed(2)}px)` : 'none';
        ctx2d.drawImage(this.bikeCanvases[it.slideIdx], it.left, it.top, it.quadW, it.quadH);
        ctx2d.restore();
      }
    }
  }
}
