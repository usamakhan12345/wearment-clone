import { cache } from 'react'

import { resolveTheme, type RawTheme, type ThemeData } from '@/lib/theme'

import { getSiteSettings } from './globals'

/**
 * The theme chosen in Site settings. `getSiteSettings` already populates the relationship
 * (`depth: 1`), so this costs no extra query; React `cache` dedupes it with the rest of the layout.
 * Falls back to the built-in default when no theme is chosen or the chosen one was deleted.
 */
export const getActiveTheme = cache(async (): Promise<ThemeData> => {
  const settings = await getSiteSettings()
  const theme = settings.activeTheme as RawTheme | string | null | undefined

  return resolveTheme(theme)
})
