import styles from './CountBadge.module.scss'

/**
 * Small round counter pinned to the top-right of its (positioned) parent, e.g. an icon button.
 * Decorative: the parent's accessible name should already include the count. Renders nothing for 0.
 */
export function CountBadge({ count }: { count: number }) {
  if (count <= 0) return null

  // `key` replays the bump animation whenever the count changes.
  return (
    <span key={count} className={styles.badge} aria-hidden="true">
      {count > 99 ? '99+' : count}
    </span>
  )
}
