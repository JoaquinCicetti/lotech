import { cn } from '@renderer/lib/utils'
import React, { useEffect, useState } from 'react'

const DURATION_MS = 300 // the same as .fold in main.css

interface FoldProps {
  open: boolean
  /** From this width up it opens sideways. Below it, and by default, it opens downwards. */
  sidewaysFrom?: 'md' | 'lg'
  className?: string
  children: React.ReactNode
}

/** Opens and closes a piece of the layout, so that its neighbours slide instead of jumping. */
export const Fold: React.FC<FoldProps> = (props) => {
  const { open, sidewaysFrom, className, children } = props
  const [isMounted, setIsMounted] = useState(open)
  if (open && !isMounted) setIsMounted(true)

  useEffect(() => {
    if (open) return
    const timer = setTimeout(() => setIsMounted(false), DURATION_MS)
    return () => clearTimeout(timer)
  }, [open])

  if (!isMounted) return null
  return (
    // Inert as soon as it starts to close, so nothing can be pressed on its way out
    <div
      inert={!open}
      data-open={open}
      data-sideways={sidewaysFrom}
      className={cn('fold', className)}
    >
      <div>{children}</div>
    </div>
  )
}
