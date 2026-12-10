import type { CollectionConfig, Field, TextField } from 'payload'

import { isAuthenticated } from '@/access'
import { handleField } from '@/fields/handle'
import {
  CORNER_STYLES,
  DEFAULT_THEME,
  THEME_COLOR_FIELDS,
  isHexColor,
  type ThemeColorKey,
} from '@/lib/theme'
import { expireCmsCacheAfterChange, expireCmsCacheAfterDelete } from '@/hooks/revalidate-cms'

function colorField(key: ThemeColorKey): TextField {
  return {
    name: key,
    type: 'text',
    label: THEME_COLOR_FIELDS[key].label,
    required: true,
    defaultValue: DEFAULT_THEME.colors[key],
    validate: (value: string | null | undefined) =>
      isHexColor(value) || 'Enter a hex colour such as #0f5c45.',
    admin: {
      description: THEME_COLOR_FIELDS[key].help,
      components: { Field: '/components/admin/ColorField#ColorField' },
      width: '50%',
    },
  }
}

const colorRow = (...keys: ThemeColorKey[]): Field => ({
  type: 'row',
  fields: keys.map(colorField),
})

/**
 * Storefront colour themes. Editors can add as many as they like; the one picked under
 * Site settings -> Active theme is applied to the whole site. See `src/lib/theme.ts` for how the
 * values become CSS variables.
 */
export const Themes: CollectionConfig = {
  slug: 'themes',
  hooks: { afterChange: [expireCmsCacheAfterChange], afterDelete: [expireCmsCacheAfterDelete] },
  labels: { singular: 'Theme', plural: 'Themes' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'cornerStyle', 'updatedAt'],
    description:
      'Colour themes for the storefront. Choose which one is live under Site settings > Active theme.',
  },
  defaultSort: 'name',
  access: {
    read: () => true,
    create: isAuthenticated,
    update: isAuthenticated,
    delete: isAuthenticated,
  },
  fields: [
    {
      name: 'preview',
      type: 'ui',
      admin: { components: { Field: '/components/admin/ThemePreview#ThemePreview' } },
    },
    { name: 'name', type: 'text', required: true, admin: { description: 'e.g. Emerald Green.' } },
    handleField({ name: 'slug', from: 'name' }),
    {
      name: 'cornerStyle',
      type: 'select',
      required: true,
      defaultValue: 'soft',
      options: CORNER_STYLES.map((value) => ({
        value,
        label: {
          sharp: 'Sharp (square corners)',
          soft: 'Soft (gently rounded)',
          round: 'Round (pill buttons)',
        }[value],
      })),
      admin: { description: 'Shape of buttons, cards and images across the site.' },
    },
    {
      name: 'colors',
      type: 'group',
      label: 'Colours',
      fields: [
        colorRow('primary', 'primaryContrast'),
        colorRow('accent', 'sale'),
        colorRow('background', 'surface'),
        colorRow('text', 'textMuted'),
        colorRow('border'),
        colorRow('inverse', 'inverseText'),
      ],
    },
  ],
}
