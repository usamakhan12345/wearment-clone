import Link from 'next/link'

import { Container } from '@/components/ui/Container/Container'
import type { FaqItem } from '@/lib/seo/defaults'

import styles from './FaqSection.module.scss'

type FaqSectionProps = {
  heading?: string
  items: readonly FaqItem[]
}

/**
 * Visible questions and answers in an accordion. It uses native `<details>`, so it works without
 * JavaScript, is keyboard and screen-reader accessible, and every answer is real text on the page.
 * No FAQ structured data is emitted on purpose: Google only shows FAQ rich results for a few
 * authoritative sites, so the markup would add nothing here.
 */
export function FaqSection({ heading = 'Frequently asked questions', items }: FaqSectionProps) {
  if (items.length === 0) return null

  return (
    <section className={styles.section} aria-labelledby="faq-heading">
      <Container>
        <div className={styles.inner}>
          <h2 id="faq-heading" className={styles.heading}>
            {heading}
          </h2>

          <div className={styles.list}>
            {items.map((item) => (
              <details key={item.question} className={styles.item}>
                <summary className={styles.question}>
                  <span>{item.question}</span>
                  <span className={styles.icon} aria-hidden="true" />
                </summary>
                <div className={styles.answer}>
                  <p>{item.answer}</p>
                  {item.href ? (
                    <Link href={item.href} className={styles.link}>
                      {item.hrefLabel ?? 'Learn more'}
                    </Link>
                  ) : null}
                </div>
              </details>
            ))}
          </div>
        </div>
      </Container>
    </section>
  )
}
