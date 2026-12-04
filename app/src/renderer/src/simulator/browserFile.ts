import { toast } from 'sonner'

function download(content: string, filename: string): void {
  // The BOM makes Excel read the accented headers as UTF-8.
  const url = URL.createObjectURL(new Blob(['﻿', content], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** `window.file` for the browser: saves become downloads. */
export const browserFile: Window['file'] = {
  saveDialog: ({ content, defaultFilename = 'lotech.csv', automatic }) => {
    if (!automatic) {
      download(content, defaultFilename)
      return Promise.resolve({ success: true, path: defaultFilename })
    }

    // Nobody clicked anything, so offer the file instead of dropping it on the visitor.
    return new Promise((resolve) => {
      toast.success('Lote completo', {
        description: 'El reporte CSV está listo.',
        duration: 20000,
        action: {
          label: 'Descargar',
          onClick: () => {
            download(content, defaultFilename)
            resolve({ success: true, path: defaultFilename })
          },
        },
        onDismiss: () => resolve({ success: false, canceled: true }),
        onAutoClose: () => resolve({ success: false, canceled: true }),
      })
    })
  },
}
