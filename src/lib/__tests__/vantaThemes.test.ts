import { describe, expect, it } from 'vitest'
import { THEME_IDS } from '@/lib/themes'
import { getVantaPalette, VANTA_EFFECTS } from '@/lib/vantaThemes'

function expectHexInt(value: number) {
  expect(Number.isInteger(value)).toBe(true)
  expect(value).toBeGreaterThanOrEqual(0x000000)
  expect(value).toBeLessThanOrEqual(0xffffff)
}

describe('vanta theme palettes', () => {
  it('exposes fog, clouds, waves, and off effect options', () => {
    expect(VANTA_EFFECTS.map((e) => e.id)).toEqual(['fog', 'clouds', 'waves', 'off'])
  })

  it('provides valid numeric colors and opacity for all 7 themes', () => {
    for (const id of THEME_IDS) {
      const p = getVantaPalette(id)
      expectHexInt(p.fog.highlightColor)
      expectHexInt(p.fog.midtoneColor)
      expectHexInt(p.fog.lowlightColor)
      expectHexInt(p.fog.baseColor)
      expectHexInt(p.clouds.backgroundColor)
      expectHexInt(p.clouds.skyColor)
      expectHexInt(p.clouds.cloudColor)
      expectHexInt(p.clouds.cloudShadowColor)
      expectHexInt(p.clouds.sunColor)
      expectHexInt(p.waves.color)
      expect(typeof p.veilColor).toBe('string')
      expect(p.veilColor.length).toBeGreaterThan(0)
      expect(p.canvasOpacity).toBeGreaterThan(0)
      expect(p.canvasOpacity).toBeLessThanOrEqual(1)
    }
  })
})
