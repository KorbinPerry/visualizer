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
let coreMesh: THREE.Mesh | null = null
let glowMesh1: THREE.Mesh | null = null
let glowMesh2: THREE.Mesh | null = null
let glowMesh3: THREE.Mesh | null = null
let coreMat: THREE.MeshBasicMaterial | null = null
let glowMat1: THREE.MeshBasicMaterial | null = null
let glowMat2: THREE.MeshBasicMaterial | null = null
let glowMat3: THREE.MeshBasicMaterial | null = null
let camBassSmooth = 0
let camEnergySmooth = 0

onMounted(() => {
  if (!scene.value) return
  const p = getPalette()

  rootGroup = new THREE.Group()
  ;(scene.value as unknown as THREE.Scene).add(rootGroup)

  coreMat = new THREE.MeshBasicMaterial({
    color: p.primary.clone(),
    transparent: true,
    opacity: 1.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  coreMesh = new THREE.Mesh(new THREE.SphereGeometry(0.18, 32, 32), coreMat)
  rootGroup.add(coreMesh)

  glowMat1 = new THREE.MeshBasicMaterial({
    color: p.primary.clone(),
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  glowMesh1 = new THREE.Mesh(new THREE.SphereGeometry(0.34, 24, 24), glowMat1)
  rootGroup.add(glowMesh1)

  glowMat2 = new THREE.MeshBasicMaterial({
    color: p.glow.clone(),
    transparent: true,
    opacity: 0.1,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  glowMesh2 = new THREE.Mesh(new THREE.SphereGeometry(0.58, 20, 20), glowMat2)
  rootGroup.add(glowMesh2)

  glowMat3 = new THREE.MeshBasicMaterial({
    color: p.glow.clone(),
    transparent: true,
    opacity: 0.04,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  glowMesh3 = new THREE.Mesh(new THREE.SphereGeometry(1.0, 16, 16), glowMat3)
  rootGroup.add(glowMesh3)
})

onBeforeRender(({ elapsed }) => {
  if (!coreMesh || !glowMesh1 || !glowMesh2 || !glowMesh3) return

  const p = getPalette()
  if (coreMat) coreMat.color.copy(p.primary)
  if (glowMat1) glowMat1.color.copy(p.primary)
  if (glowMat2) glowMat2.color.copy(p.glow)
  if (glowMat3) glowMat3.color.copy(p.glow)

  let bass = 0
  let energy = 0
  if (audio?.isReady.value && audio.isPlaying.value && audio) {
    audio.getFrequencyData()
    bass = audio.getBassLevel()
    energy = audio.smoothedAverage.value
  }
  camBassSmooth += (bass - camBassSmooth) * 0.07
  camEnergySmooth += (energy - camEnergySmooth) * 0.05

  const sensitivity = visualizer.sensitivity.value ?? 0.6
  const playing = audio?.isPlaying.value ?? false
  const orbScale = playing
    ? 1.0 + camBassSmooth * sensitivity * 1.1
    : 1.0 + Math.sin(elapsed * 1.1) * 0.035
  const clampedOrb = Math.max(0.6, orbScale)

  coreMesh.scale.setScalar(clampedOrb)
  glowMesh1.scale.setScalar(clampedOrb * 1.08)
  glowMesh2.scale.setScalar(clampedOrb * 1.18 + camEnergySmooth * 0.4)
  glowMesh3.scale.setScalar(clampedOrb * 1.5 + camEnergySmooth * 0.6)
  coreMesh.rotation.y = elapsed * 0.25
})

onUnmounted(() => {
  ;[coreMesh, glowMesh1, glowMesh2, glowMesh3].forEach(disposeMesh)
  if (rootGroup) rootGroup.parent?.remove(rootGroup)
  rootGroup = null
  coreMesh = null
  glowMesh1 = null
  glowMesh2 = null
  glowMesh3 = null
  coreMat = null
  glowMat1 = null
  glowMat2 = null
  glowMat3 = null
})
</script>

<template />
