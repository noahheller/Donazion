'use client'
import React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Heart, Menu, X } from 'lucide-react'

const links = [
  { href: '/', label: 'Find centers' },
  { href: '/donor/box/', label: 'Make a donation' },
  { href: '/donationCenter/', label: 'Donation centers' },
  { href: '/organization/', label: 'Organization' },
]

function isActive(pathname: string, href: string) {
  const clean = (p: string) => p.replace(/\/+$/, '') || '/'
  return clean(pathname) === clean(href)
}

export default function TopBar() {
  const pathname = usePathname() ?? '/'
  const [open, setOpen] = React.useState(false)

  return (
    <header className="topbar">
      <Link className="brand" href="/" onClick={() => setOpen(false)}>
        <span>
          <Heart size={19} fill="currentColor" />
        </span>
        <strong>donazion</strong>
      </Link>
      <nav className={open ? 'open' : ''} aria-label="Main">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className={isActive(pathname, link.href) ? 'active' : ''}
            aria-current={isActive(pathname, link.href) ? 'page' : undefined}
            onClick={() => setOpen(false)}
          >
            {link.label}
          </Link>
        ))}
      </nav>
      <button
        type="button"
        className="menu-btn"
        aria-label={open ? 'Close menu' : 'Open menu'}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {open ? <X /> : <Menu />}
      </button>
    </header>
  )
}
