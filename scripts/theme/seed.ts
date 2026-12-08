/**
 * Creates the three built-in storefront themes (green, maroon, black) in the CMS and picks the
 * active one. Writes to the database configured in `.env`.
 *
 *   npm run theme:seed                     # create missing themes; keep the active one if set
 *   ACTIVE_THEME=green npm run theme:seed  # ... and make Emerald Green the live theme
 *   RESET=1 npm run theme:seed             # also overwrite colours of existing built-in themes
 *
 * Idempotent: themes are matched by slug, and edits made in the admin panel are never overwritten
 * unless RESET=1 is given. After seeding, everything is managed in the admin panel:
 * Themes (edit / add colour sets) and Site settings > Active theme (choose which one is live).
 */
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { THEME_PRESETS, type ThemePresetKey } from '../../src/lib/theme'

const RESET = process.env.RESET === '1'
const ACTIVE = process.env.ACTIVE_THEME as ThemePresetKey | undefined

async function main() {
  if (ACTIVE && !(ACTIVE in THEME_PRESETS)) {
    throw new Error(`ACTIVE_THEME must be one of: ${Object.keys(THEME_PRESETS).join(', ')}`)
  }

  const payload = await getPayload({ config })
  const ids = new Map<ThemePresetKey, string>()

  for (const preset of Object.values(THEME_PRESETS)) {
    const { docs } = await payload.find({
      collection: 'themes',
      where: { slug: { equals: preset.key } },
      limit: 1,
      depth: 0,
    })

    const data = {
      name: preset.name,
      slug: preset.key,
      cornerStyle: preset.cornerStyle,
      colors: { ...preset.colors },
    }

    const existing = docs[0]

    if (!existing) {
      const created = await payload.create({ collection: 'themes', data, depth: 0 })
      ids.set(preset.key, created.id)
      console.log(`created   ${preset.key.padEnd(7)} ${preset.name}`)
    } else if (RESET) {
      await payload.update({ collection: 'themes', id: existing.id, data, depth: 0 })
      ids.set(preset.key, existing.id)
      console.log(`reset     ${preset.key.padEnd(7)} ${preset.name}`)
    } else {
      ids.set(preset.key, existing.id)
      console.log(`kept      ${preset.key.padEnd(7)} ${existing.name} (already in the CMS)`)
    }
  }

  const settings = await payload.findGlobal({ slug: 'site-settings', depth: 0 })
  const current = settings.activeTheme

  if (ACTIVE || !current) {
    const key = ACTIVE ?? 'black'
    await payload.updateGlobal({
      slug: 'site-settings',
      data: { activeTheme: ids.get(key) },
      depth: 0,
    })
    console.log(`\nActive theme set to "${key}".`)
  } else {
    console.log('\nActive theme left unchanged (already chosen in Site settings).')
  }
}

try {
  await main()
  process.exit(0)
} catch (error) {
  console.error(error)
  process.exit(1)
}
