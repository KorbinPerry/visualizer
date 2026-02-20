<script setup lang="ts">
import * as THREE from 'three'
import { inject, onMounted, onUnmounted } from 'vue'
import { useLoop, useTres } from '@tresjs/core'
import type { useAudioAnalyser } from '~/composables/useAudioAnalyser'
import type { useVisualizerState } from '~/composables/useVisualizerState'
import { useVisualizerTheme } from '~/composables/useVisualizerTheme'
import { BAR_COUNT, SMOOTHING } from '~/utils/visualizerConstants'
import { disposeMesh } from '~/utils/visualizerDispose'

const { scene } = useTres()
const { onBeforeRender } = useLoop()
const audio = inject<ReturnType<typeof useAudioAnalyser>>('audioAnalyser')
const visualizer = inject<ReturnType<typeof useVisualizerState>>('visualizerState')!
const { getPalette } = useVisualizerTheme(visualizer.theme)

const smoothedInner = new Float32Array(BAR_COUNT)
const smoothedOuter = new Float32Array(BAR_COUNT)

let rootGroup: THREE.Group | null = null
let blobLine: THREE.LineLoop | null = null
let blobGeo: THREE.BufferGeometry | null = null
let blobLine2: THREE.LineLoop | null = null
let blobGeo2: THREE.BufferGeometry | null = null
let blobMat: THREE.LineBasicMaterial | null = null
let blobMat2: THREE.LineBasicMaterial | null = null

onMounted(() => {
  if (!scene.value) return
  const p = getPalette()

  rootGroup = new THREE.Group()
  ;(scene.value as unknown as THREE.Scene).add(rootGroup)

  blobGeo = new THREE.BufferGeometry()
  blobGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(BAR_COUNT * 3), 3))
  blobMat = new THREE.LineBasicMaterial({
    color: p.primary.clone(),
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  blobLine = new THREE.LineLoop(blobGeo, blobMat)
  blobLine.rotation.x = Math.PI / 2
  rootGroup.add(blobLine)

  blobGeo2 = new THREE.BufferGeometry()
  blobGeo2.setAttribute('position', new THREE.BufferAttribute(new Float32Array(BAR_COUNT * 3), 3))
  blobMat2 = new THREE.LineBasicMaterial({
    color: p.glow.clone(),
    transparent: true,
    opacity: 0.25,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  blobLine2 = new THREE.LineLoop(blobGeo2, blobMat2)
  blobLine2.rotation.x = Math.PI / 2
  rootGroup.add(blobLine2)
})

onBeforeRender(({ elapsed }) => {
  if (!blobLine || !blobGeo || !blobLine2 || !blobGeo2) return

  const p = getPalette()
  if (blobMat) blobMat.color.copy(p.primary)
  if (blobMat2) blobMat2.color.copy(p.glow)

  const sensitivity = visualizer.sensitivity.value ?? 0.6
  const playing = audio?.isPlaying.value ?? false
  const ready = audio?.isReady.value ?? false

  if (ready && playing && audio) {
    const data = audio.getFrequencyData()
    const binStep = Math.floor(data.length / BAR_COUNT)
    for (let i = 0; i < BAR_COUNT; i++) {
      const idx = Math.min(i * binStep, data.length - 1)
      const raw = (data[idx] ?? 0) / 255
      smoothedInner[i] =
        (smoothedInner[i] ?? 0) * (1 - SMOOTHING) + raw * sensitivity * SMOOTHING
      const idxOuter = Math.min(data.length - 1 - i * binStep, data.length - 1)
      const rawOuter = (data[idxOuter] ?? 0) / 255
      smoothedOuter[i] =
        (smoothedOuter[i] ?? 0) * (1 - SMOOTHING) +
        rawOuter * sensitivity * 0.85 * SMOOTHING
    }
  } else {
    for (let i = 0; i < BAR_COUNT; i++) {
      smoothedInner[i] = (smoothedInner[i] ?? 0) * 0.91
      smoothedOuter[i] = (smoothedOuter[i] ?? 0) * 0.91
    }
    if (!playing) {
      const idleAmp = 0.028
      for (let i = 0; i < BAR_COUNT; i++) {
        const a = (i / BAR_COUNT) * Math.PI * 2
        const idle = idleAmp * (Math.sin(elapsed * 0.7 + a * 3) * 0.5 + 0.5)
        smoothedInner[i] = Math.max(smoothedInner[i] ?? 0, idle)
        smoothedOuter[i] = Math.max(smoothedOuter[i] ?? 0, idle * 0.55)
      }
    }
  }

  const pa = blobGeo.attributes.position as THREE.BufferAttribute
  const arr = pa.array as Float32Array
  for (let i = 0; i < BAR_COUNT; i++) {
    const a = (i / BAR_COUNT) * Math.PI * 2
    const r = 0.72 + (smoothedInner[i] ?? 0) * 0.6
    arr[i * 3] = Math.cos(a) * r
    arr[i * 3 + 1] = Math.sin(a) * r
    arr[i * 3 + 2] = 0
  }
  pa.needsUpdate = true

  const pa2 = blobGeo2.attributes.position as THREE.BufferAttribute
  const arr2 = pa2.array as Float32Array
  for (let i = 0; i < BAR_COUNT; i++) {
    const a = (i / BAR_COUNT) * Math.PI * 2
    const r = 0.78 + (smoothedOuter[i] ?? 0) * 0.45
    arr2[i * 3] = Math.cos(a) * r
    arr2[i * 3 + 1] = Math.sin(a) * r
    arr2[i * 3 + 2] = 0
  }
  pa2.needsUpdate = true
})

onUnmounted(() => {
  disposeMesh(blobLine)
  disposeMesh(blobLine2)
  blobGeo?.dispose()
  blobGeo2?.dispose()
  if (rootGroup) rootGroup.parent?.remove(rootGroup)
  rootGroup = null
  blobLine = null
  blobLine2 = null
  blobGeo = null
  blobGeo2 = null
  blobMat = null
  blobMat2 = null
})
</script>

<template />
