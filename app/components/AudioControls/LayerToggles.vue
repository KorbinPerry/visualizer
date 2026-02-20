<script setup lang="ts">
import { inject } from 'vue'
import type { useVisualizerState } from '~/composables/useVisualizerState'
import type { VisualizerLayerId } from '~/config/visualizerLayers'

const visualizer = inject<ReturnType<typeof useVisualizerState>>('visualizerState')!
</script>

<template>
  <div class="layer-field">
    <label class="field-label">Layers</label>
    <div class="layer-grid">
      <UCheckbox
        v-for="layer in visualizer.layers"
        :key="layer.id"
        :model-value="visualizer.isLayerEnabled(layer.id)"
        :label="layer.name"
        class="layer-toggle"
        @update:model-value="visualizer.toggleLayer(layer.id as VisualizerLayerId)"
      />
    </div>
  </div>
</template>

<style scoped>
.layer-field {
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

.layer-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 16px;
}

.layer-toggle {
  font-size: 12px;
}
</style>
