import * as THREE from 'three'
import type { Ref } from 'vue'
import type { ThemePreset } from './useVisualizerState'

export interface ThemePaletteColors {
  primary: THREE.Color
  secondary: THREE.Color
  glow: THREE.Color
  bgTop: THREE.Color
  bgMid: THREE.Color
  bgBottom: THREE.Color
}

const PALETTE_HEX: Record<ThemePreset, {
  primary: number
  secondary: number
  glow: number
  bgTop: number
  bgMid: number
  bgBottom: number
}> = {
  ocean: {
    primary:   0x00d4ff,
    secondary: 0x0055ff,
    glow:      0x00ffcc,
    bgTop:     0x000c1a,
    bgMid:     0x000510,
    bgBottom:  0x000204,
  },
  warm: {
    primary:   0xff5500,
    secondary: 0xffaa00,
    glow:      0xff0066,
    bgTop:     0x140300,
    bgMid:     0x0a0100,
    bgBottom:  0x050000,
  },
  cool: {
    primary:   0xaa00ff,
    secondary: 0x2266ff,
    glow:      0x00eeff,
    bgTop:     0x080010,
    bgMid:     0x040008,
    bgBottom:  0x020004,
  },
  monochrome: {
    primary:   0xffffff,
    secondary: 0x999999,
    glow:      0xcccccc,
    bgTop:     0x0f0f0f,
    bgMid:     0x080808,
    bgBottom:  0x030303,
  },
}

export function useVisualizerTheme(themeRef: Ref<ThemePreset>) {
  function getPalette(): ThemePaletteColors {
    const hex = PALETTE_HEX[themeRef.value] ?? PALETTE_HEX.ocean
    return {
      primary:   new THREE.Color(hex.primary),
      secondary: new THREE.Color(hex.secondary),
      glow:      new THREE.Color(hex.glow),
      bgTop:     new THREE.Color(hex.bgTop),
      bgMid:     new THREE.Color(hex.bgMid),
      bgBottom:  new THREE.Color(hex.bgBottom),
    }
  }

  return { getPalette, PALETTE_HEX }
}
