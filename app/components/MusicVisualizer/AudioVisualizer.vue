<script setup lang="ts">
import * as THREE from 'three'
import { inject, onMounted, onUnmounted } from 'vue'
import { useLoop, useTres } from '@tresjs/core'
import type { useAudioAnalyser } from '~/composables/useAudioAnalyser'
import type { useVisualizerState } from '~/composables/useVisualizerState'

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------
const BAR_COUNT = 128
const INNER_R = 0.78
const OUTER_R = 1.15
const MAX_BAR_H = 2.0
const SMOOTHING = 0.22
const STAR_COUNT = 2200

// ---------------------------------------------------------------------------
// Theme palettes – richer than the composable needs
// ---------------------------------------------------------------------------
type ThemeName = 'ocean' | 'warm' | 'cool' | 'monochrome'

const PALETTES: Record<ThemeName, {
  primary: THREE.Color
  secondary: THREE.Color
  glow: THREE.Color
  bgTop: THREE.Color
  bgBottom: THREE.Color
  bgMid: THREE.Color
}> = {
  ocean: {
    primary:   new THREE.Color(0x00d4ff),
    secondary: new THREE.Color(0x0055ff),
    glow:      new THREE.Color(0x00ffcc),
    bgTop:     new THREE.Color(0x000c1a),
    bgMid:     new THREE.Color(0x000510),
    bgBottom:  new THREE.Color(0x000204),
  },
  warm: {
    primary:   new THREE.Color(0xff5500),
    secondary: new THREE.Color(0xffaa00),
    glow:      new THREE.Color(0xff0066),
    bgTop:     new THREE.Color(0x140300),
    bgMid:     new THREE.Color(0x0a0100),
    bgBottom:  new THREE.Color(0x050000),
  },
  cool: {
    primary:   new THREE.Color(0xaa00ff),
    secondary: new THREE.Color(0x2266ff),
    glow:      new THREE.Color(0x00eeff),
    bgTop:     new THREE.Color(0x080010),
    bgMid:     new THREE.Color(0x040008),
    bgBottom:  new THREE.Color(0x020004),
  },
  monochrome: {
    primary:   new THREE.Color(0xffffff),
    secondary: new THREE.Color(0x999999),
    glow:      new THREE.Color(0xcccccc),
    bgTop:     new THREE.Color(0x0f0f0f),
    bgMid:     new THREE.Color(0x080808),
    bgBottom:  new THREE.Color(0x030303),
  },
}

// ---------------------------------------------------------------------------
// GLSL shaders
// ---------------------------------------------------------------------------
const BG_VERT = /* glsl */`
  varying vec3 vWorldDir;
  void main() {
    vWorldDir = normalize((modelMatrix * vec4(position, 1.0)).xyz);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const BG_FRAG = /* glsl */`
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

    // Three-stop gradient: bottom -> mid -> top
    vec3 col = y < 0.5
      ? mix(uColorBot, uColorMid, y * 2.0)
      : mix(uColorMid, uColorTop, (y - 0.5) * 2.0);

    // Animated nebula wisps
    float nx = noise(vec2(d.x * 2.0 + uTime * 0.012, d.z * 2.0 - uTime * 0.009));
    float ny = noise(vec2(d.x * 3.8 - uTime * 0.007, d.y * 3.8 + uTime * 0.011));
    float wisp = nx * ny;
    col += uColorTop * wisp * 0.12 * (1.0 + uEnergy * 4.0);

    // Equatorial bass ring
    float eq = pow(1.0 - abs(d.y), 6.0);
    col += uColorTop * eq * uBass * 1.5;

    // Upper glow halo
    float halo = pow(max(0.0, d.y), 3.0);
    col += uColorTop * halo * 0.04;

    gl_FragColor = vec4(col, 1.0);
  }
`

// ---------------------------------------------------------------------------
// TresJS hooks
// ---------------------------------------------------------------------------
const { scene, camera } = useTres()
const { onBeforeRender } = useLoop()
const audio = inject<ReturnType<typeof useAudioAnalyser>>('audioAnalyser')
const visualizer = inject<ReturnType<typeof useVisualizerState>>('visualizerState')

// ---------------------------------------------------------------------------
// Per-frame working data (non-reactive, no Vue overhead)
// ---------------------------------------------------------------------------
const smoothedInner = new Float32Array(BAR_COUNT)
const smoothedOuter = new Float32Array(BAR_COUNT)
const dummy = new THREE.Object3D()
const _col = new THREE.Color()

// ---------------------------------------------------------------------------
// Three.js object references
// ---------------------------------------------------------------------------
let rootGroup: THREE.Group | null = null
let bgMesh: THREE.Mesh | null = null
let bgMat: THREE.ShaderMaterial | null = null
let starsMesh: THREE.Points | null = null
let innerBars: THREE.InstancedMesh | null = null
let outerBars: THREE.InstancedMesh | null = null
let innerBarMat: THREE.MeshBasicMaterial | null = null
let outerBarMat: THREE.MeshBasicMaterial | null = null
let coreMesh: THREE.Mesh | null = null
let coreMat: THREE.MeshBasicMaterial | null = null
let glowMesh1: THREE.Mesh | null = null
let glowMat1: THREE.MeshBasicMaterial | null = null
let glowMesh2: THREE.Mesh | null = null
let glowMat2: THREE.MeshBasicMaterial | null = null
let glowMesh3: THREE.Mesh | null = null
let glowMat3: THREE.MeshBasicMaterial | null = null
let blobLine: THREE.LineLoop | null = null
let blobGeo: THREE.BufferGeometry | null = null
let blobMat: THREE.LineBasicMaterial | null = null
let blobLine2: THREE.LineLoop | null = null
let blobGeo2: THREE.BufferGeometry | null = null
let blobMat2: THREE.LineBasicMaterial | null = null
let ring1: THREE.Mesh | null = null; let ringMat1: THREE.MeshBasicMaterial | null = null
let ring2: THREE.Mesh | null = null; let ringMat2: THREE.MeshBasicMaterial | null = null
let ring3: THREE.Mesh | null = null; let ringMat3: THREE.MeshBasicMaterial | null = null

// Camera state
let audioSetupDone = false
let camTheta = 0
let prevElapsed = 0
let camBassSmooth = 0
let camEnergySmooth = 0
let lastThemeName = ''

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function getPalette() {
  const name = (visualizer?.theme.value ?? 'ocean') as ThemeName
  return PALETTES[name] ?? PALETTES.ocean
}

function applyTheme() {
  const p = getPalette()

  bgMat?.uniforms.uColorTop.value.copy(p.bgTop)
  bgMat?.uniforms.uColorMid.value.copy(p.bgMid)
  bgMat?.uniforms.uColorBot.value.copy(p.bgBottom)

  if (coreMat) coreMat.color.copy(p.primary)
  if (glowMat1) glowMat1.color.copy(p.primary)
  if (glowMat2) glowMat2.color.copy(p.glow)
  if (glowMat3) glowMat3.color.copy(p.glow)
  if (innerBarMat) innerBarMat.color.copy(p.primary)
  if (outerBarMat) outerBarMat.color.copy(p.secondary)
  if (blobMat) blobMat.color.copy(p.primary)
  if (blobMat2) blobMat2.color.copy(p.glow)
  if (ringMat1) ringMat1.color.copy(p.primary)
  if (ringMat2) ringMat2.color.copy(p.secondary)
  if (ringMat3) ringMat3.color.copy(p.glow)

  // Recolor instanced bars with spectrum gradient
  if (innerBars) {
    for (let i = 0; i < BAR_COUNT; i++) {
      const t = i / (BAR_COUNT - 1)
      _col.lerpColors(p.primary, p.secondary, t * t)
      innerBars.setColorAt(i, _col)
    }
    if (innerBars.instanceColor) innerBars.instanceColor.needsUpdate = true
  }
  if (outerBars) {
    for (let i = 0; i < BAR_COUNT; i++) {
      const t = i / (BAR_COUNT - 1)
      _col.lerpColors(p.secondary, p.glow, t)
      outerBars.setColorAt(i, _col)
    }
    if (outerBars.instanceColor) outerBars.instanceColor.needsUpdate = true
  }
}

function disposeMesh(m: THREE.Object3D | null) {
  if (!m) return
  const mesh = m as THREE.Mesh
  mesh.geometry?.dispose()
  if (Array.isArray(mesh.material)) mesh.material.forEach((x: THREE.Material) => x.dispose())
  else (mesh.material as THREE.Material)?.dispose()
  mesh.parent?.remove(mesh)
}

// ---------------------------------------------------------------------------
// Build the entire scene
// ---------------------------------------------------------------------------
function buildScene() {
  if (!scene.value) return
  const p = getPalette()

  rootGroup = new THREE.Group()
  ;(scene.value as unknown as THREE.Scene).add(rootGroup)

  // ---- Background dome ----
  const bgGeo = new THREE.SphereGeometry(18, 32, 16)
  bgMat = new THREE.ShaderMaterial({
    vertexShader: BG_VERT,
    fragmentShader: BG_FRAG,
    uniforms: {
      uColorTop: { value: p.bgTop.clone() },
      uColorMid: { value: p.bgMid.clone() },
      uColorBot: { value: p.bgBottom.clone() },
      uTime:   { value: 0 },
      uBass:   { value: 0 },
      uEnergy: { value: 0 },
    },
    side: THREE.BackSide,
    depthWrite: false,
  })
  bgMesh = new THREE.Mesh(bgGeo, bgMat)
  ;(scene.value as unknown as THREE.Scene).add(bgMesh) // added directly – no rotation interference

  // ---- Stars ----
  const starPos = new Float32Array(STAR_COUNT * 3)
  const starCol = new Float32Array(STAR_COUNT * 3)
  for (let i = 0; i < STAR_COUNT; i++) {
    const phi = Math.acos(2 * Math.random() - 1)
    const theta = Math.random() * Math.PI * 2
    const r = 4 + Math.random() * 9
    starPos[i * 3]     = r * Math.sin(phi) * Math.cos(theta)
    starPos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta)
    starPos[i * 3 + 2] = r * Math.cos(phi)
    const bright = 0.35 + Math.random() * 0.65
    if (Math.random() > 0.88) {
      starCol[i * 3]     = p.primary.r * bright
      starCol[i * 3 + 1] = p.primary.g * bright
      starCol[i * 3 + 2] = p.primary.b * bright
    } else {
      starCol[i * 3] = starCol[i * 3 + 1] = starCol[i * 3 + 2] = bright
    }
  }
  const starGeo = new THREE.BufferGeometry()
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3))
  starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3))
  starsMesh = new THREE.Points(starGeo, new THREE.PointsMaterial({
    size: 0.022,
    vertexColors: true,
    transparent: true,
    opacity: 0.75,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
  }))
  rootGroup.add(starsMesh)

  // ---- Central orb – 4 glow layers ----
  coreMat = new THREE.MeshBasicMaterial({
    color: p.primary.clone(), transparent: true, opacity: 1.0,
    blending: THREE.AdditiveBlending, depthWrite: false,
  })
  coreMesh = new THREE.Mesh(new THREE.SphereGeometry(0.18, 32, 32), coreMat)
  rootGroup.add(coreMesh)

  glowMat1 = new THREE.MeshBasicMaterial({
    color: p.primary.clone(), transparent: true, opacity: 0.22,
    blending: THREE.AdditiveBlending, depthWrite: false,
  })
  glowMesh1 = new THREE.Mesh(new THREE.SphereGeometry(0.34, 24, 24), glowMat1)
  rootGroup.add(glowMesh1)

  glowMat2 = new THREE.MeshBasicMaterial({
    color: p.glow.clone(), transparent: true, opacity: 0.1,
    blending: THREE.AdditiveBlending, depthWrite: false,
  })
  glowMesh2 = new THREE.Mesh(new THREE.SphereGeometry(0.58, 20, 20), glowMat2)
  rootGroup.add(glowMesh2)

  glowMat3 = new THREE.MeshBasicMaterial({
    color: p.glow.clone(), transparent: true, opacity: 0.04,
    blending: THREE.AdditiveBlending, depthWrite: false,
  })
  glowMesh3 = new THREE.Mesh(new THREE.SphereGeometry(1.0, 16, 16), glowMat3)
  rootGroup.add(glowMesh3)

  // ---- Inner bar ring ----
  innerBarMat = new THREE.MeshBasicMaterial({
    color: p.primary.clone(), transparent: true, opacity: 1.0,
    blending: THREE.AdditiveBlending, depthWrite: false,
  })
  innerBars = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.009, 1.0, 0.009),
    innerBarMat,
    BAR_COUNT
  )
  innerBars.count = BAR_COUNT
  rootGroup.add(innerBars)

  // ---- Outer bar ring (offset by half step) ----
  outerBarMat = new THREE.MeshBasicMaterial({
    color: p.secondary.clone(), transparent: true, opacity: 0.7,
    blending: THREE.AdditiveBlending, depthWrite: false,
  })
  outerBars = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.007, 1.0, 0.007),
    outerBarMat,
    BAR_COUNT
  )
  outerBars.count = BAR_COUNT
  rootGroup.add(outerBars)

  // Seed bar matrices so they exist
  for (let i = 0; i < BAR_COUNT; i++) {
    dummy.position.set(Math.cos((i / BAR_COUNT) * Math.PI * 2) * INNER_R, 0.005, Math.sin((i / BAR_COUNT) * Math.PI * 2) * INNER_R)
    dummy.scale.set(1, 0.01, 1)
    dummy.rotation.set(0, 0, 0)
    dummy.updateMatrix()
    innerBars.setMatrixAt(i, dummy.matrix)
    dummy.position.set(Math.cos(((i + 0.5) / BAR_COUNT) * Math.PI * 2) * OUTER_R, 0.005, Math.sin(((i + 0.5) / BAR_COUNT) * Math.PI * 2) * OUTER_R)
    outerBars.setMatrixAt(i, dummy.matrix)
  }
  innerBars.instanceMatrix.needsUpdate = true
  outerBars.instanceMatrix.needsUpdate = true

  // ---- Frequency blob – LineLoop on the horizontal plane ----
  const blobPts = new Float32Array(BAR_COUNT * 3)
  blobGeo = new THREE.BufferGeometry()
  blobGeo.setAttribute('position', new THREE.BufferAttribute(blobPts, 3))
  blobMat = new THREE.LineBasicMaterial({
    color: p.primary.clone(), transparent: true, opacity: 0.85,
    blending: THREE.AdditiveBlending, depthWrite: false,
  })
  blobLine = new THREE.LineLoop(blobGeo, blobMat)
  blobLine.rotation.x = Math.PI / 2
  rootGroup.add(blobLine)

  // Second blob (glow halo, slightly larger radius, dimmer)
  const blobPts2 = new Float32Array(BAR_COUNT * 3)
  blobGeo2 = new THREE.BufferGeometry()
  blobGeo2.setAttribute('position', new THREE.BufferAttribute(blobPts2, 3))
  blobMat2 = new THREE.LineBasicMaterial({
    color: p.glow.clone(), transparent: true, opacity: 0.25,
    blending: THREE.AdditiveBlending, depthWrite: false,
  })
  blobLine2 = new THREE.LineLoop(blobGeo2, blobMat2)
  blobLine2.rotation.x = Math.PI / 2
  rootGroup.add(blobLine2)

  // ---- Accent rings ----
  ringMat1 = new THREE.MeshBasicMaterial({
    color: p.primary.clone(), transparent: true, opacity: 0.3,
    blending: THREE.AdditiveBlending, depthWrite: false,
  })
  ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.004, 8, 128), ringMat1)
  ring1.rotation.x = Math.PI / 2
  rootGroup.add(ring1)

  ringMat2 = new THREE.MeshBasicMaterial({
    color: p.secondary.clone(), transparent: true, opacity: 0.22,
    blending: THREE.AdditiveBlending, depthWrite: false,
  })
  ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.003, 8, 128), ringMat2)
  ring2.rotation.x = Math.PI / 2
  rootGroup.add(ring2)

  ringMat3 = new THREE.MeshBasicMaterial({
    color: p.glow.clone(), transparent: true, opacity: 0.18,
    blending: THREE.AdditiveBlending, depthWrite: false,
  })
  ring3 = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.003, 8, 128), ringMat3)
  ring3.rotation.z = Math.PI / 5
  rootGroup.add(ring3)

  // Apply color gradients to bars
  applyTheme()
}

// ---------------------------------------------------------------------------
// Teardown
// ---------------------------------------------------------------------------
function teardown() {
  ;[bgMesh, starsMesh, innerBars, outerBars,
    coreMesh, glowMesh1, glowMesh2, glowMesh3,
    blobLine, blobLine2, ring1, ring2, ring3].forEach(disposeMesh)

  blobGeo?.dispose(); blobGeo = null
  blobGeo2?.dispose(); blobGeo2 = null

  if (rootGroup) {
    rootGroup.parent?.remove(rootGroup)
    rootGroup = null
  }

  bgMesh = null; starsMesh = null; innerBars = null; outerBars = null
  coreMesh = null; glowMesh1 = null; glowMesh2 = null; glowMesh3 = null
  blobLine = null; blobLine2 = null
  ring1 = null; ring2 = null; ring3 = null
  bgMat = null; innerBarMat = null; outerBarMat = null
  coreMat = null; glowMat1 = null; glowMat2 = null; glowMat3 = null
  blobMat = null; blobMat2 = null
  ringMat1 = null; ringMat2 = null; ringMat3 = null
  audioSetupDone = false
}

// ---------------------------------------------------------------------------
// Lifecycle
// ---------------------------------------------------------------------------
onMounted(() => {
  buildScene()

  onBeforeRender(({ elapsed }) => {
    if (!rootGroup) return

    const delta = elapsed - prevElapsed
    prevElapsed = elapsed

    // Camera setup (deferred until camera.value is ready)
    if (!audioSetupDone && camera.value && audio) {
      audio.setupWithCamera(camera.value as THREE.Camera)
      audioSetupDone = true
    }

    // Reactive theme watch via render loop
    const currentTheme = visualizer?.theme.value ?? 'ocean'
    if (currentTheme !== lastThemeName) {
      lastThemeName = currentTheme
      applyTheme()
    }

    const sensitivity = visualizer?.sensitivity.value ?? 0.6
    const playing = audio?.isPlaying.value ?? false
    const ready = audio?.isReady.value ?? false

    let bass = 0
    let energy = 0

    if (ready && playing && audio) {
      const data = audio.getFrequencyData()
      bass   = audio.getBassLevel()
      const mid  = audio.getMidLevel()
      energy = audio.smoothedAverage.value

      // Inner bars: full spectrum front half
      // Outer bars: full spectrum mirrored (different perspective)
      const binStep = Math.floor(data.length / BAR_COUNT)
      for (let i = 0; i < BAR_COUNT; i++) {
        const idx = Math.min(i * binStep, data.length - 1)
        const raw = (data[idx] ?? 0) / 255
        smoothedInner[i] = (smoothedInner[i] ?? 0) * (1 - SMOOTHING) + raw * sensitivity * SMOOTHING

        const idxOuter = Math.min((data.length - 1) - i * binStep, data.length - 1)
        const rawOuter = (data[idxOuter] ?? 0) / 255
        smoothedOuter[i] = (smoothedOuter[i] ?? 0) * (1 - SMOOTHING) + rawOuter * sensitivity * 0.85 * SMOOTHING
      }

      // Accent ring brightness with mids
      if (ringMat1) ringMat1.opacity = 0.3 + mid * 0.4
      if (ringMat2) ringMat2.opacity = 0.22 + energy * 0.35
    } else {
      // Decay
      for (let i = 0; i < BAR_COUNT; i++) {
        smoothedInner[i] = (smoothedInner[i] ?? 0) * 0.91
        smoothedOuter[i] = (smoothedOuter[i] ?? 0) * 0.91
      }

      // Idle: a gentle breathing wave so it never looks dead
      if (!playing) {
        const idleAmp = 0.028
        for (let i = 0; i < BAR_COUNT; i++) {
          const a = (i / BAR_COUNT) * Math.PI * 2
          const idle = idleAmp * (Math.sin(elapsed * 0.7 + a * 3) * 0.5 + 0.5)
          smoothedInner[i] = Math.max(smoothedInner[i] ?? 0, idle)
          smoothedOuter[i] = Math.max(smoothedOuter[i] ?? 0, idle * 0.55)
        }
      }

      if (ringMat1) ringMat1.opacity = 0.25
      if (ringMat2) ringMat2.opacity = 0.18
    }

    // Smooth camera reaction values
    camBassSmooth   += (bass   - camBassSmooth)   * 0.07
    camEnergySmooth += (energy - camEnergySmooth) * 0.05

    // ---- Background ----
    if (bgMat) {
      bgMat.uniforms.uTime.value   = elapsed
      bgMat.uniforms.uBass.value   = camBassSmooth
      bgMat.uniforms.uEnergy.value = camEnergySmooth
    }

    // ---- Stars ----
    if (starsMesh) {
      starsMesh.rotation.y = elapsed * 0.012
      starsMesh.rotation.x = Math.sin(elapsed * 0.007) * 0.025
    }

    // ---- Inner bars ----
    if (innerBars) {
      for (let i = 0; i < BAR_COUNT; i++) {
        const angle = (i / BAR_COUNT) * Math.PI * 2
        const h = Math.max(0.007, (smoothedInner[i] ?? 0) * MAX_BAR_H)
        dummy.position.set(Math.cos(angle) * INNER_R, h / 2, Math.sin(angle) * INNER_R)
        dummy.scale.set(1, h, 1)
        dummy.rotation.set(0, 0, 0)
        dummy.updateMatrix()
        innerBars.setMatrixAt(i, dummy.matrix)
      }
      innerBars.instanceMatrix.needsUpdate = true
    }

    // ---- Outer bars ----
    if (outerBars) {
      for (let i = 0; i < BAR_COUNT; i++) {
        const angle = ((i + 0.5) / BAR_COUNT) * Math.PI * 2
        const h = Math.max(0.005, (smoothedOuter[i] ?? 0) * MAX_BAR_H * 0.72)
        dummy.position.set(Math.cos(angle) * OUTER_R, h / 2, Math.sin(angle) * OUTER_R)
        dummy.scale.set(1, h, 1)
        dummy.rotation.set(0, 0, 0)
        dummy.updateMatrix()
        outerBars.setMatrixAt(i, dummy.matrix)
      }
      outerBars.instanceMatrix.needsUpdate = true
    }

    // ---- Frequency blobs ----
    if (blobLine && blobGeo) {
      const pa = blobGeo.attributes.position as THREE.BufferAttribute
      const arr = pa.array as Float32Array
      for (let i = 0; i < BAR_COUNT; i++) {
        const a = (i / BAR_COUNT) * Math.PI * 2
        const r = 0.72 + (smoothedInner[i] ?? 0) * 0.6
        arr[i * 3]     = Math.cos(a) * r
        arr[i * 3 + 1] = Math.sin(a) * r
        arr[i * 3 + 2] = 0
      }
      pa.needsUpdate = true
    }

    if (blobLine2 && blobGeo2) {
      const pa2 = blobGeo2.attributes.position as THREE.BufferAttribute
      const arr2 = pa2.array as Float32Array
      for (let i = 0; i < BAR_COUNT; i++) {
        const a = (i / BAR_COUNT) * Math.PI * 2
        const r = 0.78 + (smoothedOuter[i] ?? 0) * 0.45
        arr2[i * 3]     = Math.cos(a) * r
        arr2[i * 3 + 1] = Math.sin(a) * r
        arr2[i * 3 + 2] = 0
      }
      pa2.needsUpdate = true
    }

    // ---- Central orb ----
    const orbScale = playing
      ? 1.0 + camBassSmooth * sensitivity * 1.1
      : 1.0 + Math.sin(elapsed * 1.1) * 0.035
    const clampedOrb = Math.max(0.6, orbScale)

    if (coreMesh)  coreMesh.scale.setScalar(clampedOrb)
    if (glowMesh1) glowMesh1.scale.setScalar(clampedOrb * 1.08)
    if (glowMesh2) glowMesh2.scale.setScalar(clampedOrb * 1.18 + camEnergySmooth * 0.4)
    if (glowMesh3) glowMesh3.scale.setScalar(clampedOrb * 1.5  + camEnergySmooth * 0.6)

    // Orb slow self-rotation
    if (coreMesh) coreMesh.rotation.y = elapsed * 0.25

    // ---- Accent rings ----
    if (ring1) ring1.rotation.y =  elapsed * 0.18
    if (ring2) ring2.rotation.y = -elapsed * 0.12
    if (ring3) ring3.rotation.y =  elapsed * 0.07

    // ---- Camera ----
    // Slow orbit + bass push + gentle vertical drift
    if (camera.value) {
      camTheta += delta * 0.038
      const camR = 3.6 - camBassSmooth * sensitivity * 0.5
      camera.value.position.x = Math.sin(camTheta) * camR * 0.28
      camera.value.position.y = 1.45 + Math.sin(elapsed * 0.14) * 0.1 + camEnergySmooth * 0.18
      camera.value.position.z = Math.cos(camTheta) * camR * 0.28 + camR * 0.9
      camera.value.lookAt(0, 0.15, 0)
    }
  })
})

onUnmounted(() => {
  teardown()
})
</script>

<template>
  <TresPerspectiveCamera :fov="55" :position="[0, 1.45, 3.6]" />
</template>
