<script setup lang="ts">
import { inject } from 'vue'
import type { useVisualizerState } from '~/composables/useVisualizerState'

const visualizer = inject<ReturnType<typeof useVisualizerState>>('visualizerState')!
</script>

<template>
  <TresCanvas clear-color="#000000" window-size>
    <TresPerspectiveCamera :fov="55" :position="[0, 1.45, 3.6]" />
    <MusicVisualizerCameraController />
    <MusicVisualizerLayersBackgroundLayer v-if="visualizer.isLayerEnabled('background')" />
    <MusicVisualizerLayersNebulaLayer v-if="visualizer.isLayerEnabled('nebula')" />
    <MusicVisualizerLayersStarFieldLayer v-if="visualizer.isLayerEnabled('stars')" />
    <MusicVisualizerLayersBarRingsLayer v-if="visualizer.isLayerEnabled('barRings')" />
    <MusicVisualizerLayersCentralOrbLayer v-if="visualizer.isLayerEnabled('centralOrb')" />
    <MusicVisualizerLayersFrequencyBlobLayer v-if="visualizer.isLayerEnabled('frequencyBlob')" />
    <MusicVisualizerLayersAccentRingsLayer v-if="visualizer.isLayerEnabled('accentRings')" />
    <MusicVisualizerLayersShadowLightsLayer v-if="visualizer.isLayerEnabled('shadows')" />
  </TresCanvas>
</template>
