<script setup lang="ts">
import { onMounted, onUnmounted, provide } from 'vue'
import { useAudioAnalyser } from '~/composables/useAudioAnalyser'
import { useVisualizerState } from '~/composables/useVisualizerState'

const audioAnalyser = useAudioAnalyser()
const visualizerState = useVisualizerState()

provide('audioAnalyser', audioAnalyser)
provide('visualizerState', visualizerState)

function onKeyDown(e: KeyboardEvent) {
  if (e.code !== 'Space') return
  const target = e.target as HTMLElement
  if (target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA') return
  e.preventDefault()
  if (audioAnalyser.audioElement.value) {
    if (audioAnalyser.isPlaying.value) {
      audioAnalyser.pause()
    } else {
      audioAnalyser.play()
    }
  }
}

onMounted(() => {
  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', onKeyDown)
  }
})

onUnmounted(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('keydown', onKeyDown)
  }
  audioAnalyser.dispose()
})

useHead({
  title: 'Music Visualizer',
  meta: [
    { name: 'description', content: 'Full-screen audio-driven music visualizer' }
  ]
})
</script>

<template>
  <ClientOnly>
    <div class="page-wrapper">
      <a href="#controls" class="skip-link">Skip to controls</a>
      <div class="page-root">
        <TresCanvas
          clear-color="#000000"
          window-size
        >
          <MusicVisualizerAudioVisualizer />
        </TresCanvas>
        <AudioControlsPanel id="controls" class="controls-overlay" />
      </div>
    </div>
    <template #fallback>
      <div class="fallback">
        <p>Loading visualizer...</p>
      </div>
    </template>
  </ClientOnly>
</template>

<style scoped>
.page-wrapper {
  position: relative;
  width: 100%;
  height: 100%;
}

.skip-link {
  position: absolute;
  left: -9999px;
  z-index: 100;
  padding: 10px 20px;
  background: rgba(0, 0, 0, 0.8);
  color: #fff;
  text-decoration: none;
  border-radius: 8px;
  font-size: 14px;
}

.skip-link:focus {
  left: 24px;
  top: 24px;
}

.page-root {
  position: relative;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
}

.controls-overlay {
  position: fixed;
  bottom: 28px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 10;
}

.fallback {
  position: fixed;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #020420;
  color: rgba(255, 255, 255, 0.6);
  font-size: 15px;
  font-weight: 500;
}
</style>
