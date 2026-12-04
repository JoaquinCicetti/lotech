import { cn } from '@renderer/lib/utils'
import { CameraPreset, useCameraStore } from '@renderer/store/cameraStore'
import { Box, Camera, Maximize, MoveHorizontal, MoveVertical } from 'lucide-react'
import React, { useEffect } from 'react'

interface PresetConfig {
  id: CameraPreset
  label: string
  icon: React.ReactNode
  key: string
}

const PRESETS: PresetConfig[] = [
  {
    id: 'free',
    label: 'Libre',
    icon: <Camera className="h-4 w-4" />,
    key: '1',
  },
  {
    id: 'isometric',
    label: 'Isométrica',
    icon: <Box className="h-4 w-4" />,
    key: '2',
  },
  {
    id: 'side',
    label: 'Lateral',
    icon: <MoveHorizontal className="h-4 w-4" />,
    key: '3',
  },
  {
    id: 'front',
    label: 'Frontal',
    icon: <Maximize className="h-4 w-4" />,
    key: '4',
  },
  {
    id: 'top',
    label: 'Superior',
    icon: <MoveVertical className="h-4 w-4" />,
    key: '5',
  },
]

export const CameraSelector: React.FC = () => {
  const { currentPreset, setPreset } = useCameraStore()

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      // Ignore if typing in input, textarea, or select
      const target = e.target as HTMLElement
      if (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT'
      ) {
        return
      }

      // Ignore if a dialog/modal is open
      const hasOpenDialog = document.querySelector('[role="dialog"][data-state="open"]')
      if (hasOpenDialog) {
        return
      }

      const preset = PRESETS.find((p) => p.key === e.key)
      if (preset) {
        setPreset(preset.id)
      }
    }

    window.addEventListener('keydown', handleKeyPress)
    return () => window.removeEventListener('keydown', handleKeyPress)
  }, [setPreset])

  return (
    <div
      role="group"
      aria-label="Cámara"
      className="bg-card absolute bottom-3 left-3 z-20 flex rounded-md border p-1"
    >
      {PRESETS.map((preset) => (
        <button
          key={preset.id}
          onClick={() => setPreset(preset.id)}
          aria-pressed={currentPreset === preset.id}
          aria-label={`Vista ${preset.label.toLowerCase()}`}
          title={`Vista ${preset.label.toLowerCase()} (${preset.key})`}
          className={cn(
            'focus-visible:ring-foreground flex size-9 cursor-pointer items-center justify-center rounded focus-visible:ring-2 focus-visible:outline-none',
            currentPreset === preset.id ? 'bg-foreground text-background' : 'hover:bg-muted'
          )}
        >
          {preset.icon}
        </button>
      ))}
    </div>
  )
}
