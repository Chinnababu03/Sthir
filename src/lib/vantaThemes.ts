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
      highlightColor: 0xffbfa3, // warm sunrise peach refraction
      midtoneColor: 0x7ac7ff,   // glacial macOS sky blue
      lowlightColor: 0xa89cff,  // prism violet depth
      baseColor: 0xe8eef8,
      blurFactor: 0.62,
      speed: 0.9,
      zoom: 1.0,
    },
    clouds: {
      backgroundColor: 0xdce7f5,
      skyColor: 0x6eaef0,
      cloudColor: 0xffffff,
      cloudShadowColor: 0x6d87a8,
      sunColor: 0xffd2a6,
      sunGlareColor: 0xffc694,
      sunlightColor: 0xffe8d2,
      speed: 0.78,
    },
    waves: {
      color: 0x79b4eb,
      shininess: 38,
      waveHeight: 16,
      waveSpeed: 0.72,
      zoom: 0.88,
    },
    veilColor: 'rgba(232, 236, 244, 0.14)',
    canvasOpacity: 0.92,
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
      highlightColor: 0x0a84ff, // Apple dark mode System Blue glow
      midtoneColor: 0x4f46e5,   // Sequoia indigo aurora
      lowlightColor: 0x1e3a5f,  // deep sapphire twilight
      baseColor: 0x0a0d16,
      blurFactor: 0.62,
      speed: 0.82,
      zoom: 1.0,
    },
    clouds: {
      backgroundColor: 0x0a0d16,
      skyColor: 0x1e3a8a,
      cloudColor: 0x3b82f6,
      cloudShadowColor: 0x0a0d16,
      sunColor: 0x60a5fa,
      sunGlareColor: 0x3b82f6,
      sunlightColor: 0x93c5fd,
      speed: 0.7,
    },
    waves: {
      color: 0x172554,
      shininess: 46,
      waveHeight: 16,
      waveSpeed: 0.65,
      zoom: 0.9,
    },
    veilColor: 'rgba(10, 13, 22, 0.22)',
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
