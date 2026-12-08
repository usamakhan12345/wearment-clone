import type { GlobalConfig } from 'payload'

import { isAuthenticated } from '@/access'

export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  label: 'Site settings',
  access: { read: () => true, update: isAuthenticated },
  fields: [
    { name: 'siteName', type: 'text', required: true },
    { name: 'tagline', type: 'text' },
    {
      name: 'logo',
      type: 'upload',
      relationTo: 'media',
      admin: {
        description:
          'Optional. Leave empty to show the site name as a themed wordmark (recommended).',
      },
    },
    {
      name: 'activeTheme',
      type: 'relationship',
      relationTo: 'themes',
      label: 'Active theme',
      admin: {
        description:
          'The colour theme applied to the whole storefront. Add or edit themes under Themes. Empty means the built-in black theme.',
      },
    },
    {
      name: 'whatsapp',
      type: 'group',
      fields: [
        {
          name: 'number',
          type: 'text',
          admin: {
            description:
              'International format without + or spaces, e.g. 923001234567. For a local number such as 0300 1234567, drop the leading 0 and start with 92.',
          },
        },
        { name: 'message', type: 'text', defaultValue: 'Hello! I need help with my order.' },
      ],
    },
    {
      name: 'social',
      type: 'group',
      fields: [
        { name: 'instagram', type: 'text' },
        { name: 'facebook', type: 'text' },
        {
          name: 'tiktok',
          type: 'text',
          admin: { description: 'Full profile link, e.g. https://www.tiktok.com/@yourbrand' },
        },
        { name: 'googleMaps', type: 'text' },
      ],
    },
  ],
}
