<script setup lang="ts">
import { inject, onMounted, onUnmounted } from 'vue'
import { useLoop, useTres } from '@tresjs/core'
import type { useAudioAnalyser } from '~/composables/useAudioAnalyser'
import type { useVisualizerState } from '~/composables/useVisualizerState'

const { camera } = useTres()
const { onBeforeRender } = useLoop()
const audio = inject<ReturnType<typeof useAudioAnalyser>>('audioAnalyser')
const visualizer = inject<ReturnType<typeof useVisualizerState>>('visualizerState')

let audioSetupDone = false
let camTheta = 0
let prevElapsed = 0
let camBassSmooth = 0
let camEnergySmooth = 0

onMounted(() => {
  onBeforeRender(({ elapsed }) => {
    const delta = elapsed - prevElapsed
    prevElapsed = elapsed

    if (!audioSetupDone && camera.value && audio) {
      audio.setupWithCamera(camera.value as import('three').Camera)
      audioSetupDone = true
    }

    const sensitivity = visualizer?.sensitivity.value ?? 0.6
    let bass = 0
    let energy = 0
    if (audio?.isReady.value && audio.isPlaying.value && audio) {
      audio.getFrequencyData()
      bass = audio.getBassLevel()
      energy = audio.smoothedAverage.value
    }
    camBassSmooth += (bass - camBassSmooth) * 0.07
    camEnergySmooth += (energy - camEnergySmooth) * 0.05

    if (camera.value) {
      camTheta += delta * 0.038
      const camR = 3.6 - camBassSmooth * sensitivity * 0.5
      camera.value.position.x = Math.sin(camTheta) * camR * 0.28
      camera.value.position.y =
        1.45 + Math.sin(elapsed * 0.14) * 0.1 + camEnergySmooth * 0.18
      camera.value.position.z =
        Math.cos(camTheta) * camR * 0.28 + camR * 0.9
      camera.value.lookAt(0, 0.15, 0)
    }
  })
})

onUnmounted(() => {
  audioSetupDone = false
})
</script>

<template />
