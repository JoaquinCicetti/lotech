import logo from '@renderer/assets/logo.svg'
import React, { useEffect, useState } from 'react'
import { cn } from '../lib/utils'
import { SerialPortInfo } from '../types'
import { Button } from './ui/button'
import { Card, CardContent, CardHeader } from './ui/card'
import { Checkbox } from './ui/checkbox'
import { Label } from './ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'

interface ConnectionOverlayProps {
  ports: SerialPortInfo[]
  selected: string
  onSelectPort: (port: string) => void
  onConnect: () => void
  error?: string | null
  isConnected: boolean
}

const COMMON_PORT_PATTERNS = [
  'usbserial',
  'usbmodem',
  'COM3',
  'COM4',
  'COM5',
  'ttyUSB',
  'ttyACM',
  'Arduino',
  'MEGA',
] as const

const AUTOCONNECT_PORT_KEY = 'lotech_autoconnect_port'
const AUTOCONNECT_ENABLED_KEY = 'lotech_autoconnect_enabled'

export const ConnectionOverlay: React.FC<ConnectionOverlayProps> = (props) => {
  const { ports, selected, onSelectPort, onConnect, error, isConnected } = props

  const [autoConnect, setAutoConnect] = useState(() => {
    return localStorage.getItem(AUTOCONNECT_ENABLED_KEY) === 'true'
  })

  const [hasAttemptedAutoConnect, setHasAttemptedAutoConnect] = useState(false)
  const [isAnimatingOut, setIsAnimatingOut] = useState(false)

  // Auto-select and auto-connect to saved port, or find common Arduino port
  useEffect(() => {
    if (!selected && ports.length > 0) {
      // First, try to find the saved autoconnect port
      const autoConnectPortPath = localStorage.getItem(AUTOCONNECT_PORT_KEY)
      const autoConnectEnabled = localStorage.getItem(AUTOCONNECT_ENABLED_KEY) === 'true'

      if (autoConnectEnabled && autoConnectPortPath) {
        const savedPort = ports.find((p) => p.path === autoConnectPortPath)
        if (savedPort) {
          onSelectPort(savedPort.path)
          // Auto-connect will happen in separate effect below
          return
        }
      }

      // If no saved port or autoconnect disabled, try to find an Arduino Mega or common USB serial port
      const arduinoPort = ports.find((p) => {
        const portStr = (p.friendlyName || p.path).toLowerCase()
        return COMMON_PORT_PATTERNS.some((pattern) => portStr.includes(pattern.toLowerCase()))
      })

      if (arduinoPort) {
        onSelectPort(arduinoPort.path)
      } else if (ports.length === 1) {
        // If only one port available, auto-select it
        onSelectPort(ports[0].path)
      }
    }
  }, [ports, selected, onSelectPort])

  // Auto-connect effect - triggers when port is selected and autoconnect is enabled
  useEffect(() => {
    const autoConnectEnabled = localStorage.getItem(AUTOCONNECT_ENABLED_KEY) === 'true'
    const autoConnectPortPath = localStorage.getItem(AUTOCONNECT_PORT_KEY)

    if (
      autoConnectEnabled &&
      autoConnectPortPath &&
      selected === autoConnectPortPath &&
      !hasAttemptedAutoConnect
    ) {
      setHasAttemptedAutoConnect(true)
      // Small delay to ensure port is ready
      setTimeout(() => {
        onConnect()
      }, 500)
    }
  }, [selected, hasAttemptedAutoConnect, onConnect])

  // Update localStorage when autoconnect checkbox changes
  useEffect(() => {
    if (autoConnect && selected) {
      localStorage.setItem(AUTOCONNECT_PORT_KEY, selected)
      localStorage.setItem(AUTOCONNECT_ENABLED_KEY, 'true')
    } else if (!autoConnect) {
      localStorage.removeItem(AUTOCONNECT_PORT_KEY)
      localStorage.removeItem(AUTOCONNECT_ENABLED_KEY)
    }
  }, [autoConnect, selected])

  // Trigger animation out when connected
  useEffect(() => {
    if (isConnected) {
      setIsAnimatingOut(true)
    }
  }, [isConnected])

  // Don't render if connected and animation is complete
  if (isConnected && isAnimatingOut) {
    // Keep the overlay for the animation duration
    setTimeout(() => {}, 1000)
  }

  return (
    <div
      className={cn(
        'absolute inset-0 z-40 flex items-center justify-center transition-all duration-700 ease-out',
        isAnimatingOut && 'pointer-events-none opacity-0'
      )}
      style={{
        background: isAnimatingOut
          ? 'radial-gradient(circle at center, rgba(0,0,0,0) 0%, rgba(0,0,0,0) 100%)'
          : 'radial-gradient(circle at center, rgba(0,0,0,0.4) 0%, rgba(0,0,0,0.7) 100%)',
        transition: 'background 700ms ease-out',
        willChange: 'opacity, background',
      }}
    >
      <Card
        className={cn(
          'mx-4 w-full max-w-lg border border-white/10 shadow-2xl transition-all duration-700 ease-out',
          isAnimatingOut && 'translate-y-12 scale-90 opacity-0'
        )}
        style={{
          background: 'rgba(255, 255, 255, 0.05)',
          backdropFilter: 'blur(12px) saturate(150%)',
          WebkitBackdropFilter: 'blur(12px) saturate(150%)',
          willChange: 'transform, opacity',
          transform: 'translateZ(0)',
        }}
      >
        <CardHeader className="pb-4 text-center">
          <div className="mb-4 flex justify-center">
            <img src={logo} alt="Lotec, control de calidad de pastillas" className="h-48 w-auto" />
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3">
            <Select value={selected} onValueChange={onSelectPort}>
              <SelectTrigger className="w-full" aria-label="Puerto">
                <SelectValue
                  placeholder={
                    ports.length > 0 ? 'Seleccionar puerto' : 'Conecte la máquina por USB…'
                  }
                />
              </SelectTrigger>
              <SelectContent>
                {ports.map((port) => (
                  <SelectItem key={port.path} value={port.path}>
                    {port.friendlyName ?? port.path}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="autoconnect-port"
                checked={autoConnect}
                onCheckedChange={(checked) => setAutoConnect(checked === true)}
              />
              <Label
                htmlFor="autoconnect-port"
                className="text-muted-foreground cursor-pointer text-sm font-normal"
              >
                Conectar automáticamente
              </Label>
            </div>
          </div>

          <Button onClick={onConnect} disabled={!selected} className="w-full" size="lg">
            Conectar
          </Button>

          {error && (
            <div
              role="alert"
              className="bg-destructive text-destructive-foreground rounded-md p-3 text-sm"
            >
              {error}
            </div>
          )}

          <p className="text-muted-foreground text-center text-sm">
            Máquina diseñada y construida por{' '}
            <a
              href="https://www.instagram.com/lotec.t4/"
              target="_blank"
              rel="noreferrer"
              className="text-foreground underline underline-offset-4"
            >
              Lotec
            </a>
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
