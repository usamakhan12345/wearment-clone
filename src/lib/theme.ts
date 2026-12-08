/**
 * Storefront theming. A theme is a small set of colours plus a corner style that the CMS owns
 * (`themes` collection, chosen in Site settings). Everything else in the design system is derived
 * from these tokens in `styles/base/_root.scss`, so adding a theme never needs a code change.
 *
 * This module is pure (no Payload, no React) so it can be unit-tested and reused by the seed script.
 */

export const THEME_COLOR_KEYS = [
  'primary',
  'primaryContrast',
  'accent',
  'background',
  'surface',
  'text',
  'textMuted',
  'border',
  'inverse',
  'inverseText',
  'sale',
] as const

export type ThemeColorKey = (typeof THEME_COLOR_KEYS)[number]
export type ThemeColors = Record<ThemeColorKey, string>

export const CORNER_STYLES = ['sharp', 'soft', 'round'] as const
export type CornerStyle = (typeof CORNER_STYLES)[number]

export type ThemeData = {
  /** URL-safe identifier, exposed as `data-theme` on `<html>` for ad-hoc CSS hooks. */
  key: string
  name: string
  colors: ThemeColors
  cornerStyle: CornerStyle
}

/** Admin-facing labels and help text for each colour; shared by the CMS schema and the preview. */
export const THEME_COLOR_FIELDS: Record<ThemeColorKey, { label: string; help: string }> = {
  primary: { label: 'Primary', help: 'Brand colour: buttons, links, highlights and badges.' },
  primaryContrast: { label: 'Text on primary', help: 'Text and icons drawn on top of Primary.' },
  accent: {
    label: 'Accent',
    help: 'Small decorative touches, e.g. rules, stars and hover glints.',
  },
  background: { label: 'Page background', help: 'Main page background.' },
  surface: { label: 'Soft background', help: 'Alternate sections, cards and image placeholders.' },
  text: { label: 'Text', help: 'Headings and body copy.' },
  textMuted: { label: 'Muted text', help: 'Secondary copy, captions and old prices.' },
  border: { label: 'Borders', help: 'Hairlines and dividers.' },
  inverse: { label: 'Dark band', help: 'Announcement bar, footer and promo bands.' },
  inverseText: { label: 'Text on dark band', help: 'Text drawn on top of Dark band.' },
  sale: { label: 'Sale / alert', help: 'Discount badges and error messages.' },
}

const HEX_COLOR = /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i

/** Whether `value` is a `#rgb`, `#rrggbb` or `#rrggbbaa` colour. */
export function isHexColor(value: unknown): value is string {
  return typeof value === 'string' && HEX_COLOR.test(value.trim())
}

/**
 * Colours come from the CMS and end up in a style attribute, so only plain hex values are let
 * through; anything else would be a CSS-injection vector.
 */
export function sanitizeColor(value: unknown, fallback: string): string {
  return isHexColor(value) ? value.trim().toLowerCase() : fallback
}

export const THEME_PRESETS = {
  black: {
    key: 'black',
    name: 'Midnight Black',
    cornerStyle: 'sharp',
    colors: {
      primary: '#111111',
      primaryContrast: '#ffffff',
      accent: '#c8a24b',
      background: '#ffffff',
      surface: '#f5f4f1',
      text: '#111111',
      textMuted: '#5d5d5d',
      border: '#e4e2dd',
      inverse: '#0b0b0b',
      inverseText: '#f4f2ec',
      sale: '#c62828',
    },
  },
  green: {
    key: 'green',
    name: 'Emerald Green',
    cornerStyle: 'round',
    colors: {
      primary: '#0f5c45',
      primaryContrast: '#ffffff',
      accent: '#c9a45c',
      background: '#fbfaf6',
      surface: '#eff0e7',
      text: '#14201b',
      textMuted: '#58655e',
      border: '#dcdfd3',
      inverse: '#0a2f24',
      inverseText: '#f1efe6',
      sale: '#b3261e',
    },
  },
  maroon: {
    key: 'maroon',
    name: 'Royal Maroon',
    cornerStyle: 'soft',
    colors: {
      primary: '#7b1e3a',
      primaryContrast: '#ffffff',
      accent: '#d4a85f',
      background: '#fcf9f7',
      surface: '#f6ece8',
      text: '#2a1519',
      textMuted: '#6c585b',
      border: '#e9dcd7',
      inverse: '#3a0f1c',
      inverseText: '#f8ece6',
      sale: '#c2410c',
    },
  },
} as const satisfies Record<string, ThemeData>

export type ThemePresetKey = keyof typeof THEME_PRESETS

export const DEFAULT_THEME: ThemeData = THEME_PRESETS.black

/** Shape of a theme document as far as this module cares; a subset of the generated `Theme` type. */
export type RawTheme = {
  name?: string | null
  slug?: string | null
  cornerStyle?: string | null
  colors?: Partial<Record<ThemeColorKey, string | null>> | null
}

function toKey(raw: RawTheme): string {
  const source = (raw.slug || raw.name || DEFAULT_THEME.key).toLowerCase()
  const key = source.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')

  return key || DEFAULT_THEME.key
}

/**
 * Turns a CMS theme (possibly partial, unpopulated or missing) into complete, safe theme data.
 * Missing or invalid colours fall back to the default theme, so a half-filled theme never breaks
 * the page.
 */
export function resolveTheme(raw: RawTheme | string | null | undefined): ThemeData {
  if (!raw || typeof raw === 'string') return DEFAULT_THEME

  const colors = Object.fromEntries(
    THEME_COLOR_KEYS.map((key) => [
      key,
      sanitizeColor(raw.colors?.[key], DEFAULT_THEME.colors[key]),
    ]),
  ) as ThemeColors

  const cornerStyle = CORNER_STYLES.find((style) => style === raw.cornerStyle) ?? 'soft'

  return { key: toKey(raw), name: raw.name?.trim() || DEFAULT_THEME.name, colors, cornerStyle }
}

const CSS_VAR_NAMES: Record<ThemeColorKey, string> = {
  primary: '--color-primary',
  primaryContrast: '--color-primary-contrast',
  accent: '--color-accent',
  background: '--color-bg',
  surface: '--color-surface',
  text: '--color-text',
  textMuted: '--color-text-muted',
  border: '--color-border',
  inverse: '--color-inverse',
  inverseText: '--color-inverse-text',
  sale: '--color-sale',
}

type Radii = { sm: string; md: string; lg: string; btn: string }

const RADII: Record<CornerStyle, Radii> = {
  sharp: { sm: '0', md: '0', lg: '0', btn: '0' },
  soft: { sm: '0.375rem', md: '0.625rem', lg: '1rem', btn: '0.5rem' },
  round: { sm: '0.5rem', md: '1rem', lg: '1.5rem', btn: '999px' },
}

/** CSS custom properties for a theme, ready for a React `style` prop on `<html>`. */
export function themeToCssVars(theme: ThemeData): Record<string, string> {
  const vars: Record<string, string> = {}

  for (const key of THEME_COLOR_KEYS) vars[CSS_VAR_NAMES[key]] = theme.colors[key]

  const radii = RADII[theme.cornerStyle]
  vars['--radius-sm'] = radii.sm
  vars['--radius'] = radii.md
  vars['--radius-lg'] = radii.lg
  vars['--radius-btn'] = radii.btn

  return vars
}

/** Colour of the browser UI (address bar on mobile) for a theme. */
export function themeBrowserColor(theme: ThemeData): string {
  return theme.colors.inverse
}
