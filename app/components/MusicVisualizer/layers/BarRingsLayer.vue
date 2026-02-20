<script setup lang="ts">
import * as THREE from 'three'
import { inject, onMounted, onUnmounted } from 'vue'
import { useLoop, useTres } from '@tresjs/core'
import type { useAudioAnalyser } from '~/composables/useAudioAnalyser'
import type { useVisualizerState } from '~/composables/useVisualizerState'
import { useVisualizerTheme } from '~/composables/useVisualizerTheme'
import {
  BAR_COUNT,
  INNER_R,
  OUTER_R,
  MAX_BAR_H,
  SMOOTHING,
} from '~/utils/visualizerConstants'
import { disposeMesh } from '~/utils/visualizerDispose'

const { scene } = useTres()
const { onBeforeRender } = useLoop()
const audio = inject<ReturnType<typeof useAudioAnalyser>>('audioAnalyser')
const visualizer = inject<ReturnType<typeof useVisualizerState>>('visualizerState')!
const { getPalette } = useVisualizerTheme(visualizer.theme)

const smoothedInner = new Float32Array(BAR_COUNT)
const smoothedOuter = new Float32Array(BAR_COUNT)
const dummy = new THREE.Object3D()
const _col = new THREE.Color()

let rootGroup: THREE.Group | null = null
let innerBars: THREE.InstancedMesh | null = null
let outerBars: THREE.InstancedMesh | null = null
let innerBarMat: THREE.MeshBasicMaterial | null = null
let outerBarMat: THREE.MeshBasicMaterial | null = null
let lastTheme = ''

function applyTheme() {
  const p = getPalette()
  if (innerBarMat) innerBarMat.color.copy(p.primary)
  if (outerBarMat) outerBarMat.color.copy(p.secondary)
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

onMounted(() => {
  if (!scene.value) return
  const p = getPalette()

  rootGroup = new THREE.Group()
  ;(scene.value as unknown as THREE.Scene).add(rootGroup)

  innerBarMat = new THREE.MeshBasicMaterial({
    color: p.primary.clone(),
    transparent: true,
    opacity: 1.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  innerBars = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.009, 1.0, 0.009),
    innerBarMat,
    BAR_COUNT
  )
  innerBars.count = BAR_COUNT
  rootGroup.add(innerBars)

  outerBarMat = new THREE.MeshBasicMaterial({
    color: p.secondary.clone(),
    transparent: true,
    opacity: 0.7,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  outerBars = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.007, 1.0, 0.007),
    outerBarMat,
    BAR_COUNT
  )
  outerBars.count = BAR_COUNT
  rootGroup.add(outerBars)

  for (let i = 0; i < BAR_COUNT; i++) {
    dummy.position.set(
      Math.cos((i / BAR_COUNT) * Math.PI * 2) * INNER_R,
      0.005,
      Math.sin((i / BAR_COUNT) * Math.PI * 2) * INNER_R
    )
    dummy.scale.set(1, 0.01, 1)
    dummy.rotation.set(0, 0, 0)
    dummy.updateMatrix()
    innerBars.setMatrixAt(i, dummy.matrix)
    dummy.position.set(
      Math.cos(((i + 0.5) / BAR_COUNT) * Math.PI * 2) * OUTER_R,
      0.005,
      Math.sin(((i + 0.5) / BAR_COUNT) * Math.PI * 2) * OUTER_R
    )
    outerBars.setMatrixAt(i, dummy.matrix)
  }
  innerBars.instanceMatrix.needsUpdate = true
  outerBars.instanceMatrix.needsUpdate = true
  applyTheme()
})

onBeforeRender(({ elapsed }) => {
  if (!innerBars || !outerBars) return

  const sensitivity = visualizer.sensitivity.value ?? 0.6
  const playing = audio?.isPlaying.value ?? false
  const ready = audio?.isReady.value ?? false

  if (visualizer.theme.value !== lastTheme) {
    lastTheme = visualizer.theme.value
    applyTheme()
  }

  if (ready && playing && audio) {
    const data = audio.getFrequencyData()
    const binStep = Math.floor(data.length / BAR_COUNT)
    for (let i = 0; i < BAR_COUNT; i++) {
      const idx = Math.min(i * binStep, data.length - 1)
      const raw = (data[idx] ?? 0) / 255
      smoothedInner[i] =
        (smoothedInner[i] ?? 0) * (1 - SMOOTHING) + raw * sensitivity * SMOOTHING

      const idxOuter = Math.min(
        data.length - 1 - i * binStep,
        data.length - 1
      )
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

  for (let i = 0; i < BAR_COUNT; i++) {
    const angle = (i / BAR_COUNT) * Math.PI * 2
    const h = Math.max(0.007, (smoothedInner[i] ?? 0) * MAX_BAR_H)
    dummy.position.set(
      Math.cos(angle) * INNER_R,
      h / 2,
      Math.sin(angle) * INNER_R
    )
    dummy.scale.set(1, h, 1)
    dummy.rotation.set(0, 0, 0)
    dummy.updateMatrix()
    innerBars.setMatrixAt(i, dummy.matrix)
  }
  innerBars.instanceMatrix.needsUpdate = true

  for (let i = 0; i < BAR_COUNT; i++) {
    const angle = ((i + 0.5) / BAR_COUNT) * Math.PI * 2
    const h = Math.max(0.005, (smoothedOuter[i] ?? 0) * MAX_BAR_H * 0.72)
    dummy.position.set(
      Math.cos(angle) * OUTER_R,
      h / 2,
      Math.sin(angle) * OUTER_R
    )
    dummy.scale.set(1, h, 1)
    dummy.rotation.set(0, 0, 0)
    dummy.updateMatrix()
    outerBars.setMatrixAt(i, dummy.matrix)
  }
  outerBars.instanceMatrix.needsUpdate = true
})

onUnmounted(() => {
  disposeMesh(innerBars)
  disposeMesh(outerBars)
  if (rootGroup) rootGroup.parent?.remove(rootGroup)
  rootGroup = null
  innerBars = null
  outerBars = null
  innerBarMat = null
  outerBarMat = null
})
</script>

<template />
