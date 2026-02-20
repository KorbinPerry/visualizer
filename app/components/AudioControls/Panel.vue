<script setup lang="ts">
import type { AccordionItem } from '@nuxt/ui'
import { computed, inject } from 'vue'
import type { useAudioAnalyser } from '~/composables/useAudioAnalyser'
const audioAnalyser = inject<ReturnType<typeof useAudioAnalyser>>('audioAnalyser')!

const isPlaying = computed(() => audioAnalyser.isPlaying.value)
const hasAudio = computed(() => !!audioAnalyser.audioElement.value)
const fileName = computed(() => audioAnalyser.fileName.value)
const isLoading = computed(() => audioAnalyser.isLoading.value)
const loadError = computed(() => audioAnalyser.loadError.value)

const accordionItems: AccordionItem[] = [
  {
    label: 'Audio',
    icon: 'i-lucide-music',
    slot: 'audio' as const,
  },
  {
    label: 'Visuals',
    icon: 'i-lucide-palette',
    slot: 'visuals' as const,
  },
  {
    label: 'Layers',
    icon: 'i-lucide-layers',
    slot: 'layers' as const,
  },
]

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
  <UCard variant="subtle" :ui="{ root: 'h-full flex flex-col min-w-0 border-0 shadow-none bg-white/[0.06] backdrop-blur-2xl', body: 'flex-1 overflow-y-auto p-4 h-fit' }">
    <UAccordion
        type="multiple"
        :items="accordionItems"
        :default-value="['0', '1', '2']"
      >
        <template #audio>
          <div class="accordion-content">
            <div class="upload-zone">
              <AudioControlsFileUpload @file-selected="onFileSelected" />
              <p class="audio-status">
                <span v-if="loadError" class="status-error">{{ loadError }}</span>
                <span v-else-if="isLoading" class="status-loading">Loading...</span>
                <span v-else-if="fileName" class="status-file" :title="fileName">{{ fileName }}</span>
                <span v-else class="status-empty">No file loaded</span>
              </p>
            </div>
            <div class="play-group">
              <UButton
                v-if="hasAudio"
                :label="isPlaying ? 'Pause' : 'Play'"
                color="primary"
                :disabled="isLoading"
                @click="togglePlayPause"
              />
              <span v-if="hasAudio && isPlaying" class="live-dot" />
            </div>
          </div>
        </template>
        <template #visuals>
          <div class="accordion-content">
            <AudioControlsSensitivitySlider />
            <AudioControlsThemePicker />
          </div>
        </template>
        <template #layers>
          <div class="accordion-content">
            <AudioControlsLayerToggles />
          </div>
        </template>
      </UAccordion>
  </UCard>
</template>

<style scoped>
.accordion-content {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 12px 0;
}

.upload-zone {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.audio-status {
  margin: 0;
  font-size: 12px;
}

.status-error {
  color: var(--ui-error);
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
</style>
