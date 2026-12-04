import { Send } from 'lucide-react'
import React, { useEffect, useRef, useState } from 'react'
import { SerialMessageParser } from '../serial'
import { Button } from './ui/button'
import { Checkbox } from './ui/checkbox'
import { Input } from './ui/input'
import { Label } from './ui/label'
import { ScrollArea } from './ui/scroll-area'

interface ConsoleProps {
  serialData: string[]
  onSendCommand?: (command: string) => void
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
        return 'text-destructive'
      case 'warning':
        return 'text-yellow-500'
      case 'success':
        return 'text-primary'
      case 'debug':
        return 'text-muted-foreground/60'
      default:
        return 'text-muted-foreground'
    }
  }

  return <div className={`py-0.5 font-mono text-xs ${getMessageColor(line)}`}>{line}</div>
}

export const Console: React.FC<ConsoleProps> = (props) => {
  const { serialData, onSendCommand } = props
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

  const handleSendCommand = () => {
    if (command.trim() && onSendCommand) {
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
      <ScrollArea className="flex-1 p-4" ref={scrollAreaRef}>
        {serialData.map((line, index) => (
          <ConsoleLine key={index} line={line} index={index} />
        ))}
      </ScrollArea>

      {onSendCommand && (
        <div className="border-border border-t p-3">
          <div className="flex gap-2">
            <Input
              ref={inputRef}
              value={command}
              onChange={(e) => setCommand(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ingrese comando (ej. STATUS, GET:DELAYS, SET_DELAYS:settle:1500)"
              className="flex-1 font-mono text-xs"
            />
            <Button onClick={handleSendCommand} size="sm" disabled={!command.trim()}>
              <Send className="h-3 w-3" />
            </Button>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <div className="text-muted-foreground text-xs">
              Use ↑↓ para historial • Enter para enviar
            </div>
            <div className="flex items-center gap-2">
              <Checkbox
                id="auto-scroll"
                checked={autoScroll}
                onCheckedChange={(checked) => setAutoScroll(checked === true)}
              />
              <Label htmlFor="auto-scroll" className="text-muted-foreground cursor-pointer text-xs">
                Auto-scroll
              </Label>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
