import type { ReactNode } from 'react'

/* Drawings the icon set does not carry. They take the `icon` class, so size
   and stroke match <Icon>. */
export function Glyph({
  size = 'md',
  children,
}: {
  size?: 'md' | 'lg'
  children: ReactNode
}) {
  return (
    <svg
      aria-hidden="true"
      className="icon"
      data-size={size}
      fill="none"
      focusable="false"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      viewBox="0 0 24 24"
    >
      {children}
    </svg>
  )
}
