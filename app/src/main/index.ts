import { electronApp, is, optimizer } from '@electron-toolkit/utils'
import { app, BrowserWindow, dialog, ipcMain, shell } from 'electron'
import { writeFile } from 'fs/promises'
import { join } from 'path'
import { SerialPort } from 'serialport'

function createWindow(): void {
  // Create the browser window.
  const mainWindow = new BrowserWindow({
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

  const ports: Record<string, SerialPort> = {}
  const messageBuffers: Record<string, string> = {}
  ipcMain.handle('serial:list', async () => SerialPort.list())

  ipcMain.handle('serial:open', (_e, { path, baudRate }) => {
    const port = new SerialPort({
      path,
      baudRate,
      lock: false,
      // Disable DTR to prevent Arduino reset on connection
      dtr: false,
      // Also set RTS to false
      rts: false,
    })
    messageBuffers[path] = ''

    console.log('Opening serial port:', path, 'at', baudRate, 'baud')

    port.on('error', (err) => {
      console.error('Serial port error:', err)
      if (mainWindow) {
        mainWindow.webContents.send('serial:error', { path, error: err.message })
      }
    })

    // Unplugging the cable closes the port without an 'error' event
    port.on('close', (err?: { disconnected?: boolean } | null) => {
      if (!err?.disconnected) return
      delete ports[path]
      mainWindow.webContents.send('serial:error', { path, error: 'Cable desconectado' })
    })

    port.on('open', () => {
      console.log('Serial port opened successfully')
    })

    // Handle raw data instead of using ReadlineParser
    port.on('data', (data: Buffer) => {
      if (!mainWindow) {
        console.error('win is null')
        return
      }

      // Append to buffer
      messageBuffers[path] += data.toString()

      // Process complete messages
      const lines = messageBuffers[path].split('\n')
      messageBuffers[path] = lines.pop() || '' // Keep incomplete line in buffer

      for (const line of lines) {
        const trimmedLine = line.trim()
        if (trimmedLine) {
          console.log('Serial data received:', trimmedLine)
          mainWindow.webContents.send('serial:data', { path, line: trimmedLine })
        }
      }

      // Prevent buffer overflow - clear if too large
      if (messageBuffers[path].length > 10000) {
        console.warn('Clearing oversized message buffer')
        messageBuffers[path] = ''
      }
    })

    ports[path] = port
    return true
  })

  ipcMain.handle('serial:write', async (_e, { path, data }) => {
    const p = ports[path]
    if (!p) throw new Error('El puerto no está abierto')

    console.log('writing', data)
    // Write the command with a small delay and flush to ensure Arduino receives it completely
    p.write(data + '\n', (err) => {
      if (err) {
        console.error('Serial write error:', err)
      }
    })
    // Small delay to ensure Arduino has time to process
    await new Promise((resolve) => setTimeout(resolve, 50))
    return true
  })

  ipcMain.handle('serial:close', (_e, path) => {
    const p = ports[path]
    if (p) {
      if (p.isOpen) p.close()
      delete ports[path]
      delete messageBuffers[path]
    }
    return true
  })

  // File save dialog for cycle data export
  ipcMain.handle('file:saveDialog', async (_e, { content, defaultFilename }) => {
    try {
      const result = await dialog.showSaveDialog(mainWindow, {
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

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  // HMR for renderer base on electron-vite cli.
  // Load the remote URL for development or the local html file for production.
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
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

  // IPC test
  ipcMain.on('ping', () => console.log('pong'))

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
