import type { ThemeId, VantaEffectId } from '@/types'

export interface VantaEffectOption {
  id: VantaEffectId
  label: string
  description: string
}

export const VANTA_EFFECTS: readonly VantaEffectOption[] = [
  { id: 'fog', label: 'Fog', description: 'Flowing frosted aurora mist' },
  { id: 'clouds', label: 'Clouds', description: 'Soft drifting sky layers' },
  { id: 'waves', label: 'Waves', description: 'Gentle silk surface ripples' },
  { id: 'off', label: 'Off', description: 'Static CSS pearl mesh only' },
] as const

export interface VantaPaletteConfig {
  fog: {
    highlightColor: number
    midtoneColor: number
    lowlightColor: number
    baseColor: number
    blurFactor: number
    speed: number
    zoom: number
  }
  clouds: {
    backgroundColor: number
    skyColor: number
    cloudColor: number
    cloudShadowColor: number
    sunColor: number
    sunGlareColor: number
    sunlightColor: number
    speed: number
  }
  waves: {
    color: number
    shininess: number
    waveHeight: number
    waveSpeed: number
    zoom: number
  }
  veilColor: string
  canvasOpacity: number
}

const VANTA_PALETTES: Record<ThemeId, VantaPaletteConfig> = {
  pearl: {
    fog: {
      highlightColor: 0xf6d5b8, // warm peach light refraction
      midtoneColor: 0xb7d4b4,   // botanical sage mist
      lowlightColor: 0xb6a9d9,  // cool lavender depth
      baseColor: 0xe6e8ee,
      blurFactor: 0.65,
      speed: 1.0,
      zoom: 1.0,
    },
    clouds: {
      backgroundColor: 0xdce2ec,
      skyColor: 0x99b8d4,
      cloudColor: 0xfbfcfd,
      cloudShadowColor: 0x73869c,
      sunColor: 0xf2c59c,
      sunGlareColor: 0xebc09a,
      sunlightColor: 0xf8e2ca,
      speed: 0.85,
    },
    waves: {
      color: 0x9eb2c8,
      shininess: 30,
      waveHeight: 16,
      waveSpeed: 0.78,
      zoom: 0.88,
    },
    veilColor: 'rgba(235, 238, 243, 0.16)',
    canvasOpacity: 0.9,
  },
  meadow: {
    fog: {
      highlightColor: 0xf5c89e,
      midtoneColor: 0x9cc08e,
      lowlightColor: 0xc2b0d4,
      baseColor: 0xeee6d8,
      blurFactor: 0.68,
      speed: 0.9,
      zoom: 1.0,
    },
    clouds: {
      backgroundColor: 0xe8dfd0,
      skyColor: 0xa2bf9b,
      cloudColor: 0xfdf8ef,
      cloudShadowColor: 0x6f8266,
      sunColor: 0xefc08d,
      sunGlareColor: 0xe8b884,
      sunlightColor: 0xf8ddb8,
      speed: 0.8,
    },
    waves: {
      color: 0x94af82,
      shininess: 26,
      waveHeight: 14,
      waveSpeed: 0.7,
      zoom: 0.88,
    },
    veilColor: 'rgba(241, 235, 224, 0.18)',
    canvasOpacity: 0.88,
  },
  monsoon: {
    fog: {
      highlightColor: 0xdff2f4,
      midtoneColor: 0x74adb6,
      lowlightColor: 0x6f8fb0,
      baseColor: 0xd2e2e8,
      blurFactor: 0.64,
      speed: 1.05,
      zoom: 1.02,
    },
    clouds: {
      backgroundColor: 0xd0e0e6,
      skyColor: 0x6da4b2,
      cloudColor: 0xf2f9fa,
      cloudShadowColor: 0x4b6e78,
      sunColor: 0xc8e4ec,
      sunGlareColor: 0xb2d4de,
      sunlightColor: 0xe2f2f6,
      speed: 0.9,
    },
    waves: {
      color: 0x60959f,
      shininess: 38,
      waveHeight: 18,
      waveSpeed: 0.85,
      zoom: 0.9,
    },
    veilColor: 'rgba(221, 232, 236, 0.16)',
    canvasOpacity: 0.9,
  },
  sandalwood: {
    fog: {
      highlightColor: 0xf5c396,
      midtoneColor: 0xd8a276,
      lowlightColor: 0xb47f6a,
      baseColor: 0xe8d7c3,
      blurFactor: 0.68,
      speed: 0.85,
      zoom: 1.0,
    },
    clouds: {
      backgroundColor: 0xe8d7c3,
      skyColor: 0xc9a17e,
      cloudColor: 0xfcf2e4,
      cloudShadowColor: 0x85604a,
      sunColor: 0xeba974,
      sunGlareColor: 0xe39e68,
      sunlightColor: 0xf6d3ae,
      speed: 0.78,
    },
    waves: {
      color: 0xb58867,
      shininess: 24,
      waveHeight: 14,
      waveSpeed: 0.68,
      zoom: 0.88,
    },
    veilColor: 'rgba(237, 224, 208, 0.18)',
    canvasOpacity: 0.88,
  },
  lotus: {
    fog: {
      highlightColor: 0xf7cddb,
      midtoneColor: 0xd79cb5,
      lowlightColor: 0xb8a0d4,
      baseColor: 0xede0e6,
      blurFactor: 0.68,
      speed: 0.9,
      zoom: 1.0,
    },
    clouds: {
      backgroundColor: 0xede0e6,
      skyColor: 0xcfa4b8,
      cloudColor: 0xfef8fa,
      cloudShadowColor: 0x866173,
      sunColor: 0xf0b8ca,
      sunGlareColor: 0xe8a8be,
      sunlightColor: 0xf8dce6,
      speed: 0.82,
    },
    waves: {
      color: 0xbe8ca2,
      shininess: 28,
      waveHeight: 14,
      waveSpeed: 0.72,
      zoom: 0.88,
    },
    veilColor: 'rgba(241, 228, 234, 0.18)',
    canvasOpacity: 0.88,
  },
  twilight: {
    fog: {
      highlightColor: 0x8a72c8,
      midtoneColor: 0x453578,
      lowlightColor: 0x20193d,
      baseColor: 0x120f1e,
      blurFactor: 0.7,
      speed: 0.9,
      zoom: 1.0,
    },
    clouds: {
      backgroundColor: 0x120f1e,
      skyColor: 0x2c2350,
      cloudColor: 0x5c4c8e,
      cloudShadowColor: 0x120f1e,
      sunColor: 0xb199ee,
      sunGlareColor: 0x836bc2,
      sunlightColor: 0x9178d4,
      speed: 0.78,
    },
    waves: {
      color: 0x35295c,
      shininess: 40,
      waveHeight: 16,
      waveSpeed: 0.7,
      zoom: 0.9,
    },
    veilColor: 'rgba(18, 15, 30, 0.2)',
    canvasOpacity: 0.92,
  },
  forest: {
    fog: {
      highlightColor: 0x6ea07c,
      midtoneColor: 0x2f4d3b,
      lowlightColor: 0x16241c,
      baseColor: 0x0e1511,
      blurFactor: 0.7,
      speed: 0.85,
      zoom: 1.0,
    },
    clouds: {
      backgroundColor: 0x0e1511,
      skyColor: 0x21352a,
      cloudColor: 0x436651,
      cloudShadowColor: 0x0e1511,
      sunColor: 0x8ec288,
      sunGlareColor: 0x689864,
      sunlightColor: 0x7aad75,
      speed: 0.75,
    },
    waves: {
      color: 0x243b2e,
      shininess: 32,
      waveHeight: 15,
      waveSpeed: 0.65,
      zoom: 0.9,
    },
    veilColor: 'rgba(14, 21, 17, 0.2)',
    canvasOpacity: 0.92,
  },
}

/** Returns muted, theme-harmonized WebGL colors for Vanta Fog/Clouds/Waves. */
export function getVantaPalette(theme: ThemeId): VantaPaletteConfig {
  return VANTA_PALETTES[theme] ?? VANTA_PALETTES.pearl
}
