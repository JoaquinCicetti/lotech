import { ElectronAPI } from '@electron-toolkit/preload'

declare global {
  interface Window {
    electron: ElectronAPI
    api: unknown
    file: {
      saveDialog: (args: {
        content: string
        defaultFilename?: string
        /** The app is saving by itself, not because the user clicked a button. */
        automatic?: boolean
      }) => Promise<{
        success: boolean
        path?: string
        error?: string
        canceled?: boolean
      }>
    }
  }
}
