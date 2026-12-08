import Image from 'next/image'

import type { ImageData } from '@/services/products'

import { isSvgUrl, sizeForHeight } from './imageSize'
import { Wordmark } from './Wordmark'

type LogoProps = {
  image: ImageData | null
  /** Shown as a typographic wordmark when no logo image is available. */
  name: string
  /** Rendered height in CSS pixels; sets the image request size so it is not over-fetched. */
  height: number
  className?: string
  /** Class for the wordmark fallback (it is sized by font, not by `height`). */
  wordmarkClassName?: string
  /** Preload the image (above-the-fold logos). */
  preload?: boolean
}

/** Site logo image with a themed wordmark fallback. The surrounding link is the caller's job. */
export function Logo({
  image,
  name,
  height,
  className,
  wordmarkClassName,
  preload = false,
}: LogoProps) {
  if (!image) return <Wordmark name={name} className={wordmarkClassName} />

  return (
    <Image
      src={image.url}
      alt={image.alt || name}
      {...sizeForHeight(image, height)}
      unoptimized={isSvgUrl(image.url)}
      preload={preload}
      className={className}
    />
  )
}
