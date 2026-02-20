<script setup lang="ts">
import * as THREE from 'three'
import { inject, onMounted, onUnmounted } from 'vue'
import { useLoop, useTres } from '@tresjs/core'
import type { useAudioAnalyser } from '~/composables/useAudioAnalyser'
import type { useVisualizerState } from '~/composables/useVisualizerState'
import { useVisualizerTheme } from '~/composables/useVisualizerTheme'

const { scene } = useTres()
const { onBeforeRender } = useLoop()
const audio = inject<ReturnType<typeof useAudioAnalyser>>('audioAnalyser')
const visualizer = inject<ReturnType<typeof useVisualizerState>>('visualizerState')!
const { getPalette } = useVisualizerTheme(visualizer.theme)

let rootGroup: THREE.Group | null = null
let pointLight1: THREE.PointLight | null = null
let pointLight2: THREE.PointLight | null = null

function createOrbitLight(color: number): THREE.PointLight {
  const light = new THREE.PointLight(color, 45, 10)
  light.castShadow = false
  return light
}

onMounted(() => {
  if (!scene.value) return
  const p = getPalette()

  rootGroup = new THREE.Group()
  ;(scene.value as unknown as THREE.Scene).add(rootGroup)

  const ambient = new THREE.AmbientLight(0x0a0a12, 1.2)
  rootGroup.add(ambient)

  pointLight1 = createOrbitLight(p.primary.getHex())
  pointLight2 = createOrbitLight(p.glow.getHex())
  rootGroup.add(pointLight1)
  rootGroup.add(pointLight2)
})

onBeforeRender(({ elapsed }) => {
  if (!pointLight1 || !pointLight2) return

  const p = getPalette()
  pointLight1.color.setHex(p.primary.getHex())
  pointLight2.color.setHex(p.glow.getHex())

  const playing = audio?.isPlaying.value ?? false
  const speed = playing ? 0.5 : 0.2
  const radius = playing ? 2.2 : 1.8

  const t = elapsed * speed
  pointLight1.position.x = Math.sin(t * 0.6) * radius
  pointLight1.position.y = Math.sin(t * 0.7) * 0.8 + 0.5
  pointLight1.position.z = Math.sin(t * 0.8) * radius

  const t2 = elapsed * speed + Math.PI
  pointLight2.position.x = Math.sin(t2 * 0.6) * radius
  pointLight2.position.y = Math.sin(t2 * 0.7) * 0.8 + 0.5
  pointLight2.position.z = Math.sin(t2 * 0.8) * radius
})

onUnmounted(() => {
  if (rootGroup) rootGroup.parent?.remove(rootGroup)
  rootGroup = null
  pointLight1 = null
  pointLight2 = null
})
</script>

<template />
