<script setup lang="ts">
import * as THREE from 'three'
import { inject, onMounted, onUnmounted } from 'vue'
import { useLoop, useTres } from '@tresjs/core'
import type { useAudioAnalyser } from '~/composables/useAudioAnalyser'
import type { useVisualizerState } from '~/composables/useVisualizerState'
import { useVisualizerTheme } from '~/composables/useVisualizerTheme'
import { BG_VERT, BG_FRAG } from '~/utils/visualizerShaders'
import { disposeMesh } from '~/utils/visualizerDispose'

const { scene } = useTres()
const { onBeforeRender } = useLoop()
const audio = inject<ReturnType<typeof useAudioAnalyser>>('audioAnalyser')
const visualizer = inject<ReturnType<typeof useVisualizerState>>('visualizerState')!
const { getPalette } = useVisualizerTheme(visualizer.theme)

let bgMesh: THREE.Mesh | null = null
let bgMat: THREE.ShaderMaterial | null = null

onMounted(() => {
  if (!scene.value) return
  const p = getPalette()

  bgMat = new THREE.ShaderMaterial({
    vertexShader: BG_VERT,
    fragmentShader: BG_FRAG,
    uniforms: {
      uColorTop: { value: p.bgTop.clone() },
      uColorMid: { value: p.bgMid.clone() },
      uColorBot: { value: p.bgBottom.clone() },
      uTime: { value: 0 },
      uBass: { value: 0 },
      uEnergy: { value: 0 },
    },
    side: THREE.BackSide,
    depthWrite: false,
  })
  bgMesh = new THREE.Mesh(new THREE.SphereGeometry(18, 32, 16), bgMat)
  ;(scene.value as unknown as THREE.Scene).add(bgMesh)
})

onBeforeRender(({ elapsed }) => {
  if (!bgMat || !bgMesh) return

  const p = getPalette()
  bgMat.uniforms.uColorTop.value.copy(p.bgTop)
  bgMat.uniforms.uColorMid.value.copy(p.bgMid)
  bgMat.uniforms.uColorBot.value.copy(p.bgBottom)

  let bass = 0
  let energy = 0
  if (audio?.isReady.value && audio.isPlaying.value && audio) {
    audio.getFrequencyData()
    bass = audio.getBassLevel()
    energy = audio.smoothedAverage.value
  }

  bgMat.uniforms.uTime.value = elapsed
  bgMat.uniforms.uBass.value = bass
  bgMat.uniforms.uEnergy.value = energy
})

onUnmounted(() => {
  disposeMesh(bgMesh)
  bgMesh = null
  bgMat = null
})
</script>

<template />
