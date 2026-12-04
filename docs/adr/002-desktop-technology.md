# ADR-002: Desktop technology

**Status:** accepted. Translated from Spanish, and corrected to describe what was built.

## Context

The app has to run on Windows and macOS, use a serial port, show live data and be comfortable for non-technical operators.

## Options

| Option | For | Against |
| --- | --- | --- |
| **Electron + React** | Mature, well documented, proven `serialport` library | Large download, more memory |
| Tauri + React | Small and fast | Newer, needs Rust, less serial documentation |
| Next.js + Capacitor | Familiar | Aimed at mobile, limited serial support |

## Decision

Electron and React with TypeScript, built with electron-vite. The UI uses Tailwind CSS and shadcn/ui components, Zustand for state, and React Three Fiber for the 3D view.

Settings and the batch in progress are kept in the browser's local storage, and finished batches are exported as CSV. The original record mentioned a SQLite database and a JSON protocol. Neither was built.

## Consequences

- Development was quick and serial communication has been reliable.
- The installer is around 100 MB, which is acceptable on a dedicated computer.
- The UI is an ordinary web page, so it could later be published as an online simulator.
