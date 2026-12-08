'use client'

import Form from 'next/form'
import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useId, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react'

import { formatPrice } from '@/lib/format'

import { ArrowRightIcon, CloseIcon, SearchIcon } from '../shared/icons'
import { SmartLink } from '../shared/SmartLink'
import styles from './SearchOverlay.module.scss'
import headerStyles from './SiteHeader.module.scss'

type Suggestion = {
  id: string
  title: string
  handle: string
  price: number
  compareAtPrice: number | null
  available: boolean
  image: { url: string; alt: string } | null
}

type Results = { term: string; status: 'done' | 'error'; products: Suggestion[]; total: number }

type QuickLink = { id: string; label: string; href: string }

const MIN_TERM_LENGTH = 2
const DEBOUNCE_MS = 220

/**
 * Search button that opens a full-width overlay with live suggestions. It is a native modal
 * `<dialog>` (focus trap, Escape to close, backdrop). Submitting the form goes to the regular
 * search page, so the overlay is an enhancement, not a requirement.
 */
export function SearchOverlay({ quickLinks }: { quickLinks: QuickLink[] }) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const inputId = useId()
  const statusId = useId()

  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Results | null>(null)

  const term = query.trim()
  const searchable = term.length >= MIN_TERM_LENGTH
  // Results belong to the term that produced them; anything else is stale and treated as loading.
  const current = results && results.term === term ? results : null
  const loading = searchable && !current

  useEffect(() => {
    if (!open) return

    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = previous
    }
  }, [open])

  useEffect(() => {
    if (!open || !searchable) return

    const controller = new AbortController()

    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(`/search/suggest?q=${encodeURIComponent(term)}`, {
          signal: controller.signal,
        })
        if (!response.ok) throw new Error(`Suggest failed: ${response.status}`)

        const data = (await response.json()) as { products?: Suggestion[]; total?: number }
        const products = data.products ?? []

        setResults({ term, status: 'done', products, total: data.total ?? products.length })
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return
        setResults({ term, status: 'error', products: [], total: 0 })
      }
    }, DEBOUNCE_MS)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [open, searchable, term])

  const openOverlay = () => {
    dialogRef.current?.showModal()
    setOpen(true)
  }

  const closeOverlay = () => dialogRef.current?.close()

  const handleClose = () => {
    setOpen(false)
    setQuery('')
    setResults(null)
  }

  // The dialog has no padding, so a click on the dialog element itself hit the backdrop area.
  const handleDialogClick = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target === event.currentTarget) closeOverlay()
  }

  const links = () => Array.from(listRef.current?.querySelectorAll<HTMLAnchorElement>('a') ?? [])

  const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'ArrowDown') return

    const first = links()[0]
    if (!first) return

    event.preventDefault()
    first.focus()
  }

  const handleListKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return

    const all = links()
    const index = all.findIndex((link) => link === document.activeElement)
    if (index === -1) return

    event.preventDefault()

    if (event.key === 'ArrowDown') all[Math.min(index + 1, all.length - 1)]?.focus()
    else if (index === 0) inputRef.current?.focus()
    else all[index - 1]?.focus()
  }

  const showQuickLinks = !searchable && quickLinks.length > 0
  const products = current?.products ?? []

  const status = !searchable
    ? ''
    : loading
      ? 'Searching…'
      : current?.status === 'error'
        ? 'Search is unavailable right now.'
        : products.length === 0
          ? `No products found for “${term}”.`
          : `${current?.total ?? products.length} ${current?.total === 1 ? 'match' : 'matches'}`

  return (
    <>
      <button
        type="button"
        className={headerStyles.iconControl}
        onClick={openOverlay}
        aria-label="Search"
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <SearchIcon className={headerStyles.icon} />
      </button>

      <dialog
        ref={dialogRef}
        className={styles.overlay}
        aria-label="Search products"
        onClose={handleClose}
        onClick={handleDialogClick}
      >
        <div className={styles.panel}>
          <Form action="/search" className={styles.form} role="search" onSubmit={closeOverlay}>
            <label htmlFor={inputId} className={styles.label}>
              Search products
            </label>
            <SearchIcon className={styles.formIcon} />
            <input
              ref={inputRef}
              id={inputId}
              className={styles.input}
              type="search"
              name="q"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={handleInputKeyDown}
              maxLength={100}
              placeholder="Search for suits, linen, dupatta…"
              autoComplete="off"
              autoFocus
              aria-describedby={statusId}
            />
            {query ? (
              <button
                type="button"
                className={styles.clear}
                onClick={() => {
                  setQuery('')
                  inputRef.current?.focus()
                }}
                aria-label="Clear search"
              >
                <CloseIcon className={styles.clearIcon} />
              </button>
            ) : null}
            <button type="submit" className={styles.submit}>
              <span>Search</span>
              <ArrowRightIcon className={styles.submitIcon} />
            </button>
            <button
              type="button"
              className={styles.close}
              onClick={closeOverlay}
              aria-label="Close search"
            >
              <CloseIcon className={styles.closeIcon} />
            </button>
          </Form>

          <p id={statusId} className={styles.status} role="status" aria-live="polite">
            {status}
          </p>

          {showQuickLinks ? (
            <div className={styles.quick}>
              <p className={styles.quickTitle}>Popular right now</p>
              <ul className={styles.chips} onClick={closeOverlay}>
                {quickLinks.map((link) => (
                  <li key={link.id}>
                    <SmartLink href={link.href} className={styles.chip}>
                      {link.label}
                    </SmartLink>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {searchable ? (
            <div className={styles.results} aria-busy={loading}>
              {loading ? (
                <ul className={styles.list} aria-hidden="true">
                  {[0, 1, 2].map((item) => (
                    <li key={item} className={styles.skeleton} />
                  ))}
                </ul>
              ) : null}

              {products.length > 0 ? (
                <ul ref={listRef} className={styles.list} onKeyDown={handleListKeyDown}>
                  {products.map((product) => (
                    <li key={product.id}>
                      <Link
                        href={`/products/${product.handle}`}
                        className={styles.item}
                        onClick={closeOverlay}
                      >
                        <span className={styles.thumb}>
                          {product.image ? (
                            <Image
                              src={product.image.url}
                              alt=""
                              fill
                              sizes="72px"
                              className={styles.thumbImage}
                            />
                          ) : null}
                        </span>
                        <span className={styles.text}>
                          <span className={styles.title}>{product.title}</span>
                          <span className={styles.price}>
                            {formatPrice(product.price)}
                            {product.compareAtPrice ? (
                              <s className={styles.compare}>
                                {formatPrice(product.compareAtPrice)}
                              </s>
                            ) : null}
                            {!product.available ? (
                              <span className={styles.soldOut}>Sold out</span>
                            ) : null}
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : null}

              {products.length > 0 ? (
                <Link
                  href={`/search?q=${encodeURIComponent(term)}`}
                  className={styles.viewAll}
                  onClick={closeOverlay}
                >
                  View all results for “{term}”
                  <ArrowRightIcon className={styles.viewAllIcon} />
                </Link>
              ) : null}
            </div>
          ) : null}
        </div>
      </dialog>
    </>
  )
}
