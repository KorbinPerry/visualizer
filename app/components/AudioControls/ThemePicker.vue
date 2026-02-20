<script setup lang="ts">
import { inject } from 'vue'
import type { useVisualizerState } from '~/composables/useVisualizerState'
import type { ThemePreset } from '~/composables/useVisualizerState'

const visualizerState = inject<ReturnType<typeof useVisualizerState>>('visualizerState')!

const THEME_LABELS: Record<ThemePreset, string> = {
  warm: 'Warm',
  cool: 'Cool',
  monochrome: 'Mono',
  ocean: 'Ocean',
}

function getSwatchColor(id: string): string {
  const colors: Record<string, string> = {
    warm: '#cc6644',
    cool: '#4488cc',
    monochrome: '#888888',
    ocean: '#44aacc',
  }
  return colors[id] ?? '#44aacc'
}
</script>

<template>
  <div class="theme-field">
    <label class="field-label">Theme</label>
    <div class="theme-row">
      <UButton
        v-for="opt in visualizerState.themeOptions"
        :key="opt"
        :variant="visualizerState.theme === opt ? 'solid' : 'outline'"
        color="neutral"
        size="sm"
        :title="THEME_LABELS[opt as ThemePreset]"
        :ui="{ base: 'min-w-0 p-2' }"
        @click="visualizerState.setTheme(opt as ThemePreset)"
      >
        <span
          class="swatch"
          :style="{ backgroundColor: getSwatchColor(opt) }"
        />
      </UButton>
      <span class="theme-name">{{ THEME_LABELS[visualizerState.theme] }}</span>
    </div>
  </div>
</template>

<style scoped>
.theme-field {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.field-label {
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.12em;
  color: rgba(255, 255, 255, 0.5);
}

.theme-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.swatch {
  width: 18px;
  height: 18px;
  border-radius: 4px;
}

.theme-name {
  font-size: 12px;
  font-weight: 500;
  color: rgba(255, 255, 255, 0.9);
  min-width: 48px;
}
</style>
