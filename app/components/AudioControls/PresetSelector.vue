<script setup lang="ts">
import { inject } from 'vue'
import type { useVisualizerState } from '~/composables/useVisualizerState'

const visualizerState = inject<ReturnType<typeof useVisualizerState>>('visualizerState')!
</script>

<template>
  <div class="preset">
    <label for="preset">Preset</label>
    <select
      id="preset"
      :value="visualizerState.activePresetId"
      @change="visualizerState.applyPreset(($event.target as HTMLSelectElement).value)"
    >
      <option
        v-for="p in visualizerState.presets"
        :key="p.id"
        :value="p.id"
      >
        {{ p.name }}
      </option>
    </select>
  </div>
</template>

<style scoped>
.preset {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.preset label {
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: rgba(255, 255, 255, 0.6);
}

.preset select {
  padding: 10px 14px;
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.15);
  background: rgba(255, 255, 255, 0.05);
  color: #fff;
  font-size: 13px;
  cursor: pointer;
  min-width: 100px;
}

.preset select:hover {
  border-color: rgba(255, 255, 255, 0.25);
}

.preset select:focus {
  outline: none;
  border-color: rgba(68, 170, 204, 0.6);
}
</style>
