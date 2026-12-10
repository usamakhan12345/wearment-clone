import { BRAND_SOCIAL_DEFAULTS } from './defaults'

type SocialInput =
  { instagram?: string | null; facebook?: string | null; tiktok?: string | null } | null | undefined

export type SocialLinks = { instagram: string; facebook: string; tiktok: string }

const clean = (value: string | null | undefined) => value?.trim() ?? ''

/** Profile links from Site settings, with the official profiles filling any that are left blank. */
export function mergeSocialLinks(social: SocialInput): SocialLinks {
  return {
    instagram: clean(social?.instagram) || BRAND_SOCIAL_DEFAULTS.instagram,
    facebook: clean(social?.facebook) || BRAND_SOCIAL_DEFAULTS.facebook,
    tiktok: clean(social?.tiktok) || BRAND_SOCIAL_DEFAULTS.tiktok,
  }
}
