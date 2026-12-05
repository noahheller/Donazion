import React from 'react'
import { Box, CircleAlert, CircleCheck } from 'lucide-react'

export function Button({
  children,
  variant = 'primary',
  className = '',
  type = 'button',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
}) {
  return (
    <button type={type} className={`btn btn-${variant} ${className}`} {...props}>
      {children}
    </button>
  )
}

export function Field({
  label,
  hint,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input {...props} />
      {hint && <small>{hint}</small>}
    </label>
  )
}

export function Badge({
  children,
  tone = 'sage',
}: {
  children: React.ReactNode
  tone?: 'sage' | 'sand'
}) {
  return <span className={`badge badge-${tone}`}>{children}</span>
}

export function Empty({ title, copy, children }: { title: string; copy?: string; children?: React.ReactNode }) {
  return (
    <div className="empty">
      <Box size={28} />
      <strong>{title}</strong>
      {copy && <p>{copy}</p>}
      {children}
    </div>
  )
}

export function Alert({ kind, children }: { kind: 'error' | 'success'; children: React.ReactNode }) {
  if (!children) return null
  return (
    <p className={`alert alert-${kind}`} role={kind === 'error' ? 'alert' : 'status'}>
      {kind === 'error' ? <CircleAlert size={17} /> : <CircleCheck size={17} />}
      <span>{children}</span>
    </p>
  )
}

export function Tabs<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T
  onChange: (value: T) => void
  options: { value: T; label: string; icon?: React.ReactNode }[]
}) {
  return (
    <div className="view-toggle" role="tablist">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="tab"
          aria-selected={value === option.value}
          className={value === option.value ? 'active' : ''}
          onClick={() => onChange(option.value)}
        >
          {option.icon}
          {option.label}
        </button>
      ))}
    </div>
  )
}

/** Shows a status message from the original pages: "Error: …" in red, anything else in green. */
export function Message({ text }: { text?: string | null }) {
  if (!text) return null
  return <Alert kind={/^error/i.test(String(text)) ? 'error' : 'success'}>{text}</Alert>
}
