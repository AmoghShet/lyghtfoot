import * as THREE from 'three';

const INTERNAL_HEIGHT = 288;

const POST_FRAG = /* glsl */ `
uniform sampler2D tScene;
varying vec2 vUv;
float bayer2(vec2 a) { a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }
void main() {
  vec3 c = texture2D(tScene, vUv).rgb;
  c = floor(c * 31.0 + bayer4(gl_FragCoord.xy)) / 31.0;
  gl_FragColor = vec4(c, 1.0);
}
`;

// Scene is drawn at a fixed low height into a nearest-filtered target, quantised to
// 5 bits per channel with ordered dither, and the canvas is upscaled by CSS.
export class RetroRenderer {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
    this.renderer.setPixelRatio(1);
    this.renderer.autoClear = false;
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;

    this.target = new THREE.WebGLRenderTarget(1, 1, {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      depthBuffer: true,
    });

    this.postScene = new THREE.Scene();
    this.postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const quad = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        uniforms: { tScene: { value: this.target.texture } },
        vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
        fragmentShader: POST_FRAG,
        depthTest: false,
        depthWrite: false,
      }),
    );
    quad.frustumCulled = false;
    this.postScene.add(quad);
    this.aspect = 1;
  }

  resize(width, height) {
    const w = Math.round((INTERNAL_HEIGHT * width) / height);
    this.renderer.setSize(w, INTERNAL_HEIGHT, false);
    this.target.setSize(w, INTERNAL_HEIGHT);
    this.aspect = w / INTERNAL_HEIGHT;
  }

  // passes: [[scene, camera], ...]; depth is cleared between passes so later ones overlay.
  render(passes) {
    const r = this.renderer;
    r.setRenderTarget(this.target);
    r.clear();
    this.drawCalls = 0;
    passes.forEach(([scene, camera], i) => {
      if (i > 0) r.clearDepth();
      r.render(scene, camera);
      this.drawCalls += r.info.render.calls;
    });
    r.setRenderTarget(null);
    r.clear();
    r.render(this.postScene, this.postCamera);
  }
}
