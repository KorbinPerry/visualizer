import { ref, computed, onMounted } from 'vue'

export type ThemePreset = 'warm' | 'cool' | 'monochrome' | 'ocean'

export interface VisualPreset {
  id: string
  name: string
  growthSpeed: number
  maxDepth: number
  rotationSpeed: number
  sensitivity: number
}

const PRESETS: VisualPreset[] = [
  {
    id: 'calm',
    name: 'Calm',
    growthSpeed: 0.8,
    maxDepth: 6,
    rotationSpeed: 0.015,
    sensitivity: 0.3
  },
  {
    id: 'balanced',
    name: 'Balanced',
    growthSpeed: 1,
    maxDepth: 7,
    rotationSpeed: 0.025,
    sensitivity: 0.6
  },
  {
    id: 'intense',
    name: 'Intense',
    growthSpeed: 1.5,
    maxDepth: 8,
    rotationSpeed: 0.04,
    sensitivity: 1
  }
]

const THEME_COLORS: Record<ThemePreset, { line: number; bg: string; swatch: string }> = {
  warm:       { line: 0xff5500, bg: '#140300', swatch: '#ff5500' },
  cool:       { line: 0xaa00ff, bg: '#080010', swatch: '#aa00ff' },
  monochrome: { line: 0xffffff, bg: '#0f0f0f', swatch: '#ffffff' },
  ocean:      { line: 0x00d4ff, bg: '#000c1a', swatch: '#00d4ff' },
}

export function useVisualizerState() {
  const sensitivity = ref(0.6)
  const theme = ref<ThemePreset>('ocean')
  const activePresetId = ref('balanced')
  const controlsVisible = ref(true)
  const prefersReducedMotion = ref(false)

  onMounted(() => {
    if (typeof window !== 'undefined') {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
      prefersReducedMotion.value = mq.matches
      mq.addEventListener('change', (e) => {
        prefersReducedMotion.value = e.matches
      })
    }
  })

  const activePreset = computed(() =>
    PRESETS.find((p) => p.id === activePresetId.value) ?? PRESETS[1]
  )

  const themeColors = computed(() => THEME_COLORS[theme.value])

  function applyPreset(presetId: string): void {
    const preset = PRESETS.find((p) => p.id === presetId)
    if (preset) {
      activePresetId.value = presetId
      sensitivity.value = preset.sensitivity
    }
  }

  function setTheme(id: ThemePreset): void {
    theme.value = id
  }

  return {
    sensitivity,
    theme,
    activePresetId,
    activePreset,
    controlsVisible,
    themeColors,
    prefersReducedMotion,
    presets: PRESETS,
    themeOptions: Object.keys(THEME_COLORS) as ThemePreset[],
    applyPreset,
    setTheme
  }
}
