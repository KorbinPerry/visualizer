<script setup lang="ts">
import * as THREE from 'three'
import { inject, onMounted, onUnmounted } from 'vue'
import { useLoop, useTres } from '@tresjs/core'
import type { useVisualizerState } from '~/composables/useVisualizerState'
import { useVisualizerTheme } from '~/composables/useVisualizerTheme'
import { STAR_COUNT } from '~/utils/visualizerConstants'
import { disposeMesh } from '~/utils/visualizerDispose'

const { scene } = useTres()
const { onBeforeRender } = useLoop()
const visualizer = inject<ReturnType<typeof useVisualizerState>>('visualizerState')!
const { getPalette } = useVisualizerTheme(visualizer.theme)

let rootGroup: THREE.Group | null = null
let starsMesh: THREE.Points | null = null

onMounted(() => {
  if (!scene.value) return
  const p = getPalette()

  rootGroup = new THREE.Group()
  ;(scene.value as unknown as THREE.Scene).add(rootGroup)

  const starPos = new Float32Array(STAR_COUNT * 3)
  const starCol = new Float32Array(STAR_COUNT * 3)
  for (let i = 0; i < STAR_COUNT; i++) {
    const phi = Math.acos(2 * Math.random() - 1)
    const theta = Math.random() * Math.PI * 2
    const r = 4 + Math.random() * 9
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta)
    starPos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta)
    starPos[i * 3 + 2] = r * Math.cos(phi)
    const bright = 0.35 + Math.random() * 0.65
    if (Math.random() > 0.88) {
      starCol[i * 3] = p.primary.r * bright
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
})

onBeforeRender(({ elapsed }) => {
  if (starsMesh) {
    starsMesh.rotation.y = elapsed * 0.012
    starsMesh.rotation.x = Math.sin(elapsed * 0.007) * 0.025
  }
})

onUnmounted(() => {
  disposeMesh(starsMesh)
  if (rootGroup) rootGroup.parent?.remove(rootGroup)
  rootGroup = null
  starsMesh = null
})
</script>

<template />
