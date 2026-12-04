import { electronAPI } from '@electron-toolkit/preload'
import { contextBridge, ipcRenderer, IpcRendererEvent } from 'electron'

// Custom APIs for renderer
const serial = {
  list: () => ipcRenderer.invoke('serial:list'),
  open: (opts: { path: string; baudRate: number }) => ipcRenderer.invoke('serial:open', opts),
  write: (args: { path: string; data: string | Uint8Array }) =>
    ipcRenderer.invoke('serial:write', args),
  close: (path: string) => ipcRenderer.invoke('serial:close', path),
  onData: (cb: (payload: { path: string; line: string }) => void) => {
    const listener = (_e: IpcRendererEvent, payload: { path: string; line: string }) => cb(payload)
    ipcRenderer.on('serial:data', listener)
    return () => ipcRenderer.removeListener('serial:data', listener)
  },
  onError: (cb: (payload: { path: string; error: string }) => void) => {
    const listener = (_e: IpcRendererEvent, payload: { path: string; error: string }) => cb(payload)
    ipcRenderer.on('serial:error', listener)
    return () => ipcRenderer.removeListener('serial:error', listener)
  },
}

const file = {
  saveDialog: (args: { content: string; defaultFilename?: string }) =>
    ipcRenderer.invoke('file:saveDialog', args),
}

// Use `contextBridge` APIs to expose Electron APIs to
// renderer only if context isolation is enabled, otherwise
// just add to the DOM global.
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('serial', serial)
    contextBridge.exposeInMainWorld('file', file)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.electron = electronAPI

  // @ts-ignore (define in dts)
  window.serial = serial

  // @ts-ignore (define in dts)
  window.file = file
}
