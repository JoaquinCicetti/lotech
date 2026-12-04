# Architecture

```
┌──────────────── app/ ────────────────┐        ┌─ controller/ ─┐
│ React UI ── window.serial ── Electron │──USB──│ Arduino Mega  │── motors, sensors
└──────────────────┬───────────────────┘        └───────────────┘
                   │ web build
                   └── BrowserSerial ── VirtualController
```

The **firmware** owns the machine. It runs the state machine, reads the sensors and enforces the safety checks. The **app** sends commands and shows what the firmware reports.

## The seam between them

The UI never touches a serial port. It uses two objects:

- `window.serial`: list, open, write, close, and subscribe to incoming lines
- `window.file`: save a report

On the desktop, Electron's preload script provides them and the main process does the work with the `serialport` library. In the browser, `main.web.tsx` provides versions backed by the simulator. Everything above that line is the same code.

## The app

| Path in `app/src/` | Contents |
| --- | --- |
| `main/` | Electron main process: serial port, save dialog, window |
| `preload/` | Exposes `window.serial` and `window.file` |
| `renderer/src/serial/` | Parses incoming lines and builds commands |
| `renderer/src/store/` | Zustand stores: connection, machine state, settings, pill records, camera |
| `renderer/src/components/` | Panels and controls |
| `renderer/src/components/3d/` | The 3D scene and its animation, with React Three Fiber |
| `renderer/src/simulator/` | The simulated controller, used only by the web build |

An incoming line goes through `useSerialConnection`, which parses it and updates a store. The components and the 3D scene follow the stores.

## The simulator

`VirtualController` is a TypeScript port of the firmware's visible behaviour. It takes command lines in and gives lines out, and has no clock of its own. `BrowserSerial` moves its time forward, which is how the speed control works and why the tests run whole batches in milliseconds.

The tests pass its output through the app's real parser. **If you change the firmware's messages or stages, change `VirtualController` too.** Nothing checks it against the C++ code automatically.
