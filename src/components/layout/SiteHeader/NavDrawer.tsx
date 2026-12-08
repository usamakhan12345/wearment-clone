'use client'

import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react'

import { ArrowRightIcon, CloseIcon, MenuIcon } from '../shared/icons'
import { SmartLink } from '../shared/SmartLink'
import { Wordmark } from '../shared/Wordmark'
import styles from './NavDrawer.module.scss'

export type NavItem = {
  id: string
  label: string
  /** Raw CMS link value. */
  href: string
}

type NavDrawerProps = {
  primary: NavItem[]
  secondary: NavItem[]
  siteName: string
}

function NavList({
  items,
  className,
  linkClassName,
}: {
  items: NavItem[]
  className: string
  linkClassName: string
}) {
  if (items.length === 0) return null

  return (
    <ul className={className}>
      {items.map((item, index) => (
        // `--i` staggers the entrance of each link while the drawer slides in.
        <li key={item.id} style={{ '--i': index } as CSSProperties}>
          <SmartLink href={item.href} className={linkClassName}>
            <span>{item.label}</span>
            <ArrowRightIcon className={styles.linkArrow} />
          </SmartLink>
        </li>
      ))}
    </ul>
  )
}

/**
 * Hamburger button plus a slide-in left drawer. The drawer is a native modal `<dialog>`, which
 * provides focus trapping, Escape to close, a backdrop, and returns focus to the button on close.
 */
export function NavDrawer({ primary, secondary, siteName }: NavDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState(false)

  // The page behind a modal dialog can still scroll; lock it while the drawer is open.
  useEffect(() => {
    if (!open) return

    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = previous
    }
  }, [open])

  if (primary.length === 0 && secondary.length === 0) return null

  const openDrawer = () => {
    dialogRef.current?.showModal()
    setOpen(true)
  }

  const closeDrawer = () => dialogRef.current?.close()

  // The dialog has no padding, so a click whose target is the dialog itself landed on the backdrop.
  const handleDialogClick = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target === event.currentTarget) closeDrawer()
  }

  // Following a link keeps the layout mounted, so close the drawer ourselves.
  const handleNavClick = (event: MouseEvent<HTMLElement>) => {
    if (event.target instanceof Element && event.target.closest('a')) closeDrawer()
  }

  return (
    <>
      <button
        type="button"
        className={styles.trigger}
        onClick={openDrawer}
        aria-label="Open menu"
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <MenuIcon className={styles.triggerIcon} />
      </button>

      <dialog
        ref={dialogRef}
        className={styles.drawer}
        aria-label="Menu"
        onClose={() => setOpen(false)}
        onClick={handleDialogClick}
      >
        <div className={styles.panel}>
          <div className={styles.panelHeader}>
            <Wordmark name={siteName} className={styles.brand} />
            <button
              type="button"
              className={styles.close}
              onClick={closeDrawer}
              aria-label="Close menu"
            >
              <CloseIcon className={styles.closeIcon} />
            </button>
          </div>

          <nav aria-label="Menu" className={styles.nav} onClick={handleNavClick}>
            <NavList items={primary} className={styles.list} linkClassName={styles.link} />
            <NavList
              items={secondary}
              className={styles.secondaryList}
              linkClassName={styles.secondaryLink}
            />
          </nav>
        </div>
      </dialog>
    </>
  )
}
