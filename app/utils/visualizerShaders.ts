export const BG_VERT = /* glsl */ `
  varying vec3 vWorldDir;
  void main() {
    vWorldDir = normalize((modelMatrix * vec4(position, 1.0)).xyz);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

export const BG_FRAG = /* glsl */ `
  uniform vec3 uColorTop;
  uniform vec3 uColorMid;
  uniform vec3 uColorBot;
  uniform float uTime;
  uniform float uBass;
  uniform float uEnergy;

  varying vec3 vWorldDir;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }
  float noise(vec2 p) {
    vec2 i = floor(p); vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  void main() {
    vec3 d = normalize(vWorldDir);
    float y = clamp(d.y * 0.5 + 0.5, 0.0, 1.0);

    vec3 col = y < 0.5
      ? mix(uColorBot, uColorMid, y * 2.0)
      : mix(uColorMid, uColorTop, (y - 0.5) * 2.0);

    float nx = noise(vec2(d.x * 2.0 + uTime * 0.012, d.z * 2.0 - uTime * 0.009));
    float ny = noise(vec2(d.x * 3.8 - uTime * 0.007, d.y * 3.8 + uTime * 0.011));
    float wisp = nx * ny;
    col += uColorTop * wisp * 0.12 * (1.0 + uEnergy * 4.0);

    float eq = pow(1.0 - abs(d.y), 6.0);
    col += uColorTop * eq * uBass * 1.5;

    float halo = pow(max(0.0, d.y), 3.0);
    col += uColorTop * halo * 0.04;

    gl_FragColor = vec4(col, 1.0);
  }
`
