import type { FontStyle, SurfaceStyle, ThemeId } from '@/types'

export interface ThemeDefinition {
  id: ThemeId
  name: string
  tagline: string
  mode: 'light' | 'dark'
  inspiration: string
  preview: {
    canvas: string
    surface: string
    border: string
    ink: string
    accent: string
    accentSoft: string
  }
  defaultSky: 'sunrise' | 'midday' | 'dusk'
  metaThemeColor: string
}

export const THEMES: readonly ThemeDefinition[] = [
  {
    id: 'pearl',
    name: 'Pearl',
    tagline: 'Airy stone frost & obsidian pills',
    mode: 'light',
    inspiration: 'Signature Sthir Frost',
    preview: {
      canvas: '#e8ecf4',
      surface: '#ffffff',
      border: '#c7d1e0',
      ink: '#0e1117',
      accent: '#007aff',
      accentSoft: '#e5f2ff',
    },
    defaultSky: 'midday',
    metaThemeColor: '#e8ecf4',
  },
  {
    id: 'meadow',
    name: 'Meadow',
    tagline: 'Warm parchment & botanical sage',
    mode: 'light',
    inspiration: 'Japandi Sage',
    preview: {
      canvas: '#f4eee2',
      surface: '#fdfbf7',
      border: '#e4d8c3',
      ink: '#423429',
      accent: '#637d50',
      accentSoft: '#e6efe0',
    },
    defaultSky: 'sunrise',
    metaThemeColor: '#f4eee2',
  },
  {
    id: 'monsoon',
    name: 'Monsoon',
    tagline: 'Cool rain mist & eucalyptus teal',
    mode: 'light',
    inspiration: 'Bear Nord · Rainy skies',
    preview: {
      canvas: '#e3edf0',
      surface: '#f8fbfb',
      border: '#c3d6da',
      ink: '#1b2f36',
      accent: '#2c666a',
      accentSoft: '#d9ebee',
    },
    defaultSky: 'midday',
    metaThemeColor: '#e3edf0',
  },
  {
    id: 'sandalwood',
    name: 'Sandalwood',
    tagline: 'Toasted oatmeal & chai terracotta',
    mode: 'light',
    inspiration: 'Day One Sepia',
    preview: {
      canvas: '#efe2d2',
      surface: '#fcf6ee',
      border: '#dac3aa',
      ink: '#3d281c',
      accent: '#a2502e',
      accentSoft: '#f5ded0',
    },
    defaultSky: 'sunrise',
    metaThemeColor: '#efe2d2',
  },
  {
    id: 'lotus',
    name: 'Lotus',
    tagline: 'Soft petal linen & dusty rose',
    mode: 'light',
    inspiration: 'Finch · Gentle care',
    preview: {
      canvas: '#f3e6ec',
      surface: '#fefafc',
      border: '#e2c9d4',
      ink: '#3e2832',
      accent: '#9c4c6d',
      accentSoft: '#f5dfea',
    },
    defaultSky: 'sunrise',
    metaThemeColor: '#f3e6ec',
  },
  {
    id: 'twilight',
    name: 'Twilight',
    tagline: 'Midnight blue glass & System Blue',
    mode: 'dark',
    inspiration: 'macOS Sequoia Midnight',
    preview: {
      canvas: '#0a0d16',
      surface: '#1c202e',
      border: '#32384c',
      ink: '#f7f9fc',
      accent: '#0a84ff',
      accentSoft: '#162840',
    },
    defaultSky: 'dusk',
    metaThemeColor: '#0a0d16',
  },
  {
    id: 'forest',
    name: 'Matcha Night',
    tagline: 'Deep pine charcoal & lantern sage',
    mode: 'dark',
    inspiration: 'Bear Dieci · Cabin',
    preview: {
      canvas: '#101713',
      surface: '#1d2721',
      border: '#33443a',
      ink: '#ecf2ed',
      accent: '#92bf8b',
      accentSoft: '#26382c',
    },
    defaultSky: 'dusk',
    metaThemeColor: '#101713',
  },
] as const

export const THEME_IDS: readonly ThemeId[] = THEMES.map((t) => t.id)

export const FONT_STYLES: {
  id: FontStyle
  label: string
  sample: string
  display: string
  ui: string
  journal: string
  metric: string
}[] = [
  {
    id: 'studio',
    label: 'Studio Mix',
    sample: 'Fraunces · Jakarta · Newsreader · Outfit',
    display: 'Fraunces',
    ui: 'Plus Jakarta Sans',
    journal: 'Newsreader',
    metric: 'Outfit',
  },
  {
    id: 'atelier',
    label: 'Atelier Serif',
    sample: 'Cormorant · Jakarta · Newsreader · Outfit',
    display: 'Cormorant Garamond',
    ui: 'Plus Jakarta Sans',
    journal: 'Newsreader',
    metric: 'Outfit',
  },
  {
    id: 'clean',
    label: 'Modern Sans',
    sample: 'Outfit · Jakarta · Newsreader',
    display: 'Outfit',
    ui: 'Plus Jakarta Sans',
    journal: 'Newsreader',
    metric: 'Outfit',
  },
]

export const SURFACE_STYLES: { id: SurfaceStyle; label: string; description: string }[] = [
  { id: 'frost', label: 'Frost Glass', description: 'Crisp translucent blur over ambient pearl mesh' },
  { id: 'paper', label: 'Solid Paper', description: 'Opaque matte cards inspired by notebooks' },
]

export function getThemeDefinition(id: ThemeId): ThemeDefinition {
  return THEMES.find((t) => t.id === id) ?? THEMES[0]
}
