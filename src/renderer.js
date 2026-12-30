import * as THREE from 'three';

const INTERNAL_HEIGHT = 288;

const POST_FRAG = /* glsl */ `
uniform sampler2D tScene;
uniform float uRush;   // 0 at a run, 1 at full tilt
uniform float uTime;
uniform vec2 uSize;    // of the picture, in its own pixels
varying vec2 vUv;
float bayer2(vec2 a) { a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }
float hash(float n) { return fract(sin(n * 91.345) * 47453.5453); }

// Speed lines: a few one-pixel dashes along spokes from the middle of the picture, out
// by its edges, each there for a ninth of a second and sliding outward as it goes.
float rush(vec2 uv) {
  vec2 p = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0);
  float r = length(p), a = atan(p.y, p.x);
  const float SPOKES = 96.0, TURN = 6.2831853;
  float spoke = floor(a / TURN * SPOKES + 0.5);
  float beat = floor(uTime * 9.0), slide = fract(uTime * 9.0);
  float lit = step(hash(spoke * 1.37 + beat * 7.31), 0.035 + 0.06 * uRush);
  float across = abs(a - spoke / SPOKES * TURN) * r * uSize.y;
  float thin = 1.0 - smoothstep(0.4, 0.9, across);
  float from = 0.44 + 0.2 * hash(spoke * 3.1 + beat) + 0.1 * slide;
  float len = 0.04 + 0.16 * uRush * hash(spoke * 5.7 + beat);
  float dash = smoothstep(from, from + 0.015, r) * (1.0 - smoothstep(from + len, from + len + 0.03, r));
  return lit * thin * dash * (1.0 - slide * 0.6);
}

void main() {
  vec3 c = texture2D(tScene, vUv).rgb;
  if (uRush > 0.0) c += vec3(0.5, 0.52, 0.46) * rush(vUv) * uRush;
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
        uniforms: { tScene: { value: this.target.texture }, uRush: { value: 0 }, uTime: { value: 0 }, uSize: { value: new THREE.Vector2(1, 1) } },
        vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
        fragmentShader: POST_FRAG,
        depthTest: false,
        depthWrite: false,
      }),
    );
    quad.frustumCulled = false;
    this.postScene.add(quad);
    this.post = quad.material.uniforms;
    this.aspect = 1;
  }

  resize(width, height) {
    const w = Math.round((INTERNAL_HEIGHT * width) / height);
    this.renderer.setSize(w, INTERNAL_HEIGHT, false);
    this.target.setSize(w, INTERNAL_HEIGHT);
    this.aspect = w / INTERNAL_HEIGHT;
    this.post.uSize.value.set(w, INTERNAL_HEIGHT);
  }

  // passes: [[scene, camera], ...]; depth is cleared between passes so later ones overlay.
  // `rush` is how strongly speed lines show, 0 to 1; `time` drives them.
  render(passes, rush = 0, time = 0) {
    this.post.uRush.value = rush;
    this.post.uTime.value = time;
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
