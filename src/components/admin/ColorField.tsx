'use client'

import { FieldDescription, FieldError, FieldLabel, useField } from '@payloadcms/ui'
import type { TextFieldClientComponent } from 'payload'

import { isHexColor } from '@/lib/theme'

/** `<input type="color">` only understands `#rrggbb`; expand `#rgb` and drop any alpha channel. */
function toColorInputValue(value: string | null | undefined): string {
  if (!isHexColor(value)) return '#000000'

  const hex = value.trim().slice(1)
  if (hex.length === 3) return `#${[...hex].map((char) => char + char).join('')}`

  return `#${hex.slice(0, 6)}`.toLowerCase()
}

/**
 * Colour field for the theme editor: a native colour picker next to a hex text box. The stored
 * value is a plain hex string, so it validates and exports like any other text field.
 */
export const ColorField: TextFieldClientComponent = ({ field, path, readOnly }) => {
  const { value, setValue, showError } = useField<string>({ path })
  const inputId = `field-${path.replace(/\./g, '__')}`
  const description = field.admin?.description

  return (
    <div className="field-type text" style={{ marginBottom: 'var(--base)' }}>
      <FieldLabel htmlFor={inputId} label={field.label} path={path} required={field.required} />

      <div style={{ display: 'flex', alignItems: 'center', gap: 'calc(var(--base) / 2)' }}>
        <input
          type="color"
          aria-label={`${typeof field.label === 'string' ? field.label : path} picker`}
          value={toColorInputValue(value)}
          disabled={readOnly}
          onChange={(event) => setValue(event.target.value)}
          style={{
            width: '3rem',
            height: '2.5rem',
            padding: 2,
            border: '1px solid var(--theme-elevation-150)',
            borderRadius: 'var(--style-radius-s)',
            background: 'var(--theme-input-bg)',
            cursor: readOnly ? 'not-allowed' : 'pointer',
          }}
        />

        <input
          id={inputId}
          type="text"
          value={value ?? ''}
          disabled={readOnly}
          spellCheck={false}
          autoComplete="off"
          maxLength={9}
          placeholder="#000000"
          onChange={(event) => setValue(event.target.value)}
          style={{
            width: '9rem',
            height: '2.5rem',
            padding: '0 0.75rem',
            border: `1px solid ${showError ? 'var(--theme-error-500)' : 'var(--theme-elevation-150)'}`,
            borderRadius: 'var(--style-radius-s)',
            background: 'var(--theme-input-bg)',
            color: 'var(--theme-elevation-800)',
            fontFamily: 'var(--font-mono)',
          }}
        />
      </div>

      <FieldError path={path} showError={showError} />
      {description ? <FieldDescription description={description} path={path} /> : null}
    </div>
  )
}
