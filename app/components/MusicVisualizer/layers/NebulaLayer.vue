<script setup lang="ts">
import * as THREE from 'three'
import { inject, onMounted, onUnmounted } from 'vue'
import { useLoop, useTres } from '@tresjs/core'
import type { useVisualizerState } from '~/composables/useVisualizerState'
import { useVisualizerTheme } from '~/composables/useVisualizerTheme'
import { NEBULA_VERT, NEBULA_FRAG } from '~/utils/nebulaShaders'
import { disposeMesh } from '~/utils/visualizerDispose'

const { scene } = useTres()
const { onBeforeRender } = useLoop()
const visualizer = inject<ReturnType<typeof useVisualizerState>>('visualizerState')!
const { getPalette } = useVisualizerTheme(visualizer.theme)

let bandMesh: THREE.Mesh | null = null
let bandMat: THREE.ShaderMaterial | null = null

const OFFSET = [47.3, 83.1] as [number, number]
const SCALE = 0.5
const DENSITY = 0.18
const FALLOFF = 3.0
const INTENSITY = 0.18

onMounted(() => {
  if (!scene.value) return
  const p = getPalette()

  bandMat = new THREE.ShaderMaterial({
    vertexShader: NEBULA_VERT,
    fragmentShader: NEBULA_FRAG,
    uniforms: {
      uColor1: { value: p.glow.clone() },
      uColor2: { value: p.secondary.clone() },
      uOffset: { value: new THREE.Vector2(...OFFSET) },
      uScale: { value: SCALE },
      uDensity: { value: DENSITY },
      uFalloff: { value: FALLOFF },
      uTime: { value: 0 },
      uIntensity: { value: INTENSITY },
    },
    side: THREE.DoubleSide,
    depthWrite: false,
    transparent: true,
    blending: THREE.AdditiveBlending,
  })

  const geometry = new THREE.CircleGeometry(14, 64)
  bandMesh = new THREE.Mesh(geometry, bandMat)
  bandMesh.position.set(0, 0, -7)
  bandMesh.rotation.x = Math.PI * 0.3
  ;(scene.value as unknown as THREE.Scene).add(bandMesh)
})

onBeforeRender(({ elapsed }) => {
  if (!bandMat) return

  const p = getPalette()
  bandMat.uniforms.uColor1.value.copy(p.glow)
  bandMat.uniforms.uColor2.value.copy(p.secondary)
  bandMat.uniforms.uTime.value = elapsed
})

onUnmounted(() => {
  disposeMesh(bandMesh)
  bandMesh = null
  bandMat = null
})
</script>

<template />
