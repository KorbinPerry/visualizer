import { ref, computed, onMounted } from 'vue'
import {
  VISUALIZER_LAYERS,
  type VisualizerLayerId,
} from '~/config/visualizerLayers'

export type ThemePreset = 'warm' | 'cool' | 'monochrome' | 'ocean'

const THEME_COLORS: Record<ThemePreset, { line: number; bg: string; swatch: string }> = {
  warm:       { line: 0xff5500, bg: '#140300', swatch: '#ff5500' },
  cool:       { line: 0xaa00ff, bg: '#080010', swatch: '#aa00ff' },
  monochrome: { line: 0xffffff, bg: '#0f0f0f', swatch: '#ffffff' },
  ocean:      { line: 0x00d4ff, bg: '#000c1a', swatch: '#00d4ff' },
}

export function useVisualizerState() {
  const sensitivity = ref(0.6)
  const theme = ref<ThemePreset>('ocean')
  const controlsVisible = ref(true)
  const prefersReducedMotion = ref(false)

  const enabledLayerIds = ref<Set<VisualizerLayerId>>(
    new Set(VISUALIZER_LAYERS.filter((l) => l.defaultEnabled).map((l) => l.id))
  )

  onMounted(() => {
    if (typeof window !== 'undefined') {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
      prefersReducedMotion.value = mq.matches
      mq.addEventListener('change', (e) => {
        prefersReducedMotion.value = e.matches
      })
    }
  })

  const themeColors = computed(() => THEME_COLORS[theme.value])

  function setTheme(id: ThemePreset): void {
    theme.value = id
  }

  function isLayerEnabled(id: VisualizerLayerId): boolean {
    return enabledLayerIds.value.has(id)
  }

  function toggleLayer(id: VisualizerLayerId): void {
    const next = new Set(enabledLayerIds.value)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    enabledLayerIds.value = next
  }

  return {
    sensitivity,
    theme,
    controlsVisible,
    themeColors,
    prefersReducedMotion,
    themeOptions: Object.keys(THEME_COLORS) as ThemePreset[],
    setTheme,
    enabledLayerIds,
    isLayerEnabled,
    toggleLayer,
    layers: VISUALIZER_LAYERS,
  }
}
