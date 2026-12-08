'use client'

import { useAllFormFields } from '@payloadcms/ui'
import type { UIFieldClientComponent } from 'payload'
import type { CSSProperties } from 'react'

import { THEME_COLOR_KEYS, resolveTheme, themeToCssVars, type ThemeColorKey } from '@/lib/theme'

/**
 * Live miniature of the storefront inside the theme editor. It reads the unsaved form values, so
 * editors see a colour change immediately and the same CSS variables the real site uses.
 */
export const ThemePreview: UIFieldClientComponent = () => {
  const [fields] = useAllFormFields()

  const colors = Object.fromEntries(
    THEME_COLOR_KEYS.map((key) => [key, fields[`colors.${key}`]?.value as string | undefined]),
  ) as Partial<Record<ThemeColorKey, string>>

  const theme = resolveTheme({
    name: String(fields.name?.value ?? 'Preview'),
    cornerStyle: fields.cornerStyle?.value as string | undefined,
    colors,
  })

  const vars = themeToCssVars(theme) as CSSProperties

  const button: CSSProperties = {
    padding: '0.45rem 1rem',
    border: 0,
    borderRadius: 'var(--radius-btn)',
    background: 'var(--color-primary)',
    color: 'var(--color-primary-contrast)',
    font: '600 12px/1 system-ui, sans-serif',
  }

  return (
    <div style={{ marginBottom: 'calc(var(--base) * 1.5)' }}>
      <p style={{ marginBottom: 8, fontWeight: 600 }}>Live preview</p>

      <div
        style={{
          ...vars,
          overflow: 'hidden',
          border: '1px solid var(--theme-elevation-150)',
          borderRadius: 'var(--radius)',
          background: 'var(--color-bg)',
          color: 'var(--color-text)',
          font: '14px/1.5 system-ui, sans-serif',
        }}
      >
        <div
          style={{
            padding: '0.4rem',
            background: 'var(--color-inverse)',
            color: 'var(--color-inverse-text)',
            fontSize: 11,
            textAlign: 'center',
            letterSpacing: '0.08em',
          }}
        >
          FREE DELIVERY ON ORDERS OVER RS. 5,000
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0.75rem 1rem',
            borderBottom: '1px solid var(--color-border)',
          }}
        >
          <strong style={{ letterSpacing: '0.2em' }}>{theme.name.toUpperCase()}</strong>
          <span
            style={{ display: 'flex', gap: 14, fontSize: 12, color: 'var(--color-text-muted)' }}
          >
            <span>New in</span>
            <span>Collections</span>
            <span style={{ color: 'var(--color-primary)', fontWeight: 600 }}>Sale</span>
          </span>
        </div>

        <div
          style={{
            display: 'grid',
            gap: 10,
            padding: '1.5rem 1rem',
            background: 'var(--color-surface)',
            textAlign: 'center',
          }}
        >
          <span
            style={{
              color: 'var(--color-accent)',
              fontSize: 11,
              letterSpacing: '0.3em',
              textTransform: 'uppercase',
            }}
          >
            New season
          </span>
          <strong style={{ fontSize: 22, fontFamily: 'Georgia, serif', fontWeight: 400 }}>
            Dressed for every occasion
          </strong>
          <span style={{ color: 'var(--color-text-muted)', fontSize: 12 }}>
            Muted text sits here, under the heading.
          </span>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 8 }}>
            <button type="button" style={button}>
              Shop now
            </button>
            <button
              type="button"
              style={{
                ...button,
                background: 'transparent',
                color: 'var(--color-primary)',
                boxShadow: 'inset 0 0 0 1.5px var(--color-primary)',
              }}
            >
              Lookbook
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 12, padding: '1rem' }}>
          {[0, 1].map((item) => (
            <div key={item} style={{ flex: 1 }}>
              <div
                style={{
                  position: 'relative',
                  height: 72,
                  borderRadius: 'var(--radius)',
                  background: 'var(--color-surface)',
                  border: '1px solid var(--color-border)',
                }}
              >
                {item === 0 ? (
                  <span
                    style={{
                      position: 'absolute',
                      top: 6,
                      left: 6,
                      padding: '2px 8px',
                      borderRadius: 'var(--radius-sm)',
                      background: 'var(--color-sale)',
                      color: '#fff',
                      fontSize: 10,
                      fontWeight: 600,
                    }}
                  >
                    -20%
                  </span>
                ) : null}
              </div>
              <div style={{ marginTop: 6, fontSize: 12 }}>Embroidered lawn suit</div>
              <div style={{ fontSize: 12 }}>
                <strong>Rs. 6,990</strong>{' '}
                <s style={{ color: 'var(--color-text-muted)' }}>Rs. 8,990</s>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
