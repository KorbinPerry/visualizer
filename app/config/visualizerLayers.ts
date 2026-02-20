/**
 * Registry of visualizer layers. Add new layers here to extend the scene.
 * Each layer can be toggled on/off via the UI.
 */
export const VISUALIZER_LAYER_IDS = [
  'background',
  'nebula',
  'stars',
  'barRings',
  'centralOrb',
  'frequencyBlob',
  'accentRings',
  'shadows',
] as const

export type VisualizerLayerId = (typeof VISUALIZER_LAYER_IDS)[number]

export interface VisualizerLayerDef {
  id: VisualizerLayerId
  name: string
  defaultEnabled: boolean
}

export const VISUALIZER_LAYERS: VisualizerLayerDef[] = [
  { id: 'background', name: 'Background', defaultEnabled: true },
  { id: 'nebula', name: 'Nebula glow', defaultEnabled: true },
  { id: 'stars', name: 'Star field', defaultEnabled: true },
  { id: 'barRings', name: 'Frequency bars', defaultEnabled: true },
  { id: 'centralOrb', name: 'Central orb', defaultEnabled: true },
  { id: 'frequencyBlob', name: 'Frequency blob', defaultEnabled: true },
  { id: 'accentRings', name: 'Accent rings', defaultEnabled: true },
  { id: 'shadows', name: 'Lights & glow', defaultEnabled: true },
]
