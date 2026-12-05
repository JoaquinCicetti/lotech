<img src="docs/public/logo.svg" alt="Lotec logo" width="260">

# Lotech

A machine that doses pills one at a time, weighs each one, grinds the batch and caps the jar. This repository has the Arduino firmware, the desktop app that controls it, and a simulator that runs in your browser.

**[Open the simulator](https://joaquincicetti.github.io/lotech/simulator/)** · [Documentation](https://joaquincicetti.github.io/lotech/) · [Download for Windows](https://github.com/JoaquinCicetti/lotech/releases) · [En español](README.es.md)

[![The Lotech app showing a 3D view of the machine during a batch](docs/public/simulator.png)](https://joaquincicetti.github.io/lotech/simulator/)

## Who made the machine

All the hardware was designed and built by **Lotec** ([@lotec.t4](https://www.instagram.com/lotec.t4/)), with great care and professionalism. The app and the site in this repository are here to show what they made.

Please respect their intellectual property. The machine design, its 3D model, the workflow diagram and the logo belong to Lotec, so ask them before you copy, build or sell anything based on them.

## Try it

The simulator is the real control app connected to a simulated controller. The app is in Spanish. Press **Probar un lote** (run a demo batch), then try jamming the elevator or pressing the emergency button.

To run it from source you need Node.js 22 and pnpm 10:

```bash
cd app
pnpm install
pnpm dev:web   # simulator in the browser
pnpm dev       # desktop app, for real hardware
```

## What is here

| Folder | Contents |
| --- | --- |
| [`app/`](app) | Desktop app and simulator: Electron, React, Three.js |
| [`controller/`](controller) | Firmware for the Arduino Mega 2560, built with PlatformIO |
| [`docs/`](docs) | Documentation site |
| [`hardware/`](hardware) | Generic wiring examples. Their pins are not this machine's: use the [wiring page](https://joaquincicetti.github.io/lotech/reference/hardware). |

Good places to start: [how the machine works](https://joaquincicetti.github.io/lotech/guide/how-it-works), the [serial protocol](https://joaquincicetti.github.io/lotech/reference/serial-protocol) and the [wiring](https://joaquincicetti.github.io/lotech/reference/hardware).

## Safety

Lotech is a prototype, not a certified medical or pharmaceutical device. It has moving parts and a grinder on mains voltage. If you build one, you are responsible for making it safe.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). The software is released under the [MIT License](LICENSE). That licence does not cover [Lotec's work](#who-made-the-machine).
