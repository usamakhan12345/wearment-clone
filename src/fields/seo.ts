import type { GroupField } from 'payload'

/**
 * Optional search-engine listing for a document. Everything has a sensible default built from the
 * title and description (see `src/lib/seo/meta.ts`), so editors only fill this to override it.
 */
export function seoField(): GroupField {
  return {
    name: 'seo',
    type: 'group',
    label: 'Search engine listing (SEO)',
    admin: {
      description:
        'Optional. Leave blank to use a title and description generated from the content above.',
    },
    fields: [
      {
        name: 'metaTitle',
        type: 'text',
        label: 'Page title in Google',
        maxLength: 70,
        admin: {
          description: 'The blue link in search results. Aim for 50-60 characters; the site name is added automatically.',
        },
      },
      {
        name: 'metaDescription',
        type: 'textarea',
        label: 'Description in Google',
        maxLength: 170,
        admin: {
          description: 'The grey text under the link. Aim for 120-160 characters and say what the shopper will find.',
        },
      },
      {
        name: 'noIndex',
        type: 'checkbox',
        label: 'Hide this page from search engines',
        defaultValue: false,
      },
    ],
  }
}
