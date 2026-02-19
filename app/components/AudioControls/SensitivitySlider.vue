<script setup lang="ts">
import { computed, inject } from 'vue'
import type { useVisualizerState } from '~/composables/useVisualizerState'

const visualizerState = inject<ReturnType<typeof useVisualizerState>>('visualizerState')!

const sensitivityPercent = computed(() => {
  const val = visualizerState.sensitivity.value
  return Math.round((Number.isFinite(val) ? val : 0.6) * 100)
})
</script>

<template>
  <div class="slider">
    <label for="sensitivity">Sensitivity</label>
    <div class="slider-track">
      <input
        id="sensitivity"
        v-model.number="visualizerState.sensitivity"
        type="range"
        min="0"
        max="1"
        step="0.05"
      >
      <span class="slider-value">{{ sensitivityPercent }}%</span>
    </div>
  </div>
</template>

<style scoped>
.slider {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.slider label {
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: rgba(255, 255, 255, 0.6);
}

.slider-track {
  display: flex;
  align-items: center;
  gap: 12px;
}

.slider input[type="range"] {
  width: 120px;
  height: 6px;
  -webkit-appearance: none;
  appearance: none;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 3px;
}

.slider input[type="range"]::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: #44aacc;
  cursor: pointer;
  border: 2px solid rgba(255, 255, 255, 0.3);
}

.slider input[type="range"]::-moz-range-thumb {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: #44aacc;
  cursor: pointer;
  border: 2px solid rgba(255, 255, 255, 0.3);
}

.slider-value {
  font-size: 12px;
  font-weight: 500;
  color: rgba(255, 255, 255, 0.9);
  min-width: 36px;
}
</style>
