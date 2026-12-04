# Getting started

## In the browser

Open the <a href="/lotech/simulator/" target="_self">simulator</a> and press **Run a demo batch**. There is nothing to install. See [Using the simulator](./simulator) for what else you can do there.

## With the machine

You need Windows 10 or later, a free USB port, and the machine's Arduino Mega 2560 with the [firmware](../reference/firmware) loaded.

1. Download the latest `Lotech-…-setup-x64.exe` from [Releases](https://github.com/JoaquinCicetti/lotech/releases) and run it.
2. Connect the Arduino by USB.
3. Open Lotech, choose the Arduino's port and press **Conectar**.

The app is in Spanish. It starts in manual mode, where you can move each part on its own.

### Run a batch

1. Load pills in the dosing wheel and put an empty jar on the elevator.
2. Open the settings panel (top left) and set the batch size under **Rueda Dosificadora → Tamaño de Lote**.
3. Switch to **Auto** and press **Iniciar**.
4. Enter a batch number. The machine then runs on its own.
5. When it finishes, the app asks where to save a CSV report with the weight of every pill.
6. Remove the jar and press **Reiniciar Ciclo** before the next batch.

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
| `pnpm test` | Tests the simulated controller against the app's parser |
| `pnpm typecheck` | Checks types |
| `pnpm lint` | Runs ESLint |
| `pnpm build:web` | Builds the simulator into `dist-web/` |
| `pnpm build:win`, `build:mac`, `build:linux` | Builds a desktop installer |
