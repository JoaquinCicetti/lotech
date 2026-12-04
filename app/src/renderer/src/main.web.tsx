import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './assets/main.css'
import { browserFile } from './simulator/browserFile'
import { BrowserSerial } from './simulator/browserSerial'
import { SimulatorPanel } from './simulator/SimulatorPanel'

// In the desktop app the Electron preload script provides these two objects.
const serial = new BrowserSerial()
window.serial = serial
window.file = browserFile

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App sceneOverlay={<SimulatorPanel serial={serial} />} />
  </StrictMode>
)
