import { Playfair_Display, Poppins } from 'next/font/google'

/**
 * Self-hosted by next/font at build time. Each font publishes its family through a CSS variable
 * that the design tokens in `base/_root.scss` consume (`--font-sans`, `--font-heading`).
 */

/** Body copy and UI text. */
export const bodyFont = Poppins({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-sans-loaded',
})

/** Editorial serif for headings and display text. */
export const headingFont = Playfair_Display({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  style: ['normal', 'italic'],
  display: 'swap',
  variable: '--font-heading-loaded',
})

/** Class names for `<html>` that define both font variables. */
export const fontVariables = `${bodyFont.variable} ${headingFont.variable}`
