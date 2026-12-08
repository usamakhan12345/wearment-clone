import type { ReactNode } from 'react'

import styles from './template.module.scss'

/**
 * Unlike the layout, a template re-mounts on every navigation, which replays the entrance
 * animation and makes moving between pages feel continuous.
 */
export default function FrontendTemplate({ children }: { children: ReactNode }) {
  return <div className={styles.page}>{children}</div>
}
