<script setup lang="ts">
import { inject } from 'vue'
import type { useVisualizerState } from '~/composables/useVisualizerState'
import type { ThemePreset } from '~/composables/useVisualizerState'

const visualizerState = inject<ReturnType<typeof useVisualizerState>>('visualizerState')!

const THEME_LABELS: Record<ThemePreset, string> = {
  warm: 'Warm',
  cool: 'Cool',
  monochrome: 'Mono',
  ocean: 'Ocean'
}

function getSwatchColor(id: string): string {
  const colors: Record<string, string> = {
    warm: '#cc6644',
    cool: '#4488cc',
    monochrome: '#888888',
    ocean: '#44aacc'
  }
  return colors[id] ?? '#44aacc'
}
</script>

<template>
  <div class="theme-picker">
    <label>Theme</label>
    <div class="theme-row">
      <div class="options">
        <button
          v-for="opt in visualizerState.themeOptions"
          :key="opt"
          type="button"
          class="option"
          :class="{ active: visualizerState.theme.value === opt }"
          :title="THEME_LABELS[opt as ThemePreset]"
          @click="visualizerState.setTheme(opt as ThemePreset)"
        >
          <span
            class="swatch"
            :style="{ backgroundColor: getSwatchColor(opt) }"
          />
        </button>
      </div>
      <span class="theme-name">{{ THEME_LABELS[visualizerState.theme.value] }}</span>
    </div>
  </div>
</template>

<style scoped>
.theme-picker {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.theme-picker label {
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: rgba(255, 255, 255, 0.6);
}

.theme-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.options {
  display: flex;
  gap: 6px;
}

.option {
  width: 32px;
  height: 32px;
  padding: 0;
  border: 2px solid rgba(255, 255, 255, 0.2);
  border-radius: 8px;
  cursor: pointer;
  background: rgba(0, 0, 0, 0.3);
  display: flex;
  align-items: center;
  justify-content: center;
  transition: border-color 0.15s, transform 0.15s;
}

.option:hover {
  border-color: rgba(255, 255, 255, 0.5);
  transform: scale(1.05);
}

.option.active {
  border-color: #fff;
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.3);
}

.swatch {
  width: 20px;
  height: 20px;
  border-radius: 6px;
}

.theme-name {
  font-size: 12px;
  font-weight: 500;
  color: rgba(255, 255, 255, 0.9);
  min-width: 52px;
}
</style>
