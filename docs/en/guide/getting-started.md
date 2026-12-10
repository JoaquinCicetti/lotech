<script setup>
import { withBase } from 'vitepress'
</script>

# Getting started

::: tip First time with the app
The [app tour](./app-tour) explains every button with numbered screenshots, and [Daily operation](./daily-operation) is the procedure for a normal day.
:::

## In the browser

Open the <a :href="withBase('/simulator/')" target="_self">simulator</a> and press **Probar un lote** (run a demo batch). There is nothing to install. See [Using the simulator](./simulator) for what else you can do there.

## With the machine

You need Windows 10 or later, a free USB port, and the machine's Arduino Mega 2560 with the [firmware](../reference/firmware) loaded.

1. Download the latest `Lotech-…-setup-x64.exe` from [Releases](https://github.com/JoaquinCicetti/lotech/releases) and run it.
2. Connect the Arduino by USB.
3. Open Lotech, choose the Arduino's port and press **Conectar**.

The app is in Spanish. On connecting it asks the controller for its mode and stage, and shows those.

::: warning Do not connect during a batch
Opening the port can restart the Arduino, which loses the batch. On macOS and Linux it normally does. On Windows the app tries to avoid it.
:::

### Run a batch

1. Load pills in the dosing wheel and put an empty jar on the elevator.
2. Switch to **Auto** and press **Iniciar lote**.
3. Enter the batch number and the number of pills, and confirm that you have checked the machine. It starts moving as soon as you press **Iniciar lote** again.
4. When it finishes, the app asks where to save a CSV report with a weight for every pill. These are the scale's readings, see [Weights](./troubleshooting#weights).
5. Remove the jar and press **Restablecer** before the next batch.

A batch can have up to 64 pills. You can export the current batch at any time, and the last one after it ends.

### Interrupt a batch

- **Pausar** stops everything. **Reanudar** moves the machine at once and repeats the current stage.
- **Cancelar lote** ends the batch and offers to save what was recorded.
- Switching to **Manual** pauses the batch. When you go back to **Auto**, choose whether to discard it or return to it, still paused.

### Read the screen

- **The bar at the top** always says what the machine is doing and what to do next. Red means danger or a stop, amber means something is not normal, and blue means it is your turn.
- **Alarms**: the newest one stays under that bar until you press **Reconocer**, except while the bar itself is red. **Alarmas** keeps the history.
- **The readings on the right** are replaced by dashes when the connection is lost, so old values are never shown as current.
- **Settings** are locked while a batch is running.

### Stop the machine

**PARAR TODO** is always at the bottom right, even when a dialog is open. It depends on the computer and the USB cable, so it is not an emergency stop. In an emergency, use the button on the machine.

After a stop, press **Restablecer**. This does not move the machine, and the stopped batch cannot be continued.

### Move parts by hand

In **Manual**, buttons marked ● move a part only while you hold them, as long as the cable is connected. The grinder stays on until you turn it off, it reaches its maximum running time (30 s by default), or the elevator leaves the top. Turning the protections off asks for confirmation and shows a warning until they are back on.

## From source

You need Node.js 22 and pnpm 10.

```bash
git clone https://github.com/JoaquinCicetti/lotech.git
cd lotech/app
pnpm install
pnpm dev:web   # simulator in the browser
pnpm dev       # desktop app, for real hardware
```

| Command | What it does |
| --- | --- |
| `pnpm test` | Tests the simulated controller, and what the app shows and allows |
| `pnpm typecheck` | Checks types |
| `pnpm lint` | Runs ESLint |
| `pnpm build:web` | Builds the simulator into `dist-web/` |
| `pnpm build:win`, `build:mac`, `build:linux` | Builds a desktop installer. The Windows one needs Visual Studio 2022 and Python 3.11, because it compiles the serial port module. |
