import { describe, expect, it } from 'vitest'
import { createEmptyState } from '@/data/sampleData'
import { FONT_STYLES, getThemeDefinition, SURFACE_STYLES, THEME_IDS, THEMES } from '@/lib/themes'
import { validateSanctuaryState } from '@/lib/validation'

const HEX_RE = /^#[0-9a-fA-F]{6}$/

describe('themes, typography & surface validation', () => {
  it('defines 7 curated light and dark themes with pearl default and valid hex previews', () => {
    expect(THEMES).toHaveLength(7)
    expect(THEMES[0]?.id).toBe('pearl')
    expect(THEMES.filter((t) => t.mode === 'light').length).toBe(5)
    expect(THEMES.filter((t) => t.mode === 'dark').length).toBe(2)

    for (const theme of THEMES) {
      expect(THEME_IDS).toContain(theme.id)
      expect(theme.preview.canvas).toMatch(HEX_RE)
      expect(theme.preview.surface).toMatch(HEX_RE)
      expect(theme.preview.border).toMatch(HEX_RE)
      expect(theme.preview.ink).toMatch(HEX_RE)
      expect(theme.preview.accent).toMatch(HEX_RE)
      expect(theme.preview.accentSoft).toMatch(HEX_RE)
      expect(theme.metaThemeColor).toMatch(HEX_RE)
    }
  })

  it('exposes multi-zone font pairings and frost/paper surfaces', () => {
    expect(FONT_STYLES.map((f) => f.id)).toEqual(['studio', 'atelier', 'clean'])
    expect(SURFACE_STYLES.map((s) => s.id)).toEqual(['frost', 'paper'])
    expect(getThemeDefinition('pearl').mode).toBe('light')
    expect(getThemeDefinition('twilight').mode).toBe('dark')
    expect(getThemeDefinition('monsoon').name).toBe('Monsoon')
  })

  it('validates theme, fontStyle, surfaceStyle, vantaEffect, smoothScroll, sidebarCollapsed, clearOnSignOut, and moodNote safely', () => {
    const empty = createEmptyState()
    const valid = validateSanctuaryState(
      {
        ...empty,
        settings: {
          ...empty.settings,
          theme: 'forest',
          fontStyle: 'atelier',
          surfaceStyle: 'paper',
          vantaEffect: 'waves',
          smoothScroll: false,
          sidebarCollapsed: true,
          clearOnSignOut: true,
          moodNote: 'Slow chai on the balcony after rain.',
        },
      },
      empty,
    )
    expect(valid?.settings.theme).toBe('forest')
    expect(valid?.settings.fontStyle).toBe('atelier')
    expect(valid?.settings.surfaceStyle).toBe('paper')
    expect(valid?.settings.vantaEffect).toBe('waves')
    expect(valid?.settings.smoothScroll).toBe(false)
    expect(valid?.settings.sidebarCollapsed).toBe(true)
    expect(valid?.settings.clearOnSignOut).toBe(true)
    expect(valid?.settings.moodNote).toBe('Slow chai on the balcony after rain.')

    // Backward-compatible mapping from legacy 'editorial' -> 'studio'
    const legacy = validateSanctuaryState(
      { ...empty, settings: { ...empty.settings, fontStyle: 'editorial' } },
      empty,
    )
    expect(legacy?.settings.fontStyle).toBe('studio')

    const invalid = validateSanctuaryState(
      {
        ...empty,
        settings: {
          ...empty.settings,
          theme: 'hacked"><script>',
          fontStyle: 'comic-sans',
          surfaceStyle: 'neon',
          vantaEffect: 'matrix-hack',
          smoothScroll: 'nope',
          sidebarCollapsed: 123,
          clearOnSignOut: 'yes',
          moodNote: 'a'.repeat(500),
        },
      },
      empty,
    )
    expect(invalid?.settings.theme).toBe('pearl')
    expect(invalid?.settings.fontStyle).toBe('studio')
    expect(invalid?.settings.surfaceStyle).toBe('frost')
    expect(invalid?.settings.vantaEffect).toBe('fog')
    expect(invalid?.settings.smoothScroll).toBe(true)
    expect(invalid?.settings.sidebarCollapsed).toBe(false)
    expect(invalid?.settings.clearOnSignOut).toBe(false)
    expect(invalid?.settings.moodNote.length).toBe(180)
  })
})
