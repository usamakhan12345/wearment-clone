import { describe, expect, it } from 'vitest'

import {
  DEFAULT_THEME,
  THEME_COLOR_KEYS,
  THEME_PRESETS,
  isHexColor,
  resolveTheme,
  sanitizeColor,
  themeToCssVars,
} from './theme'

describe('isHexColor', () => {
  it.each(['#fff', '#FFFFFF', '#0f5c45', '#0f5c4580', ' #123456 '])('accepts %s', (value) => {
    expect(isHexColor(value)).toBe(true)
  })

  it.each([
    '',
    'red',
    '#12',
    '#12345',
    '#gggggg',
    'rgb(0,0,0)',
    '#fff; background: url(x)',
    'url(javascript:alert(1))',
    null,
    undefined,
    42,
  ])('rejects %s', (value) => {
    expect(isHexColor(value)).toBe(false)
  })
})

describe('sanitizeColor', () => {
  it('normalises valid colours', () => {
    expect(sanitizeColor(' #ABCDEF ', '#000000')).toBe('#abcdef')
  })

  it('falls back for anything that is not a hex colour', () => {
    expect(sanitizeColor('expression(alert(1))', '#123456')).toBe('#123456')
    expect(sanitizeColor(undefined, '#123456')).toBe('#123456')
  })
})

describe('resolveTheme', () => {
  it('returns the default theme when nothing usable is given', () => {
    expect(resolveTheme(null)).toBe(DEFAULT_THEME)
    expect(resolveTheme(undefined)).toBe(DEFAULT_THEME)
    // An unpopulated relationship arrives as a bare id.
    expect(resolveTheme('64f0c0ffee')).toBe(DEFAULT_THEME)
  })

  it('fills missing and invalid colours from the default theme', () => {
    const theme = resolveTheme({
      name: 'Teal',
      colors: { primary: '#008080', accent: 'not-a-colour', text: null },
    })

    expect(theme.colors.primary).toBe('#008080')
    expect(theme.colors.accent).toBe(DEFAULT_THEME.colors.accent)
    expect(theme.colors.text).toBe(DEFAULT_THEME.colors.text)
    expect(theme.name).toBe('Teal')
    expect(theme.key).toBe('teal')
  })

  it('derives a safe key from the slug or the name', () => {
    expect(resolveTheme({ name: 'Royal Maroon!' }).key).toBe('royal-maroon')
    expect(resolveTheme({ name: 'x', slug: 'Emerald_Green' }).key).toBe('emerald-green')
    expect(resolveTheme({ name: '***' }).key).toBe(DEFAULT_THEME.key)
  })

  it('defaults an unknown corner style to soft', () => {
    expect(resolveTheme({ name: 'a', cornerStyle: 'wavy' }).cornerStyle).toBe('soft')
    expect(resolveTheme({ name: 'a', cornerStyle: 'sharp' }).cornerStyle).toBe('sharp')
  })
})

describe('themeToCssVars', () => {
  it('emits a variable for every colour plus the radii', () => {
    const vars = themeToCssVars(DEFAULT_THEME)

    expect(vars['--color-primary']).toBe(DEFAULT_THEME.colors.primary)
    expect(vars['--color-bg']).toBe(DEFAULT_THEME.colors.background)
    expect(vars['--radius-btn']).toBe('0')
    expect(Object.keys(vars)).toHaveLength(THEME_COLOR_KEYS.length + 4)
  })

  it('maps corner styles to different radii', () => {
    const round = themeToCssVars(THEME_PRESETS.green)
    const sharp = themeToCssVars(THEME_PRESETS.black)

    expect(round['--radius-btn']).toBe('999px')
    expect(sharp['--radius-btn']).toBe('0')
  })
})

describe('THEME_PRESETS', () => {
  it('ships green, maroon and black with complete, valid colour sets', () => {
    expect(Object.keys(THEME_PRESETS).sort()).toEqual(['black', 'green', 'maroon'])

    for (const preset of Object.values(THEME_PRESETS)) {
      for (const key of THEME_COLOR_KEYS) expect(isHexColor(preset.colors[key])).toBe(true)
    }
  })
})
