import { Send } from 'lucide-react'
import React, { useEffect, useRef, useState } from 'react'
import { useMachine } from '../hooks/useMachine'
import { SerialMessageParser } from '../serial'
import { useConnectionStore } from '../store/connectionStore'
import { Button } from './ui/button'
import { Checkbox } from './ui/checkbox'
import { Input } from './ui/input'
import { Label } from './ui/label'
import { ScrollArea } from './ui/scroll-area'

// Anything that moves or configures the machine goes through the same limits as the
// rest of the interface. Asking and stopping are always fine.
const ALWAYS_ALLOWED = /^(STATUS$|GET:|PAUSE$|STOP$|EMERGENCY_STOP$)/

interface ConsoleProps {
  onSendCommand: (command: string) => void
}

interface ConsoleLineProps {
  line: string
  index: number
}

const ConsoleLine: React.FC<ConsoleLineProps> = (props) => {
  const { line } = props

  const getMessageColor = (line: string): string => {
    // Lines are stored as "[time] message"
    const type = SerialMessageParser.getMessageType(line.replace(/^\[[^\]]*\] /, ''))
    switch (type) {
      case 'error':
        return 'text-foreground bg-destructive/30 font-semibold'
      case 'warning':
        return 'text-foreground font-semibold'
      case 'success':
        return 'text-foreground'
      case 'debug':
        return 'text-muted-foreground'
      default:
        return 'text-muted-foreground'
    }
  }

  return <div className={`py-0.5 font-mono text-xs ${getMessageColor(line)}`}>{line}</div>
}

export const Console: React.FC<ConsoleProps> = (props) => {
  const { onSendCommand } = props
  const serialData = useConnectionStore((s) => s.serialData)
  const { can } = useMachine()
  const [command, setCommand] = useState('')
  const [commandHistory, setCommandHistory] = useState<string[]>([])
  const [historyIndex, setHistoryIndex] = useState(-1)
  const [autoScroll, setAutoScroll] = useState(true)
  const scrollAreaRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Auto-scroll to bottom when new data arrives (only if enabled)
  useEffect(() => {
    if (autoScroll && scrollAreaRef.current) {
      const scrollContainer = scrollAreaRef.current.querySelector(
        '[data-radix-scroll-area-viewport]'
      )
      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight
      }
    }
  }, [serialData, autoScroll])

  const isAllowed = can.settings && can.changeMode ? true : ALWAYS_ALLOWED.test(command.trim())

  const handleSendCommand = () => {
    if (command.trim() && isAllowed) {
      // Add to serial data display
      onSendCommand(command.trim())

      // Add to history
      setCommandHistory((prev) => [...prev, command.trim()])
      setHistoryIndex(-1)

      // Clear input
      setCommand('')
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSendCommand()
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      if (commandHistory.length > 0) {
        const newIndex = historyIndex < commandHistory.length - 1 ? historyIndex + 1 : historyIndex
        setHistoryIndex(newIndex)
        setCommand(commandHistory[commandHistory.length - 1 - newIndex])
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (historyIndex > 0) {
        const newIndex = historyIndex - 1
        setHistoryIndex(newIndex)
        setCommand(commandHistory[commandHistory.length - 1 - newIndex])
      } else if (historyIndex === 0) {
        setHistoryIndex(-1)
        setCommand('')
      }
    }
  }

  return (
    <div className="flex h-full flex-col">
      <ScrollArea className="min-h-0 flex-1 p-4" ref={scrollAreaRef}>
        {serialData.map((line, index) => (
          <ConsoleLine key={index} line={line} index={index} />
        ))}
      </ScrollArea>

      <div className="border-border border-t p-3">
        <div className="flex gap-2">
          <Input
            ref={inputRef}
            value={command}
            onChange={(e) => setCommand(e.target.value)}
            onKeyDown={handleKeyDown}
            aria-label="Comando"
            placeholder="STATUS"
            className="flex-1 font-mono text-xs"
          />
          <Button
            onClick={handleSendCommand}
            aria-label="Enviar"
            disabled={!command.trim() || !isAllowed}
          >
            <Send className="h-3 w-3" />
          </Button>
        </div>
        <div className="mt-2 flex items-center justify-between">
          <div className="text-muted-foreground text-xs">
            {command.trim() && !isAllowed
              ? 'Ahora solo se puede consultar o detener (STATUS, GET:…, STOP)'
              : '↑↓ historial, Enter enviar'}
          </div>
          <div className="flex items-center gap-2">
            <Checkbox
              id="auto-scroll"
              checked={autoScroll}
              onCheckedChange={(checked) => setAutoScroll(checked === true)}
            />
            <Label htmlFor="auto-scroll" className="text-muted-foreground cursor-pointer text-xs">
              Seguir
            </Label>
          </div>
        </div>
      </div>
    </div>
  )
}
