import { electronApp, is, optimizer } from '@electron-toolkit/utils'
import { app, BrowserWindow, dialog, ipcMain, shell } from 'electron'
import { writeFile } from 'fs/promises'
import { join } from 'path'
import { SerialPort } from 'serialport'

let mainWindow: BrowserWindow | null = null
const ports: Record<string, SerialPort> = {}

/** Opening and closing a port take time, so each one waits for the previous to finish. */
const turns: Record<string, Promise<unknown>> = {}
function inTurn(path: string, task: () => Promise<void>): Promise<void> {
  const result = (turns[path] ?? Promise.resolve()).then(task)
  turns[path] = result.catch(() => undefined)
  return result
}

function send(channel: string, payload: unknown): void {
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send(channel, payload)
}

async function closePort(path: string): Promise<void> {
  const port = ports[path]
  if (!port) return
  delete ports[path]
  if (port.isOpen) await new Promise<void>((resolve) => port.close(() => resolve()))
}

async function openPort(path: string, baudRate: number): Promise<void> {
  // Two handles on one port would split the incoming bytes between them
  await closePort(path)

  const port = new SerialPort({
    path,
    baudRate,
    lock: false,
    autoOpen: false,
    // On Windows this leaves DTR off, so connecting does not restart the Arduino.
    // macOS and Linux raise DTR when they open a port, whatever is set here.
    hupcl: process.platform !== 'win32',
  })
  let buffer = ''

  port.on('error', (err) => {
    console.error('Serial port error:', err)
    send('serial:error', { path, error: err.message })
  })

  // Unplugging the cable closes the port without an 'error' event
  port.on('close', (err?: { disconnected?: boolean } | null) => {
    if (ports[path] === port) delete ports[path]
    if (err?.disconnected) send('serial:error', { path, error: 'Cable desconectado' })
  })

  port.on('data', (data: Buffer) => {
    const lines = (buffer + data.toString()).split('\n')
    buffer = lines.pop() ?? '' // Keep the incomplete line
    for (const line of lines) {
      const trimmedLine = line.trim()
      if (trimmedLine) send('serial:data', { path, line: trimmedLine })
    }
    if (buffer.length > 10000) {
      console.warn('Clearing oversized message buffer')
      buffer = ''
    }
  })

  ports[path] = port
  try {
    await new Promise<void>((resolve, reject) =>
      port.open((err) => (err ? reject(err) : resolve()))
    )
  } catch (error) {
    if (ports[path] === port) delete ports[path]
    throw error
  }
}

/** Registered once. The window can be closed and opened again on macOS. */
function registerHandlers(): void {
  ipcMain.handle('serial:list', async () => SerialPort.list())

  ipcMain.handle('serial:open', async (_e, { path, baudRate }) => {
    await inTurn(path, () => openPort(path, baudRate))
    return true
  })

  ipcMain.handle('serial:write', async (_e, { path, data }) => {
    const port = ports[path]
    if (!port) throw new Error('El puerto no está abierto')
    await new Promise<void>((resolve, reject) =>
      port.write(data + '\n', (err) => (err ? reject(err) : resolve()))
    )
    // Small delay to ensure Arduino has time to process
    await new Promise((resolve) => setTimeout(resolve, 50))
    return true
  })

  ipcMain.handle('serial:close', async (_e, path) => {
    await inTurn(path, () => closePort(path))
    return true
  })

  // File save dialog for cycle data export
  ipcMain.handle('file:saveDialog', async (_e, { content, defaultFilename }) => {
    try {
      const result = await dialog.showSaveDialog(mainWindow!, {
        title: 'Guardar reporte del lote',
        defaultPath: defaultFilename || `lotech_cycle_${Date.now()}.csv`,
        filters: [
          { name: 'Archivos CSV', extensions: ['csv'] },
          { name: 'Todos los archivos', extensions: ['*'] },
        ],
      })

      if (!result.canceled && result.filePath) {
        await writeFile(result.filePath, content, 'utf8')
        return { success: true, path: result.filePath }
      }

      return { success: false, canceled: true }
    } catch (error) {
      console.error('Error saving file:', error)
      return { success: false, error: error instanceof Error ? error.message : String(error) }
    }
  })
}

function createWindow(): void {
  // Create the browser window.
  const window = new BrowserWindow({
    width: 900,
    height: 670,
    show: false,
    fullscreen: true,
    autoHideMenuBar: true,
    ...(process.platform === 'linux' ? { icon: join(__dirname, '../../build/icon.svg') } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
    },
  })
  mainWindow = window

  window.on('closed', () => {
    if (mainWindow === window) mainWindow = null
    for (const path of Object.keys(ports)) void inTurn(path, () => closePort(path))
  })

  window.on('ready-to-show', () => {
    window.show()
  })

  window.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  // HMR for renderer base on electron-vite cli.
  // Load the remote URL for development or the local html file for production.
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    window.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    window.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(() => {
  // Set app user model id for windows
  electronApp.setAppUserModelId('com.electron')

  // Default open or close DevTools by F12 in development
  // and ignore CommandOrControl + R in production.
  // see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  registerHandlers()
  createWindow()

  app.on('activate', function () {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and require them here.
