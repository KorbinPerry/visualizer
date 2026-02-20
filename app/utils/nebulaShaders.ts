/**
 * Nebula band shader - wispy galactic plane in 3D space.
 * Uses fractal Simplex noise for organic cloud structure.
 */

export const NEBULA_VERT = /* glsl */ `
  varying vec3 vWorldPos;
  varying vec2 vUv;
  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

export const NEBULA_FRAG = /* glsl */ `
  uniform vec3 uColor1;
  uniform vec3 uColor2;
  uniform vec2 uOffset;
  uniform float uScale;
  uniform float uDensity;
  uniform float uFalloff;
  uniform float uTime;
  uniform float uIntensity;

  varying vec3 vWorldPos;
  varying vec2 vUv;

  vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec3 permute(vec3 x) { return mod289(((x * 34.0) + 1.0) * x); }
  vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }

  float snoise(vec2 v) {
    const vec4 C = vec4(0.211324865405187, 0.366025403784439,
                        -0.577350269189626, 0.024390243902439);
    vec2 i  = floor(v + dot(v, C.yy));
    vec2 x0 = v -   i + dot(i, C.xx);
    vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    vec4 x12 = x0.xyxy + C.xxzz;
    x12.xy -= i1;
    i = mod289(i);
    vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
    vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy), dot(x12.zw,x12.zw)), 0.0);
    m = m * m;
    m = m * m;
    vec3 x = 2.0 * fract(p * C.www) - 1.0;
    vec3 h = abs(x) - 0.5;
    vec3 ox = floor(x + 0.5);
    vec3 a0 = x - ox;
    m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
    vec3 g;
    g.x  = a0.x  * x0.x  + h.x  * x0.y;
    g.yz = a0.yz * x12.xz + h.yz * x12.yw;
    return 130.0 * dot(m, g);
  }

  float normalNoise(vec2 p) {
    return snoise(p) * 0.5 + 0.5;
  }

  float fractalNoise(vec2 p) {
    p += uOffset;
    const int steps = 5;
    float scale = pow(2.0, float(steps));
    float displace = 0.0;
    for (int i = 0; i < steps; i++) {
      displace = normalNoise(p * scale + displace);
      scale *= 0.5;
    }
    return normalNoise(p + displace);
  }

  void main() {
    vec2 p = vWorldPos.xz * 0.4 + vWorldPos.y * 0.3;
    p += vec2(uTime * 0.012, uTime * 0.008);

    float n = fractalNoise(p * uScale);
    n = pow(n + uDensity, uFalloff);
    n *= uIntensity;

    float dist = length(vWorldPos.xz);
    float edge = 1.0 - smoothstep(10.0, 14.0, dist);
    n *= edge;

    vec3 col = mix(uColor1, uColor2, n * 0.4 + 0.5);
    float alpha = clamp(n, 0.0, 0.5);

    gl_FragColor = vec4(col, alpha);
  }
`
