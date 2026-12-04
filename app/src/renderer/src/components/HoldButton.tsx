import React, { useEffect, useRef, useState } from 'react'
import { cn } from '../lib/utils'
import { Button } from './ui/button'

interface HoldButtonProps {
  onPress: () => void
  onRelease: () => void
  disabled?: boolean
  children: React.ReactNode
}

/** Hold to run: the part moves only while the button is held, and stops on any doubt. */
export const HoldButton: React.FC<HoldButtonProps> = (props) => {
  const { onPress, onRelease, disabled = false, children } = props
  const [isHeld, setIsHeld] = useState(false)
  const release = useRef<(() => void) | null>(null)

  const start = (): void => {
    if (disabled || release.current) return
    release.current = () => {
      release.current = null
      setIsHeld(false)
      onRelease()
    }
    setIsHeld(true)
    onPress()
  }
  const stop = (): void => release.current?.()

  useEffect(() => {
    // Losing the window means losing sight of the machine
    const stopIfHidden = (): void => {
      if (document.hidden) stop()
    }
    window.addEventListener('blur', stop)
    document.addEventListener('visibilitychange', stopIfHidden)
    return () => {
      window.removeEventListener('blur', stop)
      document.removeEventListener('visibilitychange', stopIfHidden)
      stop()
    }
  }, [])

  useEffect(() => {
    if (disabled) stop()
  }, [disabled])

  return (
    <Button
      variant="outline"
      size="lg"
      disabled={disabled}
      aria-pressed={isHeld}
      className={cn(
        'flex-1 touch-none select-none',
        isHeld && 'bg-foreground text-background hover:bg-foreground hover:text-background'
      )}
      onPointerDown={(event) => {
        if (event.button !== 0) return
        event.currentTarget.setPointerCapture(event.pointerId)
        start()
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onLostPointerCapture={stop}
      onContextMenu={(event) => event.preventDefault()}
      onKeyDown={(event) => {
        if (event.key !== ' ' && event.key !== 'Enter') return
        event.preventDefault()
        if (!event.repeat) start()
      }}
      onKeyUp={stop}
      onBlur={stop}
    >
      {children}
    </Button>
  )
}
