import type { GlobalConfig } from 'payload'

import { isAuthenticated } from '@/access'
import { expireCmsCacheAfterGlobalChange } from '@/hooks/revalidate-cms'

export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  hooks: { afterChange: [expireCmsCacheAfterGlobalChange] },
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
      name: 'seo',
      type: 'group',
      label: 'SEO (search engines)',
      admin: {
        description:
          'How the home page and the whole site appear in Google. Blank fields use built-in defaults.',
      },
      fields: [
        {
          name: 'homeTitle',
          type: 'text',
          label: 'Home page title in Google',
          maxLength: 70,
          admin: {
            description:
              'The full title, e.g. "ZIER Collections | Ladies Suits, Lawn & Linen Clothing". Aim for 50-60 characters and lead with the brand name.',
          },
        },
        {
          name: 'homeDescription',
          type: 'textarea',
          label: 'Home page description in Google',
          maxLength: 170,
          admin: { description: 'The grey text under the title. Aim for 120-160 characters.' },
        },
        {
          name: 'homeIntroHeading',
          type: 'text',
          label: 'Home page text: heading',
          admin: {
            description:
              'Shown as a short written section at the bottom of the home page. Real text about the brand helps search engines understand the site.',
          },
        },
        {
          name: 'homeIntro',
          type: 'textarea',
          label: 'Home page text: body',
          admin: { description: 'A few sentences. Separate paragraphs with a blank line.' },
        },
        {
          name: 'faq',
          type: 'array',
          label: 'Home page FAQ',
          labels: { singular: 'Question', plural: 'Questions' },
          admin: {
            description:
              'Questions shoppers ask, shown as an accordion on the home page. Only write answers that are true for the store (delivery, returns, payment). Leave empty to use the built-in questions.',
            initCollapsed: true,
          },
          fields: [
            { name: 'question', type: 'text', required: true, maxLength: 160 },
            { name: 'answer', type: 'textarea', required: true, maxLength: 800 },
          ],
        },
        {
          name: 'defaultOgImage',
          type: 'upload',
          relationTo: 'media',
          label: 'Default share image',
          admin: {
            description:
              'Shown when the site is shared on WhatsApp, Facebook or X. Ideal size 1200 x 630. Blank uses a generated brand card.',
          },
        },
        {
          name: 'alternateNames',
          type: 'text',
          hasMany: true,
          label: 'Other names shoppers search for',
          admin: {
            description:
              'e.g. "Zier", "Zier Clothing". Reported to Google as alternate names of the brand.',
          },
        },
        {
          name: 'googleVerification',
          type: 'text',
          label: 'Google Search Console verification code',
          admin: {
            description:
              'Only the code from the "HTML tag" verification method (the content="..." value).',
          },
        },
        {
          name: 'bingVerification',
          type: 'text',
          label: 'Bing Webmaster verification code',
        },
        {
          name: 'googleAnalyticsId',
          type: 'text',
          label: 'Google Analytics 4 measurement ID',
          admin: {
            description:
              'Looks like G-XXXXXXXXXX (Google Analytics > Admin > Data streams). Leave empty to switch Google Analytics off. Only the public live site sends data, never a local or preview address.',
          },
        },
      ],
    },
    {
      name: 'business',
      type: 'group',
      label: 'Business details (shown to Google)',
      admin: {
        description:
          "Optional contact and address details used in the site's structured data. Leave out anything you do not want public.",
      },
      fields: [
        { name: 'email', type: 'email', label: 'Public contact email' },
        { name: 'streetAddress', type: 'text' },
        { name: 'city', type: 'text' },
        { name: 'region', type: 'text', label: 'Province / state' },
        { name: 'postalCode', type: 'text' },
        {
          name: 'country',
          type: 'text',
          defaultValue: 'PK',
          admin: { description: 'Two-letter country code, e.g. PK.' },
        },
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
