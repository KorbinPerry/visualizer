<script setup lang="ts">
import * as THREE from 'three'
import { inject, onMounted, onUnmounted } from 'vue'
import { useLoop, useTres } from '@tresjs/core'
import type { useAudioAnalyser } from '~/composables/useAudioAnalyser'
import type { useVisualizerState } from '~/composables/useVisualizerState'
import { useVisualizerTheme } from '~/composables/useVisualizerTheme'
import { disposeMesh } from '~/utils/visualizerDispose'

const { scene } = useTres()
const { onBeforeRender } = useLoop()
const audio = inject<ReturnType<typeof useAudioAnalyser>>('audioAnalyser')
const visualizer = inject<ReturnType<typeof useVisualizerState>>('visualizerState')!
const { getPalette } = useVisualizerTheme(visualizer.theme)

let rootGroup: THREE.Group | null = null
let ring1: THREE.Mesh | null = null
let ring2: THREE.Mesh | null = null
let ring3: THREE.Mesh | null = null
let ringMat1: THREE.MeshBasicMaterial | null = null
let ringMat2: THREE.MeshBasicMaterial | null = null
let ringMat3: THREE.MeshBasicMaterial | null = null

onMounted(() => {
  if (!scene.value) return
  const p = getPalette()

  rootGroup = new THREE.Group()
  ;(scene.value as unknown as THREE.Scene).add(rootGroup)

  ringMat1 = new THREE.MeshBasicMaterial({
    color: p.primary.clone(),
    transparent: true,
    opacity: 0.3,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.004, 8, 128), ringMat1)
  ring1.rotation.x = Math.PI / 2
  rootGroup.add(ring1)

  ringMat2 = new THREE.MeshBasicMaterial({
    color: p.secondary.clone(),
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.003, 8, 128), ringMat2)
  ring2.rotation.x = Math.PI / 2
  rootGroup.add(ring2)

  ringMat3 = new THREE.MeshBasicMaterial({
    color: p.glow.clone(),
    transparent: true,
    opacity: 0.18,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  ring3 = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.003, 8, 128), ringMat3)
  ring3.rotation.z = Math.PI / 5
  rootGroup.add(ring3)
})

onBeforeRender(({ elapsed }) => {
  if (!ring1 || !ring2 || !ring3) return

  const p = getPalette()
  if (ringMat1) ringMat1.color.copy(p.primary)
  if (ringMat2) ringMat2.color.copy(p.secondary)
  if (ringMat3) ringMat3.color.copy(p.glow)

  const playing = audio?.isPlaying.value ?? false
  const ready = audio?.isReady.value ?? false

  if (ready && playing && audio) {
    const mid = audio.getMidLevel()
    const energy = audio.smoothedAverage.value
    if (ringMat1) ringMat1.opacity = 0.3 + mid * 0.4
    if (ringMat2) ringMat2.opacity = 0.22 + energy * 0.35
  } else {
    if (ringMat1) ringMat1.opacity = 0.25
    if (ringMat2) ringMat2.opacity = 0.18
  }

  ring1.rotation.y = elapsed * 0.18
  ring2.rotation.y = -elapsed * 0.12
  ring3.rotation.y = elapsed * 0.07
})

onUnmounted(() => {
  ;[ring1, ring2, ring3].forEach(disposeMesh)
  if (rootGroup) rootGroup.parent?.remove(rootGroup)
  rootGroup = null
  ring1 = null
  ring2 = null
  ring3 = null
  ringMat1 = null
  ringMat2 = null
  ringMat3 = null
})
</script>

<template />
