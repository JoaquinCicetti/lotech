# Architecture

```mermaid
flowchart TD
  ui["React UI and 3D view<br/>the same in both builds"]
  subgraph desktop["Desktop app"]
    preload["Preload<br/>window.serial, window.file"]
    main["Electron main process<br/>serialport"]
    preload <-->|IPC| main
  end
  subgraph web["Browser simulator"]
    browser["BrowserSerial"]
    virtual["VirtualController<br/>simulated firmware"]
    browser <--> virtual
  end
  subgraph machine["Machine"]
    mega["Arduino Mega<br/>controller/"]
    parts["Motors, solenoids,<br/>grinder, sensors"]
    mega <--> parts
  end
  ui <--> preload
  ui <--> browser
  main <-->|"USB, 115200 baud"| mega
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
| `renderer/src/machine/` | What the machine is doing, which controls are allowed, alarms, and actions with several steps |
| `renderer/src/store/` | [Zustand stores](../adr/004-app-state): connection, machine state, settings, pill records, alarms, interface |
| `renderer/src/components/` | Panels and controls |
| `renderer/src/components/3d/` | The 3D scene and its animation, with React Three Fiber |
| `renderer/src/simulator/` | The simulated controller, used only by the web build |

### From the machine to the screen and back

```mermaid
flowchart TD
  port["Serial port"] -->|"serial:data, one line"| hook["useSerialConnection"]
  hook --> reports["machineReports.ts<br/>mode, stage, stops, alarms"]
  hook --> parser["parser.ts<br/>sensors, parts, settings"]
  reports --> stores[("Stores")]
  parser --> stores
  stores --> status["status.ts<br/>status and permissions"]
  stores --> scene["3D scene"]
  status --> panels["Panels and buttons"]
  panels -->|click| commands["actions.ts<br/>serialCommands.ts"]
  commands -->|"serial:write"| port
```

A click does not change what the screen says about the machine. It sends a command, and the screen changes when the controller reports back. The exceptions are a stop and a start, which show as pending and raise an alarm if the controller does not confirm them within 1.5 and 3 seconds. Settings are different: the panel shows a new value at once, even if the controller did not get it.

If nothing arrives for 7 seconds, the app treats the connection as lost. The controller sends a heartbeat every 5.

### IPC channels

| Channel | Direction | Purpose |
| --- | --- | --- |
| `serial:list` | UI → main | Lists ports |
| `serial:open` | UI → main | Opens a port, closing it first if it was open. Fails if it cannot be opened. |
| `serial:write` | UI → main | Sends a command. Fails if it cannot be written. |
| `serial:close` | UI → main | Closes a port |
| `file:saveDialog` | UI → main | Asks where to save a report, and saves it |
| `serial:data` | main → UI | One line from the controller |
| `serial:error` | main → UI | A port error, or an unplugged cable |

## The simulator

`VirtualController` is a TypeScript port of the firmware's visible behaviour. It takes command lines in and gives lines out, and has no clock of its own. `BrowserSerial` moves its time forward, which is how the speed control works and why the tests run whole batches in milliseconds.

The tests pass its output through the app's real parser. **If you change the firmware's messages or stages, change `VirtualController` too.** Nothing checks it against the C++ code automatically.
