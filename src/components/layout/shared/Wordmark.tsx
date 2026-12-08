import { cx } from '@/lib/cx'

import styles from './Wordmark.module.scss'

type WordmarkProps = {
  /** The site name from Site settings, e.g. "Zier Collections". */
  name: string
  className?: string
}

/**
 * Typographic logo used when no logo image is uploaded: the first word large and spaced out, any
 * remaining words as a small caption under a short accent rule. It inherits the surrounding text
 * colour, so it follows the active theme (and the dark footer) without extra assets.
 */
export function Wordmark({ name, className }: WordmarkProps) {
  const [first = name, ...rest] = name.trim().split(/\s+/)
  const caption = rest.join(' ')

  return (
    <span className={cx(styles.wordmark, className)}>
      <span className={styles.name}>{first}</span>
      {caption ? <span className={styles.caption}>{caption}</span> : null}
    </span>
  )
}
