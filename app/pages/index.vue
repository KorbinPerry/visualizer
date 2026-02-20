<script setup lang="ts">
import { computed, onMounted, onUnmounted, provide } from 'vue'
import { useAudioAnalyser } from '~/composables/useAudioAnalyser'
import { useVisualizerState } from '~/composables/useVisualizerState'

const audioAnalyser = useAudioAnalyser()
const visualizerState = useVisualizerState()

const sidebarCollapsed = computed({
  get: () => !visualizerState.controlsVisible.value,
  set: (v) => { visualizerState.controlsVisible.value = !v }
})

defineShortcuts({
  meta_b: {
    handler: () => {
      const target = document.activeElement as HTMLElement
      if (target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA') return
      sidebarCollapsed.value = !sidebarCollapsed.value
    }
  }
})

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
      <UDashboardGroup
        id="controls"
        :persistent="false"
        unit="px"
        storage-key="music-visualizer"
        role="region"
        aria-label="Audio and visualizer controls"
        class="page-root"
      >
        <UDashboardSidebar
          v-model:collapsed="sidebarCollapsed"
          collapsible
          :default-size="380"
          :min-size="280"
          :max-size="480"
          :collapsed-size="0"
          :ui="{ root: 'border-0 min-w-0' }"
          class="z-10 h-fit"
        >
          <template #header>
            <span class="font-semibold text-sm truncate">Music Visualizer</span>
          </template>
          <AudioControlsPanel v-if="!sidebarCollapsed" />
        </UDashboardSidebar>
        <UDashboardPanel>
          <template #body>
            <div class="canvas-area">
              <MusicVisualizerCanvas />
            </div>
          </template>
        </UDashboardPanel>
      </UDashboardGroup>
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
  width: 100vw;
  height: 100vh;
}

.canvas-area {
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  position: relative;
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
