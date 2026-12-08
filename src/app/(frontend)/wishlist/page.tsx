import type { Metadata } from 'next'

import { PageHeader } from '@/components/ui/PageHeader/PageHeader'
import { Container } from '@/components/ui/Container/Container'
import { WishlistView } from '@/components/wishlist/WishlistView'

import styles from './page.module.scss'

export const metadata: Metadata = {
  title: 'Wishlist',
  // The list is personal and lives in the browser; there is nothing to index.
  robots: { index: false, follow: false },
}

export default function WishlistPage() {
  return (
    <main>
      <PageHeader
        eyebrow="Saved for later"
        title="Your wishlist"
        description="The pieces you love, all in one place."
      />
      <Container className={styles.body}>
        <WishlistView />
      </Container>
    </main>
  )
}
