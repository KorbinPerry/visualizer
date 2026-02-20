<script setup lang="ts">
import { computed, inject } from 'vue'
import type { useVisualizerState } from '~/composables/useVisualizerState'

const visualizerState = inject<ReturnType<typeof useVisualizerState>>('visualizerState')!

const sensitivityModel = computed({
  get: () => visualizerState.sensitivity.value,
  set: (v) => { visualizerState.sensitivity.value = v }
})

const sensitivityPercent = computed(() => {
  const val = visualizerState.sensitivity.value
  return Math.round((Number.isFinite(val) ? val : 0.6) * 100)
})
</script>

<template>
  <div class="slider-field">
    <label for="sensitivity" class="field-label">Sensitivity</label>
    <div class="slider-row">
      <USlider
        id="sensitivity"
        v-model="sensitivityModel"
        :min="0"
        :max="1"
        :step="0.05"
        :tooltip="true"
        class="flex-1"
      />
      <span class="slider-value">{{ sensitivityPercent }}%</span>
    </div>
  </div>
</template>

<style scoped>
.slider-field {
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

.slider-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.slider-value {
  font-size: 12px;
  font-weight: 500;
  color: rgba(255, 255, 255, 0.9);
  min-width: 36px;
}
</style>
