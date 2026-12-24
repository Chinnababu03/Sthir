import { describe, expect, it } from 'vitest'
import { parseRouteHash, ROUTE_IDS, routeHref } from '@/lib/router'

describe('hash router', () => {
  it('parses all 10 clean canonical route IDs', () => {
    expect(ROUTE_IDS).toHaveLength(10)
    for (const id of ROUTE_IDS) {
      expect(parseRouteHash(routeHref(id))).toEqual({ route: id })
    }
  })

  it('redirects legacy/duplicate routes to their unified home', () => {
    expect(parseRouteHash('#/dashboard')).toEqual({ route: 'wellness' })
    expect(parseRouteHash('#/finance')).toEqual({ route: 'money' })
    expect(parseRouteHash('#/Journal?from=mood')).toEqual({ route: 'notebook', notebookTab: 'journal' })
    expect(parseRouteHash('#library')).toEqual({ route: 'notebook', notebookTab: 'books' })
    expect(parseRouteHash('#/goals')).toEqual({ route: 'notebook', notebookTab: 'goals' })
    expect(parseRouteHash('#/vision')).toEqual({ route: 'notebook', notebookTab: 'goals' })
    expect(parseRouteHash('#/rules')).toEqual({ route: 'growth', growthTab: 'rules' })
    expect(parseRouteHash('#/collections')).toEqual({ route: 'growth', growthTab: 'forest' })
    expect(parseRouteHash('#/history')).toEqual({ route: 'growth', growthTab: 'history' })
  })

  it('parses Notebook and Growth sub-tabs safely', () => {
    expect(parseRouteHash(routeHref('notebook', 'journal'))).toEqual({
      route: 'notebook',
      notebookTab: 'journal',
    })
    expect(parseRouteHash('#/notebook?tab=BOOKS')).toEqual({
      route: 'notebook',
      notebookTab: 'books',
    })
    expect(parseRouteHash('#/growth?tab=forest')).toEqual({
      route: 'growth',
      growthTab: 'forest',
    })
    expect(parseRouteHash('#/notebook?tab=invalid')).toEqual({
      route: 'notebook',
    })
  })

  it('falls back to today on empty, unknown, or malicious hashes', () => {
    expect(parseRouteHash('')).toEqual({ route: 'today' })
    expect(parseRouteHash('#/unknown-route')).toEqual({ route: 'today' })
    expect(parseRouteHash('#/../etc/passwd')).toEqual({ route: 'today' })
    expect(parseRouteHash('#/javascript:alert(1)')).toEqual({ route: 'today' })
  })
})
