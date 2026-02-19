<script setup lang="ts">
import { computed, inject, ref } from 'vue'
import type { useAudioAnalyser } from '~/composables/useAudioAnalyser'
import type { useVisualizerState } from '~/composables/useVisualizerState'

const audioAnalyser = inject<ReturnType<typeof useAudioAnalyser>>('audioAnalyser')!
const visualizerState = inject<ReturnType<typeof useVisualizerState>>('visualizerState')!

const isExpanded = ref(true)

const isPlaying = computed(() => audioAnalyser.isPlaying.value)
const hasAudio = computed(() => !!audioAnalyser.audioElement.value)
const fileName = computed(() => audioAnalyser.fileName.value)
const isLoading = computed(() => audioAnalyser.isLoading.value)
const loadError = computed(() => audioAnalyser.loadError.value)

async function onFileSelected(file: File) {
  try {
    await audioAnalyser.loadFromFile(file)
  } catch {
    // Error shown via loadError
  }
}

function togglePlayPause() {
  if (isPlaying.value) {
    audioAnalyser.pause()
  } else {
    audioAnalyser.play()
  }
}
</script>

<template>
  <div class="panel" :class="{ collapsed: !isExpanded }" role="region" aria-label="Audio and visualizer controls">
    <button
      class="collapse-btn"
      type="button"
      aria-label="Toggle controls"
      @click="isExpanded = !isExpanded"
    >
      <span class="collapse-icon">{{ isExpanded ? '-' : '+' }}</span>
      <span class="collapse-title">Music Visualizer</span>
    </button>
    <div v-show="isExpanded" class="panel-body">
      <section class="block audio-block">
        <h3 class="block-title">Audio</h3>
        <div class="audio-content">
          <div class="upload-zone">
            <AudioControlsFileUpload @file-selected="onFileSelected" />
            <div class="audio-status">
              <span v-if="loadError" class="status-error">{{ loadError }}</span>
              <span v-else-if="isLoading" class="status-loading">Loading...</span>
              <span v-else-if="fileName" class="status-file" :title="fileName">{{ fileName }}</span>
              <span v-else class="status-empty">No file loaded</span>
            </div>
          </div>
          <div class="play-group">
            <button
              v-if="hasAudio"
              type="button"
              class="btn-play"
              :disabled="isLoading"
              @click="togglePlayPause"
            >
              {{ isPlaying ? 'Pause' : 'Play' }}
            </button>
            <span v-if="hasAudio && isPlaying" class="live-dot" />
          </div>
        </div>
      </section>
      <section class="block visuals-block">
        <h3 class="block-title">Visuals</h3>
        <div class="visuals-content">
          <AudioControlsSensitivitySlider />
          <AudioControlsThemePicker />
          <AudioControlsPresetSelector />
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.panel {
  background: linear-gradient(180deg, rgba(10, 12, 20, 0.95) 0%, rgba(5, 7, 12, 0.98) 100%);
  backdrop-filter: blur(24px);
  -webkit-backdrop-filter: blur(24px);
  border-radius: 16px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
  min-width: 360px;
  overflow: hidden;
}

.panel.collapsed .panel-body {
  display: none;
}

.collapse-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 14px 20px;
  background: rgba(255, 255, 255, 0.03);
  border: none;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  color: rgba(255, 255, 255, 0.9);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: background 0.2s;
}

.collapse-btn:hover {
  background: rgba(255, 255, 255, 0.06);
}

.collapse-icon {
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 6px;
  font-size: 14px;
  font-weight: 600;
}

.collapse-title {
  font-weight: 600;
  font-size: 14px;
}

.panel-body {
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.block {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.block-title {
  margin: 0;
  font-size: 10px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.12em;
  color: rgba(255, 255, 255, 0.45);
}

.audio-content {
  display: flex;
  align-items: flex-start;
  gap: 16px;
}

.upload-zone {
  flex: 1;
  min-width: 0;
}

.audio-status {
  display: block;
  margin-top: 8px;
  font-size: 12px;
}

.status-error {
  color: #f55;
}

.status-loading {
  color: rgba(255, 255, 255, 0.6);
}

.status-file {
  color: rgba(255, 255, 255, 0.9);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  display: block;
}

.status-empty {
  color: rgba(255, 255, 255, 0.4);
}

.play-group {
  display: flex;
  align-items: center;
  gap: 10px;
}

.btn-play {
  padding: 12px 24px;
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.12) 0%, rgba(255, 255, 255, 0.06) 100%);
  color: #fff;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-play:hover:not(:disabled) {
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.18) 0%, rgba(255, 255, 255, 0.1) 100%);
  border-color: rgba(255, 255, 255, 0.35);
}

.btn-play:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.live-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #4a8;
  animation: pulse 1.5s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.4; }
}

.visuals-content {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 20px;
}
</style>
